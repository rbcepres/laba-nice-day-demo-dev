## Current handover — AUTH-UX-01 shake-only correction published as DEV .16 — 2026-12-20

Owner reports `.15` physical acceptance passed except the PIN-field shake. The `.36s`/5–6px correction is published as `.16` release `e3184a7e10076f3c72a735cbf3870236bff71e34` (Pages run `50571073670`, success), traced to tested candidate `c4b1e4a1eb76705f3e6dd01e31ef9f8c2e23e391`; focused auth/branding **20/20** passed. Live asset hashes, app/cache, worker control, offline reload, manifest, page errors and DEV/Stable isolation passed. `.15` at `ebbdcc746bfa14141650785ff8226bd5afbbfc3d` is rollback. Runtime confirms reduced motion suppresses shake; actual tablet preference remains unknown. Only the shake needs retesting; INT-01 remains open.

## Current handover — AUTH-UX-01 DEV .15 published; physical retest pending — 2026-12-20

The owner authorized DEV publication under standing authorization. Immutable candidate `57113ae95d301d478b0af4293f98da49fb1601c2` on `integration/v16.5.13-local-auth` is version `v16.5.13-dev.2.2.15`. It contains the inline-auth feedback correction from `db6389b` and version/cache consistency changes only. Exact candidate verification: inventory engine 40/40, Playwright 187/187 (single worker), focused auth/backup/service-worker/branding 45/45, syntax and whitespace clean.

Previous published DEV `.14` at `27bde5aede5f3f6d1a3cd52d9270ade45e363de8` is the rollback target. Stable v16.5.12 is unchanged. Release commit `0b2d613d6ca22bd55c548c2a556ad4f709a3e8ba` is Pages-successful (run `50568380696`). Live app/cache `.15`, asset hashes, DEV manifest and service-worker control, offline reload, and DEV/Stable origin isolation passed. Owner performs the focused AUTH-UX-01 physical retest. Preserve accepted .36 inventory Sections A–D. INT-01 stays open through physical acceptance and integration verification.

# LND Project Handover

## Current handover — AUTH-UX-01 correction locally verified; physical retest pending — 2026-12-20

The owner accepted DEV .36 inventory physical acceptance Sections A–D without exceptions. Accepted inventory baseline: app candidate `29f02fd528ef115c60b4e0373c14ba2005963d08`, published release `94356d6d0f5ebf99583f88e0202fc4ad8cf8faf6`, docs checkpoint `35bb9cb36046e8dafb7de226ef90e9cedc644a10`; 40/40 inventory-engine and 170/170 Playwright evidence retained. `.36` is the inventory rollback baseline. Stable v16.5.12 remains at `141ff414aa28b8f094eb7c9832f4ed8a8b1edd7c` and is unchanged. Stable production physical smoke and non-inventory physical checks deferred from .27 remain open.

INT-01 candidate `f95343538d5139d4494fe6a8c8b73d265bec96d9` (`v16.5.13-dev.2.2.14`) combines approved auth checkpoint `7ed8f4db18fab945058f0eec4dfb976cbd05ce15` with accepted .36. The isolated checkout is `/private/tmp/lnd-auth-integration-v16.5.13`, branch `integration/v16.5.13-local-auth`, based on .36 docs checkpoint `35bb9cb`. A linked worktree could not use shared Git metadata outside writable paths, so the isolated clone preserves branch/checkpoint isolation. Original DEV, Stable and auth worktrees remain separate.

The integration retains AUTH-01–AUTH-07 and .36 inventory modal, package-selection, shortage-exception, atomic deduction and audit behavior. Immutable tested application/test candidate `f95343538d5139d4494fe6a8c8b73d265bec96d9` passed inventory engine 40/40 and full Playwright 184/184 on one worker; final focused checks passed 4/4. Tablet authentication and approval dialogs were inspected at 1097×634. DEV `.14` is published from release commit `f4aecc4d56ea480fce66ada6946f1a30fc0e709c`; Pages reports `built`. Live app/cache, manifest and asset hashes, service-worker control, offline reload, and DEV/Stable storage isolation passed. `.36` release `94356d6d0f5ebf99583f88e0202fc4ad8cf8faf6` remains rollback. Stable v16.5.12 is unchanged.

Owner physical authentication acceptance is pending. AUTH-UX-01 was reported: incorrect PIN before reset lacked visible feedback. The isolated correction passed focused auth 16/16 and full Playwright 187/187; tablet/phone screenshots were inspected. Use the AUTH-UX-01 retest step in `OWNER_DEVICE_ACCEPTANCE.md`; do not repeat accepted .36 inventory Sections A–D. The integration is already on canonical DEV `main` through the published fast-forward release. After physical acceptance, verify the canonical ref/build and close INT-01. No Stable promotion or other project changes.


## Current handover — DEV .35 published; awaiting physical retest — 2026-12-18

Worktree: `/private/tmp/lnd-inventory-redesign`, branch `feature/inventory-exceptions-v16.5.12-dev.2.2.35`. Published DEV `.34` remains the rollback target; Stable v16.5.11 unchanged.

Application candidate `2b03a29c1e90e1016e4bf80b31f3209132c26915` contains the frozen `.35` application. Verification checkpoint `ce8f427f6134e2764b83d9c321c6ca5e1feaad6f` differs only in two test files; application and service-worker assets match byte-for-byte. Engine tests: **40/40**. Focused Playwright: **58/58**. Full retained Playwright suite: **164/164**, one worker, installed Chrome/CDP, synthetic state, port 4174 and `LND_STABLE_ROOT` set to the actual Stable checkout. Screenshot evidence was visually inspected at 1097×634/DPR1.75, 1097×450 and phone dimensions.

Chrome fixture recovered after the owner closed applications. Memory free is 51% versus 55% immediately after cleanup and 33% before; swap is 4.88/6 GiB versus 5.56/7 GiB immediately after cleanup and 8.17/9 GiB before. Isolated Chrome/CDP smoke completed in 592 ms. No unrelated processes or projects were changed.

Initial 160/164 failures were environmental/stale test expectations, not application defects: `LND_STABLE_ROOT` was omitted; two selectors still referenced old action labels; and the Dot scenario asserted the superseded absolute shortage block. Corrected tests passed; Dot confirms cancel is mutation-free, restock enables same-load retry, and duplicate retry does not deduct again. `.34` root cause and `.35` correction are documented in the acceptance/status records.

DEV publication succeeded from release/source commit `84d8e2b0bdfc090cd1de6a809cf6cf221525ec56`; GitHub Pages run `50241782967` completed successfully. The live root, manifest, service worker and inventory scripts return HTTP 200 and match local SHA-256. Live app and cache are `.35`. Browser smoke verified standalone install metadata, the correct controlled worker and cache, offline reload with a synthetic DEV marker, and absence of that marker on Stable `https://lnd.rbcepres.com/` v16.5.11. No page exceptions occurred. The isolated Chrome profile was cleaned up.

**Next:** owner performs focused physical retest of INV-10–14; do not repeat unaffected accepted checks. No .35 physical acceptance is claimed until owner reports. Published .34 remains rollback; Stable, Printer Bridge and all other projects remain unchanged. After instructions are provided, stop pending owner results.

## Current checkpoint — DEV .33 persisted settings correction published — 2026-12-17

DEV .33 (`v16.5.12-dev.2.2.33`) is published from `74742c3ecfe81e0ae416cd5ecbaac326160e4c9e`; Pages deployment `8627311623` succeeded. Immediate rollback is published .32 at `027adb771aacfadcbb90bb25b4c72898228909a1`. Live root, manifest and `sw.js` hashes match the candidate; live app and cache are .33. Isolated live browser smoke verified service-worker control, offline reload and distinct DEV/Stable storage origins. Stable remains v16.5.11.

The .32 Inventory Settings blank view was reproduced with an already-signed-in persisted `.31`-shape session. The tab initializer captured existing settings panels before the redesigned Inventory panel was added; selecting Inventory changed the active tab while the late panel remained hidden. Fix: resolve the current panel list on every tab selection and ensure settings structure/diagnostic renders before inventory-health checks. New tests cover persisted startup, usable visible controls, invalid-state non-mutation, and demo-label persistence. Fresh sign-in fixtures missed the order-dependent defect because sign-in performed a later full render. The generated DEMO badge remains controlled by its preference; the admin’s “Demo Sys Admin User” header text is persisted account identity. The orange DEV indicator remains separate.

Verification: inventory engine 30/30; one-worker Playwright 154/154; live HTTP asset hashes match `index.html`, `manifest.webmanifest`, and `sw.js` in the candidate. An isolated Chrome test confirmed active `.33` cache, controlled reload offline, and no synthetic DEV storage sentinel on Stable. Focused screenshot: `artifacts/tablet-ux/v16.5.12-dev.2.2.33/focused/inventory-settings-persisted-session.png`. These results do not constitute physical acceptance. Owner should run only the focused .33 retest in `OWNER_DEVICE_ACCEPTANCE.md`; do not clear site data, uninstall the PWA, or reset inventory. .32 remaining inventory checks remain deferred; non-inventory checks deferred from .27 remain open. No Stable or other-project changes.

Follow-up baseline matrix (2026-12-18): archived .32 and a same-origin synthetic `.31 → .32` transition reproduce the saved-session defect with a hidden 0×0 panel. `.32 → .33` Basic and Packaged state render a 759×512 panel at 1097×634 CSS/DPR 1.75; controls are interactive and uncaught page exceptions absent. Headless Chrome does not reproduce standalone display mode. A subsequent Playwright launch timed out before tests due to Chrome CDP startup; no new Playwright pass is claimed. Full details are in `artifacts/tablet-ux/v16.5.12-dev.2.2.33/baseline-comparison.md`.

## Cross-project boundary — Hybrid Lab Fold 7 H8 — 2026-12-17

Fold 7 H8 native Android printing and runtime diagnostics belong to the separate `lnd-hybrid-lab` project; owner reports implementation at checkpoint `5e58cf6`. Its reported result is not LND Classic, Printer Bridge, or Web Bluetooth acceptance. Bridge-versus-native comparison is deferred. No LND Classic runtime work, acceptance gate, or .32 candidate status changes. See `PRINTING_DIAGNOSTICS.md` for this boundary reference only.

## Current checkpoint — DEV branding .32 published — 2026-12-17

DEV .32 is published: application version `v16.5.12-dev.2.2.32`, tested app commit `5b61904b2653e7f0a1b1d25d3b18f0451eadbc2b`, source/deployment commit `027adb771aacfadcbb90bb25b4c72898228909a1`, Pages run `50010584646` success. The release commit includes documentation-only descendants; app and service-worker files match the immutable tested tree. Focused branding 2/2, inventory engine 30/30, and consolidated one-worker Playwright 150/150 passed. The suite uses synthetic state, port 4174, installed Chrome/CDP, and covers cached service-worker/offline behavior. Live app/manifest/worker HTTP checks passed; live worker cache and manifest values match .32. Immediate rollback target is published DEV .31 at `a354d3a741546170f4cd63d5ca5081c756de3867`; .30 remains preserved. Stable v16.5.11 and its production domain are unchanged. Physical Android launcher name/icon refresh remains open; browser-level live-origin offline reload was not separately repeated.

The candidate sets the DEV manifest name/short name to `Laba Nice Day DEV` / `LND DEV`, supplies orange DEV-badged regular/maskable icons and favicon assets, and shows a small header badge only at the canonical DEV Pages path. Stable/production runtime paths suppress the badge and use the existing generic favicon/title. Manifest URL, absence of explicit `id`, `start_url`, `scope`, standalone mode, origin-local storage, and worker registration behavior remain unchanged; the worker cache only advances and precaches the new DEV assets. See `DEV_BRANDING.md` for the promotion exclusion guard and safe installed-PWA refresh instructions.

At that .32 checkpoint, owner publication approval was still pending. It was later published and superseded by .33 as recorded above. Preserve .32 as the immediate rollback target. Stable v16.5.11 and `lnd.rbcepres.com` are unchanged. Non-inventory physical acceptance deferred from .27 remains open. No LND Online implementation is authorized.

## Owner-accepted .30 baseline and .31 inventory preparation actions — 2026-12-17

Owner confirms all 15 physical inventory checks on DEV v16.5.12-dev.2.2.30 passed with no exceptions. I8 is closed; .30 is the owner-accepted inventory baseline. Non-inventory physical acceptance carried forward from .27 remains deferred/open. Stable v16.5.11 is unchanged.

The current authorized DEV work is .31 inventory-only maintenance. `Reset Stock Quantities` zeros loose stock and unopened package counts while retaining product and package setup and all prior history. `Reset Inventory Configuration` zeros balances, archives products and definitions instead of deleting referenced IDs, clears defaults that reference archived products, and pauses automatic deductions pending a new active consumable mapping. Both flows preserve orders, payments, customers, service prices and unrelated settings; require owner/System Administrator authorization, a downloaded full JSON backup acknowledged as saved off-device, a reason and typed confirmation; and append movement/audit evidence. Reset is blocked if active transactions still depend on products being archived. Do not test destructive flows with actual business records.

The Services settings panel now refreshes active inventory products so post-reset products can be selected as defaults. Candidate is `v16.5.12-dev.2.2.31`; published .30 remains the rollback baseline. Stable promotion, Printer Bridge work, GuestPix access, and non-inventory feature work remain out of scope. See top entries in `ACCEPTANCE.md` and `DEVELOPMENT_STATUS.md` for exact verification and deployment evidence.

Immutable .31 application candidate: `470043cfc86afdf607ad41a4fd0e01ac5ecf70f5`; final tested tree: `5e5182969d231435560e8f53992484538d66e272` (only test fixture/evidence path changes follow the app commit). Final automated evidence: 30/30 independent Node inventory-engine tests and 148/148 one-worker Playwright tests with synthetic data on port 4174 and the installed-Chrome/CDP fixture. Published DEV release/docs commit `412c7ca4c51ed78d14bb32e0e6094b951086f923`; Pages build `1472967597` reports built. Live app/cache, manifest, asset hashes, offline reload and DEV/Stable origin isolation passed. `.31/final/` contains final reports and screenshots. Current rollback: published DEV .30 at `802901037f3ba5e8349ca47fdf307b2bbd792c31`. Stable remains v16.5.11. No .31 physical acceptance is claimed.

## Historical workspace checkpoint — DEV .30 inventory layout candidate — 2026-12-17

Active workspace: `/private/tmp/lnd-inventory-redesign`, branch `fix/inventory-layout-v16.5.12-dev.2.2.30`. DEV v16.5.12-dev.2.2.30 is now live at https://rbcepres.github.io/laba-nice-day-demo-dev/. GitHub Pages legacy `main`/root build for release commit `802901037f3ba5e8349ca47fdf307b2bbd792c31` reports `built`; application files equal final tested tree `c1851b1ff8ee352f1c8652a8526b1af32cc994b2` (the app implementation commit is `4c08e40a2bab18a85c112b56a78ae348eaa62632`, with `c1851b1` adding test-fixture-only corrections). Version/cache, live asset hashes, manifest, offline reload and DEV/Stable origin storage isolation are verified. Published .29 (`d4c3079708b7a165266b7f69d87d9aa8e8dd8fc5`) remains the immediate rollback target. Stable remains v16.5.11 and unchanged.

The .29 physical inventory failure was visual: inherited legacy CSS and an unhidden v24 category-filter sibling conflicted with the redesigned root, while Basic/Packaged grid tracks, status layout, and native control styles were incomplete. The .30 patch centralizes grid definitions by mode, aligns sticky headings and rows inside one scroll-width context, suppresses the old filter/panels, and scopes responsive control/modal styling. No inventory accounting, persistence, financial, permission or historical data logic changed. See the top entries in `DEVELOPMENT_STATUS.md` and `ACCEPTANCE.md`.

Verification on the immutable tree: 27/27 engine tests, 143/143 Playwright tests, one worker, synthetic test data, isolated installed-Chrome/CDP fixture on port 4174. Nine visually inspected screenshots are under `artifacts/tablet-ux/v16.5.12-dev.2.2.30/`. The synthetic upgrade regression points `LND_STABLE_ROOT` to `/Users/rcepres/LND/laba-nice-day-demo`. The owner subsequently passed all 15 physical .30 inventory items. Reset controls were then separately authorized and are in .31. Current state appears at the top of this handover.

## Current workspace checkpoint — 2026-12-16

Active inventory-redesign checkout: `/private/tmp/lnd-inventory-redesign`, branch `feature/inventory-redesign-v16.5.12`. DEV .29 is published at `https://rbcepres.github.io/laba-nice-day-demo-dev/`; Stable v16.5.11 is unchanged and is not authorized for promotion. The exact .29 app candidate `d4c3079708b7a165266b7f69d87d9aa8e8dd8fc5` passed 27/27 engine and 141/141 Playwright tests. Postpublication Chrome/CDP smoke confirmed service-worker control, offline reload with synthetic data intact, and DEV/Stable origin storage isolation. Owner physical inventory acceptance is pending; non-inventory physical acceptance deferred from .27 remains unaccepted. Detailed deployment evidence is recorded in `ACCEPTANCE.md` and `DEVELOPMENT_STATUS.md`.

## Isolated inventory redesign workspace — 2026-12-16

The inventory redesign began from published DEV .27 commit `200bb252b9cd86af13fba30723550c5a97726d31`. The published .29 source is release commit `d3e7d29daaabab9ff2de43154d82bb7b898a5743`; its application/service-worker files equal tested app commit `d4c3079708b7a165266b7f69d87d9aa8e8dd8fc5`. GitHub Pages deployment `8603500045` succeeded. .27 is the rollback target. Current release, exact test evidence and remaining runtime checks are in `ACCEPTANCE.md` and `DEVELOPMENT_STATUS.md`.

## Current checkpoint — DEV .25 accepted; Stable .11 promotion prepared — 2026-12-16

Active DEV workspace: `/Users/rcepres/LND/laba-nice-day-demo-dev`, branch `feature/stable-v16.5.11-m1-m3`. Owner-approved DEV tree `2b4d244eda9079bf4ebc910f88bbb409a33f0f72` is published to DEV `main`; Pages workflow `49691340726` succeeded and live app/cache match .25. Owner confirms the consolidated focused .24/.25 physical acceptance passed.

Immediate DEV rollback source: .24 `33930a0aba165d612305d83265b8627b55e29a46`. Stable remains v16.5.10 at `1a4a28492fe1844cde81508b27884d87d8bc597f`; public production app and worker still report v16.5.10 / `lnd-demo-v16.5.10`. Stable, production domain, Printer Bridge, and GuestPix were not changed or accessed.

Stable .11 promotion is approved. An isolated Stable checkout in `/private/tmp/lnd-stable-promote-16.5.11` contains prepared fast-forward commit `8495c3e58cd8fe8e9dd8bbb6cf05bf9386c723bd`, parent `b7aef408cbc1e680aa85cef9e239a09225793a6b`, preserving the custom-domain CNAME. App/backup metadata and SW cache are normalized; all required .25 runtime assets are included. Stable schema remains 21. Local bundle browser smoke passed worker control and offline reload. The release procedure's fresh verified off-device backup is not yet confirmed for the current production state, so the commit has not been pushed and no Pages deployment has been triggered. After backup confirmation, publish and verify production runtime/storage isolation; keep production-origin physical acceptance explicitly open. Begin .12 only after Stable deployment verification succeeds.

## Active DEV correction checkpoint — 2026-12-16

Work only in `/Users/rcepres/LND/laba-nice-day-demo-dev`. DEV .24 is published at commit `33930a0aba165d612305d83265b8627b55e29a46`; Pages deployment `8581014721` succeeded and live app/cache versions match .24. DEV URL: https://rbcepres.github.io/laba-nice-day-demo-dev/. Published .23 (`d470fd7bd550ef93b08d72c15466e0f7853dfcc6`) is the immediate DEV rollback target. Stable v16.5.10 remains production baseline (`1a4a28492fe1844cde81508b27884d87d8bc597f`) at the owner-approved production domain. No Stable deployment, DNS, or production-domain changes were made.

Final one-worker regression covers 105 cases: 96 retained plus 9 new. Runner status passed with 102 first-attempt passes and 3 transient setup/auth flakes passing on retry; four initial timeout cases passed in isolation. Synthetic data, local port 4174. See `ACCEPTANCE.md` for the separate timeout note and `OWNER_DEVICE_ACCEPTANCE.md` for the focused physical retest. Do not treat automation as physical acceptance.

For .24, v24.js/v24.css extend the existing static PWA and inventory/receipt/customer workflows. Merchant QR is stored in device-local IndexedDB and is not included in JSON backups; GCash proof images retain their separately accepted backup limitation. Browser-level pinch suppression is best effort and must preserve image zoom and accessibility gestures. No persistence architecture, financial semantics, Printer Bridge, or product identity changes are intended.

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

The initial approved inventory implementation checkpoint was `af29a1e`; the final .21 application implementation, including the approved trigger correction, is `53c5db40197436ca981840b54fdd44d08509c68a` on `feature/stable-v16.5.11-m1-m3`. The .21 final 90/90 Playwright run and screenshots are in `artifacts/tablet-ux/v16.5.10-dev.2.2.21-final-90/`. The .22 correction and current DEV publication are recorded below.


## M4 completion and DEV candidate ready for review — 2026-12-15

M4 implementation and automated acceptance are complete. The general inventory event rule is: Operations Tracking disabled → deduct once on successful order confirmation, including Basic Order Management; Operations Tracking enabled → deduct once when the relevant consumption stage starts, regardless of machine assignment; automatic deduction disabled → manual movements only. Load trigger snapshots, atomic stock/movement commit, whole-plan shortage handling, pending retry, amendments and cancellation returns remain in place. Operational preset changes cannot repeat applied consumption.

Candidate `.21` was superseded by .22. The consolidated M1–M4 physical checklist is `OWNER_DEVICE_ACCEPTANCE.md`.

Remaining gate: owner approves DEV publication, then completes the one consolidated physical tablet session. Stable v16.5.10 and published DEV .20 remain unchanged. Pages deployment history still cannot be independently queried with available tooling; remote source branch and known .20 references showed no unexpected deployment evidence.

## .22 correction and DEV publication — 2026-12-15

The owner authorized DEV publication after verifying establishment support, Dot’s detergent-shortage retry defect, and the Customers-tab roadmap items. Establishment support was verified OFF by default, owner/sysadmin-configurable, persistent, and history-preserving; no establishment-specific customer-management filters or fields exist. `ROADMAP.md` retains Add Customer directly from Customers and improved landscape horizontal utilization.

The .21 washer-stage path attempted deduction after the load advanced. The .22 correction commits the whole inventory event before washer-stage advancement, both with and without machine assignment. Insufficient stock leaves the load queued/not started and cancellable with no partial movements. Restock/retry applies once. Sales Recorder and tracking-disabled Basic Order Management confirmation triggers remain unchanged. Final synthetic one-worker regression passed 91/91. Published app/package/backup/service-worker cache versions are `v16.5.10-dev.2.2.22`; evidence is under `artifacts/tablet-ux/v16.5.10-dev.2.2.22-final-91/`.

Pages source branch `main` now points to `99ed1fc84692561017e9deedf733df0118037311`. Workflow run `49482653773` completed successfully, including deploy; the live URL returned HTTP 200 and served application .22 with the matching service-worker cache. This is a fast-forward from DEV .20 rollback commit `0a0e97bc4a9a1efb355485d294b68c26e89a8c6e`. Stable remains v16.5.10 at `1a4a28492fe1844cde81508b27884d87d8bc597f` and was not modified. Physical M1–M4 acceptance remains pending; use `OWNER_DEVICE_ACCEPTANCE.md` for the consolidated session.

## Current checkpoint — .23 Customers candidate and domain migration plan

Working directory: `/Users/rcepres/LND/laba-nice-day-demo-dev`, branch `feature/stable-v16.5.11-m1-m3`. Published .22 source commit `99ed1fc84692561017e9deedf733df0118037311` is the immediate DEV rollback baseline. Stable v16.5.10 remains production at commit `1a4a28492fe1844cde81508b27884d87d8bc597f`.

Published .23 implements Add Customer from Customers and wider landscape customer management. It retains existing records and fields, manager/owner edit permission, establishment support gating, customer persistence and New Order selection. It also fixes a rendering/edit escape-helper scope defect. Five targeted tests passed; final Playwright suite passed 96/96 on one worker. Final result JSON is under `artifacts/tablet-ux/v16.5.10-dev.2.2.23-final-consolidated/`; tablet/phone screenshots are under `artifacts/tablet-ux/v16.5.10-dev.2.2.23/customers/`. Published DEV commit `d470fd7bd550ef93b08d72c15466e0f7853dfcc6`, Pages run `49499321518` succeeded; published .22 (`99ed1fc84692561017e9deedf733df0118037311`) is the immediate rollback baseline.

DEV .23 is published. Physical M1–M4 plus Customers acceptance remains pending. Stable application v16.5.10 is unchanged. Its custom-domain CNAME is saved and resolves, but HTTPS is not ready; further custom-domain changes are paused pending separate owner approval.

Custom-domain migration to `lnd.rbcepres.com` is a mandatory production gate before actual shop operations. Ownership is verified and Stable Pages is configured on legacy `main`/root. Generated CNAME-only commit `b7aef408cbc1e680aa85cef9e239a09225793a6b` is based on Stable v16.5.10 commit `1a4a28492fe1844cde81508b27884d87d8bc597f`; Pages build `1467211246` succeeded. The owner-saved CNAME resolves, but TLS hostname validation fails and HTTPS enforcement remains off. Further domain changes are paused pending separate approval. Read `CUSTOM_DOMAIN_MIGRATION.md` for origin/storage implications, settings preservation, PWA/offline/Printer Bridge checks, and rollback. Keep counter operations paused until custom-origin HTTPS and acceptance pass. Check for Updates/service-worker lifecycle work remains queued after .23.

Current progress: M1–M4 code/automated work is complete, but physical acceptance is pending. .23 Customers UI/layout acceptance should be combined with the outstanding owner session. Post-MVP effort and owner wait estimates are in `DEVELOPMENT_STATUS.md` and `ROADMAP.md`.

## Custom-domain update — 2026-12-15

This supersedes older certificate-pending statements above. Stable Pages now reports `lnd.rbcepres.com`, built, HTTPS enforced. TLS `/` returned 200; manifest, worker, and icons returned 200. Stable remains v16.5.10/cache `lnd-demo-v16.5.10`; old GitHub Pages URL redirects through to HTTPS. DEV remains `.23` at its original URL/cache. Headless Chrome runtime acceptance stalled, so worker control, offline reload, installability, and browser-level origin isolation remain open. Owner prefers a fresh production PWA with settings configured separately; retain the old PWA/data until physical acceptance. The intended hostname is `lnd.rbcepres.com` (not `lnd.cepres.com`). No app, DNS, or Pages settings were changed by this verification. See `CUSTOM_DOMAIN_MIGRATION.md` for evidence and remaining acceptance.

Owner accepted custom-domain infrastructure verification only. Keep browser runtime and physical acceptance open. Sequence new-origin physical checks after DEV .23 acceptance and separately approved Stable v16.5.11 promotion. Preserve the old PWA and its local data until the new installation passes. No further Stable promotion or feature expansion is authorized at this time.

## Current local work — .25 physical acceptance corrections (2026-12-16)

Work is in `/Users/rcepres/LND/laba-nice-day-demo-dev`, branch `feature/stable-v16.5.11-m1-m3`. Published .24 source commit `33930a0aba165d612305d83265b8627b55e29a46` remains the DEV rollback target. Stable baseline v16.5.10 is unchanged. No DEV publication has been made for .25.

The owner reported duplicate detection on .24 only after Save (partial acceptance) and the tiny Details chevron as insufficient (not accepted). .25 adds live matching and contact/address records in the Customers add form, direct opening of existing records, same-name identification and selection while typing in New Order, and retains save-time checking plus explicit confirmation for a distinct same-name customer. Transactions gets the exact requested subtitle and visible `Details ›` affordance in both views.

A contained date selector uses existing Dashboard `reportTotals` selection and sales/collections CSV export path. It supports standard calendar presets, retained Single Date, All Time and inclusive validated Custom Range. Dates follow existing Asia/Manila reporting timezone and weeks run Monday–Sunday. It is Dashboard-only and does not narrow Transactions. Financial definitions, undated legacy inclusion rules and outstanding calculations remain unchanged.

Local candidate markers are app/package `v16.5.10-dev.2.2.25` and service-worker cache `lnd-demo-dev-v16.5.10-dev.2.2.25`, with `v25.js`/`v25.css` cached. A five-check Playwright spec is present. Initial focused run passed 3 checks and exposed two issues; those changes were corrected. Subsequent test launches stalled in headless Chrome setup, were interrupted, and do not count as acceptance. Inspect `DEVELOPMENT_STATUS.md`/`ACCEPTANCE.md` for exact current evidence. Complete one clean focused rerun and consolidated regression before candidate review. Preserve current unrelated uncommitted docs/artifacts; do not stage them with application changes unless explicitly reviewed. No Stable, DNS, Printer Bridge or GuestPix work occurred.

## .25 verification resolved — 2026-12-16

The earlier local browser-test stall was isolated to Playwright `Launch browser` fixture setup before a page existed. There were no orphaned LND test processes or port conflicts. A bounded Playwright debug launch of installed Chrome 158 succeeded; macOS CVDisplayLink and allocator diagnostic messages were non-fatal. The focused .25 suite then passed 6/6. The consolidated suite passed **111/111** (one worker; zero skipped, flaky or unexpected; synthetic data; port 4174; 1.4 minutes). Evidence is `artifacts/tablet-ux/playwright-results.json`.

CSV boundary coverage confirms the Dashboard metrics, sales export and collections export all use the shared selected range. Sales still attributes to order creation date, collections to payment recording date, and undated legacy payments appear only in All Time. A first full run found a phone List-row height regression from the visible Details cue; the cue is now inline on narrow List rows, and focused plus consolidated geometry checks pass.

Candidate .25 is still local/unpublished, with markers and service-worker cache aligned. DEV .24 commit `33930a0aba165d612305d83265b8627b55e29a46` remains rollback. Request owner approval before DEV publication. Physical acceptance for the .24 customer/details findings is not passed; after publication, use the focused .25 retest checklist in `OWNER_DEVICE_ACCEPTANCE.md`. Stable v16.5.10 and the production domain are unchanged.

Exact local .25 implementation commit for owner review: `fbdf7d29a2b839af65e6aba477826afc3b1edf63` (`feature/stable-v16.5.11-m1-m3`). It has not been pushed or deployed. Published .24 source `33930a0aba165d612305d83265b8627b55e29a46` remains rollback. Consolidated automated evidence is 111/111; physical .25 acceptance is pending owner approval/publication and later device retest.

## Current handover — Stable .11 and DEV .12 — 2026-12-16

Stable v16.5.11 is deployed from `8495c3e58cd8fe8e9dd8bbb6cf05bf9386c723bd` (Pages run `49705848140`). Live `lnd.rbcepres.com` app/cache version, manifest/assets, worker control, offline reload and DEV-origin storage isolation were verified. Owner confirmed fresh Stable backup before promotion. Production physical acceptance is not complete; do not claim it passed. Do not deploy a later Stable version without new explicit approval.

Current development workspace is `/Users/rcepres/LND/laba-nice-day-demo-dev`, branch `feature/stable-v16.5.12-m1-m3`, based on owner-accepted .25 `2b4d244eda9079bf4ebc910f88bbb409a33f0f72`. Working tree contains implementation and owner-generated artifacts; preserve them. Candidate marker .26 is local, uncommitted and unpublished; .25 remains last accepted DEV baseline. Stable and GuestPix resources are out of scope.

M1/M2 and scoped pieces of M3–M6 are in progress. See `DEVELOPMENT_STATUS.md`, `ACCEPTANCE.md`, `DECISIONS.md`, `ROADMAP.md` and `INVENTORY_WORKFLOW_PROPOSAL.md` for specific implementation and test evidence. Playwright remains one worker on port 4174 with synthetic data. Intermittent browser fixture startup timeout remains separate from application failures. Do not repeatedly launch the full suite; focused checks first.

The customer lifecycle and Packaged inventory decision gates were closed by the owner on 2026-12-16; see the current checkpoint below. DEV publication still requires explicit approval. No Stable changes, Printer Bridge changes, backend/infra work or GuestPix inspection.
# Handover checkpoint — 2026-12-16

Stable v16.5.11 remains the accepted deployed application baseline. Production physical acceptance is still pending. Do not alter Stable or publish the current DEV work without owner approval.

The active DEV worktree is `/Users/rcepres/LND/laba-nice-day-demo-dev`, branch `feature/stable-v16.5.12-m1-m3`. Its local unpublished candidate is v16.5.12-dev.2.2.27. It incorporates the previous .26 local work and the newly approved customer lifecycle and Packaged inventory decisions. DEV .25 remains the latest owner-accepted physical candidate; .26/.27 are not published or physically accepted.

The Packaged mode implementation reuses the existing `lnd-m4-inventory` engine. Its in-memory helpers are exposed through `window.lndInventoryEngine` so the continuation script can coordinate the existing deduction path. Package openings use zero-net movement records, with consumption movements separate. Packaging reconciliation is owner/admin only and preserves product totals. Existing loose stock remains separately accounted for while package definitions are introduced; initial package definitions are zero stock until a zero-net reconciliation or explicit replenishment.

Customer archive/delete/restore follows the owner's approved policy: audit-only references do not block permanent deletion. Existing audit entries remain readable after deletion, and the new deletion entry captures customer identification, actor, timestamp and reason. Transactions (including canceled), payments, balances and linked business dependencies require archival. Restoring a duplicate leaves records separate.

Known verification blocker: browser fixture launch intermittently stalls before page navigation. The latest .27 focused attempt spent about 67 seconds in Playwright's Chromium launch fixture and was interrupted. Do not treat this as an application failure. Keep one worker, synthetic data, port 4174 and artifact output under a writable isolated temporary directory while diagnosing. Do not repeat the full suite until a focused launch succeeds.

The current suite discovers 129 tests, including the retained 111-test regression and 18 targeted checks. Final .27 results are now recorded below; this earlier blocker note is superseded.

## Final v16.5.12 local .27 checkpoint — 2026-12-16

The current DEV workspace is `/Users/rcepres/LND/laba-nice-day-demo-dev`, branch `feature/stable-v16.5.12-m1-m3`, local unpublished candidate v16.5.12-dev.2.2.27. Preserve the existing working tree, owner-generated artifacts and .25 accepted baseline. Stable v16.5.11 is unchanged; production physical acceptance remains pending.

The consolidated Playwright suite passed **129/129** with one worker, synthetic data and port 4174, including all 111 retained cases and 18 targeted cases. Result JSON: `/private/tmp/lnd-full-129-final/playwright-results.json`. Direct Chromium process launch is blocked in the managed sandbox; dedicated installed Chrome via CDP was used and cleaned up. The initial 117/129 result was triaged; 13 affected scenarios passed a focused rerun before the final suite.

A real UI integration gap was corrected: stock status in New Order was not refreshed by the lexical cart-rendering path. The targeted observer now refreshes it on summary changes. Package multi-opening, consumption/amendment movements, Stock History switching, audit-only customer deletion and role enforcement pass synthetic browser checks.

No physical device acceptance is inferred. DEV publication requires separate approval; no Stable modification/deployment, Printer Bridge work, online infrastructure work or GuestPix access occurred. LND Classic remains actively refined until shop adoption and the additional owner-approved 1–2-week feedback period; LND Online implementation is gated on final Classic baseline approval.

The owner superseded the initial request to publish `398047f92e89f8c8a7d70327ff081b236a9b0075`, which is a documentation checkpoint with .25 markers. A new release commit is being created from the already-tested .27 source tree. The consolidated one-worker run passed 129/129 (zero skipped/flaky/unexpected); see `DEVELOPMENT_STATUS.md` for evidence. .25 remains the deployed rollback target until Pages verification succeeds. The installed-Chrome/CDP test fixture and safe task-owned cleanup procedure are documented in `AGENTS.md`.
# Active inventory redesign checkpoint — 2026-12-16

Worktree: `/private/tmp/lnd-inventory-redesign` on `feature/inventory-redesign-v16.5.12`, branched from published DEV .27 commit `200bb252b9cd86af13fba30723550c5a97726d31`. Keep this isolated worktree for redesign. Do not modify the Stable checkout or published DEV .27 checkout. No redesign publication is authorized yet. Stable remains v16.5.11. The owner has not accepted physical .27 features outside prior explicit evidence.

Latest owner direction supersedes old inventory documents: active modes are Disabled, Basic and Packaged; retire Advanced and containers from active operations. Basic and Packaged use one engine. See `DECISIONS.md` and `INVENTORY_ARCHITECTURE.md` for the approved accounting, migration and UI reference. No v17, authentication or online infrastructure work is in scope.

Implementation checkpoint: `inventory-engine.js` pure accounting core and `inventory-redesign.js` Classic adapter/UI are in progress. 20/20 Node engine tests and 7/7 focused Playwright browser checks pass. The initial browser fixture required unsandboxed local bind permission for port 4174; once granted, installed Chrome worked. A one-time run of the old 23-test inventory suite is not valid redesign acceptance because it asserts Advanced/container UI and old data shape; it exposed a legacy renderer DOM dependency, since patched with a hidden compatibility shell. Test reconciliation remains required. No full regression or physical tests are claimed.

No new stack or server. App state stays in `localStorage['lndPublicDemo']`; the candidate adds versioned `inventoryCore` while preserving `inventoryLegacyBackup`. Migration uses verified old formulas and should fail closed when ambiguous. Test only with synthetic records and preserve browser backups for any physical migration evaluation.

## Inventory redesign handover — candidate .29 checkpoint — 2026-12-16

Active work is isolated at `/private/tmp/lnd-inventory-redesign`, branch `feature/inventory-redesign-v16.5.12`, starting at published DEV .27 commit `200bb252b9cd86af13fba30723550c5a97726d31`. Stable v16.5.11 and the published DEV checkout have not been changed. Candidate `.29` is local and unpublished; `.28` commit `7c73c4711ce793e09c360288375cc25daf3ae745` is an earlier immutable test checkpoint, not a release candidate.

The redesign uses a pure shared accounting core (`inventory-engine.js`) and Classic adapter/UI (`inventory-redesign.js`). Active modes are Disabled, Basic and Packaged only. The core covers products, fixed-point balances, packages, append-only movements, operations, authorization, exact package selection, atomic consumption, adjustments, reconciliation, returns and mode conversion. Legacy Advanced migration is versioned and retains provenance; ambiguous data fails closed. Inventory UI is list-oriented, owner/role-gated, and has separate Stock History. No container workflow is active.

Fresh verification: `npm run test:inventory-engine` passed 27/27. Corrected affected Playwright group passed 67/67 with installed Chrome via isolated CDP, one worker, synthetic state and port 4174; a narrower corrective rerun passed 11/11. Prior 67-test run failures were triaged; one was a real incompatible-unit adapter validation issue and has been fixed, while four were stale old Advanced selectors/fixtures. These are not consolidated acceptance: the full suite must still run against the next immutable candidate commit. See `ACCEPTANCE.md` and `DEVELOPMENT_STATUS.md`.

Next: inspect staged diff; ensure generated evidence files and unrelated data are excluded; commit immutable `.29`; run the complete retained-plus-targeted regression on that exact hash with `LND_STABLE_ROOT=/Users/rcepres/LND/laba-nice-day-demo`; then update acceptance and release handover with exact test counts/hash. Physical acceptance is still outstanding and must be consolidated before requesting DEV publication approval. No publication or Stable promotion is authorized. Preserve DEV .27 and Stable .11. LND Classic adoption/refinement/freeze strategy remains; no v17 or infrastructure implementation.

### Final candidate .29 automation checkpoint — 2026-12-16

Tested app commit: `d4c3079708b7a165266b7f69d87d9aa8e8dd8fc5`; version/cache `v16.5.12-dev.2.2.29`. Full `npm run test:all` against that immutable commit passed 27/27 Node accounting tests and 141/141 one-worker Playwright tests, with zero skipped/flaky/unexpected. Result JSON is `artifacts/tablet-ux/playwright-results.json`. The suite used synthetic fixtures and installed Chrome via isolated CDP on port 4174. `LND_STABLE_ROOT` was explicitly set to the Stable checkout. No app source changed after this test.

The pre-test 150-browser discovery dropped to 141 after replacing nine Advanced/container-specific tests with tests against the owner-approved new model; unrelated prior suite tests remain. The 129/129 .27 result remains historical. Screenshots reside in ignored `artifacts/tablet-ux/inventory-redesign/` and the standard suite evidence directories. Historical tracked screenshots modified by fixture runs were restored; pre-existing untracked .23/.25 artifact directories remain untouched and unstaged.

I1–I7 are implemented and automated acceptance is complete for .29. I8 is still open: physical acceptance, then release review and separate owner authorization for DEV publication. Candidate is unpublished. Preserve published DEV .27 and Stable v16.5.11. No Stable promotion, Printer Bridge change, GuestPix access, authentication work, or v17/online infrastructure work has occurred.
# Current checkpoint — DEV .34 inventory refinement — 2026-12-18

Published DEV .33 (`74742c3ecfe81e0ae416cd5ecbaac326160e4c9e`) is the baseline; Stable v16.5.11 is unchanged. The owner-authorized .34 candidate is immutable app/test commit `19b0753d7de02f908964e08ad51f8c60b857eea6`, version/cache `.34`. It implements per-package opened-stock FIFO lots, idempotent v1→v2 stock-conserving migration, preferred package policies, By Packaging and By Product presentations, and per-user view persistence. Independent engine tests pass 37/37; full Playwright passes 156/156 on one worker using synthetic data, installed Chrome/CDP, port 4174 and `LND_STABLE_ROOT=/Users/rcepres/LND/laba-nice-day-demo`.

The first full Playwright attempt produced 155/156 because the synthetic Stable upgrade fixture defaulted to a nonexistent sibling checkout and returned Not Found. The specific `LND_STABLE_ROOT` fix was confirmed with 1/1 focused pass and the full suite then passed; no assertion or application change was needed. Screenshot files are in `artifacts/tablet-ux/v16.5.12-dev.2.2.34/final-evidence/`; result JSON is in `.../final-regression-verified/`. Artifacts are not release source and are not staged.

DEV publication is complete. Application release commit is `c2038feadb7dea0d65c845c5aba301dc5518af8f` and its legacy Pages build `1477225882` is `built`; documentation-only `main` checkpoint `0e38331104cbe84cd1bf228c9a0c5885ab1620db` also built successfully as Pages build `1477238033`. Live app and `sw.js` are .34, deployed application assets match the tested app tree, and the manifest preserves DEV identity, scope/start URL and standalone mode. Chrome/CDP smoke verified worker control, offline reload, DEV/Stable localStorage isolation, Stable v16.5.11 and no page errors. Published .33 (`74742c3ecfe81e0ae416cd5ecbaac326160e4c9e`) is the rollback target. Stop and await .34 physical acceptance. Outstanding .33 and non-inventory checks deferred from .27 are not silently closed. Stable promotion is not authorized.

# Current handover — DEV .35 inventory exceptions — 2026-12-18

Work only in `/private/tmp/lnd-inventory-redesign`, branch `feature/inventory-exceptions-v16.5.12-dev.2.2.35`, based on published DEV .34 app commit `19b0753d7de02f908964e08ad51f8c60b857eea6`. Version and cache markers are set to v16.5.12-dev.2.2.35. This candidate is not yet immutable, fully tested, or published. Preserve .34 as the rollback target; Stable v16.5.11 remains unchanged.

Implementation includes owner-approved INV-10–14 changes. Confirmed original INV-13 failure before application edits: .34 confirmed a valid order with required Ariel 80 mL at zero stock, but wrote no deduction and no exception; load status remained pending. `.35` blocks before confirmation and then commits actual recorded deductions plus the explicit unaccounted amount and exception only after physical-stock confirmation. A discovered `confirmInventoryPackageOpenings` Promise wiring bug is fixed; an end-to-end browser regression verifies cancel preserves stock/order and selection completes one order with one opening/consumption per product.

Tests so far: independent engine 40/40; the targeted exception group passed 6/6 before the last backup/restore test was added; layout run passed initial visual case, but later tests were blocked by browser launch/context startup. Do not treat full suite or package-selection screenshot acceptance as complete. The app captures already visually reviewed are in `artifacts/tablet-ux/v16.5.12-dev.2.2.35/visual/`.

The current blocker is installed Chrome/CDP fixture reliability, not a verified application regression: the fixture failed to initialize page localStorage, then an independent bounded Chrome start exceeded 10 seconds without stderr. System memory showed 38% free. A read-only process check found an unrelated isolated Playwright Chrome with its working directory in another project; it was not touched. Do not terminate other project processes. Resume after browser resources/setup are available, run focused checks and the full retained suite (one worker, synthetic data, port 4174, `LND_STABLE_ROOT=/Users/rcepres/LND/laba-nice-day-demo`), inspect all required screenshots, freeze an immutable candidate, and publish DEV only when release checks pass.

Owner actions: none currently. No Stable promotion. No access to Printer Bridge, Hybrid Lab, LND Online or GuestPix.

## Current handover — DEV .35 blocked before browser regression

Continue only in `/private/tmp/lnd-inventory-redesign`, branch `feature/inventory-exceptions-v16.5.12-dev.2.2.35`. Published DEV `.34` remains the rollback target. The approved implementation is in the worktree; no immutable release commit or publication exists. Stable `.11` is unchanged.

The fresh inventory-engine run passed 40/40. Browser test execution is blocked at fixture setup: sandbox web server bind to 127.0.0.1:4174 returned EPERM; one authorized elevated focused run started the server, but task-owned Chrome did not create DevToolsActivePort within 10 seconds and stderr was empty. Do not repeatedly run the full suite or stop unrelated processes. Resume with a bounded diagnostic of the task-owned Chrome launch/profile/permissions, then focused Playwright, visual captures, full retained regression, immutable commit, and only then standing-authorized DEV release.

## Resume .35 after bounded browser diagnostics

Local app checkpoint: `79dc762`, explicitly unverified. Branch remains `feature/inventory-exceptions-v16.5.12-dev.2.2.35`; published DEV `.34` remains rollback, Stable `.11` unchanged. The Chrome fixture now has a bounded 45-second startup and diagnostics; this follow-up is not yet part of a tested immutable candidate.

Installed Chrome failed isolated startup after 45 seconds without a port file or output; bundled Chromium failed after 20 seconds using pipe transport. Memory pressure was 33% free with 8174.88 MiB swap in use. The test server port had no listener. No task-owned profile remained; fresh profile mode was 700. Underlying cause is not known. Do not repeatedly retry. After the host browser startup issue is resolved, run one minimal smoke, then focused `.35` tests, capture/inspect remaining package-opening images, run the full one-worker suite, create immutable tested candidate, and perform standing-authorized DEV publication and live checks. No DEV deployment has occurred.

## .35 verification resume point — focused green

Checkpoint `79dc762` preserves the initial unverified implementation. Subsequent local working-tree changes fix the backup/restore engine reinitialization gap, clear resolution validation feedback correctly, add a concurrent-stock revalidation test, and set the tablet screenshot specs to DPR 1.75. Focused Playwright set passed 17/17. Chrome fixture recovered after owner freed Mac resources; isolated Chrome 159 CDP smoke passed in 645 ms.

`.34` root cause: `deduction()` returned `pending` for insufficient recorded stock with no stock commit; the order confirmation path ignored the return and continued persisting the order. `.35` now asks for explicit physical confirmation, revalidates changed shortage data and atomically commits valid deductions plus exceptions. Backup restore now reinitializes the engine from restored state and rollback from prior state.

Next: refresh the inventory engine Node suite; create the immutable final application candidate from the current working tree; run the complete one-worker retained Playwright suite against that commit; correct any `.35` defects and repeat affected tests. After every required test passes, the standing authorization permits DEV-only publication and live verification. `.34` is rollback. Stable `.11` unchanged.
# v16.5.13 local authentication — active isolated implementation (2026-12-19)

Owner-approved AUTH-01–AUTH-07 implementation is underway in branch `feature/v16.5.13-local-auth`, worktree `/private/tmp/lnd-local-auth`, based on DEV .35 documentation reference `d0d49de321fb6171c7c500af20ddb583798a6c9f` (tested app `2b03a29c1e90e1016e4bf80b31f3209132c26915`). Intended merge target is DEV `main` only after v16.5.12 is finalized, integration regression and physical acceptance pass. Keep the mandatory branch integration entry open until merge and integrated verification.

Current implementation is incomplete and unpublished. `local-auth.js` has been added after the existing app modules. It provides a PBKDF2-HMAC-SHA-256 verifier format (600,000 iterations, per-credential 16-byte random salt), legacy PIN upgrade prompt, owner recovery setup/rotation, progressive temporary lockout, persistent authenticated sessions and action-boundary guards for backup export, restore, reset and user administration. Follow-up work remains on scoped approvals, all confirmed handler guards, restore failure/role-collision cases, fixture migration, and focused/full regression. Syntax checks pass; no browser tests have yet passed for this branch. Do not treat the code as an accepted release candidate.

Authentication is browser-local operational deterrence only. A person with same-origin code or browser storage access can alter app logic/state, and exported JSON still contains sensitive business data even though auth verifiers/session state are removed. There is no server revocation or trusted authorization boundary.

Do not modify the shared DEV checkout or Stable, and do not publish this branch while .35 physical acceptance is pending. Preserve DEV .35 and its acceptance environment. Local synthetic testing only; use the one-worker CDP fixture when resources permit.

## Current workspace checkpoint — 2026-12-19



## v16.5.13 local authentication implementation handover — 2026-12-19

Continue exclusively in `/private/tmp/lnd-local-auth`, branch `feature/v16.5.13-local-auth`. Start checkpoint is `bd24465dcfadb892af08fcc527b185b224b458a5`; branch remains isolated and unmerged. Keep shared DEV .35 and Stable unchanged. Intended merge target: DEV `main` only after v16.5.12 is finalized, authentication physical acceptance passes, and the integrated suite passes. The mandatory integration entry remains open.

App/SW markers in this local worktree are v16.5.13-dev.2.2.13; `local-auth.js` is precached. Current focused evidence: prior combined auth/reset group 17/17, with an additional imported-account PIN setup test passing separately; rerun the full focused group before claiming current combined evidence. Full retained regression remains outstanding. Local-only, no deployment.

Main implementation files are `local-auth.js`, `index.html`, `inventory-engine.js`, and `inventory-redesign.js`. Key safeguards include PBKDF2 salted verifiers, legacy credential migration, manual lock/session continuity, scoped approvals, credential-free backup export, restore rollback/identity protection, role-aware user management, and fresh PIN approval on inventory resets. Do not treat browser-local authorization as tamper-proof; an unencrypted backup still contains sensitive business data.

Next actions: (1) rerun focused tests; (2) audit direct handlers and permission-matrix paths, including transaction release without changing its existing business rule; (3) run inventory-engine tests and the retained one-worker browser suite; (4) inspect failures without weakening assertions; (5) commit implementation checkpoint and update acceptance evidence. No publication or physical acceptance is authorized in this pending .35 environment.
### v16.5.13 local authentication — current handover (2026-12-19)

Continue only in `/private/tmp/lnd-local-auth` on `feature/v16.5.13-local-auth`, based at `bd24465dcfadb892af08fcc527b185b224b458a5`. The local `.13` implementation has passed 176/176 full Playwright tests and 40/40 independent inventory-engine tests; focused authentication/reset checks passed 17/17. This evidence is local and does not constitute physical acceptance or shared DEV publication. DEV .35 physical acceptance remains pending; Stable v16.5.11 is unchanged.

The current branch implements approved AUTH-01–AUTH-07. Reuse the existing roles, permission matrix, audit, and backup/restore. It is an interim browser-local deterrent; same-origin code/storage access can alter local state, and exported backups remain unencrypted business-data files. No remote authentication or automatic timeout is present.

Pending integration entry remains OPEN: after v16.5.12 finalization and acceptance, reconcile branch to the latest accepted baseline, run focused plus complete integrated regression, prepare and receive physical acceptance, merge to main DEV, verify the integrated build and rollback checkpoint, and only then close/clean up the worktree. Do not publish this feature branch into shared DEV or Stable while inventory acceptance is pending.
# Current workstream — integrated consumable pricing

Continue in `/private/tmp/lnd-consumable-pricing-v16.5.15` on `feature/v16.5.15-integrated-consumable-pricing`. Baseline proposal checkpoint is `731db03302a80d69458abf62ddf46508bb94f095`; preserve accepted DEV `.17` (`95a651a58784e14effc37cf3746128e6df54c0b5`, release `fccf939c2fea8120115dee630c4fc5e3b0d05ca4`) as rollback. INT-02 backup work remains paused and excluded. INT-01 remains accepted/closed.

The owner answered all five business questions twice, consistently; recorded decisions are in the integrated pricing spec. Implementation is authorized for these rules. Work so far: product configuration adds initial/extra serving quantity and per-load premium surcharge; existing Load Add-ons can be linked to detergent/fabcon; per-load editor has shop/customer/none, paid serving steppers, complimentary mL, pricing previews and immutable load snapshots; stock planning reads the snapshotted actual use; transaction charges are itemized. Candidate marker is `.18`, with no deployment yet.

Current blocker is test infrastructure: after narrowly authorized loopback on port 4174, Chrome CDP did not become ready within 45 seconds, with no DevToolsActivePort or output. The focused tests therefore did not start. Continue with bounded browser-fixture diagnosis, run the focused suite and one-worker retained regression with `LND_STABLE_ROOT=/private/tmp/lnd-stable-v16.5.12-regression-20261219`, inspect required visual evidence, persist the migration/rollback checks, then publish `.18` under standing DEV authorization only if all safeguards pass. Consolidate physical acceptance with remaining release-relevant `.17` items. No Stable deployment; production backup/maintenance/explicit approval gates remain.

### Host-side .18 regression workflow

The restricted Codex networking attempts are stopped. Use the isolated host-side runner `scripts/run-host-playwright.sh` from `/private/tmp/lnd-consumable-pricing-v16.5.15`. First run `bash scripts/run-host-playwright.sh focused`. It uses the existing Chrome at `127.0.0.1:19437`, pinned LND Playwright 1.66.0 dependencies, worker count 1, synthetic Stable fixture, and test-owned server/contexts; it never launches or closes owner Chrome. Evidence location is printed at completion and contains `execution.log`, JSON results, traces/screenshots, plus copied legacy visuals. Review evidence before running full mode. INT-02 stays paused; no Stable deployment.

### v16.5.15 host-side regression follow-up — 2026-12-20

Current branch/worktree remain `feature/v16.5.15-integrated-consumable-pricing` at `/private/tmp/lnd-consumable-pricing-v16.5.15`. Reviewed owner run `20261220T113311Z-12674-focused` at HEAD `19d0491818a4d7f79a50a4ef9a67e731a54d27b8`. The PHP 235 UI total matches the actual selection (premium fabcon changed to customer-provided; detergent remains shop-provided with two paid servings), so corrected the test expectation and added exact charge/stock-plan assertions, without changing application pricing code. Charge-array order was non-semantic; exact component/amount/count assertions are now order-independent. Trace pinpoints smoke timeout at its explicit full-page screenshot after app/auth-shell checks; removed that screenshot call, retaining the smoke assertions and failure artifact capture. Inventory engine 40/40 and pricing core 6/6 pass locally; browser suite awaits rerun. Run from this worktree: `bash scripts/run-host-playwright.sh focused`. Preserve `.17`; no publication until all required verification passes. INT-01 accepted; INT-02 paused/excluded; Stable untouched.

### Pricing scenario follow-up — 2026-12-20

Reviewed second owner-hosted run `20261220T120817Z-14094-focused` (4/5). The failed `oneShop` fixture assigned a fresh full-service selection: no detergent, premium fabcon selected, and no paid extras. It did not retain the earlier detergent servings; PHP 235 is correct (PHP 205 base + PHP 30 premium surcharge). Explicit test cases now separate standard one-shop PHP 205, standard plus two extras PHP 235, premium initial supply in Regular Service PHP 205, and premium initial supply in Full Service PHP 235. Existing override and multi-load assertions remain. The host runner supports `gated`: after focused browser pass, it runs Node engine/core suites and then the complete Playwright suite; a failed gate prevents later suites. Node pricing 6/6 and inventory 40/40 plus syntax/diff checks pass locally. Next run: `bash scripts/run-host-playwright.sh gated`. INT-01 accepted, INT-02 paused/excluded, no Stable changes.

### Browser lifecycle and result-capture correction — 2026-12-20

Latest evidence: owner-hosted `20261220T121636Z-14617-gated`, tested HEAD `5ba35c0eb64f0ddf0513d8bcdf3fb50cb44ee916`. The no-shop object evaluated `cartSubtotal()` only in the final returned object after `cart` had become two loads; now the PHP 190 value and no-shop charges are captured before subsequent mutations. The scenario test resets cart/service options at each case and checks exact sources, ignored extras, charges and plan; all zero/105 override and later two-load assertions remain. The Regular Service timeout occurred in full-page screenshot after calculation assertions; the subsequent test connected and created context but timed out at `Create page`, so screenshot-related CDP degradation is plausible but not confirmed. Explicit suite screenshots are now viewport-only. Playwright owns and closes per-test contexts; no application tabs are intentionally reused.

A `managed` runner option is prepared: each run starts a separate installed Chrome in a unique private profile, advertises CDP on loopback only, waits at most 45 s for HTTP/WebSocket readiness, and cleans only the process group started by this task. It no longer disables Chrome's sandbox. If PID ownership is ambiguous, cleanup stops and preserves the profile rather than signal an unrelated process. Existing external Chrome mode remains as fallback and is never closed. Host execution is still pending; managed startup and full suite have not been verified. Recommended next command: `bash scripts/run-host-playwright.sh gated managed`. INT-01 accepted, INT-02 paused/excluded, Stable unchanged.


## Reconstruction checkpoint

Current pricing checkout: `~/LND/worktrees/lnd-consumable-pricing-recovery`. Earlier temporary paths and checkpoint IDs above are historical evidence. This replay starts at published DEV .17 and requires fresh acceptance. The synthetic Stable source fixture is `~/LND/worktrees/lnd-stable-v16.5.12-regression`. Activate managed Chrome using `bash scripts/run-host-playwright.sh gated managed`. The external browser mode remains available for the dedicated LND endpoint on port 19437. INT-01 remains accepted. INT-02 is paused and excluded. The release requires fresh automated verification and one consolidated physical acceptance session for affected workflows and still-open .17 items.

## Reconstructed DEV .18 handover

Work in `~/LND/worktrees/lnd-consumable-pricing-recovery` with a persistent Git common directory in `lnd-dev-recovery`. Use the verified remote feature and local bundle checkpoints before moving or pausing work. Original session data and synthetic browser evidence are restricted to the local recovery archive and vault. The canonical accepted INT-01 release is in DEV ancestry. INT-02 remains paused with its evidence and cleanup items preserved. DEV .17 release `fccf939c2fea8120115dee630c4fc5e3b0d05ca4` is the application rollback point. Do not process pending priced .18 loads with older code, which cannot apply their new per-load snapshots. Application rollback never reverses data. Stable promotion requires separate approval, maintenance coordination and verified off-device JSON backup under the owner-approved release-specific media exception.

## Reconstructed DEV .18 live verification

DEV v16.5.13-dev.2.2.18 is live at https://rbcepres.github.io/laba-nice-day-demo-dev/. Pages build 1485306281 reported built for release 1bdfe9074921e9558de31b4e848a470e76be8034. SHA-256 matched the live worker, manifest, application and all precache assets to the release. A task-owned Chrome profile verified live service-worker control, scope, versioned cache, offline reload and isolation from a second synthetic origin. Owner physical acceptance remains pending. Rollback is DEV .17 at fccf939c2fea8120115dee630c4fc5e3b0d05ca4.

## Development preservation and autonomous browser verification

The persistent project standards are in AGENTS.md. Use managed Chrome explicitly with `bash scripts/run-host-playwright.sh gated managed` and scoped host execution when needed. The measured reconstruction timeline and reusable recommendations are in DEVELOPMENT_VERIFICATION_RETROSPECTIVE.md.

**Open recovery action — encrypted off-device preservation.** Preserve the complete available INT-02 reconstruction materials, private LND session history and index, and their integrity manifest in an owner-approved encrypted location independent of this Mac. The two access-restricted local copies are on the same device. Keep the material outside Git and public artifacts. Verify archive integrity and perform a sample read or restore independently of the Mac before closing this action. Keep INT-02 paused and excluded. DEV .18 awaits consolidated physical acceptance.

## Current handover — DEV .19 acceptance fixes — 2026-12-25

Worktree: `/Users/rcepres/LND/worktrees/lnd-dev18-acceptance-fixes`; branch `feature/dev18-acceptance-fixes`; tested HEAD `750d84d1e4f15fbaf9979044ea3de5950a9b3592`. Candidate is `v16.5.13-dev.2.2.19`, cache `lnd-demo-dev-v16.5.13-dev.2.2.19`. The managed gated run at `artifacts/tablet-ux/host-side-runs/20261224T171940Z-69081-gated/` passed focused 11/11, Node 47/47 and full Playwright 202/202 using one worker. App/checkpoint and evidence remain in persistent LND storage.

The three .18 reports are addressed: shared list touch affordance (physical trigger still unproven), lowercase legacy category eligibility (existing product configuration exposed without identity/history changes), and canonical inventory-engine product lookup plus stable service mappings/confirmation enforcement for the approved consumable pricing rules. Physical acceptance remains pending. `.18` release `1bdfe9074921e9558de31b4e848a470e76be8034` is immediate rollback. INT-01 remains accepted; INT-02 paused and excluded; Stable unchanged. After DEV publication, verify live assets/version/cache, worker control, offline reload and DEV/Stable isolation, update this handover with build/release commit, then provide the focused checklist and stop.

### DEV .19 publication evidence — 2026-12-25

DEV `main` is at `7e47b429da9249c1e26f86a4f6e3204dbb6655d`; Pages build `51634708699` succeeded. This documentation-only follow-up points to tested app `750d84d1e4f15fbaf9979044ea3de5950a9b3592`. Live app and cache both show `.19`; published app/worker/manifest/inventory/pricing/auth hashes equal the tested tree. Fresh task-owned Chrome passed service-worker control, offline reload, manifest identity and zero-page-error checks. Stable was not opened or changed. Separate DEV and Stable origins remain intact. `.18` is immediate rollback. Physical acceptance is pending.

## INV-SCROLL-01 and UX-MODAL-01 handover — 2026-12-25

Persistent worktree: `/Users/rcepres/LND/worktrees/lnd-dev19-scroll-modal-audit`; branch `feature/dev19-scroll-modal-audit`; base `d483ddd15f56bad037fb6b38f08a54e75b4528c7` (preserved and verified in `/Users/rcepres/LND/worktrees/lnd-dev19-postdeploy-docs.bundle`); current implementation checkpoint `2651743a21d82fc95de5d6bef769fe3b4bc0ec60`. The checkpoint is a DEV-only inventory scroll diagnostic candidate, version `.20`, and is not a physical scrolling fix. The previous published DEV .19 remains `7e47b429da9249c1e26f86a4f6e3204dbb6655d`; `.18` remains its immediate rollback. Stable was not accessed or changed.

Fresh verification on the immutable local candidate: 13/13 focused, 47/47 engine/pricing, 204/204 full Playwright; one worker, managed Chrome, synthetic fixtures. See `artifacts/tablet-ux/host-side-runs/20261225T024154Z-543-gated/`. Evidence validates browser interactions only. The physical issue remains open.

The diagnostic aid is loaded in DEV .20 and inert unless the URL is the DEV Pages path (or matching local DEV test path) and the active account is Owner/System Administrator. It captures no form values, customer/order text, stock quantities, credentials or other business content; maximum 180 records. On the tablet, use this procedure: (1) sign in as Owner/System Administrator; (2) open Settings → System → Inventory touch diagnostics · DEV; (3) tap Start capture; (4) go to Inventory and attempt the swipes that fail in By Product and By Packaging, including inside a product row and outside it; (5) return to Settings → System; (6) tap Stop and prepare report, then Copy report; (7) send the pasted report. Do not include screenshots with business data.

`INV-CONFIG-01` and `PRICE-CLARIFY-01` are closed as passed. Preserve .19 physical results B–E and do not ask for repeat checks. `INV-SCROLL-01` remains failed/open until the physical gesture is diagnosed and the correction is physically retested. `UX-MODAL-01` is a separate audit-only file, `UX-MODAL-01_AUDIT.md`; no modal change is implemented. Owner approval is required before proposed modal text or design changes.

### DEV .20 publication and live smoke — 2026-12-25

Published DEV main fast-forwarded from .19 `7e47b429da9249c1e26f86a4f6e3204dbb6655d` to release/documentation checkpoint `7974f89aa45e78ec20e8452273213f9aefe6857a`; tested application commit is `2651743a21d82fc95de5d6bef769fe3b4bc0ec60`. The release contains the bounded DEV owner diagnostic plus version/cache, regression and documentation updates. `.19` remains the immediate rollback.

Live HTTPS returned 200. App version and worker cache are `v16.5.13-dev.2.2.20` / `lnd-demo-dev-v16.5.13-dev.2.2.20`. SHA-256 matched tested files: `index.html` `ec9cf30998975fc93308de064cd42319feb0b0e74da1abf5e34ea9a1b4c584fa`; `sw.js` `5a266a62610605f36725aaa1ff348b69901a6a4883a1b5985bd821dfa6f668bc`; `manifest.webmanifest` `eaa1111dbab63b67cca59c8822e4b59252fc5388511d0457966c175fb0de6b1f`; `v27.js` `a65db0d9ce8bb1d9564fe1fbfb8da1bf62ec2ffc66fb04f1f2d747804774e601`; and `inventory-scroll-diagnostics.js` `8f05d4f816ac0d0b4ed8d966d159754235d0d13e053a463eca08663efb2d3c4c`. The live manifest matches the tested file (DEV name/icons and relative start URL/scope). A fresh private Chrome profile verified worker control, offline reload, diagnostic module availability, and zero uncaught page errors. The synthetic DEV origin `https://rbcepres.github.io` is distinct from Stable `https://lnd.rbcepres.com`; Stable was not opened. Live smoke evidence is retained at `artifacts/tablet-ux/host-side-runs/20261225T024154Z-543-gated/deployment/live-smoke.json`.

The owner still needs to use the touch diagnostic to locate the physical scroll failure. Automated tests are not physical acceptance.

### DEV .21 scroll ownership handover — 2026-12-25

Candidate `a4d528b4d4cf0b3d0d3eee9c52a6bd4637ff1949` corrects responsive vertical scroll ownership. In portrait/narrow layout, the document scrolls when a gesture starts inside a list with no internal range; in landscape, the list retains its own range. The trigger was confirmed from the physical diagnostic and reproduced in the 480×1026 fixture. Evidence: focused 13/13, engine 47/47, full Playwright 206/206, one worker, managed Chrome, `artifacts/tablet-ux/host-side-runs/20261225T034754Z-13565-gated/`. `.20` is rollback. Full physical touch retest remains pending and is the only open .20 finding; do not repeat accepted .19 checks B–E. Stable is unchanged, INT-02 is paused, UX-MODAL-01 is proposal-only.

Publication completed at DEV main `fd511d966d131f9c3d88c5f67e638e817749ba9f`; Pages build `1502198625` is built. Live index, service worker and manifest hashes match. Isolated managed Chrome confirmed live `.21`, expected service worker/cache, manifest, offline reload and zero page errors; Stable was not opened. Deployment evidence is at `artifacts/tablet-ux/host-side-runs/20261225T034754Z-13565-gated/deployment/`. Keep `.20` as rollback and `INV-SCROLL-01` open pending physical acceptance.

### DEV .23 correction candidate — 2026-12-26

Application checkpoint `9edaa4e01af4f75f4c311d742e6ad0592a2b681e` is a new local authentication-deferred candidate based on published `.22`; it does not modify frozen Production `.13`, rollback artifacts or prior `.21`/`.22` evidence. It fixes the legacy Edit User template exception and renders configured products for internal `shop` defaults. PIN reset was supported in `.12` through Edit User's New PIN field; legacy resets keep SHA-256 format and already-migrated resets retain PBKDF2 format. Owner self-edit cannot silently change role. Synthetic Wings/Champion defaults and Ariel/Downy premiums verified all four configured Full Service prices and premium reversion.

Managed regression: focused consumable 13/13; auth-disabled cumulative 54/54; auth-enabled 47/47 core and 219 browser passed, 1 auth-disabled-only test skipped. Final evidence: `artifacts/tablet-ux/host-side-runs/20261225T235121Z-25314-auth-disabled/` and `artifacts/tablet-ux/host-side-runs/20261225T235235Z-25630-auth-enabled/`. Evidence scope is in `AUTH_DEFERRED_DEV_23_FINDINGS.md`. DEV publication/live smoke are the next technical gate. After publication, await owner physical acceptance on the focused checklist in `ACCEPTANCE.md`. G01 publication remains held; reconcile the credential/service-worker corrections and both fixes into G01 before its testing/publication. G02 remains gated. Production remains NO-GO, Stable deployment is unauthorized, rollback rehearsal is waived by explicit owner decision, and INT-02 remains paused.
## Current handover — DEV .23 accepted; G01 .24 ready for physical review — 2026-12-26

- AUTH-DEFERRAL: implementation and applicable owner acceptance complete in `.23`. Enhanced auth remains retained and enabled-mode regression remains required; Production activation is deferred. Future activation needs separate owner approval and applicable physical acceptance.
- PRODUCTION: original frozen auth-enabled candidate and auth-compatible rollback are preserved. Revised Production candidate is still being finalized from accepted `.23` behavior; no Stable deployment. Physical rollback rehearsal is NOT TESTED under owner-approved exception. Fresh verified off-device backup, co-owner coordination, maintenance window, final release safeguards and explicit deployment approval remain outstanding.
- UX-MODAL-01: G01 is on isolated DEV branch/worktree `feature/ux-modal-g01-dev24`, based on `.23`. Auth-disabled and auth-enabled cumulative checks passed as recorded in `DEVELOPMENT_STATUS.md`. G01 hosted physical acceptance is the next gate; G02 remains blocked on that result. All 38 approved immutable IDs remain in `UX-MODAL-01_OWNER_DECISION_DETAILS.md`; merge-back remains mandatory.
- The G01 review page is synthetic and unlinked from the app. Physical acceptance should use the hosted review page and normal DEV origin. No USB, ADB, storage clearing, or PWA removal is needed. Do not create business records during this G01 review.
- INT-02 remains paused. No Stable promotion is authorized.



## DEV .25 G01 reconciliation — 2026-12-26

G01 uses the owner-accepted `.23` source commit `9edaa4e01af4f75f4c311d742e6ad0592a2b681e` and retains its authentication deferral/credential compatibility, Edit User/PIN reset, and consumable selection/pricing corrections. The verified release cache-isolation correction is included: version-qualified app URLs are precached by the `.25` service worker, including the G01 foundation. `.24` remains the previous published checkpoint; no `.24` physical acceptance was claimed.

Fresh managed Chrome, one worker, synthetic records: authentication-disabled cumulative **61/61 PASS**, evidence `artifacts/tablet-ux/host-side-runs/20261226T021412Z-48096-auth-disabled`; authentication-enabled engine **47/47 PASS** and browser **227 PASS, 1 expected skip**, evidence `artifacts/tablet-ux/host-side-runs/20261226T022318Z-50632-auth-enabled`; focused same-origin `.12-authcompat.1` upgrade/rollback **1/1 PASS**, evidence `artifacts/tablet-ux/host-side-runs/20261226T022211Z-50478-rollback-compat`. The cumulative enabled run covered the same-origin fixture after its selected-cache assertion was made fixture-aware.

Candidate `.25` physical acceptance is pending. Checklist: `UXM_G01_DEV25_PHYSICAL_ACCEPTANCE.md`. G02 remains gated on owner acceptance. No modal UI is in the Production candidate. Production remains NO-GO; Stable unchanged; physical rollback rehearsal remains NOT TESTED — owner-approved exception; INT-02 remains paused.


## DEV .25 publication and G01 gate — 2026-12-26

The `.25` G01 candidate is published as a fast-forward to DEV `main`, commit `c042757532a6ba0ea806b910ff5bf38fac45794a` (parent `.24` checkpoint `7d8df89577bacf0efc4677e632f995f311a3bf11`). GitHub Pages run `51884160111` succeeded. Live `index.html`, `sw.js`, `release-config.js`, `manifest.webmanifest`, `ux-modal-foundation.css` and `ux-modal-foundation.js` match the committed files byte-for-byte. Live config says `.25` and `authenticationEnabled: false`; the review page returns 200. Evidence for source files, test runs and preserved screenshot changes remains in this worktree. A mode-0600 recovery bundle `/Users/rcepres/LND/recovery/lnd-ux-modal-g01-dev25-20261226.bundle` independently restored commit `c042757532a6ba0ea806b910ff5bf38fac45794a` and passed `git fsck`; SHA-256 `8a781430c1677366223bc7a4a4da7f638b2b0f8dc2ffa9ef6a200adf6507584c`.

G01 physical acceptance is pending. Owner instructions are in `UXM_G01_DEV25_PHYSICAL_ACCEPTANCE.md`. G02 remains gated until that physical acceptance passes. The supported physical workflow is normal hosted DEV; no USB, ADB, Mac connection, storage clearing or PWA removal is requested.
# Current handover — G01 `.27` published; Preview physical retest pending — 2026-12-26

- G01 branch/worktree: `feature/ux-modal-g01-dev24` at `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`. Published DEV application commit: `a915d7e4614cc14483a22df23844f5571624db20`; review: <https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html>.
- `.26` owner physical PASS results remain retained for version, grouped actions, focused input, nested actions, repeated interaction stability and Operational dialog. `.26` G01-04 was FAIL. `.27` corrected G01-04; focused and cumulative suites passed in both auth configurations and hosted core asset bytes match.
- Next owner action: complete the focused G01-04 checklist in `UXM_G01_DEV27_PHYSICAL_ACCEPTANCE.md`. G01 remains open; G02 cannot begin until that physical gate passes.
- Production remains `v16.5.13-auth-deferred.2`; no modal change is in Production. Production `.3` backup hotfix remains separate and undeployed. G01 contains the automated `.3` backup correction; `.26` physical review did not test it. INT-02 remains paused.
- Preserve the other uncommitted artifact-image changes in the G01 worktree. Do not stage or overwrite them. The private `.27` recovery bundle covers the published candidate and this documentation checkpoint; its verification details are in the handover response.

## DEV .28 and Production .3 handover

DEV .28 is published and verified. Owner completed the five preview retests; all passed. Combined with the six prior results, G01 physical acceptance is 7/7 PASS. G01 accepted source is `86648450e9d0e61e3f169c93dada0ce053edad5f`; evidence and outcome are in `UXM_G01_DEV28_CHECKPOINT.md` and `UXM_G01_DEV28_PHYSICAL_ACCEPTANCE.md`.

G02 is now authorized and active on isolated branch `feature/ux-modal-g01-dev24` at `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`. Implement F01–F05 with business-outcome parity; use synthetic fixtures and run both authentication configurations. Do not publish before automated safeguards pass. G03 remains gated on G02 owner acceptance. Production `.3` is separate and live; no Stable promotion. Preserve the G04-B/F24 receipt preview follow-up separately. INT-02 remains paused.


## UXM-G01 acceptance and G02 candidate — 2026-12-26

Owner accepted DEV `v16.5.13-dev.2.2.28` G01 at **7/7 PASS**: six carried-forward checks plus all five G01-04 retests (Fold closed; unfolded portrait; unfolded landscape; live fold/unfold and rotation; both app column preferences). Accepted G01 application source is `86648450e9d0e61e3f169c93dada0ce053edad5f`; its source remains an ancestor of the active G02 line. G01 is closed for this group. Evidence is indexed in `UXM_G01_DEV28_CHECKPOINT.md` and `UXM_G01_DEV28_PHYSICAL_ACCEPTANCE.md`.

G02 F01–F05 is implemented in the isolated continuation branch `feature/ux-modal-g01-dev24` at `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`. Candidate `v16.5.13-dev.2.2.29` adds the operational Choose supplies editor with service/load context, unified named product/Customer provided/None selection, paid-serving and free-mL controls, live Stock to use/additional-charge/estimated-price summaries, automatic Full Service savings feedback and role-aware unavailable paid-extra guidance. Apply-first-load-to-all copies supply choices while retaining per-load paid/free extras and independent exceptions. The UI delegates calculations, validation, snapshots, stock plans and persistence to the existing consumable pricing and inventory paths; no pricing or inventory engine change is intended. The existing Production `.3` backup correction remains in the branch.

Fresh synthetic, managed Chrome, one-worker verification: focused consumable browser suite **16/16 PASS** in both authentication configurations; 47 Node/core tests **47/47 PASS**; full auth-disabled browser regression **218 passed, 19 expected auth-only skips, 0 failed**; full auth-enabled browser regression **236 passed, 1 expected configuration skip, 0 failed**. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T102018Z-12507-gated/` and `artifacts/tablet-ux/host-side-runs/20261226T102457Z-13924-gated/`. Tests cover four configured Full Service supply/premium combinations, default identity/display/pricing/stock-plan alignment, premium return to defaults, multi-load independent selections/apply-all, conversion and savings, paid/free extras, unavailable-role guidance, narrow/reduced-height modal geometry, and persisted order/stock snapshots through the existing suite.

DEV `.29` was published from commit `d42c41eb63b8b9b889e9f48ccb23203e15d8a976`; GitHub Pages run `51935348361` succeeded. The hosted review page, release configuration, service worker, app shell, shared modal assets, consumable modal and manifest all returned HTTP 200 and matched the committed local bytes. Config reports `.29` with enhanced authentication disabled; the worker cache is `lnd-demo-dev-v16.5.13-dev.2.2.29` and precaches `consumable-modal.js`. Physical acceptance remains pending; automated checks are not owner acceptance. Checklist: `UXM_G02_DEV29_PHYSICAL_ACCEPTANCE.md`. G03 remains gated on G02 physical acceptance. Stable remains Production `.3`; no Stable promotion is authorized. G04-B/F24 receipt preview work remains separate; INT-02 remains paused.


## 2026-12-27 UX-MODAL-01 G02/G03 checkpoint

G02 `.29` physical acceptance is owner accepted at 12/12 PASS. The owner explicitly deferred physical retest of the three refinements; record that retest as NOT TESTED, not passed. G03-A through G03-D are implemented and checkpointed. Full synthetic regression passed with enhanced authentication enabled (241 passed, one configuration-specific skip) and disabled (71/71 passed). Exact evidence and subgroup details: `UXM_G03_CHECKPOINT_20261227.md`. Consolidated `.30` candidate publication is still pending version/cache safeguards and publication verification. No Stable action occurred.
## 2026-12-27 — UX-MODAL-01 consolidated G02/G03 `.30`

Correct continuation is `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`, branch `feature/ux-modal-g01-dev24`, common Git directory `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`. Exact `.29` source `d42c41eb63b8b9b889e9f48ccb23203e15d8a976`, accepted G01 ancestor `86648450e9d0e61e3f169c93dada0ce053edad5f`, G02 refinement checkpoint `2d889cce5c20fbc67130eed0444c2a83da25e617`, G03-A `fb8f21f5a6c3859ccad8b242f0c889c5c9709e7b`, G03-B/C/D `6ced64b`, and `.30` checkpoint `39e922ce7ff24f09f03da4a66e871734b01506ce` are preserved. DEV `main` points to `.30`; public changed assets were verified byte-identical.

Fresh cumulative synthetic results: enabled 241 passed, 1 configuration-specific skip, zero failed (47/47 Node core); disabled 71/71 passed. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T172828Z-53430-auth-enabled/` and `artifacts/tablet-ux/host-side-runs/20261226T173344Z-54760-auth-disabled/`. G02 `.29` original 12/12 and G01 7/7 physical acceptance carry forward. The G02 three refinements and all G03 groups remain physical **NOT TESTED — owner-authorized deferral**. Use `UXM_G02_G03_DEV30_PHYSICAL_ACCEPTANCE.txt`. G04 remains gated. Production v16.5.13-auth-deferred.3 was not changed; INT-02 remains paused.

Review page: `https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html`. Release config reports `v16.5.13-dev.2.2.30` and `authenticationEnabled: false`; worker cache is `lnd-demo-dev-v16.5.13-dev.2.2.30`. The public Pages run ID was not available through the API; cache-busted HTTP 200 and byte-for-byte asset matches are recorded in `UXM_G03_CHECKPOINT_20261227.md`.

## INT-02 continuation handover — 2026-12-27

Continue only in `/Users/rcepres/LND/worktrees/lnd-int02-auth-deferred-dev32`, branch `integration/int02-auth-deferred-dev32`, based on published DEV `.32` app commit `7eaf5932af6ff7d8ec28c05a694eb68b0d2f7386`. Remote partial/unaudited source checkpoint: `origin/recovery/int02-integrity-v2-20261227` at current tip `750d1b5fa689e517d6de8d04d19b58ea0e2799b9`. The source checkpoint was independently fetched and `fsck` verified; no raw session archive, credentials, screenshots, or shop data were included. The current local branch has the checkpoint commits and only untracked/modified test screenshots remain outside the source commits. Do not alter shared DEV `.32` or Stable `.3`.

Fresh regression: disabled full browser 235 passed / 20 expected skips; enabled full browser 254 passed / 1 expected skip; zero failures; Node core 47/47 in both configurations; backup/key/Worker 36/36; focused backup UI 8/8. Evidence locations and the eight-case count reconciliation are recorded in `INT02_CONTINUATION_CHECKPOINT_20261227.md`.

Next authorized remote task after Cloudflare access returns: verify only the DEV Worker/D1 with synthetic records; verify Google OAuth refresh and actual Drive SHA-256/checksum timing, exact revision binding, real encrypted upload/list/retrieve/decrypt/restore, completeness including IndexedDB media, dataset isolation, retention/recovery and failures. Physical replacement-device acceptance remains **NOT TESTED**. Drive Trash recovery uses D1 claims and pre/post checks but does not eliminate the non-atomic external modification race; Trash consumes quota and may expire automatically. Local host hash benchmark shows an approximately 1.34 GiB RSS peak at 200 MiB under Node and does not establish Fold-device behavior; assess a maintained streaming SHA-256 implementation if a representative browser/device confirms unacceptable memory use. Do not change the 200 MiB limit without approval.

Owner Cloudflare action: reconnect ChatGPT Settings → Apps → Cloudflare, granting requested read-only `user:read`, `account:read`, `workers-scripts.read` scopes. Separately confirm in Cloudflare Dashboard → Manage Account → API Tokens that the former `LND Backup DEV` token is expired or revoked, then remove its old local plaintext token file from its known original location. The path is not present in this checkout and no credential value was inspected or requested. Do not send credentials in chat.

Keep future merge-back obligations open for Route B source, the separate `docs/lnd-int-gate-01` branch, INT-01, INT-02, UX-MODAL-01, authentication deferral, Production `.3` backup hotfix and remaining accepted fixes. No DEV publication, Stable action or physical waiver was made here.

## INT-02 follow-up checkpoint — 2026-12-27

Current isolated INT-02 branch: `integration/int02-auth-deferred-dev32`, worktree `/Users/rcepres/LND/worktrees/lnd-int02-auth-deferred-dev32`, common directory `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`. Wrangler dependency checkpoint `5b1565d3ef0f16712e6dc9b6b818f6ae36e22f44` is on `origin/recovery/int02-integrity-v2-20261227` and was independently cloned and fsck-checked. The local WIP adds vendor-pinned incremental raw SHA-256; cumulative regression is fresh and passing in both authentication modes. Follow-up source and evidence details: `INT02_CONTINUATION_CHECKPOINT_20261227.md`.

Latest complete source checkpoint: `4b7ce4e175dc1270d8b5cce93ad9cc586f587695` on the same remote branch. An independent clone matched it and `git fsck --full --no-reflogs` passed. The cumulative authentication-disabled and enabled runs were both performed after the hash implementation; backup/key/Worker tests passed 37/37 after the added standard-vector cases. The 10/50/100/200 MiB host-only hash benchmark and its slower-time/lower-memory tradeoff are recorded in the continuation checkpoint. Physical tablet measurements remain **NOT TESTED**.

The connected Cloudflare tool returns endpoint-specific results: account enumeration succeeds, Worker script listing returns 403 without enough detail to separate permission from connector capability, and D1 listing returns 401/code 10000. Wrangler works locally at pinned 4.176.0, but no Wrangler authentication exists. OAuth offers broad Worker/D1 scopes rather than the needed per-Worker read role. Do not reconnect the connector or approve broad OAuth scopes. Proposed minimum access for deployed Worker source verification is an owner-created API token scoped to Content Read-Only on only `lnd-backup-auth-dev`; secure Keychain retrieval still needs owner-approved design and context testing. A deployment or D1 write scope is not requested.

The historical plaintext token path was checked absent; this handover intentionally excludes it. `LND Backup DEV` expiry/revocation remains remotely unverified. Owner dashboard check is required. No public publication of the separate CF-MGMT-01 documentation branch occurred; GitHub automatic review rejected the public payload for sensitive infrastructure disclosure. That branch remains a merge-back obligation. INT-02 remains unaccepted and undeployed; live Drive, device and replacement-device recovery checks remain outstanding. No shared DEV `.32`, Stable `.3`, or real shop data was modified.
