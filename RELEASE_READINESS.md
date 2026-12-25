## DEV .16 — AUTH-UX-01 shake refinement — published and verified

- Immutable tested app candidate `c4b1e4a1eb76705f3e6dd01e31ef9f8c2e23e391`, version `v16.5.13-dev.2.2.16`; changes are a 360ms 5–6px auth shake, motion runtime regressions and version/cache markers.
- Focused Local Authentication + DEV branding suite passes 20/20, including runtime playback and reduced-motion behavior. Prior `.15` retained full evidence remains 40/40 engine and 187/187 Playwright; inventory tests were not repeated for this CSS-only correction. Syntax and whitespace checks pass.
- Published release commit `e3184a7e10076f3c72a735cbf3870236bff71e34`; Pages run `50571073670` succeeded. Live version/cache are `.16` / `lnd-demo-dev-v16.5.13-dev.2.2.16`; app, worker and manifest SHA-256 match tested files. Installed-Chrome checks passed for worker control, offline reload, manifest and DEV/Stable storage isolation. `.15` remains rollback at `ebbdcc746bfa14141650785ff8226bd5afbbfc3d`. Only shake physical retest remains; no Stable promotion.

## DEV .15 — AUTH-UX-01 publication gate

- Tested immutable candidate: `57113ae95d301d478b0af4293f98da49fb1601c2` (`v16.5.13-dev.2.2.15`), with AUTH-UX-01 inline validation and aligned version markers.
- Required tests pass: inventory engine 40/40; full Playwright 187/187 with one worker; focused auth/backup/service-worker/branding checks 45/45. Syntax and whitespace checks pass.
- Release will fast-forward from published `.14` at `27bde5aede5f3f6d1a3cd52d9270ade45e363de8`. Preserve `.14` as rollback. Stable v16.5.12 remains untouched. Physical authentication acceptance remains open and is not a publication gate for DEV.
- Publication verified: release commit `0b2d613d6ca22bd55c548c2a556ad4f709a3e8ba`; Pages run `50568380696` succeeded. Live app/cache are `.15` / `lnd-demo-dev-v16.5.13-dev.2.2.15`. Live SHA-256 for index, worker, manifest, auth, version and inventory scripts matches the candidate. Manifest identity is DEV/standalone; isolated browser confirms the new worker controls the page, offline reload succeeds, and local storage is isolated from Stable. Physical retest is pending; Stable v16.5.12 unchanged.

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
# Integrated consumable pricing — DEV .18 preparation only

Recommended next Stable scope/version: v16.5.13, including approved consumable pricing. This is not Stable approval. Preserve published DEV `.17`; INT-02 remains paused/excluded.

DEV `.18` release gates remain open: focused end-to-end browser tests; full retained one-worker Playwright regression; persisted `.17` upgrade/data preservation including prior transactions, payment ledger, inventory history, local media references and auth identities; manual override/customer-provided/None compatibility; actual vs billable snapshots; charges/receipt/history/export totals; inspected tablet/reduced-height/phone screenshots; `git diff --check`; immutable tested application hash; and live asset/SW/offline/storage isolation checks. The last browser attempt failed at Chrome startup before tests (no DevToolsActivePort in 45s); it is infrastructure evidence only.

No Stable application, data, configuration, domain, or media was accessed or changed. Owner-approved release-specific JSON media-backup exception remains applicable; fresh verified off-device business-data backup and all live-Production safeguards still gate any later promotion.

## v16.5.15 consumable candidate `.18` — verification blocked, not releasable

The implementation remains isolated at `/private/tmp/lnd-consumable-pricing-v16.5.15` on `feature/v16.5.15-integrated-consumable-pricing`. Pure Node verification is 46/46 and syntax/whitespace checks pass. Minimal Chrome/CDP failed before application tests: after allowing only the LND test server bind on port 4174, Chrome at the established app path did not create `DevToolsActivePort` within 30 seconds; stdout and stderr were empty. The task-owned profile was private (0700) and cleaned up. This is a fixture blocker; no Playwright, persisted-upgrade, visual, or complete regression evidence exists for `.18`. Do not create/publish an accepted candidate until the minimal browser smoke and all browser release gates pass.

Rollback target remains accepted DEV `.17` (release `fccf939c2fea8120115dee630c4fc5e3b0d05ca4`). Old application code will ignore the new per-load consumable snapshots; if rollback is needed, preserve data and avoid starting/consuming pending `.18` orders with paid or complimentary quantities until compatible handling is available. No Stable or Production changes are authorized.

Browser troubleshooting remains the sole release blocker. Compared with previously successful LND worktrees, executable and flags match. A corrected minimal Chrome smoke with isolated profile and free fixed port still produced no CDP endpoint in 15 seconds (Chrome remained alive; empty stdout/stderr). Memory free 48%; process enumeration/swap detail unavailable due host permissions. Do not run full browser suite or publish until a minimal smoke succeeds. Minimum unblock: a supported, working isolated Chrome/CDP runtime for the LND test session. No code change can be validated around this gate.

Latest external CDP run found and fixed a pricing-loop runtime bug; added automated assertions for multi-load combinations and absolute overrides preserving charge totals. Post-fix browser verification could not start reliably: page setup 30 s and worker `connectOverCDP` 10 s timeouts. Elevated HTTP reached `/json/version` once at 10:48:47Z, but at 10:51:45Z timed out; sandboxed HTTP returned `EPERM`. Owner reports SSH-side Chrome remains healthy. No proxy variables, and no Chrome process was signaled. Minimum blocker is stable access to the existing loopback endpoint from the elevated Codex command/worker context; do not launch another Chrome. `.18` is still unverified and unreleasable.

## Host-side focused regression instruction

A reusable SSH-host runner is prepared at `scripts/run-host-playwright.sh`. First execute `bash scripts/run-host-playwright.sh focused` from `/private/tmp/lnd-consumable-pricing-v16.5.15`. It preflights the existing owner-managed endpoint, fails safely if local port 4174 is occupied, runs the focused consumable suite with one worker, synthetic state, isolated contexts and no actual Stable data, and preserves artifacts in a timestamped `artifacts/tablet-ux/host-side-runs/` directory. Wait for and inspect that evidence before launching full mode. No release candidate/publication until tests and visual/upgrades pass.


## Reconstruction checkpoint

Current pricing checkout: `~/LND/worktrees/lnd-consumable-pricing-recovery`. Earlier temporary paths and checkpoint IDs above are historical evidence. This replay starts at published DEV .17 and requires fresh acceptance. The synthetic Stable source fixture is `~/LND/worktrees/lnd-stable-v16.5.12-regression`. Activate managed Chrome using `bash scripts/run-host-playwright.sh gated managed`. The external browser mode remains available for the dedicated LND endpoint on port 19437. INT-01 remains accepted. INT-02 is paused and excluded. The release requires fresh automated verification and one consolidated physical acceptance session for affected workflows and still-open .17 items.

## Reconstructed DEV .18 release readiness

The application tree matches the immutable full-run candidate. Fresh pricing, inventory and browser suites passed, including customized catalog values, legacy charges, stock exceptions, accepted authentication, checkout/receipt/CSV consistency and offline reload. The supplemental merchant QR test validates same-origin media retention through upgrade and code rollback. Physical acceptance is pending. The accepted release-specific JSON backup limitation does not remove the off-device business backup requirement for eventual Stable promotion.

## Reconstructed DEV .18 live verification

DEV v16.5.13-dev.2.2.18 is live at https://rbcepres.github.io/laba-nice-day-demo-dev/. Pages build 1485306281 reported built for release 1bdfe9074921e9558de31b4e848a470e76be8034. SHA-256 matched the live worker, manifest, application and all precache assets to the release. A task-owned Chrome profile verified live service-worker control, scope, versioned cache, offline reload and isolation from a second synthetic origin. Owner physical acceptance remains pending. Rollback is DEV .17 at fccf939c2fea8120115dee630c4fc5e3b0d05ca4.

## DEV .19 consolidated acceptance fix readiness — 2026-12-25

Tested application candidate: `750d84d1e4f15fbaf9979044ea3de5950a9b3592`, version `v16.5.13-dev.2.2.19`, cache `lnd-demo-dev-v16.5.13-dev.2.2.19`. Managed Chrome evidence: focused 11/11, Node 47/47, full Playwright 202/202, one worker, no skipped/flaky tests. Evidence directory: `artifacts/tablet-ux/host-side-runs/20261224T171940Z-69081-gated/`. Candidate code and release markers passed; existing Stable fixtures were synthetic. Automated upgrade/offline/media references and retained payment/auth/inventory/printing coverage passed.

Approved DEV publication may proceed after preserving `.18` release `1bdfe9074921e9558de31b4e848a470e76be8034` as rollback and checking the canonical DEV remote target. After publication, live deployment/version/cache/asset consistency, service-worker control, offline reload and DEV/Stable storage isolation must be verified and recorded. Physical touch behavior remains pending because browser emulation cannot establish the tablet-specific trigger. Stable is live production and has not been changed or authorized for promotion. INT-02 remains paused.

### Publication complete — DEV .19 — 2026-12-25

Pages build `51634708699` succeeded for release/documentation commit `7e47b429da9249c1e26f86a4f6e3204dbb6655d`. The exact app files match tested candidate `750d84d1e4f15fbaf9979044ea3de5950a9b3592`. Live app/cache `.19`; SHA-256 match for index, worker, manifest, inventory-redesign, consumable-pricing and local-auth; live worker control, offline reload, DEV manifest and no uncaught page errors verified with fresh isolated Chrome. Stable remains unchanged and was not opened. `.18` `1bdfe9074921e9558de31b4e848a470e76be8034` is rollback. Physical retest remains pending.

## DEV .20 inventory touch diagnostic — published and live-verified — 2026-12-25

Candidate `2651743a21d82fc95de5d6bef769fe3b4bc0ec60` contains only the DEV-scoped owner touch diagnostic and candidate-version/service-worker asset updates. Fresh gates passed: focused 13/13, engine/pricing 47/47, complete retained Playwright 204/204, one worker, managed Chrome. Evidence: `artifacts/tablet-ux/host-side-runs/20261225T024154Z-543-gated/`.

Release status: **published and live-verified as a diagnostic aid**. The physical `.19` inventory scrolling failure remains unresolved; browser emulation is not physical acceptance. The diagnostic UI is a locally verified aid, not a correction. Do not represent `.20` as fixing scrolling. `INV-CONFIG-01` and `PRICE-CLARIFY-01` are closed as passed; `INV-SCROLL-01` remains open. No Stable change or INT-02 activity.

`UX-MODAL-01` is an audit-only proposal in `UX-MODAL-01_AUDIT.md`; implementation and any modal content/design release are out of this candidate.

### DEV .20 publication and live smoke — 2026-12-25

Published DEV main fast-forwarded from .19 `7e47b429da9249c1e26f86a4f6e3204dbb6655d` to release/documentation checkpoint `7974f89aa45e78ec20e8452273213f9aefe6857a`; tested application commit is `2651743a21d82fc95de5d6bef769fe3b4bc0ec60`. The release contains the bounded DEV owner diagnostic plus version/cache, regression and documentation updates. `.19` remains the immediate rollback.

Live HTTPS returned 200. App version and worker cache are `v16.5.13-dev.2.2.20` / `lnd-demo-dev-v16.5.13-dev.2.2.20`. SHA-256 matched tested files: `index.html` `ec9cf30998975fc93308de064cd42319feb0b0e74da1abf5e34ea9a1b4c584fa`; `sw.js` `5a266a62610605f36725aaa1ff348b69901a6a4883a1b5985bd821dfa6f668bc`; `manifest.webmanifest` `eaa1111dbab63b67cca59c8822e4b59252fc5388511d0457966c175fb0de6b1f`; `v27.js` `a65db0d9ce8bb1d9564fe1fbfb8da1bf62ec2ffc66fb04f1f2d747804774e601`; and `inventory-scroll-diagnostics.js` `8f05d4f816ac0d0b4ed8d966d159754235d0d13e053a463eca08663efb2d3c4c`. The live manifest matches the tested file (DEV name/icons and relative start URL/scope). A fresh private Chrome profile verified worker control, offline reload, diagnostic module availability, and zero uncaught page errors. The synthetic DEV origin `https://rbcepres.github.io` is distinct from Stable `https://lnd.rbcepres.com`; Stable was not opened. Live smoke evidence is retained at `artifacts/tablet-ux/host-side-runs/20261225T024154Z-543-gated/deployment/live-smoke.json`.

The owner still needs to use the touch diagnostic to locate the physical scroll failure. Automated tests are not physical acceptance.

### DEV .21 responsive scroll fix — release gate — 2026-12-25

Tested application candidate: `a4d528b4d4cf0b3d0d3eee9c52a6bd4637ff1949`, version `.21`, rollback `.20`. Gated one-worker managed Chrome evidence: 13/13 focused, 47/47 inventory/pricing engine, 206/206 full Playwright at `artifacts/tablet-ux/host-side-runs/20261225T034754Z-13565-gated/`. The confirmed narrow-layout scroll chaining correction is automated-verified. DEV publication is authorized after release safeguards; after publication verify live assets, manifest, service worker and cache version, offline reload and DEV/Stable origin isolation. `INV-SCROLL-01` still requires physical scrolling acceptance. No Stable promotion; INT-02 remains paused.

Publication completed: release/documentation commit `fd511d966d131f9c3d88c5f67e638e817749ba9f`; Pages build `1502198625` is built for that SHA. Live `index.html`, `sw.js` and `manifest.webmanifest` SHA-256 match the tested tree. Managed Chrome live smoke verified version `.21`, standalone DEV manifest, service-worker control, `.21` cache, offline reload and no page errors. DEV origin differs from Stable; Stable was not visited. Live evidence is under `artifacts/tablet-ux/host-side-runs/20261225T034754Z-13565-gated/deployment/`. `.20` is rollback. Only the focused physical scrolling retest remains for this finding.

### Accepted DEV .21 baseline and future Stable cleanup

Owner physical acceptance for `.21` checks A–C passed without exceptions; `INV-SCROLL-01` is closed. Accepted application candidate is `a4d528b4d4cf0b3d0d3eee9c52a6bd4637ff1949`; `.20` is the prior rollback target. Before any separately approved Stable promotion, remove the DEV-only inventory touch diagnostic, its settings entry and diagnostic-only code/data from the promotion package, and verify the Stable asset bundle does not expose the feature. This is release cleanup, not a reason for another DEV publication. Preserve `.21` unchanged as the accepted DEV baseline. Stable promotion still requires separate explicit owner approval and all standing Production safeguards.

`UX-MODAL-01` remains a proposal only. See `UX-MODAL-01_AUDIT.md` for the complete modal inventory, proposals, priorities and estimates. No modal changes are included in the accepted `.21` application.
