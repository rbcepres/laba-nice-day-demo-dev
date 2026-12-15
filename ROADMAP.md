# LND Roadmap

## Current MVP gates

1. **Core functionality — complete.** Sales Recorder and configurable Basic Order Management remain in one application.
2. **Workflow improvements — complete.** Counter checkout, itemized charges, cash tender/change, compact layout, and accepted workflow presets.
3. **Owner monitoring — implemented and automated checks retained.** Separate order-sales and collections reporting, current outstanding amounts, ledger, and reconciliation behaviors.
4. **Physical device acceptance — closed with owner-approved exceptions.** DEV .19 is published at e96d0acdd9c521beba5e5078a33851707afbced4; .18 is the immediate DEV rollback target. Owner reports tablet-only acceptance 12/12 PASS, listed physical printing/offline/recovery checks PASS, and transport PASS (MTU 240, 237-byte acknowledged chunks, successful callbacks). Cash drawer Cash and GCash-only tests were explicitly deferred by the owner; they are not recorded as passes. The attendant has physical drawer keys. No remediation is scheduled unless separately requested.
5. **Production readiness — complete.** Owner verified a fresh off-device Stable JSON backup and approved deployment. Stable v16.5.10 is published at the existing URL; see RELEASE_READINESS.md.
6. **Pilot and actual business use — in progress.** Stable v16.5.10 is deployed; Gate 6 remains open pending owner production smoke results.

## Approved current MVP decisions

- Keep separate Order Sales (order creation date) and Collections (actual payment date); do not add reporting-basis configuration.
- Preserve payment ledger, permissions, release safeguards, and existing saved preferences.
- Browser-local offline behavior is mandatory for the current MVP; no cloud synchronization is implemented.
- DEV and Stable isolation remains a separate browser-profile/device workaround during MVP. Do not change public URLs, DNS, or hosting without approval.
- Prewash is a PHP 100 load add-on. .17 migration adds it only if no existing Prewash definition is present; customized definitions are preserved.
- .19 is the published DEV candidate for reduced-height landscape navigation/New Order and landscape receipt/label preview layout. It retains the .18 rollback target and preserves local data/business semantics. Gate 4 is now closed with the owner-approved drawer exceptions recorded; no further MVP feature development is in scope before Stable promotion.
- Owner reports Android native keyboard behavior as device-level; retain current handling, with no custom keypad or keyboard redesign for .19.
- For .19, use landscape two-column receipt and load-label previews at wide landscape viewports; keep print/dismiss controls in the order/control column and the preview independently scrollable. Portrait and narrower layouts remain single-column. Receipt/label formatting, payload generation, payment values and Printer Bridge integration are unchanged.

## Stable v16.5.10 deployment record

Published from commit 1a4a28492fe1844cde81508b27884d87d8bc597f. GitHub Pages deployment 8553823134 succeeded. Live app/cache versions match at v16.5.10 and lnd-demo-v16.5.10. Gate 6 is open until the owner confirms production smoke checks. Gate 4 drawer exceptions remain deferred and are not passes.

## Gate 4 record

Gate 4 is closed with explicit owner-approved exceptions: the physical drawer-on-Cash and no-drawer-on-GCash tests were not run and are not passes; the attendant has physical keys. Printer transport diagnostics passed at MTU 240 and 237-byte chunks with successful callbacks. See ACCEPTANCE.md and OWNER_DEVICE_ACCEPTANCE.md.

## First-priority post-production UX corrections

These are the first-priority post-production UX fixes after Stable promotion. They remain explicitly deferred and are not included in v16.5.10:

- Correct the expanded Standard Consumables layout so text does not wrap excessively or displace Customer & Service.
- In Items & Charges, show unmodified consumables as “Consumables: Standard”; for customized consumables use recognizable detergent/fabric-conditioner emojis and concise configured product names, preserving per-load associations.
- In landscape New Order, keep panel positions stationary, allow panel content to scroll internally, and keep Payment/checkout controls fixed and accessible.
- Keep the Settings category rail stationary while category content scrolls.

### Next Stable iteration — custom-domain migration (deferred)

Retain the existing production GitHub Pages URL for the v16.5.10 promotion. Defer lnd.rbcepres.com until a later Stable iteration. That project must plan and explicitly approve:
- Cross-origin migration or export/import of existing browser-local business data, with verification and rollback before switching origins.
- Separate DEV and Stable browser storage and service-worker isolation after the origin change.
- PWA installation/update impact, offline operation and Printer Bridge integration at the new origin.
- DNS/hosting cutover and rollback procedure.

No DNS, hosting, public URL, storage or application architecture changes are part of the current release.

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

Potential later backlog (unapproved until prioritized): daily cash closing/reconciliation; customer history; report export; expense/profitability; inventory extensions; notifications; multi-branch; and mobile-controlled build/deploy/rollback. Do not start these during MVP release preparation or pilot without approval.
