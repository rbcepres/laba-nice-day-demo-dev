# LND MVP Release Readiness — Stable v16.5.10

Status: Gate 5 is prepared. **Await explicit owner approval before Stable deployment.** No Stable files, deployment, hosting settings, DNS, or business data have been changed.

## Gate 4 disposition

Gate 4 is closed with owner-approved exceptions. The owner reports the .19 tablet-only aggregate 12/12 PASS, physical Bridge/receipt/reprint/labels/offline/reconnect/reboot checks PASS, and transport PASS: actual negotiated MTU 240, effective acknowledged job chunk 237 bytes, and successful write callbacks. The Cash drawer activation test and GCash-only non-activation test were not performed; both and any remediation are explicitly deferred. These are exceptions, not passes. The attendant has physical drawer keys. Evidence is recorded in ACCEPTANCE.md and OWNER_DEVICE_ACCEPTANCE.md.

## Current deployment references

| Environment | Pages source | Version evidence |
|---|---|---|
| DEV | commit e96d0acdd9c521beba5e5078a33851707afbced4; build 1465905398 built | v16.5.10-dev.2.2.19; cache lnd-demo-dev-v16.5.10-dev.2.2.19; live HTTP 200 |
| Stable | legacy main, root /; commit 63ff30144423048993189c2b4f0b3b7597170f44; build 1295360126 built | Live application v16.5.7; current service-worker cache lnd-demo-v16.5.9 |

Stable’s current app/cache labels disagree. The prepared promotion bundle reconciles them to application v16.5.10 and service-worker cache lnd-demo-v16.5.10. Do not edit Stable to fix the currently live mismatch before owner approval.

DEV immediate rollback remains .18 Pages commit 75ef473f01aa5c0d2aef180b263fa02f5f13d5da. Stable rollback reference is current source commit 63ff30144423048993189c2b4f0b3b7597170f44 and its exact deployable files.

## Prepared promotion bundle

Path: release-candidates/stable-v16.5.10/ in the DEV checkout.

Source: accepted DEV .19 app commit e96d0acdd9c521beba5e5078a33851707afbced4.

Files to promote:
- index.html — DEV version labels normalized to v16.5.10.
- sw.js — cache set to lnd-demo-v16.5.10.

The Stable manifest, icons and logos remain in place; these six assets were checked byte-identical between DEV .19 and Stable. PROMOTION_MANIFEST.json records SHA-256 hashes for source and candidate app files. A normalization check confirms that substituting the DEV version/cache identifiers back into the bundle reproduces the accepted DEV .19 index.html and sw.js exactly. This is a prepared local artifact; it has not been copied into Stable or deployed. The working DEV application and current live DEV candidate remain unchanged.

No README or non-runtime project documentation is included in the Pages promotion. No test harness or synthetic records are included. The app uses the existing Stable URL, manifest scope and relative start URL.

## Data and upgrade compatibility

The accepted .19 Playwright suite includes the synthetic upgrade test against the current Stable checkout. It verifies synthetic orders, payment entries including undated legacy data, released history, customers, inventory, settings, print configuration, and a synthetic IndexedDB proof image across app upgrade, reload, browser restart, service-worker replacement, and code rollback. The tested Stable checkout matches current Pages source commit 63ff30144423048993189c2b4f0b3b7597170f44. This is synthetic compatibility evidence, not a real-device backup.

No schema migration is included in .19. Retaining the same Stable URL preserves same-origin browser-local records. DEV and Stable paths share a browser origin and localStorage namespace; use separate browser profiles/devices. Service-worker activation can remove caches using either environment’s known prefixes, another reason not to use one browser profile for business Stable and DEV.

Before deployment the owner must export a fresh JSON backup, verify that it opens and is non-empty, and copy it off the tablet. JSON backup does not include GCash proof images in IndexedDB; this limitation is accepted for MVP. Keep the existing device/profile and do not clear data, uninstall the PWA, or treat code rollback as data rollback.

## Stable promotion procedure — only after explicit approval

1. Immediately before release, recheck Stable Pages source/build and preserve the exact current deployable files. Verify the owner’s fresh off-device backup.
2. Review release-candidates/stable-v16.5.10/PROMOTION_MANIFEST.json and the prepared index.html/sw.js. Confirm app v16.5.10, cache lnd-demo-v16.5.10, existing manifest scope/start URL, and unchanged Stable assets.
3. In the Stable repository on main, copy only the prepared index.html and sw.js. Stage only those two files; preserve the existing untracked owner documentation and all other files.
4. Commit and push to the configured Pages source branch only after approval. A push to Stable main triggers GitHub Pages publication; do not run a duplicate workflow or dispatch Actions.
5. Verify the Pages build is built for the expected commit. Check the existing Stable URL returns HTTP 200, visible app version is v16.5.10, service-worker cache is lnd-demo-v16.5.10, and PWA navigation works. With the owner, verify existing records and offline/reload availability without creating duplicate financial transactions.
6. If publication or smoke verification fails, restore the saved Stable index.html and sw.js from the pre-release source through the same Pages path, then verify rollback build/version/cache. This is code rollback only; restore data only from the owner’s verified backup and direction.

## Post-deployment smoke checks

- Existing installed PWA opens from the current production URL.
- Existing orders, payment ledger/history, customers, business settings, inventory and local reports remain accessible.
- Reload and one normal offline/reconnect check do not lose or duplicate records.
- If printing is exercised, distinguish Bridge command acknowledgment from physical output. The two drawer checks remain owner-approved exceptions and are not implied to have passed.
- Avoid non-synthetic payments solely for a release smoke test.

## Gate status and owner actions

- Gate 4: CLOSED with the documented drawer exceptions.
- Gate 5: technically prepared. Owner must make/verify the fresh off-device JSON backup and provide explicit Stable deployment approval.
- Gate 6/pilot: production smoke check and initial business-use observation follow only after approved deployment.

No deployment is authorized by this document.

## Deferred next Stable iteration — custom domain

Keep the existing GitHub Pages production URL for v16.5.10. Defer lnd.rbcepres.com to the next Stable iteration. This work must plan and validate cross-origin export/import of browser-local business data, data recovery/rollback, DEV/Stable storage-key and service-worker isolation, PWA installation, offline behavior, and Printer Bridge origin integration. Data will not follow a changed origin automatically. DNS, hosting and public URL changes require a separate decision; none are part of this release.
