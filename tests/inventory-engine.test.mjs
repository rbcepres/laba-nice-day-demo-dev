import test from 'node:test';
import assert from 'node:assert/strict';
import Engine from '../inventory-engine.js';

const { createEngine, emptyInventory, selectPackages, toTicks, totalTicks, migrateLegacyInventory } = Engine;
const ticks = value => toTicks(value);
let nextId = 0;
function fixture({ mode = 'packaged', packageOpeningPolicy = 'automatic', authorize = () => true, persist = () => {} } = {}) {
  nextId = 0;
  const data = emptyInventory({ mode, packageOpeningPolicy });
  const engine = createEngine(data, { authorize, persist, now: () => 1700000000000 + nextId, idFactory: () => `generated-${++nextId}` });
  const add = (id, baseUnit = 'mL') => engine.addProduct({ operationId: `product:${id}`, actor: 'Owner' }, {
    id, name: id, category: 'Detergent', baseUnit, lowStockTicks: 0, approachingLowTicks: 0
  });
  return { engine, add };
}
function define(engine, productId, id, size) {
  return engine.definePackage({ operationId: `package:${id}`, actor: 'Owner', reason: 'Test package' }, productId, { id, label: id, size: Number(size) });
}

test('quantities use exact fixed-point ticks and reject unsupported precision', () => {
  assert.equal(ticks(3.85), 3850);
  assert.equal(Engine.fromTicks(3850), 3.85);
  assert.equal(ticks(0.0001), null);
  assert.equal(ticks(Infinity), null);
});

test('stock reset is atomic, reasoned, idempotent and preserves products, packages and prior history',()=>{
  const {engine,add}=fixture();add('det');define(engine,'det','p500',500);
  engine.replenish({operationId:'reset:seed',actor:'Owner',reason:'synthetic stock' },'det',{looseQuantity:125,packageCounts:{p500:2}});
  const before=engine.snapshot(),totalBefore=engine.totalTicks('det');
  const reset=engine.resetStockQuantities({operationId:'reset:stock',actor:'Owner',reason:'Prepare shop stock'});
  assert.equal(reset.ok,true);assert.equal(engine.totalTicks('det'),0);
  const after=engine.snapshot();
  assert.deepEqual(after.products,before.products);assert.deepEqual(after.packageDefinitions,before.packageDefinitions);
  assert.equal(after.movements.length,before.movements.length+1);assert.equal(after.movements.at(-1).kind,'stock_quantities_reset');
  assert.equal(after.movements.at(-1).beforeTotalTicks,totalBefore);assert.equal(after.movements.at(-1).afterTotalTicks,0);
  assert.equal(engine.resetStockQuantities({operationId:'reset:stock',actor:'Owner',reason:'Prepare shop stock'}).duplicate,true);
  assert.deepEqual(engine.snapshot(),after);
});

test('configuration reset archives rather than deletes, clears balances and pauses automatic deductions until active mapping setup',()=>{
  const {engine,add}=fixture();add('det');define(engine,'det','p500',500);
  engine.replenish({operationId:'reset-config:seed',reason:'synthetic stock'},'det',{looseQuantity:80,packageCounts:{p500:1}});
  const prior=engine.snapshot();
  const result=engine.resetInventoryConfiguration({operationId:'reset-config:run',actor:'Owner',reason:'Prepare inventory catalogue'});
  assert.equal(result.ok,true);assert.deepEqual(result.archivedProductIds,['det']);
  const after=engine.snapshot();
  assert.equal(after.products.length,prior.products.length);assert.equal(after.products[0].active,false);assert.equal(after.products[0].archived,true);
  assert.equal(after.packageDefinitions.length,prior.packageDefinitions.length);assert.equal(after.packageDefinitions[0].active,false);
  assert.equal(engine.totalTicks('det'),0);assert.equal(after.movements.length,prior.movements.length+1);
  assert.equal(after.operations['reset-config:seed'].operationId,'reset-config:seed');
  assert.equal(after.automaticDeduction,false);assert.equal(after.configurationNeedsSetup,true);
  assert.equal(engine.configure({operationId:'reset-config:premature-enable'},{automaticDeduction:true}).code,'INVENTORY_SETUP_REQUIRED');
  assert.equal(engine.completeConfiguration({operationId:'reset-config:bad-setup'},{detergent:'missing'}).code,'ACTIVE_MAPPING_REQUIRED');
  assert.equal(engine.addProduct({operationId:'reset-config:new-product'},{id:'new-det',name:'New detergent',category:'Detergent',baseUnit:'mL'}).ok,true);
  assert.equal(engine.completeConfiguration({operationId:'reset-config:setup'},{detergent:'new-det'}).ok,true);
  assert.equal(engine.configure({operationId:'reset-config:enable'},{automaticDeduction:true}).ok,true);
});

test('reset operations enforce owner authorization and persistence failure keeps the old inventory intact',()=>{
  const denied=fixture({authorize:action=>action!=='inventory.resetStock'});denied.add('det');
  const beforeDenied=denied.engine.snapshot();
  assert.equal(denied.engine.resetStockQuantities({operationId:'denied-reset',actor:'Attendant',reason:'synthetic'}).code,'UNAUTHORIZED');
  assert.deepEqual(denied.engine.snapshot(),beforeDenied);
  const failed=fixture({persist:()=>{throw new Error('quota')}});failed.add('det');
  const beforeFailed=failed.engine.snapshot();
  assert.equal(failed.engine.resetInventoryConfiguration({operationId:'failed-reset',actor:'Owner',reason:'synthetic'}).code,'PERSIST_FAILED');
  assert.deepEqual(failed.engine.snapshot(),beforeFailed);
});

test('automatic selection minimizes package count, then excess, then stable package ID', () => {
  const one = selectPackages([
    { id: 'small', sizeTicks: ticks(500), count: 8 },
    { id: 'large', sizeTicks: ticks(1000), count: 2 }
  ], ticks(800));
  assert.deepEqual(one.selection, { large: 1 });
  assert.equal(one.count, 1);
  assert.equal(one.totalTicks, ticks(1000));

  const nearest = selectPackages([
    { id: 'a-600', sizeTicks: ticks(600), count: 2 },
    { id: 'b-700', sizeTicks: ticks(700), count: 1 }
  ], ticks(1100));
  assert.deepEqual(nearest.selection, { 'a-600': 2 });
  assert.equal(nearest.totalTicks, ticks(1200));

  const tie = selectPackages([
    { id: 'z-pack', sizeTicks: ticks(500), count: 1 },
    { id: 'a-pack', sizeTicks: ticks(500), count: 1 }
  ], ticks(500));
  assert.deepEqual(tie.selection, { 'a-pack': 1 });
  assert.equal(selectPackages([{ id: 'small', sizeTicks: 10, count: 2 }], 21).code, 'INSUFFICIENT_PACKAGES');
});

test('package selector matches an independent exhaustive oracle for bounded synthetic stock',()=>{
  function oracle(packages,need){let best=null;const counts=Array(packages.length).fill(0);function visit(i,total,n){if(i===packages.length){if(total<need)return;const ids=counts.flatMap((count,index)=>Array(count).fill(packages[index].id));const c={total,n,ids:ids.join('|'),counts:[...counts]};if(!best||c.n<best.n||c.n===best.n&&(c.total<best.total||c.total===best.total&&c.ids<best.ids))best=c;return;}for(let count=0;count<=packages[i].count;count++){counts[i]=count;visit(i+1,total+count*packages[i].sizeTicks,n+count)}counts[i]=0;}visit(0,0,0);return best;}
  for(let seed=1;seed<=48;seed++){
    const packages=[{id:'a',sizeTicks:100+(seed%4)*50,count:1+(seed%3)},{id:'b',sizeTicks:250+(seed%5)*50,count:1+((seed+1)%3)},{id:'c',sizeTicks:400+(seed%3)*100,count:1+((seed+2)%2)}];
    const need=100+(seed*137)%1600, expected=oracle(packages,need), actual=selectPackages(packages,need);
    if(!expected)assert.equal(actual.code,'INSUFFICIENT_PACKAGES');else{assert.equal(actual.count,expected.n);assert.equal(actual.totalTicks,expected.total);assert.deepEqual(actual.selection,Object.fromEntries(packages.map((p,i)=>[p.id,expected.counts[i]]).filter(([,n])=>n)));}
  }
});

test('package opening is a zero-net movement and consumption is a separate movement', () => {
  const { engine, add } = fixture();
  assert.equal(add('det').ok, true);
  assert.equal(define(engine, 'det', 'p500', 500).ok, true);
  assert.equal(engine.replenish({ operationId: 'receive', actor: 'Owner', reason: 'Initial stock' }, 'det', { packageCounts: { p500: 2 } }).ok, true);
  const before = engine.totalTicks('det');
  const opened = engine.openPackages({ operationId: 'open-1', actor: 'Owner', reason: 'Open bottle' }, 'det', { p500: 1 });
  assert.equal(opened.ok, true);
  assert.equal(engine.totalTicks('det'), before);
  const openMovement = engine.snapshot().movements.at(-1);
  assert.equal(openMovement.kind, 'package_opening');
  assert.equal(openMovement.quantityDeltaTicks, 0);
  assert.equal(openMovement.transferredTicks, ticks(500));
  const consumed = engine.consume({ operationId: 'consume-1', actor: 'Attendant', related: { orderId: 10 } }, [{ productId: 'det', quantity: 30 }]);
  assert.equal(consumed.status, 'applied');
  assert.equal(engine.totalTicks('det'), before - ticks(30));
  assert.deepEqual(engine.snapshot().movements.slice(-2).map(item => item.kind), ['package_opening', 'consumption']);
});

test('multi-product shortage is atomic and can be restocked and retried once', () => {
  const { engine, add } = fixture();
  add('det'); add('fab');
  engine.replenish({ operationId: 'det-stock' }, 'det', { looseQuantity: 100 });
  engine.replenish({ operationId: 'fab-stock' }, 'fab', { looseQuantity: 10 });
  const before = engine.snapshot();
  const short = engine.consume({ operationId: 'order-50:stage-1', actor: 'Attendant' }, [
    { productId: 'det', quantity: 20 }, { productId: 'fab', quantity: 20 }
  ]);
  assert.equal(short.code, 'INSUFFICIENT_STOCK');
  assert.deepEqual(engine.snapshot(), before);
  engine.replenish({ operationId: 'fab-restock' }, 'fab', { looseQuantity: 20 });
  const applied = engine.consume({ operationId: 'order-50:stage-1', actor: 'Attendant' }, [
    { productId: 'det', quantity: 20 }, { productId: 'fab', quantity: 20 }
  ]);
  assert.equal(applied.status, 'applied');
  const after = engine.snapshot();
  assert.equal(engine.consume({ operationId: 'order-50:stage-1', actor: 'Attendant' }, []).duplicate, true);
  assert.deepEqual(engine.snapshot(), after);
  assert.equal(engine.total('det'), 80);
  assert.equal(engine.total('fab'), 10);
});

test('attendant package selection cancellation has no mutation; valid selection is applied atomically', () => {
  const { engine, add } = fixture({ packageOpeningPolicy: 'attendant' });
  add('det'); define(engine, 'det', '500', 500);
  engine.replenish({ operationId: 'receive' }, 'det', { packageCounts: { '500': 2 } });
  const prior = engine.snapshot();
  const needed = engine.consume({ operationId: 'attendant-op' }, [{ productId: 'det', quantity: 550 }]);
  assert.equal(needed.code, 'PACKAGE_SELECTION_REQUIRED');
  assert.deepEqual(engine.snapshot(), prior);
  const done = engine.consume({ operationId: 'attendant-op' }, [{ productId: 'det', quantity: 550 }], { det: { '500': 2 } });
  assert.equal(done.status, 'applied');
  assert.equal(engine.total('det'), 450);
  assert.equal(engine.snapshot().balances.det.unopenedCounts['500'], 0);
});

test('owner packaging reconciliation preserves total and rejects count/quantity errors', () => {
  const { engine, add } = fixture();
  add('det'); define(engine, 'det', '500', 500); define(engine, 'det', '1000', 1000);
  engine.replenish({ operationId: 'receive' }, 'det', { looseQuantity: 470, packageCounts: { '1000': 1 } });
  const total = engine.totalTicks('det');
  assert.equal(engine.reconcilePackaging({ operationId: 'reconcile', reason: 'Actual bottle opened', actor: 'Owner' }, 'det', {
    looseQuantity: 970, packageCounts: { '500': 1, '1000': 0 }
  }).ok, true);
  assert.equal(engine.totalTicks('det'), total);
  const bad = engine.reconcilePackaging({ operationId: 'bad-reconcile', reason: 'Bad count' }, 'det', { looseQuantity: 969, packageCounts: { '500': 1 } });
  assert.equal(bad.code, 'TOTAL_MISMATCH');
  assert.equal(engine.reconcilePackaging({ operationId: 'fractional', reason: 'Bad count' }, 'det', { looseQuantity: 970, packageCounts: { '500': 1.5 } }).code, 'INVALID_DISTRIBUTION');
  const movement = engine.snapshot().movements.at(-1);
  assert.equal(movement.kind, 'packaging_reconciliation');
  assert.equal(movement.beforeTotalTicks, movement.afterTotalTicks);
});

test('reconciliation after repeated openings and consumption preserves total and movement provenance',()=>{
  const {engine,add}=fixture();add('det');define(engine,'det','p500',500);define(engine,'det','p1000',1000);
  engine.replenish({operationId:'receive' },'det',{packageCounts:{p500:4,p1000:2}});
  const start=engine.totalTicks('det');
  engine.consume({operationId:'consume-a',actor:'Attendant'},[{productId:'det',quantity:30}]);
  engine.consume({operationId:'consume-b',actor:'Attendant'},[{productId:'det',quantity:550}]);
  const total=engine.totalTicks('det');
  const r=engine.reconcilePackaging({operationId:'physical-reconcile',actor:'Owner',reason:'Attendant opened different bottle'},'det',{looseQuantity:Engine.fromTicks(total)-2000,packageCounts:{p500:0,p1000:2}});
  assert.equal(r.ok,true);assert.equal(engine.totalTicks('det'),total);assert.equal(start-total,ticks(580));
  const movements=engine.snapshot().movements;
  assert.equal(movements.filter(m=>m.kind==='package_opening').every(m=>m.quantityDeltaTicks===0),true);
  assert.equal(movements.filter(m=>m.kind==='packaging_reconciliation').at(-1).beforeTotalTicks,movements.filter(m=>m.kind==='packaging_reconciliation').at(-1).afterTotalTicks);
});

test('stock adjustment accepts explicit physical distribution; a return compensates once', () => {
  const { engine, add } = fixture();
  add('det'); define(engine, 'det', '500', 500);
  engine.replenish({ operationId: 'receive' }, 'det', { packageCounts: { '500': 2 } });
  engine.consume({ operationId: 'consumption-1', actor: 'Attendant' }, [{ productId: 'det', quantity: 50 }]);
  const adjusted = engine.adjust({ operationId: 'adjustment-1', reason: 'Physical count', actor: 'Owner' }, 'det', { looseQuantity: 400, packageCounts: { '500': 1 } });
  assert.equal(adjusted.ok, true);
  const returned = engine.returnConsumption({ operationId: 'return-1', reason: 'Unused supplies', actor: 'Owner' }, 'consumption-1');
  assert.equal(returned.ok, true);
  assert.equal(engine.total('det'), 950);
  assert.equal(engine.returnConsumption({ operationId: 'return-2', reason: 'Duplicate', actor: 'Owner' }, 'consumption-1').code, 'ALREADY_RETURNED');
});

test('multi-source compensation commits once and does not touch the source order history',()=>{
  const {engine,add}=fixture({mode:'basic'});add('det','mL');engine.replenish({operationId:'receive'},'det',{looseQuantity:100});
  engine.consume({operationId:'event-a'},[{productId:'det',quantity:20}]);engine.consume({operationId:'event-b'},[{productId:'det',quantity:15}]);
  const before=engine.totalTicks('det');
  const result=engine.returnConsumptionPlans({operationId:'cancel-return',actor:'Owner',reason:'Unused'},[{originId:'event-a'},{originId:'event-b'}]);
  assert.equal(result.ok,true);assert.equal(engine.totalTicks('det'),before+ticks(35));
  assert.equal(engine.returnConsumptionPlans({operationId:'cancel-return-2',reason:'duplicate'},[{originId:'event-a'}]).code,'ALREADY_RETURNED');
});

test('Basic/Packaged/Disabled switching preserves stock and does not resurrect old pack counts', () => {
  const { engine, add } = fixture();
  add('det'); define(engine, 'det', '500', 500);
  engine.replenish({ operationId: 'receive' }, 'det', { looseQuantity: 350, packageCounts: { '500': 3 } });
  const total = engine.totalTicks('det');
  assert.equal(engine.setMode({ operationId: 'to-basic', actor: 'Owner' }, 'basic').ok, true);
  assert.equal(engine.totalTicks('det'), total);
  assert.equal(engine.snapshot().balances.det.unopenedCounts['500'], 0);
  engine.setMode({ operationId: 'to-disabled' }, 'disabled');
  assert.equal(engine.consume({ operationId: 'disabled-consume' }, [{ productId: 'det', quantity: 10 }]).status, 'skipped');
  engine.setMode({ operationId: 'to-packaged' }, 'packaged');
  assert.equal(engine.totalTicks('det'), total);
  assert.equal(engine.snapshot().balances.det.unopenedCounts['500'], 0);
});

test('persistence failure leaves the previous in-memory state unchanged', () => {
  const { engine, add } = fixture({ persist: () => { throw new Error('quota') } });
  const prior = engine.snapshot();
  const result = add('det');
  assert.equal(result.code, 'PERSIST_FAILED');
  assert.deepEqual(engine.snapshot(), prior);
});

test('role authorization is enforced at the engine action boundary', () => {
  const { engine, add } = fixture({ authorize: action => action !== 'inventory.receive' });
  add('det');
  assert.equal(engine.replenish({ operationId: 'receive' }, 'det', { looseQuantity: 10 }).code, 'UNAUTHORIZED');
  assert.equal(engine.total('det'), 0);
});

test('replenishment and product creation are operation-idempotent', () => {
  const { engine, add } = fixture();
  add('det');
  const input = { operationId:'receive-once', actor:'Owner' };
  assert.equal(engine.replenish(input, 'det', { looseQuantity:25 }).ok, true);
  const movements = engine.snapshot().movements.length;
  assert.equal(engine.replenish(input, 'det', { looseQuantity:25 }).duplicate, true);
  assert.equal(engine.total('det'),25);
  assert.equal(engine.snapshot().movements.length,movements);
});

test('product opening balance and its first movement commit together',()=>{
  const {engine}=fixture({mode:'packaged'});
  const created=engine.addProduct({operationId:'create-with-opening-stock',actor:'Owner',reason:'Initial physical count'}, {id:'new-liquid',name:'Synthetic Liquid',category:'Detergent',baseUnit:'mL',openingStock:3850});
  assert.equal(created.ok,true);assert.equal(engine.total('new-liquid'),3850);
  const movement=engine.snapshot().movements.at(-1);
  assert.deepEqual({kind:movement.kind,quantity:movement.quantityDeltaTicks,before:movement.beforeTotalTicks,after:movement.afterTotalTicks},{kind:'opening_balance',quantity:ticks(3850),before:0,after:ticks(3850)});
});

test('duplicate normalized names are rejected and archived product IDs cannot be reconfigured',()=>{
  const {engine,add}=fixture({mode:'basic'});add('det');
  const duplicate=engine.addProduct({operationId:'duplicate-name-create'},{id:'det-copy',name:'  DET\u00a0 ',category:'Detergent',baseUnit:'mL'});
  assert.equal(duplicate.code,'DUPLICATE_PRODUCT_NAME');
  engine.adjust({operationId:'archive-zero',actor:'Owner',reason:'Retired product'},'det',{looseQuantity:0});
  assert.equal(engine.archiveProduct({operationId:'archive-det',actor:'Owner'},'det').ok,true);
  assert.equal(engine.updateProduct({operationId:'update-archived',actor:'Owner'},'det',{name:'Renamed'}).code,'PRODUCT_NOT_FOUND');
  assert.equal(engine.addProduct({operationId:'replacement'},{id:'det-new',name:'Det',category:'Detergent',baseUnit:'mL'}).ok,true);
});

test('disabled inventory is read-only and re-enabling does not create retroactive consumption', () => {
  const { engine, add } = fixture({mode:'disabled'});
  assert.equal(add('det').code,'INVENTORY_DISABLED');
  assert.equal(engine.snapshot().products.length,0);
  assert.equal(engine.consume({operationId:'offline-disabled' },[{productId:'missing',quantity:1}]).status,'skipped');
  assert.equal(engine.snapshot().movements.length,0);
});

test('mode migration movements reconcile migrated balances without rewriting legacy history', () => {
  const oldMovement={ts:123,productId:'det',qty:-20,reason:'Historical use'};
  const migrated=migrateLegacyInventory({mode:'advanced',products:[{id:'det',name:'Liquid',unit:'mL',packages:[{id:'p',sizeMl:500,unopenedCount:2,openedRemainingMl:20}]}],containers:[],movements:[oldMovement]});
  assert.equal(migrated.ok,true);
  const inventory=migrated.inventory;
  assert.equal(totalTicks(inventory,'det'),ticks(1020));
  assert.equal(inventory.movements[0].kind,'opening_balance');
  assert.deepEqual(inventory.legacyMovements[0],oldMovement);
  assert.equal(inventory.movements.reduce((sum,m)=>sum+m.quantityDeltaTicks,0),totalTicks(inventory,'det'));
});

test('unit conversion aliases preserve base-unit quantity and malformed orphan containers fail closed', () => {
  const migrated=migrateLegacyInventory({mode:'basic',products:[{id:'powder',name:'Powder',unit:'kg',stockQty:1.25,packages:[]}],containers:[],movements:[]});
  assert.equal(migrated.ok,true);
  assert.equal(migrated.inventory.products[0].baseUnit,'g');
  assert.equal(totalTicks(migrated.inventory,'powder'),ticks(1250));
  const ambiguous=migrateLegacyInventory({mode:'advanced',products:[],containers:[{id:'orphan',productId:'deleted',qtyMl:100}],movements:[]});
  assert.equal(ambiguous.ok,false);
  assert.match(ambiguous.message,/references a missing product/);
});

test('legacy Advanced migration preserves package and container balances without duplication', () => {
  const migrated = migrateLegacyInventory({
    mode: 'advanced', automaticDeduction: true, packageOpeningPolicy: 'automatic',
    products: [{ id: 'det', name: 'Ariel', type: 'detergent', unit: 'mL', stockQty: 0, packages: [{ id: 'p1', label: '1 L', sizeMl: 1000, unopenedCount: 2, openedRemainingMl: 100 }], reorderAt: 50 }],
    containers: [{ id: 'c1', productId: 'det', qtyMl: 250 }],
    movements: [{ ts: 1, productId: 'det', containerId: 'c1', qty: -50, kind: 'consumption' }]
  });
  assert.equal(migrated.ok, true);
  assert.equal(migrated.inventory.mode, 'packaged');
  assert.equal(totalTicks(migrated.inventory, 'det'), ticks(2350));
  assert.equal(migrated.inventory.balances.det.looseTicks, ticks(350));
  assert.equal(migrated.inventory.balances.det.unopenedCounts.p1, 2);
  assert.equal(migrated.inventory.legacyMovements.length, 1);
});

test('legacy Basic synthetic packages become loose stock, not invented physical packages', () => {
  const migrated = migrateLegacyInventory({
    mode: 'basic', products: [{ id: 'soap', name: 'Soap', type: 'detergent', unit: 'mL', packages: [{ id: 'basic-stock-soap', label: 'Basic stock', sizeMl: 1000, unopenedCount: 1, openedRemainingMl: 350 }], reorderAt: 0 }], containers: [], movements: []
  });
  assert.equal(migrated.ok, true);
  assert.equal(migrated.inventory.packageDefinitions.length, 1);
  assert.equal(migrated.inventory.balances.soap.unopenedCounts['basic-stock-soap'], 0);
  assert.equal(migrated.inventory.balances.soap.looseTicks, ticks(1350));
  assert.equal(totalTicks(migrated.inventory, 'soap'), ticks(1350));
});

test('legacy migration rejects malformed balances without producing a replacement model', () => {
  const migrated = migrateLegacyInventory({ mode: 'advanced', products: [{ id: 'bad', unit: 'mL', packages: [{ id: 'p', sizeMl: 500, unopenedCount: -1 }] }], containers: [], movements: [] });
  assert.equal(migrated.ok, false);
  assert.equal(migrated.code, 'LEGACY_MIGRATION_AMBIGUOUS');
  assert.equal(migrated.inventory.products[0].packages[0].unopenedCount, -1);
});

test('inventory refuses a stale second-tab revision without overwriting the newer persisted state', () => {
  let persisted;
  let externalRevision = false;
  const { engine, add } = fixture({ persist: candidate => { if (externalRevision) throw new Error('Inventory changed in another tab. Reload before retrying this stock action.'); persisted = structuredClone(candidate); } });
  add('det');
  engine.replenish({ operationId:'receive-first', actor:'Owner' }, 'det', { looseQuantity:25 });
  const before = engine.snapshot();
  // Model a second tab committing a distinct inventory revision.
  persisted = structuredClone(before);
  persisted.balances.det.looseTicks += ticks(10);
  externalRevision = true;
  const conflict = engine.replenish({ operationId:'receive-stale-tab', actor:'Owner' }, 'det', { looseQuantity:5 });
  assert.equal(conflict.code, 'PERSIST_FAILED');
  assert.match(conflict.message, /another tab/);
  assert.deepEqual(engine.snapshot(), before);
  assert.equal(persisted.balances.det.looseTicks, ticks(35));
});

test('mode conversions preserve independently calculated totals and discard stale package counts on Basic re-entry', () => {
  const { engine, add } = fixture({ mode:'basic' });
  add('liquid');
  engine.replenish({ operationId:'base-stock' }, 'liquid', { looseQuantity:3850 });
  assert.equal(engine.totalTicks('liquid'), ticks(3850));
  engine.setMode({ operationId:'packaged-mode' }, 'packaged');
  define(engine, 'liquid', '500', 500);
  assert.equal(engine.totalTicks('liquid'), ticks(3850));
  engine.reconcilePackaging({ operationId:'physical-distribution', actor:'Owner', reason:'Synthetic physical count' }, 'liquid', { looseQuantity:350, packageCounts:{'500':7} });
  // Independent oracle: 350 mL loose + 7 × 500 mL unopened = 3,850 mL.
  assert.equal(350 + 7 * 500, 3850);
  engine.setMode({ operationId:'back-to-basic' }, 'basic');
  assert.equal(engine.totalTicks('liquid'), ticks(3850));
  assert.equal(engine.snapshot().balances.liquid.unopenedCounts['500'], 0);
  engine.setMode({ operationId:'packaged-again' }, 'packaged');
  assert.equal(engine.snapshot().balances.liquid.unopenedCounts['500'], 0);
  assert.equal(engine.totalTicks('liquid'), ticks(3850));
});

test('Disabled preserves a Packaged distribution until an explicit switch to Basic consolidates it',()=>{
  const {engine,add}=fixture({mode:'packaged'});add('det');define(engine,'det','500',500);
  engine.replenish({operationId:'disable-packaged-stock'},'det',{looseQuantity:350,packageCounts:{'500':7}});
  const total=engine.totalTicks('det');
  engine.setMode({operationId:'disable-packaged'},'disabled');
  engine.setMode({operationId:'resume-packaged'},'packaged');
  assert.equal(engine.totalTicks('det'),total);assert.equal(engine.snapshot().balances.det.unopenedCounts['500'],7);
  engine.setMode({operationId:'disable-again'},'disabled');
  engine.setMode({operationId:'resume-basic'},'basic');
  assert.equal(engine.totalTicks('det'),total);assert.equal(engine.snapshot().balances.det.unopenedCounts['500'],0);
});

test('unknown and malformed legacy modes fail closed rather than silently becoming Basic',()=>{
  const input={mode:'experimental',products:[],containers:[],movements:[]};
  const result=migrateLegacyInventory(input);
  assert.equal(result.ok,false);assert.equal(result.inventory.mode,'experimental');
});

test('large package counts retain deterministic minimum-count selection without unsafe totals', () => {
  const chosen = selectPackages([
    {id:'small',sizeTicks:ticks(500),count:1000000},
    {id:'large',sizeTicks:ticks(1000),count:1000000}
  ], ticks(800));
  assert.deepEqual(chosen.selection, {large:1});
  const { engine, add } = fixture();
  add('overflow');
  define(engine,'overflow','huge',Number.MAX_SAFE_INTEGER/1000);
  const result=engine.replenish({operationId:'overflow-receive'},'overflow',{packageCounts:{huge:Number.MAX_SAFE_INTEGER}});
  assert.equal(result.ok,false);
});
