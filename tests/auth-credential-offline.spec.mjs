import { test, expect } from './chrome-cdp-fixtures.mjs';

test('auth-disabled PWA verifies a persisted enhanced PIN offline without changing credential or business data', async ({ page }) => {
  test.skip(await page.evaluate(() => window.LND_RELEASE_CONFIG?.authenticationEnabled === true), 'This offline compatibility case runs in the authentication-disabled release configuration.');
  await page.route('**/release-config.js*', route => route.fulfill({
    status: 200,
    contentType: 'text/javascript',
    body: `window.LND_RELEASE_CONFIG = Object.freeze({ candidateId: 'test-auth-disabled', authenticationEnabled: false });`
  }));
  await page.goto('/');
  await page.waitForFunction(() => !!localStorage.getItem('lndPublicDemo'));
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
    const state = JSON.parse(localStorage.getItem('lndPublicDemo'));
    const salt = Uint8Array.from({ length: 16 }, (_, index) => 100 + index);
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('864209'), 'PBKDF2', false, ['deriveBits']);
    const verifier = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, key, 256));
    const encode = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    state.authDefaultsVersion = 6;
    state.users = [{ id: 'offline-migrated-owner', name: 'Synthetic Offline Owner', role: 'owner', active: true,
      credential: { version: 1, algorithm: 'PBKDF2-HMAC-SHA-256', iterations: 600000, salt: encode(salt), verifier: encode(verifier) },
      pinSetupRequired: false, mustChangePin: false, authFailures: 0, authLockLevel: 0, authLockedUntil: 0 }];
    state.transactions = [{ id: 'offline-preserved-order', total: 205, payments: [{ paymentId: 'offline-synthetic-payment', amount: 100 }], loads: [{ id: 'offline-synthetic-load', consumablePricing: { version: 2, servicePriceSnapshot: 205 } }] }];
    state.session = { userId: null, shiftStart: null, shiftUserId: null, locked: true };
    localStorage.setItem('lndPublicDemo', JSON.stringify(state));
  });
  await page.reload();
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('lndPublicDemo')));
  expect(await page.evaluate(() => window.LND_RELEASE_CONFIG.authenticationEnabled)).toBe(false);
  await page.context().setOffline(true);
  await page.reload();
  await expect(page.locator('#authOverlay')).toBeVisible();
  await page.locator('#authUserList [data-auth-user="offline-migrated-owner"]').click();
  await page.locator('#authPin').fill('864209');
  await page.locator('#authSignIn').click();
  await expect(page.locator('#authOverlay')).toBeHidden();
  expect(await page.evaluate(() => ({ user: window.currentUser()?.id, owner: window.hasPermission('inventory.reset') })))
    .toEqual({ user: 'offline-migrated-owner', owner: true });
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('lndPublicDemo')));
  expect(after.authDefaultsVersion).toBe(6);
  expect(after.users[0].credential).toEqual(before.users[0].credential);
  expect(after.transactions).toEqual(before.transactions);
  await page.context().setOffline(false);
});
