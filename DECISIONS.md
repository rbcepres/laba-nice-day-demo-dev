
## .25 date-range selector uses existing report model — 2026-12-16

Owner conditionally authorized date presets/custom range if they reuse existing filtering without financial-rule or architecture changes. Inspection found a single Dashboard selector feeding `reportTotals` and both sales/collections CSV exports. The local .25 candidate extends that selector and the existing inclusive date predicate; it does not filter operational Transactions or change order-date sales, payment-date collections, current outstanding balances, or undated legacy inclusion. It preserves Single Date and uses Asia/Manila date-only boundaries with Monday–Sunday weeks. Candidate remains unpublished until automated regression completes.
