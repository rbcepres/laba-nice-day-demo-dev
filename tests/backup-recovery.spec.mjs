import { test, expect } from './chrome-cdp-fixtures.mjs';
import { createBackup } from '../backup-engine.mjs';
import { readFile } from 'node:fs/promises';
import { validateBackup } from '../backup-engine.mjs';

test('Backup Worker endpoint is configured only for DEV application paths', async ({ page }) => {
  await page.goto('/laba-nice-day-demo-dev/');
  expect(await page.evaluate(() => ({ env: document.documentElement.dataset.lndEnvironment, worker: window.LND_BACKUP_WORKER_URL }))).toEqual({
    env: 'dev', worker: 'https://lnd-backup-auth-dev.jolly-sun-a308.workers.dev'
  });
  expect(await page.evaluate(() => window.LND_BACKUP_ADMIN_URL)).toBe('https://backup-auth-dev.lnd.rbcepres.com');
  expect(await page.evaluate(() => window.LND_BACKUP_PUBLIC_URL)).toBe('https://backup-auth-dev.lnd.rbcepres.com');
  await page.setViewportSize({ width: 1097, height: 634 });
  await expect(page.locator('#lndRestoreGate')).toBeHidden();
  await signInOwner(page);
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('[data-settings-tab="data"]').click();
  await expect(page.locator('#backupGooglePrivacyNotice')).toBeVisible();
  await expect(page.locator('#backupGooglePrivacyNotice a').nth(0)).toHaveAttribute('href', 'https://backup-auth-dev.lnd.rbcepres.com/privacy');
  await expect(page.locator('#backupGooglePrivacyNotice a').nth(1)).toHaveAttribute('href', 'https://backup-auth-dev.lnd.rbcepres.com/terms');
  await page.goto('/');
  expect(await page.evaluate(() => ({ env: document.documentElement.dataset.lndEnvironment, configured: Object.hasOwn(window, 'LND_BACKUP_WORKER_URL'), public: Object.hasOwn(window, 'LND_BACKUP_PUBLIC_URL') }))).toEqual({
    env: 'production', configured: false, public: false
  });
});

async function signInOwner(page) {
  if (await page.locator('#authOverlay').isVisible()) {
    await page.locator('#authPin').fill('567890');
    await page.locator('#authSignIn').click();
    await expect(page.locator('#authOverlay')).toBeHidden();
  }
}

async function approveBackupAction(page) {
  if (await page.locator('#laApprover').isVisible().catch(() => false)) {
    await page.locator('#laApprover').selectOption('owner');
    await page.locator('#laPin').fill('567890');
    await page.locator('#laOK').click();
    return;
  }
  if (await page.locator('#approvalUser').isVisible().catch(() => false)) {
    await page.locator('#approvalUser').selectOption('owner');
  }
  await page.locator('#approvalPass').fill('567890');
  await page.locator('#approvalOk').click();
}

test('Backup & Recovery is owner-only, offline-ready and exposes portable export and legacy compatibility information', async ({ page }) => {
  await page.setViewportSize({ width: 1097, height: 634 });
  await expect(page.locator('#lndRestoreGate')).toBeHidden();
  await signInOwner(page);
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('[data-settings-tab="data"]').click();
  await expect(page.locator('[data-settings-panel="data"]')).toBeVisible();
  expect(await page.locator('[data-settings-panel="data"]').evaluate(el => el.parentElement.id)).toBe('servicesAdmin');
  await expect(page.locator('#portableBackupExport')).toBeVisible();
  await expect(page.locator('#configurationBackupExport')).toBeVisible();
  await expect(page.locator('#driveBackupStatus')).toContainText('not configured');
  await expect(page.locator('#automaticBackupEnabled')).toBeDisabled();
  await expect(page.locator('#automaticBackupEnabled')).toBeChecked();
  await expect(page.locator('#backupRemindersEnabled')).toBeChecked();
  await expect(page.locator('#backupReminderHours')).toHaveValue('24');
  await expect(page.locator('#backupRetentionDaily')).toHaveValue('7');
  await expect(page.locator('#backupRetentionWeekly')).toHaveValue('4');
  await expect(page.locator('#backupRetentionMonthly')).toHaveValue('3');
  await expect(page.locator('#backupRecoveryNotice')).toContainText('payment proof images');
  await expect(page.locator('#backupRecoveryNotice')).toContainText('merchant QR image');
  await page.evaluate(async () => navigator.serviceWorker.ready);
  const cachedBackupModules = await page.evaluate(async () => {
    const names = ['backup-engine.mjs','backup-restore.mjs','backup-scheduler.mjs','backup-key-manager.mjs','backup-device-auth.mjs','backup-worker-provider.mjs','backup-recovery-ui.mjs'];
    const keys = await caches.keys(), cache = await caches.open(keys.find(key => key.includes('v16.5.13-dev.2.2.32')));
    return Object.fromEntries(await Promise.all(names.map(async name => [name, !!await cache.match(`./${name}`)])));
  });
  expect(Object.values(cachedBackupModules).every(Boolean)).toBe(true);
  await page.context().setOffline(true);
  await page.reload();
  await signInOwner(page);
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('[data-settings-tab="data"]').click();
  await expect(page.locator('[data-settings-panel="data"]')).toBeVisible();
  await page.context().setOffline(false);
  await page.screenshot({ path: 'artifacts/backup-recovery/v16.5.13-dev.2.2.32/settings-data-management-1097x634.png', fullPage: false });
});

test('owner schedule, reminder, and retention preferences persist across reload', async ({ page }) => {
  await page.setViewportSize({ width: 1097, height: 634 });
  await expect(page.locator('#lndRestoreGate')).toBeHidden();
  await signInOwner(page);
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('[data-settings-tab="data"]').click();
  // Cloud schedule/retention controls remain disabled until a device is paired
  // and authorized. Seed the durable store as an already-configured device
  // would, then verify rendering after reload; test available owner reminder
  // controls through the UI itself.
  await page.evaluate(async () => {
    const { IndexedDbBackupStore } = await import('/backup-scheduler.mjs');
    const store = new IndexedDbBackupStore();
    const settings = await store.readSettings();
    await store.saveSettings({ ...settings, endOfDayHour: 21, retention: { daily: 9, weekly: 6, monthly: 5 } });
  });
  await page.locator('#backupReminderHours').selectOption('48');
  await page.locator('#backupRemindersEnabled').uncheck();
  await expect.poll(() => page.evaluate(async () => {
    const { IndexedDbBackupStore } = await import('/backup-scheduler.mjs');
    return (await new IndexedDbBackupStore().readSettings()).remindersEnabled;
  })).toBe(false);
  await page.reload();
  await expect(page.locator('#lndRestoreGate')).toBeHidden();
  await signInOwner(page);
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('[data-settings-tab="data"]').click();
  await expect(page.locator('#backupEndOfDay')).toHaveValue('21');
  await expect(page.locator('#backupEndOfDay')).toBeDisabled();
  await expect(page.locator('#backupRemindersEnabled')).not.toBeChecked();
  await expect(page.locator('#backupReminderHours')).toHaveValue('48');
  await expect(page.locator('#backupRetentionDaily')).toHaveValue('9');
  await expect(page.locator('#backupRetentionWeekly')).toHaveValue('6');
  await expect(page.locator('#backupRetentionMonthly')).toHaveValue('5');
});

test('portable backup export requires fresh owner PIN approval, validates the archive and downloads .lndbackup', async ({ page }) => {
  await expect(page.locator('#lndRestoreGate')).toBeHidden();
  await signInOwner(page);
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('[data-settings-tab="data"]').click();
  if (await page.locator('#backupEncryptToggle').isChecked()) await page.locator('#backupEncryptToggle').uncheck();
  const download = page.waitForEvent('download');
  await page.locator('#portableBackupExport').click();
  await expect(page.locator('#approvalPass, #laApprover')).toBeVisible();
  await page.screenshot({ path: 'artifacts/backup-recovery/v16.5.13-dev.2.2.32/backup-authorization-modal-1097x634.png' });
  await approveBackupAction(page);
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/\.lndbackup$/);
  await expect(page.locator('#toast')).toContainText('Move the downloaded file off this device');
});

test('portable export packages both real application IndexedDB media stores and validates their references',async({page})=>{
  await expect(page.locator('#lndRestoreGate')).toBeHidden(); await signInOwner(page);
  await page.evaluate(async()=>{
    const ensure=(name,store)=>new Promise((resolve,reject)=>{const req=indexedDB.open(name,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(store))req.result.createObjectStore(store,{keyPath:'id'})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
    const proof=await ensure('lndDevPaymentProofsV1','proofs');await new Promise((resolve,reject)=>{const tx=proof.transaction('proofs','readwrite');tx.objectStore('proofs').put({id:'synthetic-idb-proof',txnId:88101,ref:'123456',date:'2026-12-19',createdAt:1,blob:new Blob(['proof'],{type:'image/png'})});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});proof.close();
    const qr=await ensure('lndMerchantGcashQrV1','images');await new Promise((resolve,reject)=>{const tx=qr.transaction('images','readwrite');tx.objectStore('images').put({id:'merchant-gcash-qr',mimeType:'image/webp',updatedAt:2,blob:new Blob(['qr'],{type:'image/webp'})});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});qr.close();
  });
  await page.locator('#nav [data-screen="servicesAdmin"]').click(); await page.locator('[data-settings-tab="data"]').click();
  if (await page.locator('#backupEncryptToggle').isChecked()) await page.locator('#backupEncryptToggle').uncheck();
  const download=page.waitForEvent('download'); await page.locator('#portableBackupExport').click();
  await expect(page.locator('#approvalPass, #laApprover')).toBeVisible(); await approveBackupAction(page);
  const file=await download,archive=new Blob([await readFile(await file.path())],{type:'application/vnd.lnd.backup'}),verified=await validateBackup(archive);
  expect(verified.media.map(item=>item.kind).sort()).toEqual(['merchant-gcash-qr','payment-proof']);
  expect(verified.media.find(item=>item.id==='synthetic-idb-proof').relatedId).toBe('88101');
  expect(await verified.media.find(item=>item.kind==='merchant-gcash-qr').blob.text()).toBe('qr');
});

test('attendant cannot access the owner Backup & Recovery settings workspace', async ({ page }) => {
  await expect(page.locator('#lndRestoreGate')).toBeHidden();
  await page.locator('#authUserList [data-auth-user="staff"]').click();
  await page.locator('#authPin').fill('123456');
  await page.locator('#authSignIn').click();
  await expect(page.locator('#authOverlay')).toBeHidden();
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await expect(page.locator('[data-settings-tab="data"]')).toBeHidden();
  await expect(page.locator('#portableBackupExport')).toBeDisabled();
});

test('owner recovery-key setup verifies a passphrase, requires off-device envelope confirmation and stores only a non-extractable key',async({page})=>{
  await expect(page.locator('#lndRestoreGate')).toBeHidden();await signInOwner(page);await page.locator('#nav [data-screen="servicesAdmin"]').click();await page.locator('[data-settings-tab="data"]').click();
  const download=page.waitForEvent('download');await page.locator('#setupBackupRecoveryKey').click();await expect(page.locator('#approvalPass, #laApprover')).toBeVisible();await approveBackupAction(page);
  await expect(page.locator('#brRecoveryPhrase')).toBeVisible();await page.locator('#brRecoveryPhrase').fill('Synthetic owner recovery phrase for browser test');await page.locator('#brRecoveryPhraseConfirm').fill('Synthetic owner recovery phrase for browser test');await page.locator('#brRecoveryPhraseContinue').click();
  const envelope=await download;expect(envelope.suggestedFilename()).toMatch(/\.lndkey$/);await expect(page.locator('#brConfirmReplace')).toBeVisible();await expect(page.locator('#genericModalBox')).toContainText('outside the tablet');await expect(page.locator('#brConfirmAction')).toBeDisabled();await page.locator('#brConfirmReplace').check();await page.locator('#brConfirmAction').click();
  await expect(page.locator('#backupKeyStatus')).toContainText('off-device envelope was confirmed');
  const record=await page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('lndBackupKeysV1');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('keys','readonly'),q=tx.objectStore('keys').get('current');q.onsuccess=()=>{const x=q.result;resolve({extractable:x.key.extractable,algorithm:x.key.algorithm.name,usages:x.key.usages,keyId:x.keyId,envelope:JSON.stringify(x.envelope),verified:x.recoveryVerified})}}}));
  expect(record).toMatchObject({extractable:false,algorithm:'HKDF',usages:['deriveKey'],verified:true});expect(record.envelope).not.toContain('Synthetic owner recovery phrase');expect(record.keyId).toBeTruthy();
});

test('configuration-only restore changes configuration while preserving business data, stock, history and local credentials', async ({ page }) => {
  await expect(page.locator('#lndRestoreGate')).toBeHidden();
  await signInOwner(page);
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('[data-settings-tab="data"]').click();
  const original=await page.evaluate(()=>JSON.parse(localStorage.getItem('lndPublicDemo')));
  const credentials=original.users.map(user=>({id:user.id,credential:user.credential}));
  original.uiSettings={...original.uiSettings,showDemoLabels:true};
  const archive=await createBackup({state:original,configurationOnly:true,appVersion:'synthetic'});
  const bytes=Buffer.from(await archive.arrayBuffer());
  original.uiSettings={...original.uiSettings,showDemoLabels:false};
  const before=await page.evaluate(data=>{localStorage.setItem('lndPublicDemo',JSON.stringify(data));return JSON.parse(localStorage.getItem('lndPublicDemo'));},original);
  const chooser=page.waitForEvent('filechooser'); await page.locator('#selectConfigurationRestore').click(); await (await chooser).setFiles({name:'synthetic-config.lndbackup',mimeType:'application/vnd.lnd.backup',buffer:bytes});
  await expect(page.locator('#approvalPass, #laApprover')).toBeVisible(); await approveBackupAction(page);
  await expect(page.locator('#brConfirmReplace')).toBeVisible(); await page.locator('#brConfirmReplace').check(); await page.locator('#brConfirmAction').click();
  await expect(page.locator('#approvalPass, #laApprover')).toBeVisible(); await approveBackupAction(page);
  await expect(page.locator('#brPasswordPrompt')).toBeVisible(); await page.locator('#brPasswordPrompt').fill('synthetic safety recovery phrase'); await page.locator('#brPasswordPromptConfirm').fill('synthetic safety recovery phrase'); await page.locator('#brPasswordContinue').click();
  await expect(page.locator('#brConfirmReplace')).toBeVisible(); await page.locator('#brConfirmReplace').check(); await page.locator('#brConfirmAction').click();
  await expect(page.locator('#approvalPass, #laApprover')).toBeVisible(); await approveBackupAction(page); await expect(page.locator('#approvalPass, #laApprover')).toBeHidden();
  const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('lndPublicDemo')));
  expect(restored.uiSettings.showDemoLabels).toBe(true);
  expect(restored.transactions).toEqual(before.transactions); expect(restored.customers).toEqual(before.customers);
  expect(restored.inventoryCore.balances).toEqual(before.inventoryCore.balances); expect(restored.inventoryCore.movements).toEqual(before.inventoryCore.movements);
  expect(restored.users.map(user=>({id:user.id,credential:user.credential}))).toEqual(credentials);
  expect(restored.audit.some(row=>row.action==='BACKUP_CONFIGURATION_RESTORED')).toBe(true);
});
