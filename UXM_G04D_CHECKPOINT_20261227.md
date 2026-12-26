# UX-MODAL-01 G04-D checkpoint — 2026-12-27

## Recovery identity

- Worktree: `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`
- Branch: `feature/ux-modal-g01-dev24`
- Parent checkpoints: G04-A `ac6e2127c0d5d13ece981544bf49b97bece6d5a4`; G04-C `97a1f617e3d28feeff279bf7d8a869f5708cd283`
- Published `.30` application ancestor: `39e922ce7ff24f09f03da4a66e871734b01506ce`
- Git common directory: `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`
- Candidate being prepared: `v16.5.13-dev.2.2.32`; enhanced authentication disabled.
- `.31` was successfully published, then stale `.29` query strings were found on the unlinked G01 review page. A client could reuse the old assets from cache. Review-page keys and release/cache markers are corrected under distinct `.32` identity.

## Scope

- Completed a bounded F18 vocabulary review for the new G04 daily, administration and print dialogs. Customer create/edit, machine and service forms use task-specific Save with Cancel; add-on actions retain Add/Apply semantics; print actions retain actual transport-specific labels and truthful completion status.
- Added direct regression assertions for customer, machine and service Save/Cancel labels. No unrelated legacy dialogs, navigation or workflows were rewritten.
- D01–D08 shared modal behavior remains provided by the accepted G01 foundation and is included in the cumulative suite.

## Status

- G04-A, G04-B, G04-C and G04-D implementation checkpoints are present. Focused evidence for A and C is in their checkpoint docs; B focused printing passed 16/16 in both auth modes.
- G04-D action-label assertions passed as part of cumulative regression in both auth modes. The initial disabled run surfaced a capitalization mismatch in the new expectation and a stale `Edit Customer` selector in `v25-followup.spec.mjs`; both were aligned to the active “Save customer” / “Edit customer” labels without reducing assertions. The rerun passed.
- Full cumulative regression on `.32`: disabled **227 passed, 20 expected auth-only skips, 0 failed**, plus Node/core **47/47**; evidence `artifacts/tablet-ux/host-side-runs/20261226T220740Z-80867-full/`. Enabled **246 passed, 1 expected config skip, 0 failed**, plus Node/core **47/47**; evidence `artifacts/tablet-ux/host-side-runs/20261226T221200Z-82193-full/`.
- Fresh `.32` synthetic printing timing from the enabled cumulative run: receipt preview 27 ms / acknowledged Bridge-mock flow 78 ms; label preview 14 ms / acknowledged flow 71 ms. This is not hardware output timing. The earlier focused baseline samples remain preserved in the G04-B checkpoint.
- Combined G02-refinement/G03/G04 physical acceptance is owner-deferred, **NOT TESTED**, not waived or passed. G05 remains gated.
- Candidate safeguards passed; `.32` publication is the next release checkpoint. No Stable change is recorded here.

