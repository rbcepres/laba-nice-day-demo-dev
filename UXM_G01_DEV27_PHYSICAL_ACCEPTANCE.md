# UXM-G01 `.27` focused physical retest

Candidate: `v16.5.13-dev.2.2.27` (enhanced authentication disabled). Review page: <https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html> after publication. The page uses synthetic preview text and does not read or change shop records.

Use the normal hosted DEV workflow. No USB, ADB, Mac connection, storage clearing, or PWA removal is required. If DEV is installed, reload normally. Do not create business orders or change Production data.

## G01-04 retest

1. Confirm the page shows `v16.5.13-dev.2.2.27`.
2. On the same device and cover screen that exposed the defect, open Preview with the two-column application preference enabled. Confirm the preview is a single column when the modal itself is too narrow: no empty right-hand column, preview text uses the available width, and Close/Done stay visible and tappable while the preview scrolls.
3. Change the application column preference to single-column and repeat. The modal result should remain based on the actual modal width.
4. If practical, repeat with the Fold unfolded in portrait and landscape, first with each application column preference. Whenever the modal is wide enough, confirm long preview content is on the left and action controls are on the right. Scroll the preview to the top and bottom; controls must remain visible, accessible, and separate from preview scrolling.
5. Rotate between a narrow and wide layout while the Preview is open. Confirm it reflows without an empty column, lost actions, clipped content, or horizontal page scrolling.

Report PASS/FAIL for each step, device state (folded/unfolded), orientation, and application column preference. G01 remains open and G02 remains gated until this retest passes.

## Preserved `.26` acceptance

The owner reported PASS on `.26` for visible version, grouped actions, focused input visibility, nested dialog actions, repeated interaction stability, and Operational dialog regression. Those six results remain recorded and are not repeated here. Only G01-04 failed and is the focus of this retest.
