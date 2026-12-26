# G01 `.26` checkpoint and Production triage — 2026-12-26

## Worktree and preservation

- Worktree: `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`
- Branch: `feature/ux-modal-g01-dev24`
- Git common directory: `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`
- Preserved parent checkpoint: `5543493c15d8133ac53cb40ca3cdcf1c8b281fa3`
- Candidate under local work: `v16.5.13-dev.2.2.26`; last hosted candidate remains `.25`.
- No `.26` DEV publication, Production change or Stable deployment was made.
- The older `.25` artifacts and unrelated screenshot modifications remain in the worktree and were not staged.

## G01 work completed locally

- G01-01: review page reads and shows `LND_RELEASE_CONFIG.candidateId`.
- G01-02: four variants group actions on the right and retain DOM order (secondary then primary); narrow cases wrap without document overflow.
- G01-03: fields use bounded border-box sizing and content padding around the visible focus ring.
- G01-04: long/marked preview uses a bounded wide split, document left and controls right; narrow layout stacks. Receipt/printing implementation was not changed. G04-B/F24 reversal remains tracked in the implementation plan.
- G01-05: review fixture preserves actual parent DOM nodes and resolvers across nested dialogs. Added actual parent Close/Done execution, repeated nested cycle, field value and opener-focus assertions.
- Release, index asset, cache, package and active test version markers were aligned to `.26`.
- Cumulative test helpers were updated to use the appropriate enhanced or legacy approval prompts. Where legacy mode has no restore/reset path, tests assert the denied operation leaves persisted data unchanged; enhanced-mode business assertions remain active.

## Verification

- Focused auth-disabled runner: **64/64 PASS**, one worker, managed Chrome, synthetic fixtures, port 4176. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T051048Z-69773-auth-disabled/`.
- Reconciled full auth-disabled cumulative regression: **214 passed, 19 configuration-specific skips, 0 failed** (233 discovered), managed Chrome, one worker. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T065112Z-82653-full/`.
- Reconciled full auth-enabled cumulative regression: **232 passed, 1 configuration-specific skip, 0 failed** (233 discovered), managed Chrome, one worker. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T065613Z-84092-auth-enabled/`.
- Both cumulative runs cover G01-01 through G01-05 and the reconciled backup correction. These are automated results only; physical and owner acceptance remain outstanding.
- No physical G01 acceptance or owner acceptance has occurred. G01 remains open; G02 remains gated.

## Production issue and isolated hotfix reconciliation

Production `v16.5.13-auth-deferred.2` (`d9a67fe6a8542704e9cee1dc02939603f9140876`) has enhanced authentication disabled. Its exact `inventory-redesign.js`, `local-auth.js`, `legacy-auth.js` and `credential-verifier.js` blobs match this worktree’s source. In `local-auth.js`, `window.lndCredentialFreeState` is defined only inside the `authenticationEnabled === true` branch. `inventory-redesign.js` requires that function before it creates the pre-reset JSON download. With authentication disabled, the backup handler catches “Credential-safe backup export is unavailable”; the confirmation remains disabled because a successful download is required before acknowledgment. `Reset Stock Quantities` and `Reset Inventory Configuration` therefore fail closed and cannot be completed in this configuration.

This is an operational maintenance defect, not evidence of data loss or an authorization bypass. No reset was attempted against live data. The automated synthetic run’s reset cases waited for a download that could not be produced. The deployed release’s shared source blobs confirm this is applicable to Production; no physical shop-tablet observation is claimed.

Owner authorized the isolated hotfix. Candidate `v16.5.13-auth-deferred.3` is on branch `hotfix/v16.5.13-auth-deferred.3`, source commit `0a9a81307d6ec92b0dc63d4f8992804aac82f9e8`, with a verified Git bundle. Its correction and focused tests have been reconciled into this `.26` WIP without replacing modal files or changing the DEV release identity. The disabled reset backup now retains source user credential records, matching `.12`; enhanced-auth reset backup remains credential-free. Manual backup download timing/status and reset audit ordering are corrected.

Focused backup tests pass **7/7 in each auth configuration**, and shared Node engine/pricing/helper tests pass **49/49**. The standalone `.3` disabled full cumulative run had five failures; the corrected G01 cumulative suite passes after stale test interactions were adapted to the actual legacy access surface without removing assertions. G01 physical acceptance remains required after DEV publication. No Stable change or live-storage access occurred.

## Unresolved

- Create a scoped checkpoint and verified recovery bundle, verify/publish exact `.26` to DEV, then complete G01 physical and owner acceptance.

## `.26` DEV publication and remaining acceptance — 2026-12-26

Published G01 `.26` as a fast-forward from DEV `.25`: commit `ded01c1ef12b3957e2a84a8cc81e71f47070dd86`, Pages run `51913209977` succeeded. The GitHub Pages endpoint returned byte-identical `index.html`, `release-config.js`, `sw.js`, `manifest.webmanifest`, shared modal CSS/JS and review page. Live release configuration is `.26`, enhanced authentication is disabled, service-worker cache is version-qualified to `.26`, and the manifest remains `Laba Nice Day DEV` with the DEV origin scope. Review URL: `https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html`.

Owner-facing focused physical retest is `UXM_G01_DEV26_PHYSICAL_ACCEPTANCE.md`. G01 remains physically and owner-acceptance pending; G02 is still gated. Production remains on the unmodified `.2` release, and isolated `.3` hotfix is not deployed. Do not promote to Stable.

Recovery: Git bundle `/Users/rcepres/LND/recovery/lnd-ux-modal-g01-dev26-20261226.bundle`, SHA-256 `3768c1b4ef0b08f3958e4c56b153b3cc24d8647a9330515e56d2d8f9f6634ac7`; independently restored and `git fsck --full --no-reflogs` passed. Preserved tracked artifact diffs are in `/Users/rcepres/LND/recovery/lnd-ux-modal-g01-dev26-preserved-artifact-changes.patch`, SHA-256 `8614f1dd8f08a2c6aaff891f93d26eeb173c9320532cb3cff268e56b33565bf2`; patch applicability was checked in the independent clone. Remaining screenshot/artifact changes in the worktree were excluded from the source commit and remain untouched.
