import { createBackup, collectCurrentMedia, validateBackup, validateLegacyJsonBackup, credentialFreeSnapshot, prepareIdentitySafeRestore, backupContentDigest } from './backup-engine.mjs';
import { RestoreCoordinator, createBrowserRestorePorts } from './backup-restore.mjs';
import { IndexedDbBackupStore } from './backup-scheduler.mjs';

const $ = selector => document.querySelector(selector);
const stateSnapshot = () => JSON.parse(localStorage.getItem('lndPublicDemo') || 'null');
const can = permission => !!window.currentUser?.() && !!window.hasPermission?.(permission);
const toast = message => window.toast?.(message);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = new IndexedDbBackupStore();
let selectedFile = null;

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
function confirmDialog(title, body, confirmText = 'Continue', required = false) {
  return new Promise(resolve => {
    window.openModal(`<div class="instruction-kicker">BACKUP &amp; RECOVERY</div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(body)}</p>${required ? `<label class="setting-switch"><span>I understand this replaces the complete local data set.</span><input id="brConfirmReplace" type="checkbox"></label>` : ''}<div class="actions"><button class="primary" id="brConfirmAction" ${required ? 'disabled' : ''}>${escapeHtml(confirmText)}</button><button class="secondary" id="brConfirmCancel">Cancel</button></div>`);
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
async function makePortable({ configurationOnly = false, password } = {}) {
  const snapshot = stateSnapshot();
  if (!snapshot) throw new Error('Application data could not be read.');
  const media = configurationOnly ? [] : await collectCurrentMedia();
  const blob = await createBackup({ state: snapshot, media, appVersion: document.querySelector('.session-btn')?.textContent?.match(/v\S+/)?.[0] || 'unknown', schemaVersion: snapshot.schemaVersion, password, configurationOnly });
  const verification = await validateBackup(blob, { password });
  if (verification.manifest.kind !== (configurationOnly ? 'configuration-only' : 'full')) throw new Error('Backup content type did not verify.');
  return { blob, verification, digest: await backupContentDigest(blob) };
}
async function exportPortable(configurationOnly = false) {
  try {
    const grant = await askGrant('backups.export', configurationOnly ? 'Authorize configuration-only backup export' : 'Authorize complete backup export');
    const encrypt = !configurationOnly && $('#backupEncryptToggle')?.checked;
    const password = encrypt ? await askPassword('Protect the exported backup', true) : null;
    if (encrypt && !password) return;
    const { blob, verification, digest } = await makePortable({ configurationOnly, password: password || undefined });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    download(blob, `lnd-${configurationOnly ? 'configuration-' : ''}backup-${stamp}.lndbackup`);
    auditApproved(grant, 'BACKUP_EXPORTED', `${configurationOnly ? 'Configuration-only' : 'Complete'} .lndbackup exported · ${verification.manifest.recordCounts.transactions} transactions · ${verification.media.length} media records · ${blob.size} bytes · ${digest.slice(0, 16)}`);
    toast('Backup generated and validated. Move the downloaded file off this device.');
  } catch (error) { toast(error.message || 'Backup export failed.'); console.error('[LND backup export]', error); }
}
async function inspectFile(file, password) {
  if (file.name.toLowerCase().endsWith('.json')) {
    const payload = JSON.parse(await file.text());
    const legacy = validateLegacyJsonBackup(payload, { maxSchemaVersion: 21, validateData: window.validateBackupData });
    return { kind: 'legacy-json', summary: { schemaVersion: legacy.schemaVersion, recordCounts: Object.fromEntries(['customers','transactions','users','audit'].map(k => [k, legacy.data[k]?.length || 0])), mediaCount: 0 }, warning: legacy.warning, data: legacy.data };
  }
  const parsed = await validateBackup(file, { password, validateState: data => typeof window.validateBackupData === 'function' && Array.isArray(data.transactions) ? true : 'Application records are malformed' });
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
  const saved = await confirmDialog('Verify the safety copy', 'After the download completes, move it to a location outside this tablet and confirm that the file is accessible there. Restore will not continue until you confirm.', 'I verified the off-device copy', true);
  return { verified: saved === true };
}
async function restoreFile(file) {
  if (!file) return;
  let currentGrant = null, grantAt = 0;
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
      validateBusinessData: data => window.validateBackupData?.({ schemaVersion: data.schemaVersion, data }) ? true : 'Backup business data is invalid',
      prepareIdentityState: (data, existing) => prepareIdentitySafeRestore(data, existing)
    });
    const legacyJson = file.name.toLowerCase().endsWith('.json');
    let inspected;
    try { inspected = await coordinator.inspect(file, { legacyJson, validateLegacyData: window.validateBackupData, maxLegacySchemaVersion: 21 }); }
    catch (error) {
      if (!/enter its backup password/i.test(error.message)) throw error;
      const password = await askPassword('Unlock backup before restore'); if (!password) return;
      inspected = await coordinator.inspect(file, { password, legacyJson: false, validateLegacyData: window.validateBackupData });
    }
    const summary = inspected.parsed.manifest || { kind:'legacy-json', schemaVersion:inspected.parsed.schemaVersion, recordCounts:Object.fromEntries(['customers','transactions','users','audit'].map(k => [k, inspected.parsed.data[k]?.length || 0])), media:[] };
    if (summary.kind === 'configuration-only') throw new Error('Configuration-only restore is not enabled yet; the backup is verified and no business data was changed.');
    const proceed = await confirmDialog('Review full replacement', `This backup will replace all local business records and supported media. Version: ${summary.appVersion || 'legacy JSON'} · Transactions: ${summary.recordCounts?.transactions || 0} · Customers: ${summary.recordCounts?.customers || 0} · Inventory products: ${inspected.parsed.state?.inventory?.products?.length || 0} · Media: ${inspected.parsed.media?.length || 0}${inspected.parsed.warning ? '. ' + inspected.parsed.warning : ''}`, 'Continue to safety backup', true);
    if (!proceed) return;
    const staged = await coordinator.stage(inspected);
    if (!await authorize('backups.restore')) throw new Error('Fresh restore authorization is required before replacing records.');
    await coordinator.commit(staged.id);
    if (!window.lndRecordApproval?.(currentGrant, 'BACKUP_RESTORED')) throw new Error('Restore completed but its one-use approval could not be consumed. Do not retry; reload and inspect the audit log.');
    window.audit?.('BACKUP_RESTORED', 'system', 'backup-recovery', `Full replacement restored from ${file.name}`);
    const applied = stateSnapshot();
    const tail = window.lndCurrentAuditTail?.();
    if (tail) { applied.audit = Array.isArray(applied.audit) ? applied.audit : []; applied.audit.push(tail); }
    window.lndApplyRestoredState?.(applied);
    toast('Restore completed and verified. Sign in with an authorized account.');
  } catch (error) { toast(error.message || 'Restore was not completed; existing records were preserved.'); console.error('[LND backup restore]', error); }
}

async function renderBackupRecovery() {
  const state = $('#backupRecoveryState'), status = $('#driveBackupStatus');
  const owner = can('backups.export') && can('backups.restore');
  if (state) state.textContent = owner ? 'Local export available' : 'Owner access required';
  for (const id of ['portableBackupExport','configurationBackupExport','selectBackupVerify','selectBackupRestore','backupEncryptToggle']) { const element=$(`#${id}`); if(element)element.disabled=!owner; }
  if (status) status.textContent = window.LND_GOOGLE_OAUTH_CLIENT_ID ? 'Google Drive client ID is present; cloud authorization and recovery-key setup are still required.' : 'Google OAuth configuration and recovery-key setup are not configured. No upload will occur.';
  const estimate = await navigator.storage?.estimate?.().catch?.(() => null);
  const output = $('#backupStorageEstimate');
  if (output) output.textContent = estimate ? `This browser origin currently uses ${(estimate.usage / 1048576).toFixed(1)} MiB; estimated quota ${(estimate.quota / 1048576).toFixed(1)} MiB. Browser estimates can change and are not a backup.` : 'Browser storage quota estimate is unavailable.';
  try {
    const settings = await store.readSettings(); const auto=$('#automaticBackupEnabled'), eod=$('#backupEndOfDay');
    if (auto) { auto.checked=!!settings.automaticEnabled; auto.disabled=true; }
    if (eod) { eod.value=String(settings.endOfDayHour??22); eod.disabled=true; }
  } catch {}
}

function init() {
  $('#backupEncryptToggle')?.addEventListener('change', e => { $('#backupPasswordFields').hidden = !e.target.checked; });
  $('#portableBackupExport')?.addEventListener('click', () => exportPortable(false));
  $('#configurationBackupExport')?.addEventListener('click', () => exportPortable(true));
  $('#connectGoogleDrive')?.addEventListener('click', () => toast('Google Drive is not configured. No authorization request was made.'));
  $('#backupNowCloud')?.addEventListener('click', () => toast('Cloud backup is unavailable until the approved key custody and Google OAuth configuration are completed.'));
  const file=$('#backupRecoveryFile');
  $('#selectBackupVerify')?.addEventListener('click', async () => { try { const grant=await askGrant('backups.restore','Authorize backup verification'); selectedFile=null; file.dataset.action='verify'; file.click(); file.dataset.verificationActor=grant.actorId; } catch(e) { toast(e.message); } });
  $('#selectBackupRestore')?.addEventListener('click', async () => { try { await askGrant('backups.restore','Authorize backup restore selection'); selectedFile=null; file.dataset.action='restore'; file.click(); } catch(e) { toast(e.message); } });
  file?.addEventListener('change', async () => { selectedFile=file.files?.[0]||null; file.value=''; if(!selectedFile)return; if(file.dataset.action==='verify'){try{await verifySelectedFile(selectedFile)}catch(e){toast(e.message||'Backup verification failed.');console.error('[LND backup verify]',e)}}else await restoreFile(selectedFile); });
  $('#automaticBackupEnabled')?.addEventListener('change', () => renderBackupRecovery());
  window.renderBackupRecovery=renderBackupRecovery;
  renderBackupRecovery();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
