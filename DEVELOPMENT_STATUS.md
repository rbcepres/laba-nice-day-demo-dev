# LND Development Status

## Current milestone

Gate 4 — physical-device acceptance. Overall MVP release remains gated on owner hardware acceptance.

- Published DEV baseline: v16.5.10-dev.2.2.16, source commit `4347fe87ec82a3e6cd02eb2b6f2a398b6718372e`.
- GitHub Pages source: `rbcepres/laba-nice-day-demo-dev` `main` branch root. Pages reports `built` for `.16`; live app and service-worker cache versions both match `.16`.
- `.15` remains a recoverable rollback baseline at `e2450f8a341c7545fef9422354ea83e6de0106c6`; `.14` remains recorded in its acceptance file.
- Current implementation branch: `feature/tablet-final-ux-v16.5.10-dev.2.2.17`, based on the published `.16` commit. `.17` implementation commit: `808375e80c39f5bebb954043cf87d4479f59b282`; local and unpublished.
- `.15` automated evidence: 41/41 tests passed before publication; physical tablet acceptance remains outstanding.
- `.16` final automated evidence: 50/50 tests passed before its publication.
- `.17` final automated evidence: 55/55 tests passed in one headless Chromium worker with synthetic data on dedicated port 4174; final run completed in 42.5 seconds. Five targeted UX and Prewash migration tests were added to the retained 50-test suite.

`.16` delivered partial-payment configuration, payment status labels, Unpaid/Paid/Released Transactions organization, Cards/List view persistence and Hand Wash default pricing. Sales and Collections reporting semantics are unchanged.

Owner clarified Prewash is an add-on. `.17` adds it as a PHP 100 load add-on for fresh configurations and migrates it into saved configurations only when no Prewash definition exists. Existing customized Prewash definitions, saved Hand Wash prices and historical order snapshots are preserved. Hand Wash defaults to PHP 100 on fresh installations.

`.17` corrects phone sticky navigation overlap, compacts transaction primary/overflow actions, moves administrative/edit/cancellation actions into transaction details, adds the approved navigation emoji, and changes landscape Settings categories to a vertical rail. The pre-existing Amend Order path had no `remainingStages` helper; `.17` restores it using workflow, completed/cancelled, and active-stage state while retaining reason and approver-PIN safeguards.

`.17` acceptance evidence and representative screenshots are in `artifacts/tablet-ux/v16.5.10-dev.2.2.17/`. Physical tablet, Android keyboard, offline, and Printer Bridge checks remain owner-dependent Gate 4 acceptance. Feature development is frozen after `.17` pending those results.

Stable, Printer Bridge and GuestPix were not changed. No post-MVP infrastructure work is in scope.
