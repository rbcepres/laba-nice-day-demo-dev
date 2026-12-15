# LND Physical Acceptance Checklist

## Candidate status

- Published DEV: v16.5.10-dev.2.2.20, implementation commit `df8e6a14b8367c0435036e839de74d05c9bd246d` (Pages source descendant `0a0e97bc4a9a1efb355485d294b68c26e89a8c6e`).
- Proposed next candidate: v16.5.10-dev.2.2.21 is local and unpublished. Do not use this checklist as candidate acceptance evidence until .21 is published and the live version/cache are confirmed.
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


## C. Consolidated M1–M4 acceptance — run only after .21 publication

The current local .21 is not yet published. When the owner has approved publication and live version/cache are verified, use one session for the remaining physical checks below. Earlier .19/Gate 4 passes remain accepted; do not repeat Printer Bridge/receipt/labels/offline/reboot tests already passed unless affected. Cash-drawer tests remain owner-approved exceptions and should not be run.

### Tablet UI checks — no printer hardware required

**Prerequisites:** Infinix XPAD 30; published DEV .21 confirmed; dedicated DEV Chrome/PWA profile; landscape viewport diagnostic target 1097×634 (DPR previously 1.75). Do not clear data, reinstall, or change Android display scaling. Preserve current saved inventory configuration and stock. Use the existing dataset only for visual inspection; perform inventory-changing actions only with synthetic data in a separate empty test dataset/profile.

1. **Navigation and viewport:** Open installed PWA and direct DEV Chrome. Confirm standalone/Chrome navigation both remain usable at 1097×634 and reduced browser height. Confirm every tab is reachable and headings/controls are not covered.
2. **M1 landscape layout:** New Order: expand/collapse Standard consumables; verify service selection stays at top, expanded controls do not cover Customer & Service, panel alignment remains stable, and Payment/Confirm stays visible while content scrolls. Settings: scroll a category and confirm the secondary category rail stays stationary. Do not change saved quantities.
3. **M2 counter workflow:** On a synthetic customer/order, verify partial customer search and Unpaid / PHP 0 quick selection. Existing saved records are read-only for this check.
4. **M3 receipt presentation:** Preview a synthetic Cash, GCash and mixed-payment receipt. Confirm fields distinguish applied amounts, cash received, change, prior/current payments, and balance without changing payment records. Receipt printing already passed on .19; this is preview-only.
5. **M4 mode visibility and Basic layout:** In Settings, verify establishment support is OFF on a fresh/reset test profile and that the New Order establishment type control is hidden. Temporarily toggle ON then OFF only if no actual order draft is open; confirm saved customer/transaction history is unchanged. In the Basic inventory view, inspect stock, threshold cues, receive/configure action labels and touch spacing at 1097×634 and reduced-height Chrome landscape. Do not switch the live tablet's mode, alter existing stock, or trigger deductions. Browser automation covers those stateful behaviors with synthetic data.
6. **Portrait/phone fallback:** On the owner’s phone or tablet portrait view, confirm navigation, customer/order pages, Inventory and Settings remain readable with no clipped controls. Do not repeat already accepted navigation emoji/order checks unless the .21 code changed their geometry.

### Printer and drawer checks

No additional printer-dependent test is required for .21 unless physical review identifies a printing regression. Bridge v0.3.2.3 transport, receipt, labels, offline printing, reconnect and reboot/background checks remain accepted as previously recorded. Drawer-on-Cash and no-drawer-on-GCash remain deferred exceptions, not passes.

### Report results

Use the result block below. For any failure include .21 version, step, expected/actual, standalone vs Chrome, viewport/DPR/orientation, and a screenshot. Do not attach customer or payment data.

```text
DEV .21 version / Pages commit:
Device / Android / launch mode:
Viewport / DPR / orientation:
Navigation/reduced-height browser:
M1 New Order / Settings scroll:
M2 customer search / Unpaid quick selection:
M3 receipt preview:
M4 establishment toggle / Basic inventory visual check:
Portrait/phone fallback:
Failures and evidence path:
```
