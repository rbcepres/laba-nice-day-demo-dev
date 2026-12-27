# INT-02 route B recovery checkpoint — 2026-12-27

**Checkpoint type:** partial source recovery from preserved session records.

**Status:** PARTIALLY RECOVERED — UNAUDITED — UNTESTED. This checkpoint is not a release candidate and is not the original INT-02 source commit.

- Starting commit: `27bde5aede5f3f6d1a3cd52d9270ade45e363de8`
- Recovery branch: `recovery/int02-route-b-partial-20261227`
- Source replay worktree: `/Users/rcepres/LND/worktrees/lnd-int02-patch-replay`
- Git common directory: `/Users/rcepres/LND/worktrees/lnd-dev-recovery/.git`
- Recovered source edits are copied/replayed from the December 20 preserved Codex session records. They are not newly authored implementation.

## Included at this checkpoint

The partial replay currently has changes in `index.html`, `package.json`, `DECISIONS.md`, `DEVELOPMENT_STATUS.md`, `PROJECT_HANDOVER.md`, and `ROADMAP.md`; it adds `BACKUP_RECOVERY_ARCHITECTURE.md`, `backup-engine.mjs`, `backup-recovery-ui.mjs`, `backup-restore.mjs`, `backup-scheduler.mjs`, and `tests/backup-engine.test.mjs`.

## Known limits

The complete 31-path history (18 additions, 255 updates, one deletion) has not yet been reconciled. The session records direct shell edits as well as patch operations; patch-only replay failed to reproduce an earlier HTML context until a recorded direct edit was replayed. Other direct edits, generated files, test changes, configuration, later session state, and all affected paths remain under reconciliation. No tests have been run on this replay. Historical test results are not current verification.

No source-equivalence, acceptance, integration, publication, or deployment claim is made. The checkpoint must remain isolated from shared DEV `.32` and Stable. The original commits `ad80ce01044891ff7bb7a0c2a3bba7bf30b8da3a` and `a26ee2009b1335c2ea9cb1f019c2ec8a01533469` are not recreated or claimed.
