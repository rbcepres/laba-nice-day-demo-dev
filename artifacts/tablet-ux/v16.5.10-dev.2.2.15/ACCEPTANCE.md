# v16.5.10-dev.2.2.15 — Tablet UX Acceptance

Status: published to DEV and verified. Pages source commit `e2450f8a341c7545fef9422354ea83e6de0106c6`; Pages build and GitHub deployment workflow succeeded; live app and service-worker cache version both matched `.15`. Parent rollback baseline: v16.5.10-dev.2.2.14, commit `677519016eb2198a6f48de58a02434ea9d2a9f9b`.

## Scope delivered

- Transactions: eligible Collect Payment and Release Order actions are directly visible; overflow retains lower-frequency actions without duplicating them. Existing handlers preserve payment, release, role, status and confirmation checks.
- Active transaction cards use bounded responsive columns and preserve narrow single-column behavior.
- Main navigation has consistent compact icons, labels and touch-sized controls; Audit Log is last.
- Landscape Settings uses the main navigation rail, a vertical Settings category column and the active content panel; narrow viewports retain the adaptive layout.
- Missing setting fallbacks and fresh installation/reset defaults resolve to Sales Recorder, demo labels off, receipt prompt off and label prompt off. Explicit saved values are preserved during upgrade.
- Operations Snapshot is hidden when operational tracking is disabled and shown when enabled.
- Landscape Customer & Service places service selection above customer details; repeated expand/collapse did not move service controls beyond subpixel geometry noise.

## Verification

- 41/41 Playwright tests passed in the final consolidated run, one headless worker, local port 4174, isolated browser contexts and synthetic data. This includes the retained 34 regression checks plus 7 targeted refinements checks.
- Coverage retains financial calculations, payment and release workflows, backup/restore, offline/persistence, service worker, upgrade/rollback, keyboard viewport, landscape/portrait/phone responsiveness and Printer Bridge integration with a stub.
- Targeted geometry includes 1097×634, 1024×600, 1180×800, 1280×800, portrait and phone.
- Populated New Order, single transaction and multiple transaction screenshots are stored beside this record.
- Inline JavaScript parsing and `git diff --check` passed.

## Not verified by automation

Physical tablet usability, Android keyboard overlays, touch behavior, printing, Printer Bridge hardware behavior and physical offline operation still require the pending owner acceptance session. No deployment was performed.
