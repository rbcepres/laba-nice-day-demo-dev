# INT-02 Route B recovery checkpoint — 2026-12-27

**Status: PARTIALLY RECOVERED — UNAUDITED — UNTESTED.** This is a recoverable source-replay checkpoint only. It is not a release candidate and does not claim equivalence to the unavailable original implementation commit.

- Preserved source checkpoint: `27bde5aede5f3f6d1a3cd52d9270ade45e363de8`.
- Original reported implementation/documentation commits remain unavailable as Git objects.
- Recovery branch: `recovery/int02-route-b-session-replay`.
- Persistent worktree: `/Users/rcepres/LND/worktrees/lnd-int02-routeb-session-replay`.
- Git common directory: `/Users/rcepres/LND/worktrees/lnd-dev-recovery/.git`.
- Source index: 31 unique paths, 18 add operations, 255 update operations, one delete operation, replayed from the preserved December 20 session and subsequent same-session updates.
- Per-path operation and discrepancy ledger: `INT02_RECOVERY_LEDGER.md`.

Recorded successful patch and direct file-edit operations have been replayed chronologically. Original failed operations remain logged as no-ops. A historical worker-entrypoint rename leaves `cloudflare/backup-worker/src/index.mjs` as the current path. One source text replacement at event 67042 was already present when that edit was replayed; its provenance remains under audit. Six unindexed changes from INT-01/Auth integration edits are preserved in this worktree but excluded from this INT-02 checkpoint.

No fresh tests have run on this replay. Historical 265/265 and 192/192 reports are not current verification. Source/security review, test-intent reconciliation, fresh focused and cumulative regression, remote checkpoint verification, and merge-back remain outstanding. Actual encrypted Google Drive upload/download/decryption/restore and replacement-device recovery remain historically unverified. Physical acceptance is NOT TESTED.

Shared DEV `.32`, Stable, the original preservation checkout, credentials, and deployed infrastructure were not modified during this recovery. The recovery branch must be independently merged back into the continuing INT-02 lineage after audit and baseline reconciliation; do not delete this worktree or branch before independent recovery and merge-back are verified.
