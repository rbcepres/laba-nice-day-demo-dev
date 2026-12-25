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
- DEV .22 publication completed by fast-forwarding remote `main` to `70dc1b4c3b079dc29eed79ca8bf4d4fab754b1c1`. GitHub Pages build for that commit reports `built` (created `2026-12-25T16:30:48Z`, updated `2026-12-25T16:31:34Z`). Stable was not targeted.

The .22 candidate contains no UX-MODAL-01/G01 implementation. G01 remains isolated at `e5d9a671c5a595f0cd3c691d7c5bf699ea599378` in its own worktree and recovery bundle.

## Credential-format compatibility and fresh automated evidence

All runs used managed Chrome, one worker, isolated synthetic data, and the LND host runner.

- Authentication-disabled release uses a read-only format-aware verifier: PBKDF2-HMAC-SHA-256 records are authoritative when present; otherwise the existing SHA-256 `pinHash` (or legacy hash only when `pinHash` is absent) is checked. It never enrolls, migrates, downgrades or rewrites a credential.
- Enabled accounts retain their existing exponential lockout behavior during sign-in and selected-account approval. Wrong attempts update the existing lockout counters; successful verification clears existing counters. Legacy `.12` accounts keep their original credential and role path.
- Authentication-disabled cumulative focused suite: **49/49 passed**, evidence `artifacts/tablet-ux/host-side-runs/20261225T163443Z-96715-auth-disabled`. This final run includes the explicit enabled-to-disabled transition case. A prior run passed **48/48**, evidence `artifacts/tablet-ux/host-side-runs/20261225T162132Z-94558-auth-disabled`.
- Authentication-enabled cumulative browser suite: **213 passed, 1 skipped**, evidence `artifacts/tablet-ux/host-side-runs/20261225T162234Z-94959-auth-enabled`; the skip is the disabled-only offline-sign-in case, exercised in the disabled suite. Pricing/inventory Node suites passed **47/47** in the same run.
- Hosted DEV read-only verification: `index.html`, `release-config.js`, `sw.js`, `manifest.webmanifest`, `credential-verifier.js`, and `legacy-auth.js` returned HTTP 200 and each SHA-256 matched the local checkpoint. Isolated Chrome verified `.22`, `authenticationEnabled:false`, the `.22` service-worker cache, worker control, offline reload, and zero page errors.
- The disabled suite uses persisted synthetic records matching the `.21` v6 credential schema: a migrated owner with PBKDF2 plus legacy hash, an enhanced-created attendant with only PBKDF2, and a legacy SHA-256 owner. It covers incorrect/correct sign-in, mixed-format precedence, role checks, selected-account approval, lockout persistence, offline sign-in, signed-out state, future activation and credential/business-record preservation. No raw account data is included in evidence.
- The first cumulative run exposed a real same-origin service-worker cache-mixing defect: global cache lookup could serve a Stable .12 release file during candidate transition. The candidate now uses its own versioned cache for asset lookup. The targeted upgrade/reload/rollback test passed, and the full 208-test rerun passed.
- Automated rollback data/media preservation is covered by the synthetic .12 → candidate → rollback regression. This evidence does not replace the waived physical rehearsal.

## Resolved release blocker: persisted .21 authentication credentials

The shared DEV .21 baseline enables the enhanced authentication system. Its migrated local profiles have `authDefaultsVersion >= 6`; migration removes `pinHash`, retaining `legacyPinHash` for pre-existing accounts, while accounts created after migration may have only the enhanced `credential` verifier.

The owner approved format-aware credential verification with authentication disabled. The release verifier now checks PBKDF2 credentials without invoking the enhanced authentication module; a present PBKDF2 verifier is authoritative and no SHA fallback is attempted. The legacy UI’s selected-account approval path now uses the same verifier and preserves existing enhanced-account lockout state. No new enrollment, recovery, account switching, session workflow, or approval UI is activated.

Both disabled and enabled regression suites pass against the revised tree. Automated credential checks use persisted synthetic `.21`-schema records; physical hosted DEV acceptance remains outstanding. No storage clearing or PWA removal is needed.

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

Implementation retained; Production activation is deferred. The release flag is centralized and not user-editable. Credential-format compatibility is verified in both configurations. `.22` is published to DEV and hosted asset/cache/offline checks pass. Owner physical DEV acceptance remains outstanding. Production remains NO-GO.

### PRODUCTION

The frozen authentication-enabled .13 candidate, authentication-compatible rollback, runbook, and automated evidence remain preserved. Physical rollback/forward rehearsal is waived by the explicit owner exception above. Fresh off-device backup, co-owner coordination, maintenance window, remaining applicable acceptance, and final release-specific owner deployment approval remain required. No Stable deployment is authorized.

### UX-MODAL-01

All 38 refined Option B decisions remain approved. G01 checkpoint and recovery materials remain preserved, but G01 is not included in .22 and has not been published or physically accepted. Resume G02 only after separate G01 DEV publication and its applicable owner physical acceptance gate.

INT-02 remains paused. Stable is unchanged.
