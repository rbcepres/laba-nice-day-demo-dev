# UXM-G02 DEV .29 checkpoint — automated verification passed

Date: 2026-12-26 (Asia/Manila)

## Identity and isolation

- Branch: `feature/ux-modal-g01-dev24`
- Worktree: `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`
- Git common directory: `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`
- Previous committed documentation checkpoint: `c73cb61f1efabfbde691acbe91c83f5979f2c57c`
- Accepted G01 application source ancestor: `86648450e9d0e61e3f169c93dada0ce053edad5f` (DEV .28, physical acceptance 7/7 PASS)
- Candidate version: `v16.5.13-dev.2.2.29`
- Application configuration: enhanced authentication disabled; no Stable or Production files were edited.
- Candidate remains separate from the live Production `v16.5.13-auth-deferred.3` release.

## Changes

- Added `consumable-modal.js` as the operational “Choose supplies” editor and loaded it after the existing modal foundation.
- The existing supply editor is retained as fallback when the new script has no applicable load. The existing pricing engine remains authoritative for eligibility, auto Full Service conversion, totals, charge lines, snapshots, validation and order persistence.
- UI provides per-load detergent/Fabcon product selectors, exact `Customer provided`/`None` choices, configured paid serving quantity and price, free-extra mL, Stock to use, always-visible additional charges, estimated load price, and Full Service conversion/savings context.
- Apply first-load supply choices copies choices to eligible service loads; paid/free quantities remain independent per load.
- Unavailable paid extras show role-specific guidance and remain distinct from free extras.
- Added `LNDConsumablePricingUiHelpers` as a read-only UI-facing view of existing pricing helpers; no pricing calculation or inventory engine behavior was changed.
- Added responsive styling for grouped supply controls and explicit hidden-state handling. Updated release identifiers, asset query versions and service-worker cache/precache list to .29.
- Added focused tests for configured default/premium combinations, selection-to-summary/price/snapshot/stock-plan alignment, returning from premium to defaults, multiple loads/apply-all, auto Full Service conversion, responsive operation and role-aware paid-extra availability.

## Verification

All fixtures were synthetic. Browser execution used one managed Chrome worker in the isolated test context at port 4176.

- Focused consumable suite, authentication disabled: **16/16 PASS**.
- Cumulative Node/core tests: **47/47 PASS**.
- Cumulative auth-disabled browser suite: **218 PASS, 19 expected configuration-specific skips, 0 FAIL**.
- Focused consumable suite, authentication enabled: **16/16 PASS**.
- Cumulative auth-enabled browser suite: **236 PASS, 1 expected configuration-specific skip, 0 FAIL**.

Evidence directories:

- Auth disabled: `artifacts/tablet-ux/host-side-runs/20261226T102018Z-12507-gated/`
- Auth enabled: `artifacts/tablet-ux/host-side-runs/20261226T102457Z-13924-gated/`

Relevant coverage includes the four configured Full Service product/premium combinations; initial/default identity, visible product, charge and stock-plan agreement; switching premium selections back to configured defaults without stale extras; independent single/multiple-load choices; apply-all behavior; Full Service conversion and savings; paid/free quantities; Customer provided/None; unavailable-option role guidance; saved price and consumption snapshots; inventory planning; payment totals and offline persistence. Existing cumulative inventory, backup, auth, permissions, payments, lifecycle, service-worker and modal-foundation suites also passed in each applicable configuration.

This is automated verification only. DEV .29 physical acceptance is pending; no G02 owner acceptance is claimed. G03 remains gated on G02 physical acceptance.

## Publication and next gate

DEV `.29` was published from commit `d42c41eb63b8b9b889e9f48ccb23203e15d8a976`; GitHub Pages run `51935348361` succeeded. The hosted review page, release configuration, service worker, app shell, shared modal assets, consumable modal and manifest all returned HTTP 200 and matched the committed local bytes. Config reports `.29` with enhanced authentication disabled; the worker cache is `lnd-demo-dev-v16.5.13-dev.2.2.29` and precaches `consumable-modal.js`. Physical acceptance remains pending; automated checks are not owner acceptance. Checklist: `UXM_G02_DEV29_PHYSICAL_ACCEPTANCE.md`. G03 remains gated on G02 physical acceptance. Preserve accepted G01 .28 evidence. No Stable deployment is authorized. G04-B/F24 remains separate; INT-02 remains paused.
