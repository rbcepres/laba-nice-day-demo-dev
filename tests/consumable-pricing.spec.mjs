import { readFile } from 'node:fs/promises';
import { test, expect } from './chrome-cdp-fixtures.mjs';

test('minimal external CDP application smoke loads the isolated synthetic LND app',async({page})=>{
  await expect(page.locator('#authOverlay')).toBeVisible();
  await expect(page.locator('header.top')).toBeVisible();
  const result=await page.evaluate(()=>({version:window.__lndCandidateVersion,seed:!!localStorage.getItem('lndPublicDemo'),serviceWorker:!!navigator.serviceWorker}));
  expect(result.version).toBe('v16.5.13-dev.2.2.18');
  expect(result.seed).toBeTruthy();
  expect(result.serviceWorker).toBeTruthy();
});

async function ownerSession(page){
  await page.evaluate(async()=>{
    const owner=state.users.find(user=>user.role==='owner');
    owner.credential=await window.lndLocalAuthCrypto.makeVerifier('7654321');
    owner.pinSetupRequired=false;owner.mustChangePin=false;owner.authFailures=0;owner.authLockedUntil=0;
    state.authDefaultsVersion=6;state.authBootstrapRequired=false;
    state.session={userId:owner.id,shiftUserId:owner.id,shiftStart:Date.now(),locked:false};save();
  });
  await page.reload();
  await expect(page.locator('#authOverlay')).toBeHidden();
}

test('per-load consumable pricing snapshots drive the exact inventory plan and preserve selected pricing rules',async({page})=>{
  await ownerSession(page);
  const result=await page.evaluate(()=>{
    const engine=window.lndInventoryEngineV2.engine(),snapshot=engine.snapshot();
    const detergent=snapshot.products.find(item=>item.id===state.inventory.defaults.detergent),fabcon=snapshot.products.find(item=>item.id===state.inventory.defaults.fabcon);
    if(!detergent||!fabcon)throw new Error('Default consumable products are missing');
    for(const [p,usage,serving,surcharge] of [[detergent,70,40,0],[fabcon,80,20,30]]){
      const result=engine.updateProduct({operationId:'cp-config-'+p.id,actor:'Owner',reason:'Synthetic consumable pricing fixture'},p.id,{consumption:{...p.consumption,usagePerLoad:usage,extraServingQuantity:serving,automaticDeduction:true},pricing:{surchargePerLoad:surcharge}});
      if(!result.ok)throw new Error('Could not configure synthetic product: '+result.code);
    }
    state.inventory.automaticDeduction=true;
    cart={full:1};cartOptions={full:[{detergent:detergent.id,fabcon:fabcon.id,detergentPaidServings:2,detergentComplimentaryMl:25,fabconPaidServings:0,fabconComplimentaryMl:0}]};
    const price=window.cartSubtotal(),load=window.loadsFromCart('cp-price-fixture')[0],plan=window.buildInventoryPlan(load),charges=window.consumableOrderChargeLines();
    load.consumptionOverride={detergentMl:0};const zeroOverride={qty:window.requiredMl(load,'detergent'),price:window.cartSubtotal(),charges:window.consumableOrderChargeLines()};
    load.consumptionOverride={detergentMl:105};const arbitraryOverride={qty:window.requiredMl(load,'detergent'),price:window.cartSubtotal(),charges:window.consumableOrderChargeLines()};
    const fullLoad={price,actual:load.consumablePricing.supplies.map(item=>({kind:item.kind,source:item.source,actual:item.actualQuantity,paid:item.paidExtraCharge,premium:item.premiumSurchargePerLoad})),plan,charges,zeroOverride,arbitraryOverride};
    cart={full:1};cartOptions={full:[{detergent:'customer',fabcon:'customer'}]};const bothNotShop=window.cartSubtotal();
    cart={full:1};cartOptions={full:[{detergent:detergent.id,fabcon:'customer'}]};const oneShop=window.cartSubtotal(),oneShopCharges=window.consumableOrderChargeLines();
    cart={full:1};cartOptions={full:[{detergent:detergent.id,fabcon:'customer',detergentPaidServings:2}]};const oneShopWithExtras=window.cartSubtotal(),oneShopWithExtrasCharges=window.consumableOrderChargeLines();
    cart={regular:1};cartOptions={regular:[{detergent:'customer',fabcon:fabcon.id}]};const onePremiumPackage=window.cartSubtotal(),onePremiumPackageCharges=window.consumableOrderChargeLines();
    cart={full:1};cartOptions={full:[{detergent:'none',fabcon:fabcon.id}]};const onePremiumFull=window.cartSubtotal(),onePremiumFullCharges=window.consumableOrderChargeLines();
    cart={full:1};cartOptions={full:[{detergent:'customer',fabcon:'customer',detergentPaidServings:4,fabconComplimentaryMl:80}]};const noShopNoExtraPrice=window.cartSubtotal(),noShopNoExtra=window.loadsFromCart('cp-no-shop')[0],noShopNoExtraCharges=window.consumableOrderChargeLines();
    cart={full:2};cartOptions={full:[{detergent:detergent.id,fabcon:fabcon.id},{detergent:detergent.id,fabcon:fabcon.id}]};
    const twoLoadsPrice=window.cartSubtotal(),twoLoads=window.loadsFromCart('cp-multi').map(item=>item.consumablePricing.supplies.map(s=>s.actualQuantity));
    return {fullLoad,bothNotShop,oneShop,oneShopCharges,oneShopWithExtras,oneShopWithExtrasCharges,onePremiumPackage,onePremiumPackageCharges,onePremiumFull,onePremiumFullCharges,noShopNoExtra:{price:noShopNoExtraPrice,lines:noShopNoExtra.consumablePricing.supplies.map(line=>({source:line.source,actual:line.actualQuantity,paid:line.paidServingCount,complimentary:line.complimentaryExtraQuantity})),charges:noShopNoExtraCharges,detPlan:window.buildInventoryPlan(noShopNoExtra).filter(x=>x.productId===detergent.id)},twoLoadsPrice,twoLoads};
  });
  expect(result.fullLoad.price).toBe(270);
  expect(result.fullLoad.actual).toEqual([{kind:'detergent',source:'shop',actual:175,paid:30,premium:0},{kind:'fabcon',source:'shop',actual:80,paid:0,premium:30}]);
  expect(result.fullLoad.plan).toEqual([{productId:expect.any(String),qty:175,unit:'mL',containerId:null},{productId:expect.any(String),qty:80,unit:'mL',containerId:null}]);
  const chargeComponents=charges=>charges.map(charge=>[charge.component,charge.amount]).sort(([a],[b])=>a.localeCompare(b));
  expect(result.fullLoad.charges).toHaveLength(2);
  expect(chargeComponents(result.fullLoad.charges)).toEqual([['paid_extra',30],['premium_surcharge',30]]);
  expect(result.fullLoad.zeroOverride).toMatchObject({qty:0,price:270});
  expect(result.fullLoad.zeroOverride.charges).toHaveLength(2);
  expect(chargeComponents(result.fullLoad.zeroOverride.charges)).toEqual([['paid_extra',30],['premium_surcharge',30]]);
  expect(result.fullLoad.arbitraryOverride).toMatchObject({qty:105,price:270});
  expect(result.fullLoad.arbitraryOverride.charges).toHaveLength(2);
  expect(chargeComponents(result.fullLoad.arbitraryOverride.charges)).toEqual([['paid_extra',30],['premium_surcharge',30]]);
  expect(result.bothNotShop).toBe(190);
  expect(result.oneShop).toBe(205);
  expect(result.oneShopCharges).toHaveLength(1);
  expect(chargeComponents(result.oneShopCharges)).toEqual([['supply_source_adjustment',-5]]);
  expect(result.oneShopWithExtras).toBe(235);
  expect(result.oneShopWithExtrasCharges).toHaveLength(2);
  expect(chargeComponents(result.oneShopWithExtrasCharges)).toEqual([['paid_extra',30],['supply_source_adjustment',-5]]);
  expect(result.onePremiumPackage).toBe(205);
  expect(result.onePremiumPackageCharges).toHaveLength(1);
  expect(chargeComponents(result.onePremiumPackageCharges)).toEqual([['service_package_adjustment',15]]);
  expect(result.onePremiumFull).toBe(235);
  expect(result.onePremiumFullCharges).toHaveLength(2);
  expect(chargeComponents(result.onePremiumFullCharges)).toEqual([['premium_surcharge',30],['supply_source_adjustment',-5]]);
  expect(result.noShopNoExtra).toMatchObject({price:190,lines:[{source:'customer',actual:70,paid:0,complimentary:0},{source:'customer',actual:80,paid:0,complimentary:0}],charges:[{component:'supply_source_adjustment',amount:-20,loadIndex:0}],detPlan:[]});
  expect(result.twoLoadsPrice).toBe(480);
  expect(result.twoLoads).toEqual([[70,80],[70,80]]);
});

test('New Order per-load editor saves a customer-provided fabcon choice and prices the remaining shop detergent correctly',async({page},testInfo)=>{
  await page.setViewportSize({width:1097,height:634});
  await ownerSession(page);
  await page.evaluate(()=>{const e=window.lndInventoryEngineV2.engine(),p=e.snapshot().products.find(item=>item.id===state.inventory.defaults.fabcon);const r=e.updateProduct({operationId:'cp-ui-premium-config',actor:'Owner',reason:'Synthetic UI test'},p.id,{pricing:{surchargePerLoad:30},consumption:{...p.consumption,usagePerLoad:80,extraServingQuantity:20,automaticDeduction:true}});if(!r.ok)throw new Error(r.code);});
  await page.locator('#nav [data-screen="pos"]').click();
  await page.locator('#services .svc-full').click();
  await page.locator('#orderSupplyDetails > summary').click();
  await page.locator('#modifyOrderSupplies').click();
  const dialog=page.locator('#genericModal');
  await expect(dialog).toHaveClass(/show/);
  await expect(dialog.locator('.cp-load')).toHaveCount(1);
  await page.screenshot({path:testInfo.outputPath('per-load-consumable-editor.png'),fullPage:false});
  const det=dialog.locator('[data-cp-source="detergent"]');
  await expect(det.locator('option[value="none"]')).toHaveText('No consumable');
  await dialog.locator('[data-cp-paid="detergent"]').fill('2');
  await dialog.locator('[data-cp-complimentary="detergent"]').fill('25');
  await dialog.locator('[data-cp-source="fabcon"]').selectOption('customer');
  await expect(dialog.locator('[data-cp-paid="fabcon"]')).toBeDisabled();
  await expect(dialog.locator('[data-cp-preview="detergent"]')).toContainText('175 mL');
  await dialog.locator('#cpSave').click();
  await expect(dialog).not.toHaveClass(/show/);
  await expect(page.locator('#total')).toContainText('235');
  const saved=await page.evaluate(()=>({options:cartOptions.full[0],price:window.cartSubtotal(),charges:window.consumableOrderChargeLines(),plan:window.buildInventoryPlan(window.loadsFromCart('cp-editor-saved')[0])}));
  expect(saved.options.detergentPaidServings).toBe(2);
  expect(saved.options.detergentComplimentaryMl).toBe(25);
  expect(saved.options.fabcon).toBe('customer');
  // One shop-provided supply uses the PHP 205 full-service tier. Two detergent
  // extras add PHP 30; customer-provided premium fabcon adds no premium fee.
  expect(saved.price).toBe(235);
  expect(saved.charges).toHaveLength(2);
  expect(saved.charges.map(charge=>[charge.component,charge.amount]).sort(([a],[b])=>a.localeCompare(b))).toEqual([['paid_extra',30],['supply_source_adjustment',-5]]);
  expect(saved.plan).toEqual([{productId:expect.any(String),qty:175,unit:'mL',containerId:null}]);
});

test('Regular Wash/Dry/Fold package defaults to customer supplies and applies the PHP 190/205/210 tiers',async({page},testInfo)=>{
  await ownerSession(page);
  const result=await page.evaluate(()=>{
    cart={regular:1};cartOptions={};window.renderCart();
    const standard=window.cartSubtotal(),options=cartOptions.regular[0];
    options.detergent=state.inventory.defaults.detergent;
    const oneShop=window.cartSubtotal();
    options.fabcon=state.inventory.defaults.fabcon;
    const bothShop=window.cartSubtotal();
    const load=window.loadsFromCart('cp-regular')[0];
    return {standard,oneShop,bothShop,defaults:{det:cartOptions.regular[0].detergent,fab:cartOptions.regular[0].fabcon},snapshot:load.consumablePricing};
  });
  await page.screenshot({path:testInfo.outputPath('regular-service-supply-tier.png'),fullPage:false});
  expect(result.standard).toBe(190);
  expect(result.oneShop).toBe(205);
  expect(result.bothShop).toBe(210);
  expect(result.snapshot.supplies.map(line=>line.source)).toEqual(['shop','shop']);
  expect(result.snapshot.baseAdjustment).toBe(20);
});

test('multiple loads retain independent product choices, premium fees, extra charges, and stock plans',async({page},testInfo)=>{
  await ownerSession(page);
  const result=await page.evaluate(()=>{
    const engine=window.lndInventoryEngineV2.engine(),snap=engine.snapshot(),standard=snap.products.find(p=>p.id===state.inventory.defaults.detergent);
    const premium={id:'cp-premium-detergent',name:'Synthetic Premium Detergent',category:'Detergent',baseUnit:'mL',openingStock:5000,openingStockTicks:5000000,approachingLowTicks:0,lowStockTicks:0,consumption:{usagePerLoad:70,extraServingQuantity:20,automaticDeduction:true},pricing:{surchargePerLoad:30}};
    const add=engine.addProduct({operationId:'cp-multi-premium-add',actor:'Owner',reason:'Synthetic multi-load fixture'},premium);
    if(!add.ok)throw new Error('Could not create synthetic premium detergent '+add.code);
    const stockDefault=engine.updateProduct({operationId:'cp-multi-default-config',actor:'Owner',reason:'Synthetic multi-load fixture'},standard.id,{consumption:{...standard.consumption,usagePerLoad:70,extraServingQuantity:40,automaticDeduction:true},pricing:{surchargePerLoad:0}});
    if(!stockDefault.ok)throw new Error(stockDefault.code);
    state.inventory.automaticDeduction=true;cart={full:2};cartOptions={full:[{detergent:standard.id,fabcon:state.inventory.defaults.fabcon},{detergent:premium.id,fabcon:'customer',detergentPaidServings:1}]};
    const price=window.cartSubtotal(),loads=window.loadsFromCart('cp-mixed-loads');window.renderCart();return {price,loads:loads.map(load=>({product:load.consumablePricing.supplies.map(line=>line.productId),sources:load.consumablePricing.supplies.map(line=>line.source),actual:load.consumablePricing.supplies.map(line=>line.actualQuantity),plan:window.buildInventoryPlan(load)})),charges:window.consumableOrderChargeLines().map(line=>[line.component,line.amount])};
  });
  await page.screenshot({path:testInfo.outputPath('multiple-load-consumable-pricing.png'),fullPage:false});
  expect(result.price).toBe(460);
  expect(result.loads[0].actual).toEqual([70,80]);
  expect(result.loads[1].sources).toEqual(['shop','customer']);
  expect(result.loads[1].actual).toEqual([90,80]);
  expect(result.loads[1].plan).toEqual([{productId:expect.any(String),qty:90,unit:'mL',containerId:null}]);
  expect(result.charges).toEqual([['supply_source_adjustment',-5],['premium_surcharge',30],['paid_extra',15]]);
});

test('Stable pricing upgrade preserves custom catalog values, legacy charges and intentionally unlinked add-ons', async ({ page }) => {
  await page.request.post('/__test__/upgrade-stable');
  try {
    await page.evaluate(() => localStorage.clear());
    await page.goto('/upgrade/');
    await page.waitForFunction(() => !!localStorage.getItem('lndPublicDemo'));
    const before = await page.evaluate(() => {
      const key = 'lndPublicDemo';
      const data = JSON.parse(localStorage.getItem(key));
      data.catalog.find(item => item.id === 'full').price = 230;
      data.catalog.find(item => item.id === 'det').price = 17;
      const charges = [{name:'Full Service',amount:230},{name:'Manual premium add-on',amount:30}];
      data.transactions = [{id:99071,createdAt:Date.now(),customer:'Synthetic Legacy Pricing',total:260,subtotal:260,items:[['Full Service',1,230]],charges,payments:[],loads:[]}];
      localStorage.setItem(key, JSON.stringify(data));
      return {charges};
    });
    await page.request.post('/__test__/upgrade-candidate');
    await page.goto('/upgrade/');
    await page.waitForFunction(() => typeof window.calculateConsumableOrderPricing === 'function');
    await ownerSession(page);
    const upgraded = await page.evaluate(() => {
      cart = { full:1 };
      cartOptions = { full:[{detergent:state.inventory.defaults.detergent,fabcon:'customer',detergentPaidServings:2}] };
      const det = state.catalog.find(item => item.id === 'det');
      const customized = {price:det.price,category:det.inventoryCategory,total:window.cartSubtotal()};
      det.price = 0;
      const zeroPrice = {total:window.cartSubtotal(),servings:window.calculateConsumableOrderPricing()[0].lines[0].paidServingCount};
      det.price = 17;
      det.inventoryCategory = null;
      save();
      return {customized,zeroPrice,transaction:state.transactions.find(item => item.id === 99071)};
    });
    expect(upgraded.customized).toEqual({price:17,category:'detergent',total:259});
    expect(upgraded.zeroPrice).toEqual({total:225,servings:2});
    expect(upgraded.transaction).toMatchObject({total:260,charges:before.charges});
    expect(upgraded.transaction).not.toHaveProperty('consumablePricing');
    await page.reload();
    const unlinked = await page.evaluate(() => {
      cart = { full:1 };
      cartOptions = { full:[{detergent:state.inventory.defaults.detergent,fabcon:'customer',detergentPaidServings:2,detergentComplimentaryMl:25}] };
      const det = state.catalog.find(item => item.id === 'det');
      const line = window.calculateConsumableOrderPricing()[0].lines[0];
      return {category:det.inventoryCategory,price:det.price,total:window.cartSubtotal(),actual:line.actualQuantity,servings:line.paidServingCount};
    });
    expect(unlinked).toEqual({category:null,price:17,total:225,actual:95,servings:0});
  } finally {
    await page.request.post('/__test__/upgrade-stable');
  }
});

test('checkout persists linked charges and stock quantities through receipt and offline reload', async ({ page, context }) => {
  await ownerSession(page);
  const before = await page.evaluate(() => {
    state.uiSettings.operationsTracking = false;
    state.printSettings.offerReceiptAfterOrder = false;
    state.printSettings.offerLabelsAfterOrder = false;
    const id = state.inventory.defaults.detergent;
    const engine = window.lndInventoryEngineV2.engine();
    const product = engine.snapshot().products.find(item => item.id === id);
    const configured = engine.updateProduct({operationId:'cp-checkout-config',actor:'Owner',reason:'Synthetic pricing checkout'},id,{consumption:{...product.consumption,usagePerLoad:70,extraServingQuantity:40,automaticDeduction:true},pricing:{surchargePerLoad:0}});
    if (!configured.ok) throw new Error(configured.code);
    state.inventory.automaticDeduction = true;
    cart = {full:1};
    cartOptions = {full:[{detergent:id,fabcon:'customer',detergentPaidServings:2,detergentComplimentaryMl:25}]};
    window.renderCart();
    save();
    return {id,stock:engine.total(id),orders:state.transactions.length};
  });
  await expect(page.locator('#total')).toHaveText('₱235');
  await page.locator('#customerIdentityDetails').evaluate(element => { element.open = true; });
  await page.locator('#custName').fill('Synthetic Pricing Checkout');
  await page.locator('#custPhone').fill('09170000181');
  await page.locator('#selectUnpaidPayment').click();
  await page.locator('#checkout').click();
  await expect.poll(() => page.evaluate(() => state.transactions.length)).toBe(before.orders + 1);
  const confirmed = await page.evaluate(productId => {
    const t = state.transactions.at(-1), load = t.loads[0], receipt = window.LNDReceiptPresentation(t);
    return {id:t.id,total:t.total,payments:t.payments,stock:window.lndInventoryEngineV2.engine().total(productId),actual:load.consumablePricing.supplies[0],charges:receipt.extras.map(({amount})=>amount),receiptTotal:receipt.total};
  }, before.id);
  expect(confirmed).toMatchObject({total:235,payments:[],stock:before.stock-175,actual:{actualQuantity:175,paidServingCount:2,complimentaryExtraQuantity:25},charges:[-5,30],receiptTotal:235});
  await page.locator('#nav [data-screen="dashboard"]').click();
  const file = page.waitForEvent('download');
  await page.locator('#exportDetailsCsv').click();
  await page.locator('#laApprover').selectOption('owner');
  await page.locator('#laPin').fill('7654321');
  await page.locator('#laOK').click();
  const csv = await readFile(await (await file).path(), 'utf8');
  expect(csv).toContain('Detergent actual mL');
  expect(csv).toMatch(/,175,2,25,80,0,0(?=\r?\n|$)/);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  try {
    await page.reload();
    const persisted = await page.evaluate(id => state.transactions.find(t => t.id === id), confirmed.id);
    expect(persisted.total).toBe(235);
    expect(persisted.loads[0].consumablePricing.supplies[0]).toEqual(confirmed.actual);
  } finally {
    await context.setOffline(false);
  }
});
