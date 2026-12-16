
## .25 date-range selector uses existing report model — 2026-12-16

Owner conditionally authorized date presets/custom range if they reuse existing filtering without financial-rule or architecture changes. Inspection found a single Dashboard selector feeding `reportTotals` and both sales/collections CSV exports. The local .25 candidate extends that selector and the existing inclusive date predicate; it does not filter operational Transactions or change order-date sales, payment-date collections, current outstanding balances, or undated legacy inclusion. It preserves Single Date and uses Asia/Manila date-only boundaries with Monday–Sunday weeks. Candidate remains unpublished until automated regression completes.
# Stable v16.5.11 release decision — 2026-12-16

- **Owner-approved:** promote the physically accepted DEV v16.5.10-dev.2.2.25 candidate as Stable v16.5.11. Keep the production custom domain, DNS, HTTPS and Pages settings unchanged.
- **Prepared implementation:** fast-forward commit `8495c3e58cd8fe8e9dd8bbb6cf05bf9386c723bd`, based on Stable custom-domain commit `b7aef408cbc1e680aa85cef9e239a09225793a6b`. Normalize app/export metadata to 16.5.11 and SW cache to `lnd-demo-v16.5.11`; retain CNAME, manifest and icons; add linked v24/v25 assets and the viewport diagnostic.
- **Safety finding:** existing Stable and candidate both use schema version 21; no schema version migration or storage clearing is introduced. Rollback target is `b7aef40`, which preserves the custom domain but cannot roll back browser-local data changes.
- **Release procedure:** do not push until a fresh current Stable JSON backup is saved off-device and verified accessible. The last owner confirmation predates the current Stable app state. This is a release safeguard, not a request for renewed deployment approval.
- **Physical acceptance:** DEV .25 focused physical acceptance is owner-confirmed PASS. Production-origin physical acceptance remains open until owner tests the new Stable PWA origin.
