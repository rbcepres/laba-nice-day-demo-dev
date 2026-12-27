# INT-02 Continuation Checkpoint — 2026-12-27

## Source identity and status

- Persistent checkout: `/Users/rcepres/LND/worktrees/lnd-int02-auth-deferred-dev32`
- Branch: `integration/int02-auth-deferred-dev32`
- Parent/baseline commit: `7eaf5932af6ff7d8ec28c05a694eb68b0d2f7386`
- Git common directory: `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`
- Latest remote source checkpoint: `4b7ce4e175dc1270d8b5cce93ad9cc586f587695` on `origin/recovery/int02-integrity-v2-20261227`; an independent temporary clone matched the full commit and `git fsck --full --no-reflogs` passed. The preceding Wrangler-only checkpoint is `5b1565d3ef0f16712e6dc9b6b818f6ae36e22f44`, preserving the pinned CLI package independently before hash implementation.
- Baseline: published authentication-disabled DEV `.32`; source worktree is isolated from the accepted UX Modal worktree and shared DEV deployment.
- State: Route B backup and recovery source is substantially present as local WIP and has fresh synthetic regression. It is **not integrated, not owner-accepted, not deployed, and not live-Drive verified**. The historical original implementation and documentation commit objects remain unavailable. Do not claim byte-for-byte source equivalence.
- Recovery checkpoint: commit `12621f8420523c884816916a5bd707643b5fade6` is pushed to `origin/recovery/int02-integrity-v2-20261227`. It was fetched into a separate bare Git database at `/private/tmp/lnd-int02-checkpoint-verify-20261227.git`; the fetched full hash matched and `git fsck --full --no-reflogs --connectivity-only` passed. The verification clone is task-owned temporary data and will be removed. The checkpoint excludes raw session transcripts, credential files, synthetic screenshot artifacts and unrelated changed screenshots.

## Decisions and safeguards in this checkpoint

1. Drive-generated `sha256Checksum` plus `headRevisionId` is used as independent ciphertext verification. Session completion binds exact Drive file ID, revision, size, dataset, DEV environment, device, upload session and app metadata. Client `digestVerified` is a request prerequisite only; it cannot establish verified status on its own. Missing or mismatched Drive checksum/revision fails closed.
2. Device request signatures bind a canonical unsigned request-body digest as well as method, endpoint and one-use challenge. Challenge expiry, replay protection, device authorization and server-controlled dataset isolation remain enforced.
3. Drive has no documented revision-conditional update/delete mechanism for this operation. Retention uses Trash, separate D1 operation claims, exact pre/post checks and recover-from-Trash verification. Latest, pinned, pending and unverified backups are protected. The external modification race remains because metadata check and Trash update are non-atomic. LND does not empty Trash.
4. Protocol V1/V2 mismatch fails closed. Local guidance specifies Worker-first DEV rollout, updated client/service worker, retention of local pending backups and in-flight metadata, fresh challenge after update, and preserving additive D1 V2 fields on rollback. This plan is not yet exercised against live infrastructure.
5. Existing authentication-deferred configuration remains intact. No shared DEV or Stable modification was made.

## Fresh verification evidence

- Full authentication-disabled Playwright: **235 passed, 20 expected auth-enabled-only skips, 0 failed**, one worker. Includes the Stable `.12` synthetic upgrade/rollback scenario, backup recovery UI, inventory resets, data preservation, offline, pricing, payment and modal regression.
- Full authentication-enabled Playwright: **254 passed, 1 expected disabled-only skip, 0 failed**, one worker.
- Node inventory/pricing core: **47/47** in each configuration.
- Backup, key manager and Worker Node tests: **36/36**.
- Focused backup recovery UI: **8/8**.
- Earlier host-side timing for whole-Blob raw ciphertext SHA-256: 10 MiB 26 ms; 50 MiB 39 ms; 100 MiB 105 ms; 200 MiB 155 ms. A separate fresh-child diagnostic measured 200 MiB maximum RSS near 843 MiB (Blob plus whole-file buffer), while a simulated 1 MiB streaming hash was near 514 MiB because the Node fixture still held its source Buffer and Blob. These Node results are process-level comparisons, not browser-device measurements; the previously reported 1.34 GiB could not be reconstructed from a known process baseline.
- Added bounded-memory raw SHA-256 in `backup-engine.mjs`: hashes sequential 1 MiB Blob slices with exact standard SHA-256 using the vendored, pinned `@noble/hashes` 2.5.1 implementation. The supported 200 MiB limit, ciphertext bytes, upload chunking and wire protocol are unchanged. Tests cover known empty/`abc` vectors, split boundaries, prohibition of whole-Blob `arrayBuffer()` reads, and comparison against Web Crypto. Backup/key/Worker Node suite is **37/37 PASS**; cumulative matrices below were rerun after the change.

The earlier disabled 79/79 result was a selected suite. The cumulative disabled count is 235/20. The prior equivalent `.32` count was 227/20; adding the eight backup recovery browser cases accounts for the difference without removing or weakening assertions. Similarly, enabled count rose from 246/1 to 254/1. Historical `265/265` is not current evidence.

## 2026-12-27 follow-up: Wrangler restoration and bounded hash

- Wrangler `4.176.0` is now a project-local exact dependency in `cloudflare/backup-worker/package.json` and its lockfile. Source checkpoint `5b1565d3ef0f16712e6dc9b6b818f6ae36e22f44` is pushed to `origin/recovery/int02-integrity-v2-20261227`; an independent temporary clone returned the same full commit and `git fsck --full --no-reflogs` passed. No login, deploy, D1 migration, or credential change occurred.
- Isolated Node process benchmark (not a browser/device result): 10 MiB 24 ms / peak RSS 84.6 MiB; 50 MiB 131 ms / 212.9 MiB; 100 MiB 241 ms / 312.9 MiB; 200 MiB 456 ms / 517 MiB. The 200 MiB process began near 12.5 MiB RSS. A prior whole-arrayBuffer diagnostic was about 863 MiB peak at 200 MiB, so this reduced the Node peak by about 346 MiB at the cost of slower hashing. Packaging, encryption, live upload/verification, restore, UI response and physical-device memory remain unmeasured.
- The local source adds exact standard raw SHA-256 over sequential 1 MiB Blob slices via the vendored `@noble/hashes` 2.5.1 SHA-256 module. 200 MiB support, file bytes and wire format are unchanged. The package is MIT with no runtime dependencies; its documented Cure53 audit is for 1.0.0, not the pinned 2.5.1. The test asserts whole-Blob `arrayBuffer()` is never used and matches Web Crypto. Focused backup/key/Worker Node suite: **37/37 PASS**.
- Fresh full auth-disabled managed-Chrome run on the source including the hash change: core **47/47**, browser **235 passed, 20 expected auth-only skips, 0 failed**. Evidence: `artifacts/tablet-ux/host-side-runs/20261227T132501Z-54105-full/`.
- Fresh full auth-enabled managed-Chrome run: core **47/47**, browser **254 passed, 1 expected configuration skip, 0 failed**. Evidence: `artifacts/tablet-ux/host-side-runs/20261227T132943Z-55516-full/`.
- These runs use the synthetic Stable `.12` fixture and a task-owned managed Chrome. They do not validate Google Drive, deployed Worker checksums, physical-device resource behavior, actual restore, or replacement-device acceptance.
- Existing source changes are not merged into the accepted shared DEV `.32` baseline and have not been published. Stable and real shop data remain untouched.

Persistent evidence paths:

- Disabled cumulative: `artifacts/tablet-ux/host-side-runs/20261227T112938Z-46889-full`
- Enabled cumulative: `artifacts/tablet-ux/host-side-runs/20261227T110635Z-44374-auth-enabled`
- Focused backup UI: `artifacts/tablet-ux/host-side-runs/20261227T110322Z-43628-backup-focused`
- Backup/Worker Node run: console result 36/36; source tests in `tests/backup-worker.test.mjs`, `tests/backup-engine.test.mjs`, and `tests/backup-key-manager.test.mjs`.

Automated evidence is synthetic. No actual Google Drive upload/download/decryption/restore, live retention/recovery or replacement-device physical acceptance has been performed.

## Resource and retention risks

The incremental implementation removes the mandatory whole-file allocation, but JS Blob internals, packaging/encryption, browser buffers and upload scheduling can still use substantial memory. Retain the 200 MiB limit. Physical testing remains required on the Fold and representative shop tablet. Include 10, 50, 100 and 200 MiB synthetic files; measure elapsed packaging, encryption, raw digest, upload, verification and restore, memory where the browser exposes a meaningful metric, UI responsiveness, interruption recovery and app reload under memory pressure. `performance.memory` and `measureUserAgentSpecificMemory()` are not total OS process RSS; label those readings accurately. The package declares MIT and has zero runtime dependencies; its published security note cites a Cure53 audit of version 1.0.0, not 2.5.1. LND's use is narrow and compared to Web Crypto vectors; an independent audit of the exact pinned version is not established.

Trash remains subject to Google’s automatic expiration (typically up to 30 days) and continues consuming Drive quota until removed. After permanent Google deletion, LND recovery cannot restore the object. Do not automatically empty Trash. The non-atomic external modification race is not eliminated by Trash.

## Remote-access blocker and owner action

Wrangler was restored as an exact project-local `4.176.0` dependency under `cloudflare/backup-worker`; `--version`, help and scope listing work without credentials. No global toolchain change was made. Wrangler login has not been performed. `wrangler` OAuth scope listing exposes `account:read`, `user:read`, broad `workers_scripts:write` and `d1:write`, but no read-only Worker script or D1 scope. Do not authorize those broad scopes merely to inspect this DEV Worker. Cloudflare's current API token roles support a per-Worker Content Read-Only role; this is the least privilege for script source inspection. D1 read or writes need separate scope review. The already connected connector successfully listed accounts; Worker scripts returned HTTP 403 (the available detail does not distinguish connector capability from permissions), while D1 returned HTTP 401 / Cloudflare code 10000. No reconnection or credential mutation was performed.

The former temporary plaintext token file path was checked and is absent; the path and contents are intentionally kept out of this public-source branch. Session records show cleanup followed by a missing-file check. The `LND Backup DEV` token was scheduled to expire 2026-12-26, but current expiry/revocation is not remotely verified. Owner action: in Cloudflare Dashboard → Manage Account → API Tokens, confirm that named token is expired or revoke it after checking any remaining dependencies. Do not share its value.

## Wrangler and credential persistence status

The CLI is persistent now; credential persistence is not configured. The proposed Keychain flow remains a candidate: Wrangler documents `login --device --use-keyring`, but retrieval has not been tested across a new terminal, SSH, Codex, daemon restart or locked Keychain. No OAuth profile or API token exists in this checkout. Profiles are directory-bound convenience and do not make broad OAuth scopes resource-specific. The owner must authorize any new login/device flow on the managed Mac, and we must verify the resulting scope and execution contexts before using it for live DEV. Do not run the `cf` CLI migration banner suggestion; no global tooling change is approved.

Once access is restored, validate only the DEV Worker/D1 and synthetic DEV Drive dataset. No Production resource or live business data is in scope.

## Physical resource plan (NOT TESTED)

After a separately accessible isolated candidate is available, generate synthetic encrypted archives at 10, 50, 100 and 200 MiB. On the owner's Fold and representative shop-tablet hardware, record three runs each for archive packaging, encryption, raw SHA-256, upload, Drive verification, download, decrypt and restore; also capture maximum supported browser memory metrics, process-level device pressure if available, UI response during hashing, and behavior after interrupted upload/verification/restore or memory pressure. Browser heap APIs are estimates, not total app RSS. Keep the 200 MiB limit. Use a clean synthetic browser profile, no storage clearing on shop data, and no USB/ADB unless a specific measurement cannot be obtained otherwise. This is a proposed protocol, not physical evidence.

## Merge-back obligations

This checkpoint is not an integration. Preserve and later reconcile the Route B recovery source, `docs/lnd-int-gate-01`, INT-01, INT-02, accepted UX-MODAL-01 G02/G03/G04 work and follow-up G05, authentication deferral, Production `.3` backup hotfix, and other accepted fixes against Stable and relevant accepted DEV baselines. Do not merge into or replace shared DEV `.32` while its physical acceptance is pending. Keep unique branches/worktrees until independent source and evidence recovery has been verified.
