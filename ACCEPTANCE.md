# LND Acceptance Record

## Current DEV release

- Published: v16.5.10-dev.2.2.19. Pages source commit `e96d0acdd9c521beba5e5078a33851707afbced4` on DEV `main`.
- GitHub Pages: `built` at 2026-12-14 22:50:36 UTC; build record `1465905398` matches the approved source commit.
- Live application: HTTP 200, version .19. Service-worker cache: `lnd-demo-dev-v16.5.10-dev.2.2.19`.
- DEV URL: https://rbcepres.github.io/laba-nice-day-demo-dev/.
- Immediate rollback baseline: .18 Pages source `75ef473f01aa5c0d2aef180b263fa02f5f13d5da`; application implementation `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b`. This commit remains an ancestor of .19 on remote main.
- Stable was not deployed or changed; live Stable remains v16.5.7.

## .19 pre-production correction — published; physical acceptance pending

- Candidate v16.5.10-dev.2.2.19 is published as described above; .18 remains the preserved rollback baseline.
- The existing .19 correction preserves side navigation and three-panel New Order in regular Chrome landscape at the 1097 CSS-pixel tablet width down to 450px available height. This explains the previously observed fallback when browser chrome reduced the viewport; `display-mode: standalone` remains determined by how Android launches the app and was not changed by these source updates.
- Landscape receipt and load-label print previews now use two columns: printer/status/settings and fixed print/dismiss actions on the left; an independently scrollable preview on the right. At 1097×634 the full synthetic receipt fits; at 1097×450 the preview scrolls while controls remain inside the modal. Portrait 800×1280 remains single-column.
- Targeted preview tests passed 3/3. The final one-worker Playwright suite passed **63/63 in 54.3 seconds**, retaining the prior 62 checks and adding the receipt/label preview layout/content checks. Synthetic records only; local port 4174. Screenshot evidence: `artifacts/tablet-ux/v16.5.10-dev.2.2.19/receipt-preview-two-column-1097x634.png`, `receipt-preview-two-column-1097x450.png`, `label-preview-two-column-1097x450.png`, and `receipt-preview-single-column-800x1280.png`. Full JSON: `artifacts/tablet-ux/v16.5.10-dev.2.2.19/playwright/playwright-results.json`.
- The source diff changes print-preview classes/CSS only; receipt text generation, load-label rendering, ESC/POS payload builders, cash calculations, and Printer Bridge calls were not changed. Preview DOM content was asserted unchanged across viewport changes. This is browser acceptance, not physical printer acceptance.
- Publication verification: remote DEV `main` equals `e96d0acdd9c521beba5e5078a33851707afbced4`; Pages build record `1465905398` is `built` for that commit. Live DEV returned HTTP 200, displayed version .19, and served `lnd-demo-dev-v16.5.10-dev.2.2.19` from `sw.js`.

## Receipt payment fields — current behavior inspected, no semantic change

- `Cash` is the payment method. Its displayed amount is the ledger payment amount applied to the balance (`payment.amount`), capped at the amount due.
- `Cash received` is the actual tender supplied (`payment.tendered`) and appears only when the stored tender/change pair passes validation. `Change` is `payment.change`. Missing values on older payment entries are left undisclosed; no tender amount is inferred.
- Exact tender: applied amount equals tender, change is zero. Excess cash tender: applied amount is capped at the balance due and the excess is shown as change. Partial cash tender, when partial payments are enabled: tender is applied, change is zero, and the remaining balance stays due. If partial payments are disabled, a new below-balance payment is rejected. Existing partial balances can still be settled.
- Receipt `AMOUNT PAID` currently uses the total of valid recorded payment entries (`recordedTotal`), not only the verified total. Thus a valid pending GCash entry is included in this label under current behavior. A missing legacy ledger produces no invented payment/tender fields. Label wording review remains explicitly deferred in the post-production roadmap.

## Automated evidence

- .17 consolidated Playwright: **55/55 passed**, one headless worker, synthetic data, dedicated port 4174; 42.5 seconds.
- Coverage retains the accepted .16 50-test set and adds phone sticky-navigation geometry, transaction action placement/details, emoji navigation, Settings category geometry, and Prewash migration coverage.
- Build/test artifact and screenshots: `artifacts/tablet-ux/v16.5.10-dev.2.2.17/`.
- Exact owner physical acceptance checklist: `OWNER_DEVICE_ACCEPTANCE.md`.

## Physical acceptance — pending owner evidence

| Gate | Status | Evidence required |
|---|---|---|
| Phone navigation sticky spacing | Pending | Owner phone scroll result |
| Tablet landscape Cards/List actions and details | Pending | Infinix tablet result |
| Landscape Settings category rail | Pending | Infinix tablet result |
| Amend Order remaining-stage and reason/PIN safeguard | Pending | Synthetic order result and audit check |
| Prewash PHP 100 × quantity, total, receipt itemization | Pending | Synthetic order and receipt-preview/print result |
| Mixed Cash + GCash receipt breakdown and totals | Pending | Synthetic mixed-payment receipt check in the consolidated owner checklist |
| .19 PWA launch, reduced-height layout and preview columns | Pending | Infinix XPAD 30 diagnostic and landscape/reduced-height observations |
| Offline operation and reload/reconnect | Pending physical verification | Installed shop tablet result |
| Printer Bridge, receipt, label, drawer, reconnect/reboot/offline print | Pending | Shop tablet and printer evidence |

Prior automated financial, restore, backup, responsive emulation, and upgrade/rollback tests are not being repeated manually here. Hardware commands and mocked Printer Bridge endpoints do not constitute physical printing acceptance.

Use the single current checklist in `OWNER_DEVICE_ACCEPTANCE.md`. It separates PWA/browser, workflow, mixed-payment receipt, and offline checks that need no printer from actual printing and drawer checks that require shop hardware.

## Release disposition

Gate 4 remains open until owner results are received. Feature development is frozen pending physical acceptance. Stable promotion remains a separate owner-approved gate; no production deployment is authorized by this record.


## .17 physical review findings and .18 retest

Owner physical review was on Infinix XPAD 30, landscape CSS viewport 1097×634 at DPR 1.75. Confirmed .17 passes retained: phone navigation, navigation emoji, Settings category rail, transaction detail access, view preference persistence, and tested payment workflows. Cards/List presentation and transaction action sizing require correction. Prewash post-creation add-on behavior passed; New Order selection was missing. Native keyboard limitation is documented as device-level by owner; no custom keypad/redesign in .18. Amend Order, physical offline, and printer/drawer remain unconfirmed.

Candidate .18 corrects Cards/List geometry, transaction detail Close control and payment status colors; adds New Order Prewash with load association and receipt snapshot. Targeted suite passed 5/5. The retained 55-test suite plus five new checks passed 60/60. No owner physical acceptance is inferred from browser tests.


## .18 published candidate automated evidence

- Consolidated Playwright: **60/60 passed** in 48.1 seconds, one headless Chromium worker, synthetic records, isolated port 4174. This retains all 55 accepted .17 checks plus five .18 geometry/modal/payment/Prewash checks.
- Targeted .18 run: 5/5 passed.
- Candidate source commit: `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b`. Version/cache: `v16.5.10-dev.2.2.18` / `lnd-demo-dev-v16.5.10-dev.2.2.18`.
- Screenshots and final JSON results: `artifacts/tablet-ux/v16.5.10-dev.2.2.18/`. Screenshots: `cards-single-1097x634.png`, `cards-multiple-incomplete-row-1097x634.png`, `list-populated-1097x634.png`, `transaction-details-close-1097x634.png`, `new-order-prewash-selected-1097x634.png`.
- The regression verified single/multiple/incomplete-row card geometry; six aligned list columns and no overlap; phone page width; normal Close geometry; text/color payment states; Prewash configured price, quantity, load association, total, receipt preview and offline reload persistence.
- DEV publication is verified. Owner physical retest remains pending; browser tests do not establish actual tablet keyboard, offline hardware, printing, or drawer acceptance. .17 remains the immediate rollback baseline.


## .19 physical diagnostic finding and local correction

Owner diagnostic on the Infinix XPAD 30 reports PWA standalone = No. Chrome tabs/address bar are visible. Preserve local records; do not uninstall, clear site data, reset storage, or reinstall as the first recovery step.

Source comparison found no install configuration regression: the manifest (start_url: ./, scope: ./, display: standalone) has the same SHA-256 at the .14 physical-layout baseline, .17 and .18. The service-worker registration block also matches byte-for-byte; .18's service-worker change is only its versioned cache key. The evidence does not identify why Android/Chrome opened a browser tab. A standard Chrome URL launch is not standalone; the existing installed app icon should be used to test installed mode.

The layout regression is explained by the shared min-height:600px condition on the landscape rail, three-panel New Order CSS and JavaScript mode switch. Chrome's browser controls reduce available CSS viewport height; below 600px, all three revert together, causing cramped horizontal navigation, two-panel order entry, and the checkout dock portal.

The local .19 correction removes the height gate while retaining compact short-height styling. On the 1097px target it keeps navigation accessible and three panels at heights 450, 500, 599, 600 and 634. No storage or financial changes were made.

- .19 full Playwright regression: 62/62 passed in 51.4 seconds, one headless worker, synthetic data, dedicated port 4174. Includes the retained 60 checks and two targeted PWA/reduced-height checks.
- Evidence: artifacts/tablet-ux/v16.5.10-dev.2.2.19/, including regular-Chrome screenshots at 1097x450 and 1097x634 and final JSON results.
- Initial .19 reduced-height regression was 62/62 before the receipt/label preview layout was added. The final .19 suite is 63/63 and publication is recorded at the top of this file. Physical launcher-mode and reduced-height device retests remain pending; Stable was not deployed.
