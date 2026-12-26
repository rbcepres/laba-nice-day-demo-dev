# UX-MODAL-01 G04-A checkpoint — 2026-12-27

## Recovery identity

- Worktree: `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`
- Branch: `feature/ux-modal-g01-dev24`
- Starting base: documentation follow-up `129dedd22f6ac85c1a9029811110e6408f927927`; published `.30` application ancestor `39e922ce7ff24f09f03da4a66e871734b01506ce`
- Git common directory: `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`
- Stable Production remains `v16.5.13-auth-deferred.3`; untouched.

## Scope and changes

- F13: add-on rows state whether a service add-on is unconfigured, disabled, unavailable for bulk order mode, awaiting eligible loads, ineligible for the selected service progress, or available. Unavailable rows do not show active quantity controls. Existing eligibility and pricing functions remain authoritative.
- F22: Add Customer and Edit Customer use the accepted G01 form foundation. Required name/contact and optional saved address are labeled. Edit fields are prefilled. Existing duplicate checks, role checks, attendant identity-change approval, audit events, saves and customer associations remain in the existing business handlers.
- Added `tests/uxm-g04-daily-ops.spec.mjs` and a `daily-focused` runner mode. Existing customer regression is included in the focused run.

## Verification

- Synthetic focused run, authentication disabled: **7/7 passed**, evidence `artifacts/tablet-ux/host-side-runs/20261226T211934Z-72804-daily-focused/`.
- Synthetic focused run, authentication enabled: **7/7 passed**, evidence `artifacts/tablet-ux/host-side-runs/20261226T211946Z-72897-daily-focused/`.
- One worker, managed Chrome, project port 4176. No DEV publication occurred for G04-A.
- The earlier failed F13 run was a test fixture assignment error and is retained in `20261226T211819Z-72513-daily-focused/`; the corrected fixture passed in both configurations.

## Remaining work and status

- G04-A is implemented; focused and cumulative regression passed in both auth modes. Consolidated physical acceptance is still deferred, **NOT TESTED**.
- G04-B (F24 printing), G04-C (F19/F23 and remaining applicable administration), and G04-D (F18 and bounded consistency sweep) remain in progress/not started as recorded in the plan.
- Owner-authorized consolidated physical acceptance for outstanding G02 refinements, G03 and G04 is deferred, **not passed**. G05 remains gated on that session.
- No candidate version or publication marker has been changed. Consolidated DEV publication remains after all applicable automated safeguards.

## Preservation note

The existing unrelated image/evidence modifications and untracked artifact directories in this worktree were left untouched and unstaged. The G04-A source changes are limited to `index.html`, `v24.js`, the focused Playwright test and runner mode, plus this documentation and plan status.
