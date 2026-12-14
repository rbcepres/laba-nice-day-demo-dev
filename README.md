# Laba Nice Day Laundry Management System

Laba Nice Day Laundry Management System is a browser-based demo for managing a laundry shop from customer intake through load processing, payment, and release. It demonstrates a practical counter and operations workflow for attendants while also providing management, configuration, reporting, and access-control features.

## Try the Demo

https://rbcepres.github.io/laba-nice-day-demo/

The demo stores its data in the browser. Use sample information only; do not enter real customer or payment data.

## Capabilities

### Orders and customers
- Create orders for new and returning customers.
- Record contact and pickup/delivery information.
- Support multiple services and multiple physical loads in one transaction.
- Review transaction details, charges, payments, balances, and progress.
- Maintain customer history for repeat visits.

### Laundry load workflow
- Track individual loads through washing, drying, folding, and ready-for-release stages.
- Support Full Service, Wash Only, Dry Only, and configurable service workflows.
- Assign compatible washers and dryers to eligible loads.
- Queue loads when machines are unavailable and support priority handling.
- Review and label multiple loads belonging to the same transaction.
- Record detergent, fabric conditioner, load weight, and optional load notes where applicable.

### Machines and operations
- View washer and dryer availability and active work from Operations.
- Assign loads manually or use Auto-fill to assign eligible waiting loads.
- Track cycle progress and extend active rinse/dry work when required.
- Provide an owner-facing operations snapshot.

### Payments and transaction controls
- Record Cash and GCash payment information supported by the current demo workflow.
- Show subtotal, discounts, additional charges, total, payment, and balance information.
- Prevent release when an outstanding balance remains.
- Support controlled discounts, amendments, cancellations, and other protected actions based on user permissions.

### Receipt and load-label printing
- Preview receipts and load labels before printing.
- On a configured Android shop tablet, print through the local LND Printer Bridge without a Chrome Bluetooth chooser.
- Direct Web Bluetooth ESC/POS and browser/system printing remain available as fallbacks.
- Configure receipt shop information and default receipt-copy count.
- Adjust receipt copies from the print preview.
- Reprint receipts with clear reprint identification and audit recording.
- Offer receipt and load-label previews automatically after a new order when enabled.
- Open a connected printer-driven cash drawer automatically when a newly confirmed order is paid in Cash.

### Inventory and supplies
- Maintain laundry products and supply information.
- Configure default detergent and fabric conditioner selections.
- Associate applicable consumables with individual loads.
- Track inventory activity through the demo management workflow.

### Users and permissions
- Support System Administrator, Owner, Manager, and Attendant roles.
- Switch users, lock the application, and track local demo shifts.
- Require an authorized user's PIN for protected actions.
- Configure role permissions and manage users from the administration interface.

### Dashboard, history, and data tools
- View sales, transaction, payment, and operations summaries.
- Review transaction history and audit activity.
- Export demo backups and CSV reports.
- Restore compatible demo backups and use built-in data/installation repair tools.

## Demo Accounts

- **Demo Sys Admin User** — PIN `0987`
- **Demo Owner User** — PIN `5678`
- **Demo Attendant User** — PIN `1234`

No Manager account is seeded by default, but an authorized user can create one in Users & Access.

## Demo Notes

This is a functional browser prototype, not the final production deployment. Data, authentication, permissions, and uploaded proof images are stored locally in the browser and are intended for workflow demonstration rather than production security. Hardware-dependent printing depends on the configured printer transport, device, and printer compatibility.

## Developer

Ronald Cepres  
rbcepres@gmail.com


## v16.5.10-dev.2.2
Stable-based Payment Ledger Gate 1 development build. Adds optional/partial checkout payments, append-only payment entries, pending GCash verification, later partial payments, ledger totals, payment history/status on transaction details and receipts, and entry-triggered cash drawer behavior.


## v16.5.10-dev.2.2

- Cache printer-ready receipt raster header bytes for unchanged raster headers.
- Add receipt raster cache hit/miss diagnostics and raster preparation timing.
- Add receipt ESC/POS build and transport submission timing diagnostics.
- Preserve Printer Bridge v0.3.1 integration and printed receipt appearance.


## v16.5.10-dev.2.2.1

- Adds tablet-visible Print Diagnostics under Settings > Printing.
- Shows raster cache HIT/MISS, raster preparation, receipt build, printer submission, and total app-side timing.
- Keeps a short in-memory recent receipt timing history.
- Adds UI controls to clear the raster cache and diagnostic log without DevTools.
- Does not alter receipt rendering, Printer Bridge v0.3.1, or payment behavior.


## v16.5.10-dev.2.2.2
Adds controlled standalone raster transmission benchmarks (Tiny, Small, Mascot, Full Logo) through the normal Printer Bridge /job path with payload, chunk-count, LND send, and Bridge timing display.

## v16.5.10-dev.2.2.3

- Fix active and released transaction details by using locally accessible HTML escaping and load-label helpers.
- Keep Collect Payment open on invalid amounts, with inline feedback and preserved method.
- Show recorded payment methods, amounts, amount paid and balance on customer receipts without internal verification statuses or totals (all print transports).
- Add read-only per-payment GCash proof viewing from existing IndexedDB records, including missing-image feedback and object URL cleanup.
- Preserve ledger calculations, existing proof storage format, cash drawer logic and printer transport behavior.

## v16.5.10-dev.2.2.4 — Clean Counter: New Order prototype

- Apply scoped logo-inspired color, typography, service tiles, consumables, customer fields, order summary and checkout presentation.
- Keep Modern/Counter and Classic layouts, responsive single-column flow, mobile checkout and device-local density settings; allow short desktop viewports to scroll without a constrained checkout panel.
- Associate New Order field labels with existing controls and provide visible keyboard focus.
- Show red invalid amount borders for Collect Payment and New Order, preserving the existing inline error and toast respectively; clear the border on editing or successful validation.
- Preserve service selection, pricing, ledger, storage, printing, authentication and operational logic.


### v16.5.10-dev.2.2.5 — Modular counter workflow

- Add independent customer identification, payment defaults, advanced-field visibility and previewable configuration presets with tracking safeguards.
- Preserve existing configuration until explicitly changed. Anonymous orders do not create customer master records; identify an anonymous order when a subsequent payment requires it.
- Reuse shared receipt/label prompt preferences in General. Retain manual printing, transaction navigation and release.
- Exact defaults follow the order total including transport and reviewed bulk totals; manual amounts stay manual. Reset order-entry fields after confirmation.
- No ledger calculation, receipt format, printer bridge, reconciliation or storage-key changes.


### v16.5.10-dev.2.2.6 — Modular workflow corrections

- Consolidate preset and order settings under Operations alongside existing tracking controls; keep shared counter print preferences in General.
- Derive the selected preset from actual settings, including Custom, and show persistent blocking reasons with no partial changes.
- Restore the missing transaction add-on action using enabled catalog transaction add-ons and append-only charge snapshots. Show added charges in transaction details and reuse existing receipt and balance logic.
- Retain tracking guards, payment policy, ledger, release, printer integration and reconciliation.


### v16.5.10-dev.2.2.7 — Compact counter and unified add-ons

- Compress New Order spacing while preserving density modes and existing touch controls; convert binary workflow/printing settings to switches and use red for blocked settings.
- Itemize preordered extra cycles in the cart and new transaction snapshots; recover historical cycle rows only when stored amounts reconcile. Reuse charge breakdown for transaction details and receipts.
- Unify transaction and load add-on selection. Untracked orders receive charge-only add-ons; tracked orders require an eligible load for load-specific charges and queue additional cycles without replacing active machine assignments.
- Preserve untracked load status during reconciliation, including repair of stale waiting stages. Retain tracked recovery, release, payment collection and printer integration.


### v16.5.10-dev.2.2.8 — Cash tender and shared customer selection

- Allow cash tender above the amount due in New Order and Collect Payment; store applied amount, tendered cash and change separately per payment. Preserve ledger totals and GCash overpayment restrictions.
- Show live applied amount, change and remaining balance, with Exact and common cash shortcuts. Preserve existing default payment configuration.
- Reuse customer lookup, recent suggestions, name/phone search and selection in both workflows. Persist identification only after successful payment; retain existing master customer and delivery details.
- Include tender and change in transaction details, audit and receipt/reprint paths, including browser printing. Legacy entries remain unchanged; do not invent historical tender.


## v16.5.10-dev.2.2.9 — Counter Workspace
- Modern layout: directly accessible services, order summary, optional customer/add-on/discount/order option editors, existing consumables editor, scroll cues and phone summary shortcut. Classic retained.
- Dynamic cash denominations in New Order and Collect Payment; pointer-origin-aware customer suggestion dismissal.
- Existing ledger and storage keys retained. Device and hardware acceptance required before Stable promotion.


## v16.5.10-dev.2.2.10 — Owner reports and checkout dock
- Modern checkout uses a single body-level fixed dock, visual viewport tracking, dynamic content clearance and modal/login visibility. Classic returns the original controls to their prior location.
- Owner reports use Philippine calendar dates. Sales are current non-cancelled order values grouped by creation date; collections use applied payment amounts grouped by recording date across active, released and cancelled records. Outstanding is current, not historical. Later amendments/cancellations can revise earlier order-date sales. Separate sales and collections CSVs use the same selected period. No invented legacy payments or dates; incomplete data is disclosed.
- Newly cancelled orders retain a report snapshot; existing ledger, release rules and storage keys are retained. No payment verification or accounting-close feature is introduced.

## v16.5.10-dev.2.2.11 — Backup restore safety candidate

- Fixed the inventory migration helper scope used by backup restore.
- Validate and stage supported backup data before replacement; preserve existing state when migration or persistence fails.
- Automated export, restore, rollback, historical-format, upgrade, and offline regression checks run locally with synthetic data. Physical acceptance is pending; automated checks used synthetic data only.
