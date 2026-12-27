import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackup, validateBackup, credentialFreeSnapshot, prepareIdentitySafeRestore, validateLegacyJsonBackup, GoogleDriveAdapter, backupContentDigest } from '../backup-engine.mjs';
import { RestoreCoordinator } from '../backup-restore.mjs';
import { BackupScheduler, retentionPlan } from '../backup-scheduler.mjs';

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
  const archive = await createBackup({ state: state(), media, appVersion: '16.5.13-dev.2.2.14', chunkBytes: 65536 });
  const restored = await validateBackup(archive);
  assert.equal(restored.manifest.kind, 'full');
  assert.equal(restored.manifest.recordCounts.transactions, 1);
  assert.equal(restored.state.transactions[0].payments[0].gcashProofId, 'p1');
  assert.equal(restored.media.length, 2);
  assert.equal(await restored.media[0].blob.text(), '\u0001\u0002\u0003\u0004\u0005');
  assert.equal(restored.media[1].kind, 'merchant-gcash-qr');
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
  const archive = await createBackup({ state: state(), media, configurationOnly: true, chunkBytes: 65536 });
  const restored = await validateBackup(archive);
  assert.equal(restored.manifest.kind, 'configuration-only');
  assert.equal('customers' in restored.state, false);
  assert.equal('transactions' in restored.state, false);
  assert.equal('audit' in restored.state, false);
  assert.equal(restored.media.length, 0);
  assert.equal(restored.state.catalog[0].price, 100);
  assert.equal('stockTicks' in restored.state.inventory.products[0], false);
  assert.equal('balances' in restored.state.inventory, false);
  assert.equal('movements' in restored.state.inventory, false);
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
