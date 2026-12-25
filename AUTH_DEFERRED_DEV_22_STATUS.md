# Authentication-deferred DEV .22 handover — 2026-12-25

## Owner-approved physical acceptance exception

The owner explicitly waived the physical rollback and forward-recovery rehearsal for the upcoming authentication-deferred Production release. Record both rehearsals as **NOT TESTED — owner-approved exception**. They are not passed physical tests.

Retain the passing automated synthetic upgrade/rollback regression, the authentication-compatible rollback artifact, its emergency runbook restrictions, the original authentication-enabled candidate, and the authentication-deferred candidate. Do not remove or weaken automated rollback coverage.

## Artifact and publication status

- Existing Stable .12 baseline: application commit `141ff414aa28b8f094eb7c9832f4ed8a8b1edd7c`.
- Frozen authentication-enabled .13 Production candidate: `d4611941f0aa8928583a6959a5a0d0bed7bbfde0`; preserved and unchanged.
- Authentication-compatible rollback artifact: `8d33bc2914558bf4d5cfec8bc0986815eb96392e`; preserved and unchanged.
- Authentication-deferred DEV release identity: `v16.5.13-dev.2.2.22`, cache `lnd-demo-dev-v16.5.13-dev.2.2.22`, immutable `release-config.js` has `authenticationEnabled: false`.
- Local tested candidate checkpoint: `91a1625bf3678c71f802596aa116b6af7a2486e9` on `feature/dev-v16.5.13-auth-deferred`.
- Reconciled release worktree: `/Users/rcepres/LND/worktrees/lnd-dev-v16.5.13-auth-deferred-release`, branch `feature/dev-v16.5.13-auth-deferred-release`, based on current DEV `main` `cf1540bf22ced6121acfa40b130a0440f24c8921`. Its application and test files match the tested candidate checkpoint; newer DEV documentation remains present.
- **Not published.** No DEV or Stable publication occurred for .22. The shared DEV remote advanced while work was underway; the release worktree was rebased by starting from the newer remote head, and the exact tested source was reapplied. It is not safe to publish until the existing-account compatibility question below is resolved and the resulting tree is reverified.

The .22 candidate contains no UX-MODAL-01/G01 implementation. G01 remains isolated at `e5d9a671c5a595f0cd3c691d7c5bf699ea599378` in its own worktree and recovery bundle.

## Fresh automated evidence

All runs used managed Chrome, one worker, isolated synthetic data, and the LND host runner.

- Authentication-disabled focused suite: **42/42 passed**, evidence `artifacts/tablet-ux/host-side-runs/20261225T153932Z-89627-auth-disabled`.
- Authentication-enabled cumulative suite: **208/208 passed**, evidence `artifacts/tablet-ux/host-side-runs/20261225T153028Z-87961-auth-enabled`; the inventory engine/pricing Node suites also passed **47/47**.
- The first cumulative run exposed a real same-origin service-worker cache-mixing defect: global cache lookup could serve a Stable .12 release file during candidate transition. The candidate now uses its own versioned cache for asset lookup. The targeted upgrade/reload/rollback test passed, and the full 208-test rerun passed.
- Automated rollback data/media preservation is covered by the synthetic .12 → candidate → rollback regression. This evidence does not replace the waived physical rehearsal.

## Release blocker: existing authentication-enabled DEV browser data

The shared DEV .21 baseline enables the enhanced authentication system. Its migrated local profiles have `authDefaultsVersion >= 6`; migration removes `pinHash`, retaining `legacyPinHash` for pre-existing accounts, while accounts created after migration may have only the enhanced `credential` verifier.

With the .22 release flag set to false, the legacy handler is selected. Its sign-in and approval checks read `pinHash`, not `legacyPinHash` or `credential`. Therefore an already-migrated account can remain signed in while its persisted session is unlocked, but cannot reliably sign in again after locking/sign-out; enhanced-only accounts cannot use the legacy handler. The current automated disabled suite seeds Stable .12-style accounts and does not cover this DEV .21 → .22 persisted-auth transition.

This is not a data rewrite, but it is a sign-in compatibility failure for shared DEV persisted state and conflicts with the requested physical check of existing PIN sign-in. Do not publish .22 to the shared DEV origin until the owner decides whether the release flag should preserve enhanced authentication for already-migrated DEV profiles while remaining disabled for Stable .12-origin Production data, or whether a different isolated hosted DEV acceptance origin is authorized. Do not clear browser storage or uninstall an existing PWA to work around it.

## Physical DEV acceptance checklist, once account compatibility is resolved

Use the normal hosted DEV URL on a separate test device/profile with synthetic data. Do not use the live shop tablet or Stable; do not clear storage or uninstall a PWA.

1. Confirm the app header reports `v16.5.13-dev.2.2.22` and sign in with an existing permitted PIN without new enrollment.
2. Confirm owner and attendant access boundaries for Inventory, stock corrections, payments, and destructive actions match the released configuration.
3. Confirm existing inventory products and package counts remain present; use the accepted .21 workflow without repeating its full physical scenarios.
4. Confirm a representative regular and Full Service total and supply usage match the displayed rules. Do not create real transactions.
5. Confirm prior transaction/payment details and synthetic GCash proof/merchant QR media remain available.
6. Enable airplane mode, reload the already cached PWA, verify the same records and screens remain usable, then reconnect and confirm the app updates normally.

Report each item as PASS, FAIL, NOT TESTED, or BLOCKED. Physical rollback and forward-recovery checks remain explicitly **NOT TESTED — owner-approved exception**.

## Independent workstream status

### AUTH-DEFERRAL

Implementation retained; production activation is deferred. The release flag is centralized and not user-editable. Fresh disabled and enabled automated suites pass. Shared DEV publication is blocked by migrated-account sign-in compatibility. Production remains NO-GO.

### PRODUCTION

The frozen authentication-enabled .13 candidate, authentication-compatible rollback, runbook, and automated evidence remain preserved. Physical rollback/forward rehearsal is waived by the explicit owner exception above. Fresh off-device backup, co-owner coordination, maintenance window, remaining applicable acceptance, and final release-specific owner deployment approval remain required. No Stable deployment is authorized.

### UX-MODAL-01

All 38 refined Option B decisions remain approved. G01 checkpoint and recovery materials remain preserved, but G01 is not included in .22 and has not been published or physically accepted. Resume G02 only after separate G01 DEV publication and its applicable owner physical acceptance gate.

INT-02 remains paused. Stable is unchanged.
