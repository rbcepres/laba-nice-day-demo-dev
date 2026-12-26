# UX-MODAL-01 G04-B checkpoint — 2026-12-27

## Recovery identity

- Worktree: `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`
- Branch: `feature/ux-modal-g01-dev24`
- G04-C checkpoint: `97a1f617e3d28feeff279bf7d8a869f5708cd283` (parent is the G04-A checkpoint `ac6e2127c0d5d13ece981544bf49b97bece6d5a4`)
- Published `.30` app ancestor: `39e922ce7ff24f09f03da4a66e871734b01506ce`
- Git common directory: `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`
- Stable Production `.3` remains unchanged.

## Scope and changes

- F24 receipt, load-label and browser document previews use the shared Preview variant. On a sufficiently wide actual modal, the independently scrollable preview stays on the left and transport/actions stay on the right. Narrow layouts stack the preview over persistent controls.
- The controls identify the saved order separately from the print operation and report the selected destination. A successful Bridge or Bluetooth write is described as acknowledged; the message explicitly says physical output was not confirmed.
- Existing receipt/label content models, browser route, Android Printer Bridge and Bluetooth transports, acknowledged-write calls, copy counts, payload encoding, MTU/chunking and printer protocol remain unchanged.
- Updated geometry tests check real preview/control positions, viewport visibility, hit testing after preview scroll, responsive layout and unchanged preview markup. Added synthetic Bridge-mock timing evidence.

## Focused verification

- Enabled-auth printing suite: **16/16 passed**, evidence `artifacts/tablet-ux/host-side-runs/20261226T213841Z-75287-printing-focused/`.
- Disabled-auth printing suite: **16/16 passed**, evidence `artifacts/tablet-ux/host-side-runs/20261226T214125Z-75641-printing-focused/`.
- Synthetic performance sample on `v16.5.13-dev.2.2.31`: receipt preview ready 26 ms; acknowledged receipt Bridge flow 94 ms; label preview ready 12 ms; acknowledged label Bridge flow 77 ms. Receipt and label mock request bodies were 10,672 and 252 base64 characters. This is a browser + Bridge test-double baseline, not physical printer timing.
- One worker, managed Chrome, project port 4176. No physical printer output was attempted. No DEV publication occurred.

## Remaining work and status

- G04-B is implemented; focused checks passed in both auth configurations. Cumulative both-mode verification remains pending.
- G04-A and G04-C are separately checkpointed. G04-D is a bounded F18 vocabulary review plus regression of customer, machine and service action labels; no unrelated dialogs or workflows were rewritten.
- Consolidated G02 refinement, G03 and G04 physical acceptance is deferred, **not tested/passed**. G05 remains gated.
- No Stable action occurred.

## Preservation note

No receipt/label payload or printer protocol changes were made. Unrelated historical screenshots and evidence files remain untouched and unstaged.
