# LND Roadmap

## Current MVP gates

1. **Core functionality — complete.** Sales Recorder and configurable Basic Order Management remain in one application.
2. **Workflow improvements — complete.** Counter checkout, itemized charges, cash tender/change, compact layout, and accepted workflow presets.
3. **Owner monitoring — implemented and automated checks retained.** Separate order-sales and collections reporting, current outstanding amounts, ledger, and reconciliation behaviors.
4. **Physical device acceptance — in progress.** DEV .19 is published from Pages source commit `e96d0acdd9c521beba5e5078a33851707afbced4`; .18 remains the immediate rollback target at `75ef473f01aa5c0d2aef180b263fa02f5f13d5da`. Consolidated Playwright passed 63/63. Infinix XPAD 30 owner review must verify PWA launch mode, reduced-height navigation/checkout and receipt/label preview layout. Cards/List geometry, New Order Prewash, mixed-payment receipt accuracy, Amend Order, offline operation and printer/drawer acceptance remain open. See `OWNER_DEVICE_ACCEPTANCE.md`.
5. **Production readiness — pending Gate 4.** Reassess business-data protection, pre-upgrade backup, compatibility, deployment and rollback procedure; request explicit owner approval before Stable promotion.
6. **Pilot and actual business use — pending release approval.** Perform smoke tests and support initial operation only after an authorized Stable release.

## Approved current MVP decisions

- Keep separate Order Sales (order creation date) and Collections (actual payment date); do not add reporting-basis configuration.
- Preserve payment ledger, permissions, release safeguards, and existing saved preferences.
- Browser-local offline behavior is mandatory for the current MVP; no cloud synchronization is implemented.
- DEV and Stable isolation remains a separate browser-profile/device workaround during MVP. Do not change public URLs, DNS, or hosting without approval.
- Prewash is a PHP 100 load add-on. .17 migration adds it only if no existing Prewash definition is present; customized definitions are preserved.
- .19 is the published DEV candidate for reduced-height landscape navigation/New Order and landscape receipt/label preview layout. It retains the .18 rollback target and preserves local data/business semantics. Feature development is frozen pending physical acceptance.
- Owner reports Android native keyboard behavior as device-level; retain current handling, with no custom keypad or keyboard redesign for .19.
- For .19, use landscape two-column receipt and load-label previews at wide landscape viewports; keep print/dismiss controls in the order/control column and the preview independently scrollable. Portrait and narrower layouts remain single-column. Receipt/label formatting, payload generation, payment values and Printer Bridge integration are unchanged.

## Remaining Gate 4 owner evidence

Use `OWNER_DEVICE_ACCEPTANCE.md` once, on the owner phone and dedicated Infinix tablet. It covers the .17 navigation/action/settings changes, Amend Order safeguard, Prewash price/quantity/order-total/receipt itemization, offline use, and still-pending physical printing/drawer recovery. Do not repeat accepted automated financial or backup workflows.

## Deferred until after Stable promotion

- Pin the New Order payment panel so it remains stationary while other order content scrolls.
- Add an Unpaid / PHP 0 quick selection alongside cash received suggestions.
- Add immediate partial-match customer search across name, contact number and address.

### Receipt Presentation & Payment Clarity — post-production only

- Add adaptive Cash, GCash, and mixed-payment breakdowns.
- Hide payment fields that do not apply to the transaction.
- Distinguish previous payments from current payments where applicable.
- Consolidate identical add-ons only when historical unit prices are compatible; retain underlying charge records, prices and totals.
- Integrate payment verification status when Payment Ledger Gate 2 is implemented.
- Review the meaning and wording of Cash, Amount Paid, Cash Received and Change without changing accepted calculations or fabricating legacy tender values.

### Configurable Inventory Management — post-production assessment and planning only

- Assess and reuse current inventory functionality before proposing structural changes. Evaluate Disabled, Basic and Advanced modes. These modes must remain independent of operational-tracking presets.
- Basic mode should support multiple detergent and fabric-conditioner brands, variants and types with independent stock quantities; simple replenishment and adjustments; low-stock thresholds; and optional automatic deductions.
- Minimize attendant work by retaining configured standard consumables.
- Preserve existing inventory records, movement history and pricing when modes change. Plan compatibility and recovery before implementation.

## Post-MVP direction — planning only, no implementation authorized

After pilot feedback, evaluate offline-first infrastructure while preserving accepted UI/UX and business workflows. Requirements include durable local storage, authenticated business/employee identities, authorization, transaction integrity, an idempotent sync queue, conflict/reconciliation flows, backup/recovery, audit history, environment isolation, monitoring, printing, and operating cost.

The owner-approved single active Operations Control device model remains a future design requirement: normal write control belongs to one authorized business-location/device combination; other devices monitor or perform allowed administration. Design safe transfer, emergency takeover, late/conflicting transaction retention, and audit trail before implementation. IndexedDB is only a candidate local store; no stack is selected.

Potential later backlog (unapproved until prioritized): daily cash closing/reconciliation; customer history; report export; expense/profitability; inventory extensions; notifications; multi-branch; and mobile-controlled build/deploy/rollback. Do not start these during Gate 4.
