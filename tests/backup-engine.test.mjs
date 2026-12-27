import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackup, validateBackup, credentialFreeSnapshot, prepareIdentitySafeRestore, validateLegacyJsonBackup, GoogleDriveAdapter, backupContentDigest, mergeConfigurationOnly } from '../backup-engine.mjs';
import { RestoreCoordinator } from '../backup-restore.mjs';
import { BackupScheduler, retentionPlan, markBackupDataDirty, recoverBackupDirtyMarker } from '../backup-scheduler.mjs';

const state = () => ({
  schemaVersion: 21, catalog: [{ id: 'wash', price: 100 }], customers: [{ id: 'c1', name: 'Synthetic Customer' }],
  transactions: [{ id: 9, payments: [{ id: 'p1', gcashProofId: 'p1' }] }],
  inventory: { mode: 'packaged', products: [{ id: 'det', stockTicks: 350, packages: [{ id: 'p500', sizeMl: 500, unopenedCount: 2, openedRemainingMl: 30 }] }], balances: { det: { looseTicks: 350, unopenedCounts: { p500: 2 } } }, movements: [{ id: 'm1' }] },
  users: [{ id: 'owner-1', name: 'Synthetic Owner', role: 'owner', active: true, credential: { verifier: 'never-export-this', salt: 'credential-salt' }, pinHash: 'legacy-secret', pinSalt: 'pin-salt', recoveryVerifier: 'recovery-secret', recoverySalt: 'recovery-salt', authFailures: 3 }],
  session: { userId: 'owner-1', unlocked: true }, approvalGrants: [{ token: 'temporary-grant' }],
  printSettings: { transport: 'bridge', paperWidthMm: 58 }, uiSettings: { operationsTracking: true },
  audit: [{ id: 'a1', action: 'SYNTHETIC', actorId: 'owner-1', actorName: 'Synthetic Owner' }]
});
const media = [
  { id: 'p1', kind: 'payment-proof', relatedId: '9', mimeType: 'image/png', blob: new Blob([new Uint8Array([1,2,3,4,5])], { type: 'image/png' }) },
  { id: 'merchant-gcash-qr', kind: 'merchant-gcash-qr', mimeType: 'image/webp', blob: new Blob([new Uint8Array([9,8,7])], { type: 'image/webp' }) }
];

test('portable archive roundtrips business state and IndexedDB media with integrity metadata', async () => {
  const archive = await createBackup({ state: state(), media, appVersion: '16.5.14-dev.2.2.1', chunkBytes: 65536 });
  const restored = await validateBackup(archive);
  assert.equal(restored.manifest.kind, 'full');
  assert.equal(restored.manifest.recordCounts.transactions, 1);
  assert.equal(restored.state.transactions[0].payments[0].gcashProofId, 'p1');
  assert.equal(restored.media.length, 2);
  assert.equal(await restored.media[0].blob.text(), '\u0001\u0002\u0003\u0004\u0005');
  assert.equal(restored.media[1].kind, 'merchant-gcash-qr');
});

test('portable manifests carry a stable dataset identity when available',async()=>{
  const archive=await createBackup({state:state(),media,datasetId:'local-dataset-001',chunkBytes:65536}),parsed=await validateBackup(archive);
  assert.equal(parsed.manifest.datasetId,'local-dataset-001');
});

test('manual password encryption authenticates content and rejects a wrong password or tampered frame', async () => {
  const archive = await createBackup({ state: state(), media, password: 'synthetic owner recovery phrase', chunkBytes: 65536, kdfIterations: 100000 });
  assert.equal((await validateBackup(archive, { password: 'synthetic owner recovery phrase' })).encrypted, true);
  await assert.rejects(validateBackup(archive, { password: 'incorrect recovery phrase' }), /incorrect|altered/i);
  const bytes = new Uint8Array(await archive.arrayBuffer());
  bytes[bytes.length - 1] ^= 1;
  await assert.rejects(validateBackup(new Blob([bytes]), { password: 'synthetic owner recovery phrase' }), /incorrect|altered/i);
});

test('credential sanitization preserves user identity and historical attribution but excludes auth material', () => {
  const safe = credentialFreeSnapshot(state());
  assert.deepEqual(safe.users[0], { id: 'owner-1', name: 'Synthetic Owner', role: 'owner', active: true, pinSetupRequired: true, mustChangePin: true });
  assert.deepEqual(safe.session, { userId: null, shiftUserId: null, shiftStart: null, locked: true });
  assert.equal('approvalGrants' in safe, false);
  assert.equal(safe.audit[0].actorName, 'Synthetic Owner');
});

test('identity-safe restore retains local credentials and local role, and requires setup for imported accounts', () => {
  const imported = state(); imported.users[0].role = 'sysadmin'; imported.users[0].name = 'Forged Name'; imported.users.push({ id: 'manager-new', name: 'Imported Manager', role: 'manager', active: true });
  const current = { users: [{ id: 'owner-1', name: 'Local Owner', role: 'owner', active: true, credential: { version: 1, salt: 'local-only' }, recoveryVerifier: 'local-recovery', authFailures: 2, pinSetupRequired: false, mustChangePin: false }] };
  const restored = prepareIdentitySafeRestore(imported, current);
  assert.equal(restored.users.find(u => u.id === 'owner-1').role, 'owner');
  assert.equal(restored.users.find(u => u.id === 'owner-1').name, 'Local Owner');
  assert.equal(restored.users.find(u => u.id === 'owner-1').credential.salt, 'local-only');
  assert.equal(restored.users.find(u => u.id === 'owner-1').recoveryVerifier, 'local-recovery');
  assert.equal(restored.users.find(u => u.id === 'manager-new').pinSetupRequired, true);
  assert.equal(restored.authBootstrapRequired, false);
  assert.equal(restored.session.locked, true);
});

test('fresh-device identity restore locks all imported accounts and provides an owner bootstrap when legacy data has none', () => {
  const restored = prepareIdentitySafeRestore({ schemaVersion: 21, customers: [], users: [{ id: 'att-1', name: 'Attendant', role: 'attendant', active: true }] }, null);
  assert.equal(restored.authBootstrapRequired, true);
  assert.equal(restored.session.locked, true);
  assert.equal(restored.users.find(u => u.id === 'att-1').pinSetupRequired, true);
  assert.ok(restored.users.some(u => u.role === 'owner' && u.pinSetupRequired));
});

test('configuration-only export excludes customer, transaction, payment, stock balances and movement history', async () => {
  const source=state();source.inventory.products[0].stockQty=350;source.inventory.products[0].stockPc=3;
  const archive = await createBackup({ state: source, media, configurationOnly: true, chunkBytes: 65536 });
  const restored = await validateBackup(archive);
  assert.equal(restored.manifest.kind, 'configuration-only');
  assert.equal('customers' in restored.state, false);
  assert.equal('transactions' in restored.state, false);
  assert.equal('audit' in restored.state, false);
  assert.equal(restored.media.length, 0);
  assert.equal(restored.state.catalog[0].price, 100);
  assert.equal('stockTicks' in restored.state.inventory.products[0], false);
  assert.equal('stockQty' in restored.state.inventory.products[0], false);
  assert.equal('stockPc' in restored.state.inventory.products[0], false);
  assert.equal('balances' in restored.state.inventory, false);
  assert.equal('movements' in restored.state.inventory, false);
});

test('configuration-only merge updates compatible settings while preserving transactions, credentials, stock and ledger history',()=>{
  const current={...state(),machines:[],uiSettings:{operationsTracking:true},paymentSettings:{allowPartialPayments:true},inventoryCore:{modelVersion:2,mode:'packaged',automaticDeduction:true,packageOpeningPolicy:'remember-preferred',products:[{id:'det',name:'Old detergent',category:'Detergent',baseUnit:'mL',lowStockTicks:100,approachingLowTicks:200,active:true,consumption:{usagePerLoad:25},preferredPackageId:'p500'}],packageDefinitions:[{id:'p500',productId:'det',label:'Old pouch',sizeTicks:500,active:true}],balances:{det:{looseTicks:30,openedLots:[{packageId:'p500',quantityTicks:20,sequence:4}],unopenedCounts:{p500:2}}},movements:[{id:'movement-keep'}],exceptions:[{id:'exception-keep'}],operations:{once:{status:'applied'}}}};
  const config={backupKind:'configuration-only',catalog:[{id:'wash',price:125}],machines:[],uiSettings:{operationsTracking:false},paymentSettings:{allowPartialPayments:false},printSettings:{transport:'bridge'},inventory:{mode:'packaged',automaticDeduction:false,packageOpeningPolicy:'always-confirm',defaults:{detergent:'det',fabcon:''}},inventoryCore:{modelVersion:2,mode:'packaged',automaticDeduction:false,packageOpeningPolicy:'always-confirm',products:[{id:'det',name:'New detergent name',category:'Detergent',baseUnit:'mL',lowStockTicks:300,approachingLowTicks:500,active:true,consumption:{usagePerLoad:30},preferredPackageId:'p500'},{id:'new',name:'New product',category:'Other',baseUnit:'pc',lowStockTicks:1,approachingLowTicks:2,active:true,consumption:null,preferredPackageId:null}],packageDefinitions:[{id:'p500',productId:'det',label:'Updated package label',sizeTicks:500,active:true},{id:'new-pack',productId:'new',label:'Each',sizeTicks:1,active:true}]}};
  const merged=mergeConfigurationOnly(current,config);
  assert.deepEqual(merged.transactions,current.transactions);assert.deepEqual(merged.customers,current.customers);assert.deepEqual(merged.users,current.users);assert.deepEqual(merged.audit,current.audit);
  assert.deepEqual(merged.inventoryCore.balances.det,current.inventoryCore.balances.det);assert.deepEqual(merged.inventoryCore.movements,current.inventoryCore.movements);assert.deepEqual(merged.inventoryCore.exceptions,current.inventoryCore.exceptions);assert.deepEqual(merged.inventoryCore.operations,current.inventoryCore.operations);
  assert.equal(merged.inventoryCore.products.find(x=>x.id==='det').name,'New detergent name');
  assert.equal(merged.inventoryCore.balances.new.looseTicks,0);assert.equal(merged.inventoryCore.balances.new.unopenedCounts['new-pack'],0);
  assert.equal(merged.inventoryCore.packageDefinitions.find(x=>x.id==='p500').sizeTicks,500);
  assert.equal(merged.inventoryCore.automaticDeduction,false);
  assert.throws(()=>mergeConfigurationOnly(current,{...config,inventoryCore:{...config.inventoryCore,mode:'basic'}}),/mode or model differs/i);
  assert.throws(()=>mergeConfigurationOnly(current,{...config,inventoryCore:{...config.inventoryCore,products:[{...config.inventoryCore.products[0],baseUnit:'g'}]}}),/base unit differs/i);
  assert.throws(()=>mergeConfigurationOnly(current,{...config,inventoryCore:{...config.inventoryCore,packageDefinitions:[{...config.inventoryCore.packageDefinitions[0],sizeTicks:1000}]}}),/size differs/i);
});

test('portable archive rejects missing referenced proof media and unencrypted media tampering', async () => {
  const missing = await createBackup({ state: state(), chunkBytes: 65536 });
  await assert.rejects(validateBackup(missing), /missing a referenced payment proof/i);
  const archive = await createBackup({ state: state(), media, chunkBytes: 65536 });
  const bytes = new Uint8Array(await archive.arrayBuffer()); bytes[bytes.length - 1] ^= 1;
  await assert.rejects(validateBackup(new Blob([bytes])), /media integrity/i);
});

test('corrupt and unsupported archives are rejected before caller restoration', async () => {
  await assert.rejects(validateBackup(new Blob(['not a backup'])), /valid LND backup/i);
  const archive = await createBackup({ state: state(), chunkBytes: 65536 });
  await assert.rejects(validateBackup(archive, { maxBytes: 8 }), /larger than/i);
});

test('legacy JSON remains importable with explicit missing-media warning', () => {
  const legacy = validateLegacyJsonBackup({ schemaVersion: 21, data: state() });
  assert.equal(legacy.media.length, 0);
  assert.match(legacy.warning, /does not include GCash proof or merchant QR/i);
  assert.throws(() => validateLegacyJsonBackup({ schemaVersion: 999, data: {} }), /not supported/i);
});

test('Google adapter refuses unencrypted uploads and verifies encrypted Drive roundtrip', async () => {
  const plain = await createBackup({ state: state(), chunkBytes: 65536 });
  const encrypted = await createBackup({ state: state(), password: 'synthetic owner recovery phrase', chunkBytes: 65536, kdfIterations: 100000 });
  let uploaded;
  const adapter = new GoogleDriveAdapter({
    tokenProvider: { requestAccessToken: async () => 'synthetic-token', hasUsableToken: async () => true, getAccessToken: async () => 'synthetic-token' },
    fetchImpl: async (url, init = {}) => {
      if (String(url).includes('uploadType=resumable')) return new Response(null, { status: 200, headers: { Location: 'https://www.googleapis.com/upload/drive/v3/files?session=synthetic' } });
      if (String(url).includes('session=synthetic')) { uploaded = init.body; return new Response(JSON.stringify({ id: 'synthetic-drive-id' }), { status: 201, headers: { 'Content-Type': 'application/json' } }); }
      if (String(url).includes('alt=media')) return new Response(uploaded, { status: 200 });
      return new Response(JSON.stringify({ id: 'synthetic-drive-id', size: String(uploaded.size), appProperties: { lndManaged: 'true' } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
  });
  await assert.rejects(adapter.upload(plain), /must be encrypted/i);
  const digest = await backupContentDigest(encrypted);
  const result = await adapter.upload(encrypted, { digest });
  assert.equal(result.verified, true);
});

test('Google Drive adapter resumes an interrupted upload at the acknowledged byte and verifies the full object',async()=>{
  const encrypted=await createBackup({state:state(),password:'synthetic owner recovery phrase',chunkBytes:65536,kdfIterations:100000});
  let remote=new Uint8Array(),attempted=false,uploads=0,storedSize=0;
  const adapter=new GoogleDriveAdapter({tokenProvider:{getAccessToken:async()=>'short-lived-token',hasUsableToken:async()=>true},fetchImpl:async(url,init={})=>{
    const path=String(url);
    if(path.includes('uploadType=resumable'))return new Response(null,{status:200,headers:{Location:'https://www.googleapis.com/upload/drive/v3/files?session=resume-fixture'}});
    if(path.includes('session=resume-fixture')){
      if(init.headers?.['Content-Range']?.startsWith('bytes */'))return new Response(null,{status:308,headers:{Range:`bytes=0-${remote.length-1}`}});
      const range=init.headers?.['Content-Range']?.match(/bytes (\d+)-(\d+)\//);if(!range)throw new Error('Missing Content-Range');const start=Number(range[1]),incoming=new Uint8Array(await init.body.arrayBuffer());
      if(!attempted){attempted=true;remote=new Uint8Array([...remote,...incoming.slice(0,Math.min(17,incoming.length))]);throw new Error('simulated interrupted response')}
      if(start!==remote.length)throw new Error(`Unexpected resume offset ${start}, expected ${remote.length}`);remote=new Uint8Array([...remote,...incoming]);uploads++;storedSize=remote.length;return new Response(JSON.stringify({id:'resume-id',name:'resumed.lndbackup',size:String(remote.length),createdTime:new Date().toISOString(),appProperties:{lndManaged:'true',lndVerified:'false'}}),{status:201,headers:{'Content-Type':'application/json'}});
    }
    if(path.includes('alt=media'))return new Response(remote,{status:200});
    if(init.method==='PATCH')return new Response(JSON.stringify({id:'resume-id',name:'resumed.lndbackup',size:String(storedSize),createdTime:new Date().toISOString(),appProperties:{lndManaged:'true',lndVerified:'true'}}),{status:200,headers:{'Content-Type':'application/json'}});
    return new Response(JSON.stringify({id:'resume-id',name:'resumed.lndbackup',size:String(storedSize),appProperties:{lndManaged:'true',lndVerified:'false'}}),{status:200,headers:{'Content-Type':'application/json'}});
  }});
  const result=await adapter.upload(encrypted,{digest:await backupContentDigest(encrypted),onSession:async()=>{}});
  assert.equal(result.verified,true);assert.equal(uploads,1);assert.equal(remote.length,encrypted.size);
});

test('restore requires owner authorization and verified safety backup, then replaces state and media', async () => {
  let current = { customers: [{ id: 'old' }], transactions: [], users: [] }, currentMedia = [];
  const journalRows = new Map();
  const ports = { journal: { save: async x => journalRows.set(x.id, structuredClone(x)), load: async id => journalRows.get(id) || null },
    readState: async () => structuredClone(current), writeState: async x => { current = structuredClone(x); },
    readMedia: async () => structuredClone(currentMedia), replaceMedia: async x => { currentMedia = structuredClone(x); }, verifyMedia: async () => true };
  let authorized = true;
  const coordinator = new RestoreCoordinator({ ports, authorize: async () => authorized, createSafetyBackup: async () => ({ verified: true }), prepareIdentityState: async data => data });
  const archive = await createBackup({ state: state(), media, chunkBytes: 65536 });
  const staged = await coordinator.prepare(archive);
  assert.equal(staged.status, 'prepared');
  assert.equal(current.customers[0].id, 'old');
  assert.deepEqual(await coordinator.commit(), { ok: true, status: 'committed' });
  assert.equal(current.transactions[0].payments[0].gcashProofId, 'p1');
  assert.equal(current.users[0].pinSetupRequired, true);
  assert.equal(currentMedia.length, 2);
  assert.equal(journalRows.get('active-restore').nextState, null);
  authorized = false;
  await assert.rejects(coordinator.commit(), /authorization/i);
});

test('interrupted cross-store restore recovers prior state and media without leaving sensitive journal snapshots', async () => {
  const oldState = { customers: [{ id: 'old' }], transactions: [], users: [] };
  const oldMedia = [{ id: 'old-proof', kind: 'payment-proof', blob: new Blob(['old']) }];
  let current = structuredClone(oldState), currentMedia = structuredClone(oldMedia), failOnce = true;
  const journalRows = new Map();
  const ports = { journal: { save: async x => journalRows.set(x.id, structuredClone(x)), load: async id => journalRows.get(id) || null },
    readState: async () => structuredClone(current), writeState: async x => { current = structuredClone(x); },
    readMedia: async () => structuredClone(currentMedia), replaceMedia: async x => { if (failOnce && x.some(y => y.id === 'p1')) { failOnce = false; currentMedia = []; throw new Error('simulated interruption'); } currentMedia = structuredClone(x); }, verifyMedia: async () => true };
  const coordinator = new RestoreCoordinator({ ports, authorize: async () => true, createSafetyBackup: async () => ({ verified: true }), prepareIdentityState: async data => data });
  const archive = await createBackup({ state: state(), media, chunkBytes: 65536 });
  await coordinator.prepare(archive);
  await assert.rejects(coordinator.commit(), /prior data was recovered/i);
  assert.equal(current.customers[0].id, 'old');
  assert.equal(currentMedia[0].id, 'old-proof');
  const journal = journalRows.get('active-restore');
  assert.equal(journal.status, 'rolled-back');
  assert.equal(journal.previousState, null);
  assert.equal(journal.nextState, null);
});

test('staged restore records the post-safety-backup state as its rollback snapshot',async()=>{
  let current={customers:[{id:'before-safety'}],transactions:[],users:[]},media=[],journalRow=null;
  const ports={journal:{save:async value=>{journalRow=structuredClone(value)},load:async()=>journalRow},readState:async()=>structuredClone(current),writeState:async value=>{current=structuredClone(value)},readMedia:async()=>structuredClone(media),replaceMedia:async value=>{media=structuredClone(value)}};
  const coordinator=new RestoreCoordinator({ports,authorize:async()=>true,createSafetyBackup:async()=>{current={customers:[{id:'saved-during-safety'}],transactions:[],users:[]};return{verified:true}},prepareIdentityState:async data=>data});
  const archive=await createBackup({state:{schemaVersion:21,customers:[{id:'backup-customer'}],transactions:[],users:[],audit:[]},chunkBytes:65536});const staged=await coordinator.prepare(archive);
  assert.equal(staged.status,'prepared');assert.equal(journalRow.previousState.customers[0].id,'saved-during-safety');
});

test('automatic scheduler retains a durable pending encrypted backup offline and marks success only after verification', async () => {
  let now = new Date('2026-12-19T14:00:00Z'), isOnline = false, pending = null, status = { dirtyAt: '2026-12-19T12:30:00Z' }, records = [], uploads = 0;
  const store = { readSettings: async () => ({ automaticEnabled: true }), readStatus: async () => ({ ...status }), writeStatus: async x => { status = { ...x }; },
    readPending: async () => pending, savePending: async x => { pending = x; }, clearPending: async id => { if (pending?.id === id) pending = null; },
    markDirty: async at => { status.dirtyAt = at; }, recordVerifiedBackup: async r => records.push(r), listBackups: async () => records, removeBackupRecord: async id => { records = records.filter(x => x.id !== id); } };
  const adapter = { authorizationStatus: async () => ({ authorized: true }), upload: async (_blob, opts) => { uploads++; await opts.onProgress({ acknowledgedBytes: 3, totalBytes: 3 }); return { id: 'verified-1', createdTime: now.toISOString(), verified: true }; }, listBackups: async () => records, deleteBackup: async () => ({ deleted: true }) };
  const scheduler = new BackupScheduler({ store, adapter, now: () => now, online: () => isOnline, buildEncryptedBackup: async () => ({ blob: new Blob(['encrypted fixture']), encrypted: true, digest: 'digest' }) });
  assert.equal((await scheduler.runDue()).status, 'pending');
  assert.ok(pending); assert.equal(uploads, 0); assert.notEqual(status.state, 'success');
  isOnline = true;
  assert.equal((await scheduler.runDue()).status, 'verified');
  assert.equal(pending, null); assert.equal(uploads, 1); assert.equal(records[0].verified, true); assert.equal(status.lastSuccessfulAt, now.toISOString());
});

test('synchronous save marker recovers the LocalStorage-to-IndexedDB crash window exactly once', async () => {
  const values = new Map();
  const storage = { setItem: (key, value) => values.set(key, value), getItem: key => values.get(key) || null, removeItem: key => values.delete(key) };
  let status = { state: 'never', dirtyGeneration: 0 }, failOnce = true;
  const store = { markDirty: async (at, markerId) => { if (failOnce) { failOnce = false; throw new Error('simulated close before IndexedDB commit'); } if (status.lastDirtyMarkerId === markerId) return; status = { ...status, dirtyAt: at, dirtyGeneration: status.dirtyGeneration + 1, lastDirtyMarkerId: markerId }; } };
  await assert.rejects(markBackupDataDirty(store, storage, '2026-12-19T12:00:00.000Z'), /simulated close/);
  assert.ok(storage.getItem('lndBackupDirtyMarkerV1'));
  assert.equal(await recoverBackupDirtyMarker(store, storage), true);
  assert.equal(status.dirtyGeneration, 1);
  assert.equal(await recoverBackupDirtyMarker(store, storage), false);
  assert.equal(status.dirtyGeneration, 1);
  assert.equal(storage.getItem('lndBackupDirtyMarkerV1'), null);
});

test('scheduler preserves a newer data change made while an earlier encrypted backup is uploading',async()=>{
  let now=new Date('2026-12-19T12:00:00Z'),status={dirtyAt:'2026-12-19T11:00:00Z',dirtyGeneration:1},pending=null,builds=0,changedDuringUpload=false;
  const store={readSettings:async()=>({automaticEnabled:true}),readStatus:async()=>({...status}),writeStatus:async value=>{status={...status,...value}},readPending:async()=>pending,savePending:async job=>{pending=job},clearPending:async()=>{pending=null},markDirty:async at=>{status.dirtyAt=at;status.dirtyGeneration++},recordVerifiedBackup:async()=>{},listBackups:async()=>[],removeBackupRecord:async()=>{}};
  const adapter={authorizationStatus:async()=>({authorized:true}),upload:async()=>{if(!changedDuringUpload){changedDuringUpload=true;await store.markDirty(now.toISOString())}return{id:'verified-snapshot',verified:true}},listBackups:async()=>[],deleteBackup:async()=>{}};
  const scheduler=new BackupScheduler({store,adapter,now:()=>now,buildEncryptedBackup:async()=>{builds++;return{blob:new Blob(['encrypted']),encrypted:true,digest:'d'}}});
  const uploaded=await scheduler.runDue({trigger:'data-change'});assert.equal(uploaded.status,'verified');assert.equal(status.dirtyGeneration,2);assert.ok(status.dirtyAt,'new data must remain marked after earlier snapshot succeeds');
  now=new Date('2026-12-19T13:00:00Z');const next=await scheduler.runDue({trigger:'reopen'});assert.equal(next.status,'verified');assert.equal(builds,2);assert.equal(status.dirtyAt,null);
});

test('retention preserves rolling, daily/weekly/monthly checkpoints and pinned backups; ignores unrelated files', () => {
  const records = [];
  for (let i = 0; i < 40; i++) records.push({ id: `b${i}`, createdAt: new Date(Date.UTC(2026,11,19-i)).toISOString(), verified: true, managedByLnd: true, pinned: i === 20 });
  records.push({ id: 'other', createdAt: '2026-12-01T00:00:00Z', verified: true, managedByLnd: false });
  const plan = retentionPlan(records, new Date('2026-12-19T00:00:00Z'));
  assert.ok(plan.keep.includes('b0'));
  assert.ok(plan.keep.includes('b20'));
  assert.ok(!plan.delete.some(x => x.id === 'other'));
  assert.equal(plan.lastKnownGoodId, 'b0');
});
