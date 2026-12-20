import { createRequire } from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const core=require('../consumable-pricing-core.js');

test('shop actual use is initial plus product-specific paid servings and complimentary quantity',()=>{
  const line=core.calculateLine({source:'shop',productId:'ariel',initialQuantity:70,extraServingQuantity:20,paidServingCount:3,complimentaryExtraQuantity:15,pricePerServing:15,premiumSurchargePerLoad:30});
  assert.deepEqual(line,{source:'shop',productId:'ariel',initialQuantity:70,extraServingQuantity:20,paidServingCount:3,paidExtraQuantity:60,complimentaryExtraQuantity:15,actualQuantity:145,paidExtraCharge:45,premiumSurchargePerLoad:30});
});

test('Customer-provided use remains distinct from None and neither deducts shop stock',()=>{
  const customer=core.calculateLine({source:'customer',initialQuantity:80,extraServingQuantity:20});
  const none=core.calculateLine({source:'none',initialQuantity:80,extraServingQuantity:20});
  assert.equal(customer.actualQuantity,80);assert.equal(customer.productId,null);assert.equal(customer.paidExtraCharge,0);
  assert.equal(none.actualQuantity,0);assert.equal(none.source,'none');
  assert.throws(()=>core.calculateLine({source:'customer',initialQuantity:80,paidServingCount:1,extraServingQuantity:20}),/require a shop product/);
});

test('full-service price tiers and per-load premium/additional charges match owner rules',()=>{
  assert.deepEqual(core.fullServicePrice([{source:'customer'},{source:'none'}]),{base:190,shopCount:0,premiumSurcharge:0,paidExtras:0,total:190});
  assert.equal(core.fullServicePrice([{source:'shop'},{source:'customer'}]).base,205);
  assert.equal(core.fullServicePrice([{source:'shop',premiumSurchargePerLoad:30,paidExtraCharge:15},{source:'shop'}]).total,255);
});

test('invalid quantities and fractional paid-serving counts are rejected',()=>{
  assert.throws(()=>core.calculateLine({source:'shop',productId:'x',initialQuantity:-1}),/non-negative/);
  assert.throws(()=>core.calculateLine({source:'shop',productId:'x',paidServingCount:1.5}),/whole number/);
  assert.throws(()=>core.calculateLine({source:'shop'}),/product ID/);
  assert.equal(core.applyDiscount(105,10),94.5);
});

test('manual per-load quantity is an absolute total and explicit zero wins over snapshots and configured defaults',()=>{
  assert.equal(core.resolveActualQuantity({manualOverride:105,snapshotQuantity:175,configuredQuantity:70}),105);
  assert.equal(core.resolveActualQuantity({manualOverride:0,snapshotQuantity:175,configuredQuantity:70}),0);
  assert.equal(core.resolveActualQuantity({snapshotQuantity:175,configuredQuantity:70}),175);
  assert.equal(core.resolveActualQuantity({configuredQuantity:70}),70);
  assert.throws(()=>core.resolveActualQuantity({manualOverride:-1,configuredQuantity:70}),/non-negative/);
});

test('premium surcharges are per premium product per load, while non-full initial products use standalone pricing',()=>{
  const perLoad=core.fullServicePrice([
    core.calculateLine({source:'shop',productId:'ariel',initialQuantity:70,extraServingQuantity:20,premiumSurchargePerLoad:30}),
    core.calculateLine({source:'shop',productId:'downy',initialQuantity:80,extraServingQuantity:20,premiumSurchargePerLoad:30})
  ]);
  assert.equal(perLoad.total,270);
  const standalone=core.calculateLine({source:'shop',productId:'ariel',initialQuantity:70,extraServingQuantity:20,paidServingCount:2,pricePerServing:15,premiumSurchargePerLoad:30});
  assert.equal(standalone.premiumSurchargePerLoad,30);
  assert.equal(standalone.paidExtraCharge,30);
  assert.equal(standalone.actualQuantity,110);
});
