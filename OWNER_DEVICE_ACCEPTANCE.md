# LND Physical Acceptance Checklist

Current published DEV baseline: v16.5.10-dev.2.2.18 (Pages commit `75ef473f01aa5c0d2aef180b263fa02f5f13d5da`). Automated .18 regression passed 60/60; local .19 suite passed 62/62 but is not yet published. .18 is live, and .17 is recoverable. Run .19 checks only after DEV publication.

DEV: https://rbcepres.github.io/laba-nice-day-demo-dev/

Use the dedicated DEV browser profile and synthetic records only. Do not reset browser data or edit actual business records. Record results as Pass / Fail / Not tested. For failures include the version, step, expected and actual result, device/viewport, and a screenshot or short recording.

## Previously accepted on .17 — do not repeat unless a regression appears

The owner confirmed phone navigation, navigation emoji/order, Settings category rail, transaction detail access, persisted Cards/List preference, and tested payment workflows. Post-creation Prewash add-on behavior was accepted. New Order Prewash was missing in .17 and is added in .18. The native Android keyboard concern was classified by the owner as device-level; .18 does not change keyboard handling. Do not repeat previously accepted checks unless a regression appears.

## PWA launch mode and reduced-height correction — after .19 DEV publication

Do not uninstall LND, clear Chrome site data, reset app storage, or reinstall as the initial recovery. Preserve existing local records.

1. Launch the existing LND installed-app icon from the home screen or app drawer. In the read-only viewport diagnostic, record PWA standalone. Expected: Yes, with no Chrome tabs/address bar. Record which icon/shortcut was used.
2. Open the same DEV URL directly in regular Chrome. Expected: standalone No and browser chrome visible. Confirm navigation and New Order remain usable in this mode.
3. On the Infinix XPAD 30 in regular Chrome landscape, record CSS viewport. At width 1097 and available heights 450–634, confirm the side navigation remains fully accessible, New Order stays three-panel, and Confirm Order remains inside Payment. The page may scroll vertically for unusually short or lengthy content; tabs/actions must not be clipped or overlapped.
4. Repeat the viewport diagnostic after opening the existing installed-app icon. Both modes must retain reachable navigation and checkout. Do not reset data between these checks.
5. If the existing installed icon still opens a Chrome tab or is missing, report the launch method and diagnostic result before attempting app removal, data clearing, or reinstallation.

## Receipt and label preview layout — after .19 DEV publication

Using a synthetic order on the Infinix tablet in landscape, open Receipt Preview. At the usual 1097×634 viewport, confirm the printer controls and Print/Close actions stay in the left column, the receipt preview has its own right column, and the preview is large enough to inspect. In regular Chrome, allow the browser bars to reduce the available height; confirm the preview alone can scroll and Print/Close remain accessible. Open a load-label preview and check the same layout. In portrait or a narrow viewport, confirm the preview returns to one column. Do not send a print job for this layout-only check; report device mode and viewport diagnostic values with any failure.

Expected recovery path: use the existing installed-app icon for standalone operation; direct URL launches in Chrome remain regular browser mode. The source manifest remained unchanged and the app cannot force standalone mode for a regular browser launch.

## A. Tablet Cards, List, actions, and payment labels — Infinix XPAD 30

1. Open the installed DEV PWA in landscape. Record the read-only viewport diagnostic at **Settings → General → Tablet viewport diagnostic · read-only**. Previously measured target: 1097×634 CSS pixels, DPR 1.75.
2. In Transactions → Cards, use synthetic unpaid and paid orders. Confirm individual cards have bounded widths, multiple cards sit side by side where space permits, and a partial final row does not stretch. Confirm Unpaid and Paid remain separate.
3. Switch to List. Use a customer with a long name and an order with several service items. Confirm compact aligned columns for order, customer, service, amount/balance, payment state, and actions, with no overlap or horizontal page scrolling.
4. Confirm Collect Payment / Release Order and the overflow menu remain aligned and available only when eligible. Open the details modal; confirm Close is normal-sized and stays accessible while details content scrolls.
5. Confirm Unpaid is a red text pill and Paid Cash / Paid GCash are green text pills. Partial, mixed-method and legacy statuses must remain accurately labeled.
6. Switch Cards/List, reload, and revisit Transactions. Confirm the preference persists and the same orders/actions remain.

## B. New Order Prewash — synthetic orders only

1. Select a wash service and add Prewash to two loads from the existing add-on controls.
2. Confirm configured price is charged per load (default PHP 100), selected quantity and load association are clear, and the order total updates immediately.
3. Confirm the saved order preserves the configured unit price and Prewash item/quantity; receipt preview itemizes the same quantity and amount and matches the order total.
4. If using a customized Prewash price, do not change it for this test. Report the configured price and result.

## C. Phone/portrait and keyboard spot check

1. On the owner’s phone, open Transactions in Cards and List; confirm controls remain reachable and no horizontal page overflow appears. The earlier navigation-overlap check already passed on .17; repeat only if it regresses.
2. On the tablet, use the native keyboard in a payment or customer field. Confirm the focused field is reachable and checkout controls recover after dismissing the keyboard. Record floating/full keyboard mode; the owner’s device-level keyboard limitation is not an .18 redesign target.

## D. Amend Order safeguard — synthetic order only

In a profile with operational tracking, create a synthetic order with remaining stages. Open details → Amend Order. Confirm only remaining eligible stages are offered. Cancel once and confirm no change. For the positive check, have an authorized approver enter the PIN privately with a reason; confirm only the selected remaining stage changes, payment/total remain unchanged, and the action appears in activity/audit history.

## E. Offline counter check — installed shop tablet

With DEV already cached, enable Airplane mode. Create a synthetic order, record a payment, update order status if enabled, and open local transaction details/reports. Reload offline; confirm records remain without duplication. Restore connectivity and confirm the records remain. Do not test first-time installation offline.

## F. Printer Bridge and physical output — shop tablet and shop printer

Use Printer Bridge v0.3.2.3 with synthetic orders. A successful endpoint response alone does not prove physical output.

1. Confirm Bridge connection and READY; record negotiated MTU/chunk diagnostics if shown.
2. Print a normal receipt, receipt reprint, and load label. Confirm each paper output is complete and legible.
3. With a new synthetic Cash payment, confirm the drawer operates. Confirm GCash-only payment does not trigger it.
4. Print one test receipt offline after DEV is cached. Confirm physical output.
5. Disconnect/reconnect the printer, then reboot the tablet once. Confirm Bridge and printing recover. Observe normal background reliability; do not force-stop during an actual transaction.

## Results

```text
DEV version:
Device / Android:
Viewport / DPR / orientation:
A Cards/List/actions/status: Pass / Fail / Not tested —
B New Order Prewash: Pass / Fail / Not tested —
C Phone/portrait/keyboard: Pass / Fail / Not tested —
D Amend Order: Pass / Fail / Not tested —
E Offline operations: Pass / Fail / Not tested —
F Bridge / receipt / label / drawer / offline print / recovery: Pass / Fail / Not tested —
Failures and evidence:
```
