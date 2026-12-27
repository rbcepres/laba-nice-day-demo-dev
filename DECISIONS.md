## INT-02 — single authorized cloud backup device — 2026-12-20

- Approved Option A for Classic v16.5.14: one authorized cloud-backup device per environment. Manual portable backups/restores and configuration-only export/import remain available on any device.
- Replacement pairing is owner-authorized, preserves the existing dataset ID and backup history, revokes the previous device, cancels its tracked upload sessions, and requires dataset restore before enabling new uploads. Revocation never deletes historical Drive backups.
- Worker/D1 enforce active-device authorization, server-controlled retention and backup operations. Google access tokens are refreshed server-side and never returned to the tablet. A short-lived single-file resumable upload capability can remain usable until its Google session expires; it cannot list, download, overwrite or delete unrelated/history files. This bounded in-flight limitation is accepted and disclosed.
- Multi-device cloud writers, multi-dataset histories, independent cloud copies, synchronization, merge and multi-key management are deferred to v17 reassessment with the synchronized database architecture; these are not Classic defects.
- DEV only: existing `workers.dev` callback, Personal-mode OAuth client, `drive.file`, owner authorization from Mac. No Google JavaScript origin required for this server-side flow. Dashboard credentials were retained during Wrangler deployment using `--keep-vars`; no OAuth/server secret values are stored in the repository or exposed in conversation.

# v16.5.13 Local Authentication integration — owner approval

## INT-02 Backup & Recovery decisions — 2026-12-19

- Routine automatic backups use a non-extractable locally stored root key; a portable owner recovery envelope is protected with an owner-held passphrase. Setup verifies the passphrase and off-device copy; the phrase is never stored. Changing the phrase creates a newly wrapped envelope without changing the data-encryption key or invalidating backups. Loss of both the device key and a recoverable envelope/passphrase means encrypted backup loss. The key is not hardware-backed; same-origin code can invoke it.
- A minimal DEV-only Cloudflare Worker + D1 broker is approved for OAuth code flow and unattended Google token renewal. Require `drive.file`, PKCE/state/nonce, owner identity binding, encrypted server-side refresh token, one-time device pairing, proof-of-key requests, revocation and short-lived access tokens. Tablet encrypts backup before direct Drive upload. Worker must never store business backups, local PINs or recovery phrases. CORS is not authentication. No Production provisioning, paid service, or shared DEV release while INT-01 physical acceptance is pending.
- Current published free limits support expected low-volume DEV use: Workers 100,000 requests/day and 10 ms CPU/request; D1 5 million rows read/day, 100,000 rows written/day, and 5 GB. Account plan and usage remain to be inspected. D1 usage beyond Free quotas fails closed until quota reset; paid overage is not authorized. Sources: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/).
- Google uses a Web OAuth client with a callback on the DEV Worker. `drive.file` is per-file and currently classified non-sensitive. Owner authorization from Mac is preferred. External OAuth Testing status causes seven-day refresh-token expiration when Drive scopes are used; consent must be In Production before unattended renewal acceptance. Sources: [Drive scope](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [OAuth offline access](https://developers.google.com/identity/protocols/oauth2/web-server), [refresh-token expiration](https://developers.google.com/identity/protocols/oauth2).
- Secrets must be entered directly in Cloudflare's secret manager after exact callback discovery. Never send secrets in chat, commit them or expose them in logs. Current connector cannot read Worker/D1/billing metadata or write DEV resources, so provisioning has not started. The exact callback is unknown until the Workers account subdomain is queried.

- Owner approved implementation of AUTH-01–AUTH-07 and integration after .36 finalization. Preserve the browser-local operational-security scope and its documented limitations; do not add inactivity/background locking, server infrastructure, new permission framework, broad encryption or new business rules.
- Reconcile from authentication checkpoint 7ed8f4db18fab945058f0eec4dfb976cbd05ce15 (feature branch feature/v16.5.13-local-auth, original base bd24465dcfadb892af08fcc527b185b224b458a5) onto accepted .36 baseline 29f02fd528ef115c60b4e0373c14ba2005963d08 / release documentation checkpoint 35bb9cb36046e8dafb7de226ef90e9cedc644a10.
- Maintain temporary integration branch/checkout /private/tmp/lnd-auth-integration-v16.5.13, integration/v16.5.13-local-auth. Keep INT-01 open until integrated automated/physical acceptance and verified merge-back into canonical DEV main.
- .36 owner physical inventory acceptance Sections A–D is PASS. Earlier non-inventory .27 physical deferrals and Stable production physical smoke remain open. Stable v16.5.12 is unchanged.

## INT-01 integrated candidate verification — 2026-12-19

- Integrated application/test candidate `f95343538d5139d4494fe6a8c8b73d265bec96d9`, version `v16.5.13-dev.2.2.14`, combines approved auth checkpoint `7ed8f4db18fab945058f0eec4dfb976cbd05ce15` with owner-accepted .36. It preserves the inventory engine and workflows.
- The integrated candidate passed 40/40 inventory-engine tests and 184/184 full Playwright regressions using one worker. Final focused integration checks passed 4/4. Auth and scoped approval dialogs were captured and visually inspected at tablet dimensions.
- Publication follows existing standing DEV authorization after exact app/SW equivalence and release safeguards. .36 remains immediate rollback. Owner physical acceptance and merge-back remain required before INT-01 can close. Stable is not modified or promoted.


# DEV .36 approved inventory UX refinement — 2026-12-19

- Owner authorized a targeted inventory-only visual and interaction refinement after .35 feedback. Keep the compact anchored overflow popover; add subtle action separators; tapping the active anchor toggles closed; opening another replaces it.
- Replace package quantity-textbox-first selection with touch-friendly single-package choice cards and accessible steppers for explicit mixed/multi-package plans. Retain direct quantity entry when useful, every package-selection policy, FIFO, atomicity, cancellation and shortage exception behavior.
- Apply a consistent inventory modal header/body/footer pattern with independently scrolling content, stationary actions, clear unit/quantity groupings, larger touch controls and inline required-reason validation that preserves fields and keeps the modal open.
- No inventory business rule, stock accounting, permissions, payment/release behavior or persistence architecture is changed. No Stable, Printer Bridge, Local Authentication, Hybrid Lab or LND Online work is included.
- Verification is on immutable candidate `29f02fd`: engine 40/40, Playwright 170/170, 1 worker. Screenshots were visually inspected at tablet landscape, reduced height, keyboard-height and phone viewports. Publication follows existing standing DEV authorization. Keep .35 as rollback; physical acceptance follows publication.

## .25 date-range selector uses existing report model — 2026-12-16

Owner conditionally authorized date presets/custom range if they reuse existing filtering without financial-rule or architecture changes. Inspection found a single Dashboard selector feeding `reportTotals` and both sales/collections CSV exports. The local .25 candidate extends that selector and the existing inclusive date predicate; it does not filter operational Transactions or change order-date sales, payment-date collections, current outstanding balances, or undated legacy inclusion. It preserves Single Date and uses Asia/Manila date-only boundaries with Monday–Sunday weeks. Candidate remains unpublished until automated regression completes.
# Standing DEV publication authorization — 2026-12-17

**Owner-approved.** Publish DEV candidates automatically within the approved scope after required tests pass, no release-critical blockers remain, the previous published DEV release is retained as rollback, and data/backup/release safeguards are satisfied. Afterward verify live app version and service-worker cache, run applicable deployment smoke checks, and update documentation and acceptance records. Physical acceptance follows publication when applicable. Stop for owner approval if explicitly requested, a test/safeguard fails, material scope or risk decisions arise, or Stable promotion is proposed. Stable promotion remains a separate approval gate. Authorization continues until the owner revokes or supersedes it; it does not waive safeguards or authorize out-of-scope changes.

# Stable v16.5.11 release decision — 2026-12-16

## Hybrid Lab H8 cross-project reference — 2026-12-17

Fold 7 H8 native Android printing and diagnostics belong to `lnd-hybrid-lab`, not LND Classic, Printer Bridge v0.3.2.3, or Web Bluetooth. The owner reports completion at Hybrid Lab checkpoint `5e58cf6`. No LND Classic requirements, acceptance gates, or implementation status change from that result. Bridge-versus-native comparison remains deferred; no diagnostics implementation is authorized in LND Classic, Printer Bridge, or a separate tool.

## DEV and Stable visual identity boundary — 2026-12-17

- **Owner-directed:** give LND DEV a permanent visible distinction without changing Stable.
- **Implemented in unpublished .32 candidate:** DEV manifest name `Laba Nice Day DEV`, short name `LND DEV`; orange LND install/maskable/favicon icon variants with a visible `DEV` badge; small header indicator gated to the canonical DEV Pages path.
- **Identity preservation:** keep the existing manifest file URL, relative start URL and scope, standalone display, effective identity (no explicit manifest `id` existed), local storage, service-worker scope/registration and origin isolation. New DEV-only filenames are referenced only by DEV manifest/runtime paths and DEV cache.
- **Stable guard:** do not copy DEV manifest or `dev-*` icons into Stable promotion bundles; verify production manifest/icon references and confirm the header indicator is absent at the Stable URL. See `DEV_BRANDING.md`.
- **Acceptance:** local automation is complete (2 targeted, 30 inventory engine, 150 Playwright); existing Android launcher metadata may update separately through Chrome's manifest update flow. Keep the existing app and data; no uninstall/site-data clearing. Physical .32 identity check remains pending publication and owner acceptance.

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
# Inventory subsystem redesign — owner-approved — 2026-12-16

- Replace the previous Disabled/Basic/Packaged/Advanced direction with Disabled, Basic and Packaged only. Packaged extends Basic; there is one shared inventory engine. Advanced and dispensing-container workflows are retired from active UI and operations.
- Preserve the existing Classic static HTML/JavaScript/PWA and browser-local persistence. No online backend or framework migration is part of this scope.
- Use stable product IDs and normalized fixed-point quantities. Packaging belongs to products as optional package definitions; all opened/loose quantity is shared per product. Stock total is derived from loose/opened stock and unopened packages.
- Migrate Advanced to Packaged only after the exact old balance formula is verified per product. Preserve original data/movements as provenance; container balances become shared loose stock without double counting. Ambiguous/malformed data fails closed with the prior state preserved.
- Basic→Packaged represents all current Basic stock as loose/unclassified with no invented unopened package counts. Packaged→Basic collapses to one quantity while retaining definitions/history; later Packaged re-entry starts with loose stock, requiring physical reconciliation. Disabled retains data, hides operational controls, disables deduction and has authorized read-only history.
- Package selection minimizes package count, then excess total, then stable package-ID order. Opening is a zero-net transfer; consumption is separately recorded. Atomic preflight, idempotency and audit movements are required.
- Owner selected automatic package opening by default; attendant selection is configurable and only prompted when opening is required. Owner packaging reconciliation preserves total stock; actual discrepancies use Stock Adjustment.
- Attached owner mockup is the approved visual direction, refined by the text requirements in the 2026-12-16 request. Do not surface a mode toggle on the Inventory page.

These decisions supersede earlier project documents that described active Advanced mode, container tabs/actions, or keeping Advanced as a hidden mode. Historical records remain intact as project history.
## Owner-approved inventory redesign superseding prior mode decision — 2026-12-16

- Decision: Active modes are Disabled, Basic, and Packaged. Packaged is an extension of Basic. Advanced inventory is retired from active workflows; no hidden operational Advanced mode or container workflows are retained.
- Decision: One shared engine owns stock configuration, balances, movement ledger, consumption planning, package selection, reconciliation and persistence. Basic products may have one loose balance; Packaged products may add optional package definitions, integer unopened counts and one shared loose/opened quantity.
- Decision: Existing .27 installations with a missing mode historically used Advanced; migrate those balances into Packaged after reconciliation. Fresh installs use Basic. Conversion between Basic/Packaged preserves total quantity and does not restore stale package counts. Disabled preserves records and prevents new deductions.
- Decision: On a washer assignment, inventory deduction must be executed only by the new engine. Legacy UI wrappers must not mutate stock independently.
- Evidence: Owner requirements in the inventory subsystem redesign request; implementation and current focused evidence are in `INVENTORY_ARCHITECTURE.md` and `ACCEPTANCE.md`. Candidate .28 is not published; full regression remains pending.

## Inventory adapter validation finding — 2026-12-16

- Decision: explicit consumption units must match the configured product base unit (recognized same-unit aliases are accepted); unsupported/incompatible units fail before engine execution and leave stock, movement history and completion markers unchanged. Stored historical plans without a unit field remain supported for compatibility.
- Evidence: retained malformed-plan regression initially exposed that the adapter discarded the supplied `unit` while mapping order plans, allowing a `pieces` quantity to reach a liquid product. The adapter now validates before mutation; the focused regression group passes. This is an implementation correction under the owner-approved unit-integrity requirements, not a change to business quantities or financial rules.

### Candidate .29 validation checkpoint — 2026-12-16

The first immutable redesign candidate .28 was not release-ready. Candidate .29 (`d4c3079708b7a165266b7f69d87d9aa8e8dd8fc5`) is the current automated candidate. It passed 27/27 engine and 141/141 browser regressions, with no skipped/flaky/unexpected results. Nine obsolete Advanced/container UI cases were replaced by redesigned engine/UI coverage. No publication or physical acceptance follows from this evidence; owner approval is required for DEV deployment.
# Decision — .30 physical acceptance closes inventory I8; inventory resets proceed in .31

- **Owner-approved:** all 15 physical inventory acceptance items on DEV .30 passed without exception. .30 is the accepted inventory baseline; close I8. This does not close non-inventory physical acceptance deferred from .27.
- **Owner-approved:** proceed with inventory-only Reset Stock Quantities and Reset Inventory Configuration in the next DEV revision, no additional publication approval required within scope.
- **Implementation guardrails:** require owner/System Administrator authorization, full backup download and off-device acknowledgement, explicit typed confirmation and reason; preserve historical movements and business records; archive instead of delete referenced product/package IDs; use the existing engine and atomic persistence; clear affected active defaults and pause deductions until setup is restored; block configuration reset when an active order still references a product being archived.
- Stable remains v16.5.11; do not change Stable, Printer Bridge, or GuestPix.

# Release record — DEV .31 published; Stable untouched

- DEV .31 was published to the existing Pages `main`/root source. Release commit `412c7ca`; build `1472967597` reports built. App candidate `470043c` corresponds to final 30/30 engine + 148/148 Playwright test tree `5e51829` at the application-file level.
- Live version/cache, offline reload and DEV/Stable origin isolation checks passed. Published .30 is the immediate rollback target. Stable v16.5.11 and production domain are unchanged.
- No physical acceptance is claimed for .31 reset controls; this does not alter the owner-passed .30 inventory acceptance or deferred non-inventory acceptance.
# DEV .33 persisted-settings and demo-label disposition — 2026-12-17

- Owner-authorized .32 physical findings were addressed without changing Stable or resetting saved data. The Inventory settings failure was an initialization-order defect: a fixed settings panel list was captured before the redesigned Inventory panel was created. Tab activation now resolves current panels dynamically; settings render a safe, visible diagnostic before inventory health handling.
- Persisted account display names are identity data, even if they contain “Demo”; only the generated DEMO badge is suppressed by Show demo labels. DEV badge/launcher identity is independent of this preference. Payment safety warnings remain intact.
- Physical confirmation remains required on the affected installed PWA. No clearing data/reinstallation is an initial recovery step.
## .34 package-level opened-stock attribution — owner-approved — 2026-12-18

- Packaged inventory tracks unopened count and FIFO opened lots for each packaging definition. Product total is derived across package reserve, attributed opened stock and any loose stock. No container/dispensing workflow or retired Advanced mode is reintroduced.
- Existing shared opened quantity migrates once to a configured package by this approved basis: valid preferred package; otherwise reliably identifiable latest opening; otherwise largest configured package with deterministic tie-break. This records an attribution assumption, preserves exact totals/counts and historical records, and creates no fake opening/consumption movement. Owner Packaging Reconciliation can correct attribution with a zero-net audited event.
- Preferred packaging is a shared product preference. Remember Preferred is the default policy; Always Confirm and Fully Automatic remain available. Existing opened stock is consumed FIFO before package selection. Package plans are validated before commit and preserve atomic shortage/cancellation/idempotency behavior.
- Packaged presentation is simplified to By Packaging (default on .34 upgrade/new user) and By Product; view preference is per user. Basic and Disabled modes and their safe conversions remain.
- This approval authorizes the stated .34 DEV implementation/publication only. Stable v16.5.11 is unchanged; no LND Online, Hybrid Lab, Printer Bridge or other project scope is included.

## DEV .35 — physical-stock exception rule — 2026-12-18

The owner approved explicit attendant confirmation of sufficient physical stock as the only exception to the prior strict recorded-stock shortage block. A shortage dialog must show every affected product's required, recorded available and shortage amounts, optional packaging observation, and require a checked confirmation before continuing. No owner PIN is required. Cancel leaves order/stage and stock unchanged. The engine deducts only recorded stock, stores the unaccounted remainder in an auditable exception, never invents stock, and commits records/markers atomically. Owner review resolves with a reason and optional references to real corrective movements; replenishment alone never resolves or causes deferred deduction. Returns may reverse only recorded deductions, never unaccounted use.

Package-opening choice remains separate from physical stock confirmation. Existing opened stock is consumed first; package choices are committed only with the consumption operation. A canceled stage package prompt clears pending confirmation/observation state.

The owner-facing reconciliation permission was missing from the owner role despite the engine action being present; `.35` adds the existing reconcile permission for Owner. No permission is added for attendants. Inventory exceptions are additive to the existing model v2 (`exceptions: []`); first-open migration is versioned and preserves existing records. Reset/mode conversion and supported JSON backup/restore must retain exception history.

## 2026-12-18 — .35 insufficient-stock exception verification status

Owner-approved rule: an attendant may proceed through a recorded shortage only after confirming they checked physical stock and it is sufficient. The engine deducts only recorded availability and records the remainder as unaccounted consumption in a linked exception. No stock is invented and an unconfirmed/cancelled attempt makes no changes. Owner review is an audited resolution, not a deferred deduction.

Implementation and 40/40 engine tests are present in the isolated `.35` worktree. Browser verification is blocked by local fixture startup (port 4174 denied in sandbox; elevated Chrome CDP fixture exceeded its 10-second startup bound with no stderr). This is not an application failure or a passing browser result. DEV publication is withheld pending browser regression.

## .35 checkpoint and browser-fixture diagnosis — 2026-12-18

The approved code/docs/tests are preserved locally at checkpoint commit `79dc762`, labeled unverified. The Playwright Chrome fixture was updated to a bounded 45-second wait with health checks and launch diagnostics. Standalone smoke tests failed for both installed Chrome (45 seconds, no DevToolsActivePort, empty stdout/stderr, child remained alive until task cleanup) and bundled Chromium (20-second Playwright launch timeout using remote-debugging-pipe). This evidence indicates a host/browser-process startup problem rather than an LND application failure; the underlying host cause remains undetermined. No full suite or publication is permitted until a minimal browser smoke passes.

## .35 verification findings — 2026-12-18

Published `.34` source confirms INV-13: insufficient stock caused `deduction()` to return `pending` without committing the all-or-nothing stock movement. The New Order confirmation path invoked that function but discarded its result, then persisted the order anyway. Thus the defect was an order/stock workflow split, not partial stock deduction or a completed-consumption marker. The owner observed successful order confirmation without an exception prompt. `.35` now gates confirmation on explicit physical-stock confirmation and atomically records available stock deductions plus an exception for the shortfall.

During `.35` verification, JSON restore also exposed a stale in-memory inventory engine after replacing state. Restore now reinitializes the engine only after persisted state replacement; rollback reinitializes from the preserved state. Regression verifies immediate engine and persisted restoration. The focused suite passes 17/17; full regression remains pending.
# v16.5.14 Backup & Recovery — owner-approved scope and open decisions

- Approved: isolated parallel development; portable versioned backup including IndexedDB media; reusable encryption and storage adapter; Google Drive first provider; manual and best-effort automatic backups; full replacement restore with durable recovery; retention and UI per approved request.
- Approved constraints: no cloud secrets in public assets; no Stable changes; no publication over active v16.5.13 acceptance; no provider besides Drive; no backend/infrastructure provisioning without separate approval; credential-free backup and identity-safe restore remain mandatory.
- Confirmed feasibility: browser GIS does not provide refresh tokens; access renewal is a user-initiated event. Therefore fully unattended indefinite browser-only backup is not feasible. Any backend token broker is an unapproved option, not a selected implementation.
- Recommended open owner decision: key custody for passwordless scheduled encryption after initial setup. Option A: locally persisted non-extractable WebCrypto key plus an owner-held recovery envelope; convenient but only browser-local protection (same-origin code can invoke it). Option B: owner password unlock for each app session/manual run; simpler key custody but limits background/closed-app backup. Replacement-device recovery requires the external recovery secret in either design.
- No material business rules changed; no cloud credentials or infrastructure configured.

