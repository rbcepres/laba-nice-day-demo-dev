# v16.5.10-dev.2.2.17 — Final Tablet UX Acceptance

Status: published and verified on DEV. Pages commit `69079560e73dbe9c00f467db168a4a19f2c018a3` (application implementation commit `808375e80c39f5bebb954043cf87d4479f59b282`); Pages reports `built`, live application returned HTTP 200 with v16.5.10-dev.2.2.17, and service-worker cache matches. Immediate rollback: published DEV v16.5.10-dev.2.2.16, commit `4347fe87ec82a3e6cd02eb2b6f2a398b6718372e`. `.15` remains recoverable at `e2450f8a341c7545fef9422354ea83e6de0106c6`.

## Delivered

- Phone header and horizontal navigation remain sticky as a measured stack. Dynamic header height updates the navigation offset; page headings keep scroll clearance.
- Transaction cards and list rows have consistent, compact Collect Payment / Release Order sizing and a same-row overflow control when the viewport permits.
- Transaction overflow contains applicable receipt reprint, load-label, and all-label printing actions.
- Released Transactions retains direct Collect Payment for known outstanding released orders; receipt and label reprints are in each row's overflow menu.
- Tapping the card or list row opens transaction details. Keyboard users can focus the row and press Enter or Space, or use the labeled details button.
- Transaction details contain View Activity, applicable Continue Load / Repair controls, eligible Amend Order and Cancel Order controls, and available inventory/add-on actions. Redundant View Details entries were removed.
- Direct payment/release eligibility, payment restrictions, release checks, operational-state rules, confirmation dialogs, reason capture, and approver-PIN safeguards remain in the existing handlers.
- Main navigation uses the requested emoji labels: New Order 🧺, Transactions 🧾, Customers 👥, Operations 🫧, Settings ⚙️, Inventory 📦, Dashboard 📊, Audit Log 📋. Audit Log remains last; capability and role visibility remain active.
- Landscape Settings uses a vertical category rail beside its content. Phone and portrait layouts retain adaptive category controls.
- Prewash is an add-on: fresh configurations receive a PHP 100 load add-on. Saved configurations receive it only if no existing Prewash definition is present; any existing customized price or definition is preserved.
- The existing Amend Order handler referenced a missing `remainingStages` helper. `.17` restores eligibility from workflow stages, recorded completions/cancellations, and the active wash/dry stage. The amend flow still requires a reason and approver PIN.

## Automated evidence

- Consolidated regression: **55/55 passed**, one headless Chromium worker, synthetic data, dedicated port 4174; 42.5 seconds.
- This retains the accepted 50-test `.16` suite and adds five focused phone/action/navigation/settings/Prewash tests.
- Focused suite passed 14/14; the two legacy tests updated to use the new detail/overflow placement passed 2/2.
- `git diff --check` and relevant Playwright spec syntax checks passed.
- Phone navigation, populated Cards and List transaction actions, and landscape vertical Settings screenshots are in this directory. Transaction action organization and layout are also recorded in those screenshots.

## Owner acceptance still required

- See the consolidated `OWNER_DEVICE_ACCEPTANCE.md` at the repository root for one owner session covering phone/tablet navigation and actions, Amend Order, Prewash, offline operation, and Printer Bridge hardware.

No Printer Bridge, Stable, backend, financial reporting, or GuestPix changes were made. After acceptance of `.17`, feature work is frozen unless physical acceptance identifies a defect or the owner authorizes additional scope.
