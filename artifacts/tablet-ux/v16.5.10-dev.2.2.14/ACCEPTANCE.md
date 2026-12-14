# LND DEV .14 — physical responsive-layout correction

## Status

- Candidate: `v16.5.10-dev.2.2.14`, based on published DEV `.13` commit `262720cc1bc2352d2aac6d8cfb41cd463ffc833c`.
- Service-worker cache: `lnd-demo-dev-v16.5.10-dev.2.2.14`.
- Published to DEV on 2026-12-14 from commit `677519016eb2198a6f48de58a02434ea9d2a9f9b`; GitHub Pages reports `built`. Gate 4 remains open pending owner physical acceptance.
- `.13` remains the rollback baseline. No Stable, Printer Bridge, business-data, or GuestPix changes were made.

## Finding and correction

Physical acceptance on the Infinix reported a CSS viewport of `1097 × 634`, screen `1098 × 686`, DPR `1.75`, landscape-primary, standalone PWA. The floating keyboard did not resize the visual viewport; the full keyboard reduced its visible height by `408px`, to about `226px`.

On `.13`, the landscape navigation and page styles required at least `996px × 650px`, while New Order's three-panel layout required `1120px × 650px`. The measured tablet therefore received horizontal navigation, two panels, and the full-width checkout dock.

`.14` uses a `1024px × 600px` landscape threshold. At short landscape heights it compacts the header and side rail, service cards, panel spacing, customer fields, and payment controls. New Order places Customer & Service, Items & Charges, and Payment in three columns; Total and Confirm Order remain in the payment panel and the full-width dock is not portaled in that mode. Ordinary content can extend naturally for larger orders.

Keyboard focus is tracked independently of visual-viewport resizing. The compact landscape mode does not change when the keyboard appears. A reduced visual viewport constrains the payment panel while retaining all three layout columns; focused fields are scrolled into view. The payment amount uses the native keyboard's `Done` hint and blurs on Enter. Portrait and phone layouts retain their existing mode.

The same compact landscape page breakpoint is applied to Dashboard, Transactions, Customers, Operations, Settings, Inventory, and Audit Log. Existing capabilities, permissions, financial semantics, payment options, and data structures are unchanged.

## Automated evidence

- Final consolidated regression: **34/34 passed** in `25.9s`.
- One headless Chromium worker, dedicated local port `4174`, isolated browser contexts, synthetic data.
- Breakdown: 19 recovered core acceptance tests, 10 existing tablet tests, 2 responsive-page/diagnostic tests, and 3 responsive-correction tests.
- Geometry assertions cover `1097×634`, `1024×600`, `1180×800`, and `1280×800`; portrait `800×1280` and phone `390×844` remain covered.
- Keyboard test keeps CSS viewport at `1097×634` and simulates visual viewport height `226`; it checks focus, action bounds, unchanged three-panel mode, and recovery after dismissal.
- Regression verifies panel geometry, ordering, non-overlap, in-panel checkout, and no horizontal document overflow.
- Screenshots: `before/new-order-1097x634.png`, `after/new-order-1097x634.png`, plus candidate landscape page screenshots in `pages/`.
- Physical Android keyboard behavior is not established by browser emulation and remains owner acceptance.

## Numeric keypad assessment

A custom compact keypad could recover screen area during full-keyboard payment entry, but the `.14` native `Done` action and corrected compact payment panel have not yet been tested on the tablet. Defer keypad implementation until that physical retest shows a remaining counter-workflow problem. No custom keypad was added.

## Owner acceptance still required

After `.14` is approved and published to DEV, repeat New Order at the tablet's standalone `1097×634` viewport. Verify side navigation, all three panels, common-order controls, and Confirm Order without page scrolling; test both floating and full keyboards, payment-field visibility, and return to the normal layout after dismissal. Check the previously optimized screens in landscape, then rotate to portrait and confirm phone layouts remain usable. Record screenshots and the app/cache versions. Keep physical Printer Bridge acceptance separate and pending; this correction does not change it.
