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

The prior fresh off-device JSON backup was verified before MVP release. At that closure checkpoint no post-MVP implementation had occurred; current post-MVP status is recorded in the dated continuation entries below.

## Product and operating models

Laba Nice Day is one modular browser-local PWA supporting Sales Recorder and configurable basic order management. Preserve accepted terminology, financial semantics, operating presets, permissions, low-tap counter workflow, offline use and existing printing behavior.

## Architecture and environments

- Static HTML/JavaScript PWA, no backend. Core business data is in localStorage; GCash proof images are stored in IndexedDB.
- Essential operations work offline after caching. There is no cloud synchronization or server-side authorization.
- DEV: https://rbcepres.github.io/laba-nice-day-demo-dev/, live v16.5.10-dev.2.2.20. Application files come from implementation commit `df8e6a14b8367c0435036e839de74d05c9bd246d`; Pages source is `0a0e97bc4a9a1efb355485d294b68c26e89a8c6e`, a docs-only descendant. Pages deployment run `49451308628` succeeded; live app and service-worker cache versions match .20. Rollback tag `dev-rollback/v16.5.10-dev.2.2.19` points to .19 commit `e96d0acdd9c521beba5e5078a33851707afbced4`.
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

## Historical work status — at published DEV .20

MVP feature development is complete. All six MVP gates are closed. M1–M3 were implemented in DEV .20 and automated acceptance passed 68/68; M4 was then assessment only. Current .21 implementation status appears in the latest checkpoint below. No DNS/custom-domain migration, backend, storage migration, Printer Bridge hardening, or Stable deployment is authorized.

Stable production deployment and rollback records are in RELEASE_READINESS.md. The Stable rollback changes code only and does not restore browser data; use the owner’s verified backup and explicit direction for data recovery.

## Approval boundaries

Any post-MVP implementation requires an approved scope and acceptance criteria. Custom-domain/DNS/hosting changes, data migration, new paid services, business-rule changes, infrastructure provisioning and production deployments require explicit owner approval. Preserve the drawer exceptions and all known limitations.


## Historical post-MVP work checkpoint — published DEV .20

- Accepted production remains Stable v16.5.10, commit `1a4a28492fe1844cde81508b27884d87d8bc597f`; no production source or data was touched.
- Owner approved M1–M3 implementation for proposed next Stable iteration v16.5.11. Current DEV candidate .20 is published; served app files match implementation commit `df8e6a14b8367c0435036e839de74d05c9bd246d`. Pages source commit, run, live version/cache, and rollback tag are recorded above.
- M1–M3 scope and active AI-assisted estimates are in ROADMAP.md. The final full suite passed 68/68, one headless worker, synthetic data; evidence is preserved under `artifacts/tablet-ux/v16.5.10-dev.2.2.20-final2/`. No owner physical acceptance is inferred.
- M4 remains assessment only. No inventory mode, stock workflow, deduction behavior, or data migration was implemented. Current findings and proposed Basic/Advanced/Disabled workflows are in INVENTORY_WORKFLOW_PROPOSAL.md. Owner review is needed for fresh-install mode, Sales Recorder deduction trigger, simplified liquid stock entry, Disabled-mode history access, and post-deduction amendment/cancellation handling.
- M1–M3 targeted checks passed 5/5 and the final full suite passed 68/68 in 1.4 minutes on one headless worker with synthetic data. The final test JSON is in `artifacts/tablet-ux/v16.5.10-dev.2.2.20-final2/playwright-results.json`; generated viewport screenshots are in `artifacts/tablet-ux/v16.5.10-dev.2.2.20-final/screenshots/`. No owner physical acceptance is inferred.
- Post-MVP remains release-gated: owner physical acceptance of .20, owner review and separate authorization of inventory behavior implementation, then release readiness and explicit Stable approval for v16.5.11.
- Existing Gate 4 drawer exceptions, GCash proof-image backup limitation, restricted Printer Bridge disposition, offline behavior and deferred roadmap items remain unchanged.


## Post-MVP M4 implementation checkpoint — 2026-12-15

Stable remains at accepted v16.5.10 commit `1a4a28492fe1844cde81508b27884d87d8bc597f`. Published DEV remains .20 with rollback implementation commit `df8e6a14b8367c0435036e839de74d05c9bd246d`. Local branch contains the committed, unpublished .21 candidate (`16.5.10-dev.2.2.21`) with matching application and service-worker versions. Do not publish or promote without explicit owner approval.

M4 implementation is approved and underway in `index.html`; no separate inventory engine, backend or data migration is introduced. Requirements and evidence are in INVENTORY_WORKFLOW_PROPOSAL.md. Test work is in `tests/inventory-m4.spec.mjs`; retained suite uses Playwright/Chromium, one worker, synthetic data, local port 4174. Do not treat physical tablet acceptance as passed from browser automation.

The earlier `.git/index.lock` permission issue was safely resolved: no lock was present, and scoped staging/commits succeeded. Do not delete/replace future lock files without confirming they are stale. Preserve the remaining untracked local test artifacts; no destructive Git operation was used.

The owner resolved the Basic Order Management trigger mismatch: when Operations Tracking is OFF, deduction occurs on successful confirmation; when ON, deduction occurs on the relevant stage start independently of machine assignment. M1–M4 physical acceptance remains pending on the Infinix XPAD 30; use synthetic data only and do not modify actual stock. Owner-approved cash drawer exceptions, Printer Bridge and Gate 4 records remain unchanged.

Additional approved requirement implemented locally: establishment support setting OFF by default, preserving stored establishment associations when hidden. Next counter-iteration additions (Add Customer from Customers; landscape Customers horizontal utilization) are deferred and recorded in ROADMAP.md.

## Conflict assessment and permanent project isolation — 2026-12-15

The dedicated LND checkout was verified at `/Users/rcepres/LND/laba-nice-day-demo-dev`. Its branch is `feature/stable-v16.5.11-m1-m3`; local HEAD and remote `main` both match known .20 documentation commit `0a0e97bc4a9a1efb355485d294b68c26e89a8c6e`. GitHub branch search found only `main`; recent remote commits are the known .20 application commit and its acceptance documentation. No unfamiliar remote branch or commit was found. The local uncommitted source, test, documentation and candidate evidence changes match the active .21 M4 work. Playwright regenerated 39 tracked screenshot fixtures; copies were preserved in the .21 evidence folder and tracked fixtures restored.

The Stable checkout remains at accepted production commit `1a4a28492fe1844cde81508b27884d87d8bc597f`; its pre-existing untracked handover/acceptance documentation and attachments were left untouched. The separate Printer Bridge checkout is clean on `baseline-import` at `c3fa075`, with the verified `v0.3.2.3-source` tag intact. No GuestPix paths, resources, or processes were inspected.

GitHub Actions lookup returned no push-triggered run for the known .20 implementation or Pages-source commits. The available GitHub connector did not expose a Pages deployment listing, while direct network resolution to GitHub and the live Pages URL was unavailable; the last recorded successful DEV deployment remains Pages run `49451308628` for .20. The remote source branch still points to the documented .20 baseline. No unexpected source publication or workflow activity was found, but the live deployment record was not independently queried in this assessment.

Future sessions must follow the LND-only rules in `AGENTS.md`: reject GP-targeted requests in this session, clarify mixed scope, avoid GP resources entirely, and verify checkout/environment before commands. No reconciliation of unfamiliar work is required based on this assessment. The Basic Order Management trigger rule was subsequently approved and is recorded in the latest M4 checkpoint.

## .21 implementation commit checkpoint — 2026-12-15

The initial approved inventory implementation checkpoint was `af29a1e`; the final .21 application implementation, including the approved trigger correction, is `53c5db40197436ca981840b54fdd44d08509c68a` on `feature/stable-v16.5.11-m1-m3`. It is local and unpublished. The final 90/90 Playwright run and screenshots are in `artifacts/tablet-ux/v16.5.10-dev.2.2.21-final-90/`. No trigger decision remains; owner physical acceptance and approval before DEV publication remain open.


## M4 completion and DEV candidate ready for review — 2026-12-15

M4 implementation and automated acceptance are complete. The general inventory event rule is: Operations Tracking disabled → deduct once on successful order confirmation, including Basic Order Management; Operations Tracking enabled → deduct once when the relevant consumption stage starts, regardless of machine assignment; automatic deduction disabled → manual movements only. Load trigger snapshots, atomic stock/movement commit, whole-plan shortage handling, pending retry, amendments and cancellation returns remain in place. Operational preset changes cannot repeat applied consumption.

Candidate `.21` uses app/package version `v16.5.10-dev.2.2.21` and service-worker cache `lnd-demo-dev-v16.5.10-dev.2.2.21`. Application commit is `53c5db40197436ca981840b54fdd44d08509c68a`; local only on `feature/stable-v16.5.11-m1-m3`. The final suite passed 90/90; evidence is in `artifacts/tablet-ux/v16.5.10-dev.2.2.21-final-90/`. Candidate and evidence are not published. The consolidated M1–M4 physical checklist is `OWNER_DEVICE_ACCEPTANCE.md`.

Remaining gate: owner approves DEV publication, then completes the one consolidated physical tablet session. Stable v16.5.10 and published DEV .20 remain unchanged. Pages deployment history still cannot be independently queried with available tooling; remote source branch and known .20 references showed no unexpected deployment evidence.

## .22 pre-publication correction — 2026-12-15

The owner authorized DEV publication after verifying establishment support, Dot’s detergent-shortage retry defect, and the Customers-tab roadmap items. Establishment support was verified OFF by default, owner/sysadmin-configurable, persistent, and history-preserving; no establishment-specific customer-management filters or fields exist. `ROADMAP.md` retains Add Customer directly from Customers and improved landscape horizontal utilization.

The .21 washer-stage path attempted deduction after the load advanced. The .22 correction commits the whole inventory event before washer-stage advancement, both with and without machine assignment. Insufficient stock leaves the load queued/not started and cancellable with no partial movements. Restock/retry applies once. Sales Recorder and tracking-disabled Basic Order Management confirmation triggers remain unchanged. Final synthetic one-worker regression passed 91/91. Candidate app/package/backup/service-worker cache versions are `v16.5.10-dev.2.2.22`; evidence is under `artifacts/tablet-ux/v16.5.10-dev.2.2.22-final-91/`.

DEV publication has not yet occurred. Published DEV .20 remains the rollback target; Stable v16.5.10 is untouched. After publication, use `OWNER_DEVICE_ACCEPTANCE.md` for the consolidated M1–M4 physical session. Physical acceptance is not inferred from browser tests. The documented limitation on independent Pages deployment history verification remains applicable.
