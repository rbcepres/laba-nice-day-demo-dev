
## .25 date-range selector uses existing report model — 2026-12-16

Owner conditionally authorized date presets/custom range if they reuse existing filtering without financial-rule or architecture changes. Inspection found a single Dashboard selector feeding `reportTotals` and both sales/collections CSV exports. The local .25 candidate extends that selector and the existing inclusive date predicate; it does not filter operational Transactions or change order-date sales, payment-date collections, current outstanding balances, or undated legacy inclusion. It preserves Single Date and uses Asia/Manila date-only boundaries with Monday–Sunday weeks. Candidate remains unpublished until automated regression completes.
# Stable v16.5.11 release decision — 2026-12-16

- **Owner-approved:** promote the physically accepted DEV v16.5.10-dev.2.2.25 candidate as Stable v16.5.11. Keep the production custom domain, DNS, HTTPS and Pages settings unchanged.
- **Prepared implementation:** fast-forward commit `8495c3e58cd8fe8e9dd8bbb6cf05bf9386c723bd`, based on Stable custom-domain commit `b7aef408cbc1e680aa85cef9e239a09225793a6b`. Normalize app/export metadata to 16.5.11 and SW cache to `lnd-demo-v16.5.11`; retain CNAME, manifest and icons; add linked v24/v25 assets and the viewport diagnostic.
- **Safety finding:** existing Stable and candidate both use schema version 21; no schema version migration or storage clearing is introduced. Rollback target is `b7aef40`, which preserves the custom domain but cannot roll back browser-local data changes.
- **Release procedure:** do not push until a fresh current Stable JSON backup is saved off-device and verified accessible. The last owner confirmation predates the current Stable app state. This is a release safeguard, not a request for renewed deployment approval.
- **Physical acceptance:** DEV .25 focused physical acceptance is owner-confirmed PASS. Production-origin physical acceptance remains open until owner tests the new Stable PWA origin.

## v16.5.12 prior decision gates — superseded 2026-12-16

The former customer lifecycle and Packaged inventory approval gates were closed by the owner’s latest instruction. The approved policy and implementation scope are recorded at the top of this document. DEV implementation is authorized; DEV publication still requires separate approval. Stable v16.5.11 is unchanged and production physical acceptance remains open.
# Decisions approved 2026-12-16 — customer lifecycle and Packaged inventory

- Owner approved customer deletion, archival and restoration rules: Owner and Sys Admin only; attendants retain customer create/edit permission. Permanently delete only unused customers with no transaction (including canceled), payment, balance or linked business dependency. Audit-only references do not disqualify deletion; preserve the audit event and its customer identification snapshot, actor, timestamp and reason so history renders without a customer row. Archive dependent customers. Archived entries stay out of normal selection and duplicate suggestions; Customers has an Archived filter and restore action. Confirmation and audit entries are required. Restore never merges duplicates.
- Owner approved Packaged inventory accounting: use the existing inventory engine; package opening is an auditable zero-net transfer, while consumption is a separate deduction. Keep unclassified stock represented across mode changes. Automatic package opening is the default; attendant selection is an owner-configurable alternative.
- Automatic package choice consumes opened stock first, chooses the smallest sufficient single package, otherwise chooses the fewest packages that cover the remaining amount, minimizes excess among equal-count solutions, and uses stable package-ID ordering to break ties. A bounded deterministic fallback is used if the search limit is reached.
- Owner approved packaging reconciliation: owner/admin only, atomic, nonnegative, whole unopened-package counts, reason required, before/after quantities, actor and timestamp recorded. It must preserve the total; real shortages or excesses use Stock Adjustment.
- Package transfers, consumption, failed deductions and retries must remain atomic and idempotent. No partial stock deduction or consumed marker is acceptable.
- These approvals authorize DEV implementation and local automated verification only. DEV publication requires separate approval. Stable v16.5.11 remains the production baseline; its physical acceptance is still pending.

## LND Classic adoption and LND Online sequencing — owner direction, 2026-12-16

- LND Classic remains under active development until the shop adopts it as its primary operational system. Do not designate v16.5.14 or another forecast version as final.
- After successful adoption, allow 1–2 additional weeks of real shop use and feedback-led refinements before freezing features, business workflows and UI/UX with owner approval.
- Shop readiness, reliability, usability, financial and inventory accuracy, local authentication, and complete backup/recovery are priorities.
- Do not begin LND Online v17 implementation until the final Classic baseline is owner-approved. Architecture planning/documentation may continue; no online infrastructure provisioning or parallel application development is authorized before that gate.
- Freeze evidence must cover accepted features/workflows, UI/UX and role permissions, financial/inventory rules, printing, data schema/migration requirements, automated regressions, and owner physical acceptance.
- Online is expected to preserve the accepted Classic experience while introducing the approved Supabase-based offline-first architecture and online capabilities; this records direction, not infrastructure selection or provisioning approval.
