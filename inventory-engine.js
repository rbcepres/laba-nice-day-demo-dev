/* LND Classic inventory accounting core. Framework-free and usable in Node tests. */
(function attachInventoryEngine(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LNDInventoryEngine = api;
})(typeof globalThis === 'undefined' ? this : globalThis, function inventoryEngineFactory() {
  'use strict';

  const MODES = new Set(['disabled', 'basic', 'packaged']);
  const UNITS = new Set(['mL', 'g', 'pc', 'serving']);
  const SCALE = 1000;
  const clone = value => structuredClone(value);
  const resultError = (code, message, extra = {}) => ({ ok: false, code, message, ...extra });
  const normalizeName = value => String(value || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();

  function toTicks(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || !Number.isSafeInteger(Math.round(n * SCALE))) return null;
    const ticks = Math.round(n * SCALE);
    return Math.abs(ticks / SCALE - n) < 1e-8 ? ticks : null;
  }
  function fromTicks(ticks) {
    return ticks / SCALE;
  }
  function emptyInventory({ mode = 'basic', automaticDeduction = true, packageOpeningPolicy = 'automatic' } = {}) {
    if (!MODES.has(mode)) throw new TypeError(`Unsupported inventory mode: ${mode}`);
    return {
      modelVersion: 1,
      mode,
      automaticDeduction: automaticDeduction !== false,
      configurationNeedsSetup: false,
      packageOpeningPolicy: packageOpeningPolicy === 'attendant' ? 'attendant' : 'automatic',
      products: [],
      packageDefinitions: [],
      balances: {},
      movements: [],
      legacyMovements: [],
      operations: {},
      returnedConsumptions: {}
    };
  }

  function totalTicks(data, productId) {
    const balance = data.balances[productId];
    if (!balance) return null;
    let total = balance.looseTicks;
    for (const definition of data.packageDefinitions) {
      if (definition.productId !== productId) continue;
      total += definition.sizeTicks * (balance.unopenedCounts[definition.id] || 0);
    }
    return total;
  }

  function validateInventory(data) {
    if (!data || data.modelVersion !== 1 || !MODES.has(data.mode)) return 'Inventory model or mode is invalid';
    const productIds = new Set();
    for (const product of data.products) {
      if (!product.id || productIds.has(String(product.id))) return `Duplicate or missing product ID: ${product.id || '(empty)'}`;
      productIds.add(String(product.id));
      if (!UNITS.has(product.baseUnit)) return `Unsupported base unit for ${product.id}`;
      if (!Number.isSafeInteger(product.approachingLowTicks) || !Number.isSafeInteger(product.lowStockTicks)
        || product.approachingLowTicks < 0 || product.lowStockTicks < 0) return `Invalid threshold for ${product.id}`;
      if (product.approachingLowTicks < product.lowStockTicks) return `Approaching-low threshold is below low threshold for ${product.id}`;
    }
    const packageIds = new Set();
    for (const definition of data.packageDefinitions) {
      if (!definition.id || packageIds.has(String(definition.id))) return `Duplicate or missing package ID: ${definition.id || '(empty)'}`;
      packageIds.add(String(definition.id));
      if (!productIds.has(String(definition.productId))) return `Package ${definition.id} has no product`;
      if (!Number.isSafeInteger(definition.sizeTicks) || definition.sizeTicks <= 0) return `Invalid package size for ${definition.id}`;
    }
    for (const product of data.products) {
      const balance = data.balances[product.id];
      if (!balance || !Number.isSafeInteger(balance.looseTicks) || balance.looseTicks < 0) return `Invalid shared stock balance for ${product.id}`;
      if (!balance.unopenedCounts || typeof balance.unopenedCounts !== 'object') return `Missing package counts for ${product.id}`;
      for (const definition of data.packageDefinitions.filter(item => item.productId === product.id)) {
        const count = balance.unopenedCounts[definition.id] ?? 0;
        if (!Number.isSafeInteger(count) || count < 0) return `Invalid unopened count for ${definition.id}`;
      }
      for (const [packageId, count] of Object.entries(balance.unopenedCounts)) {
        const definition = data.packageDefinitions.find(item => item.id === packageId && item.productId === product.id);
        if (count !== 0 && !definition) return `Orphan unopened package count ${packageId}`;
      }
      const total = balance.looseTicks + data.packageDefinitions
        .filter(item => item.productId === product.id)
        .reduce((sum, item) => sum + item.sizeTicks * (balance.unopenedCounts[item.id] || 0), 0);
      if (!Number.isSafeInteger(total)) return `Stock total exceeds safe fixed-point range for ${product.id}`;
    }
    for (const productId of Object.keys(data.balances)) {
      if (!productIds.has(String(productId))) return `Balance references missing product ${productId}`;
    }
    if (!Array.isArray(data.movements) || !Array.isArray(data.legacyMovements) || !data.operations || typeof data.operations !== 'object') return 'Inventory ledger state is invalid';
    if (data.returnedConsumptions && typeof data.returnedConsumptions !== 'object') return 'Inventory return markers are invalid';
    if (data.configurationNeedsSetup !== undefined && typeof data.configurationNeedsSetup !== 'boolean') return 'Inventory setup state is invalid';
    return null;
  }

  function availablePackages(data, productId) {
    const balance = data.balances[productId];
    return data.packageDefinitions.filter(item => item.productId === productId)
      .map(item => ({ id: String(item.id), sizeTicks: item.sizeTicks, count: balance?.unopenedCounts?.[item.id] || 0 }))
      .filter(item => item.count > 0);
  }

  // Exact lexicographic optimization: minimum number, then minimum total size
  // covering need, then lexically stable package-ID multiset.
  function selectPackages(packages, needTicks) {
    if (!Number.isSafeInteger(needTicks) || needTicks < 0) return { ok: false, code: 'INVALID_NEED' };
    if (needTicks === 0) return { ok: true, selection: {}, count: 0, totalTicks: 0 };
    const items = packages.filter(item => Number.isSafeInteger(item.sizeTicks) && item.sizeTicks > 0 && Number.isSafeInteger(item.count) && item.count > 0)
      .map(item => ({ id: String(item.id), sizeTicks: item.sizeTicks, count: item.count }));
    if (!items.length || items.reduce((sum, item) => sum + item.sizeTicks * item.count, 0) < needTicks) return { ok: false, code: 'INSUFFICIENT_PACKAGES' };

    let remaining = needTicks;
    let minCount = 0;
    for (const item of [...items].sort((a, b) => b.sizeTicks - a.sizeTicks || a.id.localeCompare(b.id))) {
      const use = Math.min(item.count, Math.ceil(remaining / item.sizeTicks));
      minCount += use;
      remaining -= use * item.sizeTicks;
      if (remaining <= 0) break;
    }

    const byId = [...items].sort((a, b) => a.id.localeCompare(b.id));
    const suffixCount = Array(byId.length + 1).fill(0);
    for (let i = byId.length - 1; i >= 0; i--) suffixCount[i] = suffixCount[i + 1] + byId[i].count;
    function extreme(i, slots, largest) {
      let left = slots, sum = 0;
      const rest = byId.slice(i).sort((a, b) => largest ? b.sizeTicks - a.sizeTicks : a.sizeTicks - b.sizeTicks || a.id.localeCompare(b.id));
      for (const item of rest) {
        const use = Math.min(left, item.count);
        sum += use * item.sizeTicks;
        left -= use;
        if (!left) break;
      }
      return left ? null : sum;
    }
    let bestTotal = Infinity;
    let bestCounts = null;
    const counts = Array(byId.length).fill(0);
    function visit(i, slots, sum) {
      if (i === byId.length) {
        if (slots === 0 && sum >= needTicks && (sum < bestTotal || (sum === bestTotal && lexCountsEarlier(counts, bestCounts)))) {
          bestTotal = sum;
          bestCounts = [...counts];
        }
        return;
      }
      if (slots < 0 || slots > suffixCount[i]) return;
      const maxRest = extreme(i, slots, true);
      const minRest = extreme(i, slots, false);
      if (maxRest === null || sum + maxRest < needTicks || (bestTotal !== Infinity && sum + minRest > bestTotal)) return;
      const item = byId[i];
      const minHere = Math.max(0, slots - suffixCount[i + 1]);
      const maxHere = Math.min(item.count, slots);
      // Higher counts of the lexically earlier package ID are examined first.
      for (let count = maxHere; count >= minHere; count--) {
        const nextSum = sum + count * item.sizeTicks;
        const nextSlots = slots - count;
        const restMax = extreme(i + 1, nextSlots, true);
        if (restMax === null || nextSum + restMax < needTicks) continue;
        const restMin = extreme(i + 1, nextSlots, false);
        if (bestTotal !== Infinity && nextSum + restMin > bestTotal) continue;
        counts[i] = count;
        visit(i + 1, nextSlots, nextSum);
      }
      counts[i] = 0;
    }
    function lexCountsEarlier(candidate, current) {
      if (!current) return true;
      for (let i = 0; i < candidate.length; i++) {
        if (candidate[i] !== current[i]) return candidate[i] > current[i];
      }
      return false;
    }
    visit(0, minCount, 0);
    if (!bestCounts) return { ok: false, code: 'NO_FEASIBLE_SELECTION' };
    const selection = {};
    bestCounts.forEach((count, index) => { if (count) selection[byId[index].id] = count; });
    return { ok: true, selection, count: minCount, totalTicks: bestTotal };
  }

  function createEngine(initial, options = {}) {
    let data = clone(initial || emptyInventory());
    const persist = options.persist || (() => {});
    const authorize = options.authorize || (() => true);
    const now = options.now || (() => Date.now());
    const idFactory = options.idFactory || (() => `inv-${now()}-${Math.random().toString(36).slice(2, 10)}`);
    const permission = (action, context) => authorize(action, context) !== false;
    const product = (draft, productId) => draft.products.find(item => item.id === productId && item.active !== false && !item.archived);
    const defs = (draft, productId) => draft.packageDefinitions.filter(item => item.productId === productId);
    const total = (draft, productId) => totalTicks(draft, productId);
    const breakdown = (draft, productId) => ({
      looseTicks: draft.balances[productId].looseTicks,
      packages: defs(draft, productId).map(definition => ({ id: definition.id, unopenedCount: draft.balances[productId].unopenedCounts[definition.id] || 0 }))
    });
    function apply(op, change) {
      if (!op || !op.operationId || typeof op.operationId !== 'string') return resultError('OPERATION_ID_REQUIRED', 'A unique operation ID is required');
      const prior = data.operations[op.operationId];
      if (prior) return { ...clone(prior.result), duplicate: true };
      if (!permission(op.action, op.context || {})) return resultError('UNAUTHORIZED', 'This inventory action is not authorized');
      const draft = clone(data);
      const result = change(draft);
      if (!result?.ok) return result || resultError('NO_RESULT', 'Inventory operation did not produce a result');
      const invalid = validateInventory(draft);
      if (invalid) return resultError('INVALID_STATE', invalid);
      const record = { operationId: op.operationId, action: op.action, actor: String(op.actor || 'Unknown'), timestamp: now(), reason: String(op.reason || ''), result: clone(result) };
      draft.operations[op.operationId] = record;
      try { persist(clone(draft), { ...record }); }
      catch (error) { return resultError('PERSIST_FAILED', error?.message || 'Inventory persistence failed; prior state is retained'); }
      data = draft;
      return result;
    }
    function appendMovement(draft, op, movement) {
      const index = draft.movements.filter(item => item.operationId === op.operationId).length;
      draft.movements.push({ id: `${op.operationId}:movement:${index + 1}`, operationId: op.operationId, timestamp: now(), actor: String(op.actor || 'Unknown'), ...movement });
    }
    function assertModeAllowsStock(dataValue) {
      return dataValue.mode !== 'disabled';
    }
    function makeBalance() { return { looseTicks: 0, unopenedCounts: {} }; }
    function requireActiveMode(draft) {
      return draft.mode !== 'disabled';
    }

    const api = {
      snapshot: () => clone(data),
      configure(op, changes) {
        return apply({ ...op, action: op?.action || 'inventory.configure' }, draft => {
          if (changes.automaticDeduction === true && draft.configurationNeedsSetup) return resultError('INVENTORY_SETUP_REQUIRED', 'Configure an active consumable mapping before enabling automatic deductions');
          if (draft.mode === 'disabled' && ('automaticDeduction' in changes || 'packageOpeningPolicy' in changes)) {
            // Owner may configure safe re-enable behavior while inventory is disabled.
          }
          if ('automaticDeduction' in changes) draft.automaticDeduction = changes.automaticDeduction === true;
          if ('packageOpeningPolicy' in changes) {
            if (!['automatic','attendant'].includes(changes.packageOpeningPolicy)) return resultError('INVALID_PACKAGE_POLICY', 'Choose automatic or attendant package selection');
            draft.packageOpeningPolicy = changes.packageOpeningPolicy;
          }
          return { ok:true, automaticDeduction:draft.automaticDeduction, packageOpeningPolicy:draft.packageOpeningPolicy };
        });
      },
      completeConfiguration(op, mappings) {
        return apply({ ...op, action: op?.action || 'inventory.configure' }, draft => {
          if (!draft.configurationNeedsSetup) return { ok:true, unchanged:true };
          const active = new Map(draft.products.filter(item => item.active !== false && !item.archived).map(item => [item.id,item]));
          const selected = Object.entries(mappings || {}).filter(([,id]) => id !== '' && id != null);
          if (!selected.length || selected.some(([kind,id]) => !['detergent','fabcon'].includes(kind) || !active.has(String(id)) || String(active.get(String(id)).category).trim().toLocaleLowerCase() !== kind)) return resultError('ACTIVE_MAPPING_REQUIRED', 'Select at least one active matching detergent or fabcon product in Services settings before resuming inventory deductions');
          draft.configurationNeedsSetup = false;
          return { ok:true, configuredMappings:selected.length };
        });
      },
      resetStockQuantities(op) {
        return apply({ ...op, action: op?.action || 'inventory.resetStock' }, draft => {
          if (!String(op.reason || '').trim()) return resultError('REASON_REQUIRED', 'A reset reason is required');
          const productIds = draft.products.map(item => item.id);
          let changed = 0, totalBeforeTicks = 0;
          for (const item of draft.products) {
            const balance = draft.balances[item.id], before = total(draft,item.id), beforeData = breakdown(draft,item.id);
            totalBeforeTicks += before;
            const hadPackageCounts = Object.values(balance.unopenedCounts || {}).some(count => count > 0);
            if (before !== 0 || hadPackageCounts) changed++;
            balance.looseTicks = 0;
            for (const definition of defs(draft,item.id)) balance.unopenedCounts[definition.id] = 0;
            const after = total(draft,item.id);
            if (before !== 0 || hadPackageCounts) appendMovement(draft,op,{productId:item.id,productName:item.name,kind:'stock_quantities_reset',quantityDeltaTicks:after-before,unit:item.baseUnit,beforeTotalTicks:before,afterTotalTicks:after,reason:String(op.reason).trim(),before:beforeData,after:breakdown(draft,item.id)});
          }
          return { ok:true, productIds, productCount:productIds.length, changedProductCount:changed, totalBeforeTicks };
        });
      },
      resetInventoryConfiguration(op) {
        return apply({ ...op, action: op?.action || 'inventory.resetConfiguration' }, draft => {
          if (!String(op.reason || '').trim()) return resultError('REASON_REQUIRED', 'A reset reason is required');
          const productIds = draft.products.map(item => item.id), activeIds = [], packageCount = draft.packageDefinitions.filter(definition => definition.active !== false).length;
          for (const item of draft.products) {
            const balance = draft.balances[item.id], before = total(draft,item.id), beforeData = breakdown(draft,item.id);
            if (item.active !== false && !item.archived) activeIds.push(item.id);
            balance.looseTicks = 0;
            for (const definition of defs(draft,item.id)) balance.unopenedCounts[definition.id] = 0;
            item.active = false; item.archived = true; item.archivedAt = now(); item.archivedBy = String(op.actor || 'Unknown');
            for (const definition of defs(draft,item.id)) definition.active = false;
            const after = total(draft,item.id);
            appendMovement(draft,op,{productId:item.id,productName:item.name,kind:'inventory_configuration_reset',quantityDeltaTicks:after-before,unit:item.baseUnit,beforeTotalTicks:before,afterTotalTicks:after,reason:String(op.reason).trim(),before:beforeData,after:breakdown(draft,item.id)});
          }
          draft.automaticDeduction = false;
          draft.configurationNeedsSetup = true;
          return { ok:true, productIds, archivedProductIds:activeIds, productCount:productIds.length, archivedProductCount:activeIds.length, packageDefinitionCount:packageCount, automaticDeduction:false, configurationNeedsSetup:true };
        });
      },
      totalTicks: productId => total(data, productId),
      total: productId => fromTicks(total(data, productId) ?? 0),
      status(productId) {
        const p = product(data, productId); if (!p) return 'unknown';
        const quantity = total(data, productId);
        if (quantity <= 0) return 'out-of-stock';
        if (quantity <= p.lowStockTicks) return 'low';
        if (quantity <= p.approachingLowTicks) return 'approaching-low';
        return 'sufficient';
      },
      addProduct(op, config) {
        return apply({ ...op, action: op?.action || 'inventory.configure' }, draft => {
          if (!requireActiveMode(draft)) return resultError('INVENTORY_DISABLED', 'Inventory is disabled');
          const id = String(config?.id || '');
          if (!id || draft.products.some(item => item.id === id)) return resultError('DUPLICATE_PRODUCT', 'Product ID is missing or already used');
          const baseUnit = config.baseUnit;
          if (!UNITS.has(baseUnit)) return resultError('INVALID_UNIT', 'Choose a supported base unit');
          const low = config.lowStockTicks ?? 0, approaching = config.approachingLowTicks ?? 0;
          if (!Number.isSafeInteger(low) || low < 0 || !Number.isSafeInteger(approaching) || approaching < low) return resultError('INVALID_THRESHOLD', 'Stock thresholds are invalid');
          const item = { id, name: String(config.name || '').trim(), category: String(config.category || 'Other').trim(), baseUnit, lowStockTicks: low, approachingLowTicks: approaching, active: true, consumption: clone(config.consumption || null) };
          if (!item.name) return resultError('NAME_REQUIRED', 'Product name is required');
          if (draft.products.some(existing => existing.active !== false && normalizeName(existing.name) === normalizeName(item.name))) return resultError('DUPLICATE_PRODUCT_NAME', 'An active stock item already uses this product name');
          draft.products.push(item); draft.balances[id] = makeBalance();
          const openingTicks = config.openingStockTicks ?? toTicks(config.openingStock ?? 0);
          if (!Number.isSafeInteger(openingTicks) || openingTicks < 0) return resultError('INVALID_QUANTITY', 'Opening stock must be a non-negative base-unit quantity');
          if (openingTicks > 0) {
            draft.balances[id].looseTicks = openingTicks;
            appendMovement(draft, op, { productId:id, productName:item.name, kind:'opening_balance', quantityDeltaTicks:openingTicks, unit:baseUnit, beforeTotalTicks:0, afterTotalTicks:openingTicks, reason:String(op.reason || 'Opening stock'), before:{looseTicks:0,packages:[]}, after:breakdown(draft,id) });
          }
          return { ok: true, productId: id };
        });
      },
      updateProduct(op, productId, changes) {
        return apply({ ...op, action: op?.action || 'inventory.configure' }, draft => {
          if (!requireActiveMode(draft)) return resultError('INVENTORY_DISABLED', 'Inventory is disabled');
          const item = product(draft, productId); if (!item) return resultError('PRODUCT_NOT_FOUND', 'Product was not found');
          if (changes.baseUnit && changes.baseUnit !== item.baseUnit && (total(draft, productId) !== 0 || draft.movements.some(move => move.productId === productId))) return resultError('UNIT_CHANGE_BLOCKED', 'A product with stock or history cannot change base unit');
          if (changes.baseUnit && !UNITS.has(changes.baseUnit)) return resultError('INVALID_UNIT', 'Choose a supported base unit');
          const low = changes.lowStockTicks ?? item.lowStockTicks;
          const approaching = changes.approachingLowTicks ?? item.approachingLowTicks;
          if (!Number.isSafeInteger(low) || low < 0 || !Number.isSafeInteger(approaching) || approaching < low) return resultError('INVALID_THRESHOLD', 'Stock thresholds are invalid');
          item.name = String(changes.name ?? item.name).trim();
          if (!item.name) return resultError('NAME_REQUIRED', 'Product name is required');
          if (draft.products.some(existing => existing.id !== productId && existing.active !== false && normalizeName(existing.name) === normalizeName(item.name))) return resultError('DUPLICATE_PRODUCT_NAME', 'An active stock item already uses this product name');
          item.category = String(changes.category ?? item.category).trim() || 'Other';
          item.baseUnit = changes.baseUnit || item.baseUnit;
          item.lowStockTicks = low; item.approachingLowTicks = approaching;
          if ('consumption' in changes) item.consumption = clone(changes.consumption);
          return { ok: true, productId };
        });
      },
      archiveProduct(op, productId) {
        return apply({ ...op, action: op?.action || 'inventory.configure' }, draft => {
          if (!requireActiveMode(draft)) return resultError('INVENTORY_DISABLED', 'Inventory is disabled');
          const item = product(draft, productId); if (!item) return resultError('PRODUCT_NOT_FOUND', 'Product was not found');
          if (total(draft, productId) !== 0) return resultError('STOCK_REMAINS', 'Reconcile stock to zero before archiving');
          item.active = false; item.archivedAt = now(); item.archivedBy = String(op.actor || 'Unknown');
          return { ok: true, productId };
        });
      },
      definePackage(op, productId, definition) {
        return apply({ ...op, action: op?.action || 'inventory.configure' }, draft => {
          if (!requireActiveMode(draft)) return resultError('INVENTORY_DISABLED', 'Inventory is disabled');
          const item = product(draft, productId); if (!item) return resultError('PRODUCT_NOT_FOUND', 'Product was not found');
          if (draft.mode !== 'packaged') return resultError('MODE_REQUIRES_PACKAGED', 'Package definitions can be managed only in Packaged mode');
          const sizeTicks = definition.sizeTicks ?? toTicks(definition.size);
          if (!definition.id || draft.packageDefinitions.some(pack => pack.id === definition.id)) return resultError('DUPLICATE_PACKAGE', 'Package ID is missing or already used');
          if (!Number.isSafeInteger(sizeTicks) || sizeTicks <= 0) return resultError('INVALID_PACKAGE_SIZE', 'Package size must be positive in the product base unit');
          draft.packageDefinitions.push({ id: String(definition.id), productId, label: String(definition.label || '').trim() || fromTicks(sizeTicks) + ' ' + item.baseUnit, sizeTicks, active: true });
          draft.balances[productId].unopenedCounts[definition.id] = 0;
          appendMovement(draft, op, { productId, kind: 'package_configured', quantityDeltaTicks: 0, unit: item.baseUnit, beforeTotalTicks: total(draft, productId), afterTotalTicks: total(draft, productId), reason: String(op.reason || 'Package definition added'), before: breakdown(draft, productId), after: breakdown(draft, productId) });
          return { ok: true, packageId: String(definition.id) };
        });
      },
      replenish(op, productId, input) {
        return apply({ ...op, action: op?.action || 'inventory.receive' }, draft => {
          if (!assertModeAllowsStock(draft)) return resultError('INVENTORY_DISABLED', 'Inventory is disabled');
          const item = product(draft, productId); if (!item) return resultError('PRODUCT_NOT_FOUND', 'Product was not found');
          const balance = draft.balances[productId], before = total(draft, productId), beforeBreakdown = breakdown(draft, productId);
          const looseTicks = input.looseTicks ?? toTicks(input.looseQuantity ?? 0);
          if (!Number.isSafeInteger(looseTicks) || looseTicks < 0) return resultError('INVALID_QUANTITY', 'Received quantity is invalid');
          const packageCounts = input.packageCounts || {};
          if (draft.mode !== 'packaged' && Object.values(packageCounts).some(count => count > 0)) return resultError('MODE_REQUIRES_PACKAGED', 'Package receipt requires Packaged mode');
          for (const [packageId, count] of Object.entries(packageCounts)) {
            const definition = draft.packageDefinitions.find(pack => pack.id === packageId && pack.productId === productId && pack.active !== false);
            if (!definition || !Number.isSafeInteger(count) || count < 0) return resultError('INVALID_PACKAGE_COUNT', 'Received package counts must be whole, non-negative, and configured');
          }
          if (looseTicks === 0 && !Object.values(packageCounts).some(count => count > 0)) return resultError('EMPTY_RECEIPT', 'Enter a positive stock quantity');
          balance.looseTicks += looseTicks;
          for (const [packageId, count] of Object.entries(packageCounts)) balance.unopenedCounts[packageId] = (balance.unopenedCounts[packageId] || 0) + count;
          const after = total(draft, productId);
          appendMovement(draft, op, { productId, kind: 'replenishment', quantityDeltaTicks: after - before, unit: item.baseUnit, beforeTotalTicks: before, afterTotalTicks: after, reason: String(op.reason || 'Stock received'), before: beforeBreakdown, after: breakdown(draft, productId) });
          return { ok: true, productId, quantityDeltaTicks: after - before };
        });
      },
      openPackages(op, productId, selection) {
        return apply({ ...op, action: op?.action || 'inventory.openPackage' }, draft => {
          if (!requireActiveMode(draft)) return resultError('INVENTORY_DISABLED', 'Inventory is disabled');
          if (draft.mode !== 'packaged') return resultError('MODE_REQUIRES_PACKAGED', 'Package opening requires Packaged mode');
          const item = product(draft, productId); if (!item) return resultError('PRODUCT_NOT_FOUND', 'Product was not found');
          const balance = draft.balances[productId], before = total(draft, productId), beforeBreakdown = breakdown(draft, productId);
          const selected = normalizePackageCounts(selection);
          if (!selected || !Object.values(selected).some(count => count > 0)) return resultError('INVALID_PACKAGE_SELECTION', 'Select one or more unopened packages');
          let transferred = 0;
          for (const [packageId, count] of Object.entries(selected)) {
            const definition = draft.packageDefinitions.find(pack => pack.id === packageId && pack.productId === productId && pack.active !== false);
            if (!definition || balance.unopenedCounts[packageId] < count) return resultError('INSUFFICIENT_PACKAGES', 'Selected packages are unavailable');
            balance.unopenedCounts[packageId] -= count; transferred += definition.sizeTicks * count;
          }
          balance.looseTicks += transferred;
          appendMovement(draft, op, { productId, kind: 'package_opening', quantityDeltaTicks: 0, transferredTicks: transferred, unit: item.baseUnit, beforeTotalTicks: before, afterTotalTicks: total(draft, productId), reason: String(op.reason || 'Package opened'), before: beforeBreakdown, after: breakdown(draft, productId) });
          return { ok: true, productId, transferredTicks: transferred, totalTicks: total(draft, productId) };
        });
      },
      reconcilePackaging(op, productId, target) {
        return apply({ ...op, action: op?.action || 'inventory.reconcile' }, draft => {
          if (draft.mode !== 'packaged') return resultError('MODE_REQUIRES_PACKAGED', 'Packaging reconciliation requires Packaged mode');
          if (!String(op.reason || '').trim()) return resultError('REASON_REQUIRED', 'A reconciliation reason is required');
          const item = product(draft, productId); if (!item) return resultError('PRODUCT_NOT_FOUND', 'Product was not found');
          const balance = draft.balances[productId], before = total(draft, productId), beforeBreakdown = breakdown(draft, productId);
          const looseTicks = target.looseTicks ?? toTicks(target.looseQuantity);
          const counts = normalizePackageCounts(target.packageCounts);
          if (!Number.isSafeInteger(looseTicks) || looseTicks < 0 || !counts) return resultError('INVALID_DISTRIBUTION', 'Loose stock and whole package counts must be non-negative');
          if (Object.keys(counts).some(id => !defs(draft, productId).some(definition => definition.id === id))) return resultError('INVALID_PACKAGE', 'Packaging reconciliation references an unknown package');
          const after = looseTicks + defs(draft, productId).reduce((sum, def) => sum + def.sizeTicks * (counts[def.id] || 0), 0);
          if (after !== before) return resultError('TOTAL_MISMATCH', 'Packaging reconciliation must preserve total stock', { beforeTicks: before, afterTicks: after });
          balance.looseTicks = looseTicks;
          for (const definition of defs(draft, productId)) balance.unopenedCounts[definition.id] = counts[definition.id] || 0;
          appendMovement(draft, op, { productId, kind: 'packaging_reconciliation', quantityDeltaTicks: 0, unit: item.baseUnit, beforeTotalTicks: before, afterTotalTicks: after, reason: String(op.reason).trim(), before: beforeBreakdown, after: breakdown(draft, productId) });
          return { ok: true, productId, totalTicks: after };
        });
      },
      adjust(op, productId, actual) {
        return apply({ ...op, action: op?.action || 'inventory.adjust' }, draft => {
          if (!assertModeAllowsStock(draft)) return resultError('INVENTORY_DISABLED', 'Inventory is disabled');
          if (!String(op.reason || '').trim()) return resultError('REASON_REQUIRED', 'A stock adjustment reason is required');
          const item = product(draft, productId); if (!item) return resultError('PRODUCT_NOT_FOUND', 'Product was not found');
          const balance = draft.balances[productId], before = total(draft, productId), beforeBreakdown = breakdown(draft, productId);
          const looseTicks = actual.looseTicks ?? toTicks(actual.looseQuantity ?? 0);
          const counts = normalizePackageCounts(actual.packageCounts || {});
          if (!Number.isSafeInteger(looseTicks) || looseTicks < 0 || !counts) return resultError('INVALID_DISTRIBUTION', 'Actual quantities must be non-negative and package counts whole');
          if (Object.keys(counts).some(id => !defs(draft, productId).some(definition => definition.id === id))) return resultError('INVALID_PACKAGE', 'Stock adjustment references an unknown package');
          if (draft.mode !== 'packaged' && Object.values(counts).some(count => count > 0)) return resultError('MODE_REQUIRES_PACKAGED', 'Package distribution requires Packaged mode');
          for (const packageId of Object.keys(counts)) if (!draft.packageDefinitions.some(pack => pack.id === packageId && pack.productId === productId)) return resultError('INVALID_PACKAGE', 'Actual distribution references an unknown package');
          balance.looseTicks = looseTicks;
          for (const definition of defs(draft, productId)) balance.unopenedCounts[definition.id] = counts[definition.id] || 0;
          const after = total(draft, productId);
          appendMovement(draft, op, { productId, kind: 'stock_adjustment', quantityDeltaTicks: after - before, unit: item.baseUnit, beforeTotalTicks: before, afterTotalTicks: after, reason: String(op.reason).trim(), before: beforeBreakdown, after: breakdown(draft, productId) });
          return { ok: true, productId, quantityDeltaTicks: after - before };
        });
      },
      consume(op, requestedPlan, selections = null) {
        return apply({ ...op, action: op?.action || 'inventory.consume' }, draft => {
          if (draft.mode === 'disabled' || !draft.automaticDeduction) return { ok: true, status: 'skipped', plan: [] };
          const combined = new Map();
          for (const line of requestedPlan || []) {
            const item = product(draft, line.productId);
            const quantityTicks = line.quantityTicks ?? toTicks(line.quantity);
            if (!item || !Number.isSafeInteger(quantityTicks) || quantityTicks <= 0) return resultError('INVALID_CONSUMPTION_PLAN', 'Every consumption line must reference a product and a positive base-unit quantity');
            combined.set(line.productId, (combined.get(line.productId) || 0) + quantityTicks);
          }
          if (!combined.size) return resultError('EMPTY_CONSUMPTION_PLAN', 'Consumption plan is empty');
          const prepared = [];
          const deficits = [];
          for (const [productId, quantityTicks] of combined) {
            const balance = draft.balances[productId], before = total(draft, productId);
            if (before < quantityTicks) return resultError('INSUFFICIENT_STOCK', `Insufficient stock for ${product(draft, productId).name}`, { productId, requiredTicks: quantityTicks, availableTicks: before });
            const looseUse = Math.min(balance.looseTicks, quantityTicks);
            const need = quantityTicks - looseUse;
            let selection = {};
            if (need > 0) {
              const available = availablePackages(draft, productId);
              if (draft.packageOpeningPolicy === 'attendant') {
                selection = normalizePackageCounts(selections?.[productId]);
                if (!selection || !Object.values(selection).some(count => count > 0)) {
                  deficits.push({ productId, needTicks: need, packages: available });
                  continue;
                }
              } else {
                const chosen = selectPackages(available, need);
                if (!chosen.ok) return resultError('INSUFFICIENT_PACKAGES', `Unopened packages cannot cover ${product(draft, productId).name}`, { productId, requiredTicks: need, packages: available });
                selection = chosen.selection;
              }
              let supplied = 0;
              for (const [packageId, count] of Object.entries(selection)) {
                const definition = draft.packageDefinitions.find(pack => pack.id === packageId && pack.productId === productId);
                if (!definition || !Number.isSafeInteger(count) || count < 0 || balance.unopenedCounts[packageId] < count) return resultError('INVALID_PACKAGE_SELECTION', 'The selected package distribution is unavailable', { productId });
                supplied += definition.sizeTicks * count;
              }
              if (supplied < need) return resultError('INSUFFICIENT_PACKAGES', `Selected packages do not cover ${product(draft, productId).name}`, { productId, requiredTicks: need, suppliedTicks: supplied });
            }
            prepared.push({ productId, quantityTicks, looseUse, need, selection });
          }
          if (deficits.length) return { ok: false, status: 'selection-required', code: 'PACKAGE_SELECTION_REQUIRED', message: 'Package selection is required', deficits };
          for (const item of prepared) {
            const balance = draft.balances[item.productId], p = product(draft, item.productId), beforeTotal = total(draft, item.productId), before = breakdown(draft, item.productId);
            let openedTicks = 0;
            for (const [packageId, count] of Object.entries(item.selection)) {
              if (!count) continue;
              const definition = draft.packageDefinitions.find(pack => pack.id === packageId);
              balance.unopenedCounts[packageId] -= count; openedTicks += definition.sizeTicks * count;
            }
            balance.looseTicks += openedTicks;
            if (openedTicks) appendMovement(draft, op, { productId: item.productId, kind: 'package_opening', quantityDeltaTicks: 0, transferredTicks: openedTicks, unit: p.baseUnit, beforeTotalTicks: beforeTotal, afterTotalTicks: total(draft, item.productId), reason: 'Package opened for order consumption', before, after: breakdown(draft, item.productId), related: clone(op.related || {}) });
            const consumptionBeforeTotal = total(draft, item.productId), consumptionBefore = breakdown(draft, item.productId);
            balance.looseTicks -= item.quantityTicks;
            appendMovement(draft, op, { productId: item.productId, kind: 'consumption', quantityDeltaTicks: -item.quantityTicks, unit: p.baseUnit, beforeTotalTicks: consumptionBeforeTotal, afterTotalTicks: total(draft, item.productId), reason: String(op.reason || 'Order consumption'), before: consumptionBefore, after: breakdown(draft, item.productId), related: clone(op.related || {}) });
          }
          return { ok: true, status: 'applied', plan: [...combined].map(([productId, quantityTicks]) => ({ productId, quantityTicks })) };
        });
      },
      returnConsumption(op, originalOperationId) {
        return apply({ ...op, action: op?.action || 'inventory.return' }, draft => {
          if (!String(op.reason || '').trim()) return resultError('REASON_REQUIRED', 'A stock return reason is required');
          const original = draft.operations[originalOperationId];
          if (!original || original.action !== 'inventory.consume' || original.result?.status !== 'applied') return resultError('ORIGINAL_CONSUMPTION_NOT_FOUND', 'Original consumption was not found');
          if (original.returnedBy) return resultError('ALREADY_RETURNED', 'This consumption was already returned');
          const plan = original.result.plan || [];
          for (const line of plan) if (!product(draft, line.productId)) return resultError('PRODUCT_NOT_FOUND', `Returned stock product ${line.productId} was not found`);
          for (const line of plan) {
            const p = product(draft, line.productId), balance = draft.balances[line.productId], before = total(draft, line.productId), beforeData = breakdown(draft, line.productId);
            balance.looseTicks += line.quantityTicks;
            appendMovement(draft, op, { productId: line.productId, kind: 'stock_return', quantityDeltaTicks: line.quantityTicks, unit: p.baseUnit, beforeTotalTicks: before, afterTotalTicks: total(draft, line.productId), reason: String(op.reason).trim(), before: beforeData, after: breakdown(draft, line.productId), related: { originalOperationId } });
          }
          original.returnedBy = op.operationId;
          original.returnedAt = now();
          return { ok: true, originalOperationId, returned: clone(plan) };
        });
      },
      returnConsumptions(op, originalOperationIds) {
        return apply({ ...op, action:op?.action||'inventory.return' }, draft => {
          if (!String(op.reason||'').trim()) return resultError('REASON_REQUIRED','A stock return reason is required');
          const ids=[...new Set(originalOperationIds||[])];
          if (!ids.length) return resultError('ORIGINAL_CONSUMPTION_NOT_FOUND','No consumption operations were selected');
          const originals=ids.map(operationId=>draft.operations[operationId]);
          if (originals.some(original=>!original||original.action!=='inventory.consume'||original.result?.status!=='applied')) return resultError('ORIGINAL_CONSUMPTION_NOT_FOUND','One or more original consumption operations were not found');
          if (originals.some(original=>original.returnedBy)) return resultError('ALREADY_RETURNED','One or more consumption operations were already returned');
          const combined=new Map();
          originals.forEach(original=>(original.result.plan||[]).forEach(line=>combined.set(line.productId,(combined.get(line.productId)||0)+line.quantityTicks)));
          for (const productId of combined.keys()) if(!product(draft,productId)) return resultError('PRODUCT_NOT_FOUND',`Returned stock product ${productId} was not found`);
          for (const [productId,quantityTicks] of combined) {
            const p=product(draft,productId),balance=draft.balances[productId],before=total(draft,productId),beforeData=breakdown(draft,productId);
            balance.looseTicks+=quantityTicks;
            appendMovement(draft,op,{productId,kind:'stock_return',quantityDeltaTicks:quantityTicks,unit:p.baseUnit,beforeTotalTicks:before,afterTotalTicks:total(draft,productId),reason:String(op.reason).trim(),before:beforeData,after:breakdown(draft,productId),related:{originalOperationIds:ids}});
          }
          originals.forEach(original=>{original.returnedBy=op.operationId;original.returnedAt=now();});
          return {ok:true,originalOperationIds:ids,returned:[...combined].map(([productId,quantityTicks])=>({productId,quantityTicks}))};
        });
      },
      returnConsumptionPlans(op, sources) {
        return apply({ ...op, action:op?.action||'inventory.return' }, draft => {
          if (!String(op.reason||'').trim()) return resultError('REASON_REQUIRED','A stock return reason is required');
          if (!Array.isArray(sources)||!sources.length) return resultError('ORIGINAL_CONSUMPTION_NOT_FOUND','No consumption plans were selected');
          const combined=new Map();
          for (const source of sources) {
            if (!source?.originId || draft.returnedConsumptions?.[source.originId]) return resultError('ALREADY_RETURNED','A consumption plan was already returned');
            const original=draft.operations[source.originId];
            const lines=original?.action==='inventory.consume'&&original.result?.status==='applied'?(original.result.plan||[]):source.plan;
            if (!Array.isArray(lines)||!lines.length) return resultError('ORIGINAL_CONSUMPTION_NOT_FOUND',`Consumption plan ${source.originId} is unavailable`);
            for (const line of lines) {
              const productId=line.productId, quantityTicks=line.quantityTicks??toTicks(line.qty);
              if (!product(draft,productId)||!Number.isSafeInteger(quantityTicks)||quantityTicks<=0) return resultError('INVALID_RETURN_PLAN','A returned quantity is invalid');
              combined.set(productId,(combined.get(productId)||0)+quantityTicks);
            }
          }
          for (const [productId,quantityTicks] of combined) {
            const p=product(draft,productId),balance=draft.balances[productId],before=total(draft,productId),beforeData=breakdown(draft,productId);
            balance.looseTicks+=quantityTicks;
            appendMovement(draft,op,{productId,kind:'stock_return',quantityDeltaTicks:quantityTicks,unit:p.baseUnit,beforeTotalTicks:before,afterTotalTicks:total(draft,productId),reason:String(op.reason).trim(),before:beforeData,after:breakdown(draft,productId),related:{sourceIds:sources.map(x=>x.originId)}});
          }
          draft.returnedConsumptions=draft.returnedConsumptions||{};
          for (const source of sources) { draft.returnedConsumptions[source.originId]=op.operationId;const original=draft.operations[source.originId];if(original){original.returnedBy=op.operationId;original.returnedAt=now();} }
          return {ok:true,sourceIds:sources.map(x=>x.originId),returned:[...combined].map(([productId,quantityTicks])=>({productId,quantityTicks}))};
        });
      },
      setMode(op, nextMode) {
        return apply({ ...op, action: op?.action || 'inventory.configure' }, draft => {
          if (!MODES.has(nextMode)) return resultError('INVALID_MODE', 'Choose Disabled, Basic, or Packaged');
          if (draft.mode === nextMode) return { ok: true, mode: nextMode, unchanged: true };
          const previousEffectiveMode = draft.mode === 'disabled' ? draft.resumeMode : draft.mode;
          if (nextMode === 'disabled') draft.resumeMode = draft.mode;
          if (nextMode === 'basic' && previousEffectiveMode === 'packaged') {
            for (const item of draft.products) {
              const balance = draft.balances[item.id];
              balance.looseTicks = total(draft, item.id);
              for (const definition of defs(draft, item.id)) balance.unopenedCounts[definition.id] = 0;
            }
          }
          if (draft.mode === 'disabled' && nextMode !== 'disabled') delete draft.resumeMode;
          draft.mode = nextMode;
          for (const item of draft.products) appendMovement(draft, op, { productId: item.id, kind: 'inventory_mode_conversion', quantityDeltaTicks: 0, unit: item.baseUnit, beforeTotalTicks: total(data, item.id), afterTotalTicks: total(draft, item.id), reason: `Inventory mode changed to ${nextMode}`, before: breakdown(data, item.id), after: breakdown(draft, item.id) });
          return { ok: true, mode: nextMode };
        });
      }
    };
    const invalid = validateInventory(data);
    if (invalid) throw new TypeError(invalid);
    return api;
  }

  function normalizePackageCounts(counts) {
    if (!counts || typeof counts !== 'object' || Array.isArray(counts)) return null;
    const result = {};
    for (const [id, count] of Object.entries(counts)) {
      if (!Number.isSafeInteger(count) || count < 0) return null;
      result[id] = count;
    }
    return result;
  }

  function legacyBalance(product, inventory, containers) {
    const rawUnit = product.unit || product.baseUnit;
    const unit = ({ml:'mL',ML:'mL',L:'mL',kg:'g',gram:'g',grams:'g',pcs:'pc',piece:'pc',pieces:'pc',servings:'serving'}[rawUnit] || rawUnit);
    if (!UNITS.has(unit)) throw new Error(`Unsupported legacy base unit for product ${product.id}`);
    const managed = product.packagedModeManaged === true;
    const rawPackages = Array.isArray(product.packages) ? product.packages : [];
    const validPackages = rawPackages.map(pack => {
      const size = pack.sizeBase ?? pack.sizeMl;
      const sizeTicks = toTicks(size);
      const count = pack.unopenedCount ?? 0;
      const opened = pack.openedQty ?? pack.openedRemainingMl ?? 0;
      const openedTicks = toTicks(opened);
      if (!Number.isSafeInteger(sizeTicks) || sizeTicks <= 0 || !Number.isSafeInteger(count) || count < 0 || openedTicks === null) throw new Error(`Invalid legacy package data for ${product.id}/${pack.id}`);
      return { pack, sizeTicks, count, openedTicks };
    });
    let containerTicks = 0;
    for (const container of containers.filter(item => item.productId === product.id)) {
      if (unit !== 'mL') throw new Error(`Legacy container has incompatible unit for ${product.id}`);
      const ticks = toTicks(container.qtyMl);
      if (ticks === null) throw new Error(`Invalid legacy container quantity for ${product.id}/${container.id}`);
      containerTicks += ticks;
    }
    let stockRaw = product.stockQty ?? product.stockPc ?? product.stock ?? 0;
    if (rawUnit === 'L') stockRaw = Number(stockRaw) * 1000;
    if (rawUnit === 'kg') stockRaw = Number(stockRaw) * 1000;
    const stockTicks = toTicks(stockRaw);
    if (stockTicks === null) throw new Error(`Invalid legacy loose quantity for ${product.id}`);
    let packageTotal = validPackages.reduce((sum, item) => sum + item.sizeTicks * item.count + item.openedTicks, 0);
    let looseTicks = 0;
    if (managed) looseTicks = stockTicks + containerTicks + validPackages.reduce((sum, item) => sum + item.openedTicks, 0);
    else if (unit === 'mL') looseTicks = containerTicks + validPackages.reduce((sum, item) => sum + item.openedTicks, 0);
    else looseTicks = stockTicks;
    const total = looseTicks + validPackages.reduce((sum, item) => sum + item.sizeTicks * item.count, 0);
    const explicitGeneratedPackage = rawPackages.length > 0 && rawPackages.every(item =>
      String(item.id || '').startsWith(`basic-stock-${product.id}`) ||
      (String(item.id || '') === `${product.id}-pkg` && String(item.label || '') === '5 L package'));
    const packagingIsPhysical = inventory.mode === 'advanced' || inventory.mode === 'packaged';
    const preserveCounts = inventory.mode !== 'basic' && !explicitGeneratedPackage;
    if (preserveCounts) {
      return { unit, totalTicks: total, looseTicks, packages: validPackages };
    }
    return { unit, totalTicks: total, looseTicks: total, packages: validPackages.map(item => ({ ...item, count: 0, openedTicks: 0 })) };
  }

  function migrateLegacyInventory(legacy) {
    try {
      if (!legacy || typeof legacy !== 'object' || !Array.isArray(legacy.products)) throw new Error('Legacy inventory has no product list');
      const mode = legacy.mode || 'basic';
      if (!['disabled', 'basic', 'packaged', 'advanced'].includes(mode)) throw new Error(`Unknown legacy inventory mode: ${mode}`);
      const mappedMode = mode === 'advanced' ? 'packaged' : mode;
      const output = emptyInventory({ mode: mappedMode, automaticDeduction: legacy.automaticDeduction, packageOpeningPolicy: legacy.packageOpeningPolicy });
      const productIds = new Set(), packageIds = new Set();
      const containers = Array.isArray(legacy.containers) ? legacy.containers : [];
      for (const container of containers) {
        if (!productIds.has(String(container.productId || '')) && !legacy.products.some(item => String(item?.id || '') === String(container.productId || ''))) {
          throw new Error(`Container ${container.id || '(unknown)'} references a missing product; quantity requires owner review`);
        }
      }
      for (const old of legacy.products) {
        const id = String(old?.id || '');
        if (!id || productIds.has(id)) throw new Error(`Duplicate or missing legacy product ID: ${id || '(empty)'}`);
        productIds.add(id);
        const balance = legacyBalance(old, legacy, containers);
        const low = toTicks(old.reorderAt ?? 0);
        const approaching = toTicks(old.approachingLowAt ?? old.reorderAt ?? 0);
        if (low === null || approaching === null) throw new Error(`Invalid stock threshold for ${id}`);
        output.products.push({
          id,
          name: String(old.name || id),
          category: String(old.categoryLabel || old.type || 'Other'),
          baseUnit: balance.unit,
          lowStockTicks: low,
          approachingLowTicks: Math.max(low, approaching),
          active: old.archived !== true,
          ...(old.archived ? { archivedAt: old.archivedAt || null } : {}),
          consumption: clone(old.consumptionRule || old.basicUsagePerLoad || old.usagePerLoad || null)
        });
        const counts = {};
        for (const item of balance.packages) {
          const packageId = String(item.pack.id || '');
          if (!packageId || packageIds.has(packageId)) throw new Error(`Duplicate or missing legacy package ID for ${id}`);
          packageIds.add(packageId);
          output.packageDefinitions.push({ id: packageId, productId: id, label: String(item.pack.label || item.pack.name || `${fromTicks(item.sizeTicks)} ${balance.unit}`), sizeTicks: item.sizeTicks, active: true });
          counts[packageId] = item.count;
        }
        output.balances[id] = { looseTicks: balance.looseTicks, unopenedCounts: counts };
      }
      // Keep exact historical objects as read-only compatibility records. They are
      // not used in current balance calculations and are never rewritten.
      output.legacyMovements = clone(Array.isArray(legacy.movements) ? legacy.movements : []);
      output.legacy = {
        sourceMode: mode,
        originalModeMappedTo: mappedMode,
        inventoryDefaults: clone(legacy.defaults || {}),
        migrationAt: Date.now(),
        migrationVersion: 1
      };
      for (const product of output.products) {
        const migratedTotal = totalTicks(output, product.id);
        if (migratedTotal > 0) output.movements.push({
          id:`inventory-migration-v1:${product.id}`, operationId:`inventory-migration-v1:${product.id}`,
          timestamp:output.legacy.migrationAt, actor:'Migration', productId:product.id,
          productName:product.name, kind:'opening_balance', quantityDeltaTicks:migratedTotal,
          unit:product.baseUnit, beforeTotalTicks:0, afterTotalTicks:migratedTotal,
          reason:'Verified opening balance migrated from legacy inventory'
        });
      }
      const error = validateInventory(output);
      if (error) throw new Error(error);
      const products = output.products.map(item => ({ id: item.id, beforeTicks: legacyBalance(legacy.products.find(old => String(old.id) === item.id), legacy, containers).totalTicks, afterTicks: totalTicks(output, item.id) }));
      const mismatches = products.filter(item => item.beforeTicks !== item.afterTicks);
      if (mismatches.length) throw new Error(`Legacy balance reconciliation failed for ${mismatches.map(item => item.id).join(', ')}`);
      return { ok: true, inventory: output, report: { sourceMode: mode, targetMode: mappedMode, products, preservedLegacyMovements: output.legacyMovements.length } };
    } catch (error) {
      return { ok: false, code: 'LEGACY_MIGRATION_AMBIGUOUS', message: error.message, inventory: clone(legacy) };
    }
  }

  return { MODES: [...MODES], UNITS: [...UNITS], SCALE, toTicks, fromTicks, emptyInventory, totalTicks, validateInventory, selectPackages, createEngine, migrateLegacyInventory };
});
