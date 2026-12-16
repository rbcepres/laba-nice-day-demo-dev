import { test, expect } from './chrome-cdp-fixtures.mjs';

const key = 'lndPublicDemo';
async function signInOwner(page) {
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
async function openInventorySettings(page) {
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('[data-settings-tab="system"]').click();
  await expect(page.locator('#inventoryModeSettings')).toBeVisible();
}
async function state(page) {
  return page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
}

test('fresh install defaults to Basic; existing mode-less installation migrates to Advanced', async ({ page }) => {
  await page.goto('/');
  let s = await state(page);
  expect(s.inventory.mode).toBe('basic');
  await page.evaluate(k => { const x = JSON.parse(localStorage.getItem(k)); delete x.inventory.mode; delete x.inventory.automaticDeduction; localStorage.setItem(k, JSON.stringify(x)); }, key);
  await page.reload();
  s = await state(page);
  expect(s.inventory.mode).toBe('advanced');
  expect(s.inventory.automaticDeduction).toBe(true);
});

test('mode changes preserve stock, products, package/container configuration, rules and movement history', async ({ page }) => {
  await signInOwner(page);
  await page.evaluate(k => { const x = JSON.parse(localStorage.getItem(k)); x.inventory.movements.push({id:'m4-preserve',ts:1,productId:'det-default',qty:-3,reason:'synthetic history'}); x.inventory.products[0].testHistoricalPrice=12.34; localStorage.setItem(k, JSON.stringify(x)); }, key);
  await page.reload();
  await openInventorySettings(page);
  const before = await page.evaluate(() => JSON.stringify({products:state.inventory.products,packages:state.inventory.products.map(p=>p.packages),containers:state.inventory.containers,movements:state.inventory.movements,defaults:state.inventory.defaults}));
  for (const mode of ['advanced','disabled','basic','advanced']) {
    await page.locator('#inventoryModeSelect').selectOption(mode);
    const s = await state(page);
    expect(s.inventory.mode).toBe(mode);
    const after = await page.evaluate(() => JSON.stringify({products:state.inventory.products,packages:state.inventory.products.map(p=>p.packages),containers:state.inventory.containers,movements:state.inventory.movements,defaults:state.inventory.defaults}));
    expect(after).toBe(before);
  }
  await expect(page.locator('#nav [data-screen="inventory"]')).toBeVisible();
});

test('Disabled hides Inventory, exposes read-only history, and never backfills a skipped event after re-enable', async ({ page }) => {
  await signInOwner(page);
  await openInventorySettings(page);
  await page.locator('#inventoryModeSelect').selectOption('disabled');
  await expect(page.locator('#nav [data-screen="inventory"]')).toBeHidden();
  await expect(page.locator('#disabledInventoryHistory')).toBeVisible();
  const result = await page.evaluate(() => {
    const p=state.inventory.products.find(x=>x.id==='det-default');
    const before=window.totalStock ? window.totalStock(p) : p.packages.reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0);
    const l={id:'m4-disabled-load',inventoryAutomaticAtOrder:false,inventoryPlan:[{productId:p.id,qty:100,unit:'mL'}]};
    state.transactions.push({id:8811,loads:[l]});
    const first=window.applyInventoryDeduction(l,'confirm_order');state.inventory.mode='basic';const second=window.applyInventoryDeduction(l,'stage_start');
    return {first:first.status,second:second.status,before,after:p.packages.reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0),moves:state.inventory.movements.filter(x=>x.loadId===l.id).length};
  });
  expect(result.first).toBe('skipped'); expect(result.second).toBe('skipped'); expect(result.after).toBe(result.before); expect(result.moves).toBe(0);
});

test('Basic supports custom categories, supported units, opening stock, receive, adjustment and low-stock alerts', async ({ page }) => {
  await signInOwner(page);
  await page.locator('#nav [data-screen="inventory"]').click();
  await page.locator('#invAddProduct').click();
  await page.locator('#m4Name').fill('Synthetic Color Booster');
  await page.waitForFunction(()=>typeof document.getElementById('m4Type')?.onchange==='function');
  await page.locator('#m4Type').selectOption('other');
  await expect(page.locator('#m4CategoryField')).toBeVisible();
  await page.locator('#m4Category').fill('Laundry Additives');
  await page.locator('#m4Unit').selectOption('g');
  await page.locator('#m4Stock').fill('500');
  await page.locator('#m4Reorder').fill('600');
  await page.locator('#m4Usage').fill('20');
  await page.locator('#m4Auto').check();
  await page.locator('#m4Add').click();
  await expect(page.locator('#invStockPanel')).toContainText('Synthetic Color Booster');
  await expect(page.locator('#invStockPanel')).toContainText('LOW · restock at 600 g');
  const item = (await state(page)).inventory.products.find(p=>p.name==='Synthetic Color Booster');
  expect(item).toMatchObject({unit:'g',stockQty:500,categoryLabel:'Laundry Additives',usagePerLoad:20,basicAutoDeduct:true});
  page.once('dialog', d=>d.accept('300'));
  await page.locator(`[data-m4-receive="${item.id}"]`).click();
  await expect(page.locator('#invStockPanel')).not.toContainText('LOW STOCK');
  await page.locator(`[data-m4-adjust="${item.id}"]`).click();
  await page.locator('#m4AdjQty').fill('-250');
  await page.locator('#m4AdjReason').fill('Synthetic count correction');
  await page.locator('#m4AdjApply').click();
  const after = (await state(page)).inventory.products.find(p=>p.id===item.id);
  expect(after.stockQty).toBe(550);
  expect((await state(page)).inventory.movements.filter(m=>m.productId===item.id).length).toBe(3);
  await expect(page.locator('#invStockPanel')).toContainText('LOW · restock at 600 g');
  await page.reload();
  await signInOwner(page);
  await page.locator('#nav [data-screen="inventory"]').click();
  await page.locator('#v26InventoryCategory').selectOption('Laundry Additives');
  await expect(page.locator('#invStockPanel .m4-basic-row:visible').filter({ hasText: 'Synthetic Color Booster' })).toHaveCount(1);
  expect((await state(page)).inventory.products.filter(p=>p.name==='Synthetic Color Booster')).toHaveLength(1);
});

test('deduction is atomic, idempotent across duplicate calls and reload, and records one movement per item', async ({ page }) => {
  await signInOwner(page);
  const result = await page.evaluate(() => {
    state.inventory.mode='basic';state.inventory.automaticDeduction=true;
    const p=state.inventory.products.find(x=>x.id==='det-default');const before=(p.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0);
    const load={id:'m4-idempotent-load',inventoryAutomaticAtOrder:true,inventoryPlan:[{productId:p.id,qty:125,unit:'mL'}],consumables:{detergent:p.id}};state.transactions.push({id:8812,loads:[load]});
    const a=window.applyInventoryDeduction(load,'confirm_order'),b=window.applyInventoryDeduction(load,'confirm_order');save();
    const after=(p.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0);
    return {a:a.status,b:b.status,duplicate:b.duplicate,before,after,moves:state.inventory.movements.filter(x=>x.loadId===load.id).length};
  });
  expect(result).toMatchObject({a:'applied',b:'applied',duplicate:true,after:result.before-125,moves:1});
  await page.reload();
  const replay = await page.evaluate(() => { const l=state.transactions.find(t=>t.id===8812).loads[0];const before=state.inventory.movements.filter(m=>m.loadId===l.id).length;const r=window.applyInventoryDeduction(l,'confirm_order');save();return{status:r.status,duplicate:r.duplicate,before,after:state.inventory.movements.filter(m=>m.loadId===l.id).length} });
  expect(replay).toEqual({status:'applied',duplicate:true,before:1,after:1});
});

test('insufficient stock records a pending whole event and retry commits it exactly once', async ({ page }) => {
  await signInOwner(page);
  const result = await page.evaluate(() => {
    state.inventory.mode='basic';state.inventory.automaticDeduction=true;
    const p=state.inventory.products.find(x=>x.id==='det-default');for(const c of state.inventory.containers.filter(c=>c.productId===p.id))c.qtyMl=0;p.packages=[{id:'m4-short',label:'test stock',sizeMl:1000,unopenedCount:0,openedRemainingMl:40}];
    const l={id:'m4-pending-load',inventoryAutomaticAtOrder:true,inventoryPlan:[{productId:p.id,qty:100,unit:'mL'}]};state.transactions.push({id:8813,loads:[l]});const first=window.applyInventoryDeduction(l,'stage_start');const moved=state.inventory.movements.filter(m=>m.loadId===l.id).length;p.packages[0].openedRemainingMl=200;const second=window.applyInventoryDeduction(l,'stage_start');const third=window.applyInventoryDeduction(l,'stage_start');save();return{first:first.status,moved,second:second.status,thirdDuplicate:third.duplicate,finalMoves:state.inventory.movements.filter(m=>m.loadId===l.id).length,remaining:p.packages[0].openedRemainingMl};
  });
  expect(result).toEqual({first:'pending',moved:0,second:'applied',thirdDuplicate:true,finalMoves:1,remaining:100});
});

test('stage-start deductions work with and without machine assignment', async ({ page }) => {
  await signInOwner(page);
  const result = await page.evaluate(() => {
    state.inventory.mode='advanced';state.inventory.automaticDeduction=true;state.uiSettings.operationsTracking=true;state.uiSettings.machineTracking=false;
    const p=state.inventory.products.find(x=>x.id==='det-default');const start=(id)=>({id,inventoryAutomaticAtOrder:true,inventoryPlan:[{productId:p.id,qty:50,unit:'mL'}],consumables:{detergent:p.id},workflow:['wash'],stage:'new',completedStages:[],cancelledStages:[]});
    const a=start('m4-no-machine'),b=start('m4-machine');state.transactions.push({id:8814,loads:[a,b]});const noMachine=window.startStageWithoutMachine(a,'W');const assigned=window.assignMachine(b,'W1');save();return{noMachine,assigned:a.inventoryDeduction?.status,second:b.inventoryDeduction?.status,moves:state.inventory.movements.filter(m=>m.loadId==='m4-no-machine'||m.loadId==='m4-machine').length};
  });
  expect(result.noMachine).toBe(true);expect(result.assigned).toBe('applied');expect(result.second).toBe('applied');expect(result.moves).toBe(2);
});

test('unused cancellation creates one compensating movement; used cancellation retains the deduction', async ({ page }) => {
  await signInOwner(page);
  const order = await page.evaluate(() => {
    state.inventory.mode='basic';state.inventory.automaticDeduction=true;const p=state.inventory.products.find(x=>x.id==='det-default');const stockBefore=(p.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0);const l={id:'m4-cancel-load',inventoryAutomaticAtOrder:true,inventoryPlan:[{productId:p.id,qty:80,unit:'mL'}],consumables:{detergent:p.id},workflow:['wash'],stage:'untracked',completedStages:[],cancelledStages:[]};const t={id:8815,createdAt:Date.now(),customer:'Synthetic M4',total:0,items:[],charges:[],payments:[],loads:[l]};state.transactions.push(t);window.applyInventoryDeduction(l,'confirm_order');save();window.__m4CancelTarget=t;return{stock:stockBefore,loadId:l.id};
  });
  const cancel = page.evaluate(() => window.cancelTransaction(window.__m4CancelTarget));
  await page.locator('[name="m4CancelStock"][value="unused"]').check();await page.locator('#cancelReason').fill('Synthetic order not processed');await page.locator('#cancelPass').fill('5678');await page.locator('#cancelApprove').click();await cancel;
  const after = await page.evaluate(({loadId}) => {const p=state.inventory.products.find(x=>x.id==='det-default');return{stock:p.packages.reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0),returns:state.inventory.movements.filter(m=>m.loadId===loadId&&m.kind==='consumption_return').length,history:state.history.some(x=>x.id===8815)}},order);
  expect(after.stock).toBe(order.stock);expect(after.returns).toBe(1);expect(after.history).toBe(true);
  const repeat=await page.evaluate(async id=>{const h=state.history.find(x=>x.id===id),before=state.inventory.movements.filter(m=>m.loadId==='m4-cancel-load'&&m.kind==='consumption_return').length;await window.cancelTransaction(h.reportSnapshot);return{after:state.inventory.movements.filter(m=>m.loadId==='m4-cancel-load'&&m.kind==='consumption_return').length,active:state.transactions.some(t=>t.id===id),modal:document.getElementById('genericModal').classList.contains('show')}},8815);
  expect(repeat).toEqual({after:1,active:false,modal:false});
});

test('inventory receive remains available offline and survives reload', async ({ page, context }) => {
  await signInOwner(page);await page.locator('#nav [data-screen="inventory"]').click();
  const p=(await state(page)).inventory.products.find(x=>x.id==='det-default');const before=await page.evaluate(id=>{const p=state.inventory.products.find(x=>x.id===id);return p.packages.reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===id).reduce((n,c)=>n+c.qtyMl,0)},p.id);
  await context.setOffline(true);page.once('dialog',d=>d.accept('250'));await page.locator(`[data-m4-receive="${p.id}"]`).click();await page.reload();
  const after=await page.evaluate(id=>{const p=state.inventory.products.find(x=>x.id===id);return p.packages.reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===id).reduce((n,c)=>n+c.qtyMl,0)},p.id);
  expect(after).toBe(before+250);await context.setOffline(false);
});


test('Basic product configuration updates usage, threshold, optional deduction and remaining-load estimate', async ({ page }) => {
  await signInOwner(page);
  await page.locator('#nav [data-screen="inventory"]').click();
  const p = await page.evaluate(() => { const x={id:'m4-config-item',name:'Synthetic Detergent Variant',type:'detergent',unit:'mL',packages:[{id:'m4-config-pkg',label:'Basic stock',sizeMl:1000,unopenedCount:0,openedRemainingMl:850}],reorderAt:100,reorderAlertEnabled:true,packagesVersion:1}; state.inventory.products.push(x);save();return x.id });
  await page.locator(`[data-m4-configure="${p}"]`).click();
  await page.locator('#m4CfgThreshold').fill('900');
  await page.locator('#m4CfgUsage').fill('50');
  await page.locator('#m4CfgAuto').uncheck();
  await page.locator('#m4CfgSave').click();
  const result=await page.evaluate(id=>{const x=state.inventory.products.find(p=>p.id===id);return {usage:x.basicUsagePerLoad,threshold:x.reorderAt,auto:x.basicAutoDeduct,plan:window.buildInventoryPlan({consumables:{detergent:id,fabcon:'customer'}})}},p);
  expect(result).toMatchObject({usage:50,threshold:900,auto:false});
  expect(result.plan).toEqual([]);
  await expect(page.locator('#invStockPanel')).toContainText('LOW · restock at 900 mL');
});

test('multi-item deductions are all-or-nothing when one stock item is short', async ({ page }) => {
  await signInOwner(page);
  const result=await page.evaluate(()=>{state.inventory.mode='basic';const a={id:'m4-atomic-a',name:'Synthetic A',type:'other',unit:'g',stockQty:100,packages:[]},b={id:'m4-atomic-b',name:'Synthetic B',type:'other',unit:'g',stockQty:10,packages:[]};state.inventory.products.push(a,b);const l={id:'m4-atomic-load',inventoryAutomaticAtOrder:true,inventoryTrigger:'confirm_order',inventoryPlan:[{productId:a.id,qty:40,unit:'g'},{productId:b.id,qty:20,unit:'g'}]};state.transactions.push({id:8816,loads:[l]});const r=window.applyInventoryDeduction(l,'confirm_order');return{status:r.status,a:a.stockQty,b:b.stockQty,moves:state.inventory.movements.filter(m=>m.loadId===l.id).length,event:l.inventoryDeduction.status}});
  expect(result).toEqual({status:'pending',a:100,b:10,moves:0,event:'pending'});
});

test('pending deduction survives reload and retry applies the complete original event once', async ({ page }) => {
  await signInOwner(page);
  await page.evaluate(()=>{state.inventory.mode='basic';const a={id:'m4-retry-a',name:'Synthetic Retry A',type:'other',unit:'g',stockQty:100,packages:[]},b={id:'m4-retry-b',name:'Synthetic Retry B',type:'other',unit:'g',stockQty:10,packages:[]};state.inventory.products.push(a,b);state.transactions.push({id:8817,loads:[{id:'m4-retry-load',inventoryAutomaticAtOrder:true,inventoryTrigger:'confirm_order',inventoryPlan:[{productId:a.id,qty:20,unit:'g'},{productId:b.id,qty:15,unit:'g'}]}]});window.applyInventoryDeduction(state.transactions.at(-1).loads[0],'confirm_order');save()});
  await page.reload();
  const result=await page.evaluate(()=>{const l=state.transactions.find(t=>t.id===8817).loads[0],a=state.inventory.products.find(p=>p.id==='m4-retry-a'),b=state.inventory.products.find(p=>p.id==='m4-retry-b');b.stockQty=50;window.retryInventoryDeductions();window.retryInventoryDeductions();return{status:l.inventoryDeduction.status,a:a.stockQty,b:b.stockQty,moves:state.inventory.movements.filter(m=>m.loadId===l.id).length}});
  expect(result).toEqual({status:'applied',a:80,b:35,moves:2});
});

test('Dot detergent shortage → cancel → restock → retry never partially deducts or duplicates stock movements', async ({ page }) => {
  await signInOwner(page);
  const setup = await page.evaluate(() => {
    state.inventory.mode='basic';state.inventory.automaticDeduction=true;state.uiSettings.operationsTracking=true;
    state.machines.push(...Array.from({length:100},(_,i)=>({id:`dot-capacity-${i}`,type:'W',operational:true})));
    const detergent={id:'dot-detergent',name:'Dot Synthetic Detergent',type:'detergent',unit:'mL',packages:[{id:'dot-det-pkg',sizeMl:1000,unopenedCount:0,openedRemainingMl:40}]};
    const fabcon={id:'dot-fabcon',name:'Dot Synthetic Fabcon',type:'fabcon',unit:'mL',packages:[{id:'dot-fab-pkg',sizeMl:1000,unopenedCount:0,openedRemainingMl:300}]};
    state.inventory.products.push(detergent,fabcon);
    const load={id:'dot-short-load',inventoryAutomaticAtOrder:true,inventoryTrigger:'stage_start',inventoryPlan:[{productId:detergent.id,qty:100,unit:'mL'},{productId:fabcon.id,qty:30,unit:'mL'}],workflow:['wash'],stage:'new',completedStages:[],cancelledStages:[]};
    const order={id:8821,createdAt:Date.now(),operationsTracked:true,customer:'Dot Synthetic Test',total:0,items:[],charges:[],payments:[],loads:[load]};
    state.transactions.push(order);
    const first=window.startStageWithoutMachine(load,'W');
    const stockOf=p=>(p.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0);
    const result={started:first,deduction:load.inventoryDeduction.status,stage:load.stage,startedAt:load.startedAt||null,detergent:stockOf(detergent),fabcon:stockOf(fabcon),movements:state.inventory.movements.filter(m=>m.loadId===load.id).length,orderStillActive:state.transactions.includes(order),completed:load.stage==='ready'||load.completedStages.length>0};
    window.__dotShortOrder=order;window.__dotShortProducts={detergent:detergent.id,fabcon:fabcon.id};save();return result;
  });
  expect(setup).toEqual({started:false,deduction:'pending',stage:'wait_wash',startedAt:null,detergent:40,fabcon:300,movements:0,orderStillActive:true,completed:false});

  const cancel=page.evaluate(()=>window.cancelTransaction(window.__dotShortOrder));
  await page.locator('#cancelReason').fill('Synthetic detergent shortage; retry after restock');
  await page.locator('#cancelPass').fill('5678');
  await page.locator('#cancelApprove').click();
  await cancel;

  const afterCancel=await page.evaluate(()=>{
    const ids=window.__dotShortProducts,history=state.history.find(x=>x.id===8821),detergent=state.inventory.products.find(p=>p.id===ids.detergent),fabcon=state.inventory.products.find(p=>p.id===ids.fabcon);
    detergent.packages[0].openedRemainingMl+=100;state.inventory.movements.push({id:'dot-restock',ts:Date.now(),productId:detergent.id,qty:100,reason:'Synthetic restock after canceled attempt',kind:'restock'});
    window.retryInventoryDeductions();
    const stockOf=p=>(p.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0);
    return{cancelled:history?.status==='Cancelled',active:state.transactions.some(t=>t.id===8821),cancelledPending:history?.reportSnapshot?.loads?.[0]?.inventoryDeduction?.status,detergent:stockOf(detergent),fabcon:stockOf(fabcon),oldMovements:state.inventory.movements.filter(m=>m.loadId==='dot-short-load').length};
  });
  expect(afterCancel).toEqual({cancelled:true,active:false,cancelledPending:'pending',detergent:140,fabcon:300,oldMovements:0});

  const retry=await page.evaluate(()=>{
    const ids=window.__dotShortProducts,detergent=state.inventory.products.find(p=>p.id===ids.detergent),fabcon=state.inventory.products.find(p=>p.id===ids.fabcon);
    const load={id:'dot-retry-load',inventoryAutomaticAtOrder:true,inventoryTrigger:'stage_start',inventoryPlan:[{productId:detergent.id,qty:100,unit:'mL'},{productId:fabcon.id,qty:30,unit:'mL'}],workflow:['wash'],stage:'new',completedStages:[],cancelledStages:[]};
    const order={id:8822,createdAt:Date.now(),operationsTracked:true,customer:'Dot Synthetic Retry',total:0,items:[],charges:[],payments:[],loads:[load]};state.transactions.push(order);
    const started=window.startStageWithoutMachine(load,'W'),second=window.applyInventoryDeduction(load,'stage_start');window.retryInventoryDeductions();save();
    const stockOf=p=>(p.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0);
    return{started,secondDuplicate:second.duplicate,deduction:load.inventoryDeduction.status,stage:load.stage,detergent:stockOf(detergent),fabcon:stockOf(fabcon),movements:state.inventory.movements.filter(m=>m.loadId===load.id).length,completed:load.stage==='ready'||load.completedStages.length>0};
  });
  expect(retry).toEqual({started:true,secondDuplicate:true,deduction:'applied',stage:'washing',detergent:40,fabcon:270,movements:2,completed:false});
  await page.reload();
  const replay=await page.evaluate(()=>{const load=state.transactions.find(t=>t.id===8822).loads[0],before=state.inventory.movements.filter(m=>m.loadId===load.id).length,r=window.applyInventoryDeduction(load,'stage_start');return{status:r.status,duplicate:r.duplicate,before,after:state.inventory.movements.filter(m=>m.loadId===load.id).length}});
  expect(replay).toEqual({status:'applied',duplicate:true,before:2,after:2});

  const assignedShortage=await page.evaluate(()=>{
    const detergent=state.inventory.products.find(p=>p.id==='dot-detergent'),fabcon=state.inventory.products.find(p=>p.id==='dot-fabcon');
    const load={id:'dot-machine-short-load',inventoryAutomaticAtOrder:true,inventoryTrigger:'stage_start',inventoryPlan:[{productId:detergent.id,qty:100,unit:'mL'},{productId:fabcon.id,qty:30,unit:'mL'}],workflow:['wash'],stage:'new',completedStages:[],cancelledStages:[]};
    const order={id:8823,createdAt:Date.now(),operationsTracked:true,customer:'Dot Synthetic Machine',total:0,items:[],charges:[],payments:[],loads:[load]};state.transactions.push(order);
    const first=window.assignMachine(load,'W1');save();
    return{assigned:first,machine:load.machine||null,stage:load.stage,deduction:load.inventoryDeduction?.status,detergent:(detergent.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0),fabcon:(fabcon.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0),moves:state.inventory.movements.filter(m=>m.loadId===load.id).length};
  });
  expect(assignedShortage).toEqual({assigned:false,machine:null,stage:'wait_wash',deduction:'pending',detergent:40,fabcon:270,moves:0});
  const assignedRetry=await page.evaluate(()=>{
    const detergent=state.inventory.products.find(p=>p.id==='dot-detergent'),fabcon=state.inventory.products.find(p=>p.id==='dot-fabcon'),load=state.transactions.find(t=>t.id===8823).loads[0];
    detergent.packages[0].openedRemainingMl+=100;state.inventory.movements.push({id:'dot-machine-restock',ts:Date.now(),productId:detergent.id,qty:100,reason:'Synthetic restock before machine retry',kind:'restock'});
    window.retryInventoryDeductions();const assigned=window.assignMachine(load,'W1'),again=window.applyInventoryDeduction(load,'stage_start');save();
    return{assigned:!!load.machine,machine:load.machine,stage:load.stage,deduction:load.inventoryDeduction.status,duplicate:again.duplicate,detergent:detergent.packages.reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0),fabcon:fabcon.packages.reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0),moves:state.inventory.movements.filter(m=>m.loadId===load.id).length};
  });
  expect(assignedRetry).toEqual({assigned:true,machine:'W1',stage:'washing',deduction:'applied',duplicate:true,detergent:40,fabcon:240,moves:2});
});

test('amendment reconciliation deducts only increased usage and never restores already consumed stock', async ({ page }) => {
  await signInOwner(page);
  const result=await page.evaluate(()=>{state.inventory.mode='basic';const p={id:'m4-amend',name:'Synthetic Amendment Item',type:'other',unit:'g',stockQty:500,packages:[]};state.inventory.products.push(p);const l={id:'m4-amend-load',inventoryAutomaticAtOrder:true,inventoryTrigger:'confirm_order',inventoryPlan:[{productId:p.id,qty:100,unit:'g'}]};state.transactions.push({id:8818,loads:[l]});window.applyInventoryDeduction(l,'confirm_order');const afterInitial=p.stockQty;window.reconcileInventoryPlan(l,[{productId:p.id,qty:160,unit:'g'}]);const afterIncrease=p.stockQty;window.reconcileInventoryPlan(l,[{productId:p.id,qty:80,unit:'g'}]);return{afterInitial,afterIncrease,afterReduction:p.stockQty,deducted:l.inventoryDeduction.deductedPlan[0].qty,moves:state.inventory.movements.filter(m=>m.loadId===l.id).length}});
  expect(result).toEqual({afterInitial:400,afterIncrease:340,afterReduction:340,deducted:160,moves:2});
});

test('cancellation retains used stock by default and cannot be repeated after order removal', async ({ page }) => {
  await signInOwner(page);
  const target=await page.evaluate(()=>{state.inventory.mode='basic';const p=state.inventory.products.find(x=>x.id==='det-default'),l={id:'m4-used-load',inventoryAutomaticAtOrder:true,inventoryPlan:[{productId:p.id,qty:40,unit:'mL'}],consumables:{detergent:p.id}};const t={id:8819,createdAt:Date.now(),customer:'Synthetic',total:0,items:[],charges:[],payments:[],loads:[l]};state.transactions.push(t);window.applyInventoryDeduction(l,'confirm_order');save();return{id:t.id,stock:p.packages.reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0)}});
  const cancel=page.evaluate(id=>window.cancelTransaction(state.transactions.find(t=>t.id===id)),target.id);
  await page.locator('#cancelReason').fill('Synthetic used stock');await page.locator('#cancelPass').fill('5678');await page.locator('#cancelApprove').click();await cancel;
  const result=await page.evaluate(id=>{const history=state.history.find(x=>x.id===id),l=history?.reportSnapshot?.loads?.[0],p=state.inventory.products.find(x=>x.id==='det-default');const stock=p.packages.reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0);const again=window.cancelTransaction(history.reportSnapshot);return{stock,returns:state.inventory.movements.filter(m=>m.loadId==='m4-used-load'&&m.kind==='consumption_return').length,active:state.transactions.some(t=>t.id===id),secondModalOpened:document.getElementById('genericModal').classList.contains('show')}},target.id);
  expect(result.stock).toBe(target.stock);expect(result.returns).toBe(0);expect(result.active).toBe(false);expect(result.secondModalOpened).toBe(false);
});

test('establishment support is hidden by default and toggling it preserves historical customer data', async ({ page }) => {
  await signInOwner(page);
  expect((await state(page)).uiSettings.establishmentSupport).toBe(false);
  const before=await page.evaluate(()=>{state.customers.push({name:'Synthetic Establishment',phone:'09990000000',address:'Test address',type:'business',visits:1,spend:200});state.transactions.push({id:8820,customer:'Synthetic Establishment',customerSnapshot:{name:'Synthetic Establishment',type:'business'},customerType:'business',loads:[],payments:[],total:200});save();return JSON.stringify({customer:state.customers.at(-1),transaction:state.transactions.at(-1)})});
  await expect(page.locator('#establishmentCustomerTypeField')).toBeHidden();
  await page.locator('#nav [data-screen="servicesAdmin"]').click();await page.locator('[data-settings-tab="general"]').click();
  await page.locator('#establishmentSupport').check();
  expect(await page.locator('#establishmentCustomerTypeField').evaluate(e=>e.hidden)).toBe(false);
  const after=await page.evaluate(()=>JSON.stringify({customer:state.customers.find(c=>c.phone==='09990000000'),transaction:state.transactions.find(t=>t.id===8820)}));
  expect(after).toBe(before);
  await page.reload();
  await page.locator('#nav [data-screen="servicesAdmin"]').click();await page.locator('[data-settings-tab="general"]').click();
  await expect(page.locator('#establishmentSupport')).toBeChecked();
  await page.locator('#nav [data-screen="pos"]').click();
  if(!(await page.locator('#customerIdentityDetails').evaluate(e=>e.open)))await page.locator('#customerIdentitySummary').click();
  await expect(page.locator('#establishmentCustomerTypeField')).toBeVisible();
  await page.locator('#nav [data-screen="servicesAdmin"]').click();await page.locator('[data-settings-tab="general"]').click();
  await page.locator('#establishmentSupport').uncheck();expect(await page.locator('#establishmentCustomerTypeField').evaluate(e=>e.hidden)).toBe(true);
  const retained=await page.evaluate(()=>state.customers.find(c=>c.phone==='09990000000').type);expect(retained).toBe('business');
});

test('Sales Recorder confirmation applies inventory once; non-consumption actions cannot deduct again', async ({ page }) => {
  await signInOwner(page);
  await expect(page.locator('.svc-full')).toBeVisible();
  await page.locator('.svc-full').click();
  const customerDetails=page.locator('#customerIdentityDetails');if(!(await customerDetails.evaluate(e=>e.open)))await customerDetails.locator('summary').click();
  await page.locator('#custName').fill('Synthetic Sales M4');
  await page.locator('#custPhone').fill('09991112233');
  await page.locator('#selectUnpaidPayment').click();
  await page.locator('#checkout').click();
  const duplicate=page.locator('#v24CreateDistinct');if(await duplicate.isVisible().catch(()=>false))await duplicate.click();
  await expect(page.locator('#toast')).toContainText('confirmed');
  const result=await page.evaluate(()=>{const t=state.transactions.at(-1),l=t.loads[0],before=state.inventory.movements.filter(m=>m.loadId===l.id).length;const wrong=window.applyInventoryDeduction(l,'payment_collection');return{profile:document.getElementById('workflowPreset')?.value||window.workflowProfile?.(),trigger:l.inventoryTrigger,status:l.inventoryDeduction?.status,moves:before,wrong:wrong.status,after:state.inventory.movements.filter(m=>m.loadId===l.id).length}});
  expect(result.trigger).toBe('confirm_order');expect(result.status).toBe('applied');expect(result.moves).toBeGreaterThan(0);expect(result.wrong).toBe('not-trigger');expect(result.after).toBe(result.moves);
});

test('Basic Inventory is usable at tablet, reduced-height landscape and phone viewports', async ({ page }, testInfo) => {
  await signInOwner(page);
  await page.locator('#nav [data-screen="inventory"]').click();
  for (const viewport of [{width:1097,height:634},{width:1097,height:450},{width:390,height:844}]) {
    await page.setViewportSize(viewport);
    const geometry=await page.evaluate(()=>({width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,nav:document.querySelector('#nav').getBoundingClientRect().toJSON(),stock:document.querySelector('#invStockPanel').getBoundingClientRect().toJSON(),items:[...document.querySelectorAll('.m4-basic-row')].map(x=>x.getBoundingClientRect().toJSON())}));
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.width+1);
    expect(geometry.nav.width).toBeGreaterThan(0);expect(geometry.stock.width).toBeGreaterThan(0);expect(geometry.items.length).toBeGreaterThan(0);
    await page.screenshot({path:testInfo.outputPath(`inventory-${viewport.width}x${viewport.height}.png`),fullPage:true});
  }
});


test('automatic deduction OFF at the consumption event means manual movements only', async ({ page }) => {
  await signInOwner(page);
  const result=await page.evaluate(()=>{state.inventory.mode='basic';state.inventory.automaticDeduction=false;const p=state.inventory.products.find(x=>x.id==='det-default');const before=(p.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0);const l={id:'m4-auto-off-load',inventoryAutomaticAtOrder:true,inventoryTrigger:'confirm_order',inventoryPlan:[{productId:p.id,qty:50,unit:'mL'}]};state.transactions.push({id:8821,loads:[l]});const first=window.applyInventoryDeduction(l,'confirm_order');state.inventory.automaticDeduction=true;const retry=window.applyInventoryDeduction(l,'confirm_order');return{first:first.status,retry:retry.status,before,after:(p.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0),moves:state.inventory.movements.filter(m=>m.loadId===l.id).length}});
  expect(result).toEqual({first:'skipped',retry:'skipped',before:result.before,after:result.before,moves:0});
});

test('pre-deduction amendments update the planned use without stock change; post-deduction UI reconciles positive deltas only', async ({ page }) => {
  await signInOwner(page);
  const ids=await page.evaluate(()=>{state.inventory.mode='basic';state.inventory.automaticDeduction=true;const p=state.inventory.products.find(x=>x.id==='det-default');const make=(id)=>({id,serviceId:'wash',consumables:{detergent:p.id,fabcon:'customer'},inventoryAutomaticAtOrder:true,inventoryTrigger:'confirm_order'});const before=make('m4-amend-before'),after=make('m4-amend-after');before.inventoryPlan=window.buildInventoryPlan(before);after.inventoryPlan=window.buildInventoryPlan(after);state.transactions.push({id:8822,loads:[before]},{id:8823,loads:[after]});window.applyInventoryDeduction(after,'confirm_order');save();return{before:before.id,after:after.id,stock:(p.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0)}});
  const open=async id=>page.evaluate(id=>window.adjustLoadConsumables(state.transactions.find(t=>t.id===Number(id))?.loads?.[0]||state.transactions.flatMap(t=>t.loads).find(l=>l.id===id)),id);
  const beforePromise=open(ids.before);await page.locator('#ovDet').fill('130');await page.locator('#ovFab').fill('0');await page.locator('#ovReason').fill('Synthetic before-use amendment');await page.locator('#ovSave').click();await beforePromise;
  let result=await page.evaluate(({beforeId,afterId})=>{const before=state.transactions.flatMap(t=>t.loads).find(l=>l.id===beforeId),after=state.transactions.flatMap(t=>t.loads).find(l=>l.id===afterId),p=state.inventory.products.find(x=>x.id==='det-default');return{beforePlan:window.buildInventoryPlan(before)[0]?.qty,beforeMoves:state.inventory.movements.filter(m=>m.loadId===before.id).length,afterPlan:after.inventoryDeduction.deductedPlan[0].qty,afterStock:(p.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0)}},{beforeId:ids.before,afterId:ids.after});
  expect(result.beforePlan).toBe(130);expect(result.beforeMoves).toBe(0);
  const afterPromise=open(ids.after);await page.locator('#ovDet').fill('170');await page.locator('#ovFab').fill('0');await page.locator('#ovReason').fill('Synthetic after-use increase');await page.locator('#ovSave').click();await afterPromise;
  const final=await page.evaluate(({id,stock})=>{const l=state.transactions.flatMap(t=>t.loads).find(l=>l.id===id),p=state.inventory.products.find(x=>x.id==='det-default');return{deducted:l.inventoryDeduction.deductedPlan[0].qty,plan:l.inventoryDeduction.plan[0].qty,stock:(p.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)+state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0),delta:stock-(p.packages||[]).reduce((n,x)=>n+x.sizeMl*x.unopenedCount+x.openedRemainingMl,0)-state.inventory.containers.filter(c=>c.productId===p.id).reduce((n,c)=>n+c.qtyMl,0),moves:state.inventory.movements.filter(m=>m.loadId===id&&m.kind==='consumption_amendment').length}}, {id:ids.after,stock:ids.stock});
  expect(final.deducted).toBe(170);expect(final.plan).toBe(170);expect(final.moves).toBe(1);expect(final.stock).toBeLessThan(ids.stock);
});


test('Basic liquid quantities map to valid one-liter package records in the shared inventory engine', async ({ page }) => {
  await signInOwner(page);await page.locator('#nav [data-screen="inventory"]').click();await page.locator('#invAddProduct').click();
  await page.locator('#m4Name').fill('Synthetic 2.5 L detergent');await page.locator('#m4Type').selectOption('detergent');await page.locator('#m4Unit').selectOption('mL');await page.locator('#m4Stock').fill('2550');await page.locator('#m4Reorder').fill('800');await page.locator('#m4Usage').fill('50');await page.locator('#m4Add').click();
  let item=(await state(page)).inventory.products.find(p=>p.name==='Synthetic 2.5 L detergent');expect(item.packages).toEqual([{id:`basic-stock-${item.id}`,label:'Basic stock',sizeMl:1000,unopenedCount:2,openedRemainingMl:550}]);
  page.once('dialog',d=>d.accept('900'));await page.locator(`[data-m4-receive="${item.id}"]`).click();item=(await state(page)).inventory.products.find(p=>p.id===item.id);expect(item.packages).toEqual([{id:`basic-stock-${item.id}`,label:'Basic stock',sizeMl:1000,unopenedCount:3,openedRemainingMl:450}]);
  expect((item.packages[0].unopenedCount*item.packages[0].sizeMl)+item.packages[0].openedRemainingMl).toBe(3450);
});

test('Basic Order Management deducts on successful order confirmation when Operations Tracking is disabled', async ({ page }) => {
  await signInOwner(page);
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('[data-settings-tab="operations"]').click();
  await page.locator('#workflowPreset').selectOption('basic');
  const applyPresetButton=page.locator('#applyWorkflowPreset');
  if(await applyPresetButton.isEnabled()) await applyPresetButton.click();
  await expect.poll(async()=>page.evaluate(()=>state.uiSettings.operationsTracking)).toBe(false);
  await page.evaluate(()=>{state.inventory.mode='basic';state.inventory.automaticDeduction=true;save()});
  await page.locator('#nav [data-screen="pos"]').click();
  await expect(page.locator('.svc-full')).toBeVisible();
  await page.locator('.svc-full').click();
  const customerShortcut=page.locator('[data-cw="customer"]');
  if(await customerShortcut.isVisible()){await customerShortcut.click();await page.locator('#custName').fill('Synthetic Basic OM Inventory');await page.locator('#custPhone').fill('09992223344');await page.locator('#cwDone').click()}
  else{const details=page.locator('#customerIdentityDetails');if(!(await details.evaluate(el=>el.open)))await details.locator('summary').click();await page.locator('#custName').fill('Synthetic Basic OM Inventory');await page.locator('#custPhone').fill('09992223344')}
  await page.locator('#selectUnpaidPayment').click();
  await page.locator('#checkout').click();
  await expect(page.locator('#toast')).toContainText('confirmed');
  const result=await page.evaluate(()=>{const t=state.transactions.at(-1),l=t.loads[0];return{operationsTracked:t.operationsTracked,trigger:l.inventoryTrigger,status:l.inventoryDeduction?.status,movements:state.inventory.movements.filter(m=>m.loadId===l.id).length,stage:l.stage}});
  expect(result.operationsTracked).toBe(false);
  expect(result.trigger).toBe('confirm_order');
  expect(result.status).toBe('applied');
  expect(result.movements).toBeGreaterThan(0);
  expect(result.stage).toBe('untracked');
});

test('changing operational tracking settings never re-triggers an order snapshot or duplicates its deduction', async ({ page }) => {
  await signInOwner(page);
  const result=await page.evaluate(()=>{
    state.inventory.mode='basic';state.inventory.automaticDeduction=true;
    const p={id:'m4-preset-switch-item',name:'Synthetic preset switch stock',type:'other',unit:'g',stockQty:1000,packages:[]};state.inventory.products.push(p);
    const make=(id,trigger)=>({id,inventoryAutomaticAtOrder:true,inventoryTrigger:trigger,inventoryPlan:[{productId:p.id,qty:100,unit:'g'}]});
    const confirmationOrder=make('m4-preset-confirm-order','confirm_order');
    const stageOrder=make('m4-preset-stage-order','stage_start');
    state.transactions.push({id:8824,loads:[confirmationOrder]},{id:8825,loads:[stageOrder]});
    const firstConfirm=window.applyInventoryDeduction(confirmationOrder,'confirm_order');
    const firstStage=window.applyInventoryDeduction(stageOrder,'stage_start');
    const afterInitialStock=p.stockQty;
    state.uiSettings.operationsTracking=true;state.uiSettings.machineTracking=false;save();
    const staleStage=window.applyInventoryDeduction(confirmationOrder,'stage_start');
    const repeatConfirm=window.applyInventoryDeduction(confirmationOrder,'confirm_order');
    state.uiSettings.operationsTracking=false;save();
    const staleConfirm=window.applyInventoryDeduction(stageOrder,'confirm_order');
    const repeatStage=window.applyInventoryDeduction(stageOrder,'stage_start');
    window.retryInventoryDeductions();
    return{firstConfirm:firstConfirm.status,firstStage:firstStage.status,afterInitialStock,finalStock:p.stockQty,staleStage:staleStage.status,repeatConfirmDuplicate:repeatConfirm.duplicate,staleConfirm:staleConfirm.status,repeatStageDuplicate:repeatStage.duplicate,movements:state.inventory.movements.filter(m=>m.productId===p.id).length,confirmTrigger:confirmationOrder.inventoryTrigger,stageTrigger:stageOrder.inventoryTrigger};
  });
  expect(result).toEqual({firstConfirm:'applied',firstStage:'applied',afterInitialStock:800,finalStock:800,staleStage:'not-trigger',repeatConfirmDuplicate:true,staleConfirm:'not-trigger',repeatStageDuplicate:true,movements:2,confirmTrigger:'confirm_order',stageTrigger:'stage_start'});
});
