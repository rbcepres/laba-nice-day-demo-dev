# v16.5.10-dev.2.2.16 — Payment and Transactions Acceptance

Status: published and verified on DEV. Pages source commit `4347fe87ec82a3e6cd02eb2b6f2a398b6718372e`; Pages reports `built`; live app and service-worker cache both match `.16`. Parent and recoverable baseline: v16.5.10-dev.2.2.15, commit `e2450f8a341c7545fef9422354ea83e6de0106c6`.

## Automated evidence

- Consolidated Playwright regression: **50/50 passed**, one headless Chromium worker, synthetic data, dedicated port 4174; 38.8 seconds.
- Retained 41-test coverage and nine payment/transaction tests ran together.
- `git diff --check`, `node --check tests/payment-transactions.spec.mjs`, and `node --check tests/tablet-refinements.spec.mjs` passed.
- Final suite report: `/private/tmp/lnd-dev-2.2.16-final/playwright-results.json` (local temporary evidence).
- Populated Unpaid, Paid, and Released sections were captured in Cards and List views at 1097×634 under `transactions/`. Other populated and responsive screenshots are also retained in this candidate directory.

Coverage includes partial-payment preference and upgrade behavior, payment validation, Cash change, GCash and mixed-method labels, historical partial settlement, section transitions, released balances, canceled and incomplete legacy records, action eligibility, Cards/List preference persistence (including offline reload), service pricing, financial reports, payment ledger behavior, backup/restore, responsive layouts, keyboard viewport behavior, service-worker offline operation, and Stable-data upgrade/rollback simulation.

## Candidate behavior and known requirement gap

- Fresh Sales Recorder configurations default Allow Partial Payments to OFF. Existing saved configurations that lack the setting retain prior behavior; explicit stored values are preserved.
- Unpaid, Paid, and Released sections are separate. Paid orders are not automatically released. Released balances remain collectible when known; incomplete legacy balances are disclosed without guessing.
- Cards/List selection defaults to Cards and persists locally.
- Hand Wash defaults to PHP 100 for fresh catalog initialization. Existing saved service prices and historical order snapshots are preserved.
- **Prewash is absent from the current service catalog.** The request to set its default price to PHP 100 cannot be satisfied without owner direction on adding a service. No new service or business functionality was invented.
- Sales and Collections report definitions were not changed.

## Remaining acceptance

Physical tablet acceptance remains open: target-device transaction actions and layouts, native keyboard interaction, offline operation on the installed PWA, and physical Printer Bridge/receipt/label/drawer behavior. Automated or mocked printing is not physical printer acceptance.

Stable, Printer Bridge, backend, and GuestPix were not changed.
