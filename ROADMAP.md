# LND Roadmap

## Current MVP gates

1. **Core functionality — complete.** Sales Recorder and configurable Basic Order Management remain in one application.
2. **Workflow improvements — complete.** Counter checkout, itemized charges, cash tender/change, compact layout, and accepted workflow presets.
3. **Owner monitoring — implemented and automated checks retained.** Separate order-sales and collections reporting, current outstanding amounts, ledger, and reconciliation behaviors.
4. **Physical device acceptance — in progress.** DEV .18 is published; .17 remains recoverable. Local .19 corrects reduced-height regular-Chrome layout and adds landscape receipt/label preview columns. Consolidated Playwright passed 63/63; publication and physical retest remain pending. Infinix XPAD 30 owner review must verify PWA launch mode, reduced-height navigation/checkout, and preview layout. Cards/List geometry and New Order Prewash also remain on the outstanding .18 physical checklist. Amend Order, offline and printer/drawer acceptance remain open. See `OWNER_DEVICE_ACCEPTANCE.md`.
5. **Production readiness — pending Gate 4.** Reassess business-data protection, pre-upgrade backup, compatibility, deployment and rollback procedure; request explicit owner approval before Stable promotion.
6. **Pilot and actual business use — pending release approval.** Perform smoke tests and support initial operation only after an authorized Stable release.

## Approved current MVP decisions

- Keep separate Order Sales (order creation date) and Collections (actual payment date); do not add reporting-basis configuration.
- Preserve payment ledger, permissions, release safeguards, and existing saved preferences.
- Browser-local offline behavior is mandatory for the current MVP; no cloud synchronization is implemented.
- DEV and Stable isolation remains a separate browser-profile/device workaround during MVP. Do not change public URLs, DNS, or hosting without approval.
- Prewash is a PHP 100 load add-on. .17 migration adds it only if no existing Prewash definition is present; customized definitions are preserved.
- .18 remains the published DEV baseline. .19 is a narrowly scoped local correction for reduced-height landscape behavior and PWA launch diagnosis; feature development freezes after this correction pending physical acceptance.
- Owner reports Android native keyboard behavior as device-level; retain current handling, with no custom keypad or keyboard redesign for .19.
- For .19, use landscape two-column receipt and load-label previews at wide landscape viewports; keep print/dismiss controls in the order/control column and the preview independently scrollable. Portrait and narrower layouts remain single-column. Receipt/label formatting, payload generation, payment values and Printer Bridge integration are unchanged.

## Remaining Gate 4 owner evidence

Use `OWNER_DEVICE_ACCEPTANCE.md` once, on the owner phone and dedicated Infinix tablet. It covers the .17 navigation/action/settings changes, Amend Order safeguard, Prewash price/quantity/order-total/receipt itemization, offline use, and still-pending physical printing/drawer recovery. Do not repeat accepted automated financial or backup workflows.

## Deferred until after Stable promotion

- Pin the New Order payment panel so it remains stationary while other order content scrolls.
- Add an Unpaid / PHP 0 quick selection alongside cash received suggestions.
- Consolidate compatible identical receipt add-ons (for example, “Add-on: Prewash ×3”) only when unit prices match; preserve individual underlying charges, historical prices and totals.
- Add immediate partial-match customer search across name, contact number and address.
- Review receipt payment labels, especially Cash, Amount Paid, Cash Received and Change; preserve the current payment calculations and disclose legacy data without inventing tender values.

## Post-MVP direction — planning only, no implementation authorized

After pilot feedback, evaluate offline-first infrastructure while preserving accepted UI/UX and business workflows. Requirements include durable local storage, authenticated business/employee identities, authorization, transaction integrity, an idempotent sync queue, conflict/reconciliation flows, backup/recovery, audit history, environment isolation, monitoring, printing, and operating cost.

The owner-approved single active Operations Control device model remains a future design requirement: normal write control belongs to one authorized business-location/device combination; other devices monitor or perform allowed administration. Design safe transfer, emergency takeover, late/conflicting transaction retention, and audit trail before implementation. IndexedDB is only a candidate local store; no stack is selected.

Potential later backlog (unapproved until prioritized): daily cash closing/reconciliation; customer history; report export; expense/profitability; inventory extensions; notifications; multi-branch; and mobile-controlled build/deploy/rollback. Do not start these during Gate 4.
