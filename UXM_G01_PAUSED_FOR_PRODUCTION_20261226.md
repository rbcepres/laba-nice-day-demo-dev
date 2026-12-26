# UXM-G01 pause handover — Production priority (2026-12-26)

## Disposition

UX-MODAL-01 is paused by owner direction while Production release `v16.5.13-auth-deferred.2` is prioritized. Do not start G02, publish another modal DEV candidate, or merge unfinished G01 work into the Production candidate. G01 physical acceptance remains open. The hosted `.25` review page remains the last published G01 review candidate; the fixes listed below are local, unverified work only.

## Preserved G01 state

- Worktree: `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`
- Branch: `feature/ux-modal-g01-dev24`
- Git common directory: `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`
- Committed base before this pause note: `09719f7f965f57c75183514491e9b08f07f5f077`
- Published `.25` application source: `c042757532a6ba0ea806b910ff5bf38fac45794a`; Pages run `51884160111` succeeded. No `.26` or later modal candidate was published.
- Prior committed recovery bundle: `/Users/rcepres/LND/recovery/lnd-ux-modal-g01-dev25-final-20261226.bundle`, SHA-256 `d0d644a877f011fc7ebbf2ef55624b16b9d0941d3c9048673e79015f69bf2e0a`; it restores the pre-WIP commit above. Current uncommitted work is not in that bundle.

## Owner findings and local WIP

- **G01-01 version visibility:** local review-page markup displays `LND_RELEASE_CONFIG.candidateId`. WIP URLs request `.26`, but local `release-config.js` is still `.25`; this mismatch makes the page unfit to publish until resolved and tested. No version labels were added to Production dialogs.
- **G01-02 actions:** local shared CSS groups footer actions at the right, preserving their DOM order (secondary before primary). No variant regression has been run.
- **G01-03 focused input clipping:** local input sizing and content padding safeguards were added. The physical clipping has not been reproduced or verified across the requested viewports and keyboard states.
- **G01-04 preview layout:** the shared preview foundation locally places long preview content on the left and controls/actions on the right for marked or long content, with a stacked narrow-screen layout. Existing receipt markup, receipt content and printing behavior were not changed. Track the same left-preview/right-actions layout for G04-B/F24; it remains deferred.
- **G01-05 nested lifecycle:** investigation identified a defect in the G01 review fixture: parent restoration serialized with `innerHTML` discarded direct event listeners. The existing app modal stack uses a `DocumentFragment` to preserve parent nodes. The local review fixture now preserves the original nodes and promise resolver, but targeted regression proving actual Close/Done execution after restoration has not yet been added or run. No current evidence establishes this as a Production app defect.

### Exact working-tree state at pause

Uncommitted source files, all local and unverified:

- `ux-modal-foundation.css`
- `ux-modal-foundation.js`
- `ux-modal-g01-review.html`

Preserved generated or untracked evidence (not staged or deleted):

- Modified: `artifacts/auth-ux-01/phone-inline-pin-error.png`, `artifacts/auth-ux-01/tablet-inline-pin-error.png`.
- Modified: `artifacts/tablet-ux/after/phone-390x844.png`, `tablet-landscape-1024x768.png`, `tablet-landscape-1180x800.png`, `tablet-landscape-1280x800.png`, `tablet-portrait-800x1280.png`.
- Modified: `artifacts/tablet-ux/pages/customers-landscape-1280x800.png`, `dashboard-landscape-1280x800.png`, `inventory-landscape-1280x800.png`, `settings-landscape-1280x800.png`, `transactions-landscape-1280x800.png`.
- Modified: `artifacts/tablet-ux/v16.5.10-dev.2.2.19/label-preview-two-column-1097x450.png`, `receipt-preview-single-column-800x1280.png`, `receipt-preview-two-column-1097x450.png`, `receipt-preview-two-column-1097x634.png`, `regular-chrome-landscape-1097x450.png`, `regular-chrome-landscape-1097x634.png`.
- Untracked evidence directories: `artifacts/auth-integration-visual/`, `artifacts/tablet-ux/v16.5.12-dev.2.2.35/`, `artifacts/tablet-ux/v16.5.13-dev.2.2.15/`.

No G01 test was run against this WIP, no correction was published, and the `.25` findings remain open. Resume only after the owner-directed Production work is complete and the finalized Production baseline has been reconciled into this branch. Then resolve the `.26` version mismatch, add targeted G01-05 coverage, verify both authentication configurations, complete the focused responsive checks, and retain the required physical G01 acceptance gate before G02.
