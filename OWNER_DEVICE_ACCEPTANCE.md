# LND Physical Acceptance Checklist

## Candidate status

- Published DEV rollback baseline: v16.5.10-dev.2.2.22, Pages source commit `99ed1fc84692561017e9deedf733df0118037311`; Pages workflow `49482653773` succeeded and live app/cache versions match.
- Proposed next DEV candidate: v16.5.10-dev.2.2.23; local only, not published. Run this checklist only after owner publication approval and live app/cache confirmation.
- Immediate rollback target: published DEV .20, commit `0a0e97bc4a9a1efb355485d294b68c26e89a8c6e`. The .21 application baseline is a parent in the candidate history. Stable v16.5.10 remains unchanged.
- Immediate DEV rollback target: published .20; accepted production baseline: Stable v16.5.10, commit `1a4a28492fe1844cde81508b27884d87d8bc597f`.
- DEV: https://rbcepres.github.io/laba-nice-day-demo-dev/
- Device: Infinix XPAD 30. Previously measured landscape CSS viewport 1097×634, DPR 1.75.

## Owner-reported .19 acceptance results and Gate 4 disposition — 2026-12-15

- Tablet-only acceptance: **12/12 PASS**. The owner supplied the aggregate count, not a per-test result mapping; accept the aggregate and do not repeat these tablet-only checks unless a later defect is reported.
- Printer Bridge READY, physical receipt, released receipt reprint, individual and multiple labels, offline printing, disconnect/reconnect recovery, and tablet reboot/background reliability: **PASS**.
- Transport diagnostics: **PASS** — negotiated MTU **240**, acknowledged job chunk **237 bytes**, and successful write callbacks.
- Cash drawer activation on Cash and no drawer activation on GCash-only: **owner-approved exceptions**, deferred and **not tested / not PASS**. The attendant has physical drawer keys. Any remediation based on those tests is likewise deferred.

Gate 4 is **CLOSED with the two explicit exceptions above**. Do not repeat the accepted checks or run drawer tests unless separately requested.

Use the dedicated DEV browser profile and synthetic orders only. Preserve existing local records. Do not clear browser data, reinstall, change Stable settings, or edit actual business records. A temporary DEV-only setting for the synthetic mixed-payment test may be enabled and must be restored afterward. Record Pass / Fail / Not tested. For a failure include version, step, expected and actual result, launch mode, viewport/DPR/orientation, and a screenshot or short recording. Do not repeat previously confirmed phone navigation, navigation emoji/order, Settings category rail, transaction detail access, Cards/List preference persistence, and accepted payment workflows unless the .19 changes expose a regression.

## A. Tests that do not require printer hardware

### PWA launch and responsive layout — Infinix tablet

1. Open the existing LND installed-app icon. Use **Settings → General → Tablet viewport diagnostic · read-only**. Record PWA standalone mode and the launch icon used. Expected installed-icon mode: Yes, without Chrome tabs/address bar.
2. Open the DEV URL directly in Chrome. Expected: standalone No and browser chrome visible. Confirm the app remains usable in this mode. Do not reset storage if launch mode differs.
3. In landscape, record the CSS viewport. At width about 1097 and heights available from 450–634, verify every navigation destination remains reachable, New Order retains the three-panel layout where space permits, and Confirm Order remains accessible in Payment. Natural page scrolling is acceptable; clipped tabs, overlap, or inaccessible checkout are failures.
4. Open synthetic Receipt Preview and a load-label preview. At 1097×634 verify the two columns; allow Chrome bars to reduce height and confirm the preview scrolls independently while Print/Close/Skip stay visible. In portrait/narrow view, verify the single-column fallback. Do not send a print job for this layout check.
5. If the existing installed icon opens a Chrome tab or is missing, report the launch path and diagnostic result. Do not uninstall, clear data, reset records, or reinstall as the initial recovery.

### Transactions, Prewash and mixed-payment receipt — synthetic data

1. In Transactions → Cards, confirm individual cards have bounded widths, multiple cards share a row when possible, and Unpaid/Paid sections stay separate. Switch to List and confirm aligned, non-overlapping columns with primary actions accessible and no horizontal page scrolling. Verify payment labels remain accurate. The view preference should survive reload.
2. In New Order, apply Prewash to two loads. Confirm configured price per load (default PHP 100), quantities/load association, immediate total update and receipt-preview itemization. Do not alter configured prices.
3. Use a synthetic order totaling PHP 500 with Allow Partial Payments enabled in the dedicated DEV test configuration. Record Cash tender PHP 200, then GCash PHP 150, then Cash tender PHP 200 against the remaining PHP 150. Expected receipt breakdown: Cash applied PHP 200 + PHP 150; GCash PHP 150; total recorded / AMOUNT PAID PHP 500; cash received PHP 200 + PHP 200; change PHP 0 + PHP 50; outstanding balance PHP 0. GCash verification remains governed by its existing status. Do not infer that a receipt preview proves payment verification.
4. If the available synthetic catalog cannot produce PHP 500, use any total **T** divisible by 10 and scale the sequence to Cash tender 40% of T, GCash 30% of T, then Cash tender 40% of T against the remaining 30%. Expected recorded payments = T, cash applied = 70% T, GCash = 30% T, cash received = 80% T, change = 10% T, balance = 0. Restore any temporary test-only setting afterward.
5. Confirm mixed receipt fields come from the stored payment entries: method/applied amounts, tender, change, aggregate recorded payments and current balance. Do not edit saved historical payment records.

### Amend Order, keyboard and offline operations

1. Where operational tracking is enabled, use a synthetic order with remaining stages. Confirm Amend Order offers only eligible remaining stages, cancellation leaves the order unchanged, and an authorized approval/reason changes only the selected stage with an audit entry. Payment and total remain unchanged.
2. Briefly confirm a focused field remains reachable and checkout recovers after dismissing the native keyboard. The owner classifies the keyboard size/mode limitation as device-level; no custom keypad is included.
3. With DEV already cached, enable Airplane mode. Create a synthetic order, record a payment, update status if enabled, and view local customer/transaction/report data. Reload offline, then reconnect. Confirm records persist without loss or duplication. First-time offline installation is not required.

## B. Tests requiring the shop printer and cash drawer

Use Printer Bridge v0.3.2.3 and synthetic transactions. Successful status or command transmission is not proof of physical output or drawer movement.

Already accepted for .19: READY, receipt/reprint, individual and multiple labels, offline printing, disconnect/reconnect, and reboot/background reliability. Do not repeat these accepted tests.

### Owner-approved exception — physical cash drawer tests deferred

These tests were not performed. The owner accepts deferring both and any resulting remediation; the attendant has physical drawer keys. This is an exception, not a pass. Do not perform unless the owner reopens the test.

### Completed transport diagnostic evidence — retained procedure

These checks only read existing diagnostics. Do not reinstall, rebuild, change settings, clear logs, or modify either app.

1. While the printer is idle, open **LND Printer Bridge v0.3.2.3** on the tablet and scroll its **Diagnostic Log**. Find the current connection's `EEE1 properties=0x... writable=true`, `requestMtu(247) -> ...`, and `MTU negotiated: N bytes; acknowledged job chunk=C bytes` entries. Record the actual values; do not assume the requested MTU 247 was accepted. If the log has rolled over or has no current connection entry, use **Reconnect Saved Printer** only while the printer is idle, then reread the log.
2. Use a recently completed synthetic receipt/label job if its log is still available. Otherwise, when safe to print one small synthetic diagnostic, use the existing LND **Settings → Printing → Raster Transmission Benchmark → Tiny 32×32** control. This sends a small real printer job but creates no order/payment. Do not run it during counter activity.
3. In the Bridge Diagnostic Log, record the corresponding `JOB START: B bytes in K chunks of C (MTU N)` and `JOB TIMING: OK ... chunkBytes=C mtu=N chunks=K ...` lines. Confirm the reported chunks and bytes are consistent. For successful acknowledged writes, the job log should show `WRITE callback: status=0 SUCCESS` repeatedly; do not infer acknowledged mode from successful paper output alone.
4. Decode the reported EEE1 properties if needed: `PROPERTY_WRITE` is bit `0x08`; `PROPERTY_WRITE_NO_RESPONSE` is bit `0x04`. v0.3.2.3 selects `WRITE_TYPE_DEFAULT` when the `0x08` acknowledged-write bit is present; successful per-chunk callbacks corroborate it. Record both bits if both are present. A characteristic with only `0x04` does not provide acknowledged write callbacks.
5. Optional read-only cross-check: while the Bridge is running, open `http://127.0.0.1:8765/status` on the same tablet. Record `state`, `ready`, `lastLog`, and `lastJobTiming`; redact `savedAddress`. This GET does not change Bridge state. Do not call `/connect`, `/raw`, `/drawer`, or POST endpoints for diagnostics.
6. LND's **Bridge timing** value reflects the Bridge `lastJobTiming`. The nearby LND benchmark's displayed `20-byte chunks` is an LND-side estimate, not the actual Bridge chunk size; use Bridge `JOB START` / `JOB TIMING` as the source of actual chunk size.

Owner-recorded result: negotiated MTU 240, effective acknowledged job chunk 237 bytes, successful write callbacks. This satisfies transport acceptance. The procedure above is retained to document where the values came from; no repeat is required.

## Results

```text
DEV version / Pages commit:
Device / Android:
Launch method / standalone:
Viewport / DPR / orientation:
A Tablet-only checks: 12/12 PASS (aggregate; no per-test mapping reported)
B Bridge READY / receipt / reprint / labels / offline print / reconnect / reboot: PASS
B Cash drawer on Cash: OWNER-APPROVED EXCEPTION — deferred, not tested/pass (attendant has physical keys)
B No drawer on GCash: OWNER-APPROVED EXCEPTION — deferred, not tested/pass (attendant has physical keys)
B MTU / chunk / acknowledged-write diagnostics: PASS — MTU 240; chunk 237 bytes; successful callbacks
Failures and evidence:
```


## C. Stable production smoke check — owner-confirmed PASS; Gate 6 closed

Owner confirms all four checks below PASS. No drawer test or deferred feature test was performed or is implied. Avoid creating or changing real transactions.

1. Launch and version confirmation: PASS — existing installed LND opens and shows v16.5.10. No uninstall, data clear or reinstall was required.
2. Existing records, payments, settings and reports: PASS — owner confirmed they remain accessible.
3. Offline reload with records intact: PASS.
4. Reconnect without lost or duplicated records: PASS. No customer data or screenshots were required.

Gate 6 is CLOSED based on the owner’s physical-device and existing-record smoke confirmation. The separate headless check remains supplementary evidence.


## D. Consolidated M1–M4 plus Customers acceptance — after .23 publication

After publication, confirm app version `v16.5.10-dev.2.2.23` and service-worker cache `lnd-demo-dev-v16.5.10-dev.2.2.23`. Use the dedicated DEV profile on the Infinix XPAD 30. Do not clear data, reinstall, change Android scaling, modify Stable, or use real customer, transaction, or inventory data. Use synthetic records only. If the DEV profile contains real business data, do not perform state-changing checks and report the blocker.

Previously accepted .19 device checks and Gate 4 results above remain valid. Do not repeat printer, receipt, label, offline print, disconnect/reconnect, reboot, transport, drawer, navigation emoji, phone-navigation, payment, or Cards/List checks unless a .21 regression is observed. Drawer tests remain owner-approved exceptions, not passes.

### Tablet checks — no printer hardware required

1. **Launch and layout:** At landscape CSS viewport about 1097×634 (DPR previously 1.75), verify navigation, New Order and payment controls are usable. Also open DEV directly in Chrome and check the reduced-height landscape layout. Do not change display scaling or reinstall the PWA.
2. **M1 panels:** In a synthetic New Order, expand/collapse Standard and customized consumables. Check service selection stays at the top, Customer & Service content remains in place, and touch targets/readability remain comfortable. Scroll Items & Charges and verify customer and payment panels stay positioned; payment and Confirm Order remain stationary. In Settings, scroll content and confirm the category rail stays stationary.
3. **M2 counter use:** Search a synthetic customer using partial name, phone and address. Confirm immediate filtering. Use `Unpaid / PHP 0` and verify the order has no payment entry.
4. **M3 receipt preview:** Preview synthetic Cash-only, GCash-only and mixed Cash+GCash transactions, including a prior payment where available. Confirm applied amounts, cash received, change, previous/current payments and balance; irrelevant fields are hidden and receipt totals remain accurate. This is preview-only; no printer test is requested.
5. **M4 Basic stock:** Verify quantities, low-stock cues, estimated loads, configured standard consumables and product variants. Receive synthetic stock and make a reasoned adjustment; verify displayed quantities and movement history.
6. **M4 mode preservation:** Record current Inventory mode and auto-deduction setting. With synthetic inventory only, switch Basic → Advanced → Disabled → restore original mode. Verify Advanced packages/containers/rules and movement history are retained; Disabled hides Inventory navigation and exposes read-only history; re-enabled mode restores the same records. Restore original mode and auto setting.
7. **M4 confirmation trigger:** With Operations Tracking disabled and automatic deduction enabled, create a synthetic Basic Order Management order. Confirm stock is deducted once on successful order confirmation. Payment collection, release and receipt reprint must not create another movement.
8. **M4 stage/manual triggers:** With Operations Tracking enabled and machine assignment disabled, start a synthetic consumption stage without assigning a machine. Confirm one deduction. With automatic deduction disabled, confirm stock is unchanged and manual movements remain available.
9. **M4 shortage and amendments:** With tracking enabled, try starting a synthetic multi-item load with detergent short. Expected: no item is deducted, the load does not enter Washing or complete, and cancellation remains available. Cancel with authorized reason, replenish synthetic stock, then retry using a replacement test order; verify one complete deduction and no repeats after reload. Amend another test order before deduction (no movement) and after deduction (only increased usage is deducted; consumed stock is not silently returned). On another synthetic cancellation, confirm “used” is the default; verify an authorized “unused” return with reason creates one compensating movement and cannot be repeated.
10. **Offline and establishment:** After DEV is cached, use Airplane mode to create a synthetic order and perform an applicable inventory action; reload offline, then reconnect and confirm no loss or duplicate. Confirm establishment controls are hidden when disabled and synthetic historical associations remain when toggled on/off. Restore the original setting.
11. **Customers tab additions:** At 1097×634, open Customers, search a synthetic record, add one synthetic customer, and confirm it appears in the table and New Order suggestions. When establishment support is enabled, confirm Customer Type is available; when disabled, confirm it is hidden and a new record is Regular. Confirm formatted duplicate contact is rejected without changing the original record. At 390×844, verify the search and Add Customer button remain usable without document-level horizontal overflow. Automated coverage already verifies field validation, duplicate behavior, persistence, permissions/gating, and selection; keep the physical check to one create/search/layout pass.

### Results

```text
DEV app/cache version / Pages commit / deployment run: v16.5.10-dev.2.2.23 / pending approval and publication
Device / Android / launch mode:
Landscape CSS viewport / DPR / orientation; reduced-height Chrome:
M1 panels / payment / Settings rail:
M2 customer search / Unpaid quick selection:
M3 Cash / GCash / mixed receipt preview:
M4 Basic stock / mode preservation:
M4 confirmation / stage / manual-only triggers:
M4 shortage / amendment / cancellation:
Offline persistence / reconnect:
Establishment setting:
Original mode and auto-deduction setting restored: Yes/No
Failures, expected vs actual, and evidence path:
```
