import test from 'node:test';
import assert from 'node:assert/strict';
import { BackupKeyManager, unwrapRecoveryEnvelope } from '../backup-key-manager.mjs';
import { createBackup, validateBackup } from '../backup-engine.mjs';
import { RestoreCoordinator } from '../backup-restore.mjs';

class MemoryIDB {
  constructor(){this.dbs=new Map()}
  open(name){
    const req={result:null};
    queueMicrotask(()=>{
      let db=this.dbs.get(name),fresh=!db;
      if(!db){db={name,stores:new Map(),objectStoreNames:{contains:k=>db.stores.has(k)},createObjectStore:k=>db.stores.set(k,new Map()),close(){},transaction:(store,mode)=>{const tx={oncomplete:null,onerror:null,onabort:null};tx.objectStore=()=>({get:id=>{const r={};queueMicrotask(()=>{r.result=db.stores.get(store).get(id);r.onsuccess?.()});return r},put:value=>{const r={};db.stores.get(store).set(value.id,value);queueMicrotask(()=>{r.onsuccess?.();tx.oncomplete?.()});return r},delete:id=>{db.stores.get(store).delete(id);queueMicrotask(()=>tx.oncomplete?.())}});return tx}};this.dbs.set(name,db)}
      req.result=db;if(fresh)req.onupgradeneeded?.();req.onsuccess?.();
    });
    return req;
  }
}

test('recovery envelope requires verified passphrase and imports a non-extractable local key',async()=>{
  const idb=new MemoryIDB(),manager=new BackupKeyManager({indexedDB:idb}),phrase='Synthetic owner phrase, never used in production';
  const setup=await manager.initialize(phrase);
  assert.equal(setup.verified,true);assert.equal(setup.key.extractable,false);
  assert.equal((await manager.status()).ready,false);
  assert.doesNotMatch(JSON.stringify(setup.envelope),/Synthetic owner phrase/);
  await assert.rejects(unwrapRecoveryEnvelope(setup.envelope,'incorrect synthetic phrase'),/incorrect|damaged/i);
  await manager.confirmOffDeviceRecoveryCopy();
  assert.equal((await manager.status()).ready,true);
  const protectedState=JSON.stringify(idb.dbs.get('lndBackupKeysV1').stores.get('keys').get('current'));
  assert.doesNotMatch(protectedState,/Synthetic owner phrase/);
});

test('passphrase change preserves the data-encryption key and existing backups; recovery works on a replacement device',async()=>{
  const first=new BackupKeyManager({indexedDB:new MemoryIDB()}),oldPhrase='Synthetic old owner recovery phrase';
  const {key,keyId,envelope}=await first.initialize(oldPhrase);await first.confirmOffDeviceRecoveryCopy();
  const backup=await createBackup({state:{schemaVersion:21,customers:[],transactions:[],users:[],audit:[]},cryptoKey:key,keyId,chunkBytes:65536});
  const next=await first.changeRecoveryPassphrase(oldPhrase,'Synthetic replacement recovery phrase');
  assert.equal(next.keyId,keyId);
  const oldStillWorks=await unwrapRecoveryEnvelope(envelope,oldPhrase);
  const newWorks=await unwrapRecoveryEnvelope(next.envelope,'Synthetic replacement recovery phrase');
  assert.deepEqual([...oldStillWorks.raw],[...newWorks.raw]);
  const replacement=new BackupKeyManager({indexedDB:new MemoryIDB()}),recovered=await replacement.recover(new Blob([JSON.stringify(next.envelope)]),'Synthetic replacement recovery phrase');
  assert.equal(recovered.key.extractable,false);assert.equal(recovered.keyId,keyId);
  const opened=await validateBackup(backup,{cryptoKey:recovered.key,keyId:recovered.keyId});
  assert.equal(opened.encrypted,true);assert.equal(opened.state.transactions.length,0);
  await assert.rejects(validateBackup(backup,{cryptoKey:recovered.key,keyId:'wrong-key-id'}),/does not match/i);
});

test('replacement-device recovery envelope decrypts and restores encrypted business data without importing credentials',async()=>{
  const tablet=new BackupKeyManager({indexedDB:new MemoryIDB()}),phrase='Portable synthetic recovery phrase for disaster recovery';
  const {key,keyId,envelope}=await tablet.initialize(phrase);await tablet.confirmOffDeviceRecoveryCopy();
  const archive=await createBackup({state:{schemaVersion:21,customers:[{id:'c-1',name:'Synthetic'}],transactions:[],users:[{id:'owner-1',name:'Owner',role:'owner',active:true,pinHash:'must-not-export'}],audit:[]},cryptoKey:key,keyId});
  const replacement=new BackupKeyManager({indexedDB:new MemoryIDB()}),recovered=await replacement.recover(new Blob([JSON.stringify(envelope)]),phrase);
  let restored=null,media=[];const journalRows=new Map();const ports={journal:{save:async x=>journalRows.set(x.id,structuredClone(x)),load:async id=>journalRows.get(id)||null},readState:async()=>restored,writeState:async x=>{restored=structuredClone(x)},readMedia:async()=>media,replaceMedia:async x=>{media=x}};
  const coordinator=new RestoreCoordinator({ports,authorize:async()=>true,prepareIdentityState:(data,current)=>import('../backup-engine.mjs').then(({prepareIdentitySafeRestore})=>prepareIdentitySafeRestore(data,current))});
  const inspected=await coordinator.inspect(archive,{cryptoKey:recovered.key,keyId:recovered.keyId});await coordinator.stage(inspected);await coordinator.commit();
  assert.equal(restored.customers[0].id,'c-1');assert.equal(restored.authBootstrapRequired,true);assert.equal(restored.session.locked,true);assert.equal(restored.users.find(x=>x.id==='owner-1').pinSetupRequired,true);assert.equal('pinHash'in restored.users.find(x=>x.id==='owner-1'),false);
});
