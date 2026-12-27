# v16.5.14 Backup & Recovery — isolated readiness checkpoint (not a release candidate)

- Local branch/worktree: `feature/v16.5.14-backup-recovery` / `/private/tmp/lnd-backup-recovery`, provisional baseline `27bde5aede5f3f6d1a3cd52d9270ade45e363de8`.
- Current implementation checkpoint: `84d3bc24eb4800358299f6dc6914237a8dce9e63`, not a release candidate. Automated tests below ran against equivalent application source; only documentation and a trailing-whitespace cleanup followed.
- Automated local verification: inventory 40/40, backup/key/scheduler/Worker 29/29, retained Playwright 191/191 (one worker) after final local changes, focused backup UI 7/7. Stable upgrade fixture passes with explicit `LND_STABLE_ROOT`; no assertion changes.
- No immutable release candidate is claimed. The DEV Worker/D1 infrastructure is provisioned; a read-only Worker health request returned HTTP 200 on 2026-12-19. Real Google OAuth/Drive verification, replacement-device recovery, physical acceptance and integration onto finalized INT-01 remain release gates.
- Only DEV resources exist: Worker `lnd-backup-auth-dev` and D1 `lnd-backup-auth-dev` (`dac1039c-b4d3-4a8e-91f5-99ee2ce9574f`). No Production resource or paid Worker plan was created. A pre-existing unrelated R2 Paid subscription was left unchanged.
- Google Branding pages are not yet deployed. Proposed owner-domain callback is `https://backup-auth-dev.lnd.rbcepres.com/oauth/callback`; see `cloudflare/backup-worker/GOOGLE_OAUTH_BRANDING.md`. Awaiting the custom-host/key deployment gate, root-domain verification, OAuth client setup, Production consent and owner authorization from Mac. Health confirms Worker availability only, not OAuth readiness.
- Shared DEV publication remains prohibited while INT-01 physical acceptance is active. Stable v16.5.12 remains unchanged.

## v16.5.13 integrated DEV candidate — published and live-verified; physical acceptance pending

- Base: accepted DEV .36 app candidate 29f02fd528ef115c60b4e0373c14ba2005963d08, published .36 release 94356d6d0f5ebf99583f88e0202fc4ad8cf8faf6; owner physical acceptance Sections A–D passed. Immediate rollback target is published DEV .36. Stable remains v16.5.12 (141ff414aa28b8f094eb7c9832f4ed8a8b1edd7c).
- Auth implementation source: feature/v16.5.13-local-auth checkpoint 7ed8f4db18fab945058f0eec4dfb976cbd05ce15 (prior isolated browser run 176/176). Integration is in isolated branch integration/v16.5.13-local-auth, checkout /private/tmp/lnd-auth-integration-v16.5.13. Candidate version is .14 to distinguish this combined release from the prior isolated candidate.
- Immutable integrated app/test candidate: `f95343538d5139d4494fe6a8c8b73d265bec96d9` (`v16.5.13-dev.2.2.14`; SW cache `lnd-demo-dev-v16.5.13-dev.2.2.14`). Inventory engine 40/40, complete Playwright 184/184 on one worker, and final focused integration checks 4/4 passed. Coverage includes persisted signed-in .36 migration, legacy credential enrollment, permission boundaries, scoped approvals, recovery, account switching, credential-free backup/restore and retained inventory behavior.
- Authentication and scoped-approval dialogs were captured and inspected at 1097×634. The final run used isolated installed Chrome/CDP on port 4174 and synthetic data; sandbox port binding required approved isolated execution permission. No unrelated processes were changed. App code is frozen at the tested candidate; documentation may be committed separately.
- Release commit `f4aecc4d56ea480fce66ada6946f1a30fc0e709c` was pushed as a fast-forward to DEV `main` and is documentation-only relative to tested app/test candidate `f95343538d5139d4494fe6a8c8b73d265bec96d9`. GitHub Pages reports `built` for `f4aecc4` (updated 2026-12-19 07:37:47 UTC). The live URL is `https://rbcepres.github.io/laba-nice-day-demo-dev/`; app and cache are `v16.5.13-dev.2.2.14` and `lnd-demo-dev-v16.5.13-dev.2.2.14`.
- Live root, worker, manifest, inventory engine/UI, local-auth, app support scripts/styles and DEV install assets match local SHA-256. Isolated installed Chrome reported HTTP 200, correct standalone DEV manifest metadata, active service-worker control, expected cache, offline reload, DEV/Stable storage isolation, and zero page errors. `.36` release `94356d6d0f5ebf99583f88e0202fc4ad8cf8faf6` remains the immediate application rollback target.
- Release gates are complete. Owner physical auth acceptance remains open; INT-01 must not close until that acceptance and a final canonical DEV `main` integration check. The candidate is already on `main` through the published fast-forward release. Stable v16.5.12 remains unchanged.
- No Stable promotion, business data reset, Stable data rollback or other-project changes.

# LND Stable v16.5.10 — Accepted Production Baseline

## DEV .36 release — owner physical acceptance complete — 2026-12-19

- Approved scope: inventory UX refinements only. Immutable tested application/test candidate `29f02fd528ef115c60b4e0373c14ba2005963d08` (`v16.5.12-dev.2.2.36`), based on published DEV .35 accepted application tree `2b03a29c1e90e1016e4bf80b31f3209132c26915`. Release/documentation commit `94356d6d0f5ebf99583f88e0202fc4ad8cf8faf6`; application assets are unchanged from the tested candidate. Stable v16.5.12 (`141ff414aa28b8f094eb7c9832f4ed8a8b1edd7c`) is not modified.
- Gates passed: inventory engine 40/40; full retained Playwright suite 170/170 on one worker; persisted Stable v16.5.12 upgrade path; offline persistence, service-worker, manifest, and origin isolation regression; visual screenshot review; syntax and whitespace checks. Chrome/CDP uses the isolated LND fixture on port 4174 and explicit `LND_STABLE_ROOT`.
- DEV Pages run `50447374376` completed successfully. Live version/cache are `.36`; live index, worker, manifest and inventory script hashes match the release files. Fresh-profile live Chrome verified worker control, offline reload, standalone manifest metadata and DEV/Stable origin isolation. `.35` remains the immediate DEV rollback target. No data, schema or inventory accounting behavior changes.
- Owner confirms .36 physical inventory Sections A–D passed without exception. .36 is the accepted inventory baseline. INT-01 Local Authentication integration is now active on an isolated branch; authentication is not yet published or accepted. Retain Stable production physical smoke and non-inventory acceptance deferred from .27 as open.

## DEV .35 release verification — published successfully — 2026-12-18

The frozen application tree is `2b03a29c1e90e1016e4bf80b31f3209132c26915` (`v16.5.12-dev.2.2.35`). Verification checkpoint `ce8f427f6134e2764b83d9c321c6ca5e1feaad6f` and release source commit `84d8e2b0bdfc090cd1de6a809cf6cf221525ec56` preserve the tested app/SW bytes. Engine tests passed 40/40; focused browser checks 58/58; full one-worker Playwright suite 164/164. DEV Pages run `50241782967` succeeded; live app/cache are `.35`, live asset hashes match, and isolated browser verification confirmed service-worker control, offline reload and storage separation from Stable `lnd.rbcepres.com` v16.5.11. Preserve published `.34` main/source commit `462a6b02f5560dd67ce46dc9bb75f62191e8ed3f` (application candidate `19b0753d7de02f908964e08ad51f8c60b857eea6`) as rollback. No physical acceptance is inferred; Stable must remain unchanged.

## DEV .34 publication checkpoint

The `.34` candidate passed 37/37 inventory-engine tests and 156/156 Playwright tests on immutable app/test commit `19b0753d7de02f908964e08ad51f8c60b857eea6`. DEV source/release commit `c2038feadb7dea0d65c845c5aba301dc5518af8f` was published; GitHub Pages legacy build `1477225882` is `built` for that exact commit. Live app, cache, manifest, assets, offline reload, service-worker control and DEV/Stable origin isolation passed. Published `.33` (`74742c3ecfe81e0ae416cd5ecbaac326160e4c9e`) is the rollback point. This is a DEV-only release. Physical acceptance remains open; this does not authorize Stable promotion. Stable v16.5.11 remains unchanged.

## DEV .32 publication and future Stable promotion guard

DEV v16.5.12-dev.2.2.32 is published from source commit `027adb771aacfadcbb90bb25b4c72898228909a1`; Pages deployment `50010584646` succeeded. Tested application candidate `5b61904b2653e7f0a1b1d25d3b18f0451eadbc2b` passed 150/150 Playwright and 30/30 inventory-engine tests; published app/SW files are identical. Live version, manifest, worker cache and assets were verified. .31 (`a354d3a741546170f4cd63d5ca5081c756de3867`) is the immediate rollback. Stable remains v16.5.11 and was not changed. For any future Stable promotion, use Stable's own manifest and production icons; do not copy the DEV manifest or `dev-*` assets. Verify production name/short name, scope/effective identity and cache, and confirm DEV badge/favicon are absent. Physical installed-PWA identity refresh remains pending; browser-level offline behavior was tested on the candidate but not separately against the published origin. See `DEV_BRANDING.md`.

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
- At the time of this .25 deployment checkpoint, focused physical retest was pending. It is now owner-confirmed PASS per the preflight below. Production-origin physical acceptance remains open and Stable promotion still requires explicit owner authorization.

## Stable v16.5.11 promotion preflight — owner-authorized, not yet deployed

- DEV .25 physical acceptance is owner-confirmed PASS. Approved DEV source tree: `2b4d244eda9079bf4ebc910f88bbb409a33f0f72`.
- Current Stable main/CNAME baseline: `b7aef408cbc1e680aa85cef9e239a09225793a6b`; keep as rollback target. Prepared fast-forward promotion commit: `8495c3e58cd8fe8e9dd8bbb6cf05bf9386c723bd`.
- The bundle copies the accepted .25 `index.html`, `.25` assets and supporting `.24` assets/diagnostic. App and backup metadata normalize to v16.5.11; service-worker cache normalizes to `lnd-demo-v16.5.11`. The manifest, icons and `CNAME` (`lnd.rbcepres.com`) are retained. Pages source remains `main`/root, HTTPS enforcement remains enabled. No DNS or Pages setting changes are part of this release.
- DEV and Stable source both carry `schemaVersion: 21`; this release does not increment schema version or introduce a new data migration. It retains browser-local storage and does not clear origin data.
- Local package smoke passed version, assets, SW control and offline reload. Production-origin browser checks remain to be performed after publishing; production physical acceptance remains separately open.
- **Pre-push safeguard:** the last owner-confirmed off-device backup is from the previous Stable release. The established procedure requires a fresh backup of current Stable state, saved off-device and verified accessible. The promotion commit is prepared but not pushed until that is confirmed.
- After confirmation: fast-forward push only; verify Pages deployment; check app/cache/manifest/CNAME, worker control and offline reload; test DEV/Stable origin storage separation in ephemeral contexts; preserve `b7aef40` for rollback. Rollback is a new Pages deployment of that parent; it cannot reverse local data changes.

The release came from accepted DEV .19 app source commit e96d0acdd9c521beba5e5078a33851707afbced4. Only index.html and sw.js were changed in Stable. The app/cache version identifiers match. Existing untracked owner documents in the Stable checkout were preserved.

## Gate 4 owner-approved exceptions and limitations

Physical Cash drawer activation and GCash-only non-activation were not tested; both are owner-approved exceptions and are not passes. Any resulting remediation is deferred; the attendant has physical keys. Printer transport acceptance passed with negotiated MTU 240, acknowledged 237-byte chunks and successful write callbacks. Other owner-reported physical acceptance and the tablet-only 12/12 passed in aggregate.

The MVP is browser-local with no backend/cloud sync. Stable and DEV share a web origin; separate browser profiles/devices remain the interim isolation method. JSON backup omits GCash proof images in IndexedDB; accepted for MVP. Do not treat code rollback as data rollback. These limits remain visible in ACCEPTANCE.md and the handover.

## Release operations

The owner verified an off-device JSON backup before deployment. For future releases, verify a fresh backup and application/cache pairing, preserve the prior Stable files, review the exact diff, obtain explicit approval before publishing, verify Pages build and live version/cache, and run owner-approved smoke checks. Restore the prior app files through a new Pages deployment if rollback is needed.

## Post-MVP work

Custom-domain status update (2026-12-15): Stable `lnd.rbcepres.com` now reports valid HTTPS and enforcement enabled; the live app and static assets return 200. Stable v16.5.10 and DEV .23 are unchanged. Runtime offline/PWA/origin-isolation browser checks and physical tablet acceptance remain open; retain the old PWA/data until they pass. See `CUSTOM_DOMAIN_MIGRATION.md`.

DEV .24 is published (commit `33930a0aba165d612305d83265b8627b55e29a46`, Pages deployment `8581014721` succeeded); .23 (`d470fd7bd550ef93b08d72c15466e0f7853dfcc6`) is the immediate rollback target. Live app and service-worker cache both report .24. Focused .24 physical acceptance is pending; the owner's previously passed .23 results remain accepted. Stable v16.5.10 and its working custom domain, DNS, and HTTPS remain unchanged. The custom-origin status and acceptance limits are in `CUSTOM_DOMAIN_MIGRATION.md`.
# DEV .33 correction release record — 2026-12-17

- Published candidate: `v16.5.12-dev.2.2.33`, source/deployment SHA `74742c3ecfe81e0ae416cd5ecbaac326160e4c9e`.
- Pages workflow `50018664129`: success. Pages deployment `8627311623`: success, environment URL https://rbcepres.github.io/laba-nice-day-demo-dev/.
- App, manifest and service-worker assets are byte-identical to candidate. Live version .33; worker cache `lnd-demo-dev-v16.5.12-dev.2.2.33`; manifest `Laba Nice Day DEV` / `LND DEV`, `./` start/scope and standalone display.
- Candidate safeguards: no schema/storage migration or data reset; invalid inventory state is shown as a non-destructive diagnostic. Previous published DEV .32 (`027adb771aacfadcbb90bb25b4c72898228909a1`) is preserved as immediate rollback. Stable v16.5.11 unchanged.
- Evidence: inventory engine 30/30; Playwright 154/154, one worker; live isolated Chrome smoke passed service-worker control, offline reload, and DEV/Stable origin storage separation. Physical acceptance remains pending.
# INT-02 pause and release boundary — 2026-12-20

INT-02 is paused and is not a release candidate. DEV Worker/D1 and local source are retained; no full Drive payload E2E, decrypt/restore, replacement-device recovery or physical acceptance is claimed. The outstanding automation and integration gates are listed at the top of `ROADMAP.md`. Do not merge or publish this work. The future forward integration of INV-OVERRIDE-01 is required only when INT-02 resumes and reconciles onto its final accepted baseline.
