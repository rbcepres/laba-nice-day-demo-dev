# DEV .28 G01-04 Fold preview retest — owner accepted

Open the [hosted G01 review page](https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html) and confirm it shows `v16.5.13-dev.2.2.28`. Use the existing DEV browser or PWA on the Fold 7.

1. Fold the device and open **Preview** on the cover screen. Confirm **Close** and **Done** are visible immediately below the preview. Scroll the document to the middle and end. Confirm the buttons stay in place and tap one to dismiss.
2. Reopen Preview and unfold the device. When the modal has room for both columns, confirm the document is on the left and the buttons are on the right. Scroll the document and tap a button without scrolling back to the top.
3. Rotate with the preview open, then refold. Confirm the layout responds to the available width, with no blank column, clipping, horizontal overflow or action buttons outside the visible modal. Try both app column settings.

## Owner result — 2026-12-26

The owner completed all five focused preview scenarios on DEV `.28` and reported **PASS**:

- Fold closed.
- Fold unfolded portrait.
- Fold unfolded landscape.
- Live fold/unfold and rotation transitions.
- Both application column preferences.

Carry forward the six previously accepted G01 results: version visibility, grouped actions, focused-input visibility, nested dialog actions, repeated interaction stability, and Operational dialog behavior. Overall G01 physical acceptance is **7/7 PASS**. This is owner-reported physical acceptance; browser screenshots remain synthetic and are not substitutes for the physical result.

G01 is closed for its accepted scope. Preserve application source commit `86648450e9d0e61e3f169c93dada0ce053edad5f`, DEV `.28` publication identity and the owner-provided results above. G02 is authorized and may proceed from this checkpoint. G03 remains gated on G02 owner acceptance.

## Why .27 missed the failure

The normal review button repeated an opening document wrapper along with the preview text, leaving nested tags unclosed. The browser placed the footer inside the scrolling preview. The old regression opened a separate dialog with balanced markup and forced widths, bypassing the actual review button. The 760 CSS pixel cutoff also prevented the split on an unfolded-sized modal that had space for both panes.

The new regression reproduced both failures using the actual review button before any application correction. .28 renders balanced markup, uses explicit grid tracks for scroll content and controls, and bounds the overlay to the visible viewport. The split uses the modal's inner width and budgets 360 CSS px for the document, 210 for actions and 18 for the gap. The isolated review page has no dependency on the app's layout preference. Receipt layout parity remains under G04-B/F24.

Browser coverage uses representative mobile CSS viewports rather than physical Fold measurements. It tests DPR 3, folded and unfolded portrait and landscape sizes, a reduced visual viewport and resize while open. It measures button rectangles and hit targets at the top, middle and bottom of the document and taps both actions. The failed baseline screenshots and geometry are in `artifacts/tablet-ux/host-side-runs/20261226T090435Z-5007-modal-focused/`.
