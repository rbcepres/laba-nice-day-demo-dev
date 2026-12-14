# LND Project Handover

## Gate 4 / Gate 5 checkpoint — 2026-12-15

Gate 4 is closed with owner-approved exceptions. The owner reports tablet-only acceptance 12/12 PASS (aggregate), Bridge readiness, physical receipt/reprint, individual/multiple labels, offline printing, reconnect, and reboot/background PASS. Transport diagnostics PASS: negotiated MTU 240, acknowledged chunk 237 bytes, successful write callbacks. Physical drawer-on-Cash and no-drawer-on-GCash tests were not performed; the owner explicitly defers both and any remediation. They are exceptions, not passes; the attendant has physical keys.

Gate 5 is prepared and awaits explicit Stable release approval plus a fresh owner backup. Current Stable source remains 63ff30144423048993189c2b4f0b3b7597170f44; live app/cache identifiers are v16.5.7 / lnd-demo-v16.5.9. The separately prepared promotion bundle is based on accepted DEV .19, sets app and service-worker cache to v16.5.10 / lnd-demo-v16.5.10, and is at release-candidates/stable-v16.5.10/. It has not been deployed and does not modify either live checkout.

Keep the existing Stable URL for this release. lnd.rbcepres.com is deferred to the next Stable iteration; its planning must include cross-origin data export/import, browser storage and service-worker isolation, and rollback. No DNS, hosting, storage architecture, or public URL change now.

The previously approved post-production UX and business roadmap remains deferred and preserved in ROADMAP.md; no backlog item is implemented by this checkpoint. The deployment and rollback sequence, upgrade evidence, and smoke checks are in RELEASE_READINESS.md.

## .19 DEV publication record (historical checkpoint)

DEV now publishes v16.5.10-dev.2.2.19 from Pages source commit `e96d0acdd9c521beba5e5078a33851707afbced4`. GitHub Pages build `1465905398` is `built`; live application and service-worker cache versions match .19. Immediate rollback remains .18 Pages commit `75ef473f01aa5c0d2aef180b263fa02f5f13d5da` (application implementation `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b`).

.19 addresses the report that regular Chrome's reduced available landscape height caused navigation clipping and New Order to fall back from three panels; it also applies two-column print-preview modals in wide landscape. Manifest, start URL/scope, service-worker registration contract, local persistence, business records, receipt/label generation, Printer Bridge, Stable and GuestPix are unchanged.

The final one-worker Playwright suite passed 63/63 with synthetic data on isolated port 4174 (54.3 seconds). The 1097×634 and 1097×450 regular-Chrome/preview cases passed; receipt and label preview controls remain in the left column while the preview can scroll independently in the right column. Portrait 800×1280 remains single-column. See `ACCEPTANCE.md` and the .19 artifact directory for evidence. At that publication checkpoint, owner physical evidence was outstanding. The subsequent owner results and Gate 4 closure are recorded in the current Gate 4 / Gate 5 checkpoint above.

Current receipt explanation: `Cash` is the payment method and its value is the applied ledger amount; `Cash received` is the tender amount and `Change` is the calculated difference, both only shown from valid stored fields. Exact payment has zero change; excess cash is capped at the amount due with the remainder as change; enabled partial payment leaves a balance, while disabled partial payment is rejected. `AMOUNT PAID` uses valid recorded ledger amounts, including pending GCash; historical entries without tender fields do not receive fabricated Cash received/Change. See `ACCEPTANCE.md` for details and code references.

Updated: 2026-12-15

## Product and operating models

Laba Nice Day (LND) is a modular counter-sales and basic order-management PWA. It supports the lightweight Sales Recorder and configurable Basic/Full operational profiles in one application. Keep accepted terminology, workflows, financial meanings, and profile/capability visibility stable during physical acceptance.

## Architecture and environments

- Current MVP is a static HTML/JavaScript PWA (`index.html`, `sw.js`, web manifest) with browser-local persistence. Core data is in `localStorage`; payment proof images are in IndexedDB.
- There is no backend or cloud synchronization. Essential offline use is required after installation/cache. Do not infer multi-device synchronization or server-side authorization.
- DEV: https://rbcepres.github.io/laba-nice-day-demo-dev/
- Stable: https://rbcepres.github.io/laba-nice-day-demo/ (not changed in the .19 publication; previously verified at v16.5.7).
- Both GitHub Pages paths share the `rbcepres.github.io` browser origin. Use separate browser profiles/devices as the temporary DEV/Stable isolation measure; do not treat path separation as storage isolation.
- Do not use business records as test data. Use a DEV-only profile and synthetic records. Back up browser-local data before any migration or reset.

## Release baseline

- DEV v16.5.10-dev.2.2.19 is published from `rbcepres/laba-nice-day-demo-dev` `main`, Pages source commit `e96d0acdd9c521beba5e5078a33851707afbced4`; build `1465905398` is `built`, and live DEV returned HTTP 200 with .19 and its matching service-worker cache.
- Immediate rollback baseline: .18 Pages source `75ef473f01aa5c0d2aef180b263fa02f5f13d5da`, application implementation `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b`.
- Live Stable was not deployed or changed. DEV and Stable continue to use separate browser profiles/devices as the temporary data-isolation practice.
- Additional recoverable baseline: .15 commit `e2450f8a341c7545fef9422354ea83e6de0106c6`.
- Stable version/commit was not changed or promoted by this work.

## Accepted implementation and rules

- Order Sales is attributed to order creation date; Collections to payment date. These separate definitions are fixed for MVP.
- Partial payment is configurable. Fresh Sales Recorder defaults it off; upgraded configurations retain prior behavior unless explicitly changed.
- Unpaid/Paid/Released presentation does not merge payment and release states. Known released balances remain collectible; unknown legacy balances are disclosed without guessing.
- Prewash is a PHP 100 load add-on. Upgrade migration inserts it only when a Prewash definition is absent and preserves custom definitions/prices. Hand Wash defaults to PHP 100 on fresh setup; saved prices and historical order snapshots are preserved.
- .17 phone/tablet UX and transaction action placement are recorded in `artifacts/tablet-ux/v16.5.10-dev.2.2.17/ACCEPTANCE.md`.
- GCash proof images are outside the JSON backup and this limitation is accepted through MVP; complete image backup/recovery is post-MVP.
- Printer Bridge v0.3.2.3 source and reproducible build are accepted. The APK is approved for restricted single-shop physical MVP acceptance only. Security/transport hardening is deferred until after the restricted pilot unless physical acceptance identifies a blocker. Never claim physical printing acceptance from mocked tests.

## Verification and current handoff

- Playwright: .19 consolidated suite passed 63/63 (retains the .18 coverage and adds reduced-height browser and receipt/label preview checks) on one headless worker with synthetic data, isolated port 4174, in 54.3 seconds. Evidence and screenshots are in `artifacts/tablet-ux/v16.5.10-dev.2.2.19/`.
- This historical .19 publication note predates owner acceptance. Gate 4 closure and the owner-approved drawer exceptions are recorded in the current checkpoint at the top of this document.
- Feature development remains frozen. Gate 4 is closed; Gate 5 awaits explicit Stable deployment approval.
- No Stable deployment, Printer Bridge change, backend change, DNS/hosting change, or GuestPix change was made.

## Release boundary

Do not deploy to Stable without explicit owner approval. Before any later promotion, capture/verify a business-data backup, confirm version and service-worker cache, document upgrade compatibility and rollback, and obtain release approval. Code rollback does not reverse data migrations.


## Historical .18 published physical acceptance correction

Published .18 implementation is commit `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b`; Pages commit `75ef473f01aa5c0d2aef180b263fa02f5f13d5da`. It retains .17 as immediate rollback and changes only the specifically authorized tablet Cards/List/modal/status and New Order Prewash workflows. It has no schema migration. Targeted Playwright checks passed 5/5; consolidated Playwright passed 60/60 in 48.1 seconds on one headless worker. Owner physical acceptance is pending. Do not deploy Stable.

On the Infinix XPAD 30, .17 passed phone navigation, emoji navigation, Settings rail, transaction detail access, persisted Cards/List preference and the payment flows tested by the owner. Cards/List layout and action sizing need retesting. New Order Prewash was absent in .17; post-creation Prewash was accepted. Native Android keyboard concern is recorded as an owner-attributed device limitation. Amend Order, physical offline, and printer/drawer acceptance remain open. See `ACCEPTANCE.md` and `OWNER_DEVICE_ACCEPTANCE.md`.

Post-production backlog items retained: pin New Order payment panel during content scrolling; add an Unpaid / PHP 0 quick selection next to cash suggestions. Neither is implemented in .18.


## .19 PWA and reduced-height finding

Owner diagnostic: Infinix XPAD 30, standalone = No. The .14/.17/.18 manifest and service-worker registration are identical; only the .18 cache name changed. The application cannot force a regular Chrome tab into installed standalone mode. Start with the existing launcher icon and preserve browser-local records; do not clear data or reinstall. Record standalone mode separately for the installed icon and direct Chrome URL.

The layout failure came from min-height:600px gating the side navigation and the New Order three-panel mode in both CSS and JavaScript. .19 removes that height gate while retaining compact styles for short landscape heights. It is published and passed 63/63 automated checks. The .18 rollback target remains available. See `ACCEPTANCE.md` and `OWNER_DEVICE_ACCEPTANCE.md`.

The physical mixed-payment checklist uses synthetic payments to reconcile Cash applied, GCash, recorded amount, tender received, change and balance. Current receipt semantics are documented in `ACCEPTANCE.md`. Payment-label/presentation improvements, compatible add-on grouping, customer search, and configurable inventory modes are post-production roadmap items only; none are implemented in .19.
