# UX-MODAL-01 — Approved decisions and implementation handover

**Decision record:** 2026-12-25
**Disposition:** all 38 design decisions approved with the owner’s refinements below. Implementation is authorized in an isolated workstream; physical acceptance and release approval remain separate. No Stable promotion is authorized.
**Current release order:** Production readiness continues independently. UX-MODAL-01 is based on accepted DEV .23 and is excluded from every Production candidate.

The full refined requirements for all 38 IDs, including the complete G01–G05 constraints, are preserved in `UX-MODAL-01_OWNER_DECISION_DETAILS.md`. The matrix below remains the concise traceability index; use the detailed register as the normative design record where a short matrix entry omits a safeguard.

## Current release reconciliation

### Owner acceptance and G01 candidate — 2026-12-26

- DEV `.23` (`v16.5.13-dev.2.2.23`, application commit `9edaa4e01af4f75f4c311d742e6ad0592a2b681e`) is owner accepted. All six reported checks passed. `.22` evidence remains valid for unaffected scenarios.
- `.23` includes authentication activation deferral and credential compatibility, service-worker cache isolation, Edit User/PIN reset correction, and default consumable display/pricing correction. Enhanced authentication remains implemented and regression-tested, but disabled for the upcoming Production release pending future owner approval.
- G01 is developed from the DEV repository’s `.23` release line in `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`, branch `feature/ux-modal-g01-dev24`; Git common directory is `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`. The `.23` ancestry is verified. This checkout is separate from Production and physical acceptance worktrees.
- G01 application candidate is `v16.5.13-dev.2.2.24` at `cac3cd157be560dd77e7f8fe12bc69eaa8885612` before the review fixture/test and documentation checkpoint. The fixture is an unlinked, synthetic-only page using the actual G01 foundation; it reads and changes no shop records.
- Final exact regression: auth-disabled **61/61** at `artifacts/tablet-ux/host-side-runs/20261226T012144Z-38594-auth-disabled`; auth-enabled **47/47 engine** plus **227/228 browser** at `artifacts/tablet-ux/host-side-runs/20261226T012256Z-38915-auth-enabled` (one expected configuration-specific skip). Both use one managed Chrome worker and synthetic data. A prior disabled run had one pre-app-initialization timeout in an existing payment test; the immediate complete rerun passed 61/61. No tests or assertions were removed or weakened.
- G01 is not owner accepted until hosted physical acceptance. G02 remains gated on G01 physical acceptance. DEV publication is authorized after safeguards; Stable is not.
- Production remains **NO-GO**. The revised authentication-deferred Production candidate, fresh off-device backup, co-owner coordination, maintenance window and release-specific deployment approval remain outstanding. The physical rollback/forward-recovery rehearsal remains **NOT TESTED — owner-approved exception**.

The following are recorded handover references and have been reconciled against the current persistent worktrees and fresh verification:

- Accepted DEV `.21`: `v16.5.13-dev.2.2.21`; exact application commit `a4d528b4d4cf0b3d0d3eee9c52a6bd4637ff1949` was recovered and verified in persistent repository `/Users/rcepres/LND/worktrees/lnd-dev-recovery`, branch `feature/dev19-scroll-modal-audit`; the commit is an ancestor of the branch’s recorded `.21` acceptance/publication commits. Direct GitHub verification was blocked by DNS/network unavailability, so cached remote-tracking refs are not treated as a fresh remote check.
- Frozen Production candidate: `v16.5.13`, application commit `d4611941f0aa8928583a6959a5a0d0bed7bbfde0`; readiness documentation commit `d494de36eac62178ba4f6f867b4fc95498566dce`.
- Last public Stable baseline: `v16.5.12`, source commit `141ff414aa28b8f094eb7c9832f4ed8a8b1edd7c`. Read-only public checks on `https://lnd.rbcepres.com/` returned the `.12` app, manifest and service worker.
- Secure rollback-compatible build is prepared from `.12` in persistent worktree `/Users/rcepres/LND/worktrees/lnd-stable-v16.5.13-auth-rollback`, branch `release/stable-v16.5.13-auth-rollback`; app checkpoint `8d33bc2914558bf4d5cfec8bc0986815eb96392e`, latest documentation checkpoint `e7cac6b41c0ceab4f678e8a416f65314602cee4d` before the owner-policy update. Owner has approved this only as a temporary emergency fallback subject to physical PWA acceptance and release safeguards. No Stable deployment occurred.
- Candidate verification on 2026-12-25: 12/12 focused consumable tests, 47/47 inventory engine tests and 204/204 cumulative browser tests passed. Rollback gated synthetic suite: 2/2 focused and 2/2 cumulative tests passed. These do not imply Production readiness or owner approval.

**Production remains NO-GO.** A fresh, verified off-device business-data backup, coordinated maintenance window and explicit release-specific Stable approval remain required. Existing GCash proof and merchant QR images are same-origin IndexedDB data; the current JSON export does not include them. This limitation must remain explicit in the release handover.

The emergency rollback policy is now explicit: while the `.12` recovery build is active, continue only verified existing-order operations and normally pause new orders; a temporary exception to create new orders using `.12` pricing requires separate explicit owner authorization and advance co-owner/attendant notice. Track those orders and never reprice them on return to `.13`. See `ROLLBACK_PHYSICAL_ACCEPTANCE.md` and the rollback worktree runbook.

The focused separate-device PWA test is not yet physically accepted. Use the isolated local-origin environment in `ROLLBACK_PHYSICAL_ACCEPTANCE.md`; it does not deploy any artifact to public Stable. The exact accepted `.21` object has been recovered, removing that traceability gap. This does not change the current NO-GO: physical PWA acceptance, fresh off-device backup, co-owner maintenance coordination and explicit final deployment approval are still outstanding.

## Immutable decision register and traceability

Decision statuses below mean **design approved** only. They do not mean implemented, automatically verified, physically accepted or released.

| Immutable ID | Approved decision / trace target | Implementation group | Current status |
|---|---|---|---|
| UXM-D01 | Four variants: Compact, Form, Operational, Preview; retain specialized auth/printing and incremental migration | G01 | Owner accepted; DEV .28 physical 7/7 PASS |
| UXM-D02 | Context-aware hierarchy; concise purpose, useful details, clear consequences | G01 | Owner accepted; DEV .28 physical 7/7 PASS |
| UXM-D03 | Predictable secondary/primary actions; persistent footer for long dialogs; contextual labels | G01 | Owner accepted; DEV .28 physical 7/7 PASS |
| UXM-D04 | Landscape, portrait, phone, short viewport, keyboard and rotation behavior | G01 | Owner accepted; DEV .28 physical 7/7 PASS |
| UXM-D05 | One visible dialog preferred; preserve parent state; exact scoped approvals invalidated by material changes | G01 | Owner accepted; DEV .28 physical 7/7 PASS |
| UXM-D06 | Compact touch-first controls, approx. 44 CSS px where practical, appropriate steppers/selectors | G01 | Owner accepted; DEV .28 physical 7/7 PASS |
| UXM-D07 | Inline field feedback, persistent consequential failures, duplicate-submit prevention and truthful success | G01 | Owner accepted; DEV .28 physical 7/7 PASS |
| UXM-D08 | Contextual focus, safe Back/Escape, focus containment/restoration and accessible controls | G01 | Owner accepted; DEV .28 physical 7/7 PASS |
| UXM-F01 | “Choose supplies,” service/load context, concise usage/charge explanation, “Save load choices” | G02 | Owner accepted in .29 (12/12); refinements automated in G02 checkpoint |
| UXM-F02 | Separate Detergent/Fabcon groups; exact “Customer provided” and “None” alternatives | G02 | Owner accepted in .29 (12/12); refinements automated in G02 checkpoint |
| UXM-F03 | Paid serving stepper and direct entry; show configured mL/price; separate free mL | G02 | Rounded steppers, collapsed free extras and configured serving volume implemented; both auth regressions passed; focused physical retest deferred |
| UXM-F04 | Live “Stock to use” and extra-charge totals; show useful nonzero breakdowns and always show charge | G02 | Owner accepted in .29 (12/12); refinements automated in G02 checkpoint |
| UXM-F05 | Role-aware, reason-specific unavailable-extra guidance; hide unusable controls; never convert paid to free | G02 | Owner accepted in .29 (12/12); no new restriction rules |
| UXM-F06 | Preserve accepted package-opening behavior; accurately distinguish opening from consumption | G03-B | Implemented; cumulative auth-enabled and auth-disabled regression passed; physical acceptance deferred |
| UXM-F07 | “Correct recorded stock,” explicit Add/Remove, signed result preview, existing reason/role/audit rules | G03-B | Implemented with counted-stock parity and required reason; both cumulative auth regressions passed |
| UXM-F08 | “Correct package counts,” preserve rows, show totals, enforce zero-net reconciliation | G03-B | Implemented with live zero-net preview; both cumulative auth regressions passed |
| UXM-F09 | Explain exception, order/load/product, recorded discrepancy, finding and action; retain owner gate | G03-B | Implemented; historical and current stock context shown; both cumulative auth regressions passed |
| UXM-F10 | Accurately label JSON export and media exclusions; distinguish download from verified backup/restore | G03-D | Implemented; manual export and reset-backup tests passed in both cumulative configurations |
| UXM-F11 | Separate zeroing balances from archiving configuration; retain exact typed phrases and destructive safeguards | G03-D | Implemented; fail-closed backup and destructive safeguards retained; both cumulative regressions passed |
| UXM-F12 | Context-specific cash/GCash labels, visible pending and confirmed payments, no duplicate collection | G03-C | Implemented; synthetic pending GCash and amount-specific action regression passed in both modes |
| UXM-F13 | Distinguish no configuration, ineligible progress, no eligible loads and generic unavailability | G04-A | Implemented; focused and cumulative regression passed in both auth modes |
| UXM-F14 | Identity-aware approval with exact operation context; preserve actor/approver distinction and boundary checks | G03-A | Implemented and cumulatively verified; parent action retry after nested approval cancellation is covered |
| UXM-F15 | Target identity, accurate PIN reset consequences, existing constraints/reason/audit; no false session claims | G03-A | Implemented and cumulatively verified; cancellation preserves values and permits a second authorized approval attempt |
| UXM-F16 | Saved historical total authoritative; never reconstruct from current prices or invent missing breakdowns | G03-C | Implemented and covered by cumulative historical pricing/payment regression in both modes |
| UXM-F17 | Distinguish owner review from tracking off; explain actual deduction effect and role-specific next step | G03-B | Implemented; both cumulative auth regressions passed |
| UXM-F18 | Consistent Add/Save/Apply/Confirm/Continue/Back/Cancel/Close/Done/Discard vocabulary | G04-D | Bounded consistency sweep implemented for G04 daily/admin/print dialogs; regression passed focused in both modes; cumulative pending |
| UXM-F19 | Machine display name and task-specific availability impact; preserve assignments and restrictions | G04-C | Implemented; focused and cumulative regression passed in both auth modes |
| UXM-F20 | Scope-aware amendment/cancel impact for work, stock, price and payment; no implicit refunds | G03-C | Implemented as presentation copy over existing lifecycle rules; cumulative regression passed both modes |
| UXM-F21 | “Correct recorded steps · Load n”; show before/after; preserve lifecycle and audit rules | G03-C | Implemented; cumulative automation passed in both auth modes |
| UXM-F22 | Distinct Add/Edit customer actions, actual required fields, prefill and preserve order context | G04-A | Implemented; focused and cumulative regression passed in both auth modes |
| UXM-F23 | Plain-language service effects from real configuration; owner-only advanced details | G04-C | Implemented; focused and cumulative regression passed in both auth modes |
| UXM-F24 | Separate saved-order and print status; name actual destination and truthful transmission/completion state | G04-B | Implemented; printing-focused and cumulative verification passed in both auth modes; physical output still needs a printer |
| UXM-F25 | “Correct actual use · Load n”; absolute quantity, clear delta, price unchanged, existing stock/audit rules | G03-B | Implemented; configured/saved values, live stock effect, reason, price parity covered in both cumulative modes |
| UXM-G01 | Incremental reusable dialog foundation for D01–D08, isolated worktree/checkpoint/rollback | G01 | Owner accepted on DEV .28; 7/7 physical PASS |
| UXM-G02 | Consumables reference modal with strict business-logic parity; owner acceptance before later groups | G02 | .29 owner acceptance 12/12; three refinements implemented and cumulative automated regression passed both auth modes; retest deferred by owner |
| UXM-G03 | Four separately checkpointed risk groups A–D, then combined acceptance | G03 | A–D implemented; cumulative automation passed in both auth modes; physical acceptance deferred |
| UXM-G04 | Four workflow checkpoints A–D; controlled consistency sweep, no open-ended redesign | G04 | A–D implemented; cumulative regression passed in both auth modes; physical acceptance deferred |
| UXM-G05 | Incremental and final cumulative regression, visual review, physical checks and traceability | G05 | Continuous regression active; G01 cumulative automated run passed; final acceptance pending |

## Project-wide constraints carried into implementation

- Presentation/interaction work only. Do not rewrite business engines or change pricing, inventory, payment, order lifecycle, machine, authorization, audit, backup, offline, printing or rollback semantics to make dialogs consistent.
- Preserve accepted Inventory and package-opening behavior. Inspect the active handler before editing; `inventory-redesign.js`, `local-auth.js` and `consumable-pricing.js` override some older markup/handlers.
- Keep plain HTML/CSS/JS and existing dependencies. Avoid global CSS leakage and unrelated cleanup.
- Preserve state, selections, parent forms, scroll position and focused input across nested dialogs and viewport/keyboard changes.
- No extra confirmation/tap unless existing rules require it. Do not say a save, backup, payment or print succeeded until its actual operation succeeded.
- Stable is live Production. All testing uses isolated synthetic data; never use the shop tablet for synthetic/destructive testing.
- INT-02 remains paused and excluded. No Stable promotion without explicit release approval, maintenance window and verified off-device backup.

## Sequencing and implementation plan

## Current checkpoint — 2026-12-25

## Overnight continuation — 2026-12-26/27

The exact `.29` G02 lineage was recovered in the existing `feature/ux-modal-g01-dev24` worktree at `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`; `2edaf17dc297addc6cb9a3df73363c16982e0c1f` is the documentation-only HEAD and its parent application checkpoint is `d42c41eb63b8b9b889e9f48ccb23203e15d8a976`. Accepted G01 `86648450e9d0e61e3f169c93dada0ce053edad5f` is an ancestor. Existing uncommitted evidence and image changes were preserved.

Owner accepted G02 `.29` 12/12, including F05. At owner direction, physical retest of three G02 presentation refinements is deferred (not passed) and G03 may proceed after automated safeguards. G02 refinements: rounded touch-target steppers with direct numeric entry; free-extra sections collapsed by default while saved nonzero values remain visible and retained; the selected product's configured serving volume shown from the same pricing line that drives use and saved snapshots. A regression fixture now persists the 20 mL premium serving through the supported inventory update API instead of relying on the product-creation default.

Evidence from this checkpoint: focused consumable suite 16/16; auth-disabled cumulative browser suite 68/68; auth-enabled cumulative run 47/47 Node and 236 passed, 1 expected skip, 0 failed in Playwright. Evidence directories: `artifacts/tablet-ux/host-side-runs/20261226T155854Z-36389-focused/`, `20261226T155947Z-36584-auth-disabled/`, and `20261226T160105Z-37071-auth-enabled/`. All fixtures are synthetic; one managed Chrome worker used port 4176. No DEV publication has occurred for these changes. Production `.3` and G01 source remain separate. Proceed with G03 A–D as separate recoverable checkpoints; consolidated DEV publication follows cumulative safeguards. Physical acceptance remains deferred, not passed; G04 remains gated on consolidated G02/G03 acceptance.

The owner authorized parallel UX-MODAL-01 implementation and Production readiness. The modal branch `feature/ux-modal-01` is reconciled to the verified auth-deferred provisional baseline `dffe320ba5e0ca666aee22c3ac0b34b25aca24a5` from `feature/v16.5.13-auth-activation-flag`. The base application commit remains the frozen `.13` commit `d4611941f0aa8928583a6959a5a0d0bed7bbfde0`; the auth-deferred work is an intervening accepted baseline change and must remain in the eventual merge-back.

G01 foundation code is in `47aa9d256947a326f1feee326a05b2a64fa93c69`; the responsive action-row correction and explicit action-alignment assertion are in the current follow-up checkpoint. `ux-modal-foundation.js` provides opt-in Compact, Form, Operational and Preview variants through `openLndDialog`; existing `openModal(html)` callers retain their legacy layout and behavior. `ux-modal-foundation.css` is scoped to opted-in dialogs. Focused tests pass 6/6 with authentication disabled and 6/6 enabled; the final cumulative enabled suite passes 47/47 Node and 214/214 Playwright (4.7 minutes). Latest evidence directories: `artifacts/tablet-ux/host-side-runs/20261225T122730Z-69360-uxm-g01`, `20261225T122825Z-69458-uxm-g01`, and `20261225T122841Z-69558-full`. Landscape, portrait, phone and reduced-height screenshots were captured and the latest landscape/phone action placement was visually reviewed. The local recovery bundle/archive references below are the prior verified copies; refresh them after committing this follow-up. No remote checkpoint or encrypted off-device copy is claimed. The modal runner uses port 4175; physical PWA acceptance remains isolated on port 4174. Shared DEV publication is held. The feature branch is not integrated into the Production candidate.

## Current traceability disposition

- UXM-D01–D08: G01 shared foundation implemented, automated verification passed in both auth modes, and owner physical acceptance passed 7/7 on DEV .28.
- UXM-F01–F05: DEV .29 owner accepted 12/12. Three refinements are implemented and automated regression passed in both configurations; their physical retest is explicitly deferred by the owner, not passed.
- UXM-F06–F12, F14–F17, F20–F21, F25: G03 A–D implemented and cumulative automated regression passed in both authentication configurations; physical acceptance remains deferred.
- UXM-G01: accepted source checkpoint is `86648450e9d0e61e3f169c93dada0ce053edad5f`; owner acceptance and follow-up checkpoint are recorded in `UXM_G01_DEV28_PHYSICAL_ACCEPTANCE.md`.
- UXM-G02: DEV .29 owner acceptance 12/12; remaining G02 refinement retest deferred by owner; G03 progression explicitly authorized after automated safeguards.
- UXM-G03: A–D implementation checkpoints recorded in `UXM_G03_CHECKPOINT_20261227.md`; consolidated physical acceptance remains deferred and G04 is gated on it. G04 is not started.
- UXM-G05: continuous regression applies; final cumulative acceptance pending.

Historical pre-kickoff sequencing language in this plan is superseded by the owner’s parallel-workstream authorization and this checkpoint record.

1. **G01 — Shared foundation.** Build four variants incrementally; leave unmigrated dialogs functioning and visually unchanged. Checkpoint and focused/cumulative regression.
2. **G02 — Consumables.** Apply F01–F05; compare matched baseline/candidate order totals, charges, per-load snapshots, stock movement and package attribution. Owner accepts this reference before proceeding.
3. **G03-A — Authentication/authorization:** F14–F15.
4. **G03-B — Inventory integrity:** F06–F09, F17, F25.
5. **G03-C — Financial/operations:** F12, F16, F20–F21.
6. **G03-D — Backup/destructive operations:** F10–F11. Synthetic destructive tests only. Complete combined G03 regression/acceptance before G04.
7. **G04-A — Daily orders:** F13, F22.
8. **G04-B — Printing/previews:** F24; preserve Printer Bridge, Bluetooth and browser routes and existing layouts. Re-measure comparable tap-to-transmission behavior without changing bridge internals.
9. **G04-C — Administration:** F19, F23 and remaining user forms under shared patterns.
10. **G04-D — Bounded consistency sweep:** F18 and remaining applicable dialogs, including transaction detail/low-risk confirmations.
11. **G05 — Final cumulative acceptance:** preserve test assertions; matched workflow parity; visual evidence; physical tablet, keyboard, rotation, approval and printing checks; secure rollback and release review.

Each internal checkpoint gets focused tests and a checkpoint commit. G03/G04 internal checkpoints are not separate DEV publications by default. Final acceptance requires cumulative regression, applicable physical acceptance, owner acceptance and merge-back to the intended main development baseline.

## Acceptance and traceability requirements

Maintain `ID → implementation group → active handler/files → implementation commit → automated test → visual evidence → physical requirement → status → blocker` for all 38 IDs. Use exact statuses: Not started; Implemented; Automated verification passed; DEV published; Physical acceptance pending; Owner accepted; Blocked; or Not applicable with justification.

For G01–G05, preserve:

- One-worker focused and cumulative test evidence in persistent, ignored artifacts, indexed by commit and fixture.
- Same business outcomes for matched workflows except explicitly approved finding changes: order/price snapshots, product identities, inventory/movements/packages, actual-use corrections, exceptions, payments, history, audit/authorization, machine/order lifecycle and backup compatibility.
- Visual evidence at tablet landscape/portrait, phone and reduced-height/keyboard states, with long names/quantities, validation, empty/pending/failed states, approvals and destructive prompts.
- Physical tablet evidence where browser automation cannot establish Android touch, keyboard, rotation, Back/Escape or native printing. Synthetic screenshots are not physical acceptance.
- Release identity, manifest/service-worker consistency, offline reload, same-origin storage preservation and rollback behavior.

## Owner refinements — G01-01 through G01-05 and G04-B/F24 (2026-12-26)

- **G01-01:** show the actual release-controlled candidate version on the unlinked hosted G01 review page. Do not add version labels to production dialogs.
- **G01-02:** on wide layouts, group the secondary action before the primary action and align the group to the right for all four variants. Adapt on narrow screens without clipping, horizontal overflow or undersized touch targets.
- **G01-03:** keep the full input and visible focus indicator inside the modal across landscape, portrait, narrow and reduced-height/keyboard-open states.
- **G01-04:** use a content-aware shared Preview layout. Decide two-column suitability from the measured modal width, not device or application-column preference. On wide long previews, put document content on the left and related controls/actions on the right; keep actions accessible while content scrolls. Stack the layout when width is insufficient and never reserve an empty column. Do not modify the existing receipt workflow in G01.
- **G01-05:** test real action execution after nested restoration: preserve parent values and focus; Back; Close and Done; repeated child open/Back and outer open/close; no stuck overlay or duplicate handler execution.
- **G04-B/F24:** carry the same wide receipt-preview column reversal (preview left, controls/actions right) into the printing/previews group. This is tracked and deferred; G01 must not change the receipt dialog or printing workflow.

These refinements change presentation/interaction acceptance only. They do not modify any approved business rule. G02 remains blocked until the corrected G01 candidate passes owner physical acceptance.

## Post-Production G01 resumption — 2026-12-26

Production `v16.5.13-auth-deferred.2` is deployed and remotely verified. Physical Production checks remain deferred and owner-approved exceptions remain recorded as exceptions, not passed tests. The published application source is `d9a67fe6a8542704e9cee1dc02939603f9140876`; its independent release worktree/Git object database is separate from this preserved modal worktree. A cross-repository blob comparison found the shared auth, credential, inventory and consumable runtime files equal; remaining shared-path differences are environment/version/manifest/service-worker assets and test-runner metadata. G01 stays isolated from Stable and must reconcile any later accepted source change before final merge-back.

G01 resumes in `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`, branch `feature/ux-modal-g01-dev24`, common Git directory `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`, at `5543493c15d8133ac53cb40ca3cdcf1c8b281fa3`. Existing WIP in the foundation, review page and generated artifact paths was inspected before edits. The next local candidate identity is `v16.5.13-dev.2.2.26`; `.25` remains the last published review candidate. No `.26` publication has occurred. G01’s exact changes, regression evidence and status are recorded in `UXM_G01_DEV26_CHECKPOINT_20261226.md` when the checkpoint is complete.

Do not mark an ID complete because code exists. Explain accepted unchanged physical behavior rather than silently waiving it.

## G01 `.26` physical result and `.27` correction — 2026-12-26

Owner physical acceptance on `.26` (Fold 7 cover screen, two-column app preference) passed visible version, grouped actions, focused input visibility, nested dialog actions, repeated interaction stability and Operational dialog behavior. G01-04 failed: a two-column preview had an empty right column and its actions remained below the scrollable content. Those six PASS results are retained. Only the preview layout is changed in `.27`.

Root cause: the `.26` split class forced a grid on the dialog itself, while a viewport-width media rule attempted to stack it. The fallback was based on viewport/device width rather than the actual modal width, so a narrow modal could keep a grid track that could not hold useful controls. `.27` measures the modal with `ResizeObserver`; the wide layout activates only at a measured 760 CSS px. Otherwise it stays one column with a separately scrollable content region and persistent footer. Application column preference does not select modal columns.

Focused geometry/accessibility checks pass **11/11** in both authentication configurations. Auth-disabled cumulative: **215 passed / 19 configuration-specific skips / 0 failed** (234 discovered), evidence `artifacts/tablet-ux/host-side-runs/20261226T080004Z-91164-full/`. Auth-enabled cumulative: **233 passed / 1 configuration-specific skip / 0 failed** (234 discovered), evidence `artifacts/tablet-ux/host-side-runs/20261226T081943Z-93681-auth-enabled/`. A first auth-enabled attempt failed in a test setup hook waiting for synthetic state; the isolated focused suite passed and the complete retry passed. No business assertion was removed. Evidence for the interrupted attempt is retained at `artifacts/tablet-ux/host-side-runs/20261226T080414Z-92527-auth-enabled/`.

`.26` includes the exact isolated Production `.3` backup correction from source commit `0a9a81307d6ec92b0dc63d4f8992804aac82f9e8`; this work only changes the G01 Preview layout and version/cache markers. `.26` physical acceptance did not exercise backup export or reset pre-backups, so its physical evidence is not reusable for those backup behaviors. The synthetic automated backup tests remain applicable. Backup exports contain no plaintext PIN field/value: legacy records retain `pinHash`; enhanced mode removes credential verifier material from backup. No credential is converted by the `.27` layout change.

Candidate `.27` is published and byte-verified on DEV at commit `a915d7e4614cc14483a22df23844f5571624db20`. Hosted review: <https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html>. Focused owner physical retest is next. Checklist: `UXM_G01_DEV27_PHYSICAL_ACCEPTANCE.md`. G01 remains open and G02 remains gated until G01-04 physical acceptance passes.

The `.27` review page exposes only the candidate version; the main application dialogs receive no release-version label. The automated geometry matrix covers Fold cover-like and unfolded-like portrait/landscape widths, constrained modal widths inside a wide viewport, long content scroll, footer/button viewport visibility, no horizontal overflow, and both simulated host column-preference values. These browser results do not replace the requested Fold 7 physical G01-04 retest.

The owner reported G01-04 FAIL on .27 on both Fold screens. All six other accepted G01 behaviors retain PASS. The .27 layout tests supplied balanced markup and explicit modal widths, and missed both malformed markup behind the review button and the unsuitable unfolded breakpoint. DEV .28 corrects the fixture, bounds the Preview to its visible viewport, and reserves separate grid tracks for the preview and actions. The updated mobile browser regression reproduces the .27 failure on the actual review path and checks visible, hittable buttons at three scroll positions across in-place resizes. G01-04 remains open pending the focused physical retest. G04-B/F24 retains the equivalent receipt layout work. G02 remains gated.

## Effort and dependencies

| Group | Provisional active engineering estimate | Dependency / exit gate |
|---|---:|---|
| G01 | 5–7 h | Post-release baseline; shared decisions D01–D08; focused/cumulative and responsive checks |
| G02 | 4–6 h | G01; matched behavior parity; owner acceptance of Consumables reference |
| G03 | 8–12 h | G02; four internal checkpoints A–D; combined regression/acceptance |
| G04 | 5–7 h | G03 accepted; four workflow checkpoints; printing remains independently verified |
| G05 | 4–6 h | Incremental throughout; final cumulative, physical and release evidence |
| **Total** | **26–38 h** | Provisional planning arithmetic, reassess after finalized baseline |

These are active engineering estimates. Test execution, owner review/waiting and physical testing are tracked separately; do not double-count focused regression included in group estimates. Any discovered functional change outside this approved scope stops for a separate owner decision.

## Release and checkpoint controls

- Use a persistent feature branch/worktree from the finalized post-release baseline. Record the actual base SHA and Git common directory; preserve existing owner work.
- Commit identifiable implementation and internal checkpoint changes. Verify remote feature branch behavior before push; do not trigger Pages unintentionally. Preserve an independent recovery copy and verify it.
- Track explicit merge-back. Reconcile accepted intervening changes without branch-wide overwrite.
- Existing automatic DEV publication authorization applies after kickoff and all automated safeguards pass. It does not authorize Stable, waive physical/owner acceptance or permit scope expansion.
- Stable remains approval-gated. The next Stable promotion needs a fresh off-device backup, named limitations, migration/rollback plan, coordinated maintenance and explicit release-specific approval.


## DEV .25 G01 reconciliation — 2026-12-26

G01 uses the owner-accepted `.23` source commit `9edaa4e01af4f75f4c311d742e6ad0592a2b681e` and retains its authentication deferral/credential compatibility, Edit User/PIN reset, and consumable selection/pricing corrections. The verified release cache-isolation correction is included: version-qualified app URLs are precached by the `.25` service worker, including the G01 foundation. `.24` remains the previous published checkpoint; no `.24` physical acceptance was claimed.

Fresh managed Chrome, one worker, synthetic records: authentication-disabled cumulative **61/61 PASS**, evidence `artifacts/tablet-ux/host-side-runs/20261226T021412Z-48096-auth-disabled`; authentication-enabled engine **47/47 PASS** and browser **227 PASS, 1 expected skip**, evidence `artifacts/tablet-ux/host-side-runs/20261226T022318Z-50632-auth-enabled`; focused same-origin `.12-authcompat.1` upgrade/rollback **1/1 PASS**, evidence `artifacts/tablet-ux/host-side-runs/20261226T022211Z-50478-rollback-compat`. The cumulative enabled run covered the same-origin fixture after its selected-cache assertion was made fixture-aware.

Candidate `.25` physical acceptance is pending. Checklist: `UXM_G01_DEV25_PHYSICAL_ACCEPTANCE.md`. G02 remains gated on owner acceptance. No modal UI is in the Production candidate. Production remains NO-GO; Stable unchanged; physical rollback rehearsal remains NOT TESTED — owner-approved exception; INT-02 remains paused.


## DEV .25 publication and G01 gate — 2026-12-26

The `.25` G01 candidate is published as a fast-forward to DEV `main`, commit `c042757532a6ba0ea806b910ff5bf38fac45794a` (parent `.24` checkpoint `7d8df89577bacf0efc4677e632f995f311a3bf11`). GitHub Pages run `51884160111` succeeded. Live `index.html`, `sw.js`, `release-config.js`, `manifest.webmanifest`, `ux-modal-foundation.css` and `ux-modal-foundation.js` match the committed files byte-for-byte. Live config says `.25` and `authenticationEnabled: false`; the review page returns 200. Evidence for source files, test runs and preserved screenshot changes remains in this worktree. A mode-0600 recovery bundle `/Users/rcepres/LND/recovery/lnd-ux-modal-g01-dev25-20261226.bundle` independently restored commit `c042757532a6ba0ea806b910ff5bf38fac45794a` and passed `git fsck`; SHA-256 `8a781430c1677366223bc7a4a4da7f638b2b0f8dc2ffa9ef6a200adf6507584c`.

G01 physical acceptance is pending. Owner instructions are in `UXM_G01_DEV25_PHYSICAL_ACCEPTANCE.md`. G02 remains gated until that physical acceptance passes. The supported physical workflow is normal hosted DEV; no USB, ADB, Mac connection, storage clearing or PWA removal is requested.

## G01 `.26` cumulative verification — 2026-12-26

The isolated Production backup correction from hotfix source commit `0a9a81307d6ec92b0dc63d4f8992804aac82f9e8` is reconciled into G01 without modifying the Production candidate. Auth-disabled cumulative: **214 passed / 19 configuration-specific skips / 0 failed**; auth-enabled cumulative: **232 passed / 1 configuration-specific skip / 0 failed**. Both used one managed Chrome worker with synthetic fixtures. See `UXM_G01_DEV26_CHECKPOINT_20261226.md` for exact evidence and branch status. G01 publication and physical acceptance remain pending; G02 remains gated.

G01 `.26` is now published to shared DEV at commit `ded01c1ef12b3957e2a84a8cc81e71f47070dd86` (Pages run `51913209977`). Exact public asset checks passed; the review page is `https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html`. Use `UXM_G01_DEV26_PHYSICAL_ACCEPTANCE.md` for owner testing. Physical/owner acceptance is still an exit gate; G02 may start only after that gate passes.
# G01 `.26` — Production backup correction reconciled, regression pending (2026-12-26)

The isolated `.3` backup correction was reconciled into the existing `.26` WIP at `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`. G01 implementation files and uncommitted acceptance evidence were preserved. The correction restores disabled-auth inventory reset/archive pre-backup while preserving `.12` credential-record compatibility; enhanced-auth pre-backups still use the credential-free snapshot. Manual JSON download feedback and reset audit ordering are aligned with the hotfix. No DEV or Stable publication occurred.

The `.3` focused backup/browser tests passed 7/7 in both auth configurations, with Node inventory/pricing/helper checks 49/49; enabled cumulative passed 221/221. Disabled cumulative was 197 passed / 5 unrelated unchanged-test failures / 19 skipped. G01 cumulative verification in both configurations must now be run against the reconciled WIP. G01 physical acceptance remains open and G02 remains gated.


## UXM-G01 acceptance and G02 candidate — 2026-12-26

Owner accepted DEV `v16.5.13-dev.2.2.28` G01 at **7/7 PASS**: six carried-forward checks plus all five G01-04 retests (Fold closed; unfolded portrait; unfolded landscape; live fold/unfold and rotation; both app column preferences). Accepted G01 application source is `86648450e9d0e61e3f169c93dada0ce053edad5f`; its source remains an ancestor of the active G02 line. G01 is closed for this group. Evidence is indexed in `UXM_G01_DEV28_CHECKPOINT.md` and `UXM_G01_DEV28_PHYSICAL_ACCEPTANCE.md`.

G02 F01–F05 is implemented in the isolated continuation branch `feature/ux-modal-g01-dev24` at `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`. Candidate `v16.5.13-dev.2.2.29` adds the operational Choose supplies editor with service/load context, unified named product/Customer provided/None selection, paid-serving and free-mL controls, live Stock to use/additional-charge/estimated-price summaries, automatic Full Service savings feedback and role-aware unavailable paid-extra guidance. Apply-first-load-to-all copies supply choices while retaining per-load paid/free extras and independent exceptions. The UI delegates calculations, validation, snapshots, stock plans and persistence to the existing consumable pricing and inventory paths; no pricing or inventory engine change is intended. The existing Production `.3` backup correction remains in the branch.

Fresh synthetic, managed Chrome, one-worker verification: focused consumable browser suite **16/16 PASS** in both authentication configurations; 47 Node/core tests **47/47 PASS**; full auth-disabled browser regression **218 passed, 19 expected auth-only skips, 0 failed**; full auth-enabled browser regression **236 passed, 1 expected configuration skip, 0 failed**. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T102018Z-12507-gated/` and `artifacts/tablet-ux/host-side-runs/20261226T102457Z-13924-gated/`. Tests cover four configured Full Service supply/premium combinations, default identity/display/pricing/stock-plan alignment, premium return to defaults, multi-load independent selections/apply-all, conversion and savings, paid/free extras, unavailable-role guidance, narrow/reduced-height modal geometry, and persisted order/stock snapshots through the existing suite.

DEV `.29` was published from commit `d42c41eb63b8b9b889e9f48ccb23203e15d8a976`; GitHub Pages run `51935348361` succeeded. The hosted review page, release configuration, service worker, app shell, shared modal assets, consumable modal and manifest all returned HTTP 200 and matched the committed local bytes. Config reports `.29` with enhanced authentication disabled; the worker cache is `lnd-demo-dev-v16.5.13-dev.2.2.29` and precaches `consumable-modal.js`. Physical acceptance remains pending; automated checks are not owner acceptance. Checklist: `UXM_G02_DEV29_PHYSICAL_ACCEPTANCE.md`. G03 remains gated on G02 physical acceptance. Stable remains Production `.3`; no Stable promotion is authorized. G04-B/F24 receipt preview work remains separate; INT-02 remains paused.


## G03 A–D implementation checkpoint — 2026-12-27

See `UXM_G03_CHECKPOINT_20261227.md` for exact branch, commit ancestry, changed decision IDs, evidence and acceptance disposition. Consolidated `.30` is published at `39e922ce7ff24f09f03da4a66e871734b01506ce`; public assets match. The owner-authorized G02 refinement physical retest and G03 physical acceptance are deferred, not passed. Use `UXM_G02_G03_DEV30_PHYSICAL_ACCEPTANCE.txt`. G04 remains gated on consolidated physical acceptance. Stable remains `v16.5.13-auth-deferred.3`; Production source and artifacts are untouched.
## 2027-01-01 G05 final traceability update — DEV `.33`

Owner reports consolidated physical acceptance **17/17 Passed** for canonical DEV `v16.5.13-dev.2.2.33` (application `5353420361d2a2934fec2541ce6cc68307a2a7ba`). This result includes G02-01/02/03, Apply All/per-load behavior, F05, G03 inventory, G04 F13/F19/F22/F23/F24, payment/audit, backup/reset safeguards, SHOP-01, offline/responsive behavior, and the exact scenario descriptions preserved in `UX_MODAL_33_PHYSICAL_ACCEPTANCE_RESULTS_2027-01-01.md` in the original LND checkout. Do not reinterpret Test 3; its passed result and comment are both retained.

G05 physical traceability is now evidenced by this owner result and the existing `.33` cumulative automated evidence. The separate close-button report is UX-CLOSE-01, not a Test 3 failure. Its targeted repeat-open/close regression passed 1/1 and modal-foundation regression passed 12/12 in each auth configuration, but the reported physical symptom was not reproduced. No source correction is justified yet; G05 evidence remains accepted and UX-CLOSE-01 remains unresolved. No new candidate or publication was created. See `UX_CLOSE_01_INVESTIGATION_20270101.md`.

### UX-CLOSE-01 correction follow-up — candidate `.34`

The direct Full Service owner reproduction is confirmed. The optional `bagItem()` action assumed a legacy inventory `items` list and threw on the approved v2 restored fixture before the Close handler was attached. Candidate `.34` guards the absent list and binds Close before optional action setup. Focused regression passed 2/2 in each auth mode; cumulative browser regression passed disabled 231/20 expected configuration skips and enabled 250/1 expected skip. The focused physical retest is separate from the accepted `.33` 17/17 result. See `UX_CLOSE_01_CHECKPOINT_20270101.md` and `UX_CLOSE_01_PHYSICAL_RETEST.html`.
