# LND Development Status

## Current milestone

Gate 4 — physical-device acceptance. Overall MVP release remains gated on owner hardware acceptance. Feature development is frozen except for the owner-approved .18 physical acceptance corrections.

- Published DEV baseline: v16.5.10-dev.2.2.17, Pages commit `69079560e73dbe9c00f467db168a4a19f2c018a3`. .18 is local only; no deployment performed.
- GitHub Pages source: `rbcepres/laba-nice-day-demo-dev` `main` branch root. Pages reports `built`; live app returns HTTP 200 and shows .17; service-worker cache matches .17.
- Immediate rollback baseline: v16.5.10-dev.2.2.16, commit `4347fe87ec82a3e6cd02eb2b6f2a398b6718372e`. `.15` remains recoverable at `e2450f8a341c7545fef9422354ea83e6de0106c6`; `.14` remains recorded in its acceptance file.
- .17 application implementation commit: `808375e80c39f5bebb954043cf87d4479f59b282`; Pages commit includes acceptance documentation at `69079560e73dbe9c00f467db168a4a19f2c018a3`.
- Current local branch: `feature/tablet-acceptance-v16.5.10-dev.2.2.18`. Post-publication documentation updates are local only and have not triggered another deployment.
- `.15` automated evidence: 41/41 tests passed before publication; physical tablet acceptance remains outstanding.
- `.16` final automated evidence: 50/50 tests passed before its publication.
- `.17` final automated evidence: 55/55 tests passed in one headless Chromium worker with synthetic data on dedicated port 4174; final run completed in 42.5 seconds. Five targeted UX and Prewash migration tests were added to the retained 50-test suite.

`.16` delivered partial-payment configuration, payment status labels, Unpaid/Paid/Released Transactions organization, Cards/List view persistence and Hand Wash default pricing. Sales and Collections reporting semantics are unchanged.

Owner clarified Prewash is an add-on. `.17` adds it as a PHP 100 load add-on for fresh configurations and migrates it into saved configurations only when no Prewash definition exists. Existing customized Prewash definitions, saved Hand Wash prices and historical order snapshots are preserved. Hand Wash defaults to PHP 100 on fresh installations.

`.17` corrects phone sticky navigation overlap, compacts transaction primary/overflow actions, moves administrative/edit/cancellation actions into transaction details, adds the approved navigation emoji, and changes landscape Settings categories to a vertical rail. The pre-existing Amend Order path had no `remainingStages` helper; `.17` restores it using workflow, completed/cancelled, and active-stage state while retaining reason and approver-PIN safeguards.

`.17` acceptance evidence and representative screenshots are in `artifacts/tablet-ux/v16.5.10-dev.2.2.17/`. Consolidated owner checklist: `OWNER_DEVICE_ACCEPTANCE.md`. Physical phone/tablet, Android keyboard, offline, and Printer Bridge checks remain owner-dependent Gate 4 acceptance. Feature development is frozen after `.17` pending those results.

Stable, Printer Bridge and GuestPix were not changed. No post-MVP infrastructure work is in scope.


## .18 candidate — local, automated acceptance complete; DEV publication approval pending

- Parent/rollback baseline: published .17 source `808375e80c39f5bebb954043cf87d4479f59b282`; published Pages commit remains `69079560e73dbe9c00f467db168a4a19f2c018a3`.
- Candidate version and service-worker cache: v16.5.10-dev.2.2.18 / `lnd-demo-dev-v16.5.10-dev.2.2.18`. Local candidate commit: `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b` on `feature/tablet-acceptance-v16.5.10-dev.2.2.18`; no deployment.
- Approved work: restore bounded Cards grid, implement aligned compact List rows with separate responsive section container, make transaction detail Close a normal persistent footer action, add high contrast payment status pills, and enable configured-price Prewash per selected New Order load using existing add-on snapshots and receipt item data. No data schema migration.
- Native Android keyboard issue remains classified by owner as device-level; no custom keypad or .18 keyboard redesign. Existing viewport handling retained.
- Targeted .18 regression: 5/5 passed on one headless Chromium worker, synthetic records, 1097×634 primary viewport. Geometry covered single/multiple/incomplete card rows; List columns, overlap and phone adaptation; modal close; payment pill colors; Prewash price, per-load association, total, receipt preview and offline reload. Screenshots/results: `artifacts/tablet-ux/v16.5.10-dev.2.2.18/`.
- Consolidated Playwright regression: 60/60 passed on one headless Chromium worker, synthetic records, dedicated port 4174, 48.1 seconds. This retained the accepted 55-test suite and added the five .18 checks. Physical acceptance and DEV publication approval remain outstanding.
- Stable, Printer Bridge, backend/infrastructure and GuestPix remain unchanged.
