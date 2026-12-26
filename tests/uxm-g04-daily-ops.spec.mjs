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
  await expect(page.locator('#acSave')).toHaveText('Save customer');
  await expect(page.locator('#acCancel')).toHaveText('Cancel');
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

test('F13 distinguishes missing configuration and incompatible service progress without offering an add-on', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  const states = await page.evaluate(() => {
    const savedCatalog = state.catalog, savedCart = cart;
    state.catalog = structuredClone(state.catalog);
    cart = {};
    state.catalog = state.catalog.filter(item => item.id !== 'rinse');
    renderOrderCycleAddons();
    const missing = document.querySelector('#orderCycleAddons [data-addon-state="unconfigured"]');
    const missingControl = missing?.querySelector('[data-addon-plus]');
    state.catalog.find(item => item.id === 'extrawash').active = true;
    state.catalog.find(item => item.id === 'rinse') || state.catalog.push({ id:'rinse', name:'Rinse', kind:'load_addon', price:0, active:true, workflow:['wash'] });
    cart = { dry: 1 };
    document.getElementById('orderMode').value = 'normal';
    renderOrderCycleAddons();
    const row = document.querySelector('#orderCycleAddons [data-addon-state="ineligible-progress"]');
    const status = row?.querySelector('.addon-availability')?.textContent || '';
    const control = row?.querySelector('[data-addon-plus]');
    state.catalog = savedCatalog;
    cart = savedCart;
    renderOrderCycleAddons();
    return { missing:!!missing, missingControl:!!missingControl, progress:!!row, status, control:!!control };
  });
  expect(states).toMatchObject({ missing:true, missingControl:false, progress:true, control:false });
  expect(states.status).toContain('no washing step');
});

test('G04-C machine and service administration explain current effects and keep edits in shared dialogs', async ({ page }) => {
  await page.goto('/');
  await ownerSession(page);
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('[data-settings-tab="machines"]').click();
  await expect(page.locator('[data-machine-impact="W1"]')).toContainText('Available for new assignments');
  await page.locator('[data-machine-edit="W1"]').click();
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'form');
  await expect(page.locator('#genericModalBox')).toContainText('Shop maximum capacity filters eligible loads');
  await expect(page.locator('#meSave')).toHaveText('Save machine');
  await expect(page.locator('#meCancel')).toHaveText('Cancel');
  await page.locator('#meCancel').click();
  await page.locator('[data-settings-tab="services"]').click();
  const serviceId = await page.evaluate(() => state.catalog.find(item => item.id === 'regular')?.id);
  await expect(page.locator(`[data-service-effect="${serviceId}"]`)).toContainText('Creates a physical load');
  await page.locator(`[data-edit="${serviceId}"]`).click();
  await expect(page.locator('#genericModalBox')).toHaveAttribute('data-uxm-variant', 'operational');
  await expect(page.locator('#seSave')).toHaveText('Save service');
  await expect(page.locator('#seCancel')).toHaveText('Cancel');
  await expect(page.locator('#genericModalBox .uxm-dialog__description')).toContainText('Enabled');
  await expect(page.locator('#sePrice')).toHaveValue('190');
  await page.locator('#seCancel').click();
  expect(await page.evaluate(() => state.catalog.find(item => item.id === 'regular').price)).toBe(190);
  await page.evaluate(() => {
    state.transactions.push({ id:'SYN-G04-MACHINE', customer:'Synthetic Machine Customer', loads:[{ id:'SYN-G04-LOAD', serviceId:'regular', machine:'W1', stage:'washing', operationsTracked:true }] });
    renderMachineConfig();
  });
  await page.locator('[data-settings-tab="machines"]').click();
  await expect(page.locator('[data-machine-impact="W1"]')).toContainText('In use by');
  await page.locator('[data-machine-status="W1"]').click();
  await expect(page.locator('#genericModal')).toBeHidden();
  const guarded = await page.evaluate(() => state.machines.find(machine => machine.id === 'W1').operational);
  expect(guarded).toBe(true);
});
