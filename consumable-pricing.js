/* Per-load consumable pricing and use snapshots. Kept separate from inventory accounting. */
(()=>{
  const appState=()=>typeof state!=='undefined'?state:window.state;
  const appCart=()=>typeof cart!=='undefined'?cart:window.cart;
  const appOptions=()=>typeof cartOptions!=='undefined'?cartOptions:window.cartOptions;
  const cartBase=window.cartSubtotal;
  const originalUsesSupplies=window.serviceUsesSupplies,originalSupplyNeeds=window.serviceSupplyNeeds,originalEnsureOptions=window.ensureCartOptions;
  if(originalUsesSupplies)window.serviceUsesSupplies=function(service){return service?.id==='regular'||originalUsesSupplies(service)};
  if(originalSupplyNeeds)window.serviceSupplyNeeds=function(service){return service?.id==='regular'?{detergent:true,fabcon:true}:originalSupplyNeeds(service)};
  if(originalEnsureOptions)window.ensureCartOptions=function(serviceId,count){const options=appOptions()?.[serviceId],before=options?.length||0;originalEnsureOptions(serviceId,count);if(serviceId==='regular'){const rows=appOptions()[serviceId]||[];for(let i=before;i<rows.length;i++)rows[i]={...rows[i],detergent:'customer',fabcon:'customer'};}};
  const style=document.createElement('style');
  style.textContent='.cp-load-list{max-height:min(52vh,360px);overflow:auto;padding:2px 5px}.cp-load{border:1px solid var(--line);border-radius:12px;padding:11px;margin:8px 0;background:#fbfdfe}.cp-load h3,.cp-consumable h4{margin:0 0 7px}.cp-consumable{padding:7px 0;border-top:1px solid var(--line)}.cp-consumable>label,.cp-serving>label{display:block;margin:7px 0}.cp-consumable select,.cp-consumable input{width:100%;min-height:40px;padding:8px;border:1px solid #cbdbe4;border-radius:9px;background:white}.cp-preview{font-size:12px;color:var(--muted);font-weight:700;margin:6px 0}.cp-stepper{display:flex;gap:6px;align-items:center}.cp-stepper button{width:42px;height:42px;border:1px solid var(--line);border-radius:9px;background:#edf5fa;font-size:20px}.cp-stepper input{flex:1;text-align:center}.cp-consumable small{display:block;color:var(--muted);margin:7px 0}';
  document.head.append(style);
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const product=id=>(appState()?.inventory?.products||[]).find(item=>item.id===id&&!item.archived);
  const defaultProduct=kind=>kind==='detergent'?appState()?.inventory?.defaults?.detergent:appState()?.inventory?.defaults?.fabcon;
  const configuredProduct=(value,kind)=>product(value==='shop'?defaultProduct(kind):value);
  const initialQuantity=(p,kind)=>{
    const n=Number(p?.basicUsagePerLoad??p?.usagePerLoad??p?.consumption?.usagePerLoad);
    return Number.isFinite(n)&&n>=0?n:(kind==='detergent'?70:80);
  };
  const extraPer=p=>{const n=Number(p?.consumption?.extraServingQuantity??p?.extraServingQuantity);return Number.isFinite(n)&&n>0?n:(Number(p?.pricing?.surchargePerLoad)>0?20:40)};
  const linkedAddon=kind=>(appState()?.catalog||[]).find(item=>item.active!==false&&item.kind==='load_addon'&&item.inventoryCategory===kind);
  const addonPrice=addon=>Number(addon?.price??0);
  let catalogChanged=false;
  for(const [id,category] of [['det','detergent'],['fab','fabcon']]){const item=appState()?.catalog?.find(row=>row.id===id&&row.kind==='load_addon');if(item&&!Object.prototype.hasOwnProperty.call(item,'inventoryCategory')){item.inventoryCategory=category;catalogChanged=true;}}
  if(catalogChanged){window.audit?.('SERVICE_UPDATED','service','det/fab','Linked existing detergent and fabcon load add-ons to their inventory categories');if(typeof save==='function')save();}
  const optionValue=(value,kind)=>value==='shop'?(defaultProduct(kind)||'none'):(value||'none');
  function lineFor(opt,kind){
    const source=opt?.[kind]||'none';
    const p=configuredProduct(source,kind);
    const isShop=!!p&&source!=='customer'&&source!=='none';
    const resolvedSource=source==='customer'?'customer':source==='none'?'none':p?'shop':'none';
    const initial=resolvedSource==='none'?0:initialQuantity(p,kind);
    const addon=linkedAddon(kind);
    const count=isShop&&addon?Math.max(0,Math.floor(Number(opt?.[kind+'PaidServings'])||0)):0;
    const extraServing=extraPer(p);
    const complimentary=isShop?Math.max(0,Number(opt?.[kind+'ComplimentaryMl'])||0):0;
    const paidServingPrice=addonPrice(addon);
    const calculated=window.LNDConsumablePricingCore.calculateLine({source:resolvedSource,productId:isShop?p.id:null,initialQuantity:initial,extraServingQuantity:extraServing,paidServingCount:count,complimentaryExtraQuantity:complimentary,pricePerServing:paidServingPrice,premiumSurchargePerLoad:isShop?Math.max(0,Number(p.pricing?.surchargePerLoad)||0):0});
    return {...calculated,kind,productName:isShop?p.name:null,unit:p?.unit||'mL',paidServingPrice};
  }
  function loadOptions(sid,index){return appOptions()?.[sid]?.[index]||{}}
  function orderLoads(){
    const lines=[];
    for(const [sid,q] of Object.entries(appCart()||{})){
      const svc=window.itemById?.(sid); if(!svc||svc.kind!=='service'||!window.serviceUsesSupplies?.(svc))continue;
      for(let i=0;i<q;i++){
        const opt=loadOptions(sid,i), needs=window.serviceSupplyNeeds?.(svc)||{};
        const detergent=needs.detergent?lineFor(opt,'detergent'):null,fabcon=needs.fabcon?lineFor(opt,'fabcon'):null;
        const linesForLoad=[detergent,fabcon].filter(Boolean),shopCount=linesForLoad.filter(item=>item.source==='shop').length;
        const fullService=sid==='full',customerSupplyPackage=sid==='regular',packageService=fullService||customerSupplyPackage;
        const fullPrice=packageService?window.LNDConsumablePricingCore.fullServicePrice(linesForLoad):null;
        const supplyAdjustment=fullService?fullPrice.base-210:customerSupplyPackage?fullPrice.base-190:linesForLoad.filter(item=>item.source==='shop').length*15;
        const premium=fullService?linesForLoad.reduce((sum,item)=>sum+item.premiumSurchargePerLoad,0):0;
        const paid=linesForLoad.reduce((sum,item)=>sum+item.paidExtraCharge,0);
        lines.push({serviceId:sid,index:i,adjustment:supplyAdjustment+premium+paid,supplyAdjustment,premium,paid,lines:linesForLoad,servicePackage:customerSupplyPackage});
      }
    }
    return lines;
  }
  function loadEntry(serviceId,index){
    const svc=window.itemById?.(serviceId),needs=window.serviceSupplyNeeds?.(svc)||{},opt=loadOptions(serviceId,index);
    const lines=[needs.detergent?lineFor(opt,'detergent'):null,needs.fabcon?lineFor(opt,'fabcon'):null].filter(Boolean);
    const full=serviceId==='full',customerSupplyPackage=serviceId==='regular',packageService=full||customerSupplyPackage,fullPrice=packageService?window.LNDConsumablePricingCore.fullServicePrice(lines):null;
    const supplyAdjustment=full?fullPrice.base-210:customerSupplyPackage?fullPrice.base-190:lines.filter(item=>item.source==='shop').length*15;
    const premium=full?lines.reduce((sum,item)=>sum+item.premiumSurchargePerLoad,0):0;
    const paid=lines.reduce((sum,item)=>sum+item.paidExtraCharge,0);
    return {serviceId,index,adjustment:supplyAdjustment+premium+paid,supplyAdjustment,premium,paid,lines,servicePackage:customerSupplyPackage};
  }
  function snapshotLoad(load,entry){
    load.consumables=load.consumables||{};
    const actor=window.currentUser?.()||null;
    load.consumablePricing={version:1,sourceSnapshotAt:Date.now(),actorId:actor?.id||null,actorName:actor?.name||null,servicePackage:!!entry.servicePackage,baseAdjustment:entry.supplyAdjustment,supplies:entry.lines.map(line=>({...line,priceSnapshot:{initialCharge:entry.serviceId==='full'||entry.servicePackage?0:(line.source==='shop'?15:0),premiumSurcharge:line.premiumSurchargePerLoad,paidExtraCharge:line.paidExtraCharge}}))};
    for(const line of entry.lines){
      load.consumables[line.kind]=line.source==='shop'?line.productId:line.source;
      if(line.paidServingCount>0)load.addons.push({id:`${load.id}:${line.kind}:paid-extra`,name:line.kind==='detergent'?'Extra Detergent':'Extra Fabcon',kind:'load_addon',inventoryCategory:line.kind,qty:line.paidServingCount,price:line.paidServingPrice,amount:line.paidExtraCharge,consumableProductId:line.productId,consumableProductName:line.productName,consumptionQuantity:line.paidExtraQuantity,preordered:true});
    }
    return load;
  }
  function ensureOptions(serviceId,count){
    window.ensureCartOptions?.(serviceId,appCart()?.[serviceId]||0);
    const options=appOptions();options[serviceId]=options[serviceId]||[];
    while(options[serviceId].length<count)options[serviceId].push({...options[serviceId][0]||{detergent:'shop',fabcon:'shop'}});
  }
  function chargeLines(loads){
    const out=[];
    for(const entry of loads||orderLoads())for(const line of entry.lines){
      const loadNo=entry.index+1;
      if((entry.serviceId==='full'||entry.servicePackage)&&line.kind===entry.lines[0]?.kind&&entry.supplyAdjustment)out.push({id:`consumable:${entry.serviceId}:${entry.index}:supply-source-adjustment`,name:entry.servicePackage?`Wash/Dry/Fold consumables package · Load ${loadNo}`:`Full-service supply adjustment · Load ${loadNo}`,amount:entry.supplyAdjustment,component:entry.servicePackage?'service_package_adjustment':'supply_source_adjustment',loadIndex:entry.index});
      if(entry.serviceId!=='full'&&!entry.servicePackage&&line.source==='shop')out.push({id:`consumable:${entry.serviceId}:${entry.index}:${line.kind}:initial`,name:`${line.kind==='detergent'?'Detergent':'Fabcon'} · Load ${loadNo}`,amount:15,component:'initial_consumable',loadIndex:entry.index,productId:line.productId,productName:line.productName});
      if(entry.serviceId==='full'&&line.premiumSurchargePerLoad>0)out.push({id:`consumable:${entry.serviceId}:${entry.index}:${line.kind}:premium`,name:`${line.productName} premium · Load ${loadNo}`,amount:line.premiumSurchargePerLoad,component:'premium_surcharge',loadIndex:entry.index,productId:line.productId,productName:line.productName});
      if(line.paidExtraCharge>0)out.push({id:`consumable:${entry.serviceId}:${entry.index}:${line.kind}:paid-extra`,name:`Extra ${line.kind==='detergent'?'Detergent':'Fabcon'} · Load ${loadNo} (${line.paidServingCount} × ${line.extraServingQuantity} mL)`,amount:line.paidExtraCharge,component:'paid_extra',loadIndex:entry.index,productId:line.productId,productName:line.productName});
    }
    return out;
  }
  window.calculateConsumableOrderPricing=orderLoads;
  window.consumableOrderChargeLines=chargeLines;
  window.consumablePricingForLoad=loadEntry;
  window.applyConsumablePricingSnapshot=snapshotLoad;
  window.cartSubtotal=()=>{
    const base=cartBase?.()||0;
    return base+orderLoads().reduce((sum,load)=>sum+load.adjustment,0);
  };
  const oldLoadsFromCart=window.loadsFromCart;
  if(oldLoadsFromCart)window.loadsFromCart=function(id){
    const loads=oldLoadsFromCart(id),pricing=orderLoads(),byRef=new Map(pricing.map(item=>[`${item.serviceId}:${item.index}`,item]));
    for(const load of loads){const ref=String(load.cartRef||''),entry=byRef.get(ref);if(!entry)continue;
      snapshotLoad(load,entry);
    }
    return loads;
  };
  const oldRequired=window.requiredMl;
  window.requiredMl=function(load,kind){
    const snapshot=load?.consumablePricing?.supplies?.find(item=>item.kind===kind);
    const manual=window.lndExplicitMlOverride(load,kind);
    return window.LNDConsumablePricingCore.resolveActualQuantity({manualOverride:manual,snapshotQuantity:snapshot?.actualQuantity,configuredQuantity:oldRequired?.(load,kind)||0});
  };
  const oldManage=window.manageServiceLoadSupplies;
  window.manageServiceLoadSupplies=async function(sid,countOverride){
    const svc=window.itemById?.(sid),q=countOverride||appCart()?.[sid]||0;if(!svc||!q)return oldManage?.(sid);
    ensureOptions(sid,q);
    const needs=window.serviceSupplyNeeds?.(svc)||{},types=[['detergent','Detergent',window.supplyItems?.('detergent')||[]],['fabcon','Fabcon',window.supplyItems?.('fabcon')||[]]];
    const field=(kind,label,items,i)=>{
      const opt=appOptions()[sid][i],value=optionValue(opt[kind],kind),p=configuredProduct(value,kind),addon=linkedAddon(kind),hasShop=!!p&&value!=='none'&&value!=='customer';
      const selector='<label>'+label+'<select data-cp-source="'+kind+'" data-cp-index="'+i+'"><option value="none" '+(value==='none'?'selected':'')+'>No consumable</option><option value="customer" '+(value==='customer'?'selected':'')+'>Customer-provided</option>'+items.map(item=>'<option value="'+esc(item.id)+'" '+(value===item.id?'selected':'')+'>'+esc(item.name)+(item.id===defaultProduct(kind)?' · Default':'')+'</option>').join('')+'</select></label>';
      const initial=value==='none'?0:initialQuantity(p,kind),per=extraPer(p),count=hasShop&&addon?Math.max(0,Math.floor(Number(opt[kind+'PaidServings'])||0)):0,comp=hasShop?Math.max(0,Number(opt[kind+'ComplimentaryMl'])||0):0,disabled=hasShop?'':'disabled',serving=addon?'<div class="cp-serving"><label>Paid extra servings · '+esc(addon.name)+' · <span data-cp-serving-size="'+kind+'" data-cp-index="'+i+'">'+per+'</span> mL / serving · ₱'+addonPrice(addon)+'</label><div class="cp-stepper"><button type="button" '+disabled+' data-cp-step="-1" data-cp-kind="'+kind+'" data-cp-index="'+i+'">−</button><input type="number" '+disabled+' min="0" step="1" value="'+count+'" data-cp-paid="'+kind+'" data-cp-index="'+i+'"><button type="button" '+disabled+' data-cp-step="1" data-cp-kind="'+kind+'" data-cp-index="'+i+'">+</button></div></div>':'<small>No linked Load Add-on is configured for this category.</small>',complimentaryField='<label>Complimentary extra (mL)<input type="number" '+disabled+' min="0" step="1" value="'+comp+'" data-cp-complimentary="'+kind+'" data-cp-index="'+i+'"></label>';
      return '<section class="cp-consumable"><h4>'+label+'</h4>'+selector+'<div class="cp-preview" data-cp-preview="'+kind+'" data-cp-index="'+i+'">Initial '+initial+' mL · Total '+(initial+count*per+comp)+' mL · Additional charge ₱'+(count*addonPrice(addon))+'</div>'+serving+complimentaryField+'</section>';
    };
    const rows=Array.from({length:q},(_,i)=>'<article class="cp-load"><h3>Load '+(i+1)+'</h3>'+ (needs.detergent?field('detergent','Detergent',types[0][2],i):'')+(needs.fabcon?field('fabcon','Fabcon',types[1][2],i):'')+'</article>').join('');
    const pending=window.openModal('<div class="instruction-kicker">PER-LOAD CONSUMABLES</div><h2>'+esc(svc.name)+' · '+q+' load'+(q===1?'':'s')+'</h2><p>Choose supplies and set paid or complimentary extras. Consumption and charges are calculated automatically for each load.</p><div class="cp-load-list">'+rows+'</div><div class="actions"><button class="primary" id="cpSave">Save</button><button class="secondary" id="cpCancel">Cancel</button></div>');
    const refresh=()=>document.querySelectorAll('[data-cp-preview]').forEach(el=>{const kind=el.dataset.cpPreview,i=Number(el.dataset.cpIndex),sel=document.querySelector('[data-cp-source="'+kind+'"][data-cp-index="'+i+'"]'),p=configuredProduct(sel?.value,kind),shop=!!p&&sel?.value!=='customer'&&sel?.value!=='none',n=sel?.value==='none'?0:initialQuantity(p,kind),per=extraPer(p),paid=document.querySelector('[data-cp-paid="'+kind+'"][data-cp-index="'+i+'"]'),comp=document.querySelector('[data-cp-complimentary="'+kind+'"][data-cp-index="'+i+'"]'),a=linkedAddon(kind),c=shop&&a?Number(paid?.value)||0:0,m=shop?Number(comp?.value)||0:0,servingSize=document.querySelector('[data-cp-serving-size="'+kind+'"][data-cp-index="'+i+'"]');if(servingSize)servingSize.textContent=String(per);if(!shop){if(paid)paid.value='0';if(comp)comp.value='0';} [paid,comp,...document.querySelectorAll('[data-cp-step][data-cp-kind="'+kind+'"][data-cp-index="'+i+'"]')].filter(Boolean).forEach(control=>control.disabled=!shop);el.textContent='Initial '+n+' mL · Total '+(n+c*per+m)+' mL · Additional charge ₱'+(c*addonPrice(a));});
    setTimeout(()=>{
      const box=document.getElementById('genericModalBox');box?.querySelectorAll('[data-cp-source]').forEach(el=>el.addEventListener('change',refresh));box?.querySelectorAll('[data-cp-paid],[data-cp-complimentary]').forEach(el=>el.addEventListener('input',refresh));
      box?.querySelectorAll('[data-cp-step]').forEach(button=>button.onclick=()=>{const input=box.querySelector('[data-cp-paid="'+button.dataset.cpKind+'"][data-cp-index="'+button.dataset.cpIndex+'"]');if(input){input.value=Math.max(0,Number(input.value||0)+Number(button.dataset.cpStep));refresh();}});
      document.getElementById('cpSave').onclick=()=>{const values=Array.from({length:q},(_,i)=>({detergent:needs.detergent?document.querySelector('[data-cp-source="detergent"][data-cp-index="'+i+'"]').value:null,fabcon:needs.fabcon?document.querySelector('[data-cp-source="fabcon"][data-cp-index="'+i+'"]').value:null,detergentPaidServings:Number(document.querySelector('[data-cp-paid="detergent"][data-cp-index="'+i+'"]')?.value)||0,fabconPaidServings:Number(document.querySelector('[data-cp-paid="fabcon"][data-cp-index="'+i+'"]')?.value)||0,detergentComplimentaryMl:Number(document.querySelector('[data-cp-complimentary="detergent"][data-cp-index="'+i+'"]')?.value)||0,fabconComplimentaryMl:Number(document.querySelector('[data-cp-complimentary="fabcon"][data-cp-index="'+i+'"]')?.value)||0}));if(values.some(v=>!Number.isSafeInteger(v.detergentPaidServings)||v.detergentPaidServings<0||!Number.isSafeInteger(v.fabconPaidServings)||v.fabconPaidServings<0||!Number.isFinite(v.detergentComplimentaryMl)||v.detergentComplimentaryMl<0||!Number.isFinite(v.fabconComplimentaryMl)||v.fabconComplimentaryMl<0)){window.toast?.('Use non-negative whole paid serving counts and non-negative complimentary mL.');return;}window.closeModal(values);};
      document.getElementById('cpCancel').onclick=()=>window.closeModal(null);
    },0);
    const values=await pending;if(!values)return false;values.forEach((value,i)=>Object.assign(appOptions()[sid][i],value));window.renderCart?.();return true;
  };
  const editAllButton=document.getElementById('modifyOrderSupplies');
  if(editAllButton)editAllButton.onclick=async()=>{
    const entries=Object.keys(appCart()||{}).filter(id=>Number(appCart()[id])>0&&window.serviceUsesSupplies?.(window.itemById?.(id)));
    for(const id of entries){const saved=await window.manageServiceLoadSupplies(id);if(saved===false)break;}
  };
  const restoreButton=document.getElementById('restoreOrderSuppliesStandard');
  if(restoreButton){const replacement=restoreButton.cloneNode(true);restoreButton.replaceWith(replacement);replacement.onclick=()=>{for(const id of Object.keys(appCart()||{}))for(const opt of appOptions()?.[id]||[]){if(opt.detergent!==null)opt.detergent='shop';if(opt.fabcon!==null)opt.fabcon='shop';opt.detergentPaidServings=0;opt.fabconPaidServings=0;opt.detergentComplimentaryMl=0;opt.fabconComplimentaryMl=0;}window.renderCart?.();};}
})();
