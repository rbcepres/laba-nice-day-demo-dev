import { test, expect } from './chrome-cdp-fixtures.mjs';
import { readFileSync } from 'node:fs';

const key = 'lndPublicDemo';

async function owner(page, viewport = { width: 1097, height: 634 }) {
  await page.setViewportSize(viewport);
  await page.goto('/');
  await page.waitForFunction(k => !!localStorage.getItem(k), key);
  const overlay = page.locator('#authOverlay');
  if (await overlay.isVisible()) {
    await page.locator('#authUserList [data-auth-user="owner"]').click();
    await page.locator('#authPin').fill('5678');
    await page.locator('#authSignIn').click();
    await expect(overlay).toBeHidden();
  }
}

test('M1: modal locks background, scrolls itself at reduced height, nests, and restores page position', async ({ page }) => {
  await owner(page, { width: 1097, height: 226 });
  await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.id = 'modal-scroll-fixture';
    probe.style.cssText = 'height:1400px';
    document.body.append(probe);
    window.scrollTo(0, 360);
  });
  const initial = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => { window.openModal(`<h2>Outer fixture</h2><div style="height:900px">Outer scroll content</div><button id="outer-close">Close</button>`); });
  await expect(page.locator('#genericModal')).toHaveClass(/show/);
  const locked = await page.evaluate(() => ({ position: document.body.style.position, top: document.body.style.top, overflow: getComputedStyle(document.querySelector('#genericModalBox')).overflowY, maxHeight: getComputedStyle(document.querySelector('#genericModalBox')).maxHeight }));
  expect(locked.position).toBe('fixed');
  expect(locked.top).toBe(`-${initial}px`);
  expect(locked.overflow).toBe('auto');
  const modalBox = page.locator('#genericModalBox');
  await modalBox.evaluate(el => { el.scrollTop = el.scrollHeight; });
  expect(await modalBox.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await page.evaluate(() => { window.openModal('<h2>Nested fixture</h2><button id="nested-close">Close nested</button>'); });
  await expect(page.locator('#genericModalBox')).toContainText('Nested fixture');
  await page.evaluate(() => window.closeModal('nested'));
  await expect(page.locator('#genericModalBox')).toContainText('Outer fixture');
  await page.evaluate(() => window.closeModal('outer'));
  await expect(page.locator('#genericModal')).not.toHaveClass(/show/);
  expect(await page.evaluate(() => ({ y: window.scrollY, position: document.body.style.position }))).toEqual({ y: initial, position: '' });
});

test('M1: selected page restores after reload and unavailable inventory safely falls back', async ({ page }) => {
  await owner(page);
  await page.locator('#nav [data-screen="customers"]').click();
  await page.reload();
  await expect(page.locator('#customers')).toHaveClass(/active/);
  await page.evaluate(k => {
    const value = JSON.parse(localStorage.getItem(k));
    value.inventory.mode = 'disabled';
    localStorage.setItem(k, JSON.stringify(value));
    localStorage.setItem('lndCurrentScreen', 'inventory');
  }, key);
  await page.reload();
  await expect(page.locator('#pos')).toHaveClass(/active/);
  await expect(page.locator('#nav [data-screen="inventory"]')).toBeHidden();
});

test('M1/M2: navigation order and Settings search respect visible settings and navigate to result', async ({ page }) => {
  await owner(page);
  const navOrder = await page.locator('#nav [data-screen]').evaluateAll(nodes => nodes.map(node => node.dataset.screen));
  expect(navOrder.indexOf('dashboard')).toBeLessThan(navOrder.indexOf('servicesAdmin'));
  expect(navOrder.indexOf('servicesAdmin')).toBeLessThan(navOrder.indexOf('audit'));
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  const search = page.locator('#lndSettingsSearchInput');
  await search.fill('partial payments');
  await expect(page.locator('#lndSettingsSearchResults')).toBeVisible();
  await expect(page.locator('#lndSettingsSearchResults')).toContainText(/payment/i);
  await page.locator('#lndSettingsSearchResults button').first().click();
  await expect(page.locator('[data-settings-tab="payments"]')).toHaveClass(/active/);
  await expect(page.locator('#allowPartialPayments')).toBeVisible();
});

test('M3: malformed persisted consumption plans cannot mutate stock or create movements', async ({ page }) => {
  await owner(page);
  const result = await page.evaluate(() => {
    const product = state.inventory.products.find(item => item.id === 'det-default');
    const before = window.totalStock ? window.totalStock(product) : (product.packages || []).reduce((n, pkg) => n + pkg.sizeMl * pkg.unopenedCount + pkg.openedRemainingMl, 0);
    const load = { id: 'v26-invalid-plan', inventoryAutomaticAtOrder: true, inventoryTrigger: 'confirm_order', inventoryPlan: [{ productId: product.id, qty: -25, unit: product.unit }] };
    state.transactions.push({ id: 992601, loads: [load] });
    const negative = window.applyInventoryDeduction(load, 'confirm_order');
    const afterNegative = window.totalStock ? window.totalStock(product) : (product.packages || []).reduce((n, pkg) => n + pkg.sizeMl * pkg.unopenedCount + pkg.openedRemainingMl, 0);
    const wrongUnitLoad = { id: 'v26-wrong-unit', inventoryAutomaticAtOrder: true, inventoryTrigger: 'confirm_order', inventoryPlan: [{ productId: product.id, qty: 25, unit: 'pieces' }] };
    state.transactions.push({ id: 992602, loads: [wrongUnitLoad] });
    const wrongUnit = window.applyInventoryDeduction(wrongUnitLoad, 'confirm_order');
    return { before, afterNegative, negative, wrongUnit, moves: state.inventory.movements.filter(m => ['v26-invalid-plan', 'v26-wrong-unit'].includes(m.loadId)).length };
  });
  expect(result.before).toBe(result.afterNegative);
  expect(result.negative).toMatchObject({ status: 'pending', invalid: true });
  expect(result.wrongUnit).toMatchObject({ status: 'pending', invalid: true });
  expect(result.moves).toBe(0);
});

test('M3/M6: inventory movement history is not truncated at 1,000 records', async ({ page }) => {
  await owner(page);
  const result = await page.evaluate(() => {
    const inv = state.inventory;
    const startingCount = inv.movements.length;
    inv.movements.push(...Array.from({ length: 1005 }, (_, i) => ({ id: `v26-history-${i}`, ts: Date.now() + i, productId: 'det-default', qty: -1, kind: 'adjustment', eventId: `v26-history-event-${i}` })));
    localStorage.setItem('lndPublicDemo', JSON.stringify(state));
    return { startingCount, resultingCount: inv.movements.length, retained: inv.movements.filter(m => String(m.eventId || '').startsWith('v26-history-event-')).length };
  });
  expect(result.retained).toBe(1005);
  expect(result.resultingCount).toBe(result.startingCount + 1005);
  // Guard both movement writers against reintroducing silent ledger truncation.
  expect(readFileSync(new URL('../index.html', import.meta.url), 'utf8')).not.toMatch(/state\.inventory\.movements\.length\s*>\s*1000/);
  expect(readFileSync(new URL('../index.html', import.meta.url), 'utf8')).not.toMatch(/I\(\)\.movements\.length\s*>\s*1000/);
  await page.reload();
  const persisted = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).inventory.movements.filter(m => String(m.eventId || '').startsWith('v26-history-event-')).length, key);
  expect(persisted).toBe(1005);
});

test('M4/M5: inventory status summaries, category/search filters, sorting, and compact list use configured stock data', async ({ page }) => {
  await owner(page);
  await page.evaluate(k => {
    const value = JSON.parse(localStorage.getItem(k));
    value.inventory.mode = 'basic';
    const standardDetergent = value.inventory.products.find(product => product.id === 'det-default');
    if (standardDetergent) { standardDetergent.reorderAt = 500; standardDetergent.approachingLowAt = 6000; }
    value.inventory.products.push(
      { id: 'v26-det-low', name: 'Synthetic Low Detergent', type: 'detergent', unit: 'mL', packages: [{ id: 'v26-det-low-p', sizeMl: 1000, unopenedCount: 0, openedRemainingMl: 400 }], reorderAt: 500, approachingLowAt: 800, basicUsagePerLoad: 50 },
      { id: 'v26-fab-approach', name: 'Synthetic Fabcon Approach', type: 'fabcon', unit: 'mL', packages: [{ id: 'v26-fab-p', sizeMl: 1000, unopenedCount: 0, openedRemainingMl: 700 }], reorderAt: 300, approachingLowAt: 800 },
      { id: 'v26-custom-out', name: 'Synthetic Tape', type: 'other', categoryLabel: 'Packaging', unit: 'pc', stockQty: 0, stockPc: 0, reorderAt: 2 }
    );
    localStorage.setItem(k, JSON.stringify(value));
  }, key);
  await page.reload();
  await owner(page);
  await page.locator('#nav [data-screen="inventory"]').click();
  await expect(page.locator('[data-inv-count="all"]')).not.toHaveText('0');
  const low = await page.locator('[data-inv-count="low"]').innerText();
  const approaching = await page.locator('[data-inv-count="approaching"]').innerText();
  const out = await page.locator('[data-inv-count="out"]').innerText();
  expect(Number(low)).toBeGreaterThan(0);
  expect(Number(approaching)).toBeGreaterThan(0);
  expect(Number(out)).toBeGreaterThan(0);
  await page.locator('#v26InventoryCategory').selectOption('detergent');
  await expect(page.locator('#invStockPanel')).toContainText('Synthetic Low Detergent');
  await expect(page.locator('#invStockPanel .m4-basic-row:visible').filter({ hasText: 'Synthetic Fabcon Approach' })).toHaveCount(0);
  await page.locator('#v26InventoryCategory').selectOption('all');
  await page.locator('#v26InventorySearch').fill('synthetic tape');
  await expect(page.locator('#invStockPanel')).toContainText('Synthetic Tape');
  await expect(page.locator('#invStockPanel .m4-basic-row:visible')).toHaveCount(1);
  const geometry = await page.locator('#invStockPanel .m4-basic-row:visible').first().evaluate(row => ({ width: row.getBoundingClientRect().width, client: row.parentElement.clientWidth, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
  expect(geometry.width).toBeGreaterThan(200);
  expect(geometry.overflow).toBeLessThanOrEqual(0);
  await page.locator('#v26InventorySearch').fill('');
  await page.locator('[data-inv-status="out"]').click();
  await expect(page.locator('#invStockPanel .m4-basic-row:visible').filter({ hasText: 'Synthetic Tape' })).toHaveCount(1);
  await page.locator('[data-inv-status="all"]').click();
  await page.locator('#v26InventorySort').click();
  await expect(page.locator('#v26InventorySortMenu')).toBeVisible();
  await page.locator('[data-inv-sort="name-desc"]').click();
  await expect(page.locator('#invStockPanel .m4-basic-row:visible').first()).toContainText('Synthetic Tape');
  await page.locator('#nav [data-screen="pos"]').click();
  await expect(page.locator('.v26-order-stock-status')).toContainText(/Ariel.*Approaching Low/i);
});

test('M6: Stock History is separate from the stock list and filters existing movements', async ({ page }) => {
  await owner(page);
  await page.evaluate(k => {
    const value = JSON.parse(localStorage.getItem(k));
    value.inventory.mode = 'basic';
    value.inventory.movements.unshift({ id: 'v26-history-filter', ts: Date.now(), productId: 'det-default', qty: -80, kind: 'consumption', reason: 'Synthetic order consumption', transactionId: 992620, actor: 'Synthetic Owner' });
    localStorage.setItem(k, JSON.stringify(value));
  }, key);
  await page.reload();
  await owner(page);
  await page.locator('#nav [data-screen="inventory"]').click();
  const history = page.locator('[data-invtab="movements"]');
  await expect(history).toHaveText('Stock History');
  await history.click();
  await expect(page.locator('#invStockPanel')).toBeHidden();
  await expect(page.locator('#invMovementsPanel')).toBeVisible();
  await expect(page.locator('#invMovementsPanel')).toContainText('Synthetic order consumption');
  await page.locator('[data-history-kind]').selectOption('consumption');
  await expect(page.locator('#invMovementsPanel')).toContainText('Order #992620');
});

test('M4/M6: attendants cannot replenish or inspect detailed stock history', async ({ page }) => {
  await owner(page);
  await page.evaluate(k => {
    const value = JSON.parse(localStorage.getItem(k));
    value.session.userId = 'staff'; value.session.locked = false; value.inventory.mode = 'basic';
    localStorage.setItem(k, JSON.stringify(value));
  }, key);
  await page.reload();
  await page.locator('#nav [data-screen="inventory"]').click();
  await expect(page.locator('#invStockPanel')).toBeVisible();
  expect(await page.evaluate(() => window.hasPermission('inventory.receive'))).toBe(false);
  await expect(page.locator('#invStockPanel [data-m4-receive]')).toHaveCount(0);
  await expect(page.locator('[data-invtab="movements"]')).toBeHidden();
});
