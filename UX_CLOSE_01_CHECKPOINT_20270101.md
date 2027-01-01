# UX-CLOSE-01 correction checkpoint — 2027-01-01

## Scope and preserved acceptance

This correction addresses only the separately reported Transaction Details Close failure. The owner’s DEV `.33` physical result remains exactly **17 Passed, 0 Failed, 0 Blocked, 0 Untested**. Test 3 stays Passed; its comment about the Details Close button is retained verbatim in `UX_MODAL_33_PHYSICAL_ACCEPTANCE_RESULTS_2027-01-01.md`. The narrow shop `.2` fallback remains preserved. No Stable or Production change was made.

## Reproduction and root cause

The synthetic browser reproduction restored the owner-approved v2 inventory fixture, selected a customer, added Standard Full Service with the default shop consumables untouched, confirmed the order unpaid, and opened Transaction Details immediately from the new transaction. It then navigated away/back and opened the same details again from Transactions.

In this restored state `state.inventory.items` is absent; the accepted inventory model stores products in `state.inventory.products` and `state.inventoryCore`. `showTransactionDetails()` built optional actions before assigning the Close handler. The “Use Laundry Bag” action called `bagItem()`, which assumed the legacy `items` array and threw `TypeError: Cannot read properties of undefined (reading 'find')`. That interrupted the renderer after inserting the details markup and before binding Close. `modalStack` was empty. No parent modal or overlay state caused the failure. The earlier test passed because its state-injected order used the legacy inventory shape.

## Correction

- Guard `bagItem()` when the legacy `state.inventory.items` array is absent.
- Bind the Close handler immediately after inserting the Details markup, before building optional actions.
- Preserve the existing legacy item behavior. No pricing, payment, stock consumption, transaction, authentication, or schema behavior was changed.

## Verification

- Focused UX-CLOSE-01: **2/2 pass** in auth-disabled and **2/2 pass** in auth-enabled mode (direct flow plus repeated narrow/wide open-close check).
- Fresh auth-disabled cumulative browser regression: **231 passed, 20 configuration-specific skips, 0 failed**.
- Fresh auth-enabled cumulative browser regression: **250 passed, 1 configuration-specific skip, 0 failed**.
- Standalone checklist JavaScript syntax passed. Managed Chrome checklist test passed: all 3 static scenarios present, 4 mutually exclusive radio states per scenario, progress updates, TXT export content, no external requests, and state resets after reload (no autosave).
- Evidence directories: `artifacts/tablet-ux/host-side-runs/20270101T101232Z-71498-ux-close-focused/`, `20270101T101331Z-71679-full/`, `20270101T102431Z-75444-ux-close-focused/`, `20270101T102443Z-75521-auth-enabled/`, `20270101T103400Z-77277-ux-close-focused/`.

## Candidate and next gate

Candidate version is `v16.5.13-dev.2.2.34`; enhanced authentication remains disabled. Source changes are local and not yet published. The focused physical retest is `UX_CLOSE_01_PHYSICAL_RETEST.html`; only the direct confirmation, later transaction-list return, and repeat cycles at Fold closed/unfolded are requested. Prior `.33` acceptance remains accepted and does not need to be repeated. Canonical DEV publication requires the normal security review, guarded fast-forward publication, and hosted source/version/service-worker/offline checks. Stable promotion remains NO-GO and requires separate approval and release safeguards.

## Preservation state at checkpoint

- Worktree: `/Users/rcepres/LND/worktrees/lnd-ux-close-01`
- Branch: `investigation/ux-close-01-20270101`
- Git common directory: `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`
- Base accepted DEV tip: `6d55423424962b7facb4b9f2c730c045f1dc5ead`
- Current recorded commit before this correction is committed: `77ee555e6d0af75ba0d82f3094812e0d8f952b28`
- The test runs changed/generated unrelated visual artifacts in this worktree. They are preserved and excluded from staging. No cleanup was performed.

PROJECT-SCOPE-01 applies. No task-specific cross-project override.
