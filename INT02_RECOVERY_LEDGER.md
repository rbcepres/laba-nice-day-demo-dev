# INT-02 Route B source recovery ledger

**Recovery status:** PARTIALLY RECOVERED — UNAUDITED — UNTESTED. This ledger is a source-provenance record, not acceptance evidence.

## Evidence and replay basis

- Source records: December 20 preservation copies at `~/LND/worktrees/recovery-20261220/session-preservation/lnd-rollout.jsonl` and `~/LND/recovery-vault-20261220/lnd-rollout.jsonl`, plus the longer isolated-profile session at `~/.codex-isolated/sessions/2026/12/14/rollout-2026-12-14T09-54-06-01a27241-d2ff-7111-abff-b0ac3d16caa1.jsonl`. Hashes and common-device limitation are recorded in the project recovery notes.
- Starting source checkpoint: `27bde5aede5f3f6d1a3cd52d9270ade45e363de8`. Original implementation/documentation commits remain unavailable as Git objects. Recovery classification is Route B: replay from preserved source-modification records, not exact Git checkpoint recovery.
- Indexed record reconciliation: 31 unique LND INT-02 paths; 18 add operations, 255 update operations and one delete operation. Paths and operation ranges are enumerated below.
- Replayed exact successful patch operations and recorded direct file-edit commands in chronological order. Failed original patch/direct operations were not treated as successful. Historical test and deployment commands were not rerun during replay.
- The recorded `mv cloudflare/backup-worker/src/index.js .../index.mjs` completed before the historical command’s test failure; final entrypoint is represented by `index.mjs`. The failed test was not treated as a source rollback.

## Per-path ledger

| Path | Recorded edits (add/update/delete) | Session event range | Recovery status | Verification |
|---|---:|---|---|---|
| `BACKUP_RECOVERY_ARCHITECTURE.md` | +1 / ~5 / -0 | session lines 61026–68762 | Recorded edits replayed; source audit pending | NOT TESTED |
| `ROADMAP.md` | +0 / ~13 / -0 | session lines 61046–74209 | Recorded edits replayed; source audit pending | NOT TESTED |
| `PROJECT_HANDOVER.md` | +0 / ~14 / -0 | session lines 61051–74209 | Recorded edits replayed; source audit pending | NOT TESTED |
| `DECISIONS.md` | +0 / ~3 / -0 | session lines 61051–68745 | Recorded edits replayed; source audit pending | NOT TESTED |
| `DEVELOPMENT_STATUS.md` | +0 / ~18 / -0 | session lines 61051–74315 | Recorded edits replayed; source audit pending | NOT TESTED |
| `backup-engine.mjs` | +1 / ~28 / -0 | session lines 61073–67627 | Recorded edits replayed; source audit pending | NOT TESTED |
| `tests/backup-engine.test.mjs` | +1 / ~17 / -0 | session lines 61101–67714 | Recorded edits replayed; source audit pending | NOT TESTED |
| `backup-restore.mjs` | +1 / ~6 / -0 | session lines 61212–64059 | Recorded edits replayed; source audit pending | NOT TESTED |
| `backup-scheduler.mjs` | +1 / ~15 / -0 | session lines 61346–67478 | Recorded edits replayed; source audit pending | NOT TESTED |
| `package.json` | +0 / ~2 / -0 | session lines 61459–63823 | Recorded edits replayed; source audit pending | NOT TESTED |
| `backup-recovery-ui.mjs` | +1 / ~25 / -0 | session lines 61654–67485 | Recorded edits replayed; source audit pending | NOT TESTED |
| `index.html` | +0 / ~4 / -0 | session lines 61694–66844 | Recorded edits replayed; source audit pending | NOT TESTED |
| `sw.js` | +0 / ~3 / -0 | session lines 61750–65352 | Recorded edits replayed; source audit pending | NOT TESTED |
| `tests/backup-recovery.spec.mjs` | +1 / ~21 / -0 | session lines 61789–66850 | Recorded edits replayed; source audit pending | NOT TESTED |
| `tests/server.mjs` | +0 / ~2 / -0 | session lines 61849–66323 | Recorded edits replayed; source audit pending | NOT TESTED |
| `tests/final-ux.spec.mjs` | +0 / ~1 / -0 | session lines 62142–62142 | Recorded edits replayed; source audit pending | NOT TESTED |
| `ACCEPTANCE.md` | +0 / ~9 / -0 | session lines 62998–74209 | Recorded edits replayed; source audit pending | NOT TESTED |
| `backup-key-manager.mjs` | +1 / ~5 / -0 | session lines 63254–63838 | Recorded edits replayed; source audit pending | NOT TESTED |
| `cloudflare/backup-worker/src/index.js` | +1 / ~2 / -0 | session lines 63285–63384 | RENAME: final source is `cloudflare/backup-worker/src/index.mjs` | NOT TESTED |
| `cloudflare/backup-worker/README.md` | +2 / ~1 / -1 | session lines 63285–68183 | Recorded edits replayed; source audit pending | NOT TESTED |
| `cloudflare/backup-worker/schema.sql` | +1 / ~2 / -0 | session lines 63285–67588 | Recorded edits replayed; source audit pending | NOT TESTED |
| `backup-device-auth.mjs` | +1 / ~3 / -0 | session lines 63354–67409 | Recorded edits replayed; source audit pending | NOT TESTED |
| `tests/backup-key-manager.test.mjs` | +1 / ~2 / -0 | session lines 63363–64189 | Recorded edits replayed; source audit pending | NOT TESTED |
| `tests/backup-worker.test.mjs` | +1 / ~20 / -0 | session lines 63391–68310 | Recorded edits replayed; source audit pending | NOT TESTED |
| `cloudflare/backup-worker/src/index.mjs` | +0 / ~23 / -0 | session lines 63405–68296 | Recorded edits replayed; source audit pending | NOT TESTED |
| `backup-worker-provider.mjs` | +1 / ~1 / -0 | session lines 63453–67416 | Recorded edits replayed; source audit pending | NOT TESTED |
| `RELEASE_READINESS.md` | +0 / ~5 / -0 | session lines 65252–74209 | Recorded edits replayed; source audit pending | NOT TESTED |
| `cloudflare/backup-worker/migrations/0002_single_authorized_device.sql` | +0 / ~1 / -0 | session lines 67589–67589 | Recorded edits replayed; source audit pending | NOT TESTED |
| `cloudflare/backup-worker/wrangler.toml` | +1 / ~1 / -0 | session lines 67892–68050 | Recorded edits replayed; source audit pending | NOT TESTED |
| `cloudflare/backup-worker/GOOGLE_OAUTH_BRANDING.md` | +0 / ~1 / -0 | session lines 68767–68767 | Recorded edits replayed; source audit pending | NOT TESTED |
| `cloudflare/backup-worker/LIVE_E2E_RUNBOOK.md` | +1 / ~2 / -0 | session lines 69299–69385 | Recorded edits replayed; source audit pending | NOT TESTED |

## Discrepancies and unresolved provenance

1. Event 67042 intended to replace a privacy-policy sentence in `cloudflare/backup-worker/src/index.mjs` and extend `GOOGLE_OAUTH_BRANDING.md`. At replay time, the source already contained the intended replacement text, so the recorded `old` literal was absent. The matching branding-document replacement was applied from the exact recorded command. The source replacement’s provenance is unresolved; its present content is visible in the recovered source and must be reviewed in the audit.
2. Original failed operations are preserved as no-ops in the replay ledger. Key later successful edits include event 62419 after failed patch 62413; later test/source corrections follow failures at 63321, 63481, 63503, 63509, 63626, 63664, 63677, 63683, 63949, 64283, 65193, 65213, 65257, 65428, 65434, 65898, 65911, 66386, 66469, 66702, 66729, 68133 and 68818. Event 69320 also failed and later documentation edits at 69333/69390 supersede the handover state. Event 74286 was not applied because its old token-file wording had already changed; the later event 74313 records the final cleanup status. Each failure still requires behavior-level audit; no failure is silently represented as applied.
3. Six modified/untracked files are outside the 31-path index: `inventory-redesign.js`, `local-auth.js`, `package-lock.json`, `tests/dev-branding.spec.mjs`, `tests/inventory-exceptions.spec.mjs`, and `v27.js`. Session command records show the relevant version edits were directed at `/private/tmp/lnd-auth-integration-v16.5.13`, not the INT-02 worktree. They are being preserved in the current checkout but excluded from INT-02 staging/checkpoints pending provenance separation.
4. The event index records source operations through the pause documentation event 74313. No later INT-02 source edit was found in this session; later events concern LND recovery and other worktrees.
5. The checkpoint pushed at `024692b384c9e1d8cebfd234adbce7ed4810bc38` is independently recoverable from `origin` branch `recovery/int02-route-b-session-replay-20261227`; a fresh clone/fetch into a separate temporary Git database and `git fsck --full --no-reflogs` succeeded. The checkpoint itself is explicitly marked partial, unaudited and untested. It contains no session transcript.
6. Fresh verification after replay: backup/key-manager/Worker unit suite — 33 passed; inventory engine — 40 passed; sandbox-enabled cumulative Playwright — 191 passed, 1 failed, 0 skipped, one worker. The sole failure was `tests/acceptance.spec.mjs:624`, which expected the Stable `.12` cache while the test server used its default nonexistent sibling `LND_STABLE_ROOT`; the app's already-seeded DEV service worker supplied `lnd-demo-dev-v16.5.14-dev.2.2.1`. The current local canonical checkout is Stable `.3`, not the required `.12` fixture, so it was not substituted and the assertion was not weakened. The exact Stable `.12` regression checkout was recovered read-only at commit `141ff414aa28b8f094eb7c9832f4ed8a8b1edd7c`, cache `lnd-demo-v16.5.12`; rerunning the unchanged failing scenario with that root passed 1/1. Test JSON, HTML and trace are in `artifacts/int02-routeb-verification-20261227/`; the run used a temporary sandbox-enabled Chrome setup, private profile and port 4176. Suite-generated changes to 42 tracked historical screenshots were saved as `tracked-generated-artifacts.patch`, then only those clean-before-run tracked files were restored. The new untracked synthetic test output directories remain preserved.
7. Source audit confirmed that the recovered manifest object has no duplicate keys. A genuine review item remains: the Worker completion route trusts the signed device client's `digestVerified` assertion after read-back bytes are returned for client hashing. Assess this integrity boundary against the preserved design decision before final audit closure. The event-67042 privacy text also remains a provenance discrepancy. No corrective code was silently introduced during recovery.

## Verification and integration gates

- Fresh automated verification: **INCOMPLETE**. Current fresh results: backup/key-manager/Worker 33/33; inventory engine 40/40; Playwright 191/192 on the first run; the unchanged `.12` upgrade scenario passed 1/1 on focused rerun with the exact fixture, so all 192 unique browser scenarios passed across runs (no single-run 192/192 claim). Chrome sandbox remained enabled; one worker and synthetic isolated contexts were used. Historical 265/265 remains historical only.
- Source and security audit: **IN PROGRESS**; unresolved source provenance and trust-boundary review items are listed above.
- Actual encrypted Drive upload/download/decrypt/restore and replacement-device recovery: **NOT VERIFIED** in historical evidence.
- Physical acceptance: **NOT TESTED**.
- Shared DEV `.32` and Stable: untouched.
- Mandatory merge-back: this recovery branch must be reconciled into the continuing INT-02 lineage after audit, then integrated against accepted INT-01, current authentication-deferred configuration and UX Modal baseline. Recovery branch must not be deleted until merge-back and independent recovery are verified.
- Outstanding owner action for evidence durability: choose/authorize an organization-approved encrypted off-device destination for the raw session records, manifests and indexes after sensitive-content review. This is not required to continue source recovery and no transcript was uploaded to GitHub.
