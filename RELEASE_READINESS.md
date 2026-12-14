# LND MVP Release Readiness — current .19 checkpoint

Status: **preparation only; no Stable files, deployment, or business data changed.** Stable promotion is not authorized. Gate 4 remains open.

## Exact environment references

| Environment | Current verified reference | Version evidence |
|---|---|---|
| DEV | GitHub Pages source commit `e96d0acdd9c521beba5e5078a33851707afbced4`; Pages build `1465905398`, state `built` | App v16.5.10-dev.2.2.19; SW cache `lnd-demo-dev-v16.5.10-dev.2.2.19`; live HTTP 200 |
| Stable | GitHub Pages legacy source `main`, root `/`, source commit `63ff30144423048993189c2b4f0b3b7597170f44`; Pages build `1295360126`, state `built` | Live app v16.5.7; served SW cache name `lnd-demo-v16.5.9` |

The Stable app/cache version mismatch is a release-readiness discrepancy. The promotion package must have a mutually consistent application version and cache name and must be inspected before any approved deployment. This record does not change the live Stable site.

Immediate DEV rollback reference remains .18 Pages commit `75ef473f01aa5c0d2aef180b263fa02f5f13d5da`; it is not a Stable rollback reference. For Stable rollback, preserve source commit `63ff30144423048993189c2b4f0b3b7597170f44` and its exact deployable files before promotion.

## Candidate and deployment scope

The .19 app candidate is the accepted DEV artifact above. Its tracked app-level differences from the inspected Stable source are in `index.html`, `sw.js`, and `README.md`; `manifest.webmanifest` and icon/logo assets match. Review a content diff at release time and promote only the intended, reviewed files. Pages uses the Stable repository's configured `main` source; pushing an application change there triggers Pages publication. There is no authorization here to push, merge, deploy, or trigger a build.

Proposed Stable release numbering in historical planning is app `v16.5.10` and cache `lnd-demo-v16.5.10`. Treat these as a proposal to verify against the final promotion commit, not a deployment authorization. Ensure the app version constant and service-worker cache version agree.

## Existing upgrade evidence and data compatibility

The retained Playwright test `synthetic Stable v16.5.9 data survives candidate upgrade, reload, browser restart, worker replacement, and code rollback` seeds synthetic records using the Stable checkout as the upgrade source. The Stable checkout is at the Pages source commit above. It checks preservation of synthetic orders, payment entries (including an undated legacy payment), released history, customer data, inventory, business and operating settings, printing configuration, and a synthetic IndexedDB proof image through reload, browser restart, service-worker replacement, and code rollback. The accepted .19 consolidated run includes this test; it need not be rerun without a source change.

This is synthetic compatibility evidence, not a backup of the owner's tablet and not a guarantee that code rollback reverses data changes. No schema migration is planned in .19. Preserve browser-local records by deploying the accepted compatible application at the existing Stable URL and retaining the same origin. Stable and DEV share the GitHub Pages origin; keep using separate browser profiles/devices to avoid their shared localStorage and broad cache-cleanup behavior. Do not open DEV in the business profile.

Before an actual Stable upgrade, owner must export a fresh JSON backup, verify it is non-empty/readable, and copy it off the tablet. JSON backup does not include GCash proof images in IndexedDB; the owner accepted this limitation for MVP. Do not clear site data, reset storage, uninstall the PWA, or treat rollback as data rollback. Retain the existing tablet/profile and verify records after upgrade.

## Promotion, verification, and rollback procedure (for a separately approved release)

1. Close Gate 4 with recorded owner evidence: remaining Cash and GCash-only physical drawer checks plus actual Bridge negotiated-MTU, chunk-size, and acknowledged-write diagnostics. Obtain explicit Stable deployment approval.
2. Capture the exact current Stable Pages source/build reference and preserve a clean copy of its deployable files. Verify the owner backup before touching the Stable deployment source.
3. Review the candidate-to-Stable application diff. Confirm no DEV-only storage/cache naming, test harness, synthetic data, or unintended artifacts are included. Keep the existing Stable public URL and browser-local data.
4. Set the approved production application version and matching service-worker cache version. Check manifest scope/start URL and asset paths at Stable's existing path.
5. Deploy using the existing Pages source/branch procedure only after approval. A push to the Pages source branch can publish automatically; do not trigger a duplicate workflow.
6. Verify the Pages build result and commit; then check live HTTP availability, app version, service-worker cache name, essential PWA navigation, and the retained local records. Perform an owner-approved production smoke test with no destructive or duplicate financial transaction.
7. If verification fails, restore the preserved Stable source files/commit through the same authorized Pages path and verify the rollback deployment. This rolls back code only; it does not reverse local data changes. Restore or reconcile business data only from the owner's verified backup and explicit direction.

## Release smoke-test outline

- Existing installed PWA opens at Stable URL and remains offline-capable after it has been cached.
- Existing orders, customers, settings, inventory, payment ledger/history, and locally available reports remain accessible.
- Create no duplicate or non-synthetic payment merely to test release. Any production transaction smoke test requires owner direction.
- Confirm service-worker update completes and reload retains local records.
- If printing is exercised, use the accepted Printer Bridge and distinguish command receipt from physical output. Cash drawer checks must separately verify physical Cash activation and no activation for GCash-only.

## Remaining gates and owner actions

- **Gate 4:** two physical drawer results and diagnostic evidence listed above. Existing receipt/label/offline/reconnect/reboot passes and aggregate tablet 12/12 must not be repeated absent a defect.
- **Gate 5:** review this non-mutating preparation, ensure a fresh owner backup is available before the release, and provide explicit Stable deployment approval after Gate 4.
- **Gate 6/pilot:** post-deployment smoke test and initial business-use observation only after authorized release.

No unresolved local engineering task is identified for Gate 5 preparation beyond the owner-dependent Gate 4 evidence and later release approval. No app code, Stable source, Printer Bridge, hosting configuration, DNS, or GuestPix resource was changed in this checkpoint.
