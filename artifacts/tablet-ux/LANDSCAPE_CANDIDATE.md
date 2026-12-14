# LND landscape candidate acceptance record

- Candidate: `v16.5.10-dev.2.2.13`
- Parent baseline: DEV `.12`, commit `25afe1993c7e6753306f0f016bb641b3a4406c57`
- Worktree: `feature/tablet-landscape-v16.5.10-dev.2.2.13`
- State: local candidate; DEV publication not requested in this turn
- Service worker cache: `lnd-demo-dev-v16.5.10-dev.2.2.13`
- MVP gate: Gate 4 of 6; automated coverage is complete, physical tablet acceptance remains open

## Landscape work

- Owner Dashboard: six compact KPI cards; existing order and collection summaries side by side; existing order register uses available width. Metrics and financial definitions are unchanged.
- Transactions: active orders use two columns when there are multiple orders; a single order uses the full row. Released history retains its existing columns and actions.
- Customers: existing list uses the available table width. Customer records continue to use the existing edit modal.
- Operations: machine groups use two columns; existing release/fulfillment panels and wash/dry/fold queues keep their current actions. The grid layout applies only while Operations is active and enabled.
- Settings: categories use four columns at the medium landscape width and eight at the wide breakpoint. Existing settings panels and role restrictions are unchanged.
- Inventory: existing stock and container cards use three columns; movement rows use the available width.
- Audit Log: existing entries wrap within the content width.
- Portrait and phone retain their existing navigation and content flow. Regression checks found no horizontal page overflow at the tested sizes.

## Tablet diagnostic

`tablet-viewport-diagnostic.html` is linked from Settings → General. It reports CSS viewport, DPR, orientation, standalone mode, screen size, and visual viewport/keyboard change. It has no storage writes, telemetry, or business data. Open it from the installed PWA to measure standalone dimensions, then tap its text field to observe the keyboard-sized viewport.

## Regression evidence

- Recovered the previous 19-test suite and server from local Git commit `d70ec88`; its original report showed 19/19 passing.
- Reconciled its assumptions for the current layout: wide customer fields replace the hidden customer shortcut, an already-active workflow preset needs no apply click, the checkout assertion checks fixed geometry rather than its old DOM parent, and backup metadata follows the current app version.
- Final consolidated run: **31/31 passed** (24.6 seconds), one headless worker, Chromium, local port 4174, synthetic browser state. This comprised 19 recovered acceptance checks, 10 tablet UX checks, and 2 responsive screen/diagnostic checks.
- Coverage includes financial rules, cancellation and retained payments, backup/restore, Stable `.16.5.9` synthetic upgrade and rollback, service-worker replacement, offline persistence, bridge UI stubs, responsive screens, checkout, modal previews, and fresh/saved preference behavior.
- Landscape page screenshots are in `pages/`; `.13` New Order after screenshots are in `v16.5.10-dev.2.2.13/after/`. The accepted `.12` screenshot set remains unchanged in `after/`.

## Remaining owner acceptance

- Approve publishing `.13` to DEV, if ready for the tablet.
- On the Infinix tablet, open Settings → General → Tablet viewport diagnostic in the installed PWA. Record CSS viewport dimensions, DPR, orientation, standalone status, and visual viewport dimensions with the keyboard open.
- Physically verify that the New Order three-panel breakpoint activates at the measured viewport and that the other page layouts, touch targets, and keyboard behavior remain comfortable.
- Complete the separate physical Printer Bridge and printer acceptance. Browser tests do not establish hardware acceptance.

No Stable deployment, Printer Bridge modification, backend change, financial-rule change, or actual business-data access occurred.
