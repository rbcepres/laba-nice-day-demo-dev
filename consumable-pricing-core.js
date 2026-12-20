/* Pure integer-cent / measured-unit calculations shared by the UI and independent tests. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.LNDConsumablePricingCore=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  const nonnegative=(value,label)=>{const n=Number(value);if(!Number.isFinite(n)||n<0)throw new RangeError(label+' must be a finite non-negative number');return n;};
  const moneyCents=value=>Math.round(nonnegative(value,'Charge')*100);
  function calculateLine(input){
    const source=String(input?.source||'none');if(!['shop','customer','none'].includes(source))throw new TypeError('Supply source must be shop, customer, or none');
    const initial=nonnegative(input?.initialQuantity??0,'Initial quantity');
    const perServing=nonnegative(input?.extraServingQuantity??0,'Extra serving quantity');
    const paidCount=nonnegative(input?.paidServingCount??0,'Paid serving count');
    if(!Number.isSafeInteger(paidCount))throw new RangeError('Paid serving count must be a whole number');
    const complimentary=nonnegative(input?.complimentaryExtraQuantity??0,'Complimentary quantity');
    if(source!=='shop'&&(paidCount!==0||complimentary!==0))throw new Error('Paid and complimentary extras require a shop product');
    if(source==='shop'&&!String(input?.productId||''))throw new Error('Shop supply requires a product ID');
    const actual=source==='none'?0:initial+(source==='shop'?paidCount*perServing+complimentary:0);
    const chargeCents=source==='shop'?paidCount*moneyCents(input?.pricePerServing??15):0;
    const premiumCents=source==='shop'?moneyCents(input?.premiumSurchargePerLoad??0):0;
    return {source,productId:source==='shop'?String(input.productId):null,initialQuantity:source==='none'?0:initial,extraServingQuantity:perServing,paidServingCount:source==='shop'?paidCount:0,paidExtraQuantity:source==='shop'?paidCount*perServing:0,complimentaryExtraQuantity:source==='shop'?complimentary:0,actualQuantity:actual,paidExtraCharge:chargeCents/100,premiumSurchargePerLoad:premiumCents/100};
  }
  function fullServicePrice(lines){
    const shopCount=lines.filter(line=>line?.source==='shop').length;
    const base=shopCount===0?190:shopCount===1?205:210;
    const surchargeCents=lines.filter(line=>line?.source==='shop').reduce((sum,line)=>sum+moneyCents(line.premiumSurchargePerLoad||0),0);
    const paidCents=lines.reduce((sum,line)=>sum+moneyCents(line.paidExtraCharge||0),0);
    return {base,shopCount,premiumSurcharge:surchargeCents/100,paidExtras:paidCents/100,total:base+(surchargeCents+paidCents)/100};
  }
  function applyDiscount(amount,percent){const p=nonnegative(percent,'Discount percentage');if(p>100)throw new RangeError('Discount percentage cannot exceed 100');return Math.round(moneyCents(amount)*(100-p)/100)/100;}
  function resolveActualQuantity({manualOverride,snapshotQuantity,configuredQuantity=0}){
    if(manualOverride!==undefined&&manualOverride!==null){const override=nonnegative(manualOverride,'Manual consumption override');return override;}
    if(snapshotQuantity!==undefined&&snapshotQuantity!==null)return nonnegative(snapshotQuantity,'Snapshotted consumption');
    return nonnegative(configuredQuantity,'Configured consumption');
  }
  return Object.freeze({calculateLine,fullServicePrice,applyDiscount,resolveActualQuantity});
});
