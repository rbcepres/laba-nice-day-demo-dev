# v16.5.10-dev.2.2.18 acceptance

Status: automated acceptance and DEV publication verified; owner physical acceptance pending.

## Baseline and changes

- Implementation commit: `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b` on `feature/tablet-acceptance-v16.5.10-dev.2.2.18`; published Pages commit: `75ef473f01aa5c0d2aef180b263fa02f5f13d5da` on DEV `main`.

- Parent: .17 implementation `808375e80c39f5bebb954043cf87d4479f59b282`; current published Pages baseline `69079560e73dbe9c00f467db168a4a19f2c018a3`. .17 remains immediate rollback.
- Candidate app/service-worker cache: `v16.5.10-dev.2.2.18` / `lnd-demo-dev-v16.5.10-dev.2.2.18`.
- Pages build status: `built` at 2026-12-14 15:52 UTC. Live DEV returned HTTP 200 with matching application and cache versions. Stable was not deployed; live Stable remains v16.5.7. .17 remains immediate rollback.
- Changes: bounded responsive transaction Cards; genuine aligned List mode using full-width row container; compact row contents; persistent normal-sized Transaction Details Close control; accessible high-contrast Unpaid/Paid payment pills; New Order Prewash selection by load at configured price, preserved in load add-on snapshots, order itemization and receipt. Existing payment calculation, ledger and post-order add-on behavior are unchanged. No schema/data migration.
- Owner-reported native keyboard limitation remains documented; no custom keypad or keyboard redesign.

## Automated evidence

- Final Playwright run: **60/60 passed**, one headless Chromium worker, synthetic data, isolated local server on port 4174, 48.1 seconds.
- This includes the retained .17 55-test suite plus 5 targeted .18 tests. The targeted suite also passed 5/5.
- Target geometry: 1097×634; Cards single, multiple and incomplete rows; List columns and content non-overlap; phone layout width; details modal Close geometry; status color and label; Prewash quantity, per-load association, price, total, receipt preview and offline reload persistence.
- Final results: `playwright-results.json`. Representative screenshots: `cards-single-1097x634.png`, `cards-multiple-incomplete-row-1097x634.png`, `list-populated-1097x634.png`, `transaction-details-close-1097x634.png`, `new-order-prewash-selected-1097x634.png`. Intermediate test-run failure attachments are retained under `playwright-output/`; final run is fully passing.

## Physical acceptance not established

Owner must retest the .18 UI changes on the Infinix XPAD 30. Amend Order, offline counter operation, Printer Bridge/receipt/label/drawer, offline print, reconnection and reboot acceptance remain open. See root `OWNER_DEVICE_ACCEPTANCE.md`.

No Stable deployment, Printer Bridge modification, backend change, financial-semantics change, or GuestPix change was made. Feature development is frozen pending physical acceptance.
