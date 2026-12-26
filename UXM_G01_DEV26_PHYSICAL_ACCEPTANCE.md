# UXM-G01 DEV `.26` physical retest

Candidate: `v16.5.13-dev.2.2.26` (authentication disabled). Review page: `https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html` after publication. This is a focused G01 interaction check; do not create business orders or change Production data.

Use the normal hosted DEV workflow on the tablet or phone. No USB, ADB, Mac connection, storage clearing, or PWA removal is needed. If DEV is already installed, open its existing page and reload normally to receive the new service-worker version. Report any failure and stop that check.

## Checklist

1. **Version (G01-01):** open the review page and confirm it visibly identifies `v16.5.13-dev.2.2.26` from the candidate release configuration.
2. **Actions (G01-02):** open Compact, Form, Operational, and Preview. Confirm secondary and primary actions are grouped together at the right on a wide viewport, in secondary-before-primary order, with consistent gaps and usable touch targets. Narrow the viewport or rotate to portrait and confirm the actions adapt without clipping or horizontal page scrolling.
3. **Focused input (G01-03):** open Form. Focus and type in the field with the on-screen keyboard open. Confirm the full input border and focus indicator remain visible at both horizontal edges. Check portrait and landscape if practical; dismissing the keyboard must preserve the entered text.
4. **Adaptive Preview (G01-04):** on a wide viewport open Preview. Confirm long document content is on the left and its actions are on the right; scroll the long content and verify actions remain reachable. In a narrow viewport confirm the content and actions stack without horizontal overflow.
5. **Nested lifecycle (G01-05):** open the nested example, type into the parent field, enter the child, then use Back. Confirm the parent value is retained. Test parent Close; reopen the parent and repeat, then test Done. Repeat child/Back several times. Confirm parent actions still respond, each runs once, and no dim overlay or invisible blocker remains.
6. **Repeat and navigation:** open and close each variant repeatedly. Check keyboard focus remains visible, Escape closes only when supported, and Android Back returns from the child to the parent before dismissing the parent.

Reply with PASS/FAIL for each numbered item and note device/orientation. G01 physical acceptance remains open until the owner’s result is recorded; G02 must not start before the applicable acceptance gate passes.
