# Authentication-deferred DEV .23 correction record

Date: 2026-12-26 (Asia/Manila)

## Disposition

This is a new corrective candidate based on published DEV .22. It does not alter the frozen Production .13 candidate, the authentication-compatible rollback artifact, accepted DEV .21 evidence, or the published .22 commit. Tested application commit: `9edaa4e01af4f75f4c311d742e6ad0592a2b681e`. Release identity is `v16.5.13-dev.2.2.23`; service-worker cache identity is `lnd-demo-dev-v16.5.13-dev.2.2.23`; `authenticationEnabled` remains `false`.

## INV-USER-EDIT-01 — Edit User and PIN reset

Confirmed failure: the disabled-auth user editor template called `esc(...)`, which was not defined in that runtime. Clicking Edit threw `esc is not defined` before the editor opened. Authentication deferral selected the existing legacy user-management path; it did not intend to remove user management. The exception made it unusable.

PIN reset was already supported in Stable .12 through the Edit User `New PIN (leave blank to keep)` field. Accepted DEV .21 exposed PIN reset as a separate `Reset PIN` action in the enhanced-auth user manager. DEV .22 retained the legacy editor/reset behavior while auth activation was disabled, but the undefined helper prevented access.

Correction: escape user-provided text with a local helper. Blank PIN saves preserve credentials. A legacy credential reset writes the existing SHA-256 format. A migrated/enhanced credential reset writes the existing PBKDF2-HMAC-SHA-256 format at its established parameters; it removes obsolete verifier fields instead of retaining downgrade paths. Owner self-edit keeps the owner role selected and cannot silently demote the owner. Existing role checks, last-System-Administrator protection, reset audit attribution and lockout reset behavior remain in place.

## PRICE-DEFAULT-01 — Full Service selected supply display

The modal keeps the internal `shop` alias so pricing and inventory logic resolve the configured default product ID. The selector was comparing the literal alias `shop` with real product IDs, so no option was marked selected; browser HTML then displayed the first catalog option (Ariel/Downy in the reported data). This made the visible selection disagree with the internally priced product. Saving the visible first options would convert them to explicit selected IDs.

Correction: only selector rendering maps `shop` to the configured default product ID. The internal alias and pricing architecture are unchanged. Product IDs, not product names, still drive price, snapshots and inventory plans.

For the owner-provided synthetic price fixture, Full Service is `₱210` base plus configured per-load premiums: Wings/Champion Pink `₱210`; Ariel/Champion Pink `₱240`; Wings/Downy `₱240`; Ariel/Downy `₱270`. These fixture values were not added as application constants. Regression checks display, selected IDs, computed price, saved product snapshots, 70 mL detergent / 80 mL fabcon stock plans, premium-to-default reversion, and cleared premium charge lines. The retained Confirm Order regression covers atomic stock deduction against each load plan.

## Verification

- Managed Chrome focused consumable suite: 13/13, evidence at `artifacts/tablet-ux/host-side-runs/20261225T234725Z-24785-focused/`.
- Authentication-disabled cumulative suite after all source and test changes: 54/54, evidence at `artifacts/tablet-ux/host-side-runs/20261225T235121Z-25314-auth-disabled/`.
- Authentication-enabled core pricing/inventory suite: 47/47; final full browser suite: 219 passed, 1 skipped, evidence at `artifacts/tablet-ux/host-side-runs/20261225T235235Z-25630-auth-enabled/`. The skipped case is the auth-disabled-only offline credential test.
- `git diff --check` and JavaScript syntax checks passed.
- Tests used isolated synthetic browser data and managed Chrome, one worker. These results do not constitute physical acceptance.

## Gates and integration

DEV .23 physical acceptance is pending. The prior DEV .22 reported passes remain preserved; retest only Edit User/PIN reset and Full Service supply display, four price combinations, premium-to-default changes, saved snapshots/stock usage, and a reload/reopen check. No USB, ADB, storage clear or PWA reinstall is needed.

The G01 checkpoint and its recovery artifacts remain preserved. G01 publication is held until .23 physical acceptance. Before that publication, reconcile the service-worker/credential compatibility corrections and both findings into G01, then repeat affected G01 tests. G02 remains gated on G01 physical acceptance. Production remains NO-GO; no Stable deployment occurred. The physical rollback/forward-recovery rehearsal exception remains an explicit owner-approved waiver. INT-02 remains paused.
