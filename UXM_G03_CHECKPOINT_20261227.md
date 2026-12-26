# UX-MODAL-01 G03 A–D checkpoint — 2026-12-27

## Identity and preservation

- Worktree: `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`
- Branch: `feature/ux-modal-g01-dev24`
- Common Git directory: `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`
- G02 `.29` application commit: `d42c41eb63b8b9b889e9f48ccb23203e15d8a976`
- G02 refinement checkpoint: `2d889cce5c20fbc67130eed0444c2a83da25e617`
- Accepted G01 ancestor: `86648450e9d0e61e3f169c93dada0ce053edad5f`
- G03-A checkpoint: `fb8f21f5a6c3859ccad8b242f0c889c5c9709e7b`
- G03-B/C/D implementation checkpoint: `6ced64b`
- G02 `.29` published candidate remains v16.5.13-dev.2.2.29, Pages run `51935348361`.
- Consolidated G02/G03 DEV `.30` publication is recorded below.
- Production `.3`, accepted G01 source, service-worker correction, deferred-auth configuration, and all generated evidence/artifacts were preserved. No Stable changes.

## G02 status

Owner physical acceptance of `.29` was 12/12 PASS, including F05. The three later refinements (rounded steppers, collapsed free-extra sections with retained nonzero values, selected-product serving volume) are implemented in `2d889cce`; focused and cumulative automation had passed in both modes in the existing G02 evidence. The owner explicitly deferred their physical retest. That retest is **NOT TESTED — owner-authorized deferral**, not passed.

## G03 subgroup checkpoint and implementation

### G03-A — F14, F15

- Context-aware scoped approval identifies the acting account, target, permission, reason, and PIN reset consequence.
- Reset forms state that the old PIN stops working and the target must change the new PIN at next sign-in.
- Fixed the actual lifecycle defect: after cancelling nested approval, the visually restored parent Save button was enabled but its closed-over `busy` guard remained true. Cancellation or failed approval now clears the guard while active duplicate submissions remain blocked.
- Focused synthetic retry test verifies parent values, cancel, second approval, and saved audit actor/approver.
- Checkpoint: `fb8f21f5a6c3859ccad8b242f0c889c5c9709e7b`.

### G03-B — F06, F07, F08, F09, F17, F25

- Package opening explains load need, available opened stock, and additional amount without changing the package-opening engine.
- Recorded stock correction presents explicit Add/Remove, physical count, signed preview, positive amount and required reason. Direction/amount must match the counted delta; engine authorization, audit, and persistence remain authoritative.
- Package reconciliation shows current and corrected totals and requires a zero-net result.
- Exception review shows order/load, event-time quantities, current recorded stock and review action; resolution does not repeat a stock deduction.
- Inventory tracking-off and migration review explain their distinct effects and owner/system administrator next steps.
- Actual-use correction shows configured and saved quantities, live stock effect and required reason, preserves the pricing total, and relies on existing actual-use snapshots and stock adjustment behavior.

### G03-C — F12, F16, F20, F21

- Payment entry shows order/customer and existing pending GCash records, and labels the exact amount and method being recorded.
- Historical transaction detail uses the saved order total when present; it does not reprice historical records from current configuration.
- Amendment/cancellation wording describes work, stock, price and payment consequences while retaining the existing lifecycle and refund rules.
- Progress correction is labeled as correction of recorded steps and retains the existing stage and audit behavior.

### G03-D — F10, F11

- Manual export and reset pre-backups state that JSON download is not independently verified and excludes IndexedDB GCash proof and merchant QR images.
- Owner acknowledgement remains an acknowledgement only. Backup failure remains fail-closed for destructive reset.
- Reset stock quantities and reset inventory configuration remain separately described; typed confirmation phrases and authorization boundaries are unchanged.

## Fresh automated regression

All fixtures were synthetic. Managed Chrome used one worker and the existing isolated test port `4176`.

- Authentication enabled: **241 passed, 1 configuration-specific skip, 0 failed**. Includes 47/47 Node core checks. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T170755Z-49484-auth-enabled/`.
- Authentication disabled: **71/71 passed, 0 failed**. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T171326Z-50954-auth-disabled/`.
- Focused G03-A retry: **1/1 passed**. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T170708Z-49374-auth-enabled/`.
- Syntax checks and `git diff --check` passed before checkpointing.

Historical initial failed runs and diagnostics are retained in their run folders; no failed evidence was deleted or represented as passing.

## Acceptance and next gate

- G02 `.29` physical acceptance: **12/12 PASS**, owner accepted.
- G02 post-refinement physical retest: **NOT TESTED — owner-authorized deferral**.
- G03 physical acceptance: **NOT TESTED — owner-authorized deferral while engineering proceeds**.
- No DEV `.30` publication has occurred yet. The consolidated G02/G03 candidate remains to be versioned, safeguarded and published under standing DEV authorization.
- G04 remains gated on consolidated physical acceptance. INT-02 remains paused.

## Consolidated `.30` candidate — automated verification update

- Version: `v16.5.13-dev.2.2.30`; authentication remains disabled in the candidate configuration.
- The `.30` version bump exposed stale `.29` pins in four test files, including the same-origin upgrade/cache assertions. Those expected identifiers were corrected to `.30`; the upgrade, cache identity, offline reload and preserved Stable fixture checks remained intact.
- Authentication enabled: **241 passed, 1 configuration-specific skip, 0 failed**. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T172828Z-53430-auth-enabled/`.
- Authentication disabled: **71 passed, 0 failed**. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T173344Z-54760-auth-disabled/`.
- The enabled run includes 47/47 Node core checks, same-origin synthetic Stable `.12` upgrade and service-worker replacement, both auth configuration coverage, backup fail-closed safeguards, G02 and G03 coverage, modal geometry and offline behavior.
- Consolidated physical checklist: `UXM_G02_G03_DEV30_PHYSICAL_ACCEPTANCE.txt`. G02 refinement retest and G03 physical acceptance remain **NOT TESTED — owner-authorized deferral**, not passed. G01 remains accepted at 7/7; G02 `.29` remains accepted at 12/12 for the original scope.
- Candidate publication and its public verification are recorded below. G04 remains gated on consolidated owner physical acceptance. Production `.3` remains untouched; INT-02 remains paused.

## DEV `.30` publication and public verification

- Published to DEV `main` as fast-forward commit `39e922ce7ff24f09f03da4a66e871734b01506ce`, parent `72f25ec778dbb3c2daa3e8fa8301b76d401d2eeb`. Remote `refs/heads/main` was verified at the published commit.
- Public review page: `https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html`; application: `https://rbcepres.github.io/laba-nice-day-demo-dev/`.
- Cache-busted public endpoints returned HTTP 200 and matched exact committed bytes for `release-config.js`, `sw.js`, `index.html`, `manifest.webmanifest`, `ux-modal-foundation.js`, `ux-modal-foundation.css`, `consumable-modal.js`, `inventory-redesign.js`, and `local-auth.js`. Review page shows `.30`; release config says candidate `.30` and `authenticationEnabled: false`; worker cache is `lnd-demo-dev-v16.5.13-dev.2.2.30`.
- The first non-busted endpoint check returned cached `.29`; query-qualified follow-up checks returned `.30` and exact commit bytes. No application changes were made during cache verification. GitHub Pages run ID was unavailable from this environment’s Pages API; public availability and byte identity were directly verified.
- Physical acceptance remains separate: G02 refinements and G03 are **NOT TESTED — owner-authorized deferral**, not passed. G04 remains gated on consolidated owner physical acceptance. Production `.3` remains untouched; INT-02 remains paused.
