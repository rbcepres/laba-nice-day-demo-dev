# UX-MODAL-01 G01 — DEV .25 physical acceptance

Candidate: `v16.5.13-dev.2.2.25` (G01 shared modal foundation, based on accepted .23, authentication activation disabled). Hosted DEV: https://rbcepres.github.io/laba-nice-day-demo-dev/ . Review page: https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html

The review page uses synthetic examples and does not create or edit shop orders. Do not clear browser storage or remove the installed DEV PWA. No USB, ADB, Mac connection, storage clearing or PWA removal is needed. Open the review page over the normal DEV network connection.

## Physical check

1. Open the review page. Confirm the heading reads “UX-MODAL-01 · G01 physical review.” Open the main DEV app in another tab if convenient and confirm it says `.25`.
2. Tap **Open Compact example**. Check the title, content and **Done** action fit and are easy to tap. Tap **Done**.
3. Tap **Open Form and keyboard example**. Type `Synthetic note`. Open and close the Android keyboard, then rotate portrait to landscape and back. Confirm the text remains and the active field and actions stay reachable. Tap **Close**.
4. Tap **Open long Operational example**. Swipe within its content. Confirm the content scrolls and the bottom actions stay reachable. Check portrait, tablet landscape and a short-height landscape view. Confirm there is no sideways page movement or clipped action.
5. Tap **Open Preview example**. Check the preview content and close action fit the available screen and remain readable.
6. Tap **Open nested-dialog example**, then **Open a child dialog**. Tap **Back to parent**. Confirm the parent and its selections return. Press Android Back once; the parent should close and return to the review page.
7. Reopen and close examples several times. Confirm no stuck overlay, lost focus, unwanted page movement or missing action after rotation.

## Report

Reply PASS/FAIL for: compact actions; form focus and typed-value retention; keyboard and rotation; operational scrolling and footer actions; preview; nested parent restoration; Android Back; repeat open/close. For a failure, give device model, orientation, step and what became hidden or unresponsive. Do not send credentials, customer details or business records.

This is G01 physical acceptance only. Browser tests and screenshots do not replace it. G02 stays gated until this check is accepted.
