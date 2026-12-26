# UXM-G02 DEV .29 physical acceptance checklist

Candidate: `v16.5.13-dev.2.2.29`
Published application commit: `d42c41eb63b8b9b889e9f48ccb23203e15d8a976`
Hosted app: <https://rbcepres.github.io/laba-nice-day-demo-dev/>
Review page/version reference: <https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html>

Use the test device’s hosted DEV browser/PWA and synthetic DEV records only. Do not use the live Stable PWA. Do not save/confirm an order during this focused review. After selecting Save load choices, cancel the unfinished New Order draft. This checks the modal persistence boundary without creating a test order.

Record each item as PASS, FAIL, NOT TESTED or BLOCKED. For a failure, capture a screenshot and note the device posture, orientation, visible viewport and exact interaction.

| # | Check | Result |
|---|---|---|
| 1 | Open the hosted DEV app and confirm visible DEV identity. In New Order, open Choose supplies from the real order flow. Title, service and load context are clear; Cancel and Save load choices are visible. | |
| 2 | On a Regular service, confirm configured default detergent and Fabcon product names are selected and visibly match the summary. Stock to use reflects the same products. No shop-product selection is presented ambiguously as Customer provided or None. | |
| 3 | Select the other configured products, including premium products. Confirm displayed selections, immediate price/additional charge, stock quantities and Full Service conversion/savings remain consistent. Use the persisted DEV product prices; do not infer or edit configuration. | |
| 4 | Switch each premium product back to its configured default. Confirm its premium is removed immediately and no stale selection or duplicate charge remains. | |
| 5 | Enter paid extra servings using both the stepper and direct numeric input. Confirm configured mL/serving and price/serving are visible, additional charge updates, and Stock to use includes the paid quantity. | |
| 6 | Enter a free extra mL amount. Confirm Stock to use includes it and additional charge does not increase. Confirm zero extras are not cluttered with irrelevant breakdown rows, while Additional charge still displays ₱0 when applicable. | |
| 7 | Select Customer provided and None where the service allows them. Confirm shop stock and shop-extra controls are not incorrectly counted, and no automatic paid-to-free conversion occurs. | |
| 8 | For a multi-load synthetic draft, change one load, use Apply first load choices to all, then change one load again. Confirm product choices copy as described while paid/free quantities and independent load exceptions stay per-load. | |
| 9 | With long content, scroll the dialog. Confirm load summaries remain legible and Save load choices/Cancel stay reachable. On narrow and wide Fold postures, rotate and open the keyboard for a numeric field; confirm the focused input is fully visible, the modal has no horizontal overflow, and actions remain accessible. | |
| 10 | Save load choices, return to New Order, then cancel the unfinished draft. Confirm the dialog closes cleanly and no order/payment is created. | |

## Owner result

- Overall: PENDING
- Device and browser/PWA:
- Date:
- Failed/blocked item details and screenshot reference:
- Other observations:

G02 owner acceptance is required before G03. Automated regression does not substitute for this physical review.
