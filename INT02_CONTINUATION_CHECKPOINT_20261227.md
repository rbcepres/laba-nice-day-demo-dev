# INT-02 Continuation Checkpoint — 2026-12-27

## Source identity and status

- Persistent checkout: `/Users/rcepres/LND/worktrees/lnd-int02-auth-deferred-dev32`
- Branch: `integration/int02-auth-deferred-dev32`
- Parent/baseline commit: `7eaf5932af6ff7d8ec28c05a694eb68b0d2f7386`
- Git common directory: `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`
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
- Host-side synthetic raw ciphertext SHA-256 timing: 10 MiB 26 ms; 50 MiB 39 ms; 100 MiB 105 ms; 200 MiB 155 ms. At 200 MiB, Node process RSS was about 1.34 GiB and ArrayBuffer accounting about 800 MiB in a sequential run. This is not a device peak bound. Packaging/encryption, actual upload, Drive verification, UI responsiveness, memory-pressure recovery and Fold-device behavior remain unmeasured.

The earlier disabled 79/79 result was a selected suite. The cumulative disabled count is 235/20. The prior equivalent `.32` count was 227/20; adding the eight backup recovery browser cases accounts for the difference without removing or weakening assertions. Similarly, enabled count rose from 246/1 to 254/1. Historical `265/265` is not current evidence.

Persistent evidence paths:

- Disabled cumulative: `artifacts/tablet-ux/host-side-runs/20261227T112938Z-46889-full`
- Enabled cumulative: `artifacts/tablet-ux/host-side-runs/20261227T110635Z-44374-auth-enabled`
- Focused backup UI: `artifacts/tablet-ux/host-side-runs/20261227T110322Z-43628-backup-focused`
- Backup/Worker Node run: console result 36/36; source tests in `tests/backup-worker.test.mjs`, `tests/backup-engine.test.mjs`, and `tests/backup-key-manager.test.mjs`.

Automated evidence is synthetic. No actual Google Drive upload/download/decryption/restore, live retention/recovery or replacement-device physical acceptance has been performed.

## Resource and retention risks

The whole-Blob `arrayBuffer()` SHA-256 path may have excessive peak memory near the 200 MiB supported limit. Host timing is fast but does not establish tablet feasibility. Retain the current size limit while measuring the Fold or a representative browser. If peak use is unacceptable, use a maintained, reviewed streaming SHA-256 implementation with vectors and split-boundary coverage rather than hand-written cryptographic primitives. Package retrieval is not currently available without network dependency access.

Trash remains subject to Google’s automatic expiration (typically up to 30 days) and continues consuming Drive quota until removed. After permanent Google deletion, LND recovery cannot restore the object. Do not automatically empty Trash. The non-atomic external modification race is not eliminated by Trash.

## Remote-access blocker and owner action

The local Worker package has no installed Wrangler binary, and no global installation was attempted. A single read-only Cloudflare connector check failed with `UNAUTHORIZED` and requested scopes `user:read`, `account:read`, and `workers-scripts.read`. Reconnect the Cloudflare app from ChatGPT Settings → Apps → Cloudflare and grant those read-only scopes. Do not send a token in chat. If direct local Wrangler use is preferred instead, use the approved Cloudflare login flow from a trusted terminal after installing the pinned project-local Wrangler only through an approved package source; do not broaden token permissions.

The temporary token named `LND Backup DEV` was reported to expire on 2026-12-26. Expiry/revocation and deletion of its former local plaintext file are not independently verified; its path is not recorded in the current checkout. In Cloudflare Dashboard → Manage Account → API Tokens, confirm it is expired or revoke it. Remove the known old local plaintext token file from its original location and verify it is absent; never paste or commit its contents. This cleanup is an owner action because no file path or authorized token store is available in this checkout.

Once access is restored, validate only the DEV Worker/D1 and synthetic DEV Drive dataset. No Production resource or live business data is in scope.

## Merge-back obligations

This checkpoint is not an integration. Preserve and later reconcile the Route B recovery source, `docs/lnd-int-gate-01`, INT-01, INT-02, accepted UX-MODAL-01 G02/G03/G04 work and follow-up G05, authentication deferral, Production `.3` backup hotfix, and other accepted fixes against Stable and relevant accepted DEV baselines. Do not merge into or replace shared DEV `.32` while its physical acceptance is pending. Keep unique branches/worktrees until independent source and evidence recovery has been verified.
