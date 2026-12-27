/* Browser-local, reusable key custody for unattended encrypted backups. */
const FORMAT = 'LND-BACKUP-RECOVERY-KEY';
const VERSION = 1;
const ITERATIONS = 600_000;
const enc = new TextEncoder();
const dec = new TextDecoder('utf-8', { fatal: true });
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64 = value => Uint8Array.from(atob(String(value).replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(String(value).length/4)*4,'=')), c => c.charCodeAt(0));
const equal = (a,b) => { if(a.length!==b.length)return false; let d=0; for(let i=0;i<a.length;i++) d|=a[i]^b[i]; return d===0; };

function cryptoApi(value) {
  const c=value||globalThis.crypto;
  if(!c?.subtle||!c?.getRandomValues) throw new Error('Web Crypto is unavailable');
  return c;
}
function validatePhrase(phrase) {
  if(typeof phrase!=='string'||phrase.trim().length<16) throw new Error('Use a recovery passphrase of at least 16 characters.');
  return phrase;
}
async function derive(phrase,salt,crypto) {
  const material=await crypto.subtle.importKey('raw',enc.encode(validatePhrase(phrase)),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
function aad(keyId) { return enc.encode(`${FORMAT}|${VERSION}|${keyId}|AES-256-GCM|PBKDF2-SHA-256`); }
async function makeEnvelope(raw,keyId,phrase,crypto) {
  const salt=crypto.getRandomValues(new Uint8Array(16)), nonce=crypto.getRandomValues(new Uint8Array(12)), wrapping=await derive(phrase,salt,crypto);
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce,additionalData:aad(keyId),tagLength:128},wrapping,raw);
  const fingerprint=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
  return {format:FORMAT,version:VERSION,keyId,kdf:{name:'PBKDF2',hash:'SHA-256',iterations:ITERATIONS,salt:b64(salt)},cipher:{name:'AES-GCM',bits:256,nonce:b64(nonce),tagBits:128},fingerprint:b64(fingerprint),wrappedKey:b64(ciphertext)};
}
export async function unwrapRecoveryEnvelope(envelope,phrase,{crypto:provider}={}) {
  const crypto=cryptoApi(provider);
  if(!envelope||envelope.format!==FORMAT||envelope.version!==VERSION||typeof envelope.keyId!=='string'||!envelope.keyId||envelope.keyId.length>128||envelope.kdf?.name!=='PBKDF2'||envelope.kdf.hash!=='SHA-256'||envelope.kdf.iterations!==ITERATIONS||envelope.cipher?.name!=='AES-GCM'||envelope.cipher.bits!==256) throw new Error('Recovery envelope is invalid or unsupported.');
  let raw;
  try {
    const salt=unb64(envelope.kdf.salt),nonce=unb64(envelope.cipher.nonce),ciphertext=unb64(envelope.wrappedKey),fingerprint=unb64(envelope.fingerprint);
    if(salt.length!==16||nonce.length!==12||ciphertext.length!==48||fingerprint.length!==32)throw new Error('Invalid recovery envelope lengths');
    const wrapping=await derive(phrase,salt,crypto);
    raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:nonce,additionalData:aad(envelope.keyId),tagLength:128},wrapping,ciphertext));
  } catch { throw new Error('Recovery passphrase is incorrect or the recovery envelope is damaged.'); }
  if(raw.length!==32||!equal(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),unb64(envelope.fingerprint))) throw new Error('Recovery envelope integrity check failed.');
  return {raw,keyId:envelope.keyId};
}
export class BackupKeyManager {
  constructor({indexedDB=globalThis.indexedDB,crypto:provider,dbName='lndBackupKeysV1'}={}) { this.indexedDB=indexedDB; this.crypto=cryptoApi(provider); this.dbName=dbName; if(!indexedDB)throw new Error('IndexedDB is unavailable'); }
  async db() { return new Promise((resolve,reject)=>{ const r=this.indexedDB.open(this.dbName,1); r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('keys'))r.result.createObjectStore('keys',{keyPath:'id'});}; r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error||new Error('Backup key store could not be opened')); r.onblocked=()=>reject(new Error('Backup key store upgrade is blocked')); }); }
  async get(id='current') { const db=await this.db(); try{return await new Promise((resolve,reject)=>{const tx=db.transaction('keys','readonly'),r=tx.objectStore('keys').get(id);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();} }
  async put(record) { const db=await this.db(); try{await new Promise((resolve,reject)=>{const tx=db.transaction('keys','readwrite');tx.objectStore('keys').put(record);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Backup key storage failed'));});}finally{db.close();} }
  async status() { const r=await this.get(); return r?{configured:true,keyId:r.keyId,hasRecoveryEnvelope:!!r.envelope,recoveryVerified:!!r.recoveryVerified,ready:!!r.recoveryVerified}:{configured:false,ready:false}; }
  async currentKey({requireVerified=true}={}) { const r=await this.get(); if(!r?.key||(requireVerified&&!r.recoveryVerified)) return null; return {key:r.key,keyId:r.keyId}; }
  async recoveryEnvelope() { const r=await this.get(); return r?.envelope||null; }
  async confirmOffDeviceRecoveryCopy() { const r=await this.get();if(!r?.key||!r.envelope)throw new Error('Recovery envelope is not configured.');r.recoveryVerified=true;r.recoveryVerifiedAt=new Date().toISOString();await this.put(r);return this.status(); }
  async initialize(passphrase,{crypto:provider}={}) {
    if(await this.get()) throw new Error('A recovery key is already configured. Use Change Recovery Passphrase to replace its envelope.');
    const crypto=cryptoApi(provider||this.crypto), raw=crypto.getRandomValues(new Uint8Array(32)), keyId=crypto.randomUUID();
    try {
      const envelope=await makeEnvelope(raw,keyId,passphrase,crypto);
      const verified=await unwrapRecoveryEnvelope(envelope,passphrase,{crypto});
      if(!equal(raw,verified.raw)) throw new Error('Recovery passphrase verification failed.');
      const key=await crypto.subtle.importKey('raw',raw,{name:'HKDF'},false,['deriveKey']);
      await this.put({id:'current',key,keyId,envelope,recoveryVerified:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
      return {key,keyId,envelope,verified:true};
    } finally { raw.fill(0); }
  }
  async changeRecoveryPassphrase(currentPhrase,nextPhrase) {
    const record=await this.get(); if(!record?.envelope||!record.key) throw new Error('Backup recovery key is not configured.');
    const unlocked=await unwrapRecoveryEnvelope(record.envelope,currentPhrase,{crypto:this.crypto});
    let check;
    try {
      const key=await this.crypto.subtle.importKey('raw',unlocked.raw,{name:'HKDF'},false,['deriveKey']);
      const replacement=await makeEnvelope(unlocked.raw,record.keyId,nextPhrase,this.crypto);
      check=await unwrapRecoveryEnvelope(replacement,nextPhrase,{crypto:this.crypto});
      if(!equal(unlocked.raw,check.raw)) throw new Error('New recovery passphrase verification failed.');
      await this.put({...record,key,envelope:replacement,updatedAt:new Date().toISOString()});
      return {keyId:record.keyId,envelope:replacement,verified:true};
    } finally { unlocked.raw.fill(0); check?.raw.fill(0); }
  }
  async recover(envelopeInput,passphrase) {
    let envelope=envelopeInput;
    if(envelopeInput instanceof Blob) { try{envelope=JSON.parse(await envelopeInput.text());}catch{throw new Error('Recovery envelope file is not valid JSON.');} }
    const opened=await unwrapRecoveryEnvelope(envelope,passphrase,{crypto:this.crypto});
    try {
      const existing=await this.get();
      if(existing?.keyId&&existing.keyId!==opened.keyId) throw new Error('This device already has a different backup key. Resolve the existing key before importing a different recovery envelope.');
      const key=await this.crypto.subtle.importKey('raw',opened.raw,{name:'HKDF'},false,['deriveKey']);
      await this.put({id:'current',key,keyId:opened.keyId,envelope,recoveryVerified:true,recoveryVerifiedAt:new Date().toISOString(),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),recoveredAt:new Date().toISOString()});
      return {key,keyId:opened.keyId,verified:true};
    } finally { opened.raw.fill(0); }
  }
  static downloadEnvelope(envelope,downloadFn=globalThis.download) {
    const blob=new Blob([JSON.stringify(envelope,null,2)],{type:'application/vnd.lnd.key-recovery+json'});
    if(typeof downloadFn==='function') downloadFn(blob,`lnd-backup-recovery-${envelope.keyId}.lndkey`);
    return blob;
  }
}
