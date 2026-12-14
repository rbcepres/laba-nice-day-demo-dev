# LND Development Status

## Current milestone

Gate 4 — physical-device acceptance. Overall MVP release remains gated on owner hardware acceptance.

- Published DEV baseline: v16.5.10-dev.2.2.15, source commit `e2450f8a341c7545fef9422354ea83e6de0106c6`.
- Pages source: repository `rbcepres/laba-nice-day-demo-dev`, `main` branch root. Pages build completed successfully for `e2450f8a341c7545fef9422354ea83e6de0106c6`; live app and service-worker cache versions both matched `.15`.
- Immediate rollback baseline: v16.5.10-dev.2.2.14, commit `677519016eb2198a6f48de58a02434ea9d2a9f9b`.
- Current implementation branch: `feature/payment-transactions-v16.5.10-dev.2.2.16`, created from `.15`. `.16` remains local and unpublished.
- `.15` automated evidence: 41/41 tests passed before publication; physical tablet acceptance remains outstanding.
- `.16` final automated evidence: 50/50 tests passed in one headless Chromium worker with synthetic data on dedicated port 4174. This includes the retained 41-test `.15` regression set and nine new payment/transaction tests. The final run completed in 38.8 seconds.

`.16` scope is payment partial-payment configuration, payment status labels, Unpaid/Paid/Released Transactions organization, Cards/List view persistence and Hand Wash default pricing. Sales and Collections reporting semantics are unchanged.

Prewash was not found in the current DEV catalog; the requested PHP 100 default cannot be applied without deciding whether a new service should be added. No new service was invented. Hand Wash defaults to PHP 100 on fresh installations while saved catalog prices and historical order snapshots remain unchanged.

The `.16` candidate has not been committed or published yet. Candidate acceptance evidence and screenshots are in `artifacts/tablet-ux/v16.5.10-dev.2.2.16/`. Physical tablet, Android keyboard, offline, and Printer Bridge checks remain owner-dependent Gate 4 acceptance.

Stable, Printer Bridge and GuestPix were not changed. No post-MVP infrastructure work is in scope.
