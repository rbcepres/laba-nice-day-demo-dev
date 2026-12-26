# UX-MODAL-01 G04-C checkpoint — 2026-12-27

## Recovery identity

- Worktree: `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`
- Branch: `feature/ux-modal-g01-dev24`
- G04-A checkpoint: `ac6e2127c0d5d13ece981544bf49b97bece6d5a4`
- Published `.30` app ancestor: `39e922ce7ff24f09f03da4a66e871734b01506ce`
- Git common directory: `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`
- Stable Production `.3` remains unchanged.

## Scope and changes

- F19: machine administration cards state whether a machine is available for new assignments, in use by a specific load, or unavailable. Edit forms explain ID and capacity effects. Existing in-use restrictions are now checked against the authoritative current machine/load map before rename or availability changes; assignments and business records are not rewritten.
- F23: service lists and edit forms summarize the actual configured enabled state, service/add-on level, workflow, supply selection, linked paid serving category, timing, and price. Existing configuration controls, edit authorization, audit, and save behavior remain the source of truth.
- Machine edit/add/out-of-service and machine-attention dialogs use shared G01 variants with explicit field labels and consistent Cancel/Save/Mark unavailable actions.
- Added focused synthetic administration assertions to `tests/uxm-g04-daily-ops.spec.mjs`.

## Verification

- Focused synthetic browser run, authentication disabled: **9/9 passed**, `artifacts/tablet-ux/host-side-runs/20261226T213808Z-75064-daily-focused/`.
- Focused synthetic browser run, authentication enabled: **9/9 passed**, `artifacts/tablet-ux/host-side-runs/20261226T213824Z-75174-daily-focused/`.
- One worker, managed Chrome, port 4176. No DEV publication occurred for this subgroup.

## Remaining work and status

- G04-C implementation and focused/cumulative automation are complete in both auth modes. Consolidated physical acceptance is still deferred, **NOT TESTED**.
- G04-A and G04-B are independently checkpointed. G04-D remains in progress.
- Physical acceptance for the remaining G02 refinements, G03, and G04 is owner-authorized for one consolidated session, deferred and **not passed**. G05 remains gated on that session.
- Candidate `.31` version/cache markers are being prepared for the consolidated candidate; no publication has occurred.

## Preservation note

Unrelated modified/untracked historical image evidence remains untouched and unstaged. Only the G04-C source, focused regression, plan/status/acceptance documentation, and this checkpoint belong to this subgroup.
