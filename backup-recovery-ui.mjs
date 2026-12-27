import { createBackup, collectCurrentMedia, validateBackup, validateLegacyJsonBackup, credentialFreeSnapshot, prepareIdentitySafeRestore, mergeConfigurationOnly, backupContentDigest } from './backup-engine.mjs';
import { RestoreCoordinator, createBrowserRestorePorts } from './backup-restore.mjs';
import { BackupScheduler, IndexedDbBackupStore, markBackupDataDirty, recoverBackupDirtyMarker } from './backup-scheduler.mjs';
import { BackupKeyManager } from './backup-key-manager.mjs';
import { GoogleDriveAdapter } from './backup-engine.mjs';
import { BackupWorkerGoogleTokenProvider } from './backup-worker-provider.mjs';

const $ = selector => document.querySelector(selector);
const stateSnapshot = () => JSON.parse(localStorage.getItem('lndPublicDemo') || 'null');
const can = permission => !!window.currentUser?.() && !!window.hasPermission?.(permission);
const toast = message => window.toast?.(message);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = new IndexedDbBackupStore();
const keyManager = new BackupKeyManager();
let selectedFile = null;
let scheduler = null, workerProvider = null;
function localDatasetId(){let id='';try{id=localStorage.getItem('lndBackupDatasetIdV1')||'';if(!id){id=crypto.randomUUID();localStorage.setItem('lndBackupDatasetIdV1',id)}}catch{}return id}

function initializeCloudBackup() {
  if (!window.LND_BACKUP_WORKER_URL || scheduler) return;
  workerProvider = new BackupWorkerGoogleTokenProvider({ workerUrl: window.LND_BACKUP_WORKER_URL });
  const adapter = new GoogleDriveAdapter({ tokenProvider: workerProvider });
  scheduler = new BackupScheduler({ store, adapter, buildEncryptedBackup: async () => {
    const key = await keyManager.currentKey();
    if (!key) throw new Error('Set up and verify the off-device recovery envelope before cloud backup.');
    const built = await makePortable({ cryptoKey: key.key, keyId: key.keyId });
    return { blob: built.blob, encrypted: true, digest: built.digest, kind: 'full', generationDurationMs:built.generationDurationMs, validationDurationMs:built.validationDurationMs };
  } });
  const originalSave = window.save;
  if (typeof originalSave === 'function' && !originalSave.__lndBackupWrapped) {
    const wrapped = function(...args) {
      const result = originalSave.apply(this,args);
      markBackupDataDirty(store).then(()=>scheduler?.runDue({trigger:'data-change'})).catch(error=>console.error('[LND backup scheduling]',error));
      return result;
    };
    wrapped.__lndBackupWrapped = true;
    window.save = wrapped;
  }
  window.addEventListener('online',()=>scheduler?.runDue({trigger:'reconnect'}).catch(e=>console.error('[LND backup reconnect]',e)));
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')scheduler?.runDue({trigger:'reopen'}).catch(e=>console.error('[LND backup resume]',e))});
  // A foreground-only timer handles hourly/EOD boundaries while the PWA is open.
  // Android may suspend it; visibility/reconnect events perform catch-up later.
  setInterval(()=>{if(document.visibilityState==='visible')scheduler?.runDue({trigger:'timer'}).catch(e=>console.error('[LND backup timer]',e))},5*60*1000);
  recoverBackupDirtyMarker(store).then(()=>scheduler?.runDue({trigger:'reopen'})).catch(error=>console.error('[LND backup initial check]',error));
}

function download(blob, name) {
  const url = URL.createObjectURL(blob), anchor = document.createElement('a');
  anchor.href = url; anchor.download = name; anchor.style.display = 'none'; document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function askPassword(title, confirm = false) {
  return new Promise(resolve => {
    const first = `<div class="field"><label for="brPasswordPrompt">Password</label><input id="brPasswordPrompt" type="password" autocomplete="new-password"></div>`;
    const second = confirm ? `<div class="field"><label for="brPasswordPromptConfirm">Confirm password</label><input id="brPasswordPromptConfirm" type="password" autocomplete="new-password"></div>` : '';
    window.openModal(`<div class="instruction-kicker">BACKUP ENCRYPTION</div><h2>${escapeHtml(title)}</h2><p>Use a unique phrase with at least 12 characters. The password is not stored in the backup.</p>${first}${second}<div id="brPasswordError" class="field-error" role="alert" hidden></div><div class="actions"><button class="primary" id="brPasswordContinue">Continue</button><button class="secondary" id="brPasswordCancel">Cancel</button></div>`);
    setTimeout(() => {
      $('#brPasswordCancel').onclick = () => { window.closeModal(null); resolve(null); };
      $('#brPasswordContinue').onclick = () => {
        const value = $('#brPasswordPrompt').value, error = $('#brPasswordError');
        if (value.length < 12 || (confirm && value !== $('#brPasswordPromptConfirm').value)) { error.textContent = value.length < 12 ? 'Use at least 12 characters.' : 'The passwords do not match.'; error.hidden = false; return; }
        window.closeModal(value); resolve(value);
      };
    }, 0);
  });
}
function askRecoveryPassphrase(title, confirm = false) {
  return new Promise(resolve => {
    const first='<div class="field"><label for="brRecoveryPhrase">Recovery passphrase (16+ characters)</label><input id="brRecoveryPhrase" type="password" autocomplete="new-password"></div>';
    const second=confirm?'<div class="field"><label for="brRecoveryPhraseConfirm">Confirm recovery passphrase</label><input id="brRecoveryPhraseConfirm" type="password" autocomplete="new-password"></div>':'';
    window.openModal(`<div class="instruction-kicker">BACKUP KEY RECOVERY</div><h2>${escapeHtml(title)}</h2><p>Use a unique passphrase of at least 16 characters. It protects the portable recovery envelope and is never stored. Losing it can make encrypted backups unrecoverable if this tablet is lost or reset.</p>${first}${second}<div id="brRecoveryPhraseError" class="field-error" role="alert" hidden></div><div class="actions"><button class="primary" id="brRecoveryPhraseContinue">Continue</button><button class="secondary" id="brRecoveryPhraseCancel">Cancel</button></div>`);
    setTimeout(()=>{
      $('#brRecoveryPhraseCancel').onclick=()=>{window.closeModal(null);resolve(null)};
      $('#brRecoveryPhraseContinue').onclick=()=>{const value=$('#brRecoveryPhrase').value,error=$('#brRecoveryPhraseError');if(value.trim().length<16||(confirm&&value!==$('#brRecoveryPhraseConfirm').value)){error.textContent=value.trim().length<16?'Use at least 16 characters.':'The passphrases do not match.';error.hidden=false;return}window.closeModal(value);resolve(value)};
    },0);
  });
}
function confirmDialog(title, body, confirmText = 'Continue', required = false, acknowledgment = 'I understand this replaces the complete local data set.') {
  return new Promise(resolve => {
    window.openModal(`<div class="instruction-kicker">BACKUP &amp; RECOVERY</div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(body)}</p>${required ? `<label class="setting-switch"><span>${escapeHtml(acknowledgment)}</span><input id="brConfirmReplace" type="checkbox"></label>` : ''}<div class="actions"><button class="primary" id="brConfirmAction" ${required ? 'disabled' : ''}>${escapeHtml(confirmText)}</button><button class="secondary" id="brConfirmCancel">Cancel</button></div>`);
    setTimeout(() => {
      const action = $('#brConfirmAction'), check = $('#brConfirmReplace');
      if (check) check.onchange = () => { action.disabled = !check.checked; };
      $('#brConfirmCancel').onclick = () => { window.closeModal(false); resolve(false); };
      action.onclick = () => { window.closeModal(true); resolve(true); };
    }, 0);
  });
}
async function askGrant(permission, title) {
  if (!can(permission)) throw new Error('An authorized Owner or System Administrator account is required.');
  const grant = await window.lndFreshApproval?.(permission, title, { expectedActorId: window.currentUser().id });
  if (!grant || grant.actorId !== window.currentUser()?.id || !can(permission)) throw new Error('Fresh PIN authorization was not completed.');
  return grant;
}
function auditApproved(grant, action, description, reason = '') {
  if (!window.lndRecordApproval?.(grant, action)) throw new Error('The one-use approval could not be recorded.');
  window.audit?.(action, 'system', 'backup-recovery', description, reason);
  localStorage.setItem('lndPublicDemo', JSON.stringify(stateSnapshot()));
}
async function makePortable({ configurationOnly = false, password, cryptoKey, keyId } = {}) {
  const snapshot = stateSnapshot();
  if (!snapshot) throw new Error('Application data could not be read.');
  const media = configurationOnly ? [] : await collectCurrentMedia();
  const generationStarted=performance.now();
  const blob = await createBackup({ state: snapshot, media, appVersion: document.querySelector('.session-btn')?.textContent?.match(/v\S+/)?.[0] || 'unknown', schemaVersion: snapshot.schemaVersion, password, cryptoKey, keyId, datasetId:localDatasetId(), configurationOnly });
  const generationDurationMs=performance.now()-generationStarted,validationStarted=performance.now();
  const verification = await validateBackup(blob, { password, cryptoKey, keyId });
  const validationDurationMs=performance.now()-validationStarted;
  if (verification.manifest.kind !== (configurationOnly ? 'configuration-only' : 'full')) throw new Error('Backup content type did not verify.');
  return { blob, verification, digest: await backupContentDigest(blob), generationDurationMs, validationDurationMs };
}
async function exportPortable(configurationOnly = false) {
  try {
    const grant = await askGrant('backups.export', configurationOnly ? 'Authorize configuration-only backup export' : 'Authorize complete backup export');
    const encrypt = !!$('#backupEncryptToggle')?.checked;
    const password = encrypt ? await askPassword('Protect the exported backup', true) : null;
    if (encrypt && !password) return;
    const { blob, verification, digest, generationDurationMs, validationDurationMs } = await makePortable({ configurationOnly, password: password || undefined });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    download(blob, `lnd-${configurationOnly ? 'configuration-' : ''}backup-${stamp}.lndbackup`);
    auditApproved(grant, 'BACKUP_EXPORTED', `${configurationOnly ? 'Configuration-only' : 'Complete'} .lndbackup exported · ${verification.manifest.recordCounts.transactions} transactions · ${verification.media.length} media records · ${blob.size} bytes · ${digest.slice(0, 16)}`);
    toast(`Backup generated and verified (${(generationDurationMs/1000).toFixed(1)}s generation, ${(validationDurationMs/1000).toFixed(1)}s verification). Move the downloaded file off this device.`);
  } catch (error) { toast(error.message || 'Backup export failed.'); console.error('[LND backup export]', error); }
}
async function inspectFile(file, password) {
  if (file.name.toLowerCase().endsWith('.json')) {
    const payload = JSON.parse(await file.text());
    const legacy = validateLegacyJsonBackup(payload, { maxSchemaVersion: 21, validateData: window.validateBackupData });
    return { kind: 'legacy-json', summary: { schemaVersion: legacy.schemaVersion, recordCounts: Object.fromEntries(['customers','transactions','users','audit'].map(k => [k, legacy.data[k]?.length || 0])), mediaCount: 0 }, warning: legacy.warning, data: legacy.data };
  }
  const localKey = await keyManager.currentKey({ requireVerified: false });
  const parsed = await validateBackup(file, { password, cryptoKey: localKey?.key, keyId: localKey?.keyId, validateState: (data, manifest) => manifest.kind === 'configuration-only' ? data.backupKind === 'configuration-only' && Array.isArray(data.catalog) && Array.isArray(data.machines) ? true : 'Configuration backup is malformed' : typeof window.validateBackupData === 'function' && Array.isArray(data.transactions) ? true : 'Application records are malformed' });
  return { kind: parsed.manifest.kind, summary: parsed.manifest, warning: null, parsed };
}
async function verifySelectedFile(file) {
  if (!file) throw new Error('Choose a backup file first.');
  let inspected;
  try { inspected = await inspectFile(file); }
  catch (error) {
    if (!/enter its backup password/i.test(error.message)) throw error;
    const password = await askPassword('Unlock backup for verification'); if (!password) return;
    inspected = await inspectFile(file, password);
  }
  const result = $('#backupVerifyResult'); result.hidden = false;
  result.innerHTML = `<b>Backup verified</b><br>Format: ${escapeHtml(inspected.kind)} · Transactions: ${Number(inspected.summary.recordCounts?.transactions || 0)} · Customers: ${Number(inspected.summary.recordCounts?.customers || 0)} · Media: ${Number(inspected.summary.media?.length ?? inspected.summary.mediaCount ?? 0)}${inspected.warning ? `<br><span>${escapeHtml(inspected.warning)}</span>` : ''}`;
  return inspected;
}
async function exportSafetyCopy() {
  const grant = await askGrant('backups.export', 'Authorize pre-restore safety backup');
  const password = await askPassword('Encrypt the pre-restore safety copy', true); if (!password) return { verified: false };
  const { blob, verification } = await makePortable({ password });
  const roundTrip = await validateBackup(blob, { password });
  if (roundTrip.manifest.snapshotSha256 !== verification.manifest.snapshotSha256) throw new Error('Pre-restore safety backup integrity did not verify.');
  download(blob, `lnd-pre-restore-safety-${new Date().toISOString().replace(/[:.]/g, '-')}.lndbackup`);
  auditApproved(grant, 'BACKUP_EXPORTED', `Encrypted pre-restore safety backup generated and validated · ${blob.size} bytes`);
  const saved = await confirmDialog('Verify the safety copy', 'After the download completes, move it to a location outside this tablet and confirm that the file is accessible there. Restore will not continue until you confirm.', 'I verified the off-device copy', true,'I saved and verified this backup outside the tablet.');
  return { verified: saved === true };
}
async function restoreFile(file) {
  if (!file) return;
  let currentGrant = null, grantAt = 0, cloudReauthorized=true;
  const authorize = async permission => {
    if (!can(permission)) return false;
    if (!currentGrant || Date.now() - grantAt > 5 * 60 * 1000 || currentGrant.actorId !== window.currentUser()?.id) {
      currentGrant = await askGrant(permission, 'Authorize full backup restoration'); grantAt = Date.now();
    }
    return !!currentGrant;
  };
  try {
    await authorize('backups.restore');
    const coordinator = new RestoreCoordinator({
      ports: createBrowserRestorePorts(), authorize,
      createSafetyBackup: exportSafetyCopy,
      validateBusinessData: data => { try { window.validateBackupData?.({ schemaVersion: data.schemaVersion, data }); return true; } catch (error) { return error.message || 'Backup business data is invalid'; } },
      prepareIdentityState: (data, existing) => prepareIdentitySafeRestore(data, existing)
    });
    const legacyJson = file.name.toLowerCase().endsWith('.json');
    const localKey = await keyManager.currentKey({ requireVerified: false });
    const keyOptions = localKey ? { cryptoKey: localKey.key, keyId: localKey.keyId } : {};
    let inspected;
    try { inspected = await coordinator.inspect(file, { ...keyOptions, legacyJson, validateLegacyData: window.validateBackupData, maxLegacySchemaVersion: 21 }); }
    catch (error) {
      if (!/enter its backup password/i.test(error.message)) throw error;
      const password = await askPassword('Unlock backup before restore'); if (!password) return;
      inspected = await coordinator.inspect(file, { ...keyOptions, password, legacyJson: false, validateLegacyData: window.validateBackupData });
    }
    const summary = inspected.parsed.manifest || { kind:'legacy-json', schemaVersion:inspected.parsed.schemaVersion, recordCounts:Object.fromEntries(['customers','transactions','users','audit'].map(k => [k, inspected.parsed.data[k]?.length || 0])), media:[] };
    if (summary.kind === 'configuration-only') throw new Error('Configuration-only restore is not enabled yet; the backup is verified and no business data was changed.');
    const proceed = await confirmDialog('Review full replacement', `This backup will replace all local business records and supported media. Version: ${summary.appVersion || 'legacy JSON'} · Transactions: ${summary.recordCounts?.transactions || 0} · Customers: ${summary.recordCounts?.customers || 0} · Inventory products: ${inspected.parsed.state?.inventory?.products?.length || 0} · Media: ${inspected.parsed.media?.length || 0}${inspected.parsed.warning ? '. ' + inspected.parsed.warning : ''}`, 'Continue to safety backup', true);
    if (!proceed) return;
    const staged = await coordinator.stage(inspected);
    if (!await authorize('backups.restore')) throw new Error('Fresh restore authorization is required before replacing records.');
    await coordinator.commit(staged.id);
    if(summary.datasetId){localStorage.setItem('lndBackupDatasetIdV1',summary.datasetId);if(workerProvider?.device?.isPaired?.()){try{await workerProvider.confirmDataset(summary.datasetId)}catch{cloudReauthorized=false}}}
    if (!window.lndRecordApproval?.(currentGrant, 'BACKUP_RESTORED')) throw new Error('Restore completed but its one-use approval could not be consumed. Do not retry; reload and inspect the audit log.');
    window.audit?.('BACKUP_RESTORED', 'system', 'backup-recovery', `Full replacement restored from ${file.name}`);
    const applied = stateSnapshot();
    const tail = window.lndCurrentAuditTail?.();
    if (tail) { applied.audit = Array.isArray(applied.audit) ? applied.audit : []; applied.audit.push(tail); }
    window.lndApplyRestoredState?.(applied);
    toast(cloudReauthorized?'Restore completed and verified. Sign in with an authorized account.':'Restore completed, but cloud backup remains locked until the replacement device confirms this dataset with the DEV service.');
  } catch (error) { toast(error.message || 'Restore was not completed; existing records were preserved.'); console.error('[LND backup restore]', error); }
}

async function restoreConfiguration(file) {
  let grant;
  try {
    grant = await askGrant('backups.restore', 'Authorize configuration restore');
    let inspected;
    try { inspected = await inspectFile(file); }
    catch (error) { if (!/enter its backup password/i.test(error.message)) throw error; const password=await askPassword('Unlock configuration backup'); if(!password)return; inspected=await inspectFile(file,password); }
    if (inspected.kind !== 'configuration-only') throw new Error('Choose a Configuration Only .lndbackup for this action.');
    const current=stateSnapshot(), candidate=mergeConfigurationOnly(current,inspected.parsed.state);
    window.validateBackupData?.({ schemaVersion:candidate.schemaVersion, data:candidate });
    const proceed=await confirmDialog('Restore configuration', 'Shop configuration and product definitions will be applied. Orders, customers, payments, stock quantities, inventory history, audit history and local credentials will remain on this device.', 'Create safety copy', true,'I understand that compatible configuration will be replaced.');
    if(!proceed)return;
    const safety=await exportSafetyCopy(); if(!safety.verified)return;
    grant=await askGrant('backups.restore', 'Authorize configuration restore');
    const latest=stateSnapshot(), finalState=mergeConfigurationOnly(latest,inspected.parsed.state);
    window.validateBackupData?.({ schemaVersion:finalState.schemaVersion, data:finalState });
    if(!window.lndRecordApproval?.(grant,'BACKUP_CONFIGURATION_RESTORED'))throw new Error('Fresh owner authorization was not recorded. Configuration was not changed.');
    const acting=window.currentUser?.();
    finalState.audit=Array.isArray(finalState.audit)?finalState.audit:[];
    finalState.audit.push({ts:Date.now(),actor:acting?.name||'Owner',actorId:acting?.id||null,actorName:acting?.name||'Owner',approverId:grant.approverId||grant.actorId||null,approverName:grant.approverName||acting?.name||'Owner',action:'BACKUP_CONFIGURATION_RESTORED',entityType:'configuration',entityId:'settings',description:`Configuration restored from ${file.name}`});
    window.lndApplyRestoredState?.(finalState);
    toast('Configuration restored. Business records, stock and media were preserved.');
  } catch(error) { toast(error.message||'Configuration was not restored. Existing records were preserved.'); console.error('[LND configuration restore]',error); }
}

async function renderCloudBackups() {
  const target=$('#backupCloudHistory');
  if(!target)return;
  if(!scheduler||!workerProvider){target.innerHTML='<span class="section-desc">DEV Backup Worker is not configured.</span>';return;}
  try {
    const authorized=await workerProvider.hasUsableToken();
    if(!authorized){target.innerHTML='<span class="section-desc">Pair this tablet and connect the owner account to view backups.</span>';return;}
    const items=await scheduler.adapter.listBackups();
    if(!items.length){target.innerHTML='<span class="section-desc">No LND cloud backups found.</span>';return;}
    target.innerHTML=items.map(item=>`<article class="backup-cloud-row" data-backup-id="${escapeHtml(item.id)}"><div><b>${escapeHtml(item.name||'LND backup')}</b><small>${escapeHtml(new Date(item.createdAt||item.createdTime||0).toLocaleString())} · ${item.verified?'Verified':'Not verified'}${item.pinned?' · Pinned':''}</small></div><div class="backup-cloud-actions"><button class="secondary" data-cloud-action="verify">Verify</button><button class="secondary" data-cloud-action="restore">Restore</button>${scheduler?.adapter?.serverManagedRetention?'':`<button class="secondary" data-cloud-action="pin">${item.pinned?'Unpin':'Pin'}</button><button class="secondary danger" data-cloud-action="delete" ${!item.managedByLnd||!item.verified||item.pinned?'disabled':''}>Delete</button>`}</div></article>`).join('');
  } catch(error) {target.innerHTML=`<span class="section-desc" role="status">${escapeHtml(error.message||'Cloud backup history is unavailable.')}</span>`;}
}

async function handleCloudHistoryAction(event) {
  const button=event.target.closest('[data-cloud-action]'),row=button?.closest('[data-backup-id]');
  if(!button||!row)return;
  const id=row.dataset.backupId,action=button.dataset.cloudAction;
  button.disabled=true;
  try {
    const adapter=scheduler?.adapter;if(!adapter)throw new Error('DEV cloud backup service is unavailable.');
    if(action==='verify') {
      const blob=await adapter.download(id),key=await keyManager.currentKey({requireVerified:false});
      const result=await validateBackup(blob,{cryptoKey:key?.key,keyId:key?.keyId,validateState:data=>typeof window.validateBackupData==='function'&&Array.isArray(data.transactions)?true:'Application records are malformed'});
      toast(`Backup verified: ${result.manifest.recordCounts.transactions} transactions, ${result.media.length} media records.`);
    } else if(action==='restore') {
      const blob=await adapter.download(id),item=(await adapter.listBackups()).find(x=>x.id===id);
      await restoreFile(new File([blob],item?.name||`lnd-cloud-${id}.lndbackup`,{type:'application/vnd.lnd.backup'}));
    } else if(action==='pin') {
      const grant=await askGrant('backups.export','Authorize cloud backup retention change');
      const currentlyPinned=button.textContent.trim()==='Unpin';await adapter.setPinned(id,!currentlyPinned);await store.pinBackup(id,!currentlyPinned).catch(()=>{});
      auditApproved(grant,'BACKUP_RETENTION_CHANGED',`${currentlyPinned?'Unpinned':'Pinned'} verified cloud backup ${id}.`);await renderCloudBackups();
    } else if(action==='delete') {
      const grant=await askGrant('backups.export','Authorize cloud backup deletion');
      const ok=await confirmDialog('Delete this backup?','Only this verified LND-managed cloud backup will be deleted. This cannot be undone.','Delete backup');if(!ok)return;
      await adapter.deleteBackup(id);await store.removeBackupRecord(id);auditApproved(grant,'BACKUP_DELETED',`Deleted verified LND-managed cloud backup ${id}.`);toast('Cloud backup deleted.');await renderCloudBackups();
    }
  } catch(error) {toast(error.message||'Cloud backup action failed.');console.error('[LND cloud backup history]',error);}
  finally {if(button.isConnected)button.disabled=false;}
}

async function renderBackupRecovery() {
  const state = $('#backupRecoveryState'), status = $('#driveBackupStatus');
  const owner = can('backups.export') && can('backups.restore');
  const role=window.currentUser?.()?.role, canManageKey=owner&&(role==='owner'||role==='sysadmin');
  if (state) state.textContent = owner ? 'Local export available' : 'Owner access required';
  for (const id of ['portableBackupExport','configurationBackupExport','selectBackupVerify','selectBackupRestore','selectConfigurationRestore','backupEncryptToggle']) { const element=$(`#${id}`); if(element)element.disabled=!owner; }
  const keyStatus=await keyManager.status().catch(()=>({configured:false,ready:false}));
  const keyLabel=$('#backupKeyStatus');if(keyLabel)keyLabel.textContent=keyStatus.configured?(keyStatus.recoveryVerified?'Recovery key is configured and its off-device envelope was confirmed.':'Recovery key exists, but automatic backup remains locked until its envelope is saved off this tablet and confirmed.'):'Recovery key is not configured.';
  const setup=$('#setupBackupRecoveryKey'),change=$('#changeBackupRecoveryPassphrase'),downloadEnvelope=$('#downloadBackupRecoveryEnvelope'),recover=$('#recoverBackupKey');
  if(setup){setup.hidden=!!keyStatus.configured;setup.disabled=!canManageKey} if(change){change.hidden=!keyStatus.configured;change.disabled=!canManageKey} if(downloadEnvelope){downloadEnvelope.hidden=!keyStatus.configured;downloadEnvelope.disabled=!canManageKey} if(recover)recover.disabled=!canManageKey;
  const workerConfigured=!!window.LND_BACKUP_WORKER_URL, paired=workerConfigured&&workerProvider?await workerProvider.device.isPaired().catch(()=>false):false;
  let connection=null;if(paired)connection=await workerProvider.device.status().catch(error=>({authorized:false,authorizationStatus:error.message}));
  const ready=!!(keyStatus.ready&&paired&&connection?.authorized&&connection?.ready!==false);
  const connect=$('#connectGoogleDrive'),pairInput=$('#backupDevicePairCode'),pairButton=$('#pairBackupDevice'),backupNow=$('#backupNowCloud');
  if(connect)connect.disabled=!owner||!workerConfigured;
  if(pairInput)pairInput.disabled=!canManageKey||!workerConfigured||paired;
  if(pairButton)pairButton.disabled=!canManageKey||!workerConfigured||paired;
  if(backupNow)backupNow.disabled=!owner||!ready;
  const refresh=$('#refreshCloudBackups');if(refresh)refresh.disabled=!owner||!ready;
  if (status) status.textContent = !workerConfigured ? 'DEV Backup Worker is not configured. No cloud request or upload will occur.' : !keyStatus.ready ? 'Set up and confirm the recovery envelope before cloud backups can run.' : !paired ? 'Open owner setup on the Mac, create a one-time device code, then pair this tablet.' : connection?.ready===false ? 'This replacement device is authorized to view and restore the existing dataset. Cloud uploads remain locked until restore completes.' : connection?.authorizationStatus==='reauth_required' ? 'Google authorization expired or was revoked. Reconnect the owner account on the Mac.' : !connection?.authorized ? 'Owner Google Drive authorization is required on the Mac.' : 'Encrypted cloud backup is ready. The Worker brokers Drive operations; no Google bearer token is returned to the tablet.';
  let googlePrivacy=$('#backupGooglePrivacyNotice');
  if(workerConfigured&&status&&!googlePrivacy){googlePrivacy=document.createElement('p');googlePrivacy.id='backupGooglePrivacyNotice';googlePrivacy.className='section-desc';googlePrivacy.append(document.createTextNode('Google Drive access is limited to LND-managed backup files. Backup contents are encrypted on this device before direct upload; the Worker handles authorization, not backup files. '));for(const [label,path] of [['Privacy Policy','/privacy'],['Terms of Service','/terms']]){const link=document.createElement('a');link.textContent=label;link.href=new URL(path,window.LND_BACKUP_PUBLIC_URL||window.LND_BACKUP_WORKER_URL).href;link.target='_blank';link.rel='noopener noreferrer';googlePrivacy.append(link);if(path==='/privacy')googlePrivacy.append(document.createTextNode(' · '))}status.insertAdjacentElement('afterend',googlePrivacy)}
  const estimate = await navigator.storage?.estimate?.().catch?.(() => null);
  const output = $('#backupStorageEstimate');
  if (output) output.textContent = estimate ? `This browser origin currently uses ${(estimate.usage / 1048576).toFixed(1)} MiB; estimated quota ${(estimate.quota / 1048576).toFixed(1)} MiB. Browser estimates can change and are not a backup.` : 'Browser storage quota estimate is unavailable.';
  try {
    const settings = await store.readSettings(); const auto=$('#automaticBackupEnabled'), eod=$('#backupEndOfDay');
    if (auto) { auto.checked=!!settings.automaticEnabled; auto.disabled=!owner||!ready; }
    if (eod) { eod.value=String(settings.endOfDayHour??22); eod.disabled=!owner||!ready; }
    for(const [id,key] of [['backupRetentionDaily','daily'],['backupRetentionWeekly','weekly'],['backupRetentionMonthly','monthly']]){const input=$(`#${id}`);if(input){input.value=String(settings.retention?.[key]??({daily:7,weekly:4,monthly:3}[key]));input.disabled=true;input.title='Cloud retention is controlled by the owner Backup Worker.'}}
    const reminders=$('#backupRemindersEnabled'),reminderHours=$('#backupReminderHours');if(reminders){reminders.checked=settings.remindersEnabled!==false;reminders.disabled=!owner}if(reminderHours){reminderHours.value=String(settings.reminderAfterHours||24);reminderHours.disabled=!owner||!settings.remindersEnabled}
    const jobStatus=await scheduler?.status();
    if(status&&jobStatus){const attempt=jobStatus.lastAttemptAt?new Date(jobStatus.lastAttemptAt).toLocaleString():'none';const success=jobStatus.lastSuccessfulAt?new Date(jobStatus.lastSuccessfulAt).toLocaleString():'none';const timing=jobStatus.lastTotalDurationMs!=null?` Latest verified job: ${(jobStatus.lastBackupBytes/1048576).toFixed(1)} MiB · generation ${(jobStatus.lastGenerationDurationMs/1000).toFixed(1)}s · validation ${(jobStatus.lastValidationDurationMs/1000).toFixed(1)}s · upload + verification ${(jobStatus.lastUploadVerifyDurationMs/1000).toFixed(1)}s · total ${(jobStatus.lastTotalDurationMs/1000).toFixed(1)}s.`:'';status.textContent+=` Last attempt: ${attempt}. Last verified backup: ${success}.${timing}${jobStatus.error?` Latest issue: ${jobStatus.error}`:''}`;}
    const reminder=$('#backupReminderNotice');if(reminder){const due=!jobStatus?.lastSuccessfulAt||Date.now()-Date.parse(jobStatus.lastSuccessfulAt)>=Number(settings.reminderAfterHours||24)*60*60*1000;reminder.hidden=!owner||!settings.remindersEnabled||!due;if(!reminder.hidden)reminder.textContent=jobStatus?.state==='authorization-required'?'Backup is due. Connect the owner Google account on the Mac to continue.':jobStatus?.state==='pending'?'Backup is due and waiting for connectivity or authorization.':'No verified cloud backup exists within the selected reminder period.'}
  } catch {}
  await renderCloudBackups();
}

async function init() {
  const gate = $('#lndRestoreGate'), gateMessage = $('#lndRestoreGateMessage'), gateRetry = $('#lndRestoreGateRetry');
  try {
    const recovery = new RestoreCoordinator({ ports: createBrowserRestorePorts(), authorize: async () => true });
    const result = await recovery.recoverInterrupted();
    if (result.recovered) {
      const restored = stateSnapshot();
      window.lndApplyRestoredState?.(restored);
      toast('An interrupted restore was safely rolled back to the previous data snapshot.');
    }
    delete document.documentElement.dataset.lndRestoreGate;
  } catch (error) {
    if (gateMessage) gateMessage.textContent = `Backup recovery check could not complete. Existing data has not been reset. ${error.message || ''}`;
    if (gateRetry) gateRetry.hidden = false;
    console.error('[LND restore recovery check]', error);
    return;
  }
  $('#backupEncryptToggle')?.addEventListener('change', e => { $('#backupPasswordFields').hidden = !e.target.checked; });
  $('#setupBackupRecoveryKey')?.addEventListener('click',async()=>{let grant;try{grant=await askGrant('backups.export','Authorize backup recovery-key setup');if(!['owner','sysadmin'].includes(window.currentUser?.()?.role))throw new Error('Only the Owner or System Administrator can configure the recovery key.');const phrase=await askRecoveryPassphrase('Set up the owner recovery passphrase',true);if(!phrase)return;const result=await keyManager.initialize(phrase);auditApproved(grant,'BACKUP_RECOVERY_KEY_CREATED','Owner recovery envelope generated; off-device verification pending.');download(new Blob([JSON.stringify(result.envelope,null,2)],{type:'application/vnd.lnd.key-recovery+json'}),`lnd-backup-recovery-${result.keyId}.lndkey`);const saved=await confirmDialog('Save the recovery envelope off this tablet','Store the downloaded .lndkey file and its passphrase separately from this tablet. Losing the passphrase can make backups unrecoverable if this tablet is lost or reset.','I saved and verified the off-device envelope',true,'I saved and verified the .lndkey file outside the tablet.');if(saved)await keyManager.confirmOffDeviceRecoveryCopy();await renderBackupRecovery();if(saved)scheduler?.runDue({trigger:'reopen'}).catch(e=>console.error('[LND backup key setup]',e));}catch(e){toast(e.message||'Recovery key setup failed.');console.error('[LND recovery key setup]',e)}});
  $('#downloadBackupRecoveryEnvelope')?.addEventListener('click',async()=>{let grant;try{grant=await askGrant('backups.export','Authorize recovery envelope export');const envelope=await keyManager.recoveryEnvelope();if(envelope){download(new Blob([JSON.stringify(envelope,null,2)],{type:'application/vnd.lnd.key-recovery+json'}),`lnd-backup-recovery-${envelope.keyId}.lndkey`);const saved=await confirmDialog('Verify the recovery envelope copy','Move the envelope off this tablet and verify the file is accessible. The existing verified envelope remains valid until you safely replace it.','I verified the off-device copy',true,'I saved and verified the .lndkey file outside the tablet.');if(saved)await keyManager.confirmOffDeviceRecoveryCopy();auditApproved(grant,'BACKUP_RECOVERY_ENVELOPE_EXPORTED','Recovery envelope downloaded for owner-held off-device custody.');await renderBackupRecovery();}}catch(e){toast(e.message)}});
  $('#changeBackupRecoveryPassphrase')?.addEventListener('click',async()=>{let grant;try{grant=await askGrant('backups.export','Authorize recovery passphrase change');if(!['owner','sysadmin'].includes(window.currentUser?.()?.role))throw new Error('Only the Owner or System Administrator can change the recovery passphrase.');const current=await askRecoveryPassphrase('Verify the current recovery passphrase');if(!current)return;const next=await askRecoveryPassphrase('Choose a new recovery passphrase',true);if(!next)return;const result=await keyManager.changeRecoveryPassphrase(current,next);download(new Blob([JSON.stringify(result.envelope,null,2)],{type:'application/vnd.lnd.key-recovery+json'}),`lnd-backup-recovery-${result.keyId}.lndkey`);auditApproved(grant,'BACKUP_RECOVERY_PASSPHRASE_CHANGED','Recovery envelope re-wrapped; data key and existing backups were unchanged.');toast('New recovery envelope created. Existing backups remain valid because the encryption key did not change. Keep old envelope copies until the replacement is safely stored; old copies remain valid until destroyed.');await renderBackupRecovery();}catch(e){toast(e.message||'Recovery passphrase change failed.');console.error('[LND recovery passphrase]',e)}});
  const recoveryFile=$('#backupRecoveryEnvelopeFile');
  $('#recoverBackupKey')?.addEventListener('click',()=>{recoveryFile?.click()});
  recoveryFile?.addEventListener('change',async()=>{const file=recoveryFile.files?.[0];recoveryFile.value='';if(!file)return;try{await askGrant('backups.restore','Authorize recovery key import');if(!['owner','sysadmin'].includes(window.currentUser?.()?.role))throw new Error('Only the Owner or System Administrator can recover the backup key.');const phrase=await askRecoveryPassphrase('Unlock the recovery envelope');if(!phrase)return;const result=await keyManager.recover(file,phrase);toast(`Recovery key ${result.keyId.slice(0,8)} restored to this device.`);await renderBackupRecovery();}catch(e){toast(e.message||'Recovery key was not restored.');console.error('[LND recovery envelope]',e)}});
  $('#portableBackupExport')?.addEventListener('click', () => exportPortable(false));
  $('#configurationBackupExport')?.addEventListener('click', () => exportPortable(true));
  $('#connectGoogleDrive')?.addEventListener('click',()=>{const adminUrl=window.LND_BACKUP_ADMIN_URL||window.LND_BACKUP_WORKER_URL;if(!adminUrl)return toast('DEV Backup Worker is not configured.');window.open(`${String(adminUrl).replace(/\/$/,'')}/admin`,'_blank','noopener,noreferrer')});
  $('#pairBackupDevice')?.addEventListener('click',async()=>{try{if(!['owner','sysadmin'].includes(window.currentUser?.()?.role))throw new Error('Only the Owner or System Administrator can pair this tablet.');const input=$('#backupDevicePairCode'),code=input?.value?.trim();if(!code)throw new Error('Enter the one-time code generated on the owner Mac.');const result=await workerProvider.device.pair(code,'LND shop tablet',localDatasetId());if(result.datasetId)localStorage.setItem('lndBackupDatasetIdV1',result.datasetId);if(input)input.value='';toast(result.restoreRequired?'Replacement device paired. Restore the existing cloud dataset before creating new backups.':'This tablet was paired with the DEV backup service.');await renderBackupRecovery();if(!result.restoreRequired)scheduler?.runDue({trigger:'pairing'}).catch(e=>console.error('[LND backup after pairing]',e));}catch(e){toast(e.message||'Tablet pairing failed.');console.error('[LND backup pairing]',e)}});
  $('#backupNowCloud')?.addEventListener('click',async()=>{let grant;try{if(!scheduler)throw new Error('DEV Backup Worker is not configured.');grant=await askGrant('backups.export','Authorize encrypted cloud backup');const result=await scheduler.backupNow();if(result.status!=='verified')throw new Error(result.error||`Backup status: ${result.status}`);auditApproved(grant,'BACKUP_CLOUD_VERIFIED',`Encrypted cloud backup uploaded and verified · ${result.backup.name||result.backup.id}`);toast('Encrypted cloud backup uploaded and verified.');await renderBackupRecovery();}catch(e){toast(e.message||'Cloud backup did not complete.');console.error('[LND cloud backup]',e)}});
  $('#refreshCloudBackups')?.addEventListener('click',renderCloudBackups);
  $('#backupCloudHistory')?.addEventListener('click',handleCloudHistoryAction);
  const file=$('#backupRecoveryFile');
  $('#selectBackupVerify')?.addEventListener('click', async () => { try { const grant=await askGrant('backups.restore','Authorize backup verification'); selectedFile=null; file.dataset.action='verify'; file.click(); file.dataset.verificationActor=grant.actorId; } catch(e) { toast(e.message); } });
  for(const [id,action] of [['selectBackupRestore','restore'],['selectConfigurationRestore','restore-config']]) $(`#${id}`)?.addEventListener('click', () => { selectedFile=null; file.dataset.action=action; file.click(); });
  file?.addEventListener('change', async () => { selectedFile=file.files?.[0]||null; file.value=''; if(!selectedFile)return; if(file.dataset.action==='verify'){try{await verifySelectedFile(selectedFile)}catch(e){toast(e.message||'Backup verification failed.');console.error('[LND backup verify]',e)}}else if(file.dataset.action==='restore-config')await restoreConfiguration(selectedFile);else await restoreFile(selectedFile); });
  $('#automaticBackupEnabled')?.addEventListener('change',async e=>{try{const settings=await store.readSettings();await store.saveSettings({...settings,automaticEnabled:e.target.checked});if(e.target.checked)scheduler?.runDue({trigger:'enabled'}).catch(error=>console.error('[LND automatic backup]',error));await renderBackupRecovery()}catch(error){e.target.checked=false;toast(error.message||'Automatic backup setting was not saved.')}});
  $('#backupEndOfDay')?.addEventListener('change',async e=>{try{const settings=await store.readSettings();await store.saveSettings({...settings,endOfDayHour:Number(e.target.value)});await renderBackupRecovery()}catch(error){toast(error.message||'Backup schedule was not saved.')}});
  for(const [id,key] of [['backupRetentionDaily','daily'],['backupRetentionWeekly','weekly'],['backupRetentionMonthly','monthly']])$(`#${id}`)?.addEventListener('change',async e=>{try{const settings=await store.readSettings();await store.saveSettings({...settings,retention:{...settings.retention,[key]:Number(e.target.value)}});await renderBackupRecovery()}catch(error){toast(error.message||'Backup retention was not saved.')}});
  $('#backupRemindersEnabled')?.addEventListener('change',async e=>{try{const settings=await store.readSettings();await store.saveSettings({...settings,remindersEnabled:e.target.checked});await renderBackupRecovery()}catch(error){e.target.checked=!e.target.checked;toast(error.message||'Reminder setting was not saved.')}});
  $('#backupReminderHours')?.addEventListener('change',async e=>{try{const settings=await store.readSettings();await store.saveSettings({...settings,reminderAfterHours:Number(e.target.value)});await renderBackupRecovery()}catch(error){toast(error.message||'Reminder schedule was not saved.')}});
  initializeCloudBackup();
  window.renderBackupRecovery=renderBackupRecovery;
  renderBackupRecovery();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
