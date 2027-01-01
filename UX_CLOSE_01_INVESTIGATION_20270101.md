# UX-CLOSE-01 — Transaction Details Close investigation

**Date:** 2027-01-01

**Baseline:** canonical DEV `v16.5.13-dev.2.2.33`

**Application source:** `5353420361d2a2934fec2541ce6cc68307a2a7ba`

**DEV tip at owner acceptance:** `6d55423424962b7facb4b9f2c730c045f1dc5ead`

## Owner-provided acceptance

The owner reported the consolidated physical session as **17 Passed, 0 Failed, 0 Blocked, 0 Untested**. Test 3, “G02-02 collapsed free extras preserve values,” remains **Passed**. Its exact comment was: “Expected passed but transaction details close button doesnt work”. This note is tracked separately and does not alter Test 3's result. The full verbatim result is preserved in `UX_MODAL_33_PHYSICAL_ACCEPTANCE_RESULTS_2027-01-01.md` in the original LND checkout.

## Investigation and evidence

- Reviewed the accepted `.33` Transaction Details flow and the shared modal stack. `showTransactionDetails` binds the `#txnDetailClose` button to `closeModal()`; shared close behavior intentionally restores a parent dialog when one exists.
- Added a synthetic browser regression that closes the consumables dialog, verifies it leaves no modal parent, then opens and closes a saved synthetic transaction three times at 1280×800 and 390×844. It verifies the list returns, modal stack is empty, and serialized transaction state is unchanged after each close.
- Focused regression passed **1/1**. The complete modal-foundation browser suite passed **12/12** with authentication disabled and **12/12** with authentication enabled. Evidence: `artifacts/tablet-ux/host-side-runs/20270101T094219Z-68246-ux-close-focused/`, `20270101T094541Z-68516-modal-focused/`, and `20270101T094602Z-68653-modal-focused/`.
- The new fixture and these checks did not reproduce a non-closing button. Existing nested-dialog tests also passed, so the evidence does not support a global modal-close regression.

## Disposition

No application correction is made without a reproducible failure. The physical report remains open as **UX-CLOSE-01 — reported, not reproduced**, and blocks a claim that the reported symptom is fixed. The DEV `.33` application version, source, deployment, and original 17/17 owner acceptance remain unchanged. No `.34` candidate or publication was created.

To continue, capture the exact on-device sequence that opens Transaction Details from the Test 3 order, whether the Close tap leaves Transaction Details visible or reveals another dialog, and whether this occurs after one tap or repeated taps. A short screen recording or the exact transaction/order actions would distinguish a touch-hit-target issue from an unexpected parent-dialog restoration.

## G05 and Stable release readiness

The owner-provided `.33` 17/17 physical result is preserved as accepted evidence, including G02 refinements, G03, G04, SHOP-01, and the listed cumulative behavior. G05 traceability remains linked to the source/version, prior cumulative regression evidence, and this final physical result. The UX-CLOSE-01 exception is separate and unresolved; no acceptance result is reclassified.

Stable promotion is **NO-GO** pending disposition of UX-CLOSE-01, the normal release-specific owner approval, and the required fresh verified off-device backup and release safeguards. The narrow shop candidate `.2` remains an independent fallback. No Stable or Production deployment occurred.

## 2027-01-01 owner reproduction and correction addendum

The owner supplied the direct Full Service confirmation sequence and reproduced the defect without opening or changing the Consumables dialog. This supersedes the earlier “not reproduced” disposition above. The original 17/17 physical acceptance remains unchanged; Test 3 remains Passed with its original comment. UX-CLOSE-01 is a separate finding.

### Root cause

On the accepted .33 source, `showTransactionDetails()` inserted the Details markup and only assigned `#txnDetailClose.onclick` after building optional transaction actions. That action path calls `bagItem()`, which unconditionally read `state.inventory.items`. The approved v2 acceptance backup stores inventory in `state.inventory.products` and has no legacy `items` array. The resulting `TypeError` interrupted the renderer before the Close handler was attached. The dialog was therefore visible and `modalStack` was empty, but Close did nothing. This was not caused by a stale parent modal, an overlay, or the order’s consumable selection. The earlier synthetic test used legacy-shaped inventory and did not exercise the failing state.

### Correction and regression

The candidate now makes the legacy bag lookup tolerate an absent legacy array and binds the Details Close action immediately after the modal markup is inserted, before optional actions are assembled. Existing legacy inventory behavior is unchanged. No service, payment, inventory-consumption, pricing, authentication, or transaction data semantics were changed.

The direct-flow regression restores the approved synthetic v2 fixture, creates a customer and a Standard Full Service order with default shop consumables untouched, confirms it unpaid, closes Details immediately, navigates away/back, then opens and closes it again from Transactions. It checks the handler exists, the modal stack returns to zero, and transaction/inventory state is unchanged by Details open/close. The prior three-repeat narrow/wide test remains.

- Focused UX-CLOSE-01 tests: **2/2 passed** with authentication disabled and **2/2 passed** with authentication enabled.
- Fresh auth-disabled cumulative: **231 passed, 20 configuration-specific skipped, 0 failed**.
- Fresh auth-enabled cumulative: **250 passed, 1 configuration-specific skipped, 0 failed**.
- Evidence: `artifacts/tablet-ux/host-side-runs/20270101T101232Z-71498-ux-close-focused/`, `.../20270101T101331Z-71679-full/`, `.../20270101T102431Z-75444-ux-close-focused/`, and `.../20270101T102443Z-75521-auth-enabled/`.

The corrected local candidate is `.34`, with enhanced authentication still disabled. Canonical DEV publication and hosted postchecks remain pending at this checkpoint. A focused physical retest is required for the direct confirmation and later list-return paths at the Fold layouts; the prior 17 physical results are retained without repetition. Stable promotion remains **NO-GO** pending separate release approval and backup/release safeguards. No Stable or Production action occurred.
