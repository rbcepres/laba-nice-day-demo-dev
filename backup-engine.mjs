/* Portable LND backup primitives. Browser-only module; no provider or UI side effects. */
import { sha256 as incrementalSha256 } from './vendor/noble-hashes-2.5.1/sha2.js';
export const BACKUP_FORMAT = 'LND-BACKUP';
export const BACKUP_VERSION = 1;
const MAGIC = new TextEncoder().encode('LNDBKP1\n');
const DEFAULT_CHUNK_BYTES = 1024 * 1024;
const DEFAULT_KDF_ITERATIONS = 600_000;
const OMIT_KEYS = new Set(['pinhash','legacypinhash','pinverifier','pinsalt','credential','credentials','credentialverifier','credentialsalt','recoverycode','recoveryverifier','recoverysalt','recoverykey','recoverykeyverifier','authfailures','authlocklevel','authlockeduntil','authlockout','session','sessions','approvalgrants','temporaryapprovals','pendingapproval','accesstoken','refreshtoken','oauthtoken','oauthtokens','clientsecret','backuppassword','encryptionkey','privatekey','tokenverifier']);
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: true });

function cryptoApi(provider) {
  const c = provider || globalThis.crypto;
  if (!c?.subtle || !c?.getRandomValues) throw new Error('Web Crypto is unavailable in this environment');
  return c;
}
function clone(value) { return structuredClone(value); }
function isSensitiveKey(key) {
  const normalized = key.replace(/[^a-z0-9]/gi, '').toLowerCase();
  return OMIT_KEYS.has(normalized) || /^(?:pin|legacy)(?:hash|verifier|salt)$/.test(normalized) || /^(?:credential|credentials)(?:hash|verifier|salt|secret)$/.test(normalized) || /^(?:recovery|ownerrecovery)(?:code|verifier|salt|key|keyverifier)$/.test(normalized) || /^(?:oauth|access|refresh)(?:token|credential)$/.test(normalized) || /^(?:password|passphrase|secret|secretkey|privatekey|encryptionkey)$/.test(normalized);
}
function sanitizeValue(value) {
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [key, child] of Object.entries(value)) if (!isSensitiveKey(key)) out[key] = sanitizeValue(child);
  return out;
}
export function credentialFreeSnapshot(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) throw new TypeError('Application state must be an object');
  const out = sanitizeValue(clone(state));
  out.session = { userId: null, shiftUserId: null, shiftStart: null, locked: true };
  if (Array.isArray(out.users)) for (const user of out.users) {
    user.pinSetupRequired = true;
    user.mustChangePin = true;
  }
  return out;
}

/** Merge local authentication only by stable ID; imported identity/role data never elevates it. */
export function prepareIdentitySafeRestore(importedState, existingState = null) {
  const restored = credentialFreeSnapshot(importedState);
  const validRoles = new Set(['sysadmin','owner','manager','admin','attendant']);
  const localUsers = Array.isArray(existingState?.users) ? existingState.users : [];
  const localById = new Map(localUsers.filter(u => typeof u.id === 'string').map(u => [u.id, u]));
  const seen = new Set();
  const safeUsers = [];
  for (const imported of restored.users || []) {
    if (typeof imported.id !== 'string' || !imported.id || seen.has(imported.id) || !validRoles.has(imported.role)) throw new Error('Backup user identities or roles are invalid');
    seen.add(imported.id);
    const next = { ...imported };
    const local = localById.get(next.id);
    if (local) {
      // Keep locally authoritative identity, permissions and all local authentication state.
      for (const key of ['credential','pinHash','legacyPinHash','recoveryVerifier','authFailures','authLockLevel','authLockedUntil','pinSetupRequired','mustChangePin','restorePinSetupRequired','name','role','active']) {
        if (local[key] !== undefined) next[key] = clone(local[key]); else delete next[key];
      }
    } else {
      next.pinSetupRequired = true; next.mustChangePin = true; next.restorePinSetupRequired = true;
    }
    safeUsers.push(next);
  }
  // Do not silently remove locally configured identities during a historical replacement restore.
  for (const local of localUsers) if (!seen.has(local.id)) safeUsers.push(clone(local));
  if (!safeUsers.some(u => u.active !== false && u.role === 'owner')) {
    const randomId = globalThis.crypto?.randomUUID?.() || `owner-bootstrap-${Date.now()}-${Math.random().toString(36).slice(2,10)}`;
    safeUsers.push({ id: randomId, name: 'Owner (complete setup)', role: 'owner', active: true, pinSetupRequired: true, mustChangePin: true, restorePinSetupRequired: true });
  }
  restored.users = safeUsers;
  const hasLocalOwnerCredential = localUsers.some(u => u.active !== false && u.role === 'owner' && u.credential && !u.pinSetupRequired && !u.mustChangePin);
  restored.authBootstrapRequired = !hasLocalOwnerCredential;
  restored.session = { userId: null, shiftUserId: null, shiftStart: null, locked: true };
  delete restored.approvalGrants; delete restored.temporaryApprovals; delete restored.pendingApproval;
  return restored;
}

function configurationOnlySnapshot(state) {
  const safe = credentialFreeSnapshot(state);
  const inventory = safe.inventory || {};
  const stockKey = /^(?:stock(?:Qty|Quantity|Pc|Ml|G|Ticks)?|quantity(?:Ticks)?|opened(?:Qty|Remaining|RemainingMl|Ticks|Lots)?|unopenedCounts?|openedLots|loose(?:Ticks|Quantity)?|balance(?:Ticks)?|balances|currentStock|qtyMl|movements|legacyMovements|exceptions|operations|consumptionMarkers)$/i;
  const stripBalances = value => {
    if (Array.isArray(value)) return value.map(stripBalances);
    if (!value || typeof value !== 'object') return value;
    const out = {};
    for (const [key, child] of Object.entries(value)) if (!stockKey.test(key)) out[key] = stripBalances(child);
    return out;
  };
  const products = stripBalances(inventory.products || []);
  const core = safe.inventoryCore;
  const inventoryCore = core && typeof core === 'object' ? {
    modelVersion: core.modelVersion, mode: core.mode, automaticDeduction: core.automaticDeduction,
    packageOpeningPolicy: core.packageOpeningPolicy,
    products: (core.products || []).map(p => ({ id:p.id, name:p.name, category:p.category, baseUnit:p.baseUnit, lowStockTicks:p.lowStockTicks, approachingLowTicks:p.approachingLowTicks, active:p.active, consumption:sanitizeValue(p.consumption), preferredPackageId:p.preferredPackageId || null })),
    packageDefinitions: (core.packageDefinitions || []).map(p => ({ id:p.id, productId:p.productId, label:p.label, sizeTicks:p.sizeTicks, active:p.active }))
  } : null;
  return {
    schemaVersion: safe.schemaVersion,
    backupKind: 'configuration-only',
    catalog: safe.catalog || [],
    machines: safe.machines || [],
    uiSettings: safe.uiSettings || {},
    paymentSettings: safe.paymentSettings || {},
    printSettings: safe.printSettings || {},
    inventory: {
      mode: inventory.mode,
      automaticDeduction: inventory.automaticDeduction,
      packageOpeningPolicy: inventory.packageOpeningPolicy,
      defaults: inventory.defaults || {},
      products,
      packageDefinitions: inventory.packageDefinitions || inventory.packages || [],
      basicCategories: inventory.basicCategories || []
    },
    inventoryCore
  };
}

/** Apply configuration without replacing business data or any recorded stock/history. */
export function mergeConfigurationOnly(currentState, configuration) {
  if (!currentState || typeof currentState !== 'object' || !configuration || configuration.backupKind !== 'configuration-only') throw new Error('Configuration backup is invalid');
  for (const key of ['catalog','machines','uiSettings','paymentSettings','printSettings']) {
    if (Array.isArray(currentState[key]) !== Array.isArray(configuration[key]) || !configuration[key] || typeof configuration[key] !== typeof currentState[key]) throw new Error(`Configuration field ${key} is invalid`);
  }
  const next = clone(currentState);
  for (const key of ['catalog','machines','uiSettings','paymentSettings','printSettings']) next[key] = clone(configuration[key]);
  const incoming = configuration.inventoryCore;
  const existing = next.inventoryCore;
  if (incoming && existing) {
    if (incoming.modelVersion !== existing.modelVersion || incoming.mode !== existing.mode) throw new Error('Inventory mode or model differs. Change inventory mode separately before restoring configuration.');
    const products = new Map((existing.products || []).map(p => [p.id, p]));
    const definitions = new Map((existing.packageDefinitions || []).map(p => [p.id, p]));
    for (const imported of incoming.products || []) {
      const old = products.get(imported.id);
      if (old && old.baseUnit !== imported.baseUnit) throw new Error(`Base unit differs for ${imported.name}; configuration was not applied.`);
      if (!old) {
        products.set(imported.id, clone(imported));
        existing.balances[imported.id] = { looseTicks:0, openedLots:[], unopenedCounts:{} };
      } else products.set(imported.id, { ...old, ...clone(imported) });
    }
    for (const definition of incoming.packageDefinitions || []) {
      const old = definitions.get(definition.id);
      if (old && (old.productId !== definition.productId || old.sizeTicks !== definition.sizeTicks)) throw new Error(`Package identity or size differs for ${definition.label}; configuration was not applied.`);
      if (old) definitions.set(definition.id, { ...old, label:definition.label, active:definition.active });
      else {
        definitions.set(definition.id, clone(definition));
        const balance = existing.balances[definition.productId];
        if (!balance) throw new Error(`Package ${definition.label} refers to a missing product.`);
        balance.unopenedCounts[definition.id] = 0;
      }
    }
    for (const [id, product] of products) if (product.preferredPackageId && !definitions.has(product.preferredPackageId)) products.set(id, { ...product, preferredPackageId:null });
    existing.products = [...products.values()]; existing.packageDefinitions = [...definitions.values()];
    existing.automaticDeduction = incoming.automaticDeduction !== false;
    if (incoming.automaticDeduction !== undefined && typeof incoming.automaticDeduction !== 'boolean') throw new Error('Inventory automatic deduction setting is invalid.');
    if (incoming.packageOpeningPolicy !== undefined && !['always-confirm','remember-preferred','fully-automatic'].includes(incoming.packageOpeningPolicy)) throw new Error('Inventory package-opening policy is invalid.');
    existing.packageOpeningPolicy = incoming.packageOpeningPolicy || existing.packageOpeningPolicy;
    const defaults = configuration.inventory?.defaults || {};
    next.inventory = { ...(next.inventory || {}), automaticDeduction:existing.automaticDeduction, defaults: { ...(next.inventory?.defaults || {}) } };
    for (const key of ['detergent','fabcon']) if (Object.hasOwn(defaults,key)) {
      if (defaults[key] && !products.has(defaults[key])) throw new Error(`Inventory ${key} default refers to a missing product.`);
      next.inventory.defaults[key] = defaults[key] || '';
    }
  } else if (incoming || existing) {
    throw new Error('Inventory configuration cannot be safely reconciled with this backup and current installation.');
  }
  return next;
}

async function sha256(bytes, crypto) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function digestBlob(blob, chunkBytes, crypto) {
  const hashes = [];
  for (let offset = 0; offset < blob.size; offset += chunkBytes) hashes.push(await sha256(await blob.slice(offset, Math.min(offset + chunkBytes, blob.size)).arrayBuffer(), crypto));
  return { hashes, digest: await sha256(textEncoder.encode(hashes.join(':')), crypto) };
}
export async function backupContentDigest(blob, { chunkBytes = 1024 * 1024, crypto: cryptoProvider } = {}) {
  return (await digestBlob(blob, chunkBytes, cryptoApi(cryptoProvider))).digest;
}
export async function backupRawSha256(blob, { chunkBytes = 1024 * 1024 } = {}) {
  if (!(blob instanceof Blob)) throw new Error('Backup content must be a Blob');
  if (blob.size > 200 * 1024 * 1024) throw new Error('Backup content exceeds the 200 MiB cloud upload limit');
  if (!Number.isSafeInteger(chunkBytes) || chunkBytes < 1 || chunkBytes > 8 * 1024 * 1024) throw new Error('Invalid raw SHA-256 chunk size');
  const hash = incrementalSha256.create();
  for (let offset = 0; offset < blob.size; offset += chunkBytes) {
    const end = Math.min(offset + chunkBytes, blob.size);
    hash.update(new Uint8Array(await blob.slice(offset, end).arrayBuffer()));
  }
  return Array.from(hash.digest(), value => value.toString(16).padStart(2, '0')).join('');
}
function randomBytes(crypto, count) { return crypto.getRandomValues(new Uint8Array(count)); }
function concatBytes(...arrays) {
  const size = arrays.reduce((n, a) => n + a.byteLength, 0), out = new Uint8Array(size);
  let at = 0; for (const a of arrays) { out.set(a, at); at += a.byteLength; }
  return out;
}
function u32(value) { const out = new Uint8Array(4); new DataView(out.buffer).setUint32(0, value, false); return out; }
async function deriveKey(password, salt, iterations, crypto) {
  if (typeof password !== 'string' || password.length < 12) throw new Error('Backup password must be at least 12 characters');
  const material = await crypto.subtle.importKey('raw', textEncoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function deriveLocalArchiveKey(masterKey,salt,keyId,crypto) {
  if(masterKey?.algorithm?.name!=='HKDF'||!masterKey.usages?.includes('deriveKey'))throw new Error('A valid non-extractable backup root key is required.');
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt,info:textEncoder.encode(`${BACKUP_FORMAT}|${BACKUP_VERSION}|${keyId}`)},masterKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
function nonce(prefix, index) { return concatBytes(prefix, u32(index)); }
function aad(index, total, encrypted) { return textEncoder.encode(`${BACKUP_FORMAT}|${BACKUP_VERSION}|${encrypted ? 1 : 0}|${index}|${total}`); }
function normalizeMedia(media) {
  return (media || []).map((item, index) => {
    if (!item || typeof item.id !== 'string' || !item.id || !(item.blob instanceof Blob)) throw new TypeError(`Invalid media item at index ${index}`);
    return { id: item.id, kind: item.kind || 'payment-proof', mimeType: item.mimeType || item.blob.type || 'application/octet-stream', relatedId: item.relatedId ?? null, metadata: sanitizeValue(item.metadata || {}), blob: item.blob };
  });
}
function countRecords(state) {
  return Object.fromEntries(['customers','transactions','users','audit'].map(k => [k, Array.isArray(state[k]) ? state[k].length : 0]));
}

/**
 * Build a streamed-by-parts Blob. Each data/media part is processed in bounded chunks;
 * the returned Blob shares parts without assembling a duplicate whole archive buffer.
 */
export async function createBackup({ state, media = [], appVersion, schemaVersion, exportedAt = new Date().toISOString(), password, cryptoKey, keyId, datasetId, configurationOnly = false, chunkBytes = DEFAULT_CHUNK_BYTES, kdfIterations = DEFAULT_KDF_ITERATIONS, crypto: cryptoProvider } = {}) {
  const crypto = cryptoApi(cryptoProvider);
  if (!Number.isSafeInteger(chunkBytes) || chunkBytes < 64 * 1024 || chunkBytes > 8 * 1024 * 1024) throw new Error('Chunk size must be between 64 KiB and 8 MiB');
  if (password != null && cryptoKey) throw new Error('Choose either a backup password or the locally stored recovery key.');
  if (cryptoKey && (cryptoKey.type !== 'secret' || cryptoKey.algorithm?.name !== 'HKDF' || !cryptoKey.usages?.includes('deriveKey') || typeof keyId !== 'string' || !keyId)) throw new Error('A valid non-extractable backup root key and key ID are required.');
  const snapshot = configurationOnly ? configurationOnlySnapshot(state) : credentialFreeSnapshot(state);
  const selectedMedia = configurationOnly ? [] : normalizeMedia(media);
  const mediaParts = [];
  const mediaManifest = [];
  for (const item of selectedMedia) {
    const chunks = [];
    for (let offset = 0; offset < item.blob.size; offset += chunkBytes) chunks.push(item.blob.slice(offset, Math.min(offset + chunkBytes, item.blob.size)));
    const { hashes: chunkHashes, digest } = await digestBlob(item.blob, chunkBytes, crypto);
    mediaManifest.push({ id: item.id, kind: item.kind, mimeType: item.mimeType, relatedId: item.relatedId, metadata: item.metadata, bytes: item.blob.size, digest, chunkHashes });
    mediaParts.push({ id: `media:${item.id}`, blobs: chunks, bytes: item.blob.size });
  }
  const snapshotBytes = textEncoder.encode(JSON.stringify(snapshot));
  const manifest = {
    format: BACKUP_FORMAT, version: BACKUP_VERSION, createdAt: exportedAt, appVersion: String(appVersion || 'unknown'),
    schemaVersion: Number(schemaVersion ?? snapshot.schemaVersion ?? 1), kind: configurationOnly ? 'configuration-only' : 'full', ...(typeof datasetId==='string'&&datasetId?{datasetId}:{}),
    recordCounts: countRecords(snapshot), snapshotBytes: snapshotBytes.byteLength,
    snapshotSha256: await sha256(snapshotBytes, crypto), media: mediaManifest
  };
  const manifestBlob = new Blob([JSON.stringify(manifest)]);
  const manifestChunks = [];
  for (let offset = 0; offset < manifestBlob.size; offset += chunkBytes) manifestChunks.push(manifestBlob.slice(offset, Math.min(offset + chunkBytes, manifestBlob.size)));
  const stateBlob = new Blob([snapshotBytes]), stateChunks = [];
  for (let offset = 0; offset < stateBlob.size; offset += chunkBytes) stateChunks.push(stateBlob.slice(offset, Math.min(offset + chunkBytes, stateBlob.size)));
  const parts = [{ id: 'manifest', blobs: manifestChunks, bytes: manifestBlob.size }, { id: 'state', blobs: stateChunks, bytes: snapshotBytes.byteLength }, ...mediaParts.map((p, i) => ({ ...p, id: `media-part:${i}` }))];
  const frameCount = parts.reduce((n, part) => n + part.blobs.length, 0);
  if (frameCount > 0xffffffff) throw new Error('Backup has too many chunks');
  const encrypted = (password !== undefined && password !== null) || !!cryptoKey;
  const passwordEncrypted = password !== undefined && password !== null;
  const salt = passwordEncrypted ? randomBytes(crypto, 16) : null;
  const localKeySalt = cryptoKey ? randomBytes(crypto, 32) : null;
  const noncePrefix = encrypted ? randomBytes(crypto, 8) : null;
  const key = passwordEncrypted ? await deriveKey(password, salt, kdfIterations, crypto) : cryptoKey ? await deriveLocalArchiveKey(cryptoKey,localKeySalt,keyId,crypto) : null;
  const header = {
    format: BACKUP_FORMAT, version: BACKUP_VERSION, encrypted, chunkBytes, frameCount,
    kdf: passwordEncrypted ? { name: 'PBKDF2', hash: 'SHA-256', iterations: kdfIterations, salt: [...salt] } : cryptoKey ? { name: 'LOCAL-HKDF-ROOT', hash:'SHA-256', version:1, keyId, salt:[...localKeySalt] } : null,
    cipher: encrypted ? { name: 'AES-GCM', bits: 256, noncePrefix: [...noncePrefix], tagBits: 128 } : null,
    parts: parts.map(p => ({ id: p.id, bytes: p.bytes, chunks: p.blobs.length }))
  };
  const headerBytes = textEncoder.encode(JSON.stringify(header));
  const blobs = [MAGIC, u32(headerBytes.length), headerBytes];
  let index = 0;
  for (const part of parts) for (const source of part.blobs) {
    const raw = new Uint8Array(await source.arrayBuffer());
    const frame = encrypted ? new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce(noncePrefix, index), additionalData: aad(index, frameCount, true), tagLength: 128 }, key, raw)) : raw;
    blobs.push(u32(frame.byteLength), frame);
    index++;
  }
  return new Blob(blobs, { type: 'application/vnd.lnd.backup' });
}

async function readExactly(blob, offset, count) {
  if (count < 0 || offset + count > blob.size) throw new Error('Backup is truncated');
  return new Uint8Array(await blob.slice(offset, offset + count).arrayBuffer());
}
async function parseHeader(blob) {
  if (!(blob instanceof Blob) || blob.size < MAGIC.length + 4) throw new Error('Not a valid LND backup file');
  const prefix = await readExactly(blob, 0, MAGIC.length);
  if (prefix.some((b, i) => b !== MAGIC[i])) throw new Error('Not a valid LND backup file (unsupported format)');
  const headerLength = new DataView((await readExactly(blob, MAGIC.length, 4)).buffer).getUint32(0, false);
  if (headerLength < 2 || headerLength > 1024 * 1024) throw new Error('Invalid backup header');
  let header;
  try { header = JSON.parse(textDecoder.decode(await readExactly(blob, MAGIC.length + 4, headerLength))); } catch { throw new Error('Backup header is malformed'); }
  if (header.format !== BACKUP_FORMAT || header.version !== BACKUP_VERSION) throw new Error('Unsupported backup version');
  if (!Array.isArray(header.parts) || !Number.isSafeInteger(header.frameCount) || header.frameCount < 1 || header.frameCount > 100000) throw new Error('Invalid backup structure');
  if (!Number.isSafeInteger(header.chunkBytes) || header.chunkBytes < 1 || header.chunkBytes > 8 * 1024 * 1024) throw new Error('Invalid backup chunk size');
  const expected = header.parts.reduce((n, p) => n + p.chunks, 0);
  if (expected !== header.frameCount || header.parts.some(p => !Number.isSafeInteger(p.bytes) || p.bytes < 0 || !Number.isSafeInteger(p.chunks) || p.chunks < 0)) throw new Error('Invalid backup part table');
  return { header, offset: MAGIC.length + 4 + headerLength };
}

export async function validateBackup(blob, { password, cryptoKey, keyId, crypto: cryptoProvider, maxBytes = 1024 * 1024 * 1024, validateState, validateMediaReferences } = {}) {
  const crypto = cryptoApi(cryptoProvider);
  if (blob.size > maxBytes) throw new Error('Backup is larger than the configured safe import limit');
  const { header, offset: dataOffset } = await parseHeader(blob);
  let key, noncePrefix;
  if (header.encrypted) {
    const kdf = header.kdf, cipher = header.cipher;
    if (cipher?.name !== 'AES-GCM' || cipher?.bits !== 256 || !Array.isArray(cipher.noncePrefix) || cipher.noncePrefix.length !== 8) throw new Error('Unsupported or unsafe encryption parameters');
    noncePrefix = new Uint8Array(cipher.noncePrefix);
    if (kdf?.name === 'PBKDF2') {
      if (!password) throw new Error('This backup is encrypted; enter its backup password');
      if (kdf.hash !== 'SHA-256' || !Number.isSafeInteger(kdf.iterations) || kdf.iterations < 100000 || kdf.iterations > 5000000 || !Array.isArray(kdf.salt) || kdf.salt.length !== 16) throw new Error('Unsupported or unsafe encryption parameters');
      key = await deriveKey(password, new Uint8Array(kdf.salt), kdf.iterations, crypto);
    } else if (kdf?.name === 'LOCAL-HKDF-ROOT' && kdf.version === 1) {
      if (!cryptoKey) throw new Error('This backup needs its locally stored key or the owner recovery envelope.');
      if (typeof keyId !== 'string' || keyId !== kdf.keyId || cryptoKey.type !== 'secret' || cryptoKey.algorithm?.name !== 'HKDF' || !cryptoKey.usages?.includes('deriveKey') || !Array.isArray(kdf.salt) || kdf.salt.length!==32) throw new Error('The selected recovery key does not match this backup.');
      key = await deriveLocalArchiveKey(cryptoKey,new Uint8Array(kdf.salt),keyId,crypto);
    } else throw new Error('Unsupported or unsafe encryption parameters');
  }
  const segments = [];
  let offset = dataOffset, frameIndex = 0;
  for (const part of header.parts) {
    const blobs = [];
    for (let local = 0; local < part.chunks; local++) {
      if (offset + 4 > blob.size) throw new Error('Backup is truncated');
      const size = new DataView((await readExactly(blob, offset, 4)).buffer).getUint32(0, false); offset += 4;
      const maxFrame = header.chunkBytes + (header.encrypted ? 16 : 0);
      if (size > maxFrame || size < (header.encrypted ? 16 : 0) || offset + size > blob.size) throw new Error('Invalid backup chunk length');
      const frame = await readExactly(blob, offset, size); offset += size;
      let plain;
      if (header.encrypted) {
        try { plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce(noncePrefix, frameIndex), additionalData: aad(frameIndex, header.frameCount, true), tagLength: 128 }, key, frame)); }
        catch { throw new Error('Backup password is incorrect or the file has been altered'); }
      } else plain = frame;
      blobs.push(new Blob([plain])); frameIndex++;
    }
    const content = new Blob(blobs);
    if (content.size !== part.bytes) throw new Error('Backup part length does not match its manifest');
    segments.push(content);
  }
  if (offset !== blob.size) throw new Error('Backup contains unexpected trailing data');
  if (header.parts[0]?.id !== 'manifest' || header.parts[1]?.id !== 'state') throw new Error('Backup is missing required data');
  let manifest, state;
  try {
    manifest = JSON.parse(textDecoder.decode(await segments[0].arrayBuffer()));
    const stateBytes = new Uint8Array(await segments[1].arrayBuffer());
    if (await sha256(stateBytes, crypto) !== manifest.snapshotSha256 || stateBytes.byteLength !== manifest.snapshotBytes) throw new Error('Business data integrity check failed');
    state = JSON.parse(textDecoder.decode(stateBytes));
  } catch (error) { if (error.message?.includes('integrity')) throw error; throw new Error('Backup manifest or business data is corrupted'); }
  if (manifest.format !== BACKUP_FORMAT || manifest.version !== BACKUP_VERSION || !Array.isArray(manifest.media) || manifest.kind !== 'full' && manifest.kind !== 'configuration-only') throw new Error('Backup manifest is invalid');
  if (JSON.stringify(manifest.recordCounts) !== JSON.stringify(countRecords(state))) throw new Error('Backup record counts do not match its data');
  state = credentialFreeSnapshot(state);
  if (validateState) {
    const validation = await validateState(state, manifest);
    if (validation !== true) throw new Error(typeof validation === 'string' ? validation : 'Backup business data failed validation');
  }
  if (header.parts.length !== 2 + manifest.media.length) throw new Error('Backup media references do not match its contents');
  const media = [];
  for (let i = 0; i < manifest.media.length; i++) {
    const meta = manifest.media[i], segment = segments[i + 2];
    const digests = await digestBlob(segment, header.chunkBytes, crypto);
    if (header.parts[i + 2].id !== `media-part:${i}` || segment.size !== meta.bytes || digests.digest !== meta.digest || JSON.stringify(digests.hashes) !== JSON.stringify(meta.chunkHashes)) throw new Error(`Media integrity check failed (${String(meta.id).slice(0, 80)})`);
    media.push({ id: meta.id, kind: meta.kind, mimeType: meta.mimeType, relatedId: meta.relatedId, metadata: meta.metadata || {}, blob: segment });
  }
  if (validateMediaReferences) {
    const validation = await validateMediaReferences(state, media, manifest);
    if (validation !== true) throw new Error(typeof validation === 'string' ? validation : 'Backup media references failed validation');
  } else if (manifest.kind === 'full') {
    const proofIds = new Set(media.filter(item => item.kind === 'payment-proof').map(item => item.id));
    const references = [];
    for (const transaction of state.transactions || []) for (const payment of transaction.payments || []) {
      const id = payment.gcashProofId || payment.proofId;
      if (id) references.push(String(id));
    }
    const missing = references.find(id => !proofIds.has(id));
    if (missing) throw new Error(`Backup is missing a referenced payment proof (${missing.slice(0, 80)})`);
  }
  return { manifest, state, media, encrypted: header.encrypted, byteLength: blob.size };
}

export function validateLegacyJsonBackup(payload, { maxSchemaVersion = 21, validateData } = {}) {
  if (!payload || typeof payload !== 'object' || !payload.data || typeof payload.data !== 'object') throw new Error('Legacy JSON backup is malformed');
  const schemaVersion = Number(payload.schemaVersion ?? payload.data.schemaVersion ?? 1);
  if (!Number.isInteger(schemaVersion) || schemaVersion < 1 || schemaVersion > maxSchemaVersion) throw new Error(`Legacy backup schema ${schemaVersion} is not supported`);
  const data = validateData ? validateData(payload) : payload.data;
  if (!data || typeof data !== 'object') throw new Error('Legacy backup data failed validation');
  return { data, schemaVersion, exportedAt: payload.exportedAt || null, media: [], warning: 'Legacy JSON backup does not include GCash proof or merchant QR image blobs.' };
}

/** Reads the two current media stores without changing them. */
export async function collectCurrentMedia({ indexedDB: idb = globalThis.indexedDB } = {}) {
  if (!idb) throw new Error('IndexedDB is unavailable');
  const readStore = (dbName, storeName, kind, mapRecord) => new Promise((resolve, reject) => {
    const open = idb.open(dbName);
    open.onerror = () => reject(open.error || new Error(`Could not open ${dbName}`));
    open.onsuccess = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(storeName)) { db.close(); return resolve([]); }
      const tx = db.transaction(storeName, 'readonly'), request = tx.objectStore(storeName).getAll();
      request.onsuccess = () => { try { resolve(request.result.map(record => mapRecord(record, kind)).filter(Boolean)); } catch (e) { reject(e); } };
      request.onerror = () => reject(request.error || new Error(`Could not read ${dbName}`));
      tx.oncomplete = () => db.close(); tx.onerror = () => { db.close(); reject(tx.error); }; tx.onabort = () => { db.close(); reject(tx.error || new Error(`Read aborted for ${dbName}`)); };
    };
  });
  const proofs = await readStore('lndDevPaymentProofsV1', 'proofs', 'payment-proof', r => r?.blob instanceof Blob ? { id: String(r.id), kind: 'payment-proof', relatedId: String(r.txnId ?? ''), mimeType: r.blob.type, metadata: { txnId: r.txnId, ref: r.ref, date: r.date, createdAt: r.createdAt }, blob: r.blob } : null);
  const qr = await readStore('lndMerchantGcashQrV1', 'images', 'merchant-gcash-qr', r => r?.blob instanceof Blob ? { id: String(r.id || 'merchant-gcash-qr'), kind: 'merchant-gcash-qr', relatedId: null, mimeType: r.mimeType || r.blob.type, metadata: { updatedAt: r.updatedAt }, blob: r.blob } : null);
  return [...proofs, ...qr];
}

/** Provider-neutral contract; implementations must verify persistence, not merely enqueue. */
export class BackupStorageAdapter {
  async connect() { throw new Error('connect() not implemented'); }
  async disconnect() { throw new Error('disconnect() not implemented'); }
  async authorizationStatus() { throw new Error('authorizationStatus() not implemented'); }
  async upload(_file, _metadata) { throw new Error('upload() not implemented'); }
  async download(_id) { throw new Error('download() not implemented'); }
  async listBackups() { throw new Error('listBackups() not implemented'); }
  async verify(_id, _expectedSha256) { throw new Error('verify() not implemented'); }
  async deleteBackup(_id) { throw new Error('deleteBackup() not implemented'); }
  async storageInfo() { return { supported: false }; }
}

/**
 * Provider-neutral app boundary for Drive. A token provider supplies short-lived
 * access tokens; the confidential OAuth refresh token stays in the DEV Worker.
 * It creates and manages only explicitly tagged LND files.
 */
export class GoogleDriveAdapter extends BackupStorageAdapter {
  constructor({ tokenProvider, fetchImpl = globalThis.fetch, apiBase = 'https://www.googleapis.com/drive/v3', uploadBase = 'https://www.googleapis.com/upload/drive/v3' } = {}) {
    super(); if (!tokenProvider || typeof fetchImpl !== 'function') throw new TypeError('A token provider and fetch implementation are required');
    this.tokenProvider = tokenProvider; this.fetch = fetchImpl; this.apiBase = apiBase; this.uploadBase = uploadBase; this.connected = false;this.brokered=typeof tokenProvider.cloudOperation==='function';this.serverManagedRetention=this.brokered;
  }
  async connect() { if(this.brokered){const status=await this.tokenProvider.status();if(!status.authorized)throw new Error('Owner Google Drive authorization is required');this.connected=true;return {connected:true,datasetId:status.datasetId}}const token = await this.tokenProvider.requestAccessToken({ scope: 'https://www.googleapis.com/auth/drive.file' }); if (!token) throw new Error('Google Drive authorization was not granted'); this.connected = true; return { connected: true }; }
  async disconnect() { await this.tokenProvider.revoke?.(); this.connected = false; }
  async authorizationStatus() { if(this.brokered){try{const state=await this.tokenProvider.status();return {authorized:!!state.authorized&&!!state.paired,reconnectRequired:!state.authorized,provider:'google-drive',datasetId:state.datasetId,ready:state.ready!==false,restoreRequired:state.ready===false}}catch{return {authorized:false,reconnectRequired:true,provider:'google-drive'}}}const available = await this.tokenProvider.hasUsableToken?.(); return { authorized: !!available, reconnectRequired: !available, provider: 'google-drive' }; }
  async token() { if(this.brokered)throw new Error('Google Drive access is brokered by the DEV Worker; no bearer token is available to the tablet.');const value = await this.tokenProvider.getAccessToken?.(); if (!value) { this.connected = false; throw new Error('Google Drive authorization required'); } return value; }
  async request(url, options = {}) {
    const response = await this.fetch(url, { ...options, headers: { ...(options.headers || {}), Authorization: `Bearer ${await this.token()}` } });
    if (response.status === 401) { this.connected = false; throw new Error('Google Drive authorization expired; reconnect to continue'); }
    if (!response.ok) throw new Error(`Google Drive request failed (${response.status})`);
    return response;
  }
  async upload(file, metadata = {}) {
    if (!(file instanceof Blob)) throw new TypeError('Backup upload must be a Blob');
    const { header: archiveHeader } = await parseHeader(file);
    if (!archiveHeader.encrypted) throw new Error('Google Drive backups must be encrypted before upload');
    const safeName = String(metadata.name || `lnd-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.lndbackup`).replace(/[\\/\0]/g, '-').slice(0, 150);
    let session = this.brokered?'':metadata.resumeSession||'',uploadId=null;
    const driveSha256=this.brokered?await backupRawSha256(file):'';
    const validateSession = value => {
      let parsed; try { parsed = new URL(value); } catch { throw new Error('Invalid resumable upload session'); }
      if (parsed.protocol !== 'https:' || !(parsed.hostname === 'googleapis.com' || parsed.hostname.endsWith('.googleapis.com'))) throw new Error('Refusing an upload session outside Google APIs');
      return parsed.href;
    };
    if (session) session = validateSession(session);
    let resumedResult = null, resumeOffset = 0;
    if(this.brokered){let serverSession;if(metadata.resumeSession?.uploadId){serverSession=await this.tokenProvider.cloudOperation('resume',{uploadId:metadata.resumeSession.uploadId});if(serverSession.completed)return serverSession.backup;uploadId=serverSession.uploadId;}else{const status=await this.tokenProvider.status(),datasetId=metadata.datasetId||status.datasetId;if(!datasetId)throw new Error('This tablet has no assigned cloud dataset.');serverSession=await this.tokenProvider.cloudOperation('upload-session',{datasetId,size:file.size,sha256:driveSha256,clientDigest:String(metadata.digest||''),name:safeName,kind:metadata.kind||'full'});uploadId=serverSession.uploadId;}session=validateSession(serverSession.uploadUrl);await metadata.onSession?.({uploadId,url:session});}
    if (!this.brokered&&session) {
      const probe = await this.fetch(session, { method: 'PUT', headers: { 'Content-Range': `bytes */${file.size}` }, body: new Blob([]) });
      if (probe.status === 308) {
        const ack = probe.headers.get('Range')?.match(/bytes=0-(\d+)/)?.[1]; resumeOffset = ack ? Number(ack) + 1 : 0;
        if (resumeOffset > file.size) throw new Error('Google Drive returned an invalid resumable upload offset');
      } else if (probe.ok) resumedResult = await probe.json();
      else if (probe.status === 404 || probe.status === 410) session = '';
      else throw new Error(`Google Drive could not resume the pending upload (${probe.status})`);
    }
    if (!this.brokered&&!session) {
      const init = await this.request(`${this.uploadBase}/files?uploadType=resumable&fields=id,name,size,md5Checksum,createdTime,appProperties`, {
        method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'application/vnd.lnd.backup', 'X-Upload-Content-Length': String(file.size) },
        body: JSON.stringify({ name: safeName, mimeType: 'application/vnd.lnd.backup', appProperties: { lndManaged: 'true', lndVerified: 'false', lndFormat: String(BACKUP_VERSION), lndKind: String(metadata.kind || 'full'), lndContentDigest: String(metadata.digest || '') } })
      });
      session = init.headers.get('Location'); if (!session) throw new Error('Drive did not return a resumable upload session');
      session = validateSession(session);
      await metadata.onSession?.(session);
    }
    const chunkSize = 8 * 1024 * 1024;
    let start = resumedResult ? file.size : resumeOffset, response = null, attempts = 0;
    while (start < file.size && attempts < 4) {
      const end = Math.min(start + chunkSize, file.size), chunk = file.slice(start, end);
      try {
        response = await this.fetch(session, { method: 'PUT', headers: { 'Content-Range': `bytes ${start}-${end - 1}/${file.size}` }, body: chunk });
      } catch (error) {
        attempts++;
        if (attempts >= 4) throw new Error(`Google Drive upload interrupted after bounded retries: ${error?.message || 'network error'}`);
        // Query the resumable session to avoid replaying an acknowledged range.
        response = await this.fetch(session, { method: 'PUT', headers: { 'Content-Range': `bytes */${file.size}` }, body: new Blob([]) });
      }
      if (response.status === 308) {
        const range = response.headers.get('Range'), acknowledgedEnd = range?.match(/bytes=0-(\d+)/)?.[1];
        const next = acknowledgedEnd ? Number(acknowledgedEnd) + 1 : 0;
        if (next < start || next > file.size) throw new Error('Google Drive returned an invalid resumable upload offset');
        if (next === start) { attempts++; if (attempts >= 4) throw new Error('Google Drive upload made no progress after bounded retries'); }
        else attempts = 0;
        start = next;
        await metadata.onProgress?.({ acknowledgedBytes: start, totalBytes: file.size });
        continue;
      }
      if (!response.ok) throw new Error(`Google Drive upload failed (${response.status})`);
      start = file.size;
      await metadata.onProgress?.({ acknowledgedBytes: start, totalBytes: file.size });
    }
    if ((!response?.ok && !resumedResult) || start !== file.size) throw new Error('Google Drive upload did not complete');
    const uploaded = resumedResult || await response.json();
    if (!uploaded.id) throw new Error('Google Drive did not confirm the uploaded backup');
    if(this.brokered){const bytes=await this.tokenProvider.cloudOperation('verify-upload',{uploadId,fileId:uploaded.id});if(bytes.size!==file.size||(await digestBlob(bytes,1024*1024,cryptoApi())).digest!==metadata.digest)throw new Error('Uploaded backup failed read-back integrity verification');return this.tokenProvider.cloudOperation('complete',{uploadId,fileId:uploaded.id,digestVerified:true});}
    const verified = await this.verify(uploaded.id, metadata.digest);
    if (!verified.ok) throw new Error('Uploaded backup could not be verified');
    const marked = await this.request(`${this.apiBase}/files/${encodeURIComponent(uploaded.id)}?fields=id,name,size,md5Checksum,createdTime,appProperties`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ appProperties: { ...verified.metadata.appProperties, lndVerified: 'true' } }) });
    return { ...(await marked.json()), verified: true };
  }
  async download(id) {
    if(this.brokered)return this.tokenProvider.cloudDownload(id);
    const file = await this.request(`${this.apiBase}/files/${encodeURIComponent(id)}?alt=media`, { method: 'GET' });
    return file.blob();
  }
  async listBackups() {
    if(this.brokered){const result=await this.tokenProvider.cloudOperation('list');return (result.backups||[]).map(item=>({...item,createdAt:new Date(Number(item.createdAt)).toISOString(),managedByLnd:true,verified:!!item.verified,pinned:!!item.pinned,datasetId:result.datasetId}));}
    const q = encodeURIComponent("trashed=false and appProperties has { key='lndManaged' and value='true' }");
    const response = await this.request(`${this.apiBase}/files?q=${q}&spaces=drive&orderBy=createdTime%20desc&pageSize=100&fields=files(id,name,size,createdTime,modifiedTime,md5Checksum,appProperties,webViewLink),nextPageToken`, { method: 'GET' });
    const page = await response.json();
    if (page.nextPageToken) throw new Error('More than 100 LND backups exist; listing is incomplete and retention cleanup is paused');
    return (page.files || []).map(file => ({ ...file, managedByLnd: file.appProperties?.lndManaged === 'true', verified: file.appProperties?.lndVerified === 'true', pinned: file.appProperties?.lndPinned === 'true', createdAt: file.createdTime }));
  }
  async verify(id, expectedSha256) {
    const [metadataResponse, blob] = await Promise.all([
      this.request(`${this.apiBase}/files/${encodeURIComponent(id)}?fields=id,name,size,md5Checksum,appProperties`, { method: 'GET' }), this.download(id)
    ]);
    const metadata = await metadataResponse.json();
    if (metadata.appProperties?.lndManaged !== 'true' || Number(metadata.size) !== blob.size) return { ok: false, metadata };
    if (expectedSha256) {
      const digest = (await digestBlob(blob, 1024 * 1024, cryptoApi())).digest;
      if (digest !== expectedSha256) return { ok: false, metadata };
    }
    return { ok: true, metadata, bytes: blob.size };
  }
  async deleteBackup(id) {
    if(this.brokered)throw new Error('Cloud deletion is controlled by the owner-side DEV Worker retention policy.');
    const check = await this.request(`${this.apiBase}/files/${encodeURIComponent(id)}?fields=id,appProperties`, { method: 'GET' }).then(r => r.json());
    if (check.appProperties?.lndManaged !== 'true' || check.appProperties?.lndVerified !== 'true' || check.appProperties?.lndPinned === 'true') throw new Error('Refusing to delete an unverified, untagged or pinned file');
    await this.request(`${this.apiBase}/files/${encodeURIComponent(id)}`, { method: 'DELETE' }); return { deleted: true };
  }
  async setPinned(id, pinned) {
    if(this.brokered)return this.tokenProvider.cloudOperation('pin',{fileId:id,pinned:!!pinned});
    const check = await this.request(`${this.apiBase}/files/${encodeURIComponent(id)}?fields=id,appProperties`, { method: 'GET' }).then(r => r.json());
    if (check.appProperties?.lndManaged !== 'true' || check.appProperties?.lndVerified !== 'true') throw new Error('Only verified LND backups can be pinned');
    const appProperties = { ...check.appProperties, lndPinned: pinned ? 'true' : 'false' };
    return this.request(`${this.apiBase}/files/${encodeURIComponent(id)}?fields=id,appProperties`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ appProperties }) }).then(r => r.json());
  }
  async storageInfo() { return { supported: false, message: 'Google Drive account quota is not reliably available through the selected least-privilege API scope' }; }
}
