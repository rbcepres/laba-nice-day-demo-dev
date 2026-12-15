# LND Roadmap

## MVP release baseline

MVP completion is **100%: all six gates are closed**. Accepted production baseline: Stable v16.5.10, commit 1a4a28492fe1844cde81508b27884d87d8bc597f, GitHub Pages deployment 8553823134, existing URL https://rbcepres.github.io/laba-nice-day-demo/.

Gate 4 exceptions are retained explicitly: Cash drawer activation on Cash and non-activation on GCash-only were not physically tested and are not passes. The owner deferred both tests and any remediation; the attendant has physical keys. Transport acceptance passed at negotiated MTU 240, 237-byte acknowledged chunks, and successful write callbacks. Gate 6 owner smoke passed for launch/version, records/payments/settings/reports, offline reload and reconnect integrity.

All items below are proposed post-MVP work for review. No new implementation scope is approved by this roadmap. Estimates are rough engineer-days, exclude owner scheduling, and are not commitments. The next Stable iteration should prioritize the already approved UX corrections and custom-domain migration.

## Proposed milestones

### P0 — Immediate post-production UX corrections

**Scope:** Fix the malformed expanded Standard Consumables layout; show “Consumables: Standard” for unmodified quantities and concise configured detergent/fabric-conditioner names with recognizable emojis for customized quantities, preserving per-load associations; keep landscape New Order panel positions stationary with internal content scrolling and fixed Payment/checkout controls; keep the Settings category rail stationary while category content scrolls.

**Estimate:** 3–5 engineer-days implementation, plus 1–2 days regression/device acceptance.

**Dependencies:** Work from the accepted Stable v16.5.10 behavior and existing data model; no new consumable schema. Use the dedicated tablet viewport and preserve phone/portrait behavior.

**Acceptance:** At 1097×634 and reduced-height landscape, all four layouts pass geometry and touch/readability checks; service and customer information do not shift unexpectedly; per-load associations, prices, receipts and payment behavior are unchanged; portrait/phone layouts and offline persistence regressions pass.

### P0 — Custom domain and browser-origin migration for the next Stable iteration

**Scope:** Evaluate and, after a separately approved cutover, migrate Stable to lnd.rbcepres.com. Preserve the existing GitHub Pages URL until migration acceptance. Plan data export/import across origins and enforce DEV/Stable storage and service-worker isolation.

**Estimate:** 5–10 engineer-days for migration tooling, rehearsal and cutover preparation, plus 1–2 days owner/device acceptance. DNS/hosting work and any additional effort depend on domain access and GitHub Pages feasibility.

**Dependencies:** UX P0 baseline; owner confirms DNS access and approves the cutover. Rehearse with synthetic data first. Before live migration, provide a verified backup and a validated export/import and rollback procedure. Browser-local records do not follow a changed origin automatically. Include IndexedDB proof images in the migration plan even though they are excluded from the accepted MVP JSON backup.

**Acceptance:** Synthetic rehearsal preserves orders, payments, customers, settings, inventory, audit/history data, printing configuration and proof images; import is validated before replacement; rollback is demonstrated; Stable URL and PWA installation are verified; offline operation and Printer Bridge communication pass; DEV and Stable no longer share storage or service-worker cleanup effects. DNS/custom-hostname changes remain unauthorized until a separate release approval.

### P1 — Counter workflow and receipt clarity

**Scope:** Retain the deferred pinned New Order payment panel and Unpaid / PHP 0 quick selection; add immediate customer search by partial name, contact number and address; improve receipt presentation for Cash, GCash and mixed payments; distinguish previous/current payments; hide irrelevant fields; group identical add-ons only when historical unit prices match; integrate verification state when Payment Ledger Gate 2 is approved.

**Estimate:** 4–7 engineer-days for the grouped UI items, plus 1–2 days regression and owner review. Payment Ledger Gate 2 integration is separate and requires its own estimate.

**Dependencies:** Confirmed existing financial rules and receipt field sources; preserve recorded-payment calculations, historical prices, payment verification and offline behavior.

**Acceptance:** Search filters immediately on partial matches without changing records; payment and receipt cases cover Cash, GCash, mixed, partial, historical and pending-verification records; incompatible add-on prices are never grouped; no print payload, ledger or financial total changes without approval.

### P1 — Data protection and operational controls assessment

**Scope:** Reassess backup/recovery including IndexedDB proof images; transaction history/audit trail; daily cash reconciliation/closing; opening float and Cash In/Cash Out. These are proposed candidates, not implementation commitments.

**Estimate:** 3–5 engineer-days discovery and business-rule confirmation; implementation estimate follows the selected scope.

**Dependencies:** Preserve current MVP data and append-oriented financial history. Owner approval is required for new accounting rules or changes to historical records.

**Acceptance:** Written scope distinguishes backup restore from audit history and cash reconciliation; each financial event and correction has an approved rule; restore rehearsals prove no partial replacement or silent data loss; no numeric reconciliation rules are invented.

### P2 — Configurable inventory assessment

**Scope:** Audit and reuse current inventory before considering Disabled, Basic and Advanced modes. Basic mode proposal includes independent detergent/fabric-conditioner products, variants and stock, replenishment/adjustments, low-stock thresholds and optional automatic deduction; inventory mode stays independent of operational-tracking presets.

**Estimate:** 3–5 engineer-days assessment; 8–15 engineer-days implementation if approved, plus regression/device validation.

**Dependencies:** Inventory source/data audit and owner confirmation of stock movement and deduction rules. Do not migrate or reset existing inventory as part of assessment.

**Acceptance:** Mode changes preserve existing products, movements and historical prices; stock calculations reconcile; standard consumables remain quick for attendants; offline operation and backup/restore work across modes.

### P2 — Printer Bridge hardening after restricted pilot

**Scope:** Revisit the existing v0.3.2.3 source for minimum loopback endpoint security and transport reliability changes. Preserve acknowledged writes and the accepted LND contract unless a physical issue demonstrates otherwise.

**Estimate:** Previously assessed 3–4 engineer-days security, 2–3 reliability, and 1–2 days physical iteration. Optional enhancements require separate scope.

**Dependencies:** Initial restricted single-shop pilot and an observed blocking issue or separate owner approval. Do not rebuild or change the accepted APK as part of this planning milestone.

**Acceptance:** Threat review covers loopback endpoints, CORS, drawer endpoint, request limits and dedicated-device controls; transport tests cover MTU failures/timeouts and printer behavior; physical receipts/labels/offline/recovery pass; APK provenance/signing and rollback are documented.

### P3 — Offline-first infrastructure design

**Scope:** Compare architecture options for central data, authentication/accounts/roles, durable local persistence, automatic synchronization, transaction integrity, audit, backup/recovery, environment isolation, monitoring, printing and cost. Design the agreed single active Operations Control device model.

**Estimate:** 8–12 engineer-days for discovery, options and technical design. No stack has been selected.

**Dependencies:** Actual pilot feedback, validated MVP workflows, cross-origin/data migration findings and owner approval of business/accountability rules.

**Acceptance:** Decision package defines identifiers and timestamps, durable local queue, idempotency, bidirectional sync, conflict/reconciliation, offline authorization limits, recovery, observability and cost; includes safe control transfer, emergency takeover, late transaction retention and audit; preserves UI/UX and workflows. IndexedDB remains a candidate, not a decision.

### P4 — Infrastructure foundation (conditional, estimate for planning only)

**Scope:** After design approval, deliver an initial vertical slice for the single shop tablet with authenticated business/employee access, durable local operations and automatic sync when online; other devices initially monitor according to permissions.

**Estimate:** 30–50 engineer-days as a low-confidence planning range after design, not a commitment. Re-estimate when the stack and slice are approved.

**Dependencies:** Approved P3 architecture, data migration and recovery plan, operating-cost approval, security review and separate implementation authorization.

**Acceptance:** Offline orders, sales, payments, partial payments and status changes survive restarts and sync idempotently; original and server receipt timestamps are retained; interrupted/conflicting transactions remain recoverable; sole operations write control persists through restart and temporary outage; safe transfer/takeover is audited; pilot cutover and rollback are rehearsed.

### Later candidates — require prioritization

Customer history, sales export, expenses/profitability, broader inventory, notifications, multi-branch support, daily cash closing beyond approved scope, white-labeling and mobile-controlled build/deploy/rollback remain candidates. Define business outcomes, dependencies and cost before estimating or implementation.

## Preserved product rules and limitations

- Order Sales uses order creation date; Collections uses actual payment date; balances remain monetary amounts. Do not change financial semantics without approval.
- The two drawer checks are owner-approved exceptions, not passes.
- The browser-local MVP has no server-side authentication or cloud synchronization. DEV/Stable use separate browser profiles/devices as the temporary workaround.
- JSON backup omits GCash proof images in IndexedDB; accepted for MVP, with full image backup/recovery required in future planning.
- Native Android keyboard size/mode remains an owner-attributed device limitation. No custom keypad or Screen Wake Lock is approved.
- Custom-domain, DNS, storage, service-worker and infrastructure changes are not approved for implementation by this roadmap.


## Approved post-MVP work — Stable v16.5.11 candidate scope

Owner approved M1–M3 implementation against the accepted Stable v16.5.10 baseline. Stable remains unchanged; the local DEV candidate is v16.5.10-dev.2.2.20 and has not been deployed. M4 is limited to assessment and workflow proposal; material inventory behavior awaits owner review. M5 and M6 remain gated by physical acceptance and explicit Stable approval.

1. **M1 — Landscape UX corrections (P0.1):** compact and stable expanded consumables/customer layout; standard/customized summary; independent panel scrolling; stationary Payment/checkout area; stationary Settings category rail.
2. **M2 — Counter usability (P1.1):** immediate partial matching of customer name, contact number and address; Unpaid / PHP 0 payment quick selection.
3. **M3 — Receipt presentation (P1.2):** adaptive Cash/GCash/mixed breakdown; distinguish applied payment, cash tender, change, and previous/current payments; hide irrelevant fields; group only compatible add-ons with identical historic unit prices; retain recorded data and print compatibility.
4. **M4 — Configurable inventory (P2.1):** audit the existing model, then present Disabled/Basic/Advanced workflows for owner review before any material behavior changes. Inventory mode must remain independent of Operations Tracking.
5. **M5 — Consolidated regression and physical acceptance:** reuse deterministic suite; owner verifies only affected physical workflows and other outstanding acceptance. Automated evidence does not replace hardware acceptance.
6. **M6 — Production readiness and Stable promotion:** revalidate data protection, compatibility, backup, rollback and release evidence; require explicit owner approval before promotion.

### Active AI-assisted effort estimate

Planning ranges are active execution hours; they exclude owner response time, procurement, physical-device availability, owner testing and release-approval waits. No infrastructure or paid-service work is included.

| Milestone | Active effort estimate | Owner/device time outside estimate |
|---|---:|---|
| M1 | 3–6 h | Tablet review of panel scrolling and consumables layout
| M2 | 2–4 h | Owner workflow review if search/quick-pick behavior needs clarification
| M3 | 3–6 h | Receipt review and any required printer-device check
| M4 | 5–9 h for audit and workflow proposal; implementation not estimated until review | Owner selects inventory modes/deduction rules
| M5 | 3–5 h automation consolidation and evidence; fixes re-estimated if found | Physical acceptance session, expected 1–3 h depending on findings
| M6 | 3–5 h readiness and promotion preparation | Owner backup confirmation and explicit deployment approval; wait time excluded

Estimates are planning ranges, not completion claims. Implementation of M1–M3 is present in the local .20 candidate; consolidated regression passed 68/68, including a final M1 summary refinement. Test results and screenshots are preserved in the candidate evidence directories. DEV publication and physical owner acceptance remain outstanding.

### M4 inventory audit — preliminary source findings

- Active v15+ inventory uses `inventory.products`, package stock, dispensing containers, product-linked movements, low-stock thresholds, configurable service consumption rules, per-load product selection, and optional operation-triggered consumption. Multiple products of detergent/fabcon types can exist; brand/variant/type distinctions are largely represented in names and product type rather than a structured variant hierarchy.
- No independent `inventoryMode` (Disabled/Basic/Advanced) setting was found. Inventory screens/capabilities and operational tracking are separate concepts, but automatic consumption is currently tied to machine/wash operational paths rather than a mode independent of tracking.
- Older helper definitions still reference `inventory.items`, but the later v15 IIFE replaces the global supply, consumption, and inventory-render functions before normal interaction; the legacy `useBag` and renderer helpers have no call sites in the current UI. The effective deduction helper uses products and containers. One unresolved workflow constraint remains: automatic consumption is invoked from the washer machine-assignment wrapper; the no-machine `startStageWithoutMachine` path does not visibly invoke it. Validate this when defining optional deductions independent of Operations Tracking. No inventory code was changed in .20.
- Owner review is required for whether Basic permits optional deductions without Operations Tracking, how Disabled mode treats existing stock and visible history, how archived products and configured consumables behave, and how prior movements/prices remain visible. Preserve records; do not infer or migrate stock silently.
