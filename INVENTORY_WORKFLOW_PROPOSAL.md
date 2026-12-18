# LND Inventory Modes — Owner Review Proposal

## Superseding implementation status — DEV .34

The historical proposal below documents earlier .20/.21 inventory findings and is not the current interface/model specification. The owner-approved .27 redesign and .34 opened-stock refinements supersede it. Current Packaged mode extends the shared Basic engine and has no active Advanced/container workflow. Opened stock is attributed to packaging definitions and consumed FIFO; shared legacy opened stock is migrated exactly once using the approved preferred/latest-evidence/largest-package priority. Packaged UI has By Packaging and By Product views. See `INVENTORY_ARCHITECTURE.md` and the .34 entries in `DECISIONS.md`, `ACCEPTANCE.md`, and `DEVELOPMENT_STATUS.md` for current behavior and evidence.


**Status:** Owner approved implementation on 2026-12-15. Current DEV work is an unpublished local .21 candidate; Stable v16.5.10 and published DEV .20 remain unchanged. The original .20 source findings below are historical audit evidence; current implementation and verification status are recorded at the end of this document.

## What the current DEV code does

Confirmed by inspection of the published .20 source (`index.html`):

- The active inventory model is a single `state.inventory` object with `products`, liquid `packages`, dispensing `containers`, `defaults`, and a movement list. It also has reorder thresholds, service-specific consumption rules, and per-load detergent/fabcon choices. There is no Disabled/Basic/Advanced mode setting.
- Multiple detergent and fabric-conditioner products are supported. Product `type` distinguishes detergent and fabcon; brand, variant, and formulation are currently entered together in a free-form product name, rather than separate fields.
- The canonical inventory screen shows product totals, package/opened/container breakdowns, low-stock alerts, receive/adjust/manage actions, containers, and movements. Product deletion is blocked where existing movement/default/container references make deletion unsafe.
- Liquid replenishment currently requires a configured package type. Liquid physical adjustments modify the first package's opened quantity; replenishing a dispenser transfers stock from package stock to the container. The displayed total combines package and container quantities.
- Service consumption uses each load's selected products and the service's fixed or weight-based rule. Consumption reduces the selected default container and appends a movement. Movements are prepended and capped at 1,000 entries; the proposal must not claim the current movement list is an unlimited audit history.
- Automatic consumption is currently called by washer machine assignment. The visible `startStageWithoutMachine` path does not call it. Therefore consumption is not currently independent of machine assignment or operational tracking.
- `inventoryConsumed` is a load-level boolean duplicate guard. It is checked before asynchronous consumption and set after both product calls. Concurrent calls can pass the initial check; failed/cancelled per-product prompts are not reported back to the caller before the flag is set. The current guard is not a durable idempotency mechanism for each detergent/fabcon movement.
- Payment, release, and printing paths are not the current consumption trigger. Cancellation of a started transaction is blocked in favor of amendment; unstarted cancellation archives the transaction. The source inspection did not identify a stock reversal on cancellation or amendment. These paths should be covered explicitly before any approved deduction behavior is changed.
- Legacy `inventory.items` helpers remain in the file, but the later v15 migration replaces active global supply/render/consumption functions before normal interaction. The canonical UI and effective consumption path use products/packages/containers. Do not revive legacy helpers as a second engine.

These are code-path findings, not physical stockroom acceptance.

## Proposed mode model

Keep one inventory engine and one set of product IDs, stock balances, movements, service rules, and historical references. A mode should select the interface and allowed workflows, not fork storage or calculation logic.

| Mode | Proposed operator experience | Underlying records |
|---|---|---|
| **Disabled** | Hide inventory operations and suppress optional deductions. Show a clear owner-only setting to re-enable. | Retain products, packages, containers, rules, movements, and references unchanged. No reset or deletion on switching. |
| **Basic** | Product list, total stock, low-stock indicator, Receive, Adjust, and straightforward automatic deduction settings. Hide package/container mechanics and conversions in routine attendant screens. | Same canonical products, packages, containers, and movement engine. Any simplified liquid receive/adjust control must map to the existing stock components and write normal movements. |
| **Advanced** | Existing detailed package, dispenser/container, refill, service rule, and per-load configuration screens. | Same records and calculations as Basic. |

Recommended compatibility rule: existing installations without a mode value remain effectively **Advanced** until the owner changes the setting. This prevents an upgrade from silently hiding controls or changing deductions. Fresh-install default **Basic** is a proposal only; owner confirmation is needed because it affects setup and display.

Mode switching should change presentation/configuration only. It must not archive or rename products, alter a quantity, rewrite a movement, change a historical order snapshot/price, reset defaults, or couple inventory mode to Sales Recorder/Operations Tracking. Returning to Advanced should reveal the same detailed records. Disabled should not erase configuration or history.

### Products and replenishment

- Support any number of detergent and fabric-conditioner products, each with its own balance and threshold. Until a structured brand/variant design is approved, use the existing product name convention, for example `Ariel · Color · Liquid` or `Downy · Antibac · Fabcon`; keep product `type` as the existing detergent/fabcon category.
- Basic product setup: name, type, unit, opening quantity, low-stock threshold (optional), and optional default assignment. Owner configures standard product and consumption rule; attendant does not select products for every ordinary load.
- Basic stock list: one row per product with current total and low-stock indicator; `Receive stock` in a familiar unit, `Adjust` with required reason, and movement history. Advanced screens retain package-size receipts and transfers to dispensers.
- For liquid stock, the existing balance is split among unopened package volume, opened package reserve, and dispenser volume. A Basic “receive 1 L” control must post that quantity into an existing canonical component and a movement; a thin adapter over the current engine is preferred. Do not create a parallel scalar-only stock balance. The exact allocation rule needs implementation design and a reconciliation test.
- Replenishment is a positive receive movement. Physical count correction, spill, damage, or returned unused material is an adjustment with a reason. Corrections append movements; they do not delete prior consumption.

## Initial deduction trigger alternatives — historical proposal, superseded

This section records the initial alternatives before the owner decision. The final approved trigger rule is recorded under “Owner-approved trigger rule” below. Inventory deduction is controlled independently of machine assignment and inventory mode.

| Workflow | Proposed trigger | Must not trigger on |
|---|---|---|
| **Tracked order management** | First actual transition into washing / first “wash started” event. Call the same deduction operation whether a machine is assigned or the load starts without machine tracking. | Queueing, dryer assignment, payment, release, receipt/label printing, reload, repeated stage callback. |
| **Sales Recorder, immediate service** | Deduct once when the operator confirms the order **only if** confirmation means service/consumables are being used immediately. | Payment collection, release, reprint, page reload, cancellation after the event. |
| **Sales Recorder, deferred processing** | A single explicit “Supplies used / Start service” action at the actual start; if this extra tap is unacceptable, leave automatic deduction off rather than infer use from payment or release. | Order creation alone, payment, release, printing, reload. |
| **Disabled or deduction off** | No automatic movement. | Any order/stage/payment/release/print event. |

Recommendation: use first wash-start in tracked mode. For Sales Recorder, ask the owner whether orders are generally processed immediately at confirmation or held for later; do not silently choose a trigger. Do not deduct on payment or release because those events do not establish physical use.

### Duplicate prevention and failure handling

The future deduction operation should be a single idempotent domain command keyed by an immutable load/order ID plus a defined consumption event, for example `loadId + base-wash`. It should record both detergent and fabcon outcomes and the movement references together before reporting success. Replaying the event after reload, repeated stage action, payment, release, print, or retry must find the same event and do nothing. The user should receive a clear recoverable error if a required choice/refill is unresolved; it must not mark the whole load consumed after a failed product step. If retry behavior is permitted, it must resume incomplete work without duplicating already committed product movements.

Reprinting is always read-only for stock. Refill/stock transfer changes location, not total inventory. A correction is a new adjustment/reversal movement with reason and actor, never deletion of the original movement.

## Amendments and cancellations

- **Before the first deduction:** an approved amendment changes the order's current consumable selection/quantity and the eventual deduction uses that confirmed state. No stock correction is necessary because no deduction exists yet.
- **After deduction:** do not silently restore stock when an order is amended or cancelled. The physical product may already have been used. Preserve the original deduction. If a known quantity is physically returned/unused, record a separate owner-authorized adjustment with amount and reason; otherwise reconcile by physical count.
- **Cancellation before use:** do not deduct if the selected trigger has not happened. If canceled after deduction, retain the consumption and use a separate correction only for material actually returned.
- Existing non-refundable payments and cancellation safeguards remain unchanged; inventory handling must not alter financial records.

These rules are recommendations for inventory movements, not a change to the existing cancellation or financial policy.

## Suggested owner and attendant workflows

### Owner: initial setup

1. Select Disabled, Basic, or Advanced. Existing installations default to current Advanced behavior until explicitly configured.
2. Add each product once: product name, detergent/fabcon type, unit, opening quantity, optional low-stock threshold.
3. Select the usual detergent and fabcon defaults; set existing service quantity rules once.
4. Choose whether automatic deductions are enabled, and choose the trigger policy appropriate to the business workflow. Do not enable an ambiguous Sales Recorder trigger by default.
5. Review current totals and movement history before saving. No data is migrated or discarded.

### Attendant: Basic mode

```text
INVENTORY
  Ariel · Color · Liquid       6.4 L   LOW
  Breeze · Regular · Liquid    9.0 L
  Downy · Antibac · Fabcon     3.1 L

  [Receive stock]  [Adjust]
  Recent movements
```

Receive stock: choose product → enter quantity in the familiar unit → confirm. Adjust: choose product → enter +/- count difference → choose reason → confirm. Ordinary order entry uses configured defaults with no extra product-selection step. Advanced package/container detail stays available to the owner in Advanced mode.

### Owner: Advanced mode

```text
INVENTORY                         SERVICE CONSUMPTION
Products | Packages | Containers  Full load: configured detergent + fabcon
Product totals and thresholds     Per-service quantity rules
Package receipt → transfer        Per-load override (existing capability)
Movement history                  Defaults and low-stock thresholds
```

Advanced keeps the existing detailed workflow; it is not a separate stock engine.

## Historical review questions (superseded by owner approval)

1. Should fresh installations default to Basic, while existing installations preserve Advanced/current behavior?
2. In Sales Recorder, does order confirmation mean consumables are used immediately, or is a separate start/supplies-used action needed? Should deduction remain off where this is uncertain?
3. Should Basic mode support opening stock for detergent/fabcon as a one-time setup quantity and make simple receipts directly in liters/mL while the engine retains its package ledger internally?
4. In Disabled mode, should the owner still be able to open a read-only historical stock/movement view, or should the whole inventory area be hidden except for the mode setting? Data remains retained either way.
5. For amendments/cancellations after deduction, confirm that physical count/returned-unused adjustments are manual, reasoned movements and never automatic refunds of stock.

## Approved acceptance criteria for implementation

- Existing profiles/records upgrade without changed stock, product IDs, movement history, defaults, service rules, historical orders, or prices.
- Mode switches preserve identical underlying product balances and movement history; Advanced reveals existing detail after switching back.
- Basic supports multiple detergent/fabcon products with independent balances, thresholds, receive and reasoned adjustments without exposing package/container mechanics to attendants.
- Disabled prevents automatic deductions and retains all inventory data.
- Selected deduction trigger behaves identically with/without machine assignment and is independent of Operations Tracking.
- Duplicate/replayed/reload/payment/release/reprint/stage actions create no duplicate movement; retry after a partial failure is safe.
- Amendments and cancellation follow the approved before/after-consumption rules.
- Offline persistence, backup/restore, roles/permissions, reconciliation totals, low-stock alerts and historical data are covered by deterministic tests. Physical acceptance verifies the proposed attendant workflow with synthetic operations.


## Owner-approved implementation record — v16.5.10-dev.2.2.21 (local, unpublished)

The owner approved one shared inventory engine with presentation modes and the policies in the latest instruction. Implementation uses the existing `state.inventory` products, package/container quantities, service rules, defaults and movement list. No parallel engine or migration of existing stock was introduced.

### Implemented locally

- Fresh installations default to Basic. Existing inventories without a stored mode migrate to Advanced. Disabled is an explicit owner selection. Mode and automatic-deduction controls are independent of operating/tracking preset fields.
- Basic presents stock totals, low-stock threshold, estimated loads where a per-load usage value exists, Receive, Adjust, Configure, and simplified recent movements. Product setup/configuration supports detergent, fabric conditioner and custom categories with mL, g, servings and pieces; existing package/container data remains stored and is surfaced again in Advanced.
- Basic stock changes append movements; mL stock is represented by the existing package balance fields, and other units by the existing product quantity fields. The default detergent/fabcon selectors continue to use the existing inventory defaults.
- Advanced retains the existing package, container, unit-conversion, service consumption-rule and detailed movement UI.
- Disabled hides Inventory navigation, stops new deductions and exposes owner-only read-only stock/movement history in Settings. Orders record their inventory mode/auto state at creation so orders created while disabled are not backfilled after re-enabling.
- Deductions now preflight the complete load plan, synchronously apply stock and movements, and persist an event status. Repeated calls and reload/retry do not duplicate an applied event. Insufficient stock leaves the whole event pending without partial stock changes. Payment/release/print-style calls are rejected as non-trigger events.
- Trigger is snapshotted for each new load: Operations Tracking OFF (Sales Recorder and Basic Order Management) deducts on successful Confirm Order; ON deducts on relevant consumption-stage start, with or without machine assignment. Automatic deduction OFF and Disabled inventory use manual movements only. A later preset change cannot rewrite the trigger or repeat an applied event. Stage and deduction save together. Amendments deduct only positive deltas; reductions retain already-consumed stock. Cancellation defaults to “used”; “unused” creates a compensating movement after reason/authorization and duplicate-restoration guards.
- Establishment support is a separate General setting, OFF by default. Its only current implementation dependency is the New Order customer-type selector; saved business customer records and historical transaction objects are retained while it is hidden. Re-enabling restores the selector. No establishment filter or dedicated Customers-page control exists in the current source.

### Workflow sketches

```text
BASIC OWNER
Settings → Inventory mode: Basic
Services → choose default detergent / fabcon; retain service quantity rules
Inventory → Add stock item / Receive / Adjust / Configure threshold and usage
Orders → normal service and configured consumables; no repeated product choice

BASIC ATTENDANT
Inventory → current quantity · low-stock cue · Receive (if permitted)
New Order → configured standard consumables
Stage/confirm event → one recorded deduction when that workflow has a supported trigger
```

```text
ADVANCED OWNER / ATTENDANT
Inventory → Products | Packages | Containers | detailed Movements
Services → existing per-service consumption rules and defaults
Operations → start wash (with or without a machine) when tracking is enabled
```

### Verification so far

- JavaScript syntax check: all inline scripts pass after correcting the migration call that previously referenced a function-local variable outside its scope.
- The final one-worker Playwright suite passed 90/90 (zero skips/flakes), including 22 M4 tests. It covers the Basic Order Management confirmation trigger, Sales Recorder confirmation, tracked stage start with and without a machine, trigger snapshots and deduplication after tracking settings change. Results are in `artifacts/tablet-ux/v16.5.10-dev.2.2.21-final-90/`.
- Synthetic-only tests; one headless worker; isolated local port 4174; artifacts directed to `/private/tmp` during execution. No Stable/DEV publication, Printer Bridge, actual business data, DNS, backend, or GuestPix was modified.

### Owner-approved trigger rule — 2026-12-15

The owner resolved the prior mismatch: Operations Tracking OFF means successful order confirmation triggers automatic deduction, including Basic Order Management; Operations Tracking ON means the relevant consumption-stage start triggers deduction independently of machine assignment; automatic deduction OFF means manual movements only. No separate stage action was added for tracking-disabled workflows. Regression verifies trigger snapshots, wrong-trigger rejection, duplicate calls, and retries after tracking settings change.

### Remaining acceptance

- Automated acceptance is complete at 90/90; only physical M1–M4 acceptance remains.
- Verify exact candidate commit/version/cache pairing and preserve .20 as rollback before requesting DEV publication approval.
- Owner physical session on the Infinix tablet at 1097×634 and reduced-height landscape: M1–M4 affected layout, Settings toggle, inventory mode/read-only visibility and Basic screen touch/readability. Do not modify existing shop stock; use an isolated synthetic dataset for actions.
- Existing owner-confirmed Gate 4 drawer exceptions remain deferred, not passes. Stable v16.5.10 remains accepted production baseline.

## Approved implementation and verification checkpoint — 2026-12-15

The owner approved implementation of the inventory workflow described above. The local .21 candidate implements the shared-engine Disabled/Basic/Advanced modes, safe migration defaults, Basic stock UI over existing records, preservation across modes, exact-once event deductions with preflight/retry, the approved confirmation/stage triggers, amendment reconciliation, compensating cancellation returns, and disabled-by-default establishment support. Targeted tests are in `tests/inventory-m4.spec.mjs`; the final complete suite passed 90/90. This is an implementation status, not physical acceptance or deployment.

The prior Basic Order Management trigger mismatch was resolved by the owner-approved confirmation trigger whenever Operations Tracking is disabled. No owner decision remains for M4 trigger behavior.

## v16.5.12 accuracy/roles audit and Packaged-mode proposal — 2026-12-16

### Current findings versus new work

The existing engine uses one shared `state.inventory` model across Basic and Advanced presentation. It stores product balances, packages, containers, movement records, thresholds, consumption rules and per-order/load deduction plans. Automatic consumption has a whole-plan shortage preflight, synchronous product/movement updates, a persisted applied marker and event/movement identifiers; the approved Dot shortage/cancel/restock/retry regression remains in `tests/inventory-m4.spec.mjs`. The scoped .26 audit adds validation before preflight for missing products, non-finite/non-positive amounts, unit mismatch and invalid/negative stock. It also removes the movement-history truncation at 1,000 records. Synthetic focused checks pass for invalid plans producing no stock/movement mutation and retaining 1,005 additional movements.

The owner has authorized M3 audit and correction. Full M3 still requires coverage across multi-product atomicity, interrupted/reload retry, amendments, cancellation returns, manual adjustment, package transfer/conversion, mode switch, offline persistence, and balance-versus-movement reconciliation. Do not imply that a targeted check establishes the whole audit.

M4/M5/M6 currently add an approaching-low threshold, owner/manager-only detailed stock-history access, compact status summary/filter/search/sort controls and a separate Stock History presentation. The category/status/sort UI check passed once. A real focused M6 run found the stock list remains visible after selecting Stock History; a direct-tab handler correction is unverified. Other attempts stopped before page creation on intermittent Playwright browser fixture setup. No M6 pass is claimed. Custom item creation/persistence/filter checks remain in the retained Basic Inventory regression, with new v26 category persistence extension still to run.

### Proposed Packaged mode — approved, implementation in progress (2026-12-16)

Reuse the same products, package/container balances, movement ledger and deduction engine. A Packaged-mode view is a breakdown of existing quantity: unopened package counts multiplied by package size plus opened base-unit quantity. Package opening is a transfer (unopened count down; opened quantity up by exactly package size) with zero net quantity; later consumption is a separate negative movement. Persist an idempotency/event key and perform transfers and all product deductions atomically. On shortage, leave all products and package counts unchanged and leave the operation pending/cancellable.

Mode-switching should be presentation/policy-only. Disabled stops new deductions; Basic keeps loose/base-unit stock without showing package/container details; Packaged displays configured package sizes and opened quantity; Advanced exposes current detailed controls. Preserve every existing product, package, container, movement, threshold, consumption rule and price. Existing quantity with no package breakdown remains loose/unclassified base-unit stock; never infer package counts or discard it. Switching back to an earlier mode must reconstruct its prior controls from retained data.

Owner-approved deterministic selection: consume opened stock first; choose the smallest single package sufficient for the deficit; if no single package is sufficient, minimize package count, then excess, with stable package-ID tie-break. Automatic opening is the default. Attendant Select is owner-configurable and appears only when opened quantity is insufficient, with one prompt supporting multiple package selections. The attendant receives no general stock adjustment rights.

The pre-.27 `take` path consumed containers and opened packages in array order without a separate transfer movement. Local .27 code now routes managed package stock through deterministic package selection and the existing deduction transaction, and records package transfers separately after successful consumption. This change has not passed browser regression yet. Non-mL items retain loose stock and only use package accounting once explicitly configured. Verify all package/mode combinations before treating this work as accepted.

Physical/device acceptance remains distinct from automation. The v16.5.12 code is local and unpublished; Stable v16.5.11 remains untouched.

### Owner-approved Packaging Reconciliation requirement — 2026-12-16

Local .27 adds an owner-only **Reconcile Packaging** action. It reclassifies total quantity across loose stock, opened quantities and unopened package counts; it requires zero net change, rejects negative/fractional counts, applies changes atomically, and records a `packaging_reconciliation` movement with timestamp, actor, reason and full before/after quantities. Actual physical quantity discrepancies remain in Stock Adjustment. This implementation remains unverified.

Acceptance must cover repeated automatic package openings and consumption, reload, mode switching, total preservation, full before/after snapshots, fractional/negative rejection, non-zero-net rejection, owner-only authorization, retry/idempotency, and unchanged historical transaction/payment entries.

### Candidate provenance

The final .21 application implementation commit is `53c5db40197436ca981840b54fdd44d08509c68a` on `feature/stable-v16.5.11-m1-m3`, descending from .20 via the local M4 implementation commit. It remains unpublished. The final 90/90 results and screenshots are in `artifacts/tablet-ux/v16.5.10-dev.2.2.21-final-90/`; physical acceptance remains pending.

### .22 shortage recovery correction — 2026-12-15

The .21 washer-stage flow invoked deduction after changing the load to an active stage. A whole-plan shortage could therefore leave the load appearing started while the event remained pending, which constrained cancellation and recovery. The .22 correction preflights and applies the event before the washer-stage mutation. If stock is short, there are no stock or movement changes, the order remains queued/not started, and cancellation remains available. With stock available, the existing atomic/idempotent event is applied once before the stage begins. The correction covers both machine-assigned and no-machine starts; tracking-disabled confirmation semantics are unchanged.

The Dot synthetic regression covers shortage with and without machine assignment, cancellation with reason/authorization, synthetic restock, retry with a replacement order, reload replay, no partial deductions, no premature stage progression, and no duplicate movements. The final consolidated suite passed 91/91 and the expanded Dot regression passed a focused rerun 1/1. Candidate .22 is local and unpublished; physical M1–M4 acceptance is pending.
# Owner decision gates closed — implementation underway (2026-12-16)

The owner approved Packaged mode, automatic package opening by default, attendant selection as an owner-configurable alternative, and owner packaging reconciliation. See DECISIONS.md for the exact selection rule and safeguards.

## Approved accounting behavior

- Continue using the existing inventory engine and product/movement records.
- Opened containers and package stock are consumed before unopened packages.
- Package opening is a zero-net transfer recorded separately from consumption.
- Automatic selection chooses the smallest single package sufficient for the deficit. If multiple are required, minimize package count, then minimize excess; stable package IDs break ties. No automatic path asks attendants to choose.
- When the owner selects attendant choice, one prompt allows selecting one or several available package counts only when opened stock is insufficient.
- Shortage or cancellation leaves all stock unchanged and does not mark consumption complete. A retry applies once.
- Owner/admin reconciliation corrects unopened/opened/loose stock distribution only; it must preserve total quantity. Actual discrepancies remain in Stock Adjustment. Reconciliation records all before/after quantities, actor, time and required reason.
- Existing unclassified quantity is retained as loose stock. Package definitions start at zero quantity; owners can reconcile existing total stock into package distribution without changing the total. Switching inventory mode does not remove package or loose-stock data.

## Initial implementation checkpoint (superseded by final evidence below)

Local .27 code and targeted tests have been added, but no browser test has completed. The latest headless run stalled during Chromium fixture launch before any page navigation. Do not treat this as an application pass/failure. Verify zero-net transfers, multi-product atomicity, shortages, retry/reload, mode switching, attendants' permissions, package reconciliation, and the M6 Stock History tab after browser launch reliability is restored.

### Final local .27 automated evidence — 2026-12-16

The consolidated one-worker suite now passes **129/129**, including the prior 111 tests and targeted mode, transfer, shortage, retry, amendment, reconciliation, history, permissions and offline checks. The multiple-opening fixture independently verifies a 2,000 mL starting balance minus 30 mL and 700 mL consumption, requiring two package openings and leaving 1,270 mL across all mode switches/reload. Post-deduction amendment assertions distinguish base consumption (`-30`) from amendment consumption (`-520`). The owner-only packaging reconciliation and Stock History panel switch also pass. See `ACCEPTANCE.md` for the full verification result and browser environment note. These are synthetic automated results, not physical acceptance.
# Current disposition — superseded by approved inventory redesign — 2026-12-16

Earlier proposal material describing Disabled/Basic/Packaged/Advanced, container-backed Packaged mode, or retained Advanced workflows is historical and superseded. The owner now directs Disabled, Basic, and Packaged only, with Packaged extending Basic on one shared accounting engine. See `INVENTORY_ARCHITECTURE.md` for the authoritative model and `DECISIONS.md` for the approved accounting and migration rules. No second inventory engine, active container workflows, or hidden operational Advanced mode should be implemented.
