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
