/* Inventory redesign adapter and compact presentation for LND Classic. */
(() => {
  'use strict';
  const E = window.LNDInventoryEngine;
  if (!E || typeof state === 'undefined' || !state?.inventory) return;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const owner = () => ['owner','sysadmin','manager'].includes(window.currentUser?.()?.role);
  const actor = () => window.currentUserName?.() || 'Unknown';
  const unitName = unit => ({mL:'mL',g:'g',pc:'pcs',serving:'servings'}[unit] || unit);
  const fmt = (ticks, unit) => {
    const amount = E.fromTicks(ticks);
    if (unit === 'mL' && amount >= 1000) return `${(amount / 1000).toLocaleString(undefined,{maximumFractionDigits:3})} L`;
    if (unit === 'g' && amount >= 1000) return `${(amount / 1000).toLocaleString(undefined,{maximumFractionDigits:3})} kg`;
    return `${amount.toLocaleString(undefined,{maximumFractionDigits:3})} ${unitName(unit)}`;
  };
  const permission = action => window.hasPermission?.(action) === true;
  let migrationError = '';
  function legacyForMigration(old) {
    const source = structuredClone(old || {});
    if (!Array.isArray(source.products)) source.products = [];
    for (const item of source.items || []) {
      if (source.products.some(product => product.id === item.id)) continue;
      source.products.push({ id:item.id, name:item.name, type:item.category || 'other', unit:item.unit || 'pc', stockQty:item.stock || 0, reorderAt:item.reorderAt || 0, packages:[] });
    }
    return source;
  }
  function loadInventoryModel() {
    if (state.inventoryCore?.modelVersion === 1) {
      const err = E.validateInventory(state.inventoryCore);
      if (!err) return structuredClone(state.inventoryCore);
      migrationError = `Saved inventory model is invalid: ${err}`;
      return null;
    }
    const old = legacyForMigration(state.inventory);
    if (!Object.hasOwn(old, 'mode') || old.mode == null || old.mode === '') old.mode = 'advanced';
    const result = E.migrateLegacyInventory(old);
    if (!result.ok) { migrationError = result.message; return null; }
    // Versioned migration is persisted before the new model is exposed. Legacy
    // source is retained verbatim for recovery and audit; migration is idempotent.
    const beforeState = structuredClone(state);
    try {
      state.inventoryCore = result.inventory;
      state.inventoryLegacyBackup = structuredClone(state.inventory);
      state.inventoryMigration = { version:1, sourceMode:result.report.sourceMode, targetMode:result.report.targetMode, at:Date.now(), report:result.report };
      state.inventory = legacyProjection(result.inventory, state.inventory);
      localStorage.setItem('lndPublicDemo', JSON.stringify(state));
      return structuredClone(result.inventory);
    } catch (error) {
      state = beforeState;
      migrationError = `Inventory migration could not be saved: ${error.message}`;
      return null;
    }
  }
  let engineData = loadInventoryModel();
  let consumptionContext = null;
  let cancellationContext = null;
  let engine = null;
  function persistCandidate(candidate, record) {
    if (!engineData) throw new Error(migrationError || 'Inventory migration needs review');
    const beforeState = structuredClone(state);
    try {
      // localStorage has no compare-and-swap primitive. Refuse to overwrite a
      // newer inventory revision from another tab; the user can reload and retry.
      const persisted = JSON.parse(localStorage.getItem('lndPublicDemo') || 'null');
      if (!persisted || JSON.stringify(persisted.inventoryCore) !== JSON.stringify(engineData)) {
        throw new Error('Inventory changed in another tab. Reload before retrying this stock action.');
      }
      state.inventoryCore = candidate;
      state.inventory = legacyProjection(candidate, state.inventory);
      if (consumptionContext?.load && record.action === 'inventory.consume') {
        const result = record.result || {};
        if (result.status === 'applied' || result.status === 'skipped') {
          const load = consumptionContext.load;
          const plan = result.plan || consumptionContext.plan || [];
          if(consumptionContext.amendment){
            const prior=structuredClone(load.inventoryDeduction||{}),totals=new Map();
            for(const line of prior.deductedPlan||prior.plan||[])totals.set(line.productId,(totals.get(line.productId)||0)+E.toTicks(line.qty??line.quantity)||0);
            for(const line of plan)totals.set(line.productId,(totals.get(line.productId)||0)+line.quantityTicks);
            load.inventoryDeduction={...prior,status:'applied',plan:consumptionContext.desired||prior.plan,deductedPlan:[...totals].map(([productId,quantityTicks])=>({productId,qty:E.fromTicks(quantityTicks),unit:candidate.products.find(p=>p.id===productId)?.baseUnit})),movementIds:[...new Set([...(prior.movementIds||[]),...candidate.movements.filter(m=>m.operationId===record.operationId).map(m=>m.id)])],pendingAdjustments:null,pendingPlan:null};
          }else{
          load.inventoryDeduction = {
            id:record.operationId, status:result.status, trigger:consumptionContext.trigger,
            plan:plan.map(line => ({productId:line.productId,qty:E.fromTicks(line.quantityTicks),unit:engineData.products.find(p=>p.id===line.productId)?.baseUnit})),
            deductedPlan:result.status === 'applied' ? plan.map(line => ({productId:line.productId,qty:E.fromTicks(line.quantityTicks),unit:engineData.products.find(p=>p.id===line.productId)?.baseUnit})) : [],
            movementIds:candidate.movements.filter(m=>m.operationId===record.operationId).map(m=>m.id),
            appliedAt:result.status === 'applied' ? record.timestamp : null
          };
          load.inventoryConsumed = result.status === 'applied';
          }
        }
      }
      if (cancellationContext && record.action === 'inventory.return') {
        const {transaction, loads, reason} = cancellationContext;
        for (const load of loads) { load.inventoryDeduction.restoredAt=record.timestamp; load.inventoryDeduction.restoredBy=actor(); }
        state.audit=state.audit||[];
        state.audit.push({ts:record.timestamp,actor:actor(),action:'INVENTORY_CONSUMPTION_RESTORED',entityType:'transaction',entityId:String(transaction.id),description:`Unused consumables returned for transaction #${transaction.id}`,reason});
        state.audit.push({ts:record.timestamp,actor:actor(),action:'TRANSACTION_CANCELLED',entityType:'transaction',entityId:String(transaction.id),description:`Transaction #${transaction.id} cancelled · non-refundable`,reason});
        state.audit.push({ts:record.timestamp,actor:actor(),action:'ORDER_RELEASED',entityType:'transaction',entityId:String(transaction.id),description:`Order #${transaction.id} released`});
        state.history=state.history||[];
        state.history.push({id:transaction.id,customer:transaction.customer,total:window.chargeTotal?.(transaction)??transaction.total,payment:(transaction.payments||[]).map(p=>p.method).join(' + '),loadCount:(transaction.loads||[]).length,status:'Cancelled',createdAt:window.txnStartedAt?.(transaction)??transaction.createdAt,releasedAt:record.timestamp,durationMin:Math.max(0,Math.floor((record.timestamp-(transaction.createdAt||record.timestamp))/60000)),reportSnapshot:structuredClone(transaction)});
        state.transactions=state.transactions.filter(item=>item!==transaction);
      }
      // One localStorage write is the transaction boundary for inventory,
      // movement ledger, operation marker and order/load marker.
      localStorage.setItem('lndPublicDemo', JSON.stringify(state));
      engineData = candidate;
    } catch (error) {
      state = beforeState;
      throw error;
    }
  }
  function legacyProjection(model, previous) {
    const old = previous || {};
    const products = model.products.map(product => {
      const balance = model.balances[product.id];
      const defs = model.packageDefinitions.filter(d=>d.productId===product.id&&d.active!==false);
      const oldProduct = (old.products||[]).find(p=>p.id===product.id)||{};
      const usage=typeof product.consumption==='number'?product.consumption:product.consumption?.usagePerLoad;
      const common = {...oldProduct,id:product.id,name:product.name,type:product.category.toLocaleLowerCase()==='fabcon'?'fabcon':product.category.toLocaleLowerCase()==='detergent'?'detergent':product.category.toLocaleLowerCase()==='packaging'?'packaging':'other',categoryLabel:product.category,unit:product.baseUnit,reorderAt:E.fromTicks(product.lowStockTicks),approachingLowAt:E.fromTicks(product.approachingLowTicks),reorderAlertEnabled:true,archived:product.active===false,usagePerLoad:usage??oldProduct.usagePerLoad,basicUsagePerLoad:usage??oldProduct.basicUsagePerLoad,basicAutoDeduct:product.consumption?.automaticDeduction??oldProduct.basicAutoDeduct};
      if (model.mode==='packaged') {
        common.packagedModeManaged=true;
        common.stockQty=E.fromTicks(balance.looseTicks);
        common.stockPc=product.baseUnit==='pc'?common.stockQty:oldProduct.stockPc;
        common.packages=defs.map(d=>({id:d.id,label:d.label,sizeBase:E.fromTicks(d.sizeTicks),sizeMl:product.baseUnit==='mL'?E.fromTicks(d.sizeTicks):undefined,unopenedCount:balance.unopenedCounts[d.id]||0,openedQty:0,openedRemainingMl:0}));
      } else {
        const qty=E.fromTicks(balance.looseTicks+model.packageDefinitions.filter(d=>d.productId===product.id).reduce((sum,d)=>sum+d.sizeTicks*(balance.unopenedCounts[d.id]||0),0));
        common.packagedModeManaged=false;
        common.stockQty=product.baseUnit==='mL'?undefined:qty;
        common.stockPc=product.baseUnit==='pc'?qty:undefined;
        const size=product.baseUnit==='mL'?1000:1;
        common.packages=qty>0&&product.baseUnit==='mL'?[{id:`basic-stock-${product.id}`,label:'Basic stock (unclassified)',sizeMl:size,unopenedCount:Math.floor(qty/size),openedRemainingMl:qty%size}]:[];
      }
      return common;
    });
    return {...old,mode:model.mode,automaticDeduction:model.automaticDeduction,products,containers:[],basicCategories:[...new Set(products.map(p=>p.categoryLabel).filter(Boolean))]};
  }
  if (engineData) engine = E.createEngine(engineData, {
    authorize: action => action === 'inventory.consume' || owner() || permission(action),
    persist: persistCandidate
  });
  const id = prefix => `${prefix}:${crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
  const op = (prefix, reason = '') => ({operationId:id(prefix),actor:actor(),reason});
  function resultToast(result, success) {
    if (result?.ok) { if(success) window.toast?.(success); return true; }
    window.toast?.(result?.message || result?.code || 'Inventory operation was not saved');
    return false;
  }
  function refresh() { window.renderInventory?.(); }
  function inventorySummary() {
    if (!engine) return '';
    const active = engine.snapshot().products.filter(p=>p.active!==false);
    const counts = {'all':active.length,'approaching-low':0,'low':0,'out-of-stock':0};
    for (const p of active) { const s=engine.status(p.id); if(s==='approaching-low')counts['approaching-low']++; if(s==='low')counts.low++; if(s==='out-of-stock')counts['out-of-stock']++; }
    return counts;
  }
  function packageSummary(product, balance, definitions, expanded) {
    const packages=definitions.filter(d=>d.productId===product.id && d.active!==false);
    if (!packages.length) return '';
    if (presentation()==='compact') return packages.map(d=>`${esc(d.label)} × ${balance.unopenedCounts[d.id]||0}`).join(' · ');
    if (!expanded) return packages.map(d=>`${esc(d.label)} × ${balance.unopenedCounts[d.id]||0}`).join(' · ');
    return packages.map(d=>`<div class="ir-breakdown-row"><span>${esc(d.label)}</span><span>${balance.unopenedCounts[d.id]||0} pcs</span><b>${fmt(d.sizeTicks*(balance.unopenedCounts[d.id]||0),product.baseUnit)}</b></div>`).join('');
  }
  function prefKey() { const u=window.currentUser?.(); return `${u?.id||u?.username||u?.name||u?.role||'local'}`; }
  function presentation() { const all=state.inventoryPresentationByUser||{}; return ['collapsed','expanded','compact'].includes(all[prefKey()])?all[prefKey()]:'collapsed'; }
  function setPresentation(value) { state.inventoryPresentationByUser=state.inventoryPresentationByUser||{};state.inventoryPresentationByUser[prefKey()]=value;localStorage.setItem('lndPublicDemo',JSON.stringify(state)); }
  function renderInventory() {
    const root=document.getElementById('inventoryRedesignRoot'); if(!root)return;
    const nav=document.querySelector('#nav [data-screen="inventory"]');
    if (!engine) { root.innerHTML=`<h2>Inventory migration needs review</h2><p class="notice">${esc(migrationError)}</p><p>Existing inventory has not been replaced. Export a backup before resolving this record.</p>`; if(nav)nav.hidden=false;return; }
    const snap=engine.snapshot(), mode=snap.mode;
    if(nav){nav.hidden=mode==='disabled';nav.style.display=mode==='disabled'?'none':'';}
    if(mode==='disabled'){root.innerHTML='<h2>Inventory disabled</h2><p>Inventory records are retained and read-only in Settings.</p>';return;}
    if(!owner()&&state.inventoryPage==='history')state.inventoryPage='stock';
    const counts=inventorySummary(), query=(document.getElementById('irSearch')?.value||'').trim().toLocaleLowerCase(), category=document.getElementById('irCategory')?.value||'', filter=state.inventoryStatusFilter||'all';
    const expanded=snap.products.filter(p=>document.querySelector(`[data-ir-expand="${CSS.escape(p.id)}"]`)?.getAttribute('aria-expanded')==='true').map(p=>p.id);
    const defs=snap.packageDefinitions, active=snap.products.filter(p=>p.active!==false);
    const categories=[...new Set(active.map(p=>p.category))].sort((a,b)=>a.localeCompare(b));
    const filtered=active.filter(p=>{const status=engine.status(p.id);return (!query||`${p.name} ${p.category}`.toLocaleLowerCase().includes(query))&&(!category||p.category===category)&&(filter==='all'||status===filter);});
    const sort=state.inventorySort||'name-asc';
    filtered.sort((a,b)=>sort==='name-desc'?b.name.localeCompare(a.name):sort==='category'?a.category.localeCompare(b.category)||a.name.localeCompare(b.name):sort==='status'?engine.status(a.id).localeCompare(engine.status(b.id))||a.name.localeCompare(b.name):a.name.localeCompare(b.name));
    const canManage=permission('inventory.receive')||permission('inventory.adjust')||permission('inventory.configure');
    root.innerHTML=`<header class="ir-heading"><h2>Inventory</h2>${permission('inventory.configure')?'<button class="primary" data-ir-add>+ Stock Item</button>':''}</header>
      <div class="ir-counts">${[['all','All',counts.all],['approaching-low','Approaching Low',counts['approaching-low']],['low','Low',counts.low],['out-of-stock','Out of Stock',counts['out-of-stock']]].map(([key,label,n])=>`<button class="${filter===key?'selected':''}" data-ir-filter="${key}">${label} <b>${n}</b></button>`).join('')}</div>
      <div class="ir-toolbar"><input id="irSearch" type="search" aria-label="Search products" placeholder="Search product or category" value="${esc(query)}"><select id="irCategory" aria-label="Filter category"><option value="">All categories</option>${categories.map(c=>`<option ${category===c?'selected':''}>${esc(c)}</option>`).join('')}</select><button class="secondary" data-ir-sort aria-label="Sort inventory">${esc(sortLabel())}</button>${mode==='packaged'?`<div class="ir-presentation-wrap"><button class="secondary" data-ir-presentation aria-label="Inventory presentation" aria-expanded="false">☷</button><div class="ir-presentation-menu" data-ir-presentation-menu hidden role="menu"><b>Packaging display</b>${[['collapsed','Collapsed'],['expanded','Expanded'],['compact','Compact breakdown']].map(([value,label])=>`<button role="menuitemradio" aria-checked="${presentation()===value}" data-ir-presentation-choice="${value}">${label}${presentation()===value?' ✓':''}</button>`).join('')}</div></div>`:''}</div>
      <nav class="ir-tabs"><button class="${(state.inventoryPage||'stock')==='stock'?'active':''}" data-ir-page="stock">Inventory</button>${owner()?`<button class="${state.inventoryPage==='history'?'active':''}" data-ir-page="history">Stock History</button>`:''}</nav>
      <div class="ir-list-scroll">${state.inventoryPage==='history'?renderHistory(snap):`<div class="ir-table-head"><span>Product</span>${mode==='packaged'?'<span>Packaging</span><span>Shared opened</span>':''}<span>Total stock</span><span></span></div>${filtered.map(p=>{const b=snap.balances[p.id],q=engine.totalTicks(p.id),status=engine.status(p.id),hasDefs=mode==='packaged'&&defs.some(d=>d.productId===p.id&&d.active!==false),isExpanded=expanded.includes(p.id)||presentation()==='expanded';const compact=mode==='packaged'&&presentation()==='compact';return `<article class="ir-product"><div class="ir-row">${hasDefs?`<button class="ir-expand" data-ir-expand="${esc(p.id)}" aria-expanded="${isExpanded}">${isExpanded?'⌄':'›'}</button>`:'<span class="ir-expand" aria-hidden="true"></span>'}<div class="ir-name"><b>${esc(p.name)}</b><small>${esc(p.category)}</small><span class="ir-status ${status}">${status.replaceAll('-',' ')}</span></div><div class="ir-packages">${compact?packageSummary(p,b,defs,false):''}</div><div class="ir-opened">${compact||mode==='basic'? (b.looseTicks?fmt(b.looseTicks,p.baseUnit):'—'):''}</div><b class="ir-total">${fmt(q,p.baseUnit)}</b>${canManage?`<button class="ir-overflow" data-ir-actions="${esc(p.id)}" aria-label="${esc(p.name)} actions">⋮</button>`:''}</div>${hasDefs&&isExpanded?`<div class="ir-breakdown">${defs.filter(d=>d.productId===p.id&&d.active!==false).map(d=>`<div class="ir-breakdown-row"><span>${esc(d.label)}</span><span>${b.unopenedCounts[d.id]||0} pcs</span><b>${fmt(d.sizeTicks*(b.unopenedCounts[d.id]||0),p.baseUnit)}</b></div>`).join('')}<small>Shared opened stock: ${fmt(b.looseTicks,p.baseUnit)}</small></div>`:''}</article>`}).join('')||'<p class="ir-empty">No stock items match these filters.</p>'}`}</div>`;
    bindInventoryControls();
  }
  function sortLabel(){const s=state.inventorySort||'name-asc';return ({'name-asc':'Name ↑','name-desc':'Name ↓','category':'Category ↑','status':'Stock status'}[s]||'Name ↑');}
  function renderHistory(snap){
    const movements=snap.movements.concat(snap.legacyMovements.map((m,i)=>({...m,id:m.id||`legacy-${i}`,kind:m.kind||'legacy',timestamp:m.timestamp||m.ts,productId:m.productId||m.itemId,quantityDeltaTicks:null,legacy:true})));
    return `<div class="ir-history-tools"><select id="irMovementProduct" aria-label="Filter history by product"><option value="">All products</option>${snap.products.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select><select id="irMovementFilter" aria-label="Filter movement type"><option value="">All movement types</option>${['opening_balance','replenishment','consumption','package_opening','packaging_reconciliation','stock_adjustment','stock_return','inventory_mode_conversion','package_configured','legacy'].map(v=>`<option value="${v}">${v.replaceAll('_',' ')}</option>`).join('')}</select><input id="irMovementDate" type="date" aria-label="Filter movements by date"></div><div class="ir-history-list">${movements.sort((a,b)=>(b.timestamp||0)-(a.timestamp||0)).map(m=>{const localDate=m.timestamp?`${new Date(m.timestamp).getFullYear()}-${String(new Date(m.timestamp).getMonth()+1).padStart(2,'0')}-${String(new Date(m.timestamp).getDate()).padStart(2,'0')}`:'';const amount=m.quantityDeltaTicks==null?(Number.isFinite(m.qty)?`${m.qty>0?'+':''}${m.qty} ${esc(m.unit||'')}`:'—'):`${m.quantityDeltaTicks>0?'+':''}${fmt(Math.abs(m.quantityDeltaTicks),m.unit||'pc')}`;return `<div class="ir-movement" data-kind="${esc(m.kind||'legacy')}" data-product="${esc(m.productId||'')}" data-date="${localDate}"><time>${m.timestamp?new Date(m.timestamp).toLocaleString():'Historical date unavailable'}</time><b>${esc(snap.products.find(p=>p.id===m.productId)?.name||m.productName||m.productId||'Historical inventory')}</b><span>${esc((m.kind||'movement').replaceAll('_',' '))}</span><span>${amount}</span><small>${esc(m.reason||m.notes||'')}</small><small>${esc(m.actor||'Historical actor unavailable')}</small></div>`}).join('')||'<p>No stock movements yet.</p>'}</div>`;
  }
  window.renderInventory=renderInventory;
  function bindInventoryControls(){
    const root=document.getElementById('inventoryRedesignRoot');
    root.querySelectorAll('[data-ir-filter]').forEach(b=>b.onclick=()=>{state.inventoryStatusFilter=b.dataset.irFilter;renderInventory();});
    root.querySelector('#irSearch')?.addEventListener('input',()=>{const v=root.querySelector('#irSearch').value, sel=root.querySelector('#irCategory').value;renderInventory();const x=document.querySelector('#irSearch');x.value=v;document.querySelector('#irCategory').value=sel;x.focus();x.setSelectionRange(v.length,v.length);});
    root.querySelector('#irCategory')?.addEventListener('change',renderInventory);
    root.querySelector('[data-ir-sort]')?.addEventListener('click',()=>{const opts=['name-asc','name-desc','category','status'],cur=state.inventorySort||'name-asc';state.inventorySort=opts[(opts.indexOf(cur)+1)%opts.length];localStorage.setItem('lndPublicDemo',JSON.stringify(state));renderInventory();});
    root.querySelector('[data-ir-presentation]')?.addEventListener('click',event=>{const menu=root.querySelector('[data-ir-presentation-menu]'),button=event.currentTarget,open=menu.hidden;menu.hidden=!open;button.setAttribute('aria-expanded',String(open));});
    root.querySelectorAll('[data-ir-presentation-choice]').forEach(button=>button.addEventListener('click',()=>{setPresentation(button.dataset.irPresentationChoice);renderInventory();}));
    root.querySelectorAll('[data-ir-page]').forEach(b=>b.onclick=()=>{state.inventoryPage=b.dataset.irPage;localStorage.setItem('lndPublicDemo',JSON.stringify(state));renderInventory();});
    root.querySelectorAll('[data-ir-expand]').forEach(b=>b.onclick=()=>{b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')!=='true');renderInventory();});
    root.querySelector('[data-ir-add]')?.addEventListener('click',addProductDialog);
    root.querySelectorAll('[data-ir-actions]').forEach(b=>b.onclick=()=>productMenu(b.dataset.irActions));
    root.querySelector('#irMovementFilter')?.addEventListener('change',filterHistory);
    root.querySelector('#irMovementDate')?.addEventListener('change',filterHistory);
    root.querySelector('#irMovementProduct')?.addEventListener('change',filterHistory);
  }
  function filterHistory(){const kind=document.querySelector('#irMovementFilter')?.value,date=document.querySelector('#irMovementDate')?.value,product=document.querySelector('#irMovementProduct')?.value;document.querySelectorAll('.ir-movement').forEach(row=>{row.hidden=!!kind&&row.dataset.kind!==kind||!!date&&row.dataset.date!==date||!!product&&row.dataset.product!==product;});}
  function addProductDialog(){if(!permission('inventory.configure'))return;const html=`<h2>Add stock item</h2><label>Name<input id="irNewName" maxlength="100"></label><label>Category<select id="irNewCategory"><option>Detergent</option><option>Fabcon</option><option>Packaging</option><option>Other</option><option value="custom">Custom category…</option></select></label><label id="irCustomCategoryWrap" hidden>Custom category name<input id="irCustomCategory" maxlength="60"></label><label>Base unit<select id="irNewUnit"><option value="mL">mL</option><option value="g">g</option><option value="pc">pieces</option><option value="serving">servings</option></select></label><label>Current stock / opening balance<input id="irOpeningStock" type="number" min="0" step="0.001" value="0"></label><div class="ir-form-grid"><label>Approaching Low threshold<input id="irApproach" type="number" min="0" step="0.001" value="0"></label><label>Low threshold<input id="irLow" type="number" min="0" step="0.001" value="0"></label><label>Usage per load (0 = none)<input id="irUsage" type="number" min="0" step="0.001" value="0"></label></div><label><input id="irAutoUsage" type="checkbox"> Automatically deduct usage per load</label><div class="actions"><button class="primary" id="irCreate">Create product</button><button class="secondary" id="irCancel">Cancel</button></div>`;window.openModal(html);setTimeout(()=>{const category=document.querySelector('#irNewCategory');category.onchange=()=>{document.querySelector('#irCustomCategoryWrap').hidden=category.value!=='custom'};document.querySelector('#irCreate').onclick=()=>{const name=document.querySelector('#irNewName')?.value.trim(),chosen=category.value,categoryName=chosen==='custom'?document.querySelector('#irCustomCategory')?.value.trim():chosen,baseUnit=document.querySelector('#irNewUnit')?.value,approaching=E.toTicks(document.querySelector('#irApproach')?.value||0),low=E.toTicks(document.querySelector('#irLow')?.value||0),openingStock=E.toTicks(document.querySelector('#irOpeningStock')?.value||0),usage=Number(document.querySelector('#irUsage')?.value||0);if(!name||!categoryName)return window.toast?.('Product name and category are required');if(approaching===null||low===null||openingStock===null||!Number.isFinite(usage)||usage<0)return window.toast?.('Enter valid non-negative quantities');const productId=`product-${crypto.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`}`;const result=engine.addProduct(op('product-create','Initial physical stock counted'),{id:productId,name,category:categoryName,baseUnit,openingStockTicks:openingStock,approachingLowTicks:approaching,lowStockTicks:low,consumption:{usagePerLoad:usage,automaticDeduction:document.querySelector('#irAutoUsage')?.checked}});if(resultToast(result,'Stock item added')){window.audit?.('INVENTORY_PRODUCT_CREATED','inventory',productId,name);state.inventoryStatusFilter='all';localStorage.setItem('lndPublicDemo',JSON.stringify(state));window.closeModal(true);renderInventory();}};document.querySelector('#irCancel').onclick=()=>window.closeModal(false);},0);}
  async function productMenu(productId){const product=engine.snapshot().products.find(p=>p.id===productId);if(!product)return;const actions=[];if(permission('inventory.receive'))actions.push(['Replenish',()=>replenishDialog(product)]);if(permission('inventory.adjust'))actions.push(['Stock adjustment',()=>adjustDialog(product)]);if(permission('inventory.configure')){actions.push(['Configure product',()=>configureDialog(product)]);if(engine.snapshot().mode==='packaged'){actions.push(['Package definitions',()=>packageDialog(product)]);if(engine.snapshot().packageDefinitions.some(d=>d.productId===product.id&&d.active!==false))actions.push(['Open package',()=>openPackageDialog(product)]);if(engine.snapshot().packageDefinitions.some(d=>d.productId===product.id))actions.push(['Reconcile packaging',()=>reconcileDialog(product)]);}actions.push(['Archive product',()=>{if(engine.totalTicks(product.id)!==0)return window.toast?.('Reconcile stock to zero before archiving');if(window.confirm(`Archive ${product.name}? Product history is retained.`)){const r=engine.archiveProduct(op('archive'),product.id);if(resultToast(r,'Product archived'))renderInventory();}}]);}
    const prompt=window.openModal(`<div class="instruction-kicker">STOCK ITEM</div><h2>${esc(product.name)}</h2><div class="ir-action-menu">${actions.map((action,index)=>`<button class="secondary" data-ir-action-choice="${index}">${esc(action[0])}</button>`).join('')}</div><div class="actions"><button class="secondary" id="irActionClose">Close</button></div>`);setTimeout(()=>{document.querySelectorAll('[data-ir-action-choice]').forEach(button=>button.onclick=()=>window.closeModal(Number(button.dataset.irActionChoice)));document.querySelector('#irActionClose').onclick=()=>window.closeModal(null);},0);const selected=await prompt;if(Number.isInteger(selected))actions[selected]?.[1]();}
  function simpleDialog(title,fields,submit){window.openModal(`<h2>${esc(title)}</h2>${fields}<div class="actions"><button class="primary" id="irSubmit">Save</button><button class="secondary" id="irCancel">Cancel</button></div>`);setTimeout(()=>{document.querySelector('#irSubmit').onclick=()=>{if(submit()===false)return;window.closeModal(true);};document.querySelector('#irCancel').onclick=()=>window.closeModal(false);},0);}
  function replenishDialog(p){const defs=engine.snapshot().packageDefinitions.filter(d=>d.productId===p.id&&d.active!==false);let fields=`<label>Loose quantity (${unitName(p.baseUnit)})<input id="irLoose" type="number" min="0" step="0.001" value="0"></label>`+ (engine.snapshot().mode==='packaged'?defs.map(d=>`<label>${esc(d.label)} received (whole packages)<input data-package-count="${esc(d.id)}" type="number" min="0" step="1" value="0"></label>`).join(''):'');simpleDialog(`Replenish ${p.name}`,fields,()=>{const packageCounts={};document.querySelectorAll('[data-package-count]').forEach(x=>packageCounts[x.dataset.packageCount]=Number(x.value)||0);const r=engine.replenish(op('receive', 'Stock received'),p.id,{looseQuantity:Number(document.querySelector('#irLoose').value)||0,packageCounts});if(resultToast(r,'Stock replenished'))renderInventory();});}
  function adjustDialog(p){simpleDialog(`Stock adjustment · ${p.name}`,`<p>Current: ${fmt(engine.totalTicks(p.id),p.baseUnit)}</p><label>Actual loose/opened quantity<input id="irActualLoose" type="number" min="0" step="0.001" value="${E.fromTicks(engine.snapshot().balances[p.id].looseTicks)}"></label>${engine.snapshot().mode==='packaged'?engine.snapshot().packageDefinitions.filter(d=>d.productId===p.id).map(d=>`<label>${esc(d.label)} unopened<input data-actual-package="${esc(d.id)}" type="number" min="0" step="1" value="${engine.snapshot().balances[p.id].unopenedCounts[d.id]||0}"></label>`).join(''):''}<label>Reason<input id="irReason" required></label>`,()=>{const packageCounts={};document.querySelectorAll('[data-actual-package]').forEach(x=>packageCounts[x.dataset.actualPackage]=Number(x.value));const r=engine.adjust(op('adjust',document.querySelector('#irReason').value),p.id,{looseQuantity:Number(document.querySelector('#irActualLoose').value),packageCounts});if(resultToast(r,'Stock adjusted'))renderInventory();});}
  function configureDialog(p){const usage=typeof p.consumption==='number'?p.consumption:p.consumption?.usagePerLoad||0;simpleDialog(`Configure ${p.name}`,`<label>Product name<input id="irEditName" value="${esc(p.name)}"></label><label>Category<input id="irEditCategory" value="${esc(p.category)}"></label><label>Approaching Low<input id="irEditApproach" type="number" min="0" step="0.001" value="${E.fromTicks(p.approachingLowTicks)}"></label><label>Low<input id="irEditLow" type="number" min="0" step="0.001" value="${E.fromTicks(p.lowStockTicks)}"></label><label>Usage per load<input id="irEditUsage" type="number" min="0" step="0.001" value="${usage}"></label><label><input id="irEditAuto" type="checkbox" ${p.consumption?.automaticDeduction?'checked':''}> Automatically deduct usage per load</label>`,()=>{const r=engine.updateProduct(op('configure'),p.id,{name:document.querySelector('#irEditName').value,category:document.querySelector('#irEditCategory').value,approachingLowTicks:E.toTicks(document.querySelector('#irEditApproach').value),lowStockTicks:E.toTicks(document.querySelector('#irEditLow').value),consumption:{usagePerLoad:Number(document.querySelector('#irEditUsage').value)||0,automaticDeduction:document.querySelector('#irEditAuto').checked}});if(resultToast(r,'Product updated'))renderInventory();});}
  function openPackageDialog(p){const defs=engine.snapshot().packageDefinitions.filter(d=>d.productId===p.id&&d.active!==false);simpleDialog(`Open packages · ${p.name}`,defs.map(d=>`<label>${esc(d.label)} available ${engine.snapshot().balances[p.id].unopenedCounts[d.id]||0}<input data-open-count="${esc(d.id)}" type="number" min="0" step="1" value="0"></label>`).join('')+'<label>Reason<input id="irOpenReason" value="Manual package opening"></label>',()=>{const selections={};document.querySelectorAll('[data-open-count]').forEach(x=>selections[x.dataset.openCount]=Number(x.value)||0);const r=engine.openPackages(op('package-open',document.querySelector('#irOpenReason').value),p.id,selections);if(resultToast(r,'Package contents transferred to shared opened stock'))renderInventory();});}
  function reconcileDialog(p){const balance=engine.snapshot().balances[p.id],defs=engine.snapshot().packageDefinitions.filter(d=>d.productId===p.id&&d.active!==false);simpleDialog(`Reconcile packaging · ${p.name}`,`<p>Total stock remains ${fmt(engine.totalTicks(p.id),p.baseUnit)}. This only changes physical packaging distribution.</p><label>Shared opened / loose quantity<input id="irReconLoose" type="number" min="0" step="0.001" value="${E.fromTicks(balance.looseTicks)}"></label>${defs.map(d=>`<label>${esc(d.label)} unopened<input data-recon-count="${esc(d.id)}" type="number" min="0" step="1" value="${balance.unopenedCounts[d.id]||0}"></label>`).join('')}<label>Reason *<input id="irReconReason" required></label>`,()=>{const packageCounts={};document.querySelectorAll('[data-recon-count]').forEach(x=>packageCounts[x.dataset.reconCount]=Number(x.value));const r=engine.reconcilePackaging(op('reconcile',document.querySelector('#irReconReason').value),p.id,{looseQuantity:Number(document.querySelector('#irReconLoose').value),packageCounts});if(resultToast(r,'Packaging reconciled; total unchanged'))renderInventory();});}
  function packageDialog(p){const defs=engine.snapshot().packageDefinitions.filter(d=>d.productId===p.id);const html=`<h2>Package sizes · ${esc(p.name)}</h2><p>Package definitions do not change current stock. Existing sizes and movement history are retained.</p><div class="ir-package-definitions">${defs.map(d=>`<div>${esc(d.label)} · ${fmt(d.sizeTicks,p.baseUnit)}${d.active===false?' · archived':''}</div>`).join('')||'<p>No package sizes defined.</p>'}</div><label>Package label<input id="irPackageLabel" maxlength="60" placeholder="e.g. 500 mL bottle"></label><label>Package quantity (${unitName(p.baseUnit)})<input id="irPackageSize" type="number" min="0.001" step="0.001"></label><div class="actions"><button class="primary" id="irPackageSave">Add size</button><button class="secondary" id="irCancel">Close</button></div>`;window.openModal(html);setTimeout(()=>{document.querySelector('#irPackageSave').onclick=()=>{const label=document.querySelector('#irPackageLabel').value.trim(),size=Number(document.querySelector('#irPackageSize').value);if(!label||!(size>0))return window.toast?.('Enter a label and positive package quantity');const id=`package-${crypto.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`}`,r=engine.definePackage(op('package-configure','Package definition added'),p.id,{id,label,size});if(resultToast(r,'Package size added')){window.closeModal(true);renderInventory();}};document.querySelector('#irCancel').onclick=()=>window.closeModal(false);},0);}
  function settingsRender(){const select=document.getElementById('inventoryModeSelect'),auto=document.getElementById('inventoryAutoDeduct'),help=document.getElementById('inventoryModeHelp'),card=document.getElementById('inventoryModeSettings'),hist=document.getElementById('disabledInventoryHistory');if(!select||!engine)return;card.hidden=!permission('inventory.configure');select.value=engine.snapshot().mode;auto.checked=engine.snapshot().automaticDeduction;auto.disabled=!permission('inventory.configure')||select.value==='disabled';if(help)help.textContent=select.value==='disabled'?'Inventory is disabled. Data and Stock History are preserved read-only.':'Inventory mode is independent of order and machine tracking settings.';ensurePolicyControl();select.onchange=()=>{if(!permission('inventory.configure'))return;const r=engine.setMode(op('mode-change'),select.value);if(!resultToast(r,'Inventory mode updated'))select.value=engine.snapshot().mode;applyInventoryModeVisibility();renderInventory();settingsRender();};auto.onchange=()=>{if(!permission('inventory.configure'))return;const r=engine.configure(op('deduction-policy'),{automaticDeduction:auto.checked});if(!resultToast(r,'Automatic deduction setting saved'))auto.checked=engine.snapshot().automaticDeduction;renderInventory();};if(hist){hist.hidden=select.value!=='disabled';if(!hist.hidden)hist.innerHTML=`<h4>Inventory records (read only)</h4>${engine.snapshot().products.map(p=>`<div class="cartrow"><span>${esc(p.name)}</span><b>${fmt(engine.totalTicks(p.id),p.baseUnit)}</b></div>`).join('')}<h4 class="section">Stock History</h4>${renderHistory(engine.snapshot())}<p class="inv-sub">No stock, package, or movement changes are allowed while inventory is disabled.</p>`;}}
  function ensurePolicyControl(){const card=document.getElementById('inventoryModeSettings');if(!card||document.getElementById('irPackagePolicy'))return;const wrap=document.createElement('label');wrap.className='setting-switch';wrap.id='irPackagePolicyWrap';wrap.innerHTML='<span><b>Package opening</b><small>Choose whether the system opens packages automatically or asks the attendant.</small></span><select id="irPackagePolicy"><option value="automatic">Automatic (recommended)</option><option value="attendant">Attendant selects when needed</option></select>';card.append(wrap);const field=wrap.querySelector('select');field.value=engine.snapshot().packageOpeningPolicy;wrap.hidden=engine.snapshot().mode!=='packaged'||!permission('inventory.configure');field.onchange=()=>{if(!permission('inventory.configure'))return;const r=engine.configure(op('package-policy'),{packageOpeningPolicy:field.value});if(!resultToast(r,'Package-opening policy saved'))field.value=engine.snapshot().packageOpeningPolicy;};}
  function applyInventoryModeVisibility(){const mode=engine?.snapshot().mode,nav=document.querySelector('#nav [data-screen="inventory"]'),screen=document.getElementById('inventory');if(nav){nav.hidden=mode==='disabled';nav.style.display=mode==='disabled'?'none':'';}if(mode==='disabled'&&screen?.classList.contains('active'))window.showScreen?.('servicesAdmin');}
  const modeSelect=document.getElementById('inventoryModeSelect');
  if(modeSelect&&!modeSelect.dataset.irEngineBound){modeSelect.dataset.irEngineBound='1';modeSelect.addEventListener('change',event=>{event.stopImmediatePropagation();if(!permission('inventory.configure')){modeSelect.value=engine.snapshot().mode;return;}const result=engine.setMode(op('mode-change'),modeSelect.value);if(!resultToast(result,'Inventory mode updated'))modeSelect.value=engine.snapshot().mode;applyInventoryModeVisibility();renderInventory();settingsRender();},true);}
  const autoSelect=document.getElementById('inventoryAutoDeduct');
  if(autoSelect&&!autoSelect.dataset.irEngineBound){autoSelect.dataset.irEngineBound='1';autoSelect.addEventListener('change',event=>{event.stopImmediatePropagation();if(!permission('inventory.configure')){autoSelect.checked=engine.snapshot().automaticDeduction;return;}const result=engine.configure(op('deduction-policy'),{automaticDeduction:autoSelect.checked});if(!resultToast(result,'Automatic deduction setting saved'))autoSelect.checked=engine.snapshot().automaticDeduction;renderInventory();},true);}
  const previousRenderAll=window.renderAll;
  if(typeof previousRenderAll==='function')window.renderAll=function(...args){const result=previousRenderAll.apply(this,args);settingsRender();applyInventoryModeVisibility();return result;};
  const oldPlan=window.buildInventoryPlan;
  window.buildInventoryPlan=function(load){return oldPlan?oldPlan(load):[];};
  window.lndInventoryEngineV2={engine:()=>engine,model:()=>engine?.snapshot(),migrateLegacyInventory:E.migrateLegacyInventory};
  window.applyInventoryDeduction=function(load,trigger='stage_start'){
    if(!load||!engine)return{status:'pending',error:migrationError};
    if(load.inventoryTrigger&&load.inventoryTrigger!==trigger)return{status:'not-trigger'};
    if(load.inventoryDeduction?.status==='applied')return{status:'applied',duplicate:true};
    if(load.inventoryDeduction?.status==='skipped')return{status:'skipped',duplicate:true};
    const lines=Array.isArray(load.inventoryPlan)&&load.inventoryPlan.length?load.inventoryPlan:window.buildInventoryPlan(load);
    if(!lines.length){load.inventoryDeduction={id:`${load.id}:consumption`,status:'skipped',trigger,at:Date.now()};return{status:'skipped'};}
    const aliases={ml:'mL',g:'g',gram:'g',grams:'g',pc:'pc',pcs:'pc',piece:'pc',pieces:'pc',serving:'serving',servings:'serving'};
    const productsById=new Map(engine.snapshot().products.map(product=>[product.id,product]));
    const incompatible=lines.find(line=>{if(!line.unit)return false;const product=productsById.get(line.productId);const unit=aliases[String(line.unit).toLocaleLowerCase()]||line.unit;return !product||unit!==product.baseUnit;});
    if(incompatible){const product=productsById.get(incompatible.productId);const error=`Consumption unit ${incompatible.unit} does not match ${product?.baseUnit||'a configured product unit'}`;load.inventoryDeduction={id:`${load.id}:consumption`,status:'pending',trigger,plan:structuredClone(lines),lastError:error};return{status:'pending',error};}
    const plan=lines.map(line=>({productId:line.productId,quantity:line.quantity??line.qty}));
    const context={load,trigger,plan};consumptionContext=context;
    let result;
    try{result=engine.consume({operationId:load.inventoryDeduction?.id||`${load.id}:consumption`,actor:actor(),related:{loadId:load.id,transactionId:window.txnForLoad?.(load)?.id},reason:`Load #${load.id} · ${trigger}`},plan);}
    catch(error){result={ok:false,code:'PERSIST_FAILED',message:error.message};}
    finally{consumptionContext=null;}
    if(result.status==='selection-required'){load.inventoryDeduction={id:`${load.id}:consumption`,status:'pending',trigger,plan:structuredClone(lines),selectionRequired:result.deficits};requestPackageSelection(load,trigger,plan,result.deficits);return{status:'pending',missing:result.deficits};}
    if(!result.ok){load.inventoryDeduction={id:`${load.id}:consumption`,status:'pending',trigger,plan:structuredClone(lines),lastError:result.message||result.code};return{status:'pending',error:result.message||result.code,missing:result.code==='INSUFFICIENT_STOCK'?[{productId:result.productId}]:[]};}
    return{status:result.status,duplicate:result.duplicate};
  };
  function requestPackageSelection(load,trigger,plan,deficits){
    if(load.inventoryDeduction?.selectionPromptOpen)return;
    load.inventoryDeduction.selectionPromptOpen=true;
    const html=`<div class="instruction-kicker">INVENTORY PACKAGE OPENING</div><h2>Select package(s) to open</h2><p>Choose only the unopened packages you will physically open. Canceling leaves stock unchanged.</p>${deficits.map(deficit=>{const product=engine.snapshot().products.find(p=>p.id===deficit.productId);return `<fieldset><legend>${esc(product?.name||deficit.productId)} · ${fmt(deficit.needTicks,product?.baseUnit||'')}</legend>${deficit.packages.map(pack=>{const definition=engine.snapshot().packageDefinitions.find(p=>p.id===pack.id);return `<label>${esc(definition?.label||pack.id)} · ${pack.count} available<input data-open-select="${esc(deficit.productId)}" data-package="${esc(pack.id)}" type="number" min="0" max="${pack.count}" step="1" value="0"></label>`}).join('')}</fieldset>`}).join('')}<div class="actions"><button class="primary" id="irSelectOpenConfirm">Open selected</button><button class="secondary" id="irSelectOpenCancel">Cancel</button></div>`;
    window.openModal(html);
    setTimeout(()=>{document.querySelector('#irSelectOpenCancel').onclick=()=>{load.inventoryDeduction.selectionPromptOpen=false;window.closeModal(null);};document.querySelector('#irSelectOpenConfirm').onclick=()=>{const selections={};document.querySelectorAll('[data-open-select]').forEach(input=>{const productId=input.dataset.openSelect;selections[productId]=selections[productId]||{};selections[productId][input.dataset.package]=Number(input.value)||0;});consumptionContext={load,trigger,plan:plan.map(line=>({productId:line.productId,quantity:E.fromTicks(E.toTicks(line.quantity??line.qty))}))};let result;try{result=engine.consume({operationId:load.inventoryDeduction.id,actor:actor(),related:{loadId:load.id,transactionId:window.txnForLoad?.(load)?.id},reason:`Load #${load.id} · ${trigger}`},plan,selections);}finally{consumptionContext=null;}load.inventoryDeduction.selectionPromptOpen=false;if(result.ok){window.closeModal(true);window.toast?.('Packages opened and stock consumption recorded. Repeat the stage action to start.');window.renderAll?.();}else window.toast?.(result.message||'Select enough available packages.');};},0);
  }
  const baseStage=window.__lndInventoryBaseStartStage,baseAssign=window.__lndInventoryBaseAssignMachine;
  function restoreStage(load,before){for(const key of ['machine','activeCycle','nextCycle','stage','startedAt','queuedAt','priority']){if(before[key]===undefined)delete load[key];else load[key]=before[key];}}
  if(typeof baseStage==='function')window.startStageWithoutMachine=function(load,prefix,silent=false){
    if(prefix!=='W'||load?.inventoryTrigger==='confirm_order')return baseStage(load,prefix,silent);
    if((window.availableStageSlots?.(prefix)||0)<=0)return baseStage(load,prefix,silent);
    const before={machine:load.machine,activeCycle:load.activeCycle,nextCycle:load.nextCycle,stage:load.stage,startedAt:load.startedAt,queuedAt:load.queuedAt,priority:load.priority};
    const started=baseStage(load,prefix,true);if(!started)return false;
    const deduction=window.applyInventoryDeduction(load,'stage_start');
    if(deduction.status==='pending'){restoreStage(load,before);window.save?.();return false;}
    window.save?.();if(!silent)window.toast?.(`✓ Load #${load.id} wash started`);return true;
  };
  if(typeof baseAssign==='function')window.assignMachine=function(load,machine,silent=false){
    if(!String(machine).startsWith('W')||load?.inventoryTrigger==='confirm_order'){baseAssign(load,machine,silent);return true;}
    const before={machine:load.machine,activeCycle:load.activeCycle,nextCycle:load.nextCycle,stage:load.stage,startedAt:load.startedAt,queuedAt:load.queuedAt,priority:load.priority};
    baseAssign(load,machine,true);
    const deduction=window.applyInventoryDeduction(load,'stage_start');
    if(deduction.status==='pending'){restoreStage(load,before);window.save?.();return false;}
    window.save?.();if(!silent)window.toast?.(`✓ Load #${load.id} assigned to ${machine} — load into ${machine}`);return true;
  };
  window.reconcileInventoryPlan=function(load,desired=window.buildInventoryPlan?.(load)||[]){
    const marker=load?.inventoryDeduction;if(!load)return false;if(!marker||marker.status!=='applied'){load.inventoryPlan=structuredClone(desired);if(marker?.status==='pending'){marker.plan=structuredClone(desired);marker.pendingAdjustments=null;marker.pendingPlan=null;}window.save?.();return true;}
    const actual=new Map();for(const line of marker.deductedPlan||marker.plan||[])actual.set(line.productId,(actual.get(line.productId)||0)+Number((line.qty??line.quantity)??0));
    const wanted=new Map();for(const line of desired||[])wanted.set(line.productId,(wanted.get(line.productId)||0)+Number((line.qty??line.quantity)??0));
    const add=[];for(const [productId,quantity] of wanted){const diff=quantity-(actual.get(productId)||0);if(diff>1e-9)add.push({productId,quantity:diff});}
    if(!add.length){marker.plan=structuredClone(desired);if([...actual].some(([productId,q])=>q>(wanted.get(productId)||0)))window.audit?.('INVENTORY_AMENDMENT_RETAINED_USED_STOCK','load',load.id,'Reduced intended usage; already deducted stock was retained');return true;}
    const ticks=add.map(x=>({productId:x.productId,quantityTicks:E.toTicks(x.quantity)}));if(ticks.some(x=>!Number.isSafeInteger(x.quantityTicks))){window.toast?.('Amended stock quantity has unsupported precision');return false;}
    const operationId=`${load.id}:amend:${ticks.map(x=>`${x.productId}-${x.quantityTicks}`).sort().join('|')}`;
    consumptionContext={load,trigger:'amendment',plan:add,amendment:true,desired:structuredClone(desired)};
    let result;try{result=engine.consume({operationId,actor:actor(),related:{loadId:load.id,transactionId:window.txnForLoad?.(load)?.id},reason:`Amended consumables · Load #${load.id}`},ticks);}catch(error){result={ok:false,message:error.message};}finally{consumptionContext=null;}
    if(!result.ok){marker.pendingAdjustments=add;marker.pendingPlan=structuredClone(desired);window.toast?.(result.message||'Additional stock is required before this amendment can be completed');return false;}
    return true;
  };
  const previousCancel=window.cancelTransaction;
  window.cancelTransaction=async function(transaction){
    if(!transaction||!state.transactions.includes(transaction))return window.toast?.('Transaction is no longer active');
    const loads=(transaction.loads||[]).filter(load=>load.inventoryDeduction?.status==='applied');
    if(!loads.length)return previousCancel?.(transaction);
    if(!window.hasPermission?.('transactions.cancel'))return window.toast?.('Transaction cancellation permission required');
    const prompt=window.openModal(`<div class="instruction-kicker">CANCEL TRANSACTION</div><h2>Cancel #${esc(transaction.id)}?</h2><p>Payment is non-refundable. Record whether supplies were physically used.</p><fieldset><legend>Consumables</legend><label><input type="radio" name="irCancelStock" value="used" checked> Used — retain deduction</label><label><input type="radio" name="irCancelStock" value="unused"> Unused — return stock</label></fieldset><label>Reason *<input id="irCancelReason" required></label><label>Approver passcode<input id="irCancelPin" type="password" inputmode="numeric"></label><div class="actions"><button class="primary danger" id="irCancelConfirm">Approve Cancellation</button><button class="secondary" id="irCancelKeep">Keep Order</button></div>`);
    setTimeout(()=>{document.querySelector('#irCancelConfirm').onclick=()=>window.closeModal({reason:document.querySelector('#irCancelReason').value.trim(),pin:document.querySelector('#irCancelPin').value,unused:document.querySelector('[name="irCancelStock"]:checked')?.value==='unused'});document.querySelector('#irCancelKeep').onclick=()=>window.closeModal(null);},0);
    const choice=await prompt;if(!choice)return;
    if(!choice.reason)return window.toast?.('Cancellation reason is required');
    if(!(await window.validateApprovalPin?.(choice.pin)))return window.toast?.('Cancellation not approved');
    const before=structuredClone(state);
    try{
      if(choice.unused){
        const sources=loads.map(load=>({originId:load.inventoryDeduction.id||`${load.id}:consumption`,plan:(load.inventoryDeduction.deductedPlan||load.inventoryDeduction.plan||[]).map(line=>({productId:line.productId,qty:line.qty??line.quantity}))}));
        cancellationContext={transaction,loads,reason:choice.reason};
        const result=engine.returnConsumptionPlans(op('cancel-return',choice.reason),sources);
        cancellationContext=null;
        if(!result.ok)throw new Error(result.message||result.code);
      }else{
        const at=Date.now();
        window.audit?.('TRANSACTION_CANCELLED','transaction',transaction.id,`Transaction #${transaction.id} cancelled · non-refundable`,choice.reason);
        window.audit?.('ORDER_RELEASED','transaction',transaction.id,`Order #${transaction.id} released`);
        state.history.push({id:transaction.id,customer:transaction.customer,total:window.chargeTotal?.(transaction)??transaction.total,payment:(transaction.payments||[]).map(p=>p.method).join(' + '),loadCount:(transaction.loads||[]).length,status:'Cancelled',createdAt:window.txnStartedAt?.(transaction)??transaction.createdAt,releasedAt:at,durationMin:Math.max(0,Math.floor((at-(transaction.createdAt||at))/60000)),reportSnapshot:structuredClone(transaction)});
        state.transactions=state.transactions.filter(item=>item!==transaction);
        localStorage.setItem('lndPublicDemo',JSON.stringify(state));
      }
      window.renderTransactions?.();window.renderAll?.();window.toast?.(`Transaction #${transaction.id} cancelled · no refund`);
    }catch(error){cancellationContext=null;state=before;window.renderAll?.();window.toast?.(`Cancellation was not saved; no stock was returned. ${error.message}`);}
  };
  window.renderInventory=renderInventory;
  const style=document.createElement('style');style.textContent=`
    #inventory{height:calc(100dvh - 72px);min-height:0;overflow:hidden;display:flex;flex-direction:column}
    #inventory:not(.active){display:none!important}#inventory.active{display:flex!important}
    #inventoryRedesignRoot{display:flex;flex-direction:column;min-height:0;flex:1;gap:6px}
    .ir-heading{display:flex;align-items:center;justify-content:space-between;min-height:34px}.ir-heading h2{margin:0;font-size:21px}
    .ir-heading button{min-height:38px;padding:6px 10px}
    .ir-counts,.ir-toolbar,.ir-tabs{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
    .ir-counts button,.ir-toolbar button,.ir-tabs button{min-height:34px;padding:5px 9px}.ir-presentation-wrap{position:relative}.ir-presentation-menu{position:absolute;z-index:5;right:0;top:calc(100% + 4px);min-width:185px;padding:6px;background:#fff;border:1px solid #ccd9e1;border-radius:8px;box-shadow:0 5px 18px #173c5426}.ir-presentation-menu[hidden]{display:none}.ir-presentation-menu>b{display:block;padding:5px 8px;font-size:11px;color:#60727f}.ir-presentation-menu button{display:block;width:100%;text-align:left;background:#fff;border:0;border-radius:5px;min-height:36px}.ir-presentation-menu button:hover,.ir-presentation-menu button[aria-checked=true]{background:#e9f5fc}
    .ir-counts button.selected,.ir-tabs button.active{background:#e8f5ff;border-color:#82bee2;color:#075b89}
    .ir-toolbar input{min-width:160px;flex:1;min-height:36px}.ir-toolbar select{max-width:175px;min-height:36px}
    .ir-list-scroll{min-height:0;flex:1;overflow:auto;overscroll-behavior:contain;border:1px solid #d4dfe6;border-radius:8px;background:white}
    .ir-table-head,.ir-row{display:grid;grid-template-columns:22px minmax(170px,1.5fr) minmax(160px,1.3fr) minmax(110px,.8fr) minmax(110px,.8fr) 38px;gap:8px;align-items:center}
    .ir-table-head{position:sticky;top:0;z-index:1;padding:6px 8px;background:#f3f7fa;font-size:11px;font-weight:750;color:#425563}
    .ir-product{border-top:1px solid #e6edf1}.ir-row{min-height:50px;padding:5px 8px}.ir-expand,.ir-overflow{width:34px;height:34px;min-width:34px;padding:0}.ir-name{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:2px 6px;min-width:0}.ir-name>b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ir-name small{font-size:11px;color:#627482}.ir-status{font-size:10px;text-transform:capitalize;border-radius:12px;padding:3px 6px;background:#e8f6ed;color:#236642;white-space:nowrap}.ir-status.approaching-low{background:#fff4d9;color:#765300}.ir-status.low,.ir-status.out-of-stock{background:#fde9e9;color:#92262b}.ir-packages,.ir-opened{font-size:12px;color:#435563}.ir-total{font-size:14px;white-space:nowrap}.ir-breakdown{margin:0 45px 6px 38px;padding:5px 9px;background:#f7fafc;border-left:2px solid #9dc8df}.ir-breakdown-row{display:grid;grid-template-columns:1fr 100px 100px;gap:8px;padding:3px 0;font-size:12px}.ir-breakdown-row>*:last-child{text-align:right}.ir-breakdown>small{color:#657784}.ir-empty{padding:15px}
    .ir-history-tools{position:sticky;top:0;background:#f5f8fa;padding:7px;display:flex;gap:6px}.ir-history-list{padding:0 8px}.ir-movement{display:grid;grid-template-columns:160px minmax(120px,1fr) 150px 100px minmax(120px,1fr) 120px;gap:7px;padding:7px 0;border-bottom:1px solid #e6edf1;font-size:12px;align-items:center}.ir-movement[hidden]{display:none}.ir-action-menu{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.ir-action-menu button{min-height:42px}.ir-package-definitions{max-height:150px;overflow:auto;background:#f6f9fb;padding:6px 9px;border-radius:7px}.ir-package-definitions>div{padding:4px 0;border-bottom:1px solid #e4ebef}
    @media(max-width:760px){#inventory{height:auto;min-height:calc(100dvh - 72px);overflow:visible}.ir-table-head{display:none}.ir-row{grid-template-columns:30px minmax(0,1fr) auto 34px;gap:5px}.ir-name{grid-column:2;grid-row:1}.ir-packages{grid-column:2;grid-row:2}.ir-opened{grid-column:3;grid-row:1}.ir-total{grid-column:3;grid-row:2}.ir-overflow{grid-column:4;grid-row:1/3}.ir-movement{grid-template-columns:1fr auto}.ir-movement>*:nth-child(n+3){grid-column:1/-1}.ir-toolbar select{max-width:100%}}
    @media(max-height:520px) and (orientation:landscape){.ir-counts button,.ir-toolbar button,.ir-tabs button{min-height:30px}.ir-row{min-height:42px}.ir-heading h2{font-size:18px}}
  `;document.head.append(style);
  const select=document.getElementById('inventoryModeSelect');if(select)select.onchange=null;
  settingsRender();applyInventoryModeVisibility();
  document.addEventListener('click',event=>{const target=event.target.closest('[data-screen="inventory"]');if(target)queueMicrotask(renderInventory);});
})();
