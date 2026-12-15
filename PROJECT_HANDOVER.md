# LND Project Handover

## Accepted production baseline and MVP closure — 2026-12-15

LND MVP is **100% complete; all six gates are closed**.

- Stable version: v16.5.10.
- Stable commit: 1a4a28492fe1844cde81508b27884d87d8bc597f.
- GitHub Pages deployment: 8553823134, success.
- Production URL: https://rbcepres.github.io/laba-nice-day-demo/.
- Service-worker cache: lnd-demo-v16.5.10.
- Previous Stable rollback baseline: 63ff30144423048993189c2b4f0b3b7597170f44.
- Gate 6 owner smoke: PASS for launch/version, records/payments/settings/reports, offline reload with records intact, and reconnect without loss or duplication.
- Gate 4 owner-approved exceptions remain: drawer-on-Cash and no-drawer-on-GCash were not tested and are not passes; attendant has physical keys; remediation deferred.
- Transport acceptance: negotiated MTU 240, acknowledged chunks 237 bytes, successful callbacks.

The prior fresh off-device JSON backup was verified before release. No post-MVP implementation or follow-up deployment was performed. The proposed plan is in ROADMAP.md; implementation remains subject to owner review and approval.

## Product and operating models

Laba Nice Day is one modular browser-local PWA supporting Sales Recorder and configurable basic order management. Preserve accepted terminology, financial semantics, operating presets, permissions, low-tap counter workflow, offline use and existing printing behavior.

## Architecture and environments

- Static HTML/JavaScript PWA, no backend. Core business data is in localStorage; GCash proof images are stored in IndexedDB.
- Essential operations work offline after caching. There is no cloud synchronization or server-side authorization.
- DEV: https://rbcepres.github.io/laba-nice-day-demo-dev/, v16.5.10-dev.2.2.19 at source commit e96d0acdd9c521beba5e5078a33851707afbced4.
- Stable: https://rbcepres.github.io/laba-nice-day-demo/, accepted v16.5.10 at commit above.
- DEV and Stable URLs share a browser origin and localStorage namespace. Use separate browser profiles/devices until approved isolation work is delivered.
- JSON backup excludes IndexedDB proof images. This limitation was accepted for MVP; complete image backup/recovery is a post-MVP requirement.
- No infrastructure stack is selected. IndexedDB remains a candidate for future durable local persistence.

## Accepted capabilities and business rules

- Sales Recorder and configurable Basic Order Management workflows coexist.
- Order Sales uses order creation date; Collections uses actual payment date; known outstanding balances are monetary amounts. Existing approved partial-payment and payment-ledger behavior remains unchanged.
- Unpaid, Paid and Released presentation does not merge payment and release states. Released balances remain collectible where eligible.
- Prewash is a configured-price per-load add-on; Hand Wash fresh-install default is PHP 100. Existing customized prices and historical order snapshots are retained.
- DEV .19 was the accepted release candidate; automated regression passed 63/63 on one headless worker with synthetic data. Physical results and production smoke are owner-reported and separately recorded in ACCEPTANCE.md.
- Printer Bridge v0.3.2.3 is the accepted restricted single-shop implementation. Receipt/label/offline/recovery tests passed. Drawer tests are exceptions, not passes. Hardening remains deferred until after the restricted pilot unless a blocking issue is reported.

## Current work status

MVP feature development is frozen. All six MVP gates are closed. No DNS/custom-domain migration, backend, storage migration, Printer Bridge hardening or deferred enhancement is in progress. Review ROADMAP.md for proposed next milestones; no implementation is authorized by this handover.

Stable production deployment and rollback records are in RELEASE_READINESS.md. The Stable rollback changes code only and does not restore browser data; use the owner’s verified backup and explicit direction for data recovery.

## Approval boundaries

Any post-MVP implementation requires an approved scope and acceptance criteria. Custom-domain/DNS/hosting changes, data migration, new paid services, business-rule changes, infrastructure provisioning and production deployments require explicit owner approval. Preserve the drawer exceptions and all known limitations.


## Post-MVP work checkpoint

- Accepted production remains Stable v16.5.10, commit `1a4a28492fe1844cde81508b27884d87d8bc597f`; no production source or data was touched.
- Owner approved local M1–M3 implementation for proposed next Stable iteration v16.5.11. Current local DEV candidate is .20 at implementation commit `df8e6a14b8367c0435036e839de74d05c9bd246d` on `feature/stable-v16.5.11-m1-m3`, with matching app/cache version; publication approval has not been requested or performed.
- M1–M3 scope, active AI-assisted estimates, owner/device wait exclusions and M4 preliminary inventory audit are in ROADMAP.md.
- M4 remains assessment only. No inventory mode, stock workflow, service consumption or record migration was implemented. Preliminary source review found the current products/packages/containers/movements schema and older helper definitions still reference legacy `inventory.items`, but the v15 IIFE replaces the active global supply/consumption/render functions before UI interaction. The effective deduction helper uses products/containers; automatic deduction is wired through washer machine assignment, while the no-machine start path does not visibly invoke it. Validate this in inventory-mode design.
- M1–M3 targeted checks passed 5/5 and the final full suite passed 68/68 in 1.4 minutes on one headless worker with synthetic data. The final test JSON is in `artifacts/tablet-ux/v16.5.10-dev.2.2.20-final2/playwright-results.json`; generated viewport screenshots are in `artifacts/tablet-ux/v16.5.10-dev.2.2.20-final/screenshots/`. No owner physical acceptance is inferred.
- Post-MVP remains release-gated: DEV publication approval, owner physical acceptance on affected workflows, then separate release readiness and explicit Stable approval.
- Existing Gate 4 drawer exceptions, GCash proof-image backup limitation, restricted Printer Bridge disposition, offline behavior and deferred roadmap items remain unchanged.
