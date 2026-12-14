# LND Development Status

## Current milestone

Gate 4 — physical-device acceptance. Overall MVP release remains gated on owner hardware acceptance. Feature development is frozen pending owner physical acceptance results.

- Published DEV baseline: v16.5.10-dev.2.2.18, Pages source commit `75ef473f01aa5c0d2aef180b263fa02f5f13d5da` on `main`.
- GitHub Pages reports `built` (2026-12-14 15:52 UTC); live app returns HTTP 200 with .18, and service-worker cache is `lnd-demo-dev-v16.5.10-dev.2.2.18`.
- Immediate rollback baseline: published .17 source `808375e80c39f5bebb954043cf87d4479f59b282`, Pages commit `69079560e73dbe9c00f467db168a4a19f2c018a3`. `.16` and earlier baselines remain recoverable in Git history.
- .17 application implementation commit: `808375e80c39f5bebb954043cf87d4479f59b282`; Pages commit includes acceptance documentation at `69079560e73dbe9c00f467db168a4a19f2c018a3`.
- Current local branch: `feature/tablet-acceptance-v16.5.10-dev.2.2.18`. Post-publication acceptance/status updates are local only; no duplicate Pages build was triggered.
- `.15` automated evidence: 41/41 tests passed before publication; physical tablet acceptance remains outstanding.
- `.16` final automated evidence: 50/50 tests passed before its publication.
- `.17` final automated evidence: 55/55 tests passed in one headless Chromium worker with synthetic data on dedicated port 4174; final run completed in 42.5 seconds. Five targeted UX and Prewash migration tests were added to the retained 50-test suite.

`.16` delivered partial-payment configuration, payment status labels, Unpaid/Paid/Released Transactions organization, Cards/List view persistence and Hand Wash default pricing. Sales and Collections reporting semantics are unchanged.

Owner clarified Prewash is an add-on. `.17` adds it as a PHP 100 load add-on for fresh configurations and migrates it into saved configurations only when no Prewash definition exists. Existing customized Prewash definitions, saved Hand Wash prices and historical order snapshots are preserved. Hand Wash defaults to PHP 100 on fresh installations.

`.17` corrects phone sticky navigation overlap, compacts transaction primary/overflow actions, moves administrative/edit/cancellation actions into transaction details, adds the approved navigation emoji, and changes landscape Settings categories to a vertical rail. The pre-existing Amend Order path had no `remainingStages` helper; `.17` restores it using workflow, completed/cancelled, and active-stage state while retaining reason and approver-PIN safeguards.

`.17` acceptance evidence and representative screenshots are in `artifacts/tablet-ux/v16.5.10-dev.2.2.17/`. Consolidated owner checklist: `OWNER_DEVICE_ACCEPTANCE.md`. Physical phone/tablet, Android keyboard, offline, and Printer Bridge checks remain owner-dependent Gate 4 acceptance. The .18 physical corrections are now published; feature development is frozen pending owner results.

Stable, Printer Bridge and GuestPix were not changed. No post-MVP infrastructure work is in scope.


## .18 published candidate — automated acceptance complete; physical acceptance pending

- Parent/rollback baseline: published .17 source `808375e80c39f5bebb954043cf87d4479f59b282`; published .17 Pages commit `69079560e73dbe9c00f467db168a4a19f2c018a3`.
- Candidate version and service-worker cache: v16.5.10-dev.2.2.18 / `lnd-demo-dev-v16.5.10-dev.2.2.18`. Implementation commit: `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b` on `feature/tablet-acceptance-v16.5.10-dev.2.2.18`; deployed through Pages commit above.
- Approved work: restore bounded Cards grid, implement aligned compact List rows with separate responsive section container, make transaction detail Close a normal persistent footer action, add high contrast payment status pills, and enable configured-price Prewash per selected New Order load using existing add-on snapshots and receipt item data. No data schema migration.
- Native Android keyboard issue remains classified by owner as device-level; no custom keypad or .18 keyboard redesign. Existing viewport handling retained.
- Targeted .18 regression: 5/5 passed on one headless Chromium worker, synthetic records, 1097×634 primary viewport. Geometry covered single/multiple/incomplete card rows; List columns, overlap and phone adaptation; modal close; payment pill colors; Prewash price, per-load association, total, receipt preview and offline reload. Screenshots/results: `artifacts/tablet-ux/v16.5.10-dev.2.2.18/`.
- Pages publication commit `75ef473f01aa5c0d2aef180b263fa02f5f13d5da` is verified live. Consolidated Playwright regression: 60/60 passed on one headless Chromium worker, synthetic records, dedicated port 4174, 48.1 seconds. This retained the accepted 55-test suite and added the five .18 checks. Physical acceptance remains outstanding.
- Stable, Printer Bridge, backend/infrastructure and GuestPix remain unchanged.

Post-production backlog retained, not implemented: pin the New Order payment panel while other order content scrolls; add an Unpaid / PHP 0 cash received quick selection. Feature development is frozen pending owner physical acceptance results.
