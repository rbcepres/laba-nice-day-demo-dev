# LND Acceptance Record

## Current DEV release

- Published: v16.5.10-dev.2.2.18. Pages source commit `75ef473f01aa5c0d2aef180b263fa02f5f13d5da` on DEV `main`.
- GitHub Pages: `built` at 2026-12-14 15:52 UTC; build record commit matches the published source commit.
- Live application: HTTP 200, version .18. Service-worker cache: `lnd-demo-dev-v16.5.10-dev.2.2.18`.
- Immediate rollback baseline: published .17 source `808375e80c39f5bebb954043cf87d4479f59b282`, Pages commit `69079560e73dbe9c00f467db168a4a19f2c018a3`.
- Stable was not deployed or changed; live Stable remains v16.5.7.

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
| Offline operation and reload/reconnect | Pending physical verification | Installed shop tablet result |
| Printer Bridge, receipt, label, drawer, reconnect/reboot/offline print | Pending | Shop tablet and printer evidence |

Prior automated financial, restore, backup, responsive emulation, and upgrade/rollback tests are not being repeated manually here. Hardware commands and mocked Printer Bridge endpoints do not constitute physical printing acceptance.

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
