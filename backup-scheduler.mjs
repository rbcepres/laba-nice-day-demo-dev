/** Best-effort browser/PWA scheduler; execution is triggered only while LND is running/reopened. */
function manilaDate(date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
const DIRTY_MARKER_KEY = 'lndBackupDirtyMarkerV1';
export async function markBackupDataDirty(store, storage = globalThis.localStorage, at = new Date().toISOString()) {
  const marker = { id: globalThis.crypto.randomUUID(), at };
  // LocalStorage is synchronous with the app's existing save path. This marker
  // bridges a close/crash between that save and the following IndexedDB write.
  try { storage?.setItem(DIRTY_MARKER_KEY, JSON.stringify(marker)); } catch { /* IndexedDB remains the fallback when LocalStorage is full. */ }
  await store.markDirty(marker.at, marker.id);
  try { if (storage?.getItem(DIRTY_MARKER_KEY) === JSON.stringify(marker)) storage.removeItem(DIRTY_MARKER_KEY); } catch {}
  return marker;
}
export async function recoverBackupDirtyMarker(store, storage = globalThis.localStorage) {
  let raw;
  try { raw = storage?.getItem(DIRTY_MARKER_KEY); } catch { return false; }
  if (!raw) return false;
  let marker;
  try { marker = JSON.parse(raw); } catch { try { storage.removeItem(DIRTY_MARKER_KEY); } catch {} return false; }
  if (typeof marker?.id !== 'string' || !Number.isFinite(Date.parse(marker.at))) { try { storage.removeItem(DIRTY_MARKER_KEY); } catch {} return false; }
  await store.markDirty(marker.at, marker.id);
  try { if (storage.getItem(DIRTY_MARKER_KEY) === raw) storage.removeItem(DIRTY_MARKER_KEY); } catch {}
  return true;
}
export class BackupScheduler {
  constructor({ store, buildEncryptedBackup, adapter, now = () => new Date(), online = () => globalThis.navigator?.onLine !== false, locks = globalThis.navigator?.locks } = {}) {
    if (!store || typeof buildEncryptedBackup !== 'function' || !adapter) throw new TypeError('Scheduler store, encrypted backup builder and cloud adapter are required');
    this.store = store; this.buildEncryptedBackup = buildEncryptedBackup; this.adapter = adapter; this.now = now; this.online = online; this.locks = locks; this.running = null;
  }
  async runExclusive(work) {
    if (this.running) return this.running;
    const task = this.locks?.request ? this.locks.request('lnd-backup-job', { ifAvailable: true }, lock => lock ? work() : ({ status: 'already-running' })) : work();
    this.running = Promise.resolve(task).finally(() => { this.running = null; });
    return this.running;
  }
  async status() { return this.store.readStatus(); }
  async noteDataChanged(at = this.now().toISOString()) { await this.store.markDirty(at); }
  async runDue({ trigger = 'reopen' } = {}) {
    const settings = await this.store.readSettings();
    if (!settings?.automaticEnabled) return { status: 'disabled' };
    const now = this.now(), status = await this.store.readStatus();
    // At most one routine hourly attempt per hour. Failed/pending jobs retry on
    // reconnect or reopen, while data-change events only honor the hourly window.
    const hourlyAnchor = status.lastSuccessfulAt || status.lastAttemptAt;
    const dirtyDue = status.dirtyAt && (!hourlyAnchor || now - new Date(hourlyAnchor) >= 60 * 60 * 1000);
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(p => [p.type, p.value]));
    const day = `${parts.year}-${parts.month}-${parts.day}`, endOfDayDue = status.lastDailyAttempt !== day && Number(parts.hour) >= (settings.endOfDayHour ?? 22);
    const pending = await this.store.readPending();
    if (pending && trigger === 'data-change' && hourlyAnchor && now - new Date(hourlyAnchor) < 60 * 60 * 1000) return { status: 'not-due', reason: 'hourly-limit' };
    if (!pending && !dirtyDue && !endOfDayDue) return { status: 'not-due' };
    return this.runExclusive(() => this.process({ trigger, daily: !!endOfDayDue, pending }));
  }
  async backupNow() { const pending = await this.store.readPending(); return this.runExclusive(() => this.process({ trigger: 'manual', daily: false, pending })); }
  async process({ trigger, daily, pending }) {
    let job = pending;const totalStarted=globalThis.performance?.now?.()??Date.now();let buildDurationMs=0,uploadVerifyDurationMs=0;
    try {
      if (!job) {
        const snapshotStatus=await this.store.readStatus();
        const buildStarted=globalThis.performance?.now?.()??Date.now();
        const built = await this.buildEncryptedBackup({ trigger, createdAt: this.now().toISOString() });
        buildDurationMs=(globalThis.performance?.now?.()??Date.now())-buildStarted;
        if (!(built?.blob instanceof Blob) || built.encrypted !== true) throw new Error('Cloud backup builder must return an encrypted portable backup');
        job = { id: crypto.randomUUID(), createdAt: this.now().toISOString(), trigger, blob: built.blob, digest: built.digest, kind: built.kind || 'full', resumeSession: null, coversDirtyGeneration:snapshotStatus.dirtyGeneration||0, buildDurationMs, generationDurationMs:built.generationDurationMs??buildDurationMs, validationDurationMs:built.validationDurationMs??null };
        await this.store.savePending(job);
      }
      if (!this.online()) { await this.store.writeStatus({ state: 'pending', lastAttemptAt: this.now().toISOString(), pendingId: job.id, reason: 'offline' }); return { status: 'pending', reason: 'offline' }; }
      const auth = await this.adapter.authorizationStatus();
      if (!auth.authorized) { await this.store.writeStatus({ state: 'authorization-required', lastAttemptAt: this.now().toISOString(), pendingId: job.id }); return { status: 'authorization-required' }; }
      await this.store.writeStatus({ state: 'uploading', lastAttemptAt: this.now().toISOString(), pendingId: job.id });
      const uploadStarted=globalThis.performance?.now?.()??Date.now();
      const result = await this.adapter.upload(job.blob, { name: `lnd-backup-${job.createdAt.replace(/[:.]/g,'-')}.lndbackup`, kind: job.kind, digest: job.digest, resumeSession: job.resumeSession,
        onSession: async uri => { job.resumeSession = uri; await this.store.savePending(job); }, onProgress: p => this.store.writeStatus({ state: 'uploading', pendingId: job.id, acknowledgedBytes: p.acknowledgedBytes, totalBytes: p.totalBytes, lastAttemptAt: this.now().toISOString() }) });
      if (result?.verified !== true || !result.id) throw new Error('Cloud backup upload was not independently verified');
      uploadVerifyDurationMs=(globalThis.performance?.now?.()??Date.now())-uploadStarted;
      const record = { id: result.id, name: result.name, createdAt: result.createdTime || job.createdAt, kind: job.kind, digest: job.digest, verified: true, managedByLnd: true, pinned: false };
      await this.store.recordVerifiedBackup(record);
      await this.store.clearPending(job.id);
      const latestStatus=await this.store.readStatus(),dirtyStillCurrent=(latestStatus.dirtyGeneration||0)>(job.coversDirtyGeneration||0);
      const nextStatus = { ...latestStatus, state: 'success', lastAttemptAt: this.now().toISOString(), lastSuccessfulAt: this.now().toISOString(), lastBackupId: result.id, dirtyAt:dirtyStillCurrent?latestStatus.dirtyAt:null, lastBuildDurationMs:job.buildDurationMs||buildDurationMs||null, lastGenerationDurationMs:job.generationDurationMs||null, lastValidationDurationMs:job.validationDurationMs||null, lastUploadVerifyDurationMs:uploadVerifyDurationMs, lastTotalDurationMs:(globalThis.performance?.now?.()??Date.now())-totalStarted, lastBackupBytes:job.blob.size };
      if (daily) nextStatus.lastDailyAttempt = manilaDate(this.now());
      await this.store.writeStatus(nextStatus);
      let retentionWarning = null;
      if(!this.adapter.serverManagedRetention){try { await this.applyRetention(); } catch (cleanupError) { retentionWarning = String(cleanupError?.message || cleanupError).slice(0, 240); const latest = await this.store.readStatus(); await this.store.writeStatus({ ...latest, state: 'success', retentionWarning }); }}
      return { status: 'verified', backup: record, retentionWarning };
    } catch (error) {
      await this.store.writeStatus({ state: this.online() ? 'failed' : 'pending', lastAttemptAt: this.now().toISOString(), pendingId: job?.id || null, error: String(error?.message || error).slice(0, 300) });
      return { status: this.online() ? 'failed' : 'pending', error: String(error?.message || error) };
    }
  }
  async applyRetention() {
    const [local, remote] = await Promise.all([this.store.listBackups(), this.adapter.listBackups()]);
    const settings=await this.store.readSettings();
    const localById = new Map((local || []).map(x => [x.id, x]));
    const records = (remote || []).map(x => ({ ...x, managedByLnd: x.managedByLnd === true || x.appProperties?.lndManaged === 'true', verified: x.verified === true || x.appProperties?.lndVerified === 'true', pinned: x.pinned === true || x.appProperties?.lndPinned === 'true' || localById.get(x.id)?.pinned === true, createdAt: x.createdAt || x.createdTime || localById.get(x.id)?.createdAt }));
    const plan = retentionPlan(records, this.now(),settings.retention||{});
    for (const item of plan.delete) {
      if (!item.managedByLnd || item.pinned || !plan.verifiedCurrent || item.id === plan.lastKnownGoodId) continue;
      await this.adapter.deleteBackup(item.id);
      await this.store.removeBackupRecord(item.id);
    }
    return plan;
  }
}

export function retentionPlan(records, now = new Date(), { daily = 7, weekly = 4, monthly = 3 } = {}) {
  const sorted = (records || []).filter(x => x?.verified && x.managedByLnd && Number.isFinite(Date.parse(x.createdAt))).slice().sort((a,b) => Date.parse(b.createdAt)-Date.parse(a.createdAt));
  const keep = new Set(sorted.filter(x => x.pinned).map(x => x.id));
  if (sorted[0]) keep.add(sorted[0].id); // current rolling / latest checkpoint
  const localDay = d => new Date(d).toISOString().slice(0,10);
  const week = d => { const x = new Date(d); x.setUTCHours(0,0,0,0); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay()+6)%7)); return x.toISOString().slice(0,10); };
  const month = d => `${new Date(d).getUTCFullYear()}-${String(new Date(d).getUTCMonth()+1).padStart(2,'0')}`;
  for (const [key, limit] of [[localDay,daily],[week,weekly],[month,monthly]]) {
    const seen = new Set();
    for (const item of sorted) { const period=key(item.createdAt); if (!seen.has(period) && seen.size < limit) { seen.add(period); keep.add(item.id); } }
  }
  const lastKnownGoodId = sorted[0]?.id || null;
  const protectedIds = new Set(keep); if (lastKnownGoodId) protectedIds.add(lastKnownGoodId);
  return { keep: [...protectedIds], delete: sorted.filter(x => !protectedIds.has(x.id)), verifiedCurrent: sorted.some(x => x.verified), lastKnownGoodId };
}

export class IndexedDbBackupStore {
  constructor({ indexedDB = globalThis.indexedDB, dbName = 'lndBackupJobsV1' } = {}) {
    if (!indexedDB) throw new Error('IndexedDB is unavailable'); this.indexedDB = indexedDB; this.dbName = dbName;
  }
  async db() {
    return new Promise((resolve, reject) => {
      const request = this.indexedDB.open(this.dbName, 1);
      request.onupgradeneeded = () => { const db=request.result; if(!db.objectStoreNames.contains('control'))db.createObjectStore('control',{keyPath:'id'}); if(!db.objectStoreNames.contains('pending'))db.createObjectStore('pending',{keyPath:'id'}); if(!db.objectStoreNames.contains('backups'))db.createObjectStore('backups',{keyPath:'id'}); };
      request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error||new Error('Backup job database could not be opened')); request.onblocked=()=>reject(new Error('Backup job database upgrade is blocked'));
    });
  }
  async get(storeName,id) { const db=await this.db(); try{return await new Promise((resolve,reject)=>{const tx=db.transaction(storeName,'readonly'),r=tx.objectStore(storeName).get(id);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()} }
  async all(storeName) { const db=await this.db(); try{return await new Promise((resolve,reject)=>{const tx=db.transaction(storeName,'readonly'),r=tx.objectStore(storeName).getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()} }
  async put(storeName,value) { const db=await this.db(); try{await new Promise((resolve,reject)=>{const tx=db.transaction(storeName,'readwrite');tx.objectStore(storeName).put(value);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Backup state write aborted'))})}finally{db.close()} }
  async delete(storeName,id) { const db=await this.db(); try{await new Promise((resolve,reject)=>{const tx=db.transaction(storeName,'readwrite');tx.objectStore(storeName).delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()} }
  async readSettings() { return (await this.get('control','settings'))?.value || { automaticEnabled: true, endOfDayHour: 22, remindersEnabled:true, reminderAfterHours:24, retention: { daily: 7, weekly: 4, monthly: 3 } }; }
  async saveSettings(value) { const limit=(n,min,max,fallback)=>Math.max(min,Math.min(max,Math.trunc(Number(n??fallback)||fallback)));await this.put('control',{ id:'settings', value:{ automaticEnabled:value.automaticEnabled===true, endOfDayHour:limit(value.endOfDayHour,0,23,22), remindersEnabled:value.remindersEnabled!==false, reminderAfterHours:[12,24,48].includes(Number(value.reminderAfterHours))?Number(value.reminderAfterHours):24, retention:{ daily:limit(value.retention?.daily,1,90,7),weekly:limit(value.retention?.weekly,1,52,4),monthly:limit(value.retention?.monthly,1,36,3) } } }); }
  async readStatus() { return (await this.get('control','status'))?.value || { state:'never', dirtyAt:null, dirtyGeneration:0 }; }
  async writeStatus(value) {
    const db=await this.db();try{await new Promise((resolve,reject)=>{const tx=db.transaction('control','readwrite'),store=tx.objectStore('control'),request=store.get('status');request.onsuccess=()=>{const old=request.result?.value||{state:'never',dirtyAt:null,dirtyGeneration:0},next={...old,...value};if((old.dirtyGeneration||0)>(value.dirtyGeneration||0)){next.dirtyGeneration=old.dirtyGeneration;next.dirtyAt=old.dirtyAt}store.put({id:'status',value:next})};request.onerror=()=>reject(request.error);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Backup status write failed'));tx.onabort=()=>reject(tx.error||new Error('Backup status update aborted'))})}finally{db.close()}
  }
  async markDirty(at, markerId = null) {
    const db=await this.db();try{await new Promise((resolve,reject)=>{const tx=db.transaction('control','readwrite'),store=tx.objectStore('control'),request=store.get('status');request.onsuccess=()=>{const old=request.result?.value||{state:'never',dirtyGeneration:0};if(markerId&&old.lastDirtyMarkerId===markerId)return;store.put({id:'status',value:{...old,dirtyAt:at,dirtyGeneration:(old.dirtyGeneration||0)+1,...(markerId?{lastDirtyMarkerId:markerId}:{})}})};request.onerror=()=>reject(request.error);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Backup dirty marker failed'));tx.onabort=()=>reject(tx.error||new Error('Backup dirty marker aborted'))})}finally{db.close()}
  }
  async readPending() { return (await this.all('pending')).sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt)))[0] || null; }
  async savePending(value) { await this.put('pending',value); }
  async clearPending(id) { await this.delete('pending',id); }
  async recordVerifiedBackup(value) { if(value.verified!==true||value.managedByLnd!==true)throw new Error('Only verified LND backups can be recorded'); await this.put('backups',value); }
  async listBackups() { return this.all('backups'); }
  async removeBackupRecord(id) { await this.delete('backups',id); }
  async pinBackup(id,pinned) { const item=await this.get('backups',id); if(!item||item.verified!==true)throw new Error('Only verified backups can be pinned'); item.pinned=!!pinned; await this.put('backups',item); return item; }
}
