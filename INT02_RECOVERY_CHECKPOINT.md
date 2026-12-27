# INT-02 Route B recovery checkpoint — 2026-12-27

**Status: PARTIALLY RECOVERED — UNAUDITED — NOT ACCEPTED.** Focused and cumulative automated checks have run as itemized below, but source audit and full verification remain incomplete. This is a recoverable source-replay checkpoint only. It is not a release candidate and does not claim equivalence to the unavailable original implementation commit.

- Preserved source checkpoint: `27bde5aede5f3f6d1a3cd52d9270ade45e363de8`.
- Original reported implementation/documentation commits remain unavailable as Git objects.
- Recovery branch: `recovery/int02-route-b-session-replay` (remote `origin/recovery/int02-route-b-session-replay-20261227`).
- Persistent worktree: `/Users/rcepres/LND/worktrees/lnd-int02-routeb-session-replay`.
- Git common directory: `/Users/rcepres/LND/worktrees/lnd-dev-recovery/.git`.
- Source index: 31 unique paths, 18 add operations, 255 update operations, one delete operation, replayed from the preserved December 20 session and subsequent same-session updates.
- Per-path operation and discrepancy ledger: `INT02_RECOVERY_LEDGER.md`.
- The recovery branch and the separate `docs/lnd-int-gate-01` branch are mandatory future merge-back obligations. No merge into shared DEV `.32` or Stable has occurred.

Recorded successful patch and direct file-edit operations have been replayed chronologically. Original failed operations remain logged as no-ops. A historical worker-entrypoint rename leaves `cloudflare/backup-worker/src/index.mjs` as the current path. One source text replacement at event 67042 was already present when that edit was replayed; its provenance remains under audit. Six unindexed changes from INT-01/Auth integration edits are preserved in this worktree but excluded from this INT-02 checkpoint.

Fresh verification on the replay tree: backup/key-manager/Worker unit suite **33/33**, inventory engine **40/40**, and sandbox-enabled single-worker Playwright **191/192**. Total across these runs: **264 passed, one failed**. The first full browser run’s remaining failure was the `.12` service-worker cache assertion: the default `LND_STABLE_ROOT` resolved to a nonexistent sibling, leaving the seeded DEV cache active. The exact Stable `.12` regression checkout was then identified read-only at commit `141ff414aa28b8f094eb7c9832f4ed8a8b1edd7c`; the unchanged scenario passed 1/1 with that root. All 192 unique browser scenarios have passed across these runs, without a single-run 192/192 claim. The current canonical checkout is Stable `.3` and was not used as a substitute. Historical 265/265 and 192/192 reports remain historical only. The exact test run evidence is retained under `artifacts/int02-routeb-verification-20261227/`.

Audit remains open for event-67042 source-text provenance, Worker trust in a registered client’s `digestVerified` completion assertion, and behavior/test intent for failed historical edit operations. A suspected duplicate manifest-key issue was inspected and is not present. Actual encrypted Google Drive upload/download/decryption/restore, per-dataset isolation/retention and replacement-device recovery remain unverified. Physical acceptance is NOT TESTED. These checks do not represent either authentication configuration’s complete acceptance matrix.

Shared DEV `.32`, Stable, the original preservation checkout, credentials, and deployed infrastructure were not modified during this recovery. Remote source checkpoint `7fc3775871f17722af9e14cc3bb99d7741a3d2bb` was pushed after the prior checkpoint’s independent verification; latest independent verification is recorded in the handover report. Do not delete this worktree or branch before source audit, continuing-lineage merge-back, baseline reconciliation and independent recovery verification are complete. Six unrelated unindexed source changes and new synthetic test artifact directories remain preserved and unstaged in the worktree; see the ledger/status report.
