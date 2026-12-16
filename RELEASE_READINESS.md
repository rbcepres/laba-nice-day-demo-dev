# LND Stable v16.5.10 — Accepted Production Baseline

## MVP closure

MVP completion is 100%; all six gates are closed. Gate 6 owner production smoke passed: launch/version; existing records, payments, settings and reports; offline reload with records intact; reconnect without lost or duplicated records.

## Accepted deployment

- Production app version: v16.5.10.
- Stable Pages source commit: 1a4a28492fe1844cde81508b27884d87d8bc597f.
- GitHub Pages deployment: 8553823134, success.
- Production URL: https://rbcepres.github.io/laba-nice-day-demo/.
- Service-worker cache: lnd-demo-v16.5.10.
- Live page, manifest and service worker returned HTTP 200. Manifest display is standalone with relative start_url and scope.
- Isolated headless check confirmed active service-worker registration and offline reload; owner separately confirmed installed-app launch and retained production records.
- Previous Stable rollback baseline: commit 63ff30144423048993189c2b4f0b3b7597170f44. Rollback requires a new Pages deployment and does not undo browser-local data changes.

## DEV .25 deployment checkpoint — 2026-12-16

- DEV URL: https://rbcepres.github.io/laba-nice-day-demo-dev/.
- Published source tree: `2b4d244eda9079bf4ebc910f88bbb409a33f0f72`; Pages workflow `49691340726` completed successfully and latest Pages build is `built` for this commit.
- Live application `v16.5.10-dev.2.2.25` and service-worker cache `lnd-demo-dev-v16.5.10-dev.2.2.25` match; root, worker and manifest returned HTTP 200.
- DEV rollback target: .24 source `33930a0aba165d612305d83265b8627b55e29a46`.
- Stable production was read-only verified at v16.5.10 / `lnd-demo-v16.5.10`; no Stable or production-domain changes were made.
- Promotion readiness must be reassessed only after the owner completes the focused physical retest in `OWNER_DEVICE_ACCEPTANCE.md`, and requires separate explicit Stable approval. Current physical gate remains open.

The release came from accepted DEV .19 app source commit e96d0acdd9c521beba5e5078a33851707afbced4. Only index.html and sw.js were changed in Stable. The app/cache version identifiers match. Existing untracked owner documents in the Stable checkout were preserved.

## Gate 4 owner-approved exceptions and limitations

Physical Cash drawer activation and GCash-only non-activation were not tested; both are owner-approved exceptions and are not passes. Any resulting remediation is deferred; the attendant has physical keys. Printer transport acceptance passed with negotiated MTU 240, acknowledged 237-byte chunks and successful write callbacks. Other owner-reported physical acceptance and the tablet-only 12/12 passed in aggregate.

The MVP is browser-local with no backend/cloud sync. Stable and DEV share a web origin; separate browser profiles/devices remain the interim isolation method. JSON backup omits GCash proof images in IndexedDB; accepted for MVP. Do not treat code rollback as data rollback. These limits remain visible in ACCEPTANCE.md and the handover.

## Release operations

The owner verified an off-device JSON backup before deployment. For future releases, verify a fresh backup and application/cache pairing, preserve the prior Stable files, review the exact diff, obtain explicit approval before publishing, verify Pages build and live version/cache, and run owner-approved smoke checks. Restore the prior app files through a new Pages deployment if rollback is needed.

## Post-MVP work

Custom-domain status update (2026-12-15): Stable `lnd.rbcepres.com` now reports valid HTTPS and enforcement enabled; the live app and static assets return 200. Stable v16.5.10 and DEV .23 are unchanged. Runtime offline/PWA/origin-isolation browser checks and physical tablet acceptance remain open; retain the old PWA/data until they pass. See `CUSTOM_DOMAIN_MIGRATION.md`.

DEV .24 is published (commit `33930a0aba165d612305d83265b8627b55e29a46`, Pages deployment `8581014721` succeeded); .23 (`d470fd7bd550ef93b08d72c15466e0f7853dfcc6`) is the immediate rollback target. Live app and service-worker cache both report .24. Focused .24 physical acceptance is pending; the owner's previously passed .23 results remain accepted. Stable v16.5.10 and its working custom domain, DNS, and HTTPS remain unchanged. The custom-origin status and acceptance limits are in `CUSTOM_DOMAIN_MIGRATION.md`.
