# LND Physical Acceptance Checklist

## Current candidate

- Published DEV: v16.5.10-dev.2.2.19, Pages source commit `e96d0acdd9c521beba5e5078a33851707afbced4`.
- Immediate rollback target: published .18 Pages commit `75ef473f01aa5c0d2aef180b263fa02f5f13d5da` (application implementation `aacd9febb9c51fe27f964fa113a05d5f1cdb6f6b`).
- DEV: https://rbcepres.github.io/laba-nice-day-demo-dev/
- Device: Infinix XPAD 30. Previously measured landscape CSS viewport 1097×634, DPR 1.75.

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

1. Confirm Bridge connection and READY. Record negotiated MTU/chunk diagnostics if shown.
2. Print a normal receipt, a receipt reprint and a load label. Confirm physical paper output is complete and legible and matches the synthetic order.
3. Confirm an eligible new synthetic Cash payment opens the drawer. Confirm a GCash-only payment does not.
4. After DEV has been cached, test one physical offline receipt print.
5. Disconnect/reconnect the printer and reboot the tablet once. Confirm Bridge and printing recover; observe ordinary background reliability. Do not force-stop during a real transaction.

## Results

```text
DEV version / Pages commit:
Device / Android:
Launch method / standalone:
Viewport / DPR / orientation:
A PWA / responsive / previews: Pass / Fail / Not tested —
A transactions / Prewash / mixed-payment receipt: Pass / Fail / Not tested —
A Amend Order / keyboard / offline operations: Pass / Fail / Not tested —
B Bridge / receipt / label / drawer / offline print / recovery: Pass / Fail / Not tested —
Failures and evidence:
```
