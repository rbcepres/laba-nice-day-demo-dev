# UX-MODAL-01 G01 — DEV .24 physical acceptance

Candidate: `v16.5.13-dev.2.2.24` (shared-modal foundation; auth activation disabled). Hosted DEV URL: `https://rbcepres.github.io/laba-nice-day-demo-dev/`; review page: `https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html`.

This is a synthetic, unlinked review page using the actual shared G01 foundation. It does not create or change shop business records. Do not clear browser storage or remove the installed DEV PWA. A normal network connection is needed to load the new hosted page; then test the behaviors below.

## Steps

1. Open the DEV review page. Confirm the heading says “UX-MODAL-01 · G01 physical review” and the version is `.24` in the app header if you also open the main DEV app.
2. Tap **Open Compact example**. Check the dialog is compact, the title and **Close**/**Done** actions are readable and reachable. Close it with **Done**.
3. Tap **Open Form and keyboard example**. Confirm the note field receives focus. Type `Synthetic note`; check it remains visible. Open and close the on-screen keyboard and rotate portrait/landscape. The note and actions should remain available. Close with **Close**.
4. Tap **Open long Operational example**. Swipe inside the dialog content. The text should scroll inside the dialog while actions remain reachable. Check both portrait and landscape, including a short-height landscape view. There should be no sideways page scrolling or clipped actions.
5. Tap **Open Preview example**. Confirm the preview title, content and close actions remain visible and appropriately sized.
6. Tap **Open nested-dialog example**, then **Open a child dialog**. Tap **Back to parent**. The original parent should return. Press Android Back once: the parent should close safely and return to the review page.
7. Repeat a few open/close actions and use device rotation and Android Back. Confirm no stuck overlay, lost focus, unexpected page movement or lost parent state.
8. Optionally open the main DEV app and confirm it still reports `.24`; do not place a business order for this G01 review.

## Record

Report PASS/FAIL for: compact layout and actions; form focus/keyboard/value retention; long-content scrolling and persistent actions; preview layout; nested parent restoration; Android Back; portrait/landscape/short-height layout; repeat open/close stability. For a failure, include device/browser, orientation, step, and what moved, disappeared or stopped responding. Do not include credentials or real customer/business data.

G01 physical acceptance is required before G02 begins. Browser tests and screenshots are not a substitute for this device check.
