# LND Development Status

## DEV .33 — persisted Inventory settings and demo-label correction — 2026-12-17

- Published DEV candidate `v16.5.12-dev.2.2.33`. Immutable application/test commit `74742c3ecfe81e0ae416cd5ecbaac326160e4c9e`; Pages deployment workflow `50018664129` and deployment `8627311623` succeeded. Previous published DEV `.32` remains the immediate rollback target at `027adb771aacfadcbb90bb25b4c72898228909a1`. Stable v16.5.11 is unchanged.
- INV-01 reproduced using a persisted, signed-in `.31`-shape System Administrator session. On first load, the settings-tab initializer captured a fixed panel list before the redesigned Inventory panel was created; Inventory selection activated the tab but left its panel hidden. No page runtime exception or role-based visibility failure was found. The initializer now resolves current panels when showing a tab. Settings content is initialized before inventory-health handling, with a visible non-destructive diagnostic for invalid persisted inventory state instead of a blank view. No existing records are reset or replaced.
- Prior tests missed this because fixtures signed in after scripts had initialized; sign-in triggered a full render that masked the already-unlocked persisted-session startup order. New regression tests load pre-authenticated `.31`-shaped saved state, assert the actual panel and controls are visible/usable, exercise persisted demo-label OFF/ON across reload, and check invalid inventory diagnostics without mutating saved data.
- REG-01: the generated `DEMO` badge follows `showDemoLabels`; the text `Demo Sys Admin User` is the persisted account identity and is retained. DEV branding is independently visible regardless of the preference. Payment safety warnings and account names were not suppressed.
- A test-only timing defect was also fixed: custom-category input binding ran asynchronously after dialog creation and could miss an immediate selection. Binding is now synchronous. Inventory settings focused tests passed 4/4; inventory engine 30/30; full one-worker Playwright regression 154/154 on immutable commit `74742c3` (synthetic data, port 4174, installed Chrome/CDP). Screenshot `artifacts/tablet-ux/v16.5.12-dev.2.2.33/focused/inventory-settings-persisted-session.png` was visually inspected at 1097×634.
- Live DEV root, manifest and worker return HTTP 200. Live index, `manifest.webmanifest`, and `sw.js` SHA-256 match the published candidate; application version is .33, manifest name/short name are `Laba Nice Day DEV` / `LND DEV`, and worker cache is `lnd-demo-dev-v16.5.12-dev.2.2.33`. Pages source/deployment commit matches `74742c3`. Isolated live Chrome smoke confirmed worker control, .33 cache, offline reload, and no synthetic DEV localStorage sentinel on Stable; Stable remains v16.5.11. Physical retest is pending. Remaining .32 inventory checks are deferred, not passed; non-inventory physical checks deferred from .27 remain open.
- Baseline comparison (2026-12-18): the persisted-session Playwright regression fails against archived .32 because its Inventory panel is `display:none`/0×0. A same-origin `.31 → .32` synthetic source transition reproduced this with schemaVersion 21 and inventory modelVersion 1. `.32 → .33` transitions in both Basic and Packaged mode rendered a 759×512 visible panel at 1097×634 CSS and DPR 1.75, with operable controls and no uncaught page exceptions. Headless standalone mode was false. After adding explicit DPR/geometry assertions, a follow-up Playwright attempt stalled in Chrome startup before tests; no pass is claimed for that attempt. See `artifacts/tablet-ux/v16.5.12-dev.2.2.33/baseline-comparison.md`.
- Next owner action: run the focused .33 physical retest in `OWNER_DEVICE_ACCEPTANCE.md`. No app changes are queued; stop development pending acceptance results.

## Hybrid Lab H8 cross-project reference — 2026-12-17

Owner clarifies Fold 7 H8 native Android printing and runtime diagnostics belong to the separate `lnd-hybrid-lab` project and are implemented at checkpoint `5e58cf6`. The reported 6,079-byte / 26-chunk / MTU 240 / acknowledged-write result is Hybrid Lab evidence only. It is not LND Classic, Printer Bridge, or Web Bluetooth acceptance. No LND Classic implementation, acceptance gate, or .32 candidate status changes; no diagnostics or Bridge-versus-native comparison work is authorized in this project.

## DEV .32 environment branding — published 2026-12-17

- Candidate: `v16.5.12-dev.2.2.32`, immutable implementation/test commit `5b61904b2653e7f0a1b1d25d3b18f0451eadbc2b`. Published DEV `main` commit: `027adb771aacfadcbb90bb25b4c72898228909a1` (candidate app plus documentation-only commits); Pages deployment `50010584646` completed successfully. Published app files are byte-identical to the tested candidate. DEV URL: https://rbcepres.github.io/laba-nice-day-demo-dev/. Rollback targets: immediate DEV `.31` at `a354d3a741546170f4cd63d5ca5081c756de3867`; earlier `.30` remains preserved.
- DEV-only PWA name/short name are `Laba Nice Day DEV` / `LND DEV`. New orange-framed LND icons with a high-contrast DEV badge cover 192/512 any-purpose and maskable sizes; the DEV favicon and Apple touch icon are scoped at runtime to the canonical DEV Pages path. The header has a small orange DEV pill at that path only. Stable/production paths restore the existing generic favicon/title and suppress the badge.
- PWA identity and storage are preserved: manifest filename unchanged; no explicit manifest `id` existed and none was added; relative `start_url`/`scope` remain `./`; display remains standalone. Service-worker registration logic and scope, local storage keys, and data are unchanged; only the cache version advanced and the new DEV icons were added to precache assets.
- Verification on the immutable candidate: focused branding 2/2; inventory engine 30/30; full one-worker Playwright suite 150/150, synthetic data, port 4174, installed Chrome/CDP fixture. The full suite includes service-worker control/offline reload and synthetic upgrade/rollback regressions. Post-publication Pages run/build succeeded; live app, manifest and worker returned HTTP 200. All 21 service-worker precache assets match the tested candidate byte-for-byte. The live manifest reports `Laba Nice Day DEV` / `LND DEV`, `./` start URL/scope and standalone display; live worker cache is `lnd-demo-dev-v16.5.12-dev.2.2.32`; live HTML contains the .32 version and DEV indicator. Offline reload was tested on the candidate, not repeated against the live origin. DEV and Stable retain distinct origins (DEV GitHub Pages host; Stable `lnd.rbcepres.com`), so browser-origin storage remains partitioned; no browser sentinel test was run post-publication. Stable was not deployed or modified. Physical Android launcher metadata refresh remains pending.
- Playwright JSON result: `artifacts/tablet-ux/v16.5.12-dev.2.2.32/final/playwright-results.json`. Legacy screenshot specs overwrote 11 older tracked evidence files during the run; those exact files, confirmed clean before testing, were restored from HEAD. The .32 results remain in their dedicated artifact directory.
- At the time of .32 publication, Android launcher metadata refresh remained open. Subsequent owner physical review confirmed the DEV badge was visible and identified INV-01/REG-01; those findings are corrected in .33 and the focused retest is documented at the top of this status file and in `OWNER_DEVICE_ACCEPTANCE.md`.
- Stable v16.5.11, its custom domain/DNS/HTTPS and source were not modified. Non-inventory physical acceptance deferred from .27 remains open.

## .30 physical acceptance closed; .31 inventory maintenance — 2026-12-17

- Owner confirms all 15 consolidated physical inventory acceptance items on DEV .30 passed without exception. This closes redesign milestone I8 and establishes published .30 (tested app tree `c1851b1ff8ee352f1c8652a8526b1af32cc994b2`, release commit `802901037f3ba5e8349ca47fdf307b2bbd792c31`) as the owner-accepted inventory baseline. Non-inventory physical acceptance deferred from .27 remains open. Stable v16.5.11 is unchanged.
- Authorized .31 work adds owner/System Administrator inventory-only maintenance. Stock reset retains products/settings/history and zeros quantities; configuration reset archives product/package references, clears live mappings, zeros balances, pauses automatic deductions until new active mappings are configured, and retains business records.
- Both reset flows require a reason, full JSON backup download, explicit off-device backup acknowledgement, and typed confirmation. Engine authorization, idempotency, movement records, audit entries and the inventory/application-state persistence boundary are covered. Configuration reset is blocked when active orders still depend on products being archived.
- The Services settings tab now refreshes active inventory product choices, including after a configuration reset. Reset stock, reset configuration/reload, cancellation, reconfiguration gate, and attendant authorization checks pass. The final consolidated suite passes 30/30 inventory-engine and 148/148 Playwright tests.
- Candidate version and service-worker cache: `v16.5.12-dev.2.2.31`. Published release commit `412c7ca4c51ed78d14bb32e0e6094b951086f923`; Pages build `1472967597` is built. Live version/cache, matching application asset hashes, manifest, offline reload and DEV/Stable isolation are verified. Immediate rollback is published .30. Stable v16.5.11 is unchanged; non-inventory physical acceptance deferred from .27 remains open.
- Immutable application/test candidate commit: `470043cfc86afdf607ad41a4fd0e01ac5ecf70f5`. Test-only follow-up commits `671709adcfba3f05f75f34ab0ac9935be3a058ee` and `5e5182969d231435560e8f53992484538d66e272` update Settings-tab selectors, visible-category expectation and evidence isolation; application asset hashes are unchanged from `470043c`. The final run against the combined tree passed 30/30 Node inventory-engine and 148/148 Playwright tests, one worker, installed Chrome CDP, port 4174, synthetic data, `LND_STABLE_ROOT` pointed to the local Stable fixture.
- A first full run exposed stale tests still targeting Settings → System after the approved Inventory settings relocation, the previous category count, and a missing local Stable upgrade fixture path; targeted corrections passed 14/14 and the consolidated rerun passed all 148. The earlier failed run is retained separately under the .31 artifacts and is not counted as application regression evidence.
- Fresh test outputs are under `artifacts/tablet-ux/v16.5.12-dev.2.2.31/final/`. Generated screenshots that would otherwise have overwritten older acceptance images are preserved under `final/evidence/regression-generated`; the pre-existing .17/.19/`after` evidence files have been restored to their committed versions.
- Exact publication/runtime details: DEV `https://rbcepres.github.io/laba-nice-day-demo/`; app candidate `470043cfc86afdf607ad41a4fd0e01ac5ecf70f5`; final test tree `5e5182969d231435560e8f53992484538d66e272`; release commit `412c7ca4c51ed78d14bb32e0e6094b951086f923`. Live app/cache are .31 and six application assets match local SHA-256. Chrome smoke confirmed controlled service worker and offline reload; synthetic DEV localStorage marker was absent on Stable origin, which still reports app/cache v16.5.11. Stable, production domain and business state were not changed.

## Historical release checkpoint — DEV .30 inventory layout correction — 2026-12-17

## Current release checkpoint — DEV .30 inventory layout correction — 2026-12-17

- Published DEV is v16.5.12-dev.2.2.30 at https://rbcepres.github.io/laba-nice-day-demo-dev/. The .29 application commit `d4c3079708b7a165266b7f69d87d9aa8e8dd8fc5` is preserved as the immediate rollback baseline. Stable v16.5.11 is unchanged.
- Owner physical acceptance found the .29 Inventory layout failed item #1. The .30 candidate is `v16.5.12-dev.2.2.30`, application commit `4c08e40a2bab18a85c112b56a78ae348eaa62632`, with final immutable tested tree `c1851b1ff8ee352f1c8652a8526b1af32cc994b2`. The latter adds only regression-fixture corrections; app files are identical to the visual candidate.
- Root cause: broad inherited `#inventory>div:first-child` alignment plus legacy `.invpanel` grid rules were applying to the redesign/compatibility structure; `v24InventoryFilters` remained visible as a sibling below the new list; Packaged and Basic shared a mismatched column layout; row identity/status grid expanded pills; and the redesign controls lacked scoped browser-control styling. The .30 correction uses mode-specific shared grid tracks, places the sticky table header in the list's scroll width, hides the obsolete category filter/legacy panels, scopes compact control/modal styles, and keeps only the stock or Stock History list scrolling.
- Visual comparison was made against the approved mockup at `.codex-attachments/.../35307.png`; the actual tablet photo was not present in the worktree attachments. Nine synthetic screenshots were visually inspected and are committed under `artifacts/tablet-ux/v16.5.12-dev.2.2.30/` (tablet Basic; Packaged Collapsed/Expanded/Compact; Stock History; Add Stock Item; overflow; 1097×450; and phone portrait).
- Final tests on immutable `c1851b1`: 27/27 inventory-engine tests and 143/143 Playwright tests, one worker, synthetic data, port 4174; includes all 141 retained Playwright cases plus two targeted layout/product checks. Upgrade fixture used `LND_STABLE_ROOT=/Users/rcepres/LND/laba-nice-day-demo` to reference the local Stable baseline. The first consolidated attempt exposed three test setup mismatches (quota injection before navigation, outdated category-label expectation, and missing local Stable fixture root); focused checks confirmed each correction, then the consolidated run passed.
- DEV publication succeeded by fast-forwarding `main` to release/docs commit `802901037f3ba5e8349ca47fdf307b2bbd792c31`, whose application files are byte-identical to tested commit `c1851b1ff8ee352f1c8652a8526b1af32cc994b2`. GitHub Pages source is `main`/root; the legacy Pages build for that commit reports `built` (updated 2026-12-16 21:14:27 UTC). Live URL returns HTTP 200 and app marker `.30`. Live SHA-256 matches local for `index.html` (`0ca7adce…d65fe3f`), `sw.js` (`d24fd968…318673`), manifest (`4c5e1531…f7a9d7`), `inventory-redesign.js` (`7430adc1…407b`) and `v27.js` (`cf046932…1a3ac6`). Worker cache is `lnd-demo-dev-v16.5.12-dev.2.2.30`; manifest remains `./` scope/start URL and `standalone` display.
- Isolated headless Chrome smoke passed on DEV: active worker controlled the page, only the .30 DEV cache existed, offline reload retained the app and synthetic local records, and a temporary same-key marker was invisible on Stable `https://lnd.rbcepres.com/` while remaining in DEV. Chrome context/profile and synthetic probes were removed. Stable still reports v16.5.11. No actual device data was touched.
- DEV URL: https://rbcepres.github.io/laba-nice-day-demo/. Published .29 app commit `d4c3079708b7a165266b7f69d87d9aa8e8dd8fc5` remains the immediate rollback target. No Stable deployment or code change occurred.
- At this checkpoint, the .30 retest and inventory reset features were still pending; the owner subsequently confirmed all 15 .30 inventory items passed and authorized .31 reset implementation. Current status is at the top of this file.

## Current release checkpoint — DEV inventory redesign .29 — 2026-12-16

- Published DEV URL: https://rbcepres.github.io/laba-nice-day-demo-dev/
- GitHub Pages deployment `8603500045` completed successfully for `main` at docs/release commit `d3e7d29daaabab9ff2de43154d82bb7b898a5743`.
- Tested immutable application commit: `d4c3079708b7a165266b7f69d87d9aa8e8dd8fc5`. The release commit adds documentation only; `index.html`, `sw.js`, `manifest.webmanifest`, and inventory engine/adapter files are identical to the tested commit.
- Live HTML reports `v16.5.12-dev.2.2.29`; live `sw.js` reports cache `lnd-demo-dev-v16.5.12-dev.2.2.29`; manifest and worker assets return HTTP 200. Stable remains v16.5.11 and was not modified.
- Automated acceptance attached to the exact application candidate: 27/27 independent inventory-engine tests and 141/141 Playwright tests. This is not physical acceptance.
- A later isolated installed-Chrome/CDP smoke passed: DEV service worker controlled the page, offline reload returned the .29 app with synthetic DEV storage intact, and a unique same-key marker remained isolated between DEV and Stable origins. The first sandboxed Chrome launch timed out before page execution; the bounded outside-sandbox retry completed successfully. Temporary Chrome profile and synthetic markers were removed.
- DEV rollback target: published .27, source commit `200bb252b9cd86af13fba30723550c5a97726d31`.
- Physical inventory acceptance is now the owner action. Non-inventory physical acceptance deferred from .27 remains unaccepted.

### Inventory-only reset assessment

No owner-authorized inventory-only reset was found. The existing `Reset Demo Data` control recreates the full app state, removes `lndPublicDemo`, and deletes the GCash proof-image IndexedDB database; it is unsuitable and must not be used to prepare inventory for operations. The inventory engine exposes product archival and mode conversion, but no reset operation.

Recommended future implementation: (1) **Reset Stock Quantities** as one owner/admin-authorized atomic operation, setting each active product's shared loose balance and unopened package counts to zero while retaining products, thresholds, consumption settings, package definitions, and prior movements; append per-product reset movements with before/after package breakdown, actor, timestamp, reason, and unique operation ID. (2) **Reset Inventory Configuration** after an explicit inventory backup and confirmation: first record zero-balance movements, then archive active products and deactivate active package definitions instead of deleting referenced IDs; preserve all movements, historical package sizes, order/load plans, payments, customers, service prices, and unrelated settings. Clear only current consumable mappings that point to archived products, and require the owner to reconfigure active mappings before automatic deductions resume. Both actions need an exportable full JSON backup, a second explicit confirmation naming affected item counts, required reason, authorization enforced in the engine, and an audit entry. No reset was executed or implemented.

## Latest checkpoint — 2026-12-16

Stable v16.5.11 remains unchanged; production physical acceptance is pending. DEV inventory redesign .29 is published and awaiting owner physical acceptance. The .27 source remains the rollback target. Earlier release-preflight entries below are historical.

## Historical release record — DEV .25 accepted; Stable .11 promotion preflight (superseded by current checkpoint)

- DEV v16.5.10-dev.2.2.25 is live at https://rbcepres.github.io/laba-nice-day-demo-dev/.
- Published source commit: `2b4d244eda9079bf4ebc910f88bbb409a33f0f72`; Pages workflow `49691340726` completed successfully and latest Pages build is `built` for the same commit.
- Live application version and worker cache match: `v16.5.10-dev.2.2.25` / `lnd-demo-dev-v16.5.10-dev.2.2.25`.
- Automated evidence retained: focused .25 6/6 and consolidated 111/111, one worker, synthetic data, port 4174. Browser fixture setup timeouts are documented separately and occurred before app execution.
- Immediate DEV rollback: .24 commit `33930a0aba165d612305d83265b8627b55e29a46`. Stable remains accepted v16.5.10, commit `1a4a28492fe1844cde81508b27884d87d8bc597f`, with matching live app/cache. Stable was not changed.
- Owner confirms all focused DEV .25 physical acceptance checks passed. Production promotion is authorized, but the documented fresh-backup safeguard remains to be confirmed before pushing.
- Prepared Stable promotion commit: `8495c3e58cd8fe8e9dd8bbb6cf05bf9386c723bd`, parent current custom-domain commit `b7aef408cbc1e680aa85cef9e239a09225793a6b`; rollback target is that parent, which retains CNAME.
- Promotion bundle uses the accepted .25 application with app/backup metadata normalized to 16.5.11 and worker cache normalized to `lnd-demo-v16.5.11`. Manifest, icons, CNAME and hosting/DNS settings are preserved. Schema remains version 21.
- Local isolated browser smoke passed: candidate version, worker control, expected asset fetches, and offline reload. Production-origin service-worker/offline/storage-isolation checks remain post-deployment; physical production acceptance remains owner-pending.
- Next: owner confirms a fresh off-device Stable JSON backup is verified accessible. Then fast-forward Stable main, verify Pages and production runtime, and only after successful deployment begin the approved DEV .12 scope. No other Stable deployment is authorized.

## MVP closure — complete

**Overall MVP completion: 100%. All six gates are closed.**

- Accepted Stable baseline: LND v16.5.10, commit 1a4a28492fe1844cde81508b27884d87d8bc597f on Stable main.
- GitHub Pages deployment 8553823134 succeeded at https://rbcepres.github.io/laba-nice-day-demo/.
- Live app version v16.5.10 and service-worker cache lnd-demo-v16.5.10 match.
- Gate 4: tablet-only owner acceptance 12/12 PASS (aggregate); listed Bridge, receipt/reprint, labels, offline printing, disconnect/reconnect, reboot/background, and transport checks PASS. The two cash drawer tests remain owner-approved exceptions: untested, not passes; any remediation deferred; attendant has physical keys.
- Gate 5: complete; fresh off-device JSON backup verified before promotion.
- Gate 6: owner production smoke PASS for launch/version, records and payment/settings/report access, offline reload with records intact, and reconnect without loss or duplication.
- Historical automated regression for DEV .19 remains 63/63, one headless worker, synthetic data. Production release verification additionally confirmed Pages success, HTTP 200, matching app/cache versions, manifest, active service worker, and isolated offline reload. No full regression rerun was needed.
- No implementation, DNS/custom-domain change, or further deployment was performed after Stable v16.5.10.

The accepted baseline, known limitations, owner-approved exceptions and post-MVP plan are in PROJECT_HANDOVER.md, ACCEPTANCE.md, ROADMAP.md and RELEASE_READINESS.md. Owner-approved work and unapproved proposals are distinguished in ROADMAP.md.


## Historical post-MVP checkpoint — published DEV candidate .20 (superseded by local .21 status below)

Owner-approved scope: M1–M3 were implemented from accepted Stable v16.5.10 behavior. Candidate v16.5.10-dev.2.2.20 is published to DEV. App implementation commit: `df8e6a14b8367c0435036e839de74d05c9bd246d`. DEV Pages source commit: `0a0e97bc4a9a1efb355485d294b68c26e89a8c6e` (documentation-only child; served app files match `df8e6a1`). Pages deployment run `49451308628` succeeded. Live app and service-worker cache both report .20; deployed `index.html` and `sw.js` SHA-256 hashes match the local candidate. DEV URL: https://rbcepres.github.io/laba-nice-day-demo-dev/. DEV rollback tag `dev-rollback/v16.5.10-dev.2.2.19` points to the accepted .19 implementation commit `e96d0acdd9c521beba5e5078a33851707afbced4`. Stable remains v16.5.10 at commit `1a4a28492fe1844cde81508b27884d87d8bc597f`.

- M1 landscape panel/Settings scroll corrections and consumables summary are implemented; targeted check passed 1/1.
- M2 immediate customer partial search and Unpaid / PHP 0 quick selection are implemented; targeted checks passed 2/2.
- M3 receipt breakdown and compatible add-on presentation are implemented; targeted checks passed 2/2. Financial records/calculations and transport behavior are unchanged.
- M4 inventory source audit and owner workflow proposal are complete; see [INVENTORY_WORKFLOW_PROPOSAL.md](INVENTORY_WORKFLOW_PROPOSAL.md). Confirmed: one product/package/container/movement engine exists, but no inventory modes; deductions only visibly trigger on washer machine assignment, not the no-machine stage start; the current async boolean guard is not robust idempotency. Sales Recorder deduction trigger and other listed policies await owner decisions. No inventory implementation has begun.
- Final consolidated Playwright regression passed **68/68** in 1.5 minutes, one headless worker, synthetic data, dedicated port 4174. It retains the .19 regression coverage and adds the five M1–M3 checks. Evidence and screenshots are under `artifacts/tablet-ux/v16.5.10-dev.2.2.20-final2/`.
- The first full run exposed stale version/receipt/summary assertions and a 7px landscape payment-panel overrun. Tests were updated to the .20 candidate, aligned with Stable v16.5.10 fixtures and current receipt/consumable labels; CSS now uses border-box sizing and fits the panel within the viewport. The final 68/68 run passed.
- Next: owner physical acceptance of .20, plus review of the inventory workflow proposal. No Stable promotion is authorized.

The six MVP gates remain closed and MVP remains 100% complete. Post-MVP: M1–M3 are implemented and automated regression passed; M4 assessment/proposal is complete pending owner review; M5 is pending owner physical acceptance; M6 remains gated by release readiness and explicit approval. Current work status is 3/6 implementation milestones complete, M4 proposal ready, and M5/M6 outstanding. See ROADMAP.md for estimates, dependencies and findings.


## Historical post-MVP M4 implementation — .21 parent of .22

**Overall MVP:** 100%, all six original MVP gates remain closed. Post-MVP Stable v16.5.11 work is separate and not release-approved.

- Stable production baseline: v16.5.10, commit `1a4a28492fe1844cde81508b27884d87d8bc597f`.
- Published DEV baseline/rollback: .20, implementation commit `df8e6a14b8367c0435036e839de74d05c9bd246d`; no further DEV publication has occurred.
- .21 parent app/SW/package version: `v16.5.10-dev.2.2.21`; it was local and unpublished. It is superseded by the local .22 correction below.
- M4 implementation adds Disabled/Basic/Advanced presentation on one inventory engine; existing mode-less records migrate to Advanced, fresh state uses Basic, Disabled is explicit; Basic inventory supports custom products/categories, mL/g/servings/pieces, receive/adjust/configure/threshold/usage, simplified movements; Advanced UI retains package/container/rule detail; Disabled hides Inventory and gives owner read-only history.
- Deductions use saved load-event status, whole-plan preflight, synchronous stock/movement commit, retry-safe pending state, trigger guard, mode-at-order snapshot, and start-stage support with/without machine. Amendments add positive deltas and retain used stock after decreases. Unused cancellation returns stock with compensating movement and reason/approval; used is default. See `INVENTORY_WORKFLOW_PROPOSAL.md` for details.
- Added separate establishment-support setting default OFF; data records remain untouched while the New Order type selector is hidden. The existing source has no establishment-specific customer-page filters/fields.
- Historical tests: the .21 parent passed 90/90. Current .22 regression evidence is recorded below. Synthetic data, port 4174, isolated test contexts.
- Owner-approved trigger rule: Operations Tracking OFF → successful order confirmation (Sales Recorder and Basic Order Management); ON → relevant consumption-stage start, with or without machine assignment; automatic deduction OFF → manual movements only. Each new order snapshots its trigger, so later preset changes cannot replay an applied event.
- Completed at .21: 90/90 regression, responsive evidence, documentation, and local implementation commit. The stage-start ordering defect was corrected in .22; .20 remains the DEV rollback baseline.

## Conflict assessment — 2026-12-15

At the safe post-regression checkpoint, the DEV remote still had only the known `main` branch at the .20 acceptance documentation commit. No unrecognized commit, branch, or local source modification was identified. The Stable checkout and Printer Bridge repository were inspected read-only and remain at their known baselines; pre-existing Stable documents were preserved. The only local source/test/doc changes are the ongoing .21 M4 work. Thirty-nine tracked screenshots regenerated by Playwright were copied into the candidate evidence folder and restored to their original tracked contents.

GitHub Actions checks for the known .20 source and Pages-source commits returned no push-run records. Direct GitHub/Pages network inspection was unavailable, so no new deployment listing was obtained; the recorded .20 Pages run remains the latest evidence. No GuestPix resources were accessed. LND-only safeguards are now in `AGENTS.md` and `PROJECT_HANDOVER.md`. No unexpected work needs reconciliation.

## .22 DEV publication — 2026-12-15

- Published DEV candidate: **v16.5.10-dev.2.2.22**. App/package/backup-export/service-worker cache versions agree. Application correction is scoped to inventory-stage start ordering; no financial rules or confirmation trigger changed.
- The washer-stage deduction now commits before stage advancement. Insufficient stock leaves the full deduction pending and the load queued/not started, allowing cancel/restock/retry without partial movements or duplicate deductions.
- Establishment support remains disabled by default, owner/sysadmin-configurable, saved across reload, and historical records remain intact. Customers-page add and landscape-space improvements remain deferred in `ROADMAP.md`.
- Final consolidated Playwright regression passed **91/91** with one headless worker, synthetic data and port 4174. It retains the prior 90 checks and adds the Dot detergent shortage/cancel/restock/retry test for machine-assigned and no-machine stage starts. The expanded Dot test then passed a focused 1/1 rerun. Evidence is in `artifacts/tablet-ux/v16.5.10-dev.2.2.22-final-91/`.
- Publication verified: source commit `99ed1fc84692561017e9deedf733df0118037311`; GitHub Pages workflow run `49482653773` completed successfully, including deploy. The live DEV URL returned HTTP 200 and served app v16.5.10-dev.2.2.22 and service-worker cache `lnd-demo-dev-v16.5.10-dev.2.2.22`. Rollback target .20 (`0a0e97bc4a9a1efb355485d294b68c26e89a8c6e`) remains an ancestor. Stable v16.5.10 was not changed. Consolidated physical acceptance remains owner-pending.

## Current post-MVP candidate — .23 Customers; domain runbook ready

- Scope: Add Customer from Customers tab with existing fields, required name/contact validation, normalized contact duplicate detection, permission guard, Establishment Support gating, audit/persistence, and immediate New Order suggestion availability; use full tablet width at 1097×634 and retain contained 390px phone layout.
- Five targeted tests passed 5/5, including attendant permission denial. Final full regression passed **96/96**, one headless worker, synthetic data, dedicated port 4174; the final result JSON is under `artifacts/tablet-ux/v16.5.10-dev.2.2.23-final-consolidated/`, and tablet/phone screenshots are under `artifacts/tablet-ux/v16.5.10-dev.2.2.23/customers/`. The three stale .22 version assertions were updated and their focused rerun passed 3/3. Candidate app/package/backup/service-worker versions agree at .23.
- DEV publication succeeded: Pages source commit `d470fd7bd550ef93b08d72c15466e0f7853dfcc6`, run `49499321518`. Live app/cache both report v16.5.10-dev.2.2.23. Published .22 (`99ed1fc84692561017e9deedf733df0118037311`) remains the immediate rollback target; Stable application remains v16.5.10.
- Custom-domain migration to `lnd.rbcepres.com` is mandatory before actual shop operations. Initial assessment found Pages `cname=null` and DNS NXDOMAIN; this state is superseded by the Stable custom-domain checkpoint below, where the owner verified the domain and Pages build.
- Progress: M1–M4 implementation complete; M5 physical acceptance remains pending. Customers improvements are published in .23. M6 readiness includes the custom-domain cutover and its origin/PWA/printer acceptance before actual shop operations. Feature development is frozen; address only physical-acceptance defects or explicitly approved requirements. “Check for Updates” and service-worker lifecycle improvements remain queued.
- Estimates (active AI-assisted time, excluding owner wait and DNS/certificate propagation): .23 release prep/approval package 0.5–1 h; one owner tablet session for affected M1–M4 and Customers checks 1–2 h; future domain cutover 2–4 h engineering plus 0.5–1 h owner DNS/PWA setup, with up to 24 h non-active DNS/certificate propagation and 1–2 h physical printer/offline re-acceptance.

## Stable custom-domain checkpoint — 2026-12-15

- Owner verified `lnd.rbcepres.com` ownership and manually configured Stable GitHub Pages. Owner subsequently saved the DNS CNAME.
- Generated Pages commit `b7aef408cbc1e680aa85cef9e239a09225793a6b` (parent Stable v16.5.10 commit `1a4a28492fe1844cde81508b27884d87d8bc597f`) adds only the root `CNAME` file. Pages build `1467211246` succeeded; API reports `protected_domain_state: verified`, source `main`/root, and HTTPS enforcement currently false.
- The owner-created CNAME `lnd -> rbcepres.github.io` is visible at Cloudflare authoritative nameservers and Google/Cloudflare public resolvers. Keep the verification TXT record.
- Stable Pages still reports `https_enforced: false`. HTTPS requests to the custom host fail certificate hostname validation. Do not use the custom origin or resume migration until the certificate is provisioned and HTTPS is enabled. Further DNS/custom-domain changes are paused pending separate owner approval.
- After HTTPS is ready, verify custom-origin assets, manifest, root service-worker scope, PWA launch, isolated browser storage, offline behavior, and Printer Bridge. Avoid counter use until custom-origin acceptance passes.
- Static probes with TLS verification bypassed for diagnosis returned 200 for the app shell, manifest, service worker and two icons; the manifest has relative start/scope and standalone display. This is not trusted-origin acceptance. Isolated Chromium acceptance did not complete because the sandbox launch failed and an escalated bounded retry stalled. Offline runtime, service-worker registration, installability and automated browser origin-isolation remain unverified.
- Certificate was checked twice about one minute apart and remains unready. No recurring watch automation is available in this session. The GitHub CLI token lacks Pages write permission; after GitHub provisions a valid certificate, the owner may need to enable **Enforce HTTPS** manually. Further domain/HTTPS changes remain paused pending separate owner approval.

## Custom-domain HTTPS and live checks — 2026-12-15 (supersedes certificate-pending notes above)

- GitHub Pages API now reports `cname=lnd.rbcepres.com`, `status=built`, `https_enforced=true`. Verified TLS request to `https://lnd.rbcepres.com/` returned HTTP 200.
- Stable app/cache remain `v16.5.10` / `lnd-demo-v16.5.10`. Manifest, service worker, and 192/512 icons all returned HTTP 200; manifest fields include `start_url: ./`, `scope: ./`, `display: standalone`. Old Stable URL redirects to custom hostname and resolves through to HTTPS 200.
- DEV origin is unchanged and returns `.23` with cache `lnd-demo-dev-v16.5.10-dev.2.2.23`. No DNS, Pages, source, or application changes were made in this verification.
- Browser runtime checks (service-worker controller, offline reload, PWA installability, storage isolation) remain open: two bounded headless Chrome runs stalled before returning results. They used no persistent profile or business data. Physical tablet acceptance remains outstanding. Owner intends fresh PWA installation and separate settings configuration; keep old PWA/data until acceptance. Use `lnd.rbcepres.com`; the differently spelled `lnd.cepres.com` is not configured.
- Owner accepts the infrastructure verification but keeps browser runtime and physical acceptance open. Sequence: complete DEV .23 acceptance, obtain separate approval and promote Stable v16.5.11, then perform new-origin physical acceptance. Preserve the old PWA and local data until the new production installation passes. No further Stable promotion or feature expansion is authorized now.

### .21 final automated verification and candidate provenance

The final consolidated Playwright regression passed **90/90** (zero skipped/flaky) in 70.2 seconds using one headless Chromium worker, synthetic data, isolated contexts, and dedicated port 4174. This retains the prior 68 tests and adds 22 M4 checks. JSON and responsive inventory screenshots are preserved at `artifacts/tablet-ux/v16.5.10-dev.2.2.21-final-90/`. The trigger-rule change, Basic Order Management confirmation path, and duplicate prevention across tracking-setting changes all pass. Automated evidence does not establish physical acceptance.

Application implementation commit: `53c5db40197436ca981840b54fdd44d08509c68a`; parent is local .21 M4 implementation `af29a1e`. Branch `feature/stable-v16.5.11-m1-m3` is local only. No push or deployment occurred. DEV .20 remains published/rollback and Stable remains v16.5.10. M1–M4 physical acceptance and owner approval before DEV publication remain open.

## Current milestone checkpoint — M4 implementation complete; M5 acceptance open

- Overall post-MVP milestones: **4/6 implementation milestones complete** (M1–M4). MVP closure remains 100%, all six original gates closed.
- Current milestone M5: **1/2 tasks complete** — consolidated automated regression passed 90/90; owner physical acceptance is pending. M6 production readiness and Stable promotion have not started.
- Started: 2026-12-15, approximately 10:53 PHT. Active execution: approximately 3 hours; owner waiting is excluded.
- Candidate: v16.5.10-dev.2.2.21; app/SW versions agree. Application commit `53c5db40197436ca981840b54fdd44d08509c68a`, local on `feature/stable-v16.5.11-m1-m3`, unpublished. DEV .20 remains the rollback target; Stable v16.5.10 remains unchanged.
- Remaining: owner approves DEV publication, then completes the consolidated physical checklist in `OWNER_DEVICE_ACCEPTANCE.md`. No printer retest is planned unless .21 reveals a regression; cash-drawer exceptions remain unchanged.
# Current checkpoint — DEV .24 published; focused physical retest pending — 2026-12-16

- Baseline/rollback: published DEV .23, commit `d470fd7bd550ef93b08d72c15466e0f7853dfcc6`; Stable remains accepted v16.5.10 at `1a4a28492fe1844cde81508b27884d87d8bc597f`, including the working `lnd.rbcepres.com` production origin.
- Published: v16.5.10-dev.2.2.24, DEV Pages source commit `33930a0aba165d612305d83265b8627b55e29a46`, deployment `8581014721` success. Live app/cache both report .24; root, manifest, worker, JS and CSS return HTTP 200. DEV URL: https://rbcepres.github.io/laba-nice-day-demo-dev/.
- Immediate rollback: .23, commit `d470fd7bd550ef93b08d72c15466e0f7853dfcc6`. Stable remains v16.5.10 at `1a4a28492fe1844cde81508b27884d87d8bc597f` on the working production custom domain. No Stable deployment, DNS, hosting, GuestPix, or Printer Bridge changes were made.
- All eight owner-authorized .24 refinements are implemented. Nine new targeted tests were added while retaining the 96 previous tests.
- Consolidated 105-test Playwright run: 102 passed first attempt; 3 were flaky browser setup/auth timeouts but passed on the single retry; final runner status passed. The four timeouts from the initial run also passed in a focused 4/4 rerun. One headless worker, synthetic data, local port 4174. Detailed targeted screenshots are in `artifacts/tablet-ux/v16.5.10-dev.2.2.24/final-retry/`.
- Owner reports .23 physical acceptance complete apart from the eight refinements now addressed. Focused .24 retest of changed behavior is still required; the numbered checklist is in `OWNER_DEVICE_ACCEPTANCE.md`.
- Gate 4 physical M1–M4 acceptance was previously closed on .23. This .24 correction acceptance is a new DEV acceptance check, not a reopening of MVP Gate 4 or authorization to promote Stable.
- Next: owner completes the eight-item .24 physical retest, including one actual synthetic receipt print. Stable promotion remains a separate approval gate.

## .25 local correction candidate — 2026-12-16

Starting point: published DEV .24 source `33930a0aba165d612305d83265b8627b55e29a46`; it remains the rollback target. Stable remains v16.5.10 and production-domain configuration is untouched.

Owner's .24 physical follow-up is recorded: live duplicate-customer discovery was partial; transaction Details affordance was not accepted. Implemented locally: live normalized-name matches with contact/address and direct record selection/opening in Customers; visible same-name marking and direct selection in New Order while typing; save-time duplicate safeguard and intentional distinct-customer confirmation retained. Transactions now has the approved subtitle and larger `Details ›` cue in Cards/List.

The conditional date selector was contained in existing Dashboard date filtering and CSV exports. Presets are PHT calendar dates; weeks are Monday–Sunday; custom date ranges are inclusive and validated. Single Date remains. Date ranges do not filter Transactions. Sales, Collections, outstanding balance, canceled-payment, and undated legacy rules were not changed.

Candidate version/cache: `v16.5.10-dev.2.2.25` / `lnd-demo-dev-v16.5.10-dev.2.2.25`. The new service-worker cache includes `v25.js` and `v25.css`. No publication occurred. Focused tests are in `tests/v25-followup.spec.mjs`; initial exploratory run found two issues which were corrected. Later Chrome setup attempts stalled before yielding a fresh result. Therefore **no final .25 regression result exists yet**; a focused rerun and full retained suite remain required. Port 4174 and the LND-owned test server were verified stopped after interrupted runs. System memory reported 41% free with approximately 5.2 GB swap in use; avoid repeated browser launches until resources/setup permit. Historical .24/earlier acceptance remains separate from current .25 evidence.

Next: complete deterministic local verification, obtain a successful focused run and one consolidated one-worker regression, preserve evidence, update this checkpoint with exact counts and commit, then request DEV publication approval. No Stable deployment or owner action is currently required; physical acceptance of .25 follows only after approved DEV publication.

## .25 browser diagnosis and final regression — 2026-12-16

Headless stalls were traced to Playwright's browser fixture before page creation (`Launch browser`, setup timeout 0ms), not application startup. No orphaned LND Chrome/Playwright server remained and port 4174 was free. Sampled system memory ranged 34–40% available; swap ranged ~5.0–5.5 GB, with no continued swap-out growth in the sampled period. A bounded direct Playwright launch using installed Google Chrome 158.0.8127.108 succeeded in about 1.4 seconds. Its macOS CVDisplayLink (-6670) and allocator warnings were non-fatal. With `DEBUG=pw:browser*`, focused tests then launched normally.

Final focused .25 acceptance passed **6/6**. Final consolidated Playwright passed **111/111**, zero unexpected/flaky/skipped, one worker, synthetic data, port 4174, 1.4 minutes. JSON evidence: `artifacts/tablet-ux/playwright-results.json`. Dashboard totals and both CSV exports are explicitly verified at identical inclusive boundaries with PHT dates, order-date sales, payment-date collections, and undated payments only in All Time. The first consolidated run had one actual phone List-row geometry failure due to the new Details label height; a phone-only inline cue layout corrected it without weakening the existing <220px assertion. Focused geometry and final full suite passed. Preliminary timestamp error was only a test fixture timezone mistake, corrected before final acceptance.

Local candidate: .25 app/package/cache markers agree (`v16.5.10-dev.2.2.25`, `lnd-demo-dev-v16.5.10-dev.2.2.25`) and service-worker assets include v25.js/v25.css. .24 source commit `33930a0aba165d612305d83265b8627b55e29a46` remains rollback target. No deployment has occurred. Physical .25 retest is still required after owner-approved publication; Stable remains v16.5.10.

Exact .25 implementation candidate commit: `fbdf7d29a2b839af65e6aba477826afc3b1edf63` on `feature/stable-v16.5.11-m1-m3`. It is local only; no push or Pages deployment. This is the commit to review for DEV publication approval. Published .24 remains rollback commit `33930a0aba165d612305d83265b8627b55e29a46`.

## Stable v16.5.11 production baseline and v16.5.12 DEV checkpoint — 2026-12-16

Stable v16.5.11 promotion is complete from approved commit `8495c3e58cd8fe8e9dd8bbb6cf05bf9386c723bd`. Pages deployment `49705848140` succeeded. The production custom origin `https://lnd.rbcepres.com/` serves application v16.5.11 and cache `lnd-demo-v16.5.11`; manifest/assets return successfully, the service worker controls the page, offline reload works, and an ephemeral browser check confirmed origin storage isolation from DEV. No Stable code or settings have been changed since this deployment. Production physical acceptance remains open; no physical pass is inferred.

The v16.5.12 DEV branch is `feature/stable-v16.5.12-m1-m3`, rooted at `398047f` before these uncommitted changes, based on owner-accepted/published DEV .25 `2b4d244eda9079bf4ebc910f88bbb409a33f0f72`. Stable .11 remains the production baseline. Local candidate markers are v16.5.12-dev.2.2.26 and `lnd-demo-dev-v16.5.12-dev.2.2.26`; candidate is not committed or published.

M1 modal background scroll locking, nested modal restoration, Settings navigation position, selected icon contrast and safe page restoration are implemented. Targeted modal and navigation restoration checks passed. M2 permission-aware Settings search is implemented; targeted search/navigation check passed. M3 inventory audit added persisted deduction-plan validation for missing, invalid and mismatched quantities and removed the 1,000 movement truncation in the manual movement path. Existing inventory regressions and malformed-plan validation passed. The persisted >1,000-record history check awaits a successful focused rerun. M4 role boundaries, per-product approaching-low thresholds and a New Order stock status indicator are implemented. M5 compact inventory status/search/category/sort controls and list layout are implemented; focused category/status/sort passed once. M6 separate filtered Stock History exposed a real panel-switch failure (stock list remained visible); a direct-tab handler correction is in place but unverified. Intermittent Chrome fixture stalls are separate from that app defect; latest memory sample showed 44% free. One worker only.

Customer deletion is deliberately unimplemented pending owner policy approval. Packaged inventory mode is deliberately unimplemented pending approval of accounting, package-opening selection/default policy, migration and treatment of unclassified stock. Continue M1–M6 work and targeted checks; do not implement those gated actions. The retained 111-test .25 suite has not yet been rerun against .26. No DEV publication is authorized or performed. No Stable, DNS, Printer Bridge or GuestPix changes occurred. Existing uncommitted owner artifacts were preserved.
# Current checkpoint — 2026-12-16

## Active milestone

v16.5.12 M1–M8 DEV continuation. Stable v16.5.11 remains the production baseline and has not been modified. Its separate physical production acceptance remains pending.

## Approved work and local changes

- Customer lifecycle policy and Packaged inventory accounting/reconciliation are now owner-approved; see DECISIONS.md.
- The local unpublished candidate is v16.5.12-dev.2.2.27. It extends the existing .26 implementation and retains the .25 accepted baseline in history.
- Added owner-only archive/delete/restore controls with archive filtering; archived records are filtered from v24 duplicate matching and general customer suggestion results. Attendants now receive `customers.edit` for create/edit, while lifecycle actions require owner or Sys Admin role.
- Added a Packaged mode selector and owner package-opening policy. Default is automatic. Automatic selection is deterministic: opened stock first; smallest single sufficient package; otherwise the minimum package count, then least excess, with stable ID tie-breaking. Bounded-search fallback is deterministic.
- Existing deduction transaction remains the atomic commit point. Package-opening transfers are written as zero-quantity movements after a successful deduction, with separate consumption movements. Owner packaging reconciliation records before/after, actor, timestamp and reason and rejects negative/fractional package counts and net-stock changes.
- Existing non-package loose stock remains represented as a separate quantity. Package definitions are added at zero stock and owners use reconciliation to distribute existing total; replenishment adds integer package counts.
- Customer deletion follows the owner's approved audit-only rule: audit references alone do not block permanent deletion. Existing audit entries remain intact; the deletion event stores customer identification, actor, timestamp and reason. Transactions (including canceled), payments, outstanding balances and linked business dependencies require archival. The .27 test verifies audit-history rendering after deletion.

## Verification and blocker

- `node --check` passed for v24.js, v26.js, v27.js, sw.js and the new .27 Playwright spec.
- All 10 inline JavaScript blocks parsed. The actual package selector helper was exercised through Node VM: smallest sufficient single pack, deterministic two-pack minimum, and insufficient-stock null result behaved as expected. This is narrow helper evidence only.
- `npx playwright test --list` discovered 129 tests across 18 files when its output was directed to `/private/tmp`.
- A single focused browser test was attempted with one worker and isolated artifacts. Its trace shows roughly 67 seconds inside Playwright's `Launch browser` fixture and no navigation or application assertion. The run was interrupted to avoid resource waste. Earlier browser fixture startup timeouts are also documented. This is an infrastructure failure, not an app test result.
- The full suite was not run. It remains unsafe to report regression acceptance until focused browser setup completes reliably. M6 Stock History switching, including the updated before/after history details, is also unverified.

## Next tasks

1. Diagnose the Chromium launch/setup stall with one bounded, focused run and existing logs; do not repeat the full suite yet.
2. Complete focused browser coverage for customer permissions/archive/restore and Packaged selection, shortage atomicity, history movements and reconciliation across reload/mode changes.
3. Verify M6 Stock History panel switching, then run the retained 111 tests plus focused additions and consolidated regression.
4. Update the consolidated M1–M8 physical acceptance checklist and request DEV publication approval only after automated acceptance passes.

No DEV deployment or Stable change has occurred.

## Final .27 automated checkpoint — 2026-12-16

- Local unpublished v16.5.12-dev.2.2.27: consolidated regression **129/129 PASS** (111 retained plus 18 targeted), one worker, synthetic data, port 4174. Focused rerun of the 13 initially failing scenarios: **13/13 PASS**. Result JSON: `/private/tmp/lnd-full-129-final/playwright-results.json`.
- Playwright's standard browser launch was blocked by managed sandbox process restrictions. Isolated installed Chrome via CDP started and completed tests; its temporary profile/process were task-owned and cleaned up. The setup stall was not an application failure.
- One actual issue was corrected: New Order inventory status was not refreshed because the existing cart renderer used a lexical function rather than the window wrapper. A narrow observer now updates it when the consumables summary changes.
- Other initial failures were stale version/cache literals, signed-out test navigation, an expectation inconsistent with attendant customer-create permission, selector/test fixture mismatches, and package amounts that did not require the expected number of openings. Their corrections preserve or strengthen assertions.
- Physical acceptance remains open for .27 and Stable .11. DEV .25 is still the latest owner-accepted physical candidate. No deployment or Stable change occurred. Next: candidate diff review and a consolidated M1–M8 physical acceptance session, then ask separately for DEV publication approval.

## Publication request checkpoint — 2026-12-16

Owner authorized DEV publication of v16.5.12-dev.2.2.27 and superseded the earlier request to publish `398047f`. That hash is a documentation checkpoint with .25 version/cache markers. The tested .27 app, service worker, tests and CDP fixtures are in the working tree; the consolidated run passed 129/129 with zero skipped/flaky/unexpected. A new release commit is being prepared from this tree and will be the source of the DEV Pages publication. Published .25 commit `2b4d244eda9079bf4ebc910f88bbb409a33f0f72` remains the rollback target. Deployment verification will be recorded after Pages completes.

The repeatable browser workaround is documented in `AGENTS.md`: one worker, LND port 4174, synthetic isolated fixtures, task-owned installed Chrome via CDP with its own temporary profile/port, bounded readiness, and cleanup limited to the recorded process/profile. It must never attach to or terminate unrelated browser processes. Final evidence remains `/private/tmp/lnd-full-129-final/playwright-results.json`.

## Inventory redesign checkpoint — candidate .28 — 2026-12-16

The redesign remains unpublished on `/private/tmp/lnd-inventory-redesign`, branch `feature/inventory-redesign-v16.5.12`, based on published DEV .27 `200bb252b9cd86af13fba30723550c5a97726d31`. Candidate version and service-worker cache are now `.28`; no Stable, DEV hosting, Printer Bridge or GuestPix changes occurred.

The shared pure inventory engine and Classic adapter are implemented for Disabled, Basic and Packaged. Basic/Packaged share product, balance, movement and operation logic; the active Inventory UI is list-oriented and does not expose container workflows. Legacy Advanced data maps into Packaged after balance validation. The old machine-assignment wrapper was found to apply legacy stock before the redesign engine ran. The adapter now uses the original assignment mutation function, leaving consumption to the shared engine exactly once.

Fresh focused evidence: pure engine **27/27 PASS** and inventory M4 browser suite **29/29 PASS**; redesign browser suite **15/15 PASS**. Dot’s cancellation/restock/retry case asserts atomicity and stage state. Basic stock management and amendment checks passed. All browser runs used one worker, installed Chrome/CDP fixture, synthetic browser state and dedicated port 4174. A sandboxed attempt failed before app execution with `listen EPERM` on 4174; approved isolated localhost execution succeeded. Machine assignment and retries now route through the shared engine. Existing `.27` 129/129 evidence is historical baseline only; consolidated regression for `.28` is still outstanding.

I1 complete; I2–I8 implementation and acceptance remain in progress. Current Playwright discovery should total 150 cases (129 `.27` baseline minus the replaced 23-case legacy inventory suite, plus 29 candidate M4 tests and 15 redesign UI tests); all other 106 baseline Playwright tests remain unchanged. The replaced inventory assertions have been re-expressed against the new Basic/Packaged engine and current UI, including Dot's shortage/cancel/retry, amendment, offline reload, stage triggers, permissions and migration. `npm run test:inventory-engine` runs the independent engine tests; `npm test` runs one-worker Playwright; `npm run test:all` runs both. No candidate is ready for publication pending consolidated baseline regression, remaining integration audit, candidate commit traceability and physical acceptance. Current next task: immutable `.28` candidate commit, then consolidated regression against that exact commit; triage affected retained assertions without weakening them.

## Inventory redesign checkpoint — candidate .29 — 2026-12-16

The previous .28 section is historical. Candidate `.29` includes the inventory integration fixes and reconciled tests below. It is isolated at `/private/tmp/lnd-inventory-redesign`, branch `feature/inventory-redesign-v16.5.12`, based on published DEV .27 commit `200bb252b9cd86af13fba30723550c5a97726d31`. The prior immutable .28 commit `7c73c4711ce793e09c360288375cc25daf3ae745` remains in branch history as a non-release test checkpoint. No DEV/Stable deployment occurred.

- Corrected actual visibility regression: inventory container styling could override `.screen` visibility and leave the Inventory page displayed behind other screens. Inventory now explicitly hides unless active.
- Corrected legacy retry path to route pending deductions and amendment reconciliation through the shared engine. Machine assignment no longer applies a legacy deduction before the engine.
- Explicit incompatible consumption units now fail before mutation. Focused coverage exposed and verifies rejection of a `pieces` line for a liquid stock product.
- Retired Advanced/container-specific browser expectations were replaced with current Basic/Packaged UI and engine assertions. Customer lifecycle and all unrelated tests remain present. Stale tests were updated to target the new Stock/Stock History layout and new data model.
- `npm run test:inventory-engine`: **27/27 PASS**.
- Focused affected Playwright group: **67/67 PASS**, one worker, installed Chrome via isolated CDP, synthetic data, port 4174, `LND_STABLE_ROOT` set to the actual Stable checkout. This includes inventory workflows, target/reduced-height/phone screens, Settings, customer lifecycle, and retained affected M1 checks.
- An earlier focused run had 5 failures; all were triaged. Four were stale selectors/fixtures, and one uncovered the incompatible-unit defect. Corrected focused run passed all 67. The responsive-only and retained M1 corrective rerun passed **11/11**. Engine tests passed independently **27/27**.

The previous test run generated modifications to tracked historical screenshots; those generated changes were restored from the current HEAD. Untracked historical `.23`/`.25` evidence directories remain untouched and will not be staged. Next: create an immutable `.29` candidate commit, then run the consolidated one-worker suite against that exact commit. Physical acceptance and DEV publication remain open and require later owner action; no test result implies physical acceptance.
# Inventory redesign — active checkpoint — 2026-12-16

Milestone I1 (architecture and legacy-data audit): complete. I2 (shared engine and independent accounting tests): in progress. Overall I1–I8: 1/8 milestones complete, second underway. Active work began 2026-12-16; approximately 30 minutes of active execution at this checkpoint. Owner/Planner wait: none.

Current source is in isolated `/private/tmp/lnd-inventory-redesign`, branch `feature/inventory-redesign-v16.5.12`, starting from published .27 `200bb252b9cd86af13fba30723550c5a97726d31`. Published DEV, Stable v16.5.11, Printer Bridge and GuestPix are untouched. No deploy/push.

I1 confirmed the old inventory schema mixes product/stock/package/container data, duplicated balance formulas, direct UI mutations and mode-dependent defaults. Full findings and target migration/accounting rules are in `INVENTORY_ARCHITECTURE.md`.

Initial I2 work: framework-free `inventory-engine.js`; one engine model for Basic/Packaged; fixed-point base-unit quantities; deterministic exact package selection; validated draft/atomic commit semantics; migration report and legacy provenance; shared balances; package opening, consumption, reconciliation, adjustment, returns, mode conversion and authorization methods. `inventory-redesign.js` adds the Classic app persistence adapter, atomic core+order marker persistence, migration and initial compact inventory surface. The mode control no longer offers Advanced and the active page no longer shows containers.

Verification: 20/20 Node inventory-engine tests pass; 7/7 focused browser acceptance cases pass. A single run of the old 23-case inventory suite is stale against the new approved design; it showed obsolete Advanced/container selectors, plus a real old-render null DOM error. The compatibility shell correction has since been applied; rerun focused applicable tests before touching the full suite. Retained 129-test regression has not yet been rerun. See `ACCEPTANCE.md` for exact coverage and limitations.

Current focus: test the latest render compatibility fix; expand order stage, cancellation/return, amendment, shortages, role checks, History and offline app integration. Next: exact legacy migration datasets and test-suite reconciliation. No owner blocker/decision is pending. Awaiting owner: nothing yet; do not request publication approval until I8 criteria are met.

Preliminary remaining estimate after I1: 57–89 active AI-assisted hours across I2–I8, subject to refinement after integration; physical owner acceptance is separately estimated at 2–4 active owner hours, excluding scheduling/wait.

## Inventory redesign consolidated candidate .29 result — 2026-12-16

Immutable application candidate: `d4c3079708b7a165266b7f69d87d9aa8e8dd8fc5` (`feat: refine inventory redesign candidate .29`), branch `feature/inventory-redesign-v16.5.12`. It is based on published DEV .27 `200bb252b9cd86af13fba30723550c5a97726d31`; application version and service-worker cache are v16.5.12-dev.2.2.29. No application files changed after the test commit.

Consolidated result against that exact commit: **27/27 Node inventory-engine tests PASS; 141/141 Playwright tests PASS**, 0 skipped, 0 flaky, 0 unexpected, one worker. The installed Chrome/CDP fixture used synthetic state, isolated browser context and LND port 4174. `LND_STABLE_ROOT` pointed to `/Users/rcepres/LND/laba-nice-day-demo`. Result JSON: `artifacts/tablet-ux/playwright-results.json` (start 2026-12-16 14:39:11 UTC; duration ~166 seconds). `node --check` and `git diff --check` passed before candidate commit.

Suite reconciliation: initial post-redesign discovery had 150 browser cases. Nine old Advanced/container-specific cases (seven old packaged integration tests and two old M4/M6 selectors) were replaced/consolidated into the independent engine and current redesigned M4/redesign suites, yielding 141 browser tests. All other baseline tests, including customer deletion, page restore, payment/financial, printing integration, backup/restore, offline, mobile/responsive, and operational workflows, remain included. New inventory coverage verifies the approved retired-mode replacement behavior. The 129/129 .27 result remains historical evidence, not a current candidate result.

The corrected run includes the real .29 fixes: Inventory screen visibility, legacy deduction/retry paths through the shared engine, machine assignment duplicate-prevention, amendment plan retry state, and rejection of incompatible explicit base units. Screenshots from the browser suite are retained under ignored `artifacts/tablet-ux/` paths, including `inventory-redesign/basic-1097x634.png`, `inventory-redesign/reduced-height-1097x450.png`, and `inventory-redesign/phone-390x844.png`. Test-generated replacements of older tracked acceptance screenshots were restored; unrelated untracked .23/.25 evidence directories were not touched.

Milestones I1–I7 are implemented and automated verification is complete for this candidate. I8 physical acceptance/release handover remains open. Candidate .29 is not published and is not physically accepted. Preserve DEV .27 and Stable v16.5.11. Owner approval is required before DEV publication. No Stable promotion is authorized. Current active effort this continuation session: approximately 40 minutes; physical-device scheduling/wait excluded.
