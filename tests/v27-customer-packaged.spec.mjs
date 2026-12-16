import { test, expect } from './chrome-cdp-fixtures.mjs';

const key = 'lndPublicDemo';
async function owner(page) {
  await page.goto('/');
  await page.waitForFunction(k => !!localStorage.getItem(k), key);
  if (await page.locator('#authOverlay').isVisible()) {
    await page.locator('#authUserList [data-auth-user="owner"]').click();
    await page.locator('#authPin').fill('5678');
    await page.locator('#authSignIn').click();
    await expect(page.locator('#authOverlay')).toBeHidden();
  }
}
async function enablePackaged(page) {
  await page.locator('#nav [data-screen="servicesAdmin"]').click();
  await page.locator('[data-settings-tab="system"]').click();
  await page.locator('#inventoryModeSelect').selectOption('packaged');
  await expect(page.locator('#inventoryModeSelect')).toHaveValue('packaged');
}

test('Packaged mode is available, defaults to automatic opening, and keeps a deterministic minimal package selection', async ({ page }) => {
  await owner(page);
  await enablePackaged(page);
  await expect(page.locator('#lndPackageOpeningPolicy')).toHaveValue('automatic');
  const choices = await page.evaluate(() => ({
    single: window.lndChoosePackages([
      {id:'large',sizeBase:1000,unopenedCount:3},
      {id:'small',sizeBase:500,unopenedCount:5}
    ], 420),
    multiple: window.lndChoosePackages([
      {id:'large',sizeBase:1000,unopenedCount:2},
      {id:'small',sizeBase:500,unopenedCount:5}
    ], 1250)
  }));
  expect(choices.single).toEqual(['small']);
  expect(choices.multiple).toEqual(['small','large']);
  expect(choices.multiple.reduce((sum,id)=>sum+(id==='large'?1000:500),0)).toBeGreaterThanOrEqual(1250);
});

test('package opening transfers are zero net, consumption is separate and retries cannot duplicate either movement', async ({ page }) => {
  await owner(page);
  const result = await page.evaluate(() => {
    const product=state.inventory.products.find(p=>p.id==='det-default');
    state.inventory.mode='packaged';state.inventory.packageOpeningPolicy='automatic';
    product.packagedModeManaged=true;product.stockQty=0;
    product.packages=[{id:'v27-1l',label:'1 L',sizeMl:1000,sizeBase:1000,unopenedCount:1,openedRemainingMl:0,openedQty:0},{id:'v27-500',label:'500 mL',sizeMl:500,sizeBase:500,unopenedCount:2,openedRemainingMl:0,openedQty:0}];
    state.inventory.containers=state.inventory.containers.filter(c=>c.productId!==product.id);
    const before=window.lndInventoryEngine.stock(product);
    const load={id:'v27-package-load',inventoryAutomaticAtOrder:true,inventoryTrigger:'confirm_order',inventoryPlan:[{productId:product.id,qty:30,unit:'mL'}]};
    state.transactions.push({id:992701,loads:[load]});
    const first=window.applyInventoryDeduction(load,'confirm_order');
    const duplicate=window.applyInventoryDeduction(load,'confirm_order');
    const after=window.lndInventoryEngine.stock(product);
    save();
    return {before,after,first,duplicate,packages:product.packages.map(p=>({id:p.id,count:p.unopenedCount,opened:p.openedQty})),moves:state.inventory.movements.filter(m=>m.loadId===load.id).map(m=>({kind:m.kind,qty:m.qty,eventId:m.eventId}))};
  });
  expect(result.first.status).toBe('applied');
  expect(result.duplicate.duplicate).toBe(true);
  expect(result.before).toBe(2000);
  expect(result.after).toBe(1970);
  expect(result.packages.find(p=>p.id==='v27-500')).toMatchObject({count:1,opened:470});
  expect(result.packages.find(p=>p.id==='v27-1l').count).toBe(1);
  expect(result.moves.filter(m=>m.kind==='package_opening'&&m.qty===0)).toHaveLength(1);
  expect(result.moves.filter(m=>m.kind==='consumption')).toHaveLength(1);
});

test('shortage across multiple stock items leaves every balance unchanged and creates no consumption movement', async ({ page }) => {
  await owner(page);
  const result = await page.evaluate(() => {
    state.inventory.mode='packaged';state.inventory.automaticDeduction=true;
    const products=state.inventory.products.filter(p=>['det-default','fab-default'].includes(p.id));
    const p=products[0],q=products[1];
    for(const product of products){product.packagedModeManaged=true;product.stockQty=0;product.packages=[{id:`${product.id}-pack`,sizeBase:100,sizeMl:100,unopenedCount:product===p?2:0,openedQty:0,openedRemainingMl:0}];state.inventory.containers=state.inventory.containers.filter(c=>c.productId!==product.id)}
    const before=products.map(x=>window.lndInventoryEngine.stock(x));
    const load={id:'v27-short-load',inventoryAutomaticAtOrder:true,inventoryTrigger:'confirm_order',inventoryPlan:products.map(x=>({productId:x.id,qty:80,unit:'mL'}))};
    const result=window.applyInventoryDeduction(load,'confirm_order');
    return {status:result.status,before,after:products.map(x=>window.lndInventoryEngine.stock(x)),consumed:load.inventoryConsumed||false,movements:state.inventory.movements.filter(m=>m.loadId===load.id).length};
  });
  expect(result.status).toBe('pending');
  expect(result.before).toEqual([200,0]);
  expect(result.after).toEqual([200,0]);
  expect(result.consumed).toBe(false);
  expect(result.movements).toBe(0);
});

test('owner packaging reconciliation preserves total and logs before, after, actor, time and reason', async ({ page }) => {
  await owner(page);
  const expectedTotal=await page.evaluate(() => {
    state.inventory.mode='packaged';const product=state.inventory.products.find(p=>p.id==='det-default');
    product.packagedModeManaged=true;product.stockQty=0;state.inventory.containers=state.inventory.containers.filter(c=>c.productId!==product.id);
    product.packages=[{id:'v27-500',label:'500 mL',sizeMl:500,sizeBase:500,unopenedCount:0,openedRemainingMl:470,openedQty:470},{id:'v27-1000',label:'1 L',sizeMl:1000,sizeBase:1000,unopenedCount:1,openedRemainingMl:0,openedQty:0}];
    save();window.renderInventory?.();
    return product.packages.reduce((sum,p)=>sum+Number(p.sizeBase)*Number(p.unopenedCount)+Number(p.openedRemainingMl),0);
  });
  await page.locator('#nav [data-screen="inventory"]').click();
  const button=page.locator('[data-lnd-reconcile-packaging="det-default"]');
  await expect(button).toBeVisible();
  await button.click();
  await page.locator('[data-reconcile-unopened="0"]').fill('1');
  await page.locator('[data-reconcile-opened="0"]').fill('0');
  await page.locator('[data-reconcile-unopened="1"]').fill('0');
  await page.locator('[data-reconcile-opened="1"]').fill('970');
  await page.locator('#lndReconcileReason').fill('Physical pack differed; synthetic acceptance');
  await page.locator('#lndReconcileSave').click();
  const result=await page.evaluate(()=>{const p=state.inventory.products.find(x=>x.id==='det-default');const m=state.inventory.movements.find(x=>x.kind==='packaging_reconciliation');return {total:window.lndInventoryEngine.stock(p),movement:m}});
  expect(result.total).toBe(expectedTotal);
  expect(result.movement.qty).toBe(0);
  expect(result.movement.before.packages).toHaveLength(2);
  expect(result.movement.after.packages).toHaveLength(2);
  expect(result.movement.reason).toBe('Physical pack differed; synthetic acceptance');
  expect(result.movement.actor).toContain('Owner');
  expect(result.movement.ts).toBeGreaterThan(0);
});

test('multiple package openings and consumption survive reload and every inventory mode; reconciliation remains zero net', async ({ page }) => {
  await owner(page);
  const before=await page.evaluate(()=>{
    state.inventory.mode='packaged';state.inventory.packageOpeningPolicy='automatic';
    const product=state.inventory.products.find(p=>p.id==='det-default');product.packagedModeManaged=true;product.stockQty=0;
    product.packages=[{id:'v27-repeat-500',label:'500 mL',sizeMl:500,sizeBase:500,unopenedCount:2,openedQty:0,openedRemainingMl:0},{id:'v27-repeat-1l',label:'1 L',sizeMl:1000,sizeBase:1000,unopenedCount:1,openedQty:0,openedRemainingMl:0}];
    state.inventory.containers=state.inventory.containers.filter(c=>c.productId!==product.id);
    const total=window.lndInventoryEngine.stock(product);
    // After the first 30 mL use, only 470 mL is open; a 700 mL second load must open a second package.
    for(const [id,qty] of [['v27-multi-a',30],['v27-multi-b',700]]){
      const load={id,inventoryAutomaticAtOrder:true,inventoryTrigger:'confirm_order',inventoryPlan:[{productId:product.id,qty,unit:'mL'}]};state.transactions.push({id:992710+qty,loads:[load]});
      if(window.applyInventoryDeduction(load,'confirm_order').status!=='applied')throw Error('Synthetic deduction failed');
    }
    save();return {total,after:window.lndInventoryEngine.stock(product),openings:state.inventory.movements.filter(m=>m.kind==='package_opening'&&['v27-multi-a','v27-multi-b'].includes(m.loadId)).length};
  });
  const independentlyCalculatedRemainingTotal = 2000 - 30 - 700;
  expect(before.openings).toBe(2);
  expect(before.total).toBe(2000);
  expect(before.after).toBe(independentlyCalculatedRemainingTotal);
  await page.reload();await owner(page);
  const afterReload=await page.evaluate(()=>{const p=state.inventory.products.find(x=>x.id==='det-default');const total=window.lndInventoryEngine.stock(p);for(const mode of ['advanced','basic','packaged']){state.inventory.mode=mode;save()}return {total:window.lndInventoryEngine.stock(p),ids:state.inventory.movements.filter(m=>m.kind==='package_opening'&&String(m.loadId||'').startsWith('v27-multi-')).map(m=>m.id)};});
  expect(afterReload.total).toBe(before.after);
  expect(afterReload.ids).toHaveLength(2);
});

test('amendment after deduction opens additional stock atomically while a reduction never restores consumed supply', async ({ page }) => {
  await owner(page);
  const result=await page.evaluate(()=>{
    state.inventory.mode='packaged';state.inventory.packageOpeningPolicy='automatic';
    const product=state.inventory.products.find(p=>p.id==='det-default');product.packagedModeManaged=true;product.stockQty=0;product.packages=[{id:'v27-amend-500',sizeMl:500,sizeBase:500,unopenedCount:1,openedRemainingMl:0,openedQty:0},{id:'v27-amend-1l',sizeMl:1000,sizeBase:1000,unopenedCount:1,openedRemainingMl:0,openedQty:0}];state.inventory.containers=state.inventory.containers.filter(c=>c.productId!==product.id);
    const load={id:'v27-amend-load',inventoryAutomaticAtOrder:true,inventoryTrigger:'confirm_order',inventoryPlan:[{productId:product.id,qty:30,unit:'mL'}]};state.transactions.push({id:992730,loads:[load]});
    const first=window.applyInventoryDeduction(load,'confirm_order');
    window.__lndBeginPlanReconciliation(load);let amendment;try{amendment=window.reconcileInventoryPlan(load,[{productId:product.id,qty:550,unit:'mL'}]);}finally{window.__lndEndPlanReconciliation(load)}
    const afterIncrease=window.lndInventoryEngine.stock(product),opening=state.inventory.movements.filter(m=>m.kind==='package_opening'&&m.loadId===load.id).length;
    const beforeReduction=afterIncrease,reduce=window.reconcileInventoryPlan(load,[{productId:product.id,qty:100,unit:'mL'}]);
    const afterReduction=window.lndInventoryEngine.stock(product);save();
    return {first:first.status,amendment,afterIncrease,opening,reduce,afterReduction,beforeReduction,consumption:state.inventory.movements.filter(m=>m.kind==='consumption'&&m.loadId===load.id).reduce((n,m)=>n+Number(m.qty),0),amendmentConsumption:state.inventory.movements.filter(m=>m.kind==='consumption_amendment'&&m.loadId===load.id).reduce((n,m)=>n+Number(m.qty),0)};
  });
  expect(result.first).toBe('applied');expect(result.amendment).toBe(true);expect(result.afterIncrease).toBe(950);expect(result.opening).toBe(2);
  expect(result.reduce).toBe(true);expect(result.afterReduction).toBe(result.beforeReduction);expect(result.consumption).toBe(-30);expect(result.amendmentConsumption).toBe(-520);expect(result.consumption+result.amendmentConsumption).toBe(-550);
});

test('Stock History switches panels and exposes package reconciliation before/after values', async ({ page }) => {
  await owner(page);
  await page.evaluate(()=>{
    state.inventory.mode='advanced';state.inventory.movements.unshift({id:'v27-history-reconcile',ts:Date.now(),productId:'det-default',kind:'packaging_reconciliation',qty:0,reason:'Synthetic pack correction',actor:'Demo Owner',before:{total:1000,unopened:1,opened:0},after:{total:1000,unopened:0,opened:1000}});
    save();
  });
  await page.locator('#nav [data-screen="inventory"]').click();
  const history=page.locator('[data-invtab="movements"]');
  await expect(history).toHaveText('Stock History');
  await history.click();
  await expect(page.locator('#invStockPanel')).toBeHidden();
  await expect(page.locator('#invMovementsPanel')).toBeVisible();
  await expect(page.locator('#invMovementsPanel')).toContainText('Synthetic pack correction');
  await expect(page.locator('#invMovementsPanel')).toContainText('Before:');
  await expect(page.locator('#invMovementsPanel')).toContainText('After:');
  await page.locator('[data-invtab="stock"]').click();
  await expect(page.locator('#invStockPanel')).toBeVisible();
  await expect(page.locator('#invMovementsPanel')).toBeHidden();
});

test('archived customers are excluded from selection and owner can restore without merging', async ({ page }) => {
  await owner(page);
  await page.evaluate(() => {
    state.customers.push({name:'Synthetic Archive Customer',phone:'09000000000',address:'Test address',visits:0,spend:0,archivedAt:1});
    save();window.renderCustomers?.();
  });
  await page.locator('#nav [data-screen="customers"]').click();
  await expect(page.locator('#customerTable')).not.toContainText('Synthetic Archive Customer');
  await page.locator('#lndCustomerArchiveFilter').selectOption('archived');
  await expect(page.locator('#customerTable')).toContainText('Synthetic Archive Customer');
  page.once('dialog', dialog=>dialog.accept('Restore synthetic customer'));
  await page.locator('[data-customer-restore]').click();
  await expect(page.locator('#lndCustomerArchiveFilter')).toHaveValue('archived');
  const item=await page.evaluate(()=>state.customers.find(c=>c.phone==='09000000000'));
  expect(item.archivedAt).toBeUndefined();
  await expect(page.locator('#customerTable')).not.toContainText('Synthetic Archive Customer');
});

test('audit-only customer history survives permanent deletion; business dependencies require archival', async ({ page }) => {
  await owner(page);
  await page.evaluate(() => {
    state.customers.push(
      {name:'Synthetic Unused Customer',phone:'09999999101',address:'12 Sample Road',visits:0,spend:0},
      {name:'Synthetic Historical Customer',phone:'09000000002',address:'',visits:1,spend:100}
    );
    state.audit.push(
      {ts:Date.now()-2000,actor:'Synthetic Owner',action:'CUSTOMER_CREATED',entityType:'customer',entityId:'09999999101',description:'Created Synthetic Unused Customer',reason:''},
      {ts:Date.now()-1000,actor:'Synthetic Owner',action:'CUSTOMER_UPDATED',entityType:'customer',entityId:'09999999101',description:'Updated Synthetic Unused Customer',reason:'Corrected contact'}
    );
    state.history.push({id:992702,customer:'Synthetic Historical Customer',phone:'09000000002',status:'Canceled',total:100,payments:[{amount:20,method:'Cash'}]});
    save();window.renderCustomers?.();
  });
  await page.locator('#nav [data-screen="customers"]').click();
  page.once('dialog', dialog=>dialog.accept('Synthetic unused test record'));
  await page.locator('#customerSearch').fill('Synthetic Unused Customer');
  await page.locator('[data-customer-delete]').click({timeout:3000});
  await expect(page.locator('#customerTable')).not.toContainText('Synthetic Unused Customer');
  expect(await page.evaluate(()=>state.customers.some(c=>c.phone==='09999999101'))).toBe(false);
  const deletedAudit=await page.evaluate(()=>{
    window.renderAudit();
    return state.audit.filter(a=>a.entityId==='09999999101').map(a=>({action:a.action,actor:a.actor,ts:a.ts,reason:a.reason,description:a.description,visible:document.getElementById('auditLog').innerText.includes(a.description)}));
  });
  expect(deletedAudit.map(e=>e.action)).toEqual(['CUSTOMER_CREATED','CUSTOMER_UPDATED','CUSTOMER_PERMANENTLY_DELETED']);
  expect(deletedAudit.every(e=>e.actor&&e.ts>0&&e.visible)).toBe(true);
  expect(deletedAudit[2].reason).toBe('Synthetic unused test record');
  expect(deletedAudit[2].description).toContain('Name: Synthetic Unused Customer');
  expect(deletedAudit[2].description).toContain('Contact: 09999999101');
  expect(deletedAudit[2].description).toContain('Address: 12 Sample Road');
  await page.locator('#customerSearch').fill('Synthetic Historical Customer');
  await expect(page.locator('[data-customer-archive]')).toBeVisible();
  page.once('dialog', dialog=>dialog.accept('Keep canceled payment history'));
  await page.locator('[data-customer-archive]').click();
  await page.locator('#lndCustomerArchiveFilter').selectOption('archived');
  await expect(page.locator('#customerTable')).toContainText('Synthetic Historical Customer');
  const result=await page.evaluate(()=>({customer:state.customers.find(c=>c.phone==='09000000002'),transaction:state.history.find(t=>t.id===992702),events:state.audit.filter(a=>a.entityId==='09999999101'||a.entityId==='09000000002').map(a=>a.action)}));
  expect(result.customer.archivedAt).toBeTruthy();
  expect(result.transaction.payments).toHaveLength(1);
  expect(result.events).toContain('CUSTOMER_PERMANENTLY_DELETED');
  expect(result.events).toContain('CUSTOMER_ARCHIVED');
});

test('attendants can edit customers but cannot archive, delete, restore or reconcile packaging', async ({ page }) => {
  await owner(page);
  await page.evaluate(k => {const value=JSON.parse(localStorage.getItem(k));value.session.userId='staff';value.session.locked=false;value.inventory.mode='packaged';const product=value.inventory.products.find(p=>p.id==='det-default');product.packagedModeManaged=true;product.packages=[{id:'v27-attendant-pack',label:'500 mL',sizeMl:500,sizeBase:500,unopenedCount:1,openedQty:0,openedRemainingMl:0}];value.inventory.containers=value.inventory.containers.filter(c=>c.productId!==product.id);localStorage.setItem(k,JSON.stringify(value))},key);
  await page.reload();
  await page.locator('#nav [data-screen="customers"]').click();
  await expect(page.locator('#addCustomerBtn')).toBeVisible();
  const permissions=await page.evaluate(()=>({edit:window.hasPermission('customers.edit'),configure:window.hasPermission('inventory.configure'),adjust:window.hasPermission('inventory.adjust')}));
  expect(permissions).toEqual({edit:true,configure:false,adjust:false});
  expect(await page.locator('[data-customer-delete],[data-customer-archive],[data-customer-restore]').count()).toBe(0);
  await page.locator('#nav [data-screen="inventory"]').click();
  await expect(page.locator('[data-lnd-reconcile-packaging],[data-lnd-receive-packages],[data-lnd-configure-packages]')).toHaveCount(0);
  await expect(page.locator('#lndPackagePolicyField')).toBeHidden();
});
