import { test, expect } from './chrome-cdp-fixtures.mjs';

const staleIds = ['det-breeze', 'fab-del'];

async function staleV2Backup(page) {
  return page.evaluate(ids => {
    const data = structuredClone(state);
    data.inventoryCore = structuredClone(window.lndInventoryEngineV2.engine().snapshot());
    data.inventoryCore.products = data.inventoryCore.products.filter(item => !ids.includes(item.id));
    data.inventoryCore.packageDefinitions = data.inventoryCore.packageDefinitions.filter(item => !ids.includes(item.productId));
    for (const id of ids) delete data.inventoryCore.balances[id];
    data.inventoryCore.movements = data.inventoryCore.movements.filter(item => !ids.includes(item.productId));
    data.inventory.products = data.inventory.products.filter(item => !ids.includes(item.id));
    data.inventory.containers = data.inventory.containers.filter(item => !ids.includes(item.productId));
    return { app: 'Laba Nice Day Demo', appVersion: '16.5.13', schemaVersion: 21, exportedAt: new Date().toISOString(), data };
  }, staleIds);
}

async function restoreBackup(page, backup) {
  await page.locator('#nav [data-screen="dashboard"]').click();
  await page.locator('#restoreBackup').click();
  const enhanced = await page.evaluate(() => window.LND_RELEASE_CONFIG?.authenticationEnabled === true);
  if (enhanced) {
    const approver = page.locator('#laApprover');
    await expect(approver).toBeVisible();
    if (await approver.locator('option[value="owner"]').count()) await approver.selectOption('owner');
    await page.locator('#laPin').fill('567890');
    await page.locator('#laOK').click();
    await expect(page.locator('#genericModal')).toBeHidden();
  }
  await page.locator('#restoreFile').setInputFiles({ name: 'synthetic-v2-consumables.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  if (!enhanced) {
    const legacyApprover = page.locator('#approvalUser');
    await expect(legacyApprover).toBeVisible();
    await legacyApprover.selectOption('owner');
    await page.locator('#approvalPass').fill('567890');
    await page.locator('#approvalOk').click();
  }
  await expect(page.locator('#toast')).toContainText('Backup restored');
}

async function ownerSession(page) {
  await page.goto('/');
  await page.waitForFunction(() => !!localStorage.getItem('lndPublicDemo'));
  const config = await page.evaluate(() => window.LND_RELEASE_CONFIG || null);
  if (config?.authenticationEnabled === false) {
    await page.evaluate(() => { const owner=state.users.find(user=>user.role==='owner');state.session={userId:owner.id,shiftUserId:owner.id,shiftStart:Date.now(),locked:false};save(); });
    await page.reload();
    await expect(page.locator('#authOverlay')).toBeHidden();
    return;
  }
  if (await page.locator('#authOverlay').isVisible()) {
    await page.locator('#authPin').fill('567890');
    await page.locator('#authSignIn').click();
  }
  await expect(page.locator('#authOverlay')).toBeHidden();
}

test('v2 inventory is the only shop consumable catalog after initialization, restore, persistence, and offline reload', async ({ page }) => {
  await ownerSession(page);
  const fresh = await page.evaluate(() => {
    const active = kind => window.lndInventoryEngineV2.engine().snapshot().products
      .filter(item => item.active !== false && item.archived !== true && String(item.category).toLowerCase() === kind)
      .map(item => item.id).sort();
    return { detergent: window.supplyItems('detergent').map(item => item.id).sort(), fabcon: window.supplyItems('fabcon').map(item => item.id).sort(), canonicalDetergent: active('detergent'), canonicalFabcon: active('fabcon') };
  });
  expect(fresh.detergent).toEqual(fresh.canonicalDetergent);
  expect(fresh.fabcon).toEqual(fresh.canonicalFabcon);

  await restoreBackup(page, await staleV2Backup(page));
  const restored = await page.evaluate(ids => {
    const canonical = window.lndInventoryEngineV2.engine().snapshot().products;
    return {
      injected: state.inventory.products.filter(item => ids.includes(item.id)).map(item => item.id),
      selectors: { detergent: window.supplyItems('detergent').map(item => item.id).sort(), fabcon: window.supplyItems('fabcon').map(item => item.id).sort() },
      expected: {
        detergent: canonical.filter(item => item.active !== false && item.archived !== true && String(item.category).toLowerCase() === 'detergent').map(item => item.id).sort(),
        fabcon: canonical.filter(item => item.active !== false && item.archived !== true && String(item.category).toLowerCase() === 'fabcon').map(item => item.id).sort()
      }
    };
  }, staleIds);
  expect(restored.injected).toEqual([]);
  expect(restored.selectors).toEqual(restored.expected);

  await page.evaluate(ids => {
    state.inventory.products.push(
      { id: ids[0], name: 'Old legacy detergent', type: 'detergent', unit: 'mL', packages: [] },
      { id: ids[1], name: 'Old legacy fabric conditioner', type: 'fabcon', unit: 'mL', packages: [] }
    );
    save();
  }, staleIds);
  await page.reload();
  const persisted = await page.evaluate(ids => ({
    legacyKept: state.inventory.products.filter(item => ids.includes(item.id)).length,
    selectorIds: [...window.supplyItems('detergent'), ...window.supplyItems('fabcon')].map(item => item.id)
  }), staleIds);
  expect(persisted.legacyKept).toBe(2);
  expect(persisted.selectorIds).not.toContain(staleIds[0]);
  expect(persisted.selectorIds).not.toContain(staleIds[1]);

  await page.evaluate(async () => { await navigator.serviceWorker.ready; return true; });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForFunction(() => !!window.lndInventoryEngineV2?.engine?.());
  const offline = await page.evaluate(() => ({
    candidate: window.LND_RELEASE_CONFIG?.candidateId,
    detergentIds: window.supplyItems('detergent').map(item => item.id),
    fabconIds: window.supplyItems('fabcon').map(item => item.id)
  }));
  expect(offline.candidate).toBeTruthy();
  expect(offline.detergentIds).not.toContain(staleIds[0]);
  expect(offline.fabconIds).not.toContain(staleIds[1]);
  await page.context().setOffline(false);
});

test('stale consumable IDs are visible as invalid and block modal save and order confirmation', async ({ page }) => {
  await ownerSession(page);
  await restoreBackup(page, await staleV2Backup(page));
  await page.locator('#nav [data-screen="pos"]').click();
  await page.evaluate(() => {
    cart = { regular: 1 };
    cartOptions = { regular: [{ detergent: 'det-breeze', fabcon: 'customer' }] };
    window.renderCart();
  });
  await page.evaluate(() => { void window.manageServiceLoadSupplies('regular'); });
  const staleOption = page.locator('#genericModalBox [data-cp-source="detergent"]');
  await expect(staleOption).toBeVisible();
  await expect(staleOption.locator('option:disabled')).toContainText('Unavailable saved selection');
  await expect(page.locator('#genericModalBox #cpSave')).toBeDisabled();
  const activeId = await page.evaluate(() => window.supplyItems('detergent')[0].id);
  await staleOption.selectOption(activeId);
  await expect(page.locator('#genericModalBox #cpSave')).toBeEnabled();
  await page.locator('#genericModalBox #cpCancel').click();
  const line = await page.evaluate(() => ({
    validation: window.validateConsumableOrder(),
    pricing: window.consumablePricingForLoad('regular', 0).lines[0],
    plan: window.buildInventoryPlan(window.loadsFromCart('stale-shop-selection')[0])
  }));
  expect(line.validation).toContain('unavailable');
  expect(line.pricing).toMatchObject({ source: 'none', actualQuantity: 0, invalidSelection: true });
  expect(line.plan).toEqual([]);

  const before = await page.evaluate(() => state.transactions.length);
  await page.locator('#custName').fill('Synthetic Catalog Test');
  await page.locator('#custPhone').fill('09170000000');
  await page.locator('#paymentAmount').fill('0');
  await page.locator('#checkout').click();
  await expect(page.locator('#cart .cp-pricing-error')).toContainText('unavailable');
  expect(await page.evaluate(() => state.transactions.length)).toBe(before);

  const explicit = await page.evaluate(() => {
    cartOptions = { regular: [{ detergent: 'customer', fabcon: 'none' }] };
    return { validation: window.validateConsumableOrder(), sources: window.consumablePricingForLoad('regular', 0).lines.map(item => ({ source: item.source, invalidSelection: item.invalidSelection })) };
  });
  expect(explicit.validation).toBeNull();
  expect(explicit.sources).toEqual([{ source: 'customer', invalidSelection: false }, { source: 'none', invalidSelection: false }]);
});
