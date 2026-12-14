# LND Project Handover

Updated: 2026-12-14

## Product and operating models

Laba Nice Day (LND) is a modular counter-sales and basic order-management PWA. It supports the lightweight Sales Recorder and configurable Basic/Full operational profiles in one application. Keep accepted terminology, workflows, financial meanings, and profile/capability visibility stable during physical acceptance.

## Architecture and environments

- Current MVP is a static HTML/JavaScript PWA (`index.html`, `sw.js`, web manifest) with browser-local persistence. Core data is in `localStorage`; payment proof images are in IndexedDB.
- There is no backend or cloud synchronization. Essential offline use is required after installation/cache. Do not infer multi-device synchronization or server-side authorization.
- DEV: https://rbcepres.github.io/laba-nice-day-demo-dev/
- Stable: https://rbcepres.github.io/laba-nice-day-demo/ (not modified in the .17 publication).
- Both GitHub Pages paths share the `rbcepres.github.io` browser origin. Use separate browser profiles/devices as the temporary DEV/Stable isolation measure; do not treat path separation as storage isolation.
- Do not use business records as test data. Use a DEV-only profile and synthetic records. Back up browser-local data before any migration or reset.

## Release baseline

- DEV v16.5.10-dev.2.2.17 published from `rbcepres/laba-nice-day-demo-dev` `main` commit `69079560e73dbe9c00f467db168a4a19f2c018a3`.
- Pages build status: `built`; live application, service-worker cache `lnd-demo-dev-v16.5.10-dev.2.2.17`, and HTTP availability were verified on 2026-12-14.
- Immediate rollback baseline: DEV v16.5.10-dev.2.2.16, commit `4347fe87ec82a3e6cd02eb2b6f2a398b6718372e`.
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

- Playwright: 55/55 passed for .17 on one headless worker with synthetic data, dedicated local port 4174. Evidence and screenshots are versioned in the .17 acceptance folder.
- Gate 4 remains open until owner physical acceptance is reported using `OWNER_DEVICE_ACCEPTANCE.md`.
- Feature development is frozen after .17. Only physical-acceptance defects or explicitly approved owner requirements may be addressed.
- No Stable deployment, Printer Bridge change, backend change, DNS/hosting change, or GuestPix change was made.

## Release boundary

Do not deploy to Stable without explicit owner approval. Before any later promotion, capture/verify a business-data backup, confirm version and service-worker cache, document upgrade compatibility and rollback, and obtain release approval. Code rollback does not reverse data migrations.


## Current .18 physical acceptance correction candidate

Published/rollback baseline is .17 (source `808375e80c39f5bebb954043cf87d4479f59b282`, Pages `69079560e73dbe9c00f467db168a4a19f2c018a3`). Local .18 candidate is commit `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b` on `feature/tablet-acceptance-v16.5.10-dev.2.2.18`; it retains .17 as immediate rollback and changes only the specifically authorized tablet Cards/List/modal/status and New Order Prewash workflows. It has no schema migration. Targeted Playwright checks passed 5/5; consolidated Playwright passed 60/60 in 48.1 seconds on one headless worker. Owner DEV publication approval and physical acceptance are pending. Do not deploy Stable.

On the Infinix XPAD 30, .17 passed phone navigation, emoji navigation, Settings rail, transaction detail access, persisted Cards/List preference and the payment flows tested by the owner. Cards/List layout and action sizing need retesting. New Order Prewash was absent in .17; post-creation Prewash was accepted. Native Android keyboard concern is recorded as an owner-attributed device limitation. Amend Order, physical offline, and printer/drawer acceptance remain open. See `ACCEPTANCE.md` and `OWNER_DEVICE_ACCEPTANCE.md`.

Post-production backlog items newly recorded: pin New Order payment panel during content scrolling; add an Unpaid / PHP 0 quick selection next to cash suggestions. Neither is implemented in .18.
