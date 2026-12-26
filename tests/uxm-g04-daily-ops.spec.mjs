import { test, expect } from './chrome-cdp-fixtures.mjs';

async function ownerSession(page) {
  const enabled = await page.evaluate(() => window.LND_RELEASE_CONFIG?.authenticationEnabled === true);
  if (enabled) {
    await page.evaluate(async () => {
      const owner = state.users.find(user => user.role === 'owner');
      owner.credential = await window.lndLocalAuthCrypto.makeVerifier('7654321');
      owner.pinSetupRequired = false;
      owner.mustChangePin = false;
      owner.authFailures = 0;
      owner.authLockedUntil = 0;
      state.authDefaultsVersion = 6;
      state.authBootstrapRequired = false;
      state.session = { userId: owner.id, shiftUserId: owner.id, shiftStart: Date.now(), locked: false };
      save();
    });
    await page.reload();
    await expect(page.locator('#authOverlay')).toBeHidden();
    return;
  }
  await page.evaluate(() => {
    const owner = state.users.find(user => user.role === 'owner');
    state.session = { userId: owner.id, shiftUserId: owner.id, shiftStart: Date.now(), locked: false };
    save();
  });
  await page.reload();
  await expect(page.locator('#authOverlay')).toBeHidden();
}

test('F22 customer create and edit use clear required fields and preserve saved record details', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  await page.locator('#nav [data-screen="customers"]').click();
  await page.locator('#addCustomerBtn').click();
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'form');
  await expect(page.getByText('Name · required')).toBeVisible();
  await expect(page.getByText('Contact · required')).toBeVisible();
  await expect(page.getByText('Saved address · optional')).toBeVisible();
  await page.locator('#acName').fill('G04 Synthetic Customer');
  await page.locator('#acSave').click();
  await expect(page.locator('#acError')).toContainText('Contact number is required');
  await page.locator('#acPhone').fill('09170000404');
  await page.locator('#acAddress').fill('Synthetic address');
  await page.locator('#acSave').click();
  await expect(page.locator('#genericModal')).toBeHidden();
  const row = page.locator('#customerTable tr').filter({ hasText: 'G04 Synthetic Customer' });
  await row.getByRole('button', { name: 'Edit' }).click();
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'form');
  await expect(page.locator('#ecName')).toHaveValue('G04 Synthetic Customer');
  await expect(page.locator('#ecPhone')).toHaveValue('09170000404');
  await expect(page.locator('#ecAddress')).toHaveValue('Synthetic address');
  await page.locator('#ecName').fill('G04 Synthetic Customer Edited');
  await page.locator('#ecSave').click();
  await expect(page.locator('#genericModal')).toBeHidden();
  const saved = await page.evaluate(() => state.customers.find(customer => customer.phone === '09170000404'));
  expect(saved).toMatchObject({ name: 'G04 Synthetic Customer Edited', address: 'Synthetic address' });
  const audit = await page.evaluate(() => state.audit.some(event => event.action === 'CUSTOMER_CREATED') && state.audit.some(event => event.action === 'CUSTOMER_UPDATED'));
  expect(audit).toBe(true);
});

test('F13 add-on status explains configuration and eligibility while keeping unavailable actions absent', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  const states = await page.evaluate(() => {
    const savedCatalog = state.catalog;
    const savedCart = cart;
    const savedPlan = orderCyclePlan;
    state.catalog = structuredClone(state.catalog);
    for (const id of ['extrawash', 'rinse', 'extradry', 'prewash']) {
      const addon = state.catalog.find(item => item.id === id);
      if (addon) addon.active = false;
    }
    cart = {};
    orderCyclePlan = {};
    renderOrderCycleAddons();
    const disabled = [...document.querySelectorAll('#orderCycleAddons [data-addon-state]')].every(row => row.dataset.addonState === 'disabled' && !row.querySelector('[data-addon-plus]'));
    for (const id of ['extrawash', 'rinse', 'extradry', 'prewash']) {
      const addon = state.catalog.find(item => item.id === id);
      if (addon) addon.active = true;
    }
    renderOrderCycleAddons();
    const noLoads = [...document.querySelectorAll('#orderCycleAddons [data-addon-state]')].every(row => row.dataset.addonState === 'no-loads' && !row.querySelector('[data-addon-plus]'));
    cart = savedCart;
    orderCyclePlan = savedPlan;
    state.catalog = savedCatalog;
    renderOrderCycleAddons();
    return { disabled, noLoads };
  });
  expect(states).toEqual({ disabled: true, noLoads: true });
});
