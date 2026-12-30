/* G02 consumable editor. Presentation reads the existing pricing and stock plan APIs. */
(() => {
  'use strict';
  const previousManage = window.manageServiceLoadSupplies;
  const appState = () => typeof state !== 'undefined' ? state : window.state;
  const appCart = () => typeof cart !== 'undefined' ? cart : window.cart;
  const appOptions = () => typeof cartOptions !== 'undefined' ? cartOptions : window.cartOptions;
  const h = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const money = value => typeof window.peso === 'function' ? window.peso(Number(value) || 0) : '₱' + (Number(value) || 0).toFixed(2);
  const label = kind => kind === 'detergent' ? 'Detergent' : 'Fabcon';
  const helpers = () => window.LNDConsumablePricingUiHelpers;
  const productList = kind => {
    const engine = window.lndInventoryEngineV2?.engine?.();
    const model = engine?.snapshot?.();
    if (Array.isArray(model?.products)) {
      const category = value => {
        const key = String(value?.category ?? value?.categoryLabel ?? value?.type ?? '').trim().toLocaleLowerCase();
        return key === 'detergent' ? 'detergent' : ['fabcon', 'fabric conditioner', 'fabric softener'].includes(key) ? 'fabcon' : '';
      };
      return model.products.filter(item => item.active !== false && item.archived !== true && category(item) === kind);
    }
    if (appState()?.inventoryCore?.modelVersion === 2) return [];
    return window.supplyItems?.(kind) || [];
  };
  const validSelection = (kind, value) => ['customer', 'none'].includes(value) || productList(kind).some(item => String(item.id) === String(value === 'shop' ? defaultProduct(kind) : value));
  const defaultProduct = kind => kind === 'detergent' ? appState()?.inventory?.defaults?.detergent : appState()?.inventory?.defaults?.fabcon;
  const productName = (kind, value) => {
    if (value === 'customer') return 'Customer provided';
    if (value === 'none') return 'None';
    const id = value === 'shop' ? defaultProduct(kind) : value;
    return productList(kind).find(item => String(item.id) === String(id))?.name || 'Shop product';
  };
  const shopSelection = (kind, value) => !!helpers()?.isShopSelection(value, kind);
  const refsForService = (serviceId, count) => {
    const service = (appState()?.catalog || []).find(item => item.id === serviceId);
    if (!service) return [];
    window.ensureCartOptions?.(serviceId, count);
    const rows = appOptions()?.[serviceId] || [];
    const needs = window.serviceSupplyNeeds?.(service) || {};
    return Array.from({length: count}, (_, index) => ({serviceId, index, service, option: rows[index], needs, label: service.name + ' · Load ' + (index + 1)}));
  };
  const allowedNonShop = ref => ref.serviceId !== 'full' || ref.option.__autoFullFromRegular === true;

  function renderSourceOptions(ref, kind) {
    const current = ref.option[kind] || 'none';
    const selected = current === 'shop' ? defaultProduct(kind) : current;
    const alt = allowedNonShop(ref)
      ? '<option value="customer" ' + (current === 'customer' ? 'selected' : '') + '>Customer provided</option><option value="none" ' + (current === 'none' ? 'selected' : '') + '>None</option>'
      : '';
    const products = productList(kind);
    const unavailable = validSelection(kind, current) && (allowedNonShop(ref) || !['customer', 'none'].includes(current)) ? '' : '<option value="' + h(selected) + '" selected disabled>Unavailable saved selection — choose an allowed replacement</option>';
    return alt + unavailable + products.map(item => '<option value="' + h(item.id) + '" ' + (String(item.id) === String(selected) ? 'selected' : '') + '>' + h(item.name) + (String(item.id) === String(defaultProduct(kind)) ? ' · Default' : '') + '</option>').join('');
  }

  function renderSupply(ref, kind) {
    const current = ref.option[kind] || 'none', product = current === 'shop' ? defaultProduct(kind) : current;
    const isShop = shopSelection(kind, product), addon = helpers()?.loadAddon(kind);
    const paid = isShop && addon ? Math.max(0, Math.floor(Number(ref.option[kind + 'PaidServings']) || 0)) : 0;
    const free = isShop ? Math.max(0, Number(ref.option[kind + 'ComplimentaryMl']) || 0) : 0;
    const role = window.currentUser?.()?.role || 'attendant';
    const noAddonText = role === 'owner' || role === 'sysadmin'
      ? 'Paid extras are unavailable because no active Load Add-on is configured for this supply. Configure a linked Load Add-on in Services to offer paid extras.'
      : 'Paid extras are unavailable for this supply. Ask a manager if the paid option is needed.';
    const paidControl = addon
      ? '<div class="cp-paid" data-cp-paid-group="' + kind + '" data-cp-index="' + ref.index + '" ' + (isShop ? '' : 'hidden') + '><label>Paid extra servings · ' + h(addon.name) + ' · <span data-cp-serving-size="' + kind + '" data-cp-index="' + ref.index + '">' + h(refProductExtra(kind, product)) + '</span> mL / serving · ' + money(addon.price) + '</label><div class="cp-stepper"><button type="button" data-cp-step="-1" data-cp-kind="' + kind + '" data-cp-index="' + ref.index + '" aria-label="Remove one paid serving">−</button><input type="number" inputmode="numeric" min="0" step="1" value="' + paid + '" data-cp-paid="' + kind + '" data-cp-index="' + ref.index + '" aria-label="Paid ' + kind + ' servings"><button type="button" data-cp-step="1" data-cp-kind="' + kind + '" data-cp-index="' + ref.index + '" aria-label="Add one paid serving">+</button></div></div>'
      : '<p class="cp-unavailable" data-cp-unavailable="' + kind + '" data-cp-index="' + ref.index + '" ' + (isShop ? '' : 'hidden') + '>' + h(noAddonText) + '</p>';
    return '<section class="cp-consumable" data-cp-supply="' + kind + '"><h4>' + label(kind) + '</h4><label class="cp-product-label">Choose ' + label(kind).toLowerCase() + '<select data-cp-source="' + kind + '" data-cp-index="' + ref.index + '" aria-label="' + label(kind) + ' for ' + h(ref.label) + '">' + renderSourceOptions(ref, kind) + '</select></label>'
      + (ref.serviceId === 'full' && !allowedNonShop(ref) ? '<small class="cp-required">Required shop supply for Full Service.</small>' : '')
      + paidControl + '<details class="cp-free-extra" data-cp-free-section="' + kind + '" data-cp-index="' + ref.index + '"><summary>Free extra amount (mL)' + (free > 0 ? '<span class="cp-free-saved">Saved: ' + free + ' mL</span>' : '') + '</summary><label class="cp-free">Amount (mL)<input type="number" inputmode="decimal" min="0" step="1" value="' + free + '" data-cp-complimentary="' + kind + '" data-cp-index="' + ref.index + '" aria-label="Free extra ' + label(kind).toLowerCase() + ' in milliliters" ' + (isShop ? '' : 'disabled') + '></label></details>'
      + '<div class="cp-line-summary" data-cp-line-summary="' + kind + '" data-cp-index="' + ref.index + '" aria-live="polite"></div></section>';
  }

  function refProductExtra(kind, productId) {
    const line = helpers()?.lineFor({[kind]: productId}, kind);
    const n = Number(line?.extraServingQuantity);
    if (Number.isFinite(n) && n >= 0) return n;
    const item = productList(kind).find(value => String(value.id) === String(productId));
    const configured = Number(item?.consumption?.extraServingQuantity ?? item?.extraServingQuantity);
    return Number.isFinite(configured) && configured >= 0 ? configured : (kind === 'detergent' ? 40 : 20);
  }

  function draftFor(box, ref) {
    const draft = {...ref.option};
    for (const kind of ['detergent', 'fabcon']) {
      const select = box.querySelector('[data-cp-source="' + kind + '"][data-cp-index="' + ref.index + '"]');
      if (!select) continue;
      draft[kind] = select.value;
      draft[kind + 'PaidServings'] = Number(box.querySelector('[data-cp-paid="' + kind + '"][data-cp-index="' + ref.index + '"]')?.value) || 0;
      draft[kind + 'ComplimentaryMl'] = Number(box.querySelector('[data-cp-complimentary="' + kind + '"][data-cp-index="' + ref.index + '"]')?.value) || 0;
    }
    return draft;
  }

  function refresh(box, refs) {
    for (const ref of refs) {
      const draft = draftFor(box, ref), lines = [];
      for (const kind of ['detergent', 'fabcon']) {
        if (!ref.needs[kind]) continue;
        const value = draft[kind], isShop = shopSelection(kind, value), addon = helpers()?.loadAddon(kind);
        const paid = box.querySelector('[data-cp-paid="' + kind + '"][data-cp-index="' + ref.index + '"]');
        const free = box.querySelector('[data-cp-complimentary="' + kind + '"][data-cp-index="' + ref.index + '"]');
        const group = box.querySelector('[data-cp-paid-group="' + kind + '"][data-cp-index="' + ref.index + '"]');
        const warning = box.querySelector('[data-cp-unavailable="' + kind + '"][data-cp-index="' + ref.index + '"]');
        if (group) group.hidden = !isShop;
        if (warning) warning.hidden = !(isShop && !addon);
        if (free) free.disabled = !isShop;
        if (!isShop) { if (paid) paid.value = '0'; if (free) free.value = '0'; draft[kind + 'PaidServings'] = 0; draft[kind + 'ComplimentaryMl'] = 0; }
        const line = helpers().lineFor(draft, kind); lines.push(line);
        const servingSize = box.querySelector('[data-cp-serving-size="' + kind + '"][data-cp-index="' + ref.index + '"]');
        if (servingSize) servingSize.textContent = String(line.extraServingQuantity);
        const freeSection = box.querySelector('[data-cp-free-section="' + kind + '"][data-cp-index="' + ref.index + '"]');
        if (freeSection) {
          const saved = freeSection.querySelector('.cp-free-saved');
          if (line.complimentaryExtraQuantity > 0) {
            if (!saved) freeSection.querySelector('summary')?.insertAdjacentHTML('beforeend', '<span class="cp-free-saved"></span>');
            freeSection.querySelector('.cp-free-saved').textContent = 'Saved: ' + line.complimentaryExtraQuantity + ' mL';
          } else saved?.remove();
        }
        const summary = box.querySelector('[data-cp-line-summary="' + kind + '"][data-cp-index="' + ref.index + '"]');
        if (!summary) continue;
        const parts = [];
        if (line.source === 'shop') { parts.push('Initial ' + line.initialQuantity + ' mL'); if (line.paidExtraQuantity) parts.push('Paid extra ' + line.paidExtraQuantity + ' mL'); if (line.complimentaryExtraQuantity) parts.push('Free extra ' + line.complimentaryExtraQuantity + ' mL'); }
        summary.innerHTML = line.invalidSelection
          ? '<div role="alert"><b>Unavailable saved product.</b> Choose an active product or an explicit allowed alternative; this selection cannot be saved as None.</div>'
          : '<div><b>Stock to use:</b> ' + (line.source === 'shop' ? h(parts.join(' + ') + ' = ' + line.actualQuantity + ' mL') : 'No shop stock (' + (line.source === 'customer' ? 'customer provided' : 'none') + ').') + '</div><div><b>Additional charge:</b> ' + money(line.premiumSurchargePerLoad + line.paidExtraCharge) + '</div>';
      }
      const shopLines = lines.filter(line => line.source === 'shop');
      const save = box.querySelector('#cpSave');
      if (save) save.disabled = lines.some(line => line.invalidSelection);
      const validation = box.querySelector('#cpValidation');
      if (validation && !validation.hidden && lines.every(line => !line.invalidSelection)) validation.hidden = true;
      const charges = lines.reduce((sum, line) => sum + line.premiumSurchargePerLoad + line.paidExtraCharge, 0);
      const automaticFull = ref.serviceId === 'regular' && shopLines.length === 2 && !helpers().serviceConfigurationError();
      const effectiveId = automaticFull ? 'full' : ref.serviceId;
      const service = (appState()?.catalog || []).find(item => item.id === effectiveId);
      const initialCharge = effectiveId === 'full' ? 0 : shopLines.length * 15;
      const estimated = Number(service?.price || 0) + initialCharge + charges;
      const stock = shopLines.reduce((sum, line) => sum + line.actualQuantity, 0);
      const total = box.querySelector('[data-cp-load-summary="' + ref.index + '"]');
      if (total) {
        const savings = Number((appState()?.catalog || []).find(item => item.id === 'regular')?.price || 0) + 30 - Number((appState()?.catalog || []).find(item => item.id === 'full')?.price || 0);
        total.innerHTML = '<div class="cp-summary-pair"><span>Stock to use</span><b>' + h(stock + ' mL') + '</b></div><div class="cp-summary-pair"><span>Additional charges</span><b>' + money(charges) + '</b></div><div class="cp-summary-pair"><span>Estimated load price</span><b>' + money(estimated) + '</b></div>' + (automaticFull ? '<div class="cp-auto-full">Full Service will apply automatically · saves ' + money(savings) + ' before premium and paid extras.</div>' : '');
      }
    }
  }

  async function editRefs(refs, serviceName) {
    if (!refs.length) return false;
    const multi = refs.length > 1;
    const rows = refs.map(ref => '<article class="cp-load" data-cp-load="' + ref.index + '" data-cp-service="' + h(ref.serviceId) + '"><h3>' + h(ref.label) + '</h3><div class="cp-supply-grid">' + ['detergent', 'fabcon'].filter(kind => ref.needs[kind]).map(kind => renderSupply(ref, kind)).join('') + '</div><div class="cp-load-summary" data-cp-load-summary="' + ref.index + '" aria-live="polite"></div></article>').join('');
    const apply = multi ? '<div class="cp-apply"><p>Set the first load’s supply choices, then copy them to this service’s eligible loads. Paid and free extras stay per load.</p><button type="button" class="secondary" id="cpApplyAll">Apply first load choices to all ' + refs.length + ' loads</button><span id="cpApplyStatus" role="status" aria-live="polite"></span></div>' : '';
    const pending = window.openLndDialog({
      variant: 'operational', context: serviceName + ' · ' + refs.length + ' ' + (refs.length === 1 ? 'load' : 'loads'), title: 'Choose supplies',
      description: 'Choose products and extra amounts for each load.',
      contentHtml: '<p class="cp-instructions">Shop products use recorded stock. Paid extras add to the price. Free extras use more stock at no additional charge.</p>' + apply + '<div class="cp-load-list">' + rows + '</div><div id="cpValidation" class="cp-validation" role="alert" hidden></div>',
      actionsHtml: '<div class="actions"><button type="button" class="secondary" id="cpCancel">Cancel</button><button type="button" class="primary" id="cpSave">Save load choices</button></div>',
      initialFocus: '[data-cp-source]'
    });
    const box = document.getElementById('genericModalBox'), update = () => refresh(box, refs);
    box.querySelectorAll('[data-cp-source]').forEach(el => el.addEventListener('change', update));
    box.querySelectorAll('[data-cp-paid],[data-cp-complimentary]').forEach(el => el.addEventListener('input', () => { box.querySelector('#cpValidation').hidden = true; update(); }));
    box.querySelectorAll('[data-cp-step]').forEach(button => button.addEventListener('click', () => {
      const input = box.querySelector('[data-cp-paid="' + button.dataset.cpKind + '"][data-cp-index="' + button.dataset.cpIndex + '"]');
      if (input) { input.value = String(Math.max(0, (Number(input.value) || 0) + Number(button.dataset.cpStep))); input.dispatchEvent(new Event('input', {bubbles: true})); }
    }));
    box.querySelector('#cpApplyAll')?.addEventListener('click', () => {
      const first = refs[0];
      for (const ref of refs) {
        for (const kind of ['detergent', 'fabcon']) {
          if (!ref.needs[kind]) continue;
          const from = box.querySelector('[data-cp-source="' + kind + '"][data-cp-index="' + first.index + '"]');
          const to = box.querySelector('[data-cp-source="' + kind + '"][data-cp-index="' + ref.index + '"]');
          if (from && to && [...to.options].some(option => option.value === from.value)) to.value = from.value;
        }
      }
      box.querySelector('#cpApplyStatus').textContent = 'Available supply choices copied to all ' + refs.length + ' loads.'; update();
    });
    box.querySelector('#cpSave').addEventListener('click', () => {
      const controls = [...box.querySelectorAll('[data-cp-paid],[data-cp-complimentary]')];
      const invalid = controls.filter(input => input.validity.badInput || Number(input.value || 0) < 0 || (input.matches('[data-cp-paid]') && !Number.isSafeInteger(Number(input.value || 0))));
      const note = box.querySelector('#cpValidation');
      if (invalid.length) { note.hidden = false; note.textContent = 'Use non-negative whole paid serving counts and non-negative free extra mL.'; controls.forEach(input => input.setAttribute('aria-invalid', String(invalid.includes(input)))); invalid[0].focus(); return; }
      const drafts = refs.map(ref => draftFor(box, ref));
      for (let i = 0; i < refs.length; i++) for (const kind of ['detergent', 'fabcon']) if (refs[i].needs[kind] && !validSelection(kind, drafts[i][kind])) {
        note.hidden = false; note.textContent = `The saved ${kind === 'detergent' ? 'detergent' : 'fabcon'} selection for ${refs[i].label} is unavailable. Choose an active product or an explicit allowed alternative.`;
        box.querySelector('[data-cp-source="' + kind + '"][data-cp-index="' + refs[i].index + '"]')?.focus(); return;
      }
      for (let i = 0; i < refs.length; i++) if (refs[i].serviceId === 'full' && !refs[i].option.__autoFullFromRegular && (!shopSelection('detergent', drafts[i].detergent) || !shopSelection('fabcon', drafts[i].fabcon))) {
        note.hidden = false; note.textContent = 'Full Service requires shop-provided detergent and fabcon. Choose both products or change the service to Regular.'; return;
      }
      refs.forEach((ref, index) => Object.assign(ref.option, drafts[index]));
      window.closeModal(true);
    });
    box.querySelector('#cpCancel').addEventListener('click', () => window.closeModal(null));
    update();
    const saved = await pending;
    if (!saved) return false;
    // Values were applied only after validation; the pricing engine owns conversion and snapshots.
    window.renderCart?.();
    return true;
  }

  window.manageServiceLoadSupplies = async function (serviceId, countOverride) {
    const service = (appState()?.catalog || []).find(item => item.id === serviceId);
    const count = Number(countOverride || appCart()?.[serviceId] || 0);
    if (!service || !count) return previousManage?.(serviceId, countOverride);
    const refs = refsForService(serviceId, count);
    return editRefs(refs, service.name);
  };

  const editAll = document.getElementById('modifyOrderSupplies');
  if (editAll) editAll.onclick = async () => {
    window.LNDConsumablePricingUiHelpers && window.calculateConsumableOrderPricing?.();
    for (const id of Object.keys(appCart() || {}).filter(key => Number(appCart()[key]) > 0 && window.serviceUsesSupplies?.((appState()?.catalog || []).find(item => item.id === key)))) {
      if (await window.manageServiceLoadSupplies(id) === false) break;
    }
  };
})();
