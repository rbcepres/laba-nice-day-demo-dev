# LND Development Status

## MVP closure — complete

**Overall MVP completion: 100%. All six gates are closed.**

- Accepted Stable baseline: LND v16.5.10, commit 1a4a28492fe1844cde81508b27884d87d8bc597f on Stable main.
- GitHub Pages deployment 8553823134 succeeded at https://rbcepres.github.io/laba-nice-day-demo/.
- Live app version v16.5.10 and service-worker cache lnd-demo-v16.5.10 match.
- Gate 4: tablet-only owner acceptance 12/12 PASS (aggregate); listed Bridge, receipt/reprint, labels, offline printing, disconnect/reconnect, reboot/background, and transport checks PASS. The two cash drawer tests remain owner-approved exceptions: untested, not passes; any remediation deferred; attendant has physical keys.
- Gate 5: complete; fresh off-device JSON backup verified before promotion.
- Gate 6: owner production smoke PASS for launch/version, records and payment/settings/report access, offline reload with records intact, and reconnect without loss or duplication.
- Historical automated regression for DEV .19 remains 63/63, one headless worker, synthetic data. Production release verification additionally confirmed Pages success, HTTP 200, matching app/cache versions, manifest, active service worker, and isolated offline reload. No full regression rerun was needed.
- No implementation, DNS/custom-domain change, or further deployment was performed after Stable v16.5.10.

The accepted baseline, known limitations, owner-approved exceptions and post-MVP plan are in PROJECT_HANDOVER.md, ACCEPTANCE.md, ROADMAP.md and RELEASE_READINESS.md. Owner-approved work and unapproved proposals are distinguished in ROADMAP.md.


## Historical post-MVP checkpoint — published DEV candidate .20 (superseded by local .21 status below)

Owner-approved scope: M1–M3 were implemented from accepted Stable v16.5.10 behavior. Candidate v16.5.10-dev.2.2.20 is published to DEV. App implementation commit: `df8e6a14b8367c0435036e839de74d05c9bd246d`. DEV Pages source commit: `0a0e97bc4a9a1efb355485d294b68c26e89a8c6e` (documentation-only child; served app files match `df8e6a1`). Pages deployment run `49451308628` succeeded. Live app and service-worker cache both report .20; deployed `index.html` and `sw.js` SHA-256 hashes match the local candidate. DEV URL: https://rbcepres.github.io/laba-nice-day-demo-dev/. DEV rollback tag `dev-rollback/v16.5.10-dev.2.2.19` points to the accepted .19 implementation commit `e96d0acdd9c521beba5e5078a33851707afbced4`. Stable remains v16.5.10 at commit `1a4a28492fe1844cde81508b27884d87d8bc597f`.

- M1 landscape panel/Settings scroll corrections and consumables summary are implemented; targeted check passed 1/1.
- M2 immediate customer partial search and Unpaid / PHP 0 quick selection are implemented; targeted checks passed 2/2.
- M3 receipt breakdown and compatible add-on presentation are implemented; targeted checks passed 2/2. Financial records/calculations and transport behavior are unchanged.
- M4 inventory source audit and owner workflow proposal are complete; see [INVENTORY_WORKFLOW_PROPOSAL.md](INVENTORY_WORKFLOW_PROPOSAL.md). Confirmed: one product/package/container/movement engine exists, but no inventory modes; deductions only visibly trigger on washer machine assignment, not the no-machine stage start; the current async boolean guard is not robust idempotency. Sales Recorder deduction trigger and other listed policies await owner decisions. No inventory implementation has begun.
- Final consolidated Playwright regression passed **68/68** in 1.5 minutes, one headless worker, synthetic data, dedicated port 4174. It retains the .19 regression coverage and adds the five M1–M3 checks. Evidence and screenshots are under `artifacts/tablet-ux/v16.5.10-dev.2.2.20-final2/`.
- The first full run exposed stale version/receipt/summary assertions and a 7px landscape payment-panel overrun. Tests were updated to the .20 candidate, aligned with Stable v16.5.10 fixtures and current receipt/consumable labels; CSS now uses border-box sizing and fits the panel within the viewport. The final 68/68 run passed.
- Next: owner physical acceptance of .20, plus review of the inventory workflow proposal. No Stable promotion is authorized.

The six MVP gates remain closed and MVP remains 100% complete. Post-MVP: M1–M3 are implemented and automated regression passed; M4 assessment/proposal is complete pending owner review; M5 is pending owner physical acceptance; M6 remains gated by release readiness and explicit approval. Current work status is 3/6 implementation milestones complete, M4 proposal ready, and M5/M6 outstanding. See ROADMAP.md for estimates, dependencies and findings.


## Post-MVP M4 continuation — local .21 candidate (unpublished)

**Overall MVP:** 100%, all six original MVP gates remain closed. Post-MVP Stable v16.5.11 work is separate and not release-approved.

- Stable production baseline: v16.5.10, commit `1a4a28492fe1844cde81508b27884d87d8bc597f`.
- Published DEV baseline/rollback: .20, implementation commit `df8e6a14b8367c0435036e839de74d05c9bd246d`; no further DEV publication has occurred.
- Local candidate app/SW/package version: `v16.5.10-dev.2.2.21`. Changes are uncommitted and unpublished; no deployment approval has been requested yet.
- M4 implementation adds Disabled/Basic/Advanced presentation on one inventory engine; existing mode-less records migrate to Advanced, fresh state uses Basic, Disabled is explicit; Basic inventory supports custom products/categories, mL/g/servings/pieces, receive/adjust/configure/threshold/usage, simplified movements; Advanced UI retains package/container/rule detail; Disabled hides Inventory and gives owner read-only history.
- Deductions use saved load-event status, whole-plan preflight, synchronous stock/movement commit, retry-safe pending state, trigger guard, mode-at-order snapshot, and start-stage support with/without machine. Amendments add positive deltas and retain used stock after decreases. Unused cancellation returns stock with compensating movement and reason/approval; used is default. See `INVENTORY_WORKFLOW_PROPOSAL.md` for details.
- Added separate establishment-support setting default OFF; data records remain untouched while the New Order type selector is hidden. The existing source has no establishment-specific customer-page filters/fields.
- Tests: previous accepted 68 regression results retained as historical evidence. Current focused M4 test run and any post-final-change combined result are reported only after the final one-worker regression. Synthetic data, port 4174, isolated test contexts.
- Confirmed mismatch awaiting owner direction: Basic Order Management preset has Operations Tracking OFF, but the approved inventory deduction trigger is stage start. The existing UI hides stage-start workflows in this preset. Current candidate does not silently substitute confirmation; select an operational-stage approach or confirm manual deduction in this configuration.
- Remaining: final regression, screenshot/geometry evidence, documentation finalization, safely stage/commit local candidate, and combined owner M1–M4 physical acceptance. No Stable change or deployment; .20 is rollback.

## Conflict assessment — 2026-12-15

At the safe post-regression checkpoint, the DEV remote still had only the known `main` branch at the .20 acceptance documentation commit. No unrecognized commit, branch, or local source modification was identified. The Stable checkout and Printer Bridge repository were inspected read-only and remain at their known baselines; pre-existing Stable documents were preserved. The only local source/test/doc changes are the ongoing .21 M4 work. Thirty-nine tracked screenshots regenerated by Playwright were copied into the candidate evidence folder and restored to their original tracked contents.

GitHub Actions checks for the known .20 source and Pages-source commits returned no push-run records. Direct GitHub/Pages network inspection was unavailable, so no new deployment listing was obtained; the recorded .20 Pages run remains the latest evidence. No GuestPix resources were accessed. LND-only safeguards are now in `AGENTS.md` and `PROJECT_HANDOVER.md`. No unexpected work needs reconciliation.

### .21 full automated verification

The final combined Playwright regression passed **88/88** with one headless Chromium worker, synthetic data, isolated browser contexts, and local port 4174. This comprises the previously retained 68 tests plus 20 M4 checks. JSON and responsive inventory screenshots are preserved at `artifacts/tablet-ux/v16.5.10-dev.2.2.21-final/`. This is automated evidence only; physical M1–M4 acceptance remains outstanding.

The approved inventory implementation and establishment toggle are present locally in the .21 candidate. Material workflow blocker remains: Basic Order Management disables Operations Tracking, so its approved “relevant consumption stage start” has no UI event in that preset. The implementation does not silently substitute confirmation-time deduction. Owner direction is required before that combination can be accepted.

### Local candidate provenance

The .21 implementation is committed locally as `af29a1e`, parent .20 acceptance commit `0a0e97b`, on `feature/stable-v16.5.11-m1-m3`. Nothing was pushed or deployed. The full suite evidence remains 88/88. Owner decision on the Basic Order Management stage trigger and physical M1–M4 acceptance remain open.
