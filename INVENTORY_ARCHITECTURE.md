# LND Classic inventory redesign

## DEV .34 package-attributed stock checkpoint — 2026-12-18

The current implementation is immutable candidate `19b0753d7de02f908964e08ad51f8c60b857eea6`, based on published DEV .33 (`74742c3ecfe81e0ae416cd5ecbaac326160e4c9e`). `.34` changes the inventory data model from a single shared opened balance per product to package-definition-attributed FIFO opening lots. Repeated openings of one definition remain distinct for deterministic oldest-first consumption. The product balance is derived from loose quantity, all attributed opened lots and unopened package counts × base-unit size.

Migration v1→v2 is one-time, versioned and idempotent. It preserves total stock and unopened counts and appends no fabricated inventory movement. Attribution is an explicit assumption using: valid preferred packaging; otherwise reliable latest opening evidence; otherwise largest configured package then stable ID. Owners can correct attribution through audited, zero-net Packaging Reconciliation. Products without package definitions retain loose stock. Migration and persisted signed-in settings are covered by tests.

Packaged views are By Packaging (upgrade/new-user default) and By Product (expandable). Presentation preference is stored per user and does not alter accounting. Basic/Disabled remain supported; no Advanced mode or container workflow is revived. Current candidate version/cache are `.34` / `lnd-demo-dev-v16.5.12-dev.2.2.34`. Fresh verification: 37/37 independent engine tests and 156/156 Playwright tests. This is automated acceptance only; physical acceptance and DEV runtime verification are pending. Published .33 remains the rollback target; Stable .11 is unchanged.

## Owner acceptance and inventory-only maintenance — 2026-12-17

The owner reports all 15 physical inventory acceptance items on published .30 passed. This closes I8 and makes .30 the owner-accepted inventory baseline. Non-inventory physical acceptance deferred from .27 remains open. Stable v16.5.11 is unchanged.

The approved next inventory-only enhancement is implemented in candidate .31: stock reset preserves the catalogue/configuration/history and zeros all stock balances and unopened counts; configuration reset archives rather than deletes existing product/package identities, zeros balances, clears current defaults referring to those products, and pauses automatic deductions until active consumable configuration is restored. Both are engine-authorized owner/admin operations with required reason, explicit backup/off-device acknowledgement, typed confirmation, append-only movements/audit, and atomic local-state commit. Active orders that still refer to products block configuration reset. Orders, payments, customers, service prices and unrelated settings are retained.

DEV .31 was published at release commit `412c7ca4c51ed78d14bb32e0e6094b951086f923` after 30/30 engine and 148/148 Playwright tests. The release app files equal immutable candidate `470043cfc86afdf607ad41a4fd0e01ac5ecf70f5`; live app/cache, offline reload and DEV/Stable origin isolation match. .30 is rollback baseline; Stable is unchanged.

## Visual implementation correction — .30 — 2026-12-17

Physical review of .29 found the inventory UI did not match the approved mockup. Root contributors were inherited `#inventory>div:first-child` alignment and legacy grid rules affecting compatibility elements; the v24 category filter inserted as a sibling below the redesigned root; different Basic/Packaged column structures rendered through shared row rules; `.ir-name` grid placement stretched the status background; and insufficiently scoped styles left inputs/buttons with browser-default rendering. In .30, legacy filters/panels are explicitly suppressed, Basic and Packaged use mode-specific shared grid tracks with the sticky header inside the list scroll container, status and controls are compactly styled, and Add Stock Item modal inputs are constrained to the available modal width. The inventory engine, mode conversion, movement ledger, deductions, package selection, permissions, persistence and data are unchanged. See `artifacts/tablet-ux/v16.5.12-dev.2.2.30/` for visually inspected synthetic screenshots and `ACCEPTANCE.md` for automated evidence and open physical acceptance.

## Scope and baseline

This workstream begins from published DEV `.27`, release commit `200bb252b9cd86af13fba30723550c5a97726d31`. Stable remains v16.5.11. The isolated branch is `feature/inventory-redesign-v16.5.12`. This document supersedes the earlier .27 proposal to keep Disabled/Basic/Packaged/Advanced modes: active inventory modes are now Disabled, Basic, and Packaged only. Packaged extends Basic; there is one engine.

I1 audit is complete. I2–I4 implementation is underway in `inventory-engine.js`, `inventory-redesign.js`, and the Inventory shell; this is not yet an accepted candidate. The 129/129 .27 regression remains the baseline, not fresh evidence for changed files. No .27 physical acceptance is inferred for customer management, Settings, modals, page restoration, or other features.

## I1 audit findings

### Current persistence and model

- The application stores its full working state, including inventory and transaction loads, in `localStorage['lndPublicDemo']`. `save()` reconciles and serializes the whole state in one `localStorage.setItem`; it does not provide an inventory transaction boundary or an undo path if a later write/render fails.
- `state.inventory` combines configuration, product stock, package counts, container balances, movements, defaults, operating mode, deduction policy, and legacy `items`. There is no inventory-specific schema version or migration log. The root state currently reports schema version 21.
- Product quantities are represented in several overlapping fields: `stockQty`/`stockPc`, `packages[].unopenedCount`, `packages[].openedRemainingMl` and `.openedQty`, plus `containers[].qtyMl`. Package size is represented by `sizeMl` and newer `sizeBase`; `packagedModeManaged` changes which fields contribute to stock.
- Balance formulas are duplicated in the inline inventory code, v24 filtering, v26 rendering/engine, and v27 package integration. They do not all account for the same fields. This makes inventory display, filtering, package consumption, and legacy state interpretation sensitive to which mode/script path runs.
- The base engine and UI are interleaved in the large inline `index.html` script. Replenishment, adjustment, package configuration, package receipt, package reconciliation, and cancellation return handlers directly mutate balances or movements before calling `save()`.
- Movements have multiple shapes. Older entries may only have time/product/container/quantity/reason, while newer package movements carry before/after snapshots. The old renderer hides containers and movements in mode-dependent ways; the v27 Packaged path still delegates to the old Advanced renderer, including container-oriented controls. This is the main cause of the current UI/model mismatch.

### Consumption and integrity

- Order loads store a planned deduction and status under `load.inventoryDeduction`; the .27 implementation already has whole-plan validation, an applied marker, event IDs, retry handling, amendment reconciliation and cancellation returns. This is valuable behavioral evidence to preserve, but the `.27` wrapper mutates packages/containers and then delegates to an inline engine whose state is shared with the rest of the app.
- The current package selector searches combinations up to an 80,000-node cap, then falls back to a largest-package greedy choice. That fallback is deterministic but does not guarantee the owner's exact minimum-package-count, then minimum-excess requirement.
- Package opening is partly recorded after successful consumption by a wrapper, while an alternate `take()` path can mutate package and container stock directly. These paths are difficult to make independently atomic or to reconcile with movement history.
- Current inventory operation IDs are not consistently unique/idempotent for replenish, adjustment, configuration, and manual opening. Some movement records have no stable ID, base-unit snapshot, before/after total, or package-breakdown snapshot. The .27 removal of movement truncation is retained and should not be undone.
- The current cancellation flow has a compensating return marker, but business-state mutation, inventory mutation, and persisted `save()` are not a single explicit engine transaction. A storage quota/write failure can leave in-memory changes ahead of persisted state.

### Mode and legacy-data risks

- Active UI currently exposes Basic, Packaged (inserted by v27), Advanced, and Disabled. Missing/unknown mode defaults to Advanced in `ensureInventoryV15()` and the inline engine, contrary to fresh-install Basic and the no-Advanced target.
- Basic liquids use synthetic `basic-stock-<productId>` package records to encode a loose quantity. These are not evidence that physical packages exist and must not be migrated as unopened stock.
- The v15 migration can synthesize a 5 L package/count from legacy `inventory.items[].stock`; that generated shape must be recognized as unclassified stock during redesign, not treated as physical packaging.
- Legacy Advanced stock may include true unopened package counts, opened package contents, and container contents. The old total is composed from different fields depending on `packagedModeManaged`; adding every old field without applying that exact formula can duplicate stock. Historical container movements must remain readable even after active container records are retired.
- `ensureInventoryV15()` also inserts default/demo products and normalizes old fields on app startup before later rendering. The redesign migration must run in a controlled, versioned path, be idempotent, preserve customer/order/payment state, and abort without replacing the previous stored state when legacy inventory is ambiguous or invalid.

## Target architecture

Use a standalone, framework-free inventory domain module with a pure accounting core and a thin persistence adapter to the existing app. Keep browser-local Classic persistence and existing order/customer/payment workflows.

Separate these concerns:

1. Product configuration: stable product ID, name/category, base unit, thresholds, activity/archive state and applicable consumption rules.
2. Package definitions: stable package ID, product ID, label and positive size in fixed-point base units. Definitions do not hold separate opened quantities.
3. Current balances: one shared loose/opened quantity per product plus integer unopened count per package definition.
4. Append-oriented movement ledger: unique operation/event ID, product, kind, base unit, quantity delta, before/after total, package breakdown, related transaction/stage, actor, timestamp, and reason when required.
5. Pure planning/selection: normalize a complete order consumption plan, determine required package openings, preflight all products, then produce a proposed state without mutating persisted data.
6. Stock operations: replenishment, manual opening, adjustment, reconciliation, consumption, and compensating returns use the same validated transaction path.
7. Persistence adapter: build a complete draft, persist one candidate app-state object, then publish it in memory/render. On serialization or storage failure, retain the previous in-memory and persisted state. Bind order deduction/return markers to the same commit envelope as inventory changes.
8. Presentation: Basic and Packaged screens read the same product/balance/movement data. UI controls never alter balances directly.

Use integer fixed-point ticks (1/1000 of a base unit) internally to avoid floating-point accumulation while supporting existing fractional measurements. mL, g, pieces, and other supported units remain distinct; conversion between L↔mL or kg↔g is explicit, and incompatible units are rejected. Product package quantities use the same base-unit ticks; unopened counts remain non-negative integers.

## Mode behavior and legacy migration

- Fresh installs: Basic. Existing valid mode values Disabled/Basic/Packaged are retained. Legacy Advanced maps to Packaged to preserve actual package definitions and unopened quantities; products with no actual packaging remain loose-stock products. The audited .27 startup path defaults a missing legacy mode to Advanced; preserve that established behavior by mapping it to Packaged. Unknown, malformed, or otherwise unsupported modes fail closed after balance validation; no stock is guessed.
- Basic → Packaged: preserve every product's exact Basic quantity as shared loose/unclassified stock. Do not synthesize package counts. New package definitions begin with zero count; owner reconciliation can distribute existing quantity without changing the total.
- Packaged → Basic: consolidate loose/opened/unopened stock into one Basic quantity and retain package definitions and historical movements as inactive metadata. Re-entering Packaged starts with the entire balance loose/unclassified; do not resurrect old package counts. Require owner reconciliation for new physical package distribution.
- Disabled: hide inventory operations and stop new automatic consumption. Preserve products, balances, definitions, and history; do not create retroactive deductions on re-enable.
- Legacy Advanced → new model: calculate each old product's balance using the exact .27 mode/formula and `packagedModeManaged` semantics. Preserve genuine package definitions/unopened counts. Convert all container quantities and opened-package quantities into the one shared opened/loose quantity. Preserve legacy containers and movements as read-only migration provenance; remove container actions from active workflows. Treat recognized generated `basic-stock-*` and old `*-pkg`/`5 L package` conversion records as loose quantity rather than physical packages.
- Migration is versioned and idempotent. Before commit, compare per-product old and new totals, validate package counts/units/references, preserve all legacy movement records, and build a before/after report. If totals disagree or malformed data cannot be classified without guessing, do not commit the migration; retain the old stored state and surface the product IDs and reason for owner review. The migration must not touch transactions, payments, customer data, or financial snapshots.

## Packaged accounting and package selection

For each product:

`totalTicks = sharedLooseTicks + Σ(packageSizeTicks × unopenedCount)`

Consumption first plans from shared opened/loose stock. If more stock is required, package transfers increase shared loose stock and decrease unopened package counts by the exact same total. Package-opening movement has zero total delta; actual consumption is a separate negative movement. A single atomic transaction covers all products, all package transfers, the operation id, and the order/load completion marker.

Automatic package selection is exact and deterministic: minimize number of packages, then minimize total package quantity that covers the remaining need, then stable package-ID ordering. No bounded-search fallback may violate those priorities. Attendant selection, when owner-enabled, appears only if package opening is required; canceling it changes nothing and one selection supports multiple packages. Owner manual opening is a separate zero-net transfer operation.

## I1 disposition

The target model and migration rules above follow the current owner-approved requirements; no additional accounting approval is pending. Remaining risk is limited to malformed historical records that cannot be reconciled to the existing balance formula. Those cases must be reported without mutation, not guessed. Detailed automated migration fixtures will cover valid Basic, Packaged, Advanced, disabled, old `items`, container, and ambiguous datasets before browser acceptance.

## Implementation checkpoint — candidate .29 — 2026-12-16

The implementation is in isolated branch `feature/inventory-redesign-v16.5.12`, based on published DEV .27 commit `200bb252b9cd86af13fba30723550c5a97726d31`. Inventory code and its focused checks are isolated from the Stable and DEV checkouts. Current app/cache version is `.29`; it is not published.

- `inventory-engine.js` is the framework-free shared accounting engine. It uses fixed-point ticks, validates candidate state before committing, routes stock changes through engine operations, keeps package opening/reconciliation at zero net stock, and commits compensating returns rather than rewriting use history.
- `inventory-redesign.js` adapts the engine to Classic local persistence and the existing order flow. It exposes the compact shared Basic/Packaged inventory list, package configuration and presentation controls, Stock History, engine-bound authorization and order consumption integration. No active container controls remain.
- Legacy Advanced migration validates the established product total before mapping physical container/opened/package amounts into the shared balance. It retains original inventory as migration provenance and legacy movement records for history; malformed inventory fails closed. Full representative migration coverage is part of the independent engine suite.
- A retained machine-assignment path previously performed the legacy stock mutation before the new engine. The adapter now captures and calls the original assignment state transition without its stock side effect, so the shared engine performs the applicable consumption once.
- Consumption plans now reject explicit units incompatible with the configured product base unit before any engine call or mutation. Missing unit fields remain accepted for historical stored plans; documented aliases for the same base unit remain compatible.

The engine's minimum-package selection has an independently calculated exhaustive oracle. It prioritizes minimum package count, then minimum sufficient total, then stable deterministic IDs. Product balance, movement ledger, operation IDs, and order/load markers are committed as one logical persistence envelope; a failed write leaves the previous model and order state intact.

### Candidate .29 validation result

The immutable .29 app/service-worker source commit is `d4c3079708b7a165266b7f69d87d9aa8e8dd8fc5`. `npm run test:all` passed **27/27 independent engine tests and 141/141 Playwright tests** with one worker. The explicit incompatible-unit integration check is covered. Previous suite failures that exposed stale retired-UI selectors were reconciled; the full current suite passes. This is automated evidence only, not physical device acceptance. Test trace/evidence is recorded in `ACCEPTANCE.md`.

## .35 stock exception extension — implementation under verification

The shared engine model remains v2. `exceptions` is an additive ledger array; a `.34` persisted inventory receives an empty array and migration marker on first `.35` open. Exception records snapshot product identity, operation/order/load/stage, required/available/recorded-deduction/unaccounted quantities, packaging observation, physical-availability confirmation, actor/time and resolution. No package or product balance is synthesized for unaccounted consumption.

At the adapter boundary, the candidate inventory, movement records, order or stage marker, package openings, preference updates, exception rows and audit entry are written together as one localStorage transaction. A persistence error restores the previous in-memory state. Exceptions survive mode transitions and inventory resets. JSON backup exports the full application state, including `inventoryCore.exceptions`; a focused export/restore test is added.

Rollback note: `.34` is the application rollback target, but it predates the exception workflow. Do not assume that reverting code reverses persisted records. The additive field is intended to remain in saved state, but `.34` cannot present or resolve exceptions and does not implement the revised shortage flow. Prefer fix-forward; before any rollback after exceptions exist, preserve a fresh backup and verify the exception ledger is retained and visible after restoration. No migration that deletes exception records is allowed.

## .35 exception ledger and verification checkpoint

The `.35` candidate extends the shared inventory model additively with an exception ledger. An explicitly confirmed physical shortage atomically commits available recorded deductions plus an exception for the unaccounted remainder and the originating operation marker. Exceptions survive mode changes, inventory resets and supported JSON backup/restore. Returns reverse only recorded deductions. Owner resolution records a reason and references to any separately committed correction; it never deducts replenished stock a second time.

Independent inventory engine tests: **40/40 PASS**. Browser acceptance remains pending because the installed Chrome CDP fixture could not start within its 10-second bound (empty stderr); the local web server port bind was also denied in sandbox and succeeded only far enough under approved elevation for the Chrome startup attempt. Do not treat browser checks or package-flow screenshots as complete.

## .35 verification checkpoint

Implementation checkpoint `79dc762` is local and unverified. Inventory engine tests had passed 40/40 before the fixture update. Browser verification is blocked independently of inventory logic: installed Chrome did not create its CDP port file within 45 seconds, and bundled Chromium did not become ready over Playwright's pipe transport within 20 seconds. Captured diagnostics showed empty browser output and no endpoint; fixture cleanup removed the task-owned profiles/processes. Do not claim browser acceptance or publish until the minimal smoke passes.

## .35 integration verification

The `.35` exception ledger is included in supported JSON backup/restore. A focused browser test exposed that restore updated persisted `state` but left the long-lived inventory engine bound to its pre-restore model. Successful restore now reinitializes the engine from imported state; restore failure reinitializes it from the preserved prior state. This preserves immediate UI consistency as well as persisted data.

The shortage confirmation captures product availability/requirements and reopens with renewed confirmation when the plan materially changes before commit. A browser regression verifies a 20 mL restock while an 80 mL shortage dialog is open: the new 60 mL shortfall requires a second explicit confirmation, only current recorded stock is deducted, and the remainder is an exception.
