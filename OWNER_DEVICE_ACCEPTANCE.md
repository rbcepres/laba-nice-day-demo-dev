# LND .17 Owner Device Acceptance

Candidate: v16.5.10-dev.2.2.17

DEV: https://rbcepres.github.io/laba-nice-day-demo-dev/

Viewport diagnostic: open **Settings → General → Tablet viewport diagnostic · read-only**.

## Before starting

- Use the dedicated DEV browser profile and synthetic customer/order data only. Do not reset browser data or edit existing business records.
- Record device model, Android version, CSS viewport, DPR, orientation, standalone mode, and keyboard mode from the diagnostic.
- Use the owner’s phone for the phone navigation check; use the Infinix shop tablet for tablet, offline, and printer checks.
- Create only the short-lived synthetic orders needed below. Record each result as Pass, Fail, or Not tested. For a failure, include the step, expected and actual result, device/viewport, and a screenshot or short recording where practical.

## A. Phone navigation — owner’s phone

1. Open DEV, then visit Dashboard, Transactions, and Settings.
2. Scroll each page down and back up; use the horizontal navigation to change pages.
3. Confirm the header and navigation stay in separate rows, and the navigation does not cover headings, fields, or buttons. Confirm labels remain readable and the active page is clear.

## B. Tablet landscape layout and transaction actions — Infinix tablet

1. Open DEV in the installed PWA, rotate to landscape, and record the viewport diagnostic values.
2. On Transactions, inspect both Cards and List. Confirm the primary Collect Payment or Release Order button and overflow control fit together without oversized buttons or wrapping. Switch views once and verify each shows the same records and eligible primary action.
3. Tap a transaction card or list row. Confirm it opens Transaction Details. Use keyboard focus plus Enter on one row if practical.
4. Open overflow. Confirm it contains applicable receipt and label printing actions, without duplicate Details, edit, or cancel entries.
5. Open Settings. Confirm categories appear one per row in a vertical rail, labels are readable, no horizontal category scrolling is needed, and content is beside the rail. Open several categories and confirm each panel is visible.

## C. Amend Order safeguard — synthetic order only

1. In an operational tracking profile, create a synthetic order with remaining work. Do not use an actual customer order.
2. Open its details, choose **Amend Order**, and confirm only remaining eligible stages are offered.
3. Cancel out once; verify the order remains unchanged.
4. For the positive check, select one remaining stage, enter a test reason, and have an authorized approver enter the PIN privately. Confirm the selected stage is amended, the order remains, the payment ledger and amount paid are unchanged, and the amendment is recorded in activity/audit history.

## D. Prewash add-on price, quantity, total, and receipt — synthetic order only

1. In Settings → Services, confirm **Prewash** is a load add-on priced at PHP 100. Do not change an existing customized definition.
2. Create a synthetic order with an eligible load. Open its details → **Add Add-on** → Prewash. Confirm the dialog shows PHP 100 additional charge and a new total exactly PHP 100 higher. Add it.
3. Repeat once on the same eligible load. Confirm the total is now PHP 200 higher and details retain two Prewash charge entries.
4. Open Print / Reprint Receipt preview. Confirm both PHP 100 Prewash charges are itemized and the receipt total matches the order total. Close without printing if the printer is not part of this session.

## E. Offline counter check — installed shop tablet

1. With DEV already loaded and cached, enable Airplane mode. Do not test first-time installation offline.
2. In the synthetic DEV profile, create one test order, record a payment, update its operational status if enabled, and open locally available transaction details/reports.
3. Reload DEV while offline. Confirm the test data remains and no duplicate transaction appears. Restore connectivity and confirm the same records remain.

## F. Printer Bridge and physical output — shop tablet and shop printer

Use Printer Bridge v0.3.2.3 with synthetic orders. Distinguish a successful command response from physical output.

1. Confirm Bridge connection and READY state; record the displayed negotiated MTU/chunk diagnostics if available.
2. Print one normal receipt, one receipt reprint, and one load label. Confirm the paper output is complete and legible.
3. Test the cash drawer with a new qualifying synthetic Cash payment. Confirm a GCash-only payment does not trigger the drawer.
4. With DEV cached, print one test receipt while offline. Confirm the printed output and record the result.
5. Disconnect/reconnect the printer; confirm recovery. Reboot the tablet once and confirm Bridge readiness and printing recover. Observe background reliability during normal use; do not force-stop during an actual transaction.

## Report results

Reply with:

```text
Device / Android:
Viewport / DPR / orientation:
A Phone navigation: Pass / Fail / Not tested —
B Tablet layout/actions: Pass / Fail / Not tested —
C Amend safeguard: Pass / Fail / Not tested —
D Prewash pricing/quantity/receipt: Pass / Fail / Not tested —
E Offline operation: Pass / Fail / Not tested —
F Printer / physical output: Pass / Fail / Not tested —
Failures and evidence:
```
