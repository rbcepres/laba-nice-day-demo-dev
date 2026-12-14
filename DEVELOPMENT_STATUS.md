# LND Development Status

## Latest checkpoint — Gate 4 closed with exceptions; Gate 5 awaiting release approval

- Owner reports published .19 tablet-only acceptance **12/12 PASS** (aggregate) and physical passes for Bridge readiness, receipt/reprint, labels, offline printing, disconnect/reconnect, and tablet reboot/background reliability.
- Printer transport diagnostics **PASS**: actual negotiated MTU 240; effective acknowledged job chunk 237 bytes; successful write callbacks.
- Drawer tests are owner-approved exceptions: Cash activation and no activation for GCash-only were not tested, are not passes, and any remediation is deferred. The attendant has physical drawer keys.
- Gate 4 is closed with these exceptions recorded in ACCEPTANCE.md and OWNER_DEVICE_ACCEPTANCE.md.
- Gate 5 preparation: Stable source is 63ff30144423048993189c2b4f0b3b7597170f44; current live app/cache labels are v16.5.7 / lnd-demo-v16.5.9. A separate v16.5.10 promotion bundle from accepted DEV .19 is prepared at release-candidates/stable-v16.5.10/, with matching app/cache identifiers and checksums. It is not deployed.
- Existing GitHub Pages URL is retained. Custom domain lnd.rbcepres.com and cross-origin data migration/isolation are deferred to the next Stable iteration.
- Awaiting a fresh owner JSON backup and explicit Stable deployment approval. No Stable files or deployment were changed.

## .19 publication record — physical status superseded by latest checkpoint

- DEV published: v16.5.10-dev.2.2.19, Pages source commit `e96d0acdd9c521beba5e5078a33851707afbced4` on `main`. GitHub Pages build `1465905398` is `built`; live app returned HTTP 200 with matching version and service-worker cache `lnd-demo-dev-v16.5.10-dev.2.2.19`.
- Immediate rollback target: published .18 Pages commit `75ef473f01aa5c0d2aef180b263fa02f5f13d5da` (application implementation `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b`). .18 remains an ancestor of the deployed commit.
- Added landscape two-column receipt and label preview presentation for wide landscape, retaining fixed action controls and an independent preview scroll area. At narrower/portrait dimensions, the existing single-column presentation remains. Only modal presentation classes and CSS changed; receipt/label formatters and print payload builders were left untouched.
- Final consolidated regression: **63/63 passed**, one headless worker, synthetic data, isolated port 4174, 54.3 seconds. This includes the previously accepted 62 tests and targeted manifest/regular-Chrome reduced-height and receipt/label geometry/content coverage. The relevant current local task is the scoped pre-production responsive correction; no broad feature work is authorized.
- Screenshots: `artifacts/tablet-ux/v16.5.10-dev.2.2.19/receipt-preview-two-column-1097x634.png`, `receipt-preview-two-column-1097x450.png`, `label-preview-two-column-1097x450.png`, and `receipt-preview-single-column-800x1280.png`. Full regression JSON: `artifacts/tablet-ux/v16.5.10-dev.2.2.19/playwright/playwright-results.json`.
- PWA manifest / service-worker registration were not changed. Source matches the previous standalone installation contract; normal Chrome URL launch is not standalone. Physical launcher and device layout retest remain owner acceptance items.
- Cash receipt fields were source-verified and documented in `ACCEPTANCE.md`: payment-method amount is applied ledger amount; Cash received and Change are shown only from valid stored tender fields; `AMOUNT PAID` currently totals valid recorded payments, including pending GCash. No financial semantics changed.
- Post-production roadmap now includes compatible receipt add-on grouping, immediate partial customer search across name/contact/address, and payment-label review, alongside the already deferred pinned payment panel and PHP 0 quick selection.
- Roadmap also records post-production inventory-mode assessment and requirements (Disabled/Basic/Advanced, independent of operational-tracking presets, preserving inventory history/prices); no inventory work was included in .19.

## Current milestone

Gate 4 — physical-device acceptance. Overall MVP release remains gated on owner hardware acceptance. .19 is published to DEV; feature development remains frozen pending the consolidated owner acceptance results.

- Published DEV baseline: v16.5.10-dev.2.2.19, Pages source commit `e96d0acdd9c521beba5e5078a33851707afbced4` on `main`.
- GitHub Pages build `1465905398` reports `built`; live app returns HTTP 200 with .19 and service-worker cache `lnd-demo-dev-v16.5.10-dev.2.2.19`.
- Immediate rollback baseline: published .18 Pages commit `75ef473f01aa5c0d2aef180b263fa02f5f13d5da` (application implementation `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b`). Earlier versions remain recoverable in Git history.
- .17 application implementation commit: `808375e80c39f5bebb954043cf87d4479f59b282`; Pages commit includes acceptance documentation at `69079560e73dbe9c00f467db168a4a19f2c018a3`.
- Current local branch: feature/browser-height-acceptance-v16.5.10-dev.2.2.19. The deployed app source is .19; subsequent acceptance/roadmap edits are local documentation only unless explicitly published.
- `.15` automated evidence: 41/41 tests passed before publication; physical tablet acceptance remains outstanding.
- `.16` final automated evidence: 50/50 tests passed before its publication.
- `.17` final automated evidence: 55/55 tests passed in one headless Chromium worker with synthetic data on dedicated port 4174; final run completed in 42.5 seconds. Five targeted UX and Prewash migration tests were added to the retained 50-test suite.

`.16` delivered partial-payment configuration, payment status labels, Unpaid/Paid/Released Transactions organization, Cards/List view persistence and Hand Wash default pricing. Sales and Collections reporting semantics are unchanged.

Owner clarified Prewash is an add-on. `.17` adds it as a PHP 100 load add-on for fresh configurations and migrates it into saved configurations only when no Prewash definition exists. Existing customized Prewash definitions, saved Hand Wash prices and historical order snapshots are preserved. Hand Wash defaults to PHP 100 on fresh installations.

`.17` corrects phone sticky navigation overlap, compacts transaction primary/overflow actions, moves administrative/edit/cancellation actions into transaction details, adds the approved navigation emoji, and changes landscape Settings categories to a vertical rail. The pre-existing Amend Order path had no `remainingStages` helper; `.17` restores it using workflow, completed/cancelled, and active-stage state while retaining reason and approver-PIN safeguards.

`.17` acceptance evidence and representative screenshots are in `artifacts/tablet-ux/v16.5.10-dev.2.2.17/`. Consolidated owner checklist: `OWNER_DEVICE_ACCEPTANCE.md`. That paragraph records the earlier .17 status; the latest Gate 4 closure, physical results, and exceptions are recorded at the top of this file.

Stable, Printer Bridge and GuestPix were not changed. No post-MVP infrastructure work is in scope.


## .18 published candidate — automated acceptance complete; physical acceptance pending

- Parent/rollback baseline: published .17 source `808375e80c39f5bebb954043cf87d4479f59b282`; published .17 Pages commit `69079560e73dbe9c00f467db168a4a19f2c018a3`.
- Candidate version and service-worker cache: v16.5.10-dev.2.2.18 / `lnd-demo-dev-v16.5.10-dev.2.2.18`. Implementation commit: `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b` on `feature/tablet-acceptance-v16.5.10-dev.2.2.18`; deployed through Pages commit above.
- Approved work: restore bounded Cards grid, implement aligned compact List rows with separate responsive section container, make transaction detail Close a normal persistent footer action, add high contrast payment status pills, and enable configured-price Prewash per selected New Order load using existing add-on snapshots and receipt item data. No data schema migration.
- Native Android keyboard issue remains classified by owner as device-level; no custom keypad or .18 keyboard redesign. Existing viewport handling retained.
- Targeted .18 regression: 5/5 passed on one headless Chromium worker, synthetic records, 1097×634 primary viewport. Geometry covered single/multiple/incomplete card rows; List columns, overlap and phone adaptation; modal close; payment pill colors; Prewash price, per-load association, total, receipt preview and offline reload. Screenshots/results: `artifacts/tablet-ux/v16.5.10-dev.2.2.18/`.
- Pages publication commit `75ef473f01aa5c0d2aef180b263fa02f5f13d5da` is verified live. Consolidated Playwright regression: 60/60 passed on one headless Chromium worker, synthetic records, dedicated port 4174, 48.1 seconds. This retained the accepted 55-test suite and added the five .18 checks. Physical acceptance remains outstanding.
- Stable, Printer Bridge, backend/infrastructure and GuestPix remain unchanged.

Post-production backlog retained, not implemented: pin the New Order payment panel while other order content scrolls; add an Unpaid / PHP 0 cash received quick selection. Feature development remains frozen; Gate 4 disposition is recorded in the latest checkpoint above.


## .19 pre-production correction — local, verification complete

- Physical report: same Infinix XPAD 30 now reports PWA standalone = No; Chrome tabs/address bar visible. Reduced-height browser viewport also lost the landscape rail/three-panel New Order.
- PWA comparison: manifest SHA-256 4c5e153165628dcd8476a81995075474a76785963a0bd912ec44949b54f7a9d7 is identical at the .14 physical-layout baseline, .17, and .18. start_url and scope remain ./; display remains standalone. The service-worker registration block is byte-identical across those baselines. .18 changed only the cache version in sw.js; no recent app change explains the OS opening a normal Chrome tab. A normal Chrome launch reports standalone = No; opening the installed app from its existing launcher should report Yes. Do not clear data or reinstall as initial recovery.
- Responsive cause: the landscape navigation, three-panel CSS, and layout-controller media query all required min-height:600px. When Chrome UI reduced the content viewport below 600 CSS px, CSS and JS disabled the side rail and wide-landscape together; the checkout dock consequently returned to narrow-mode portal placement.
- Correction: remove that unnecessary height gate from the landscape mode queries. Retain compact short-height rules, vertical-scrollable side navigation, three panels and payment-panel checkout at 1097x450–634. Storage and business data are unchanged; no migration.
- Historical initial .19 viewport-only run: 62/62 before the receipt/label preview layout was included. The final 63/63 result and deployment are recorded above; .18 remains the immediate rollback baseline.
- Automated regression: 62/62 passed in 51.4 seconds, one headless worker, synthetic data, port 4174. This retains all 60 .18 tests and adds manifest/scope plus reduced-height layout checks at 1097x450, 500, 599, 600, and 634. Report and screenshots: artifacts/tablet-ux/v16.5.10-dev.2.2.19/.
- Browser testing verifies regular Chrome mode and confirms the installed-PWA manifest contract. Android launcher behavior still requires physical confirmation; do not claim standalone launch acceptance from browser automation.
