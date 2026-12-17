import { test, expect } from './chrome-cdp-fixtures.mjs';
import { mkdir } from 'node:fs/promises';

const key = 'lndPublicDemo';
const evidenceDir = 'artifacts/tablet-ux/v16.5.12-dev.2.2.33/focused-dpr-1.75';

test.use({ deviceScaleFactor: 1.75 });

async function signInSysAdmin(page) {
  await page.setViewportSize({ width: 1097, height: 634 });
  await expect.poll(() => page.evaluate(() => ({ width: innerWidth, height: innerHeight, dpr: devicePixelRatio })))
    .toEqual({ width: 1097, height: 634, dpr: 1.75 });
  await page.goto('/');
  await page.waitForFunction(storageKey => !!localStorage.getItem(storageKey), key);
  const overlay = page.locator('#authOverlay');
  if (await overlay.isVisible()) {
    await page.locator('#authUserList [data-auth-user="sysadmin"]').click();
    await page.locator('#authPin').fill('0987');
    await page.locator('#authSignIn').click();
    await expect(overlay).toBeHidden();
  }
}

async function persistPriorReleaseSession(page, showDemoLabels) {
  const saved = await page.evaluate(({ storageKey, showDemoLabels }) => {
    const state = JSON.parse(localStorage.getItem(storageKey));
    state.session = { ...state.session, userId: 'sysadmin', locked: false };
    state.uiSettings = { ...state.uiSettings, showDemoLabels };
    localStorage.setItem(storageKey, JSON.stringify(state));
    sessionStorage.removeItem('lndSettingsTab');
    return { inventoryModelVersion: state.inventoryCore?.modelVersion, userId: state.session.userId };
  }, { storageKey: key, showDemoLabels });
  expect(saved).toEqual({ inventoryModelVersion: 1, userId: 'sysadmin' });
  await page.reload();
  await expect(page.locator('#authOverlay')).toBeHidden();
}

async function setCanonicalDevPath(page) {
  await page.evaluate(() => {
    history.replaceState(null, '', '/laba-nice-day-demo-dev/');
    window.lndApplyEnvironmentBranding();
  });
}

test('persisted signed-in .31 inventory state initializes visible and usable Inventory settings after .32 upgrade', async ({ page }) => {
  const runtimeErrors = [];
  page.on('pageerror', error => runtimeErrors.push(error.message));
  await signInSysAdmin(page);
  await persistPriorReleaseSession(page, false);

  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  const tab = page.locator('#settingsTabs [data-settings-tab="inventory"]');
  await expect(tab).toBeVisible();
  await tab.click();

  const panel = page.locator('[data-settings-panel="inventory"]');
  await expect(panel).toBeVisible();
  const panelGeometry = await panel.evaluate(el => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height,
      display: style.display, visibility: style.visibility, opacity: Number(style.opacity) };
  });
  expect(panelGeometry.width).toBeGreaterThan(500);
  expect(panelGeometry.height).toBeGreaterThan(200);
  expect(panelGeometry.display).not.toBe('none');
  expect(panelGeometry.visibility).toBe('visible');
  expect(panelGeometry.opacity).toBeGreaterThan(0);
  await expect(page.locator('#inventoryModeSettings')).toBeVisible();
  const mode = page.locator('#inventoryModeSelect');
  await expect(mode).toBeVisible();
  await expect(mode).toBeEnabled();
  await mode.click();
  await expect(mode.locator('option')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await expect(page.locator('#resetInventoryStock')).toBeVisible();
  expect(runtimeErrors).toEqual([]);

  await mkdir(evidenceDir, { recursive: true });
  await page.screenshot({ path: `${evidenceDir}/inventory-settings-persisted-session.png` });
});

test('invalid persisted inventory remains recoverable and Settings shows a visible non-destructive diagnostic', async ({ page }) => {
  await signInSysAdmin(page);
  await page.evaluate(storageKey => {
    const state = JSON.parse(localStorage.getItem(storageKey));
    state.session = { ...state.session, userId: 'sysadmin', locked: false };
    state.inventoryCore = { ...state.inventoryCore, mode: 'invalid-synthetic-mode' };
    localStorage.setItem(storageKey, JSON.stringify(state));
  }, key);
  await page.reload();
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('#settingsTabs [data-settings-tab="inventory"]').click();
  await expect(page.locator('[data-settings-panel="inventory"]')).toBeVisible();
  await expect(page.locator('#inventorySettingsDiagnostic')).toBeVisible();
  await expect(page.locator('#inventorySettingsDiagnostic')).toContainText('Existing data was not replaced');
  await expect(page.locator('#resetInventoryStock')).toBeHidden();
  expect(await page.evaluate(storageKey => JSON.parse(localStorage.getItem(storageKey)).inventoryCore.mode, key)).toBe('invalid-synthetic-mode');
});

test('demo-label preference hides generated DEMO badge after reload without hiding DEV branding or changing account identity', async ({ page }) => {
  await signInSysAdmin(page);
  await persistPriorReleaseSession(page, false);
  await setCanonicalDevPath(page);
  await expect(page.locator('#demoHeaderBadge')).toBeHidden();
  await expect(page.locator('#lndDevIndicator')).toBeVisible();
  const persistedName = await page.evaluate(() => window.currentUser()?.name);
  await expect(page.locator('#sessionMenuBtn')).toContainText(persistedName);

  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('#settingsTabs [data-settings-tab="general"]').click();
  const control = page.locator('#showDemoLabels');
  await expect(control).toBeVisible();
  await expect(control).not.toBeChecked();
  await control.check();
  await expect(page.locator('#demoHeaderBadge')).toBeVisible();
  await expect(page.locator('#lndDevIndicator')).toBeVisible();
  await page.evaluate(() => history.replaceState(null, '', '/'));
  await page.reload();
  await setCanonicalDevPath(page);
  await setCanonicalDevPath(page);
  await expect(page.locator('#demoHeaderBadge')).toBeVisible();
  await expect(page.locator('#lndDevIndicator')).toBeVisible();
});

test('disabled demo labels persist across an application upgrade and only suppress generated environment wording', async ({ page }) => {
  await signInSysAdmin(page);
  await persistPriorReleaseSession(page, false);
  await setCanonicalDevPath(page);
  await setCanonicalDevPath(page);
  await expect(page.locator('#demoHeaderBadge')).toBeHidden();
  const before = await page.evaluate(storageKey => {
    const state = JSON.parse(localStorage.getItem(storageKey));
    return { showDemoLabels: state.uiSettings.showDemoLabels, accountName: state.users.find(user => user.id === 'sysadmin')?.name };
  }, key);
  await page.evaluate(() => history.replaceState(null, '', '/'));
  await page.reload();
  await setCanonicalDevPath(page);
  await expect(page.locator('#demoHeaderBadge')).toBeHidden();
  await expect(page.locator('#lndDevIndicator')).toBeVisible();
  expect(await page.evaluate(storageKey => {
    const state = JSON.parse(localStorage.getItem(storageKey));
    return { showDemoLabels: state.uiSettings.showDemoLabels, accountName: state.users.find(user => user.id === 'sysadmin')?.name };
  }, key)).toEqual(before);
});
