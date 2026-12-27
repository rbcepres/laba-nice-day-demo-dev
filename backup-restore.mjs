import { validateBackup, validateLegacyJsonBackup, prepareIdentitySafeRestore } from './backup-engine.mjs';

/**
 * Coordinates a replacement restore across LocalStorage and IndexedDB via a durable
 * journal supplied by the application. It deliberately avoids claiming a native
 * cross-store transaction: the journal records both before and after snapshots, and
 * startup recovery rolls an interrupted replacement back to its known-good state.
 */
export class RestoreCoordinator {
  constructor({ ports, authorize, createSafetyBackup, validateBusinessData, prepareIdentityState } = {}) {
    if (!ports?.journal || !ports?.readState || !ports?.writeState || !ports?.readMedia || !ports?.replaceMedia) throw new TypeError('Durable restore ports are required');
    this.ports = ports; this.authorize = authorize; this.createSafetyBackup = createSafetyBackup;
    this.validateBusinessData = validateBusinessData; this.prepareIdentityState = prepareIdentityState;
  }
  async inspect(file, options = {}) {
    if (typeof this.authorize !== 'function' || !(await this.authorize('backup.restore'))) throw new Error('Owner authorization is required to restore a backup');
    const parsed = options.legacyJson
      ? validateLegacyJsonBackup(JSON.parse(await file.text()), { maxSchemaVersion: options.maxLegacySchemaVersion || 21, validateData: options.validateLegacyData })
      : await validateBackup(file, { password: options.password, cryptoKey: options.cryptoKey, keyId: options.keyId, validateState: this.validateBusinessData });
    return { parsed, prepareLegacyIdentity: options.prepareLegacyIdentity || null };
  }
  async stage(inspected) {
    if (typeof this.authorize !== 'function' || !(await this.authorize('backup.restore'))) throw new Error('Fresh owner authorization is required to stage a restore');
    let current = await this.ports.readState();
    const hasExistingData = !!current && Object.keys(current).length > 0;
    if (hasExistingData) {
      if (typeof this.createSafetyBackup !== 'function') throw new Error('A verified pre-restore backup is required before replacing existing data');
      const safety = await this.createSafetyBackup();
      if (safety?.verified !== true) throw new Error('Pre-restore backup was not verified; existing data was not changed');
      // The safety-copy workflow may take time or open nested dialogs. Capture the
      // rollback snapshot after it completes so any concurrent same-origin save is kept.
      current = await this.ports.readState();
    }
    const { parsed } = inspected || {};
    if (!parsed) throw new Error('Validated restore preview is missing');
    const data = inspected.prepareLegacyIdentity
      ? await inspected.prepareLegacyIdentity(parsed.data)
      : this.prepareIdentityState ? await this.prepareIdentityState(parsed.state || parsed.data, current) : prepareIdentitySafeRestore(parsed.state || parsed.data, current);
    if (!data || typeof data !== 'object') throw new Error('Restored identity state is invalid');
    if (typeof this.validateBusinessData === 'function') {
      const result = await this.validateBusinessData(data, parsed.manifest || null);
      if (result !== true) throw new Error(typeof result === 'string' ? result : 'Restored business data failed validation');
    }
    const beforeMedia = await this.ports.readMedia();
    const afterMedia = parsed.media || [];
    const journal = {
      id: 'active-restore', status: 'prepared', createdAt: new Date().toISOString(),
      previousState: current ?? null, previousMedia: beforeMedia, nextState: data, nextMedia: afterMedia,
      manifest: parsed.manifest || { kind: 'legacy-json', schemaVersion: parsed.schemaVersion }, warning: parsed.warning || null
    };
    await this.ports.journal.save(journal);
    return { id: journal.id, status: 'prepared', warning: journal.warning, summary: parsed.manifest || { kind: 'legacy-json', schemaVersion: parsed.schemaVersion } };
  }
  async prepare(file, options = {}) { return this.stage(await this.inspect(file, options)); }
  async commit(id = 'active-restore') {
    if (!(await this.authorize?.('backup.restore'))) throw new Error('Fresh owner authorization is required to commit a restore');
    const journal = await this.ports.journal.load(id);
    if (!journal || journal.status !== 'prepared') throw new Error('No prepared restore is available');
    journal.status = 'applying'; await this.ports.journal.save(journal);
    try {
      await this.ports.writeState(journal.nextState);
      journal.status = 'state-applied'; await this.ports.journal.save(journal);
      await this.ports.replaceMedia(journal.nextMedia);
      journal.status = 'media-applied'; await this.ports.journal.save(journal);
      const current = await this.ports.readState();
      if (JSON.stringify(current) !== JSON.stringify(journal.nextState)) throw new Error('Restored application state did not verify after write');
      await this.ports.verifyMedia?.(journal.nextMedia);
      journal.status = 'committed'; journal.committedAt = new Date().toISOString(); await this.ports.journal.save(journal);
      await this.clearJournalPayload(journal);
      return { ok: true, status: 'committed' };
    } catch (error) {
      await this.rollback(journal, error);
      throw new Error(`Restore failed; prior data was recovered: ${error?.message || 'unknown error'}`);
    }
  }
  async rollback(journal, cause) {
    journal.status = 'recovering'; journal.failure = String(cause?.message || cause || 'restore interrupted').slice(0, 300);
    await this.ports.journal.save(journal);
    await this.ports.writeState(journal.previousState);
    await this.ports.replaceMedia(journal.previousMedia);
    journal.status = 'rolled-back'; journal.recoveredAt = new Date().toISOString(); await this.ports.journal.save(journal);
    await this.clearJournalPayload(journal);
    return { recovered: true };
  }
  async clearJournalPayload(journal) {
    journal.previousState = null; journal.previousMedia = []; journal.nextState = null; journal.nextMedia = [];
    await this.ports.journal.save(journal);
  }
  async recoverInterrupted() {
    const journal = await this.ports.journal.load('active-restore');
    if (!journal) return { recovered: false, status: 'none' };
    if (journal.status === 'committed' || journal.status === 'rolled-back') {
      if (journal.previousState !== null || journal.previousMedia?.length || journal.nextState !== null || journal.nextMedia?.length) await this.clearJournalPayload(journal);
      return { recovered: false, status: journal.status };
    }
    await this.rollback(journal, `startup recovery from ${journal.status}`);
    return { recovered: true, status: 'rolled-back' };
  }
}

function openDb(indexedDB, name, version, createStore) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, version);
    request.onupgradeneeded = () => createStore?.(request.result);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error(`Could not open ${name}`));
    request.onblocked = () => reject(new Error(`${name} upgrade was blocked by another open connection`));
  });
}
async function allRecords(indexedDB, name, storeName, keyPath) {
  const db = await openDb(indexedDB, name, 1, result => { if (!result.objectStoreNames.contains(storeName)) result.createObjectStore(storeName, { keyPath }); });
  try {
    if (!db.objectStoreNames.contains(storeName)) return [];
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly'), req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []); req.onerror = () => reject(req.error);
      tx.onabort = () => reject(tx.error || new Error('IndexedDB read aborted'));
    });
  } finally { db.close(); }
}
async function replaceRecords(indexedDB, name, storeName, keyPath, records) {
  const db = await openDb(indexedDB, name, 1, result => { if (!result.objectStoreNames.contains(storeName)) result.createObjectStore(storeName, { keyPath }); });
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite'), store = tx.objectStore(storeName);
      store.clear(); for (const record of records) store.put(record);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed')); tx.onabort = () => reject(tx.error || new Error('IndexedDB write aborted'));
    });
  } finally { db.close(); }
}

/** Browser ports: durable restore journal plus the app's two dedicated media databases. */
export function createBrowserRestorePorts({ indexedDB = globalThis.indexedDB, localStorage = globalThis.localStorage, stateKey = 'lndPublicDemo' } = {}) {
  if (!indexedDB || !localStorage) throw new Error('Browser storage is unavailable');
  const journal = {
    async save(value) { await replaceRecords(indexedDB, 'lndBackupRestoreJournalV1', 'journal', 'id', [value]); },
    async load(id) { return (await allRecords(indexedDB, 'lndBackupRestoreJournalV1', 'journal', 'id')).find(x => x.id === id) || null; }
  };
  return {
    journal,
    async readState() { const raw = localStorage.getItem(stateKey); return raw === null ? null : JSON.parse(raw); },
    async writeState(value) { if (value === null) localStorage.removeItem(stateKey); else localStorage.setItem(stateKey, JSON.stringify(value)); },
    async readMedia() {
      const proofs = (await allRecords(indexedDB, 'lndDevPaymentProofsV1', 'proofs', 'id')).filter(x => x?.blob instanceof Blob).map(r => ({ id: String(r.id), kind: 'payment-proof', relatedId: String(r.txnId ?? ''), mimeType: r.blob.type, metadata: { txnId: r.txnId, ref: r.ref, date: r.date, createdAt: r.createdAt }, blob: r.blob }));
      const qr = (await allRecords(indexedDB, 'lndMerchantGcashQrV1', 'images', 'id')).filter(x => x?.blob instanceof Blob).map(r => ({ id: String(r.id), kind: 'merchant-gcash-qr', relatedId: null, mimeType: r.mimeType || r.blob.type, metadata: { updatedAt: r.updatedAt }, blob: r.blob }));
      return [...proofs, ...qr];
    },
    async replaceMedia(items) {
      const proofRecords = [], qrRecords = [];
      for (const item of items || []) {
        if (!(item.blob instanceof Blob)) throw new Error('Restored media item is missing its image data');
        if (item.kind === 'payment-proof') proofRecords.push({ id: item.id, txnId: item.metadata?.txnId ?? item.relatedId, ref: item.metadata?.ref || '', date: item.metadata?.date || '', createdAt: item.metadata?.createdAt || Date.now(), blob: item.blob });
        else if (item.kind === 'merchant-gcash-qr') qrRecords.push({ id: 'merchant-gcash-qr', blob: item.blob, mimeType: item.mimeType || item.blob.type, updatedAt: item.metadata?.updatedAt || Date.now() });
        else throw new Error(`Unsupported media kind ${String(item.kind)}`);
      }
      await replaceRecords(indexedDB, 'lndDevPaymentProofsV1', 'proofs', 'id', proofRecords);
      await replaceRecords(indexedDB, 'lndMerchantGcashQrV1', 'images', 'id', qrRecords);
    },
    async verifyMedia(expected) {
      const current = await this.readMedia();
      if (current.length !== (expected || []).length) throw new Error('Restored media record count did not verify');
      const sizes = new Map(current.map(x => [`${x.kind}:${x.id}`, x.blob.size]));
      for (const item of expected || []) if (sizes.get(`${item.kind}:${item.id}`) !== item.blob.size) throw new Error(`Restored media did not verify (${String(item.id).slice(0, 80)})`);
      return true;
    }
  };
}
