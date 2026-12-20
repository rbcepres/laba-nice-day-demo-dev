# LND engineering and session-isolation instructions

## Standing DEV publication authorization — owner confirmed 2026-12-17

- Publish an approved-scope DEV candidate without requesting a separate owner approval when all required automated/regression checks pass, no release-critical blocker remains, the published predecessor is preserved as rollback, and backup/data-integrity/release safeguards are satisfied.
- After publication, verify the live application version and service-worker cache, complete applicable deployment smoke checks, and update project documentation and acceptance records. Provide physical acceptance instructions when hardware checks remain.
- Stop and request owner approval if the owner explicitly directs otherwise, a required check or safeguard fails, a material scope/risk decision is needed, or Stable promotion is proposed. Stable promotion always requires separate explicit approval.
- Physical acceptance is post-publication and does not block DEV publication unless a specific safety or release requirement makes it a prerequisite.
- This authorization remains active until explicitly revoked or superseded by the owner. It does not authorize Stable deployment, out-of-scope changes, or bypassing release safeguards.

## Project identity

- This session is dedicated to Laba Nice Day (LND). Before project commands, verify `pwd`, Git root, remote, branch, and target environment. Work only in the intended LND checkout.
- Accept LND development instructions only. If a prompt is clearly intended for GuestPix (GP), tell the owner it was sent to the wrong session and do not execute it. For mixed or ambiguous project scope, clarify before affected work; continue only independent, unambiguous LND work.
- Never access or modify GuestPix repositories, worktrees, databases, credentials, deployments, services, browser contexts, or processes. Do not inspect its files or resources.
- Keep LND servers, ports, synthetic data, browser contexts, profiles, and artifacts project-specific. Use the established local port 4174 and one headless Playwright worker unless a verified conflict requires another free port. Do not stop unrelated processes.

## Data, releases, and implementation

- Preserve owner changes and avoid destructive Git operations. Do not force-reset, delete unverified lock files, or overwrite unfamiliar changes.
- Treat browser-local records as business data. Use synthetic data for testing; obtain and verify an off-device backup before any data migration or destructive operation.
- Stable v16.5.11 is the current accepted software production baseline. Never modify Stable application source or deploy Stable without fresh explicit owner approval. DEV publishing also requires the applicable explicit approval.
- Keep environment branding isolated. DEV-only names, badges, favicons and `dev-` install icons must be guarded by the canonical DEV URL and excluded from Stable promotion bundles. Before any Stable promotion, inspect the exact manifest, icon references, header at the production URL, and worker cache name; preserve Stable's own PWA identity and assets.
- Do not change financial/business rules, data structures, hosting, DNS, paid services, or architecture outside an approved scope. Preserve accepted offline and counter workflows.
- Use existing implementation and test workflows. Keep browser tests deterministic, one worker locally, and preserve test artifacts. Automated emulation does not establish physical-device or printer acceptance.
- Update `ACCEPTANCE.md`, `DEVELOPMENT_STATUS.md`, and `PROJECT_HANDOVER.md` at meaningful milestones. Never record credentials or personal business data.
- Customer deletion/archive/restore and Packaged inventory accounting, migration, package selection and opening policy were approved by the owner on 2026-12-16 for the current DEV scope. Follow `DECISIONS.md` and `ACCEPTANCE.md`; preserve all safeguards. Further destructive-policy changes or DEV publication still require explicit approval.

## Playwright browser fixture fallback

- In this managed macOS environment, Playwright's bundled Chromium launch may stall before a page is created. Use installed Google Chrome through CDP only after a bounded launch check identifies the bundled browser fixture as the blocker.
- Keep one worker, the LND-only test port 4174, isolated synthetic fixtures, and a task-specific temporary Chrome profile and CDP port. Never attach tests to an existing personal or unrelated browser session.
- Start only the Chrome process owned by the current test invocation. Track its PID, temporary profile, and port. Use a bounded wait for CDP readiness; report fixture startup failures separately from application test failures.
- On success or failure, close the CDP connection, gracefully stop only the recorded task-owned Chrome process, and remove only its temporary profile after the process exits. Do not kill by broad process-name matching, clear shared browser data, or touch unrelated projects/processes.
- Keep test artifacts LND-specific and ignored. The verified .27 consolidated run passed 129/129; result JSON: `/private/tmp/lnd-full-129-final/playwright-results.json`. This browser workaround does not establish physical-device acceptance.

## Persistent development and recovery checkpoints

- Keep active and paused development under `~/LND/worktrees/`. Before creating a linked worktree, verify its Git common directory and object database also live in persistent storage.
- Use temporary directories only for disposable resources that can be reproduced. Keep test reports, traces, screenshots, evidence indexes and handover records in persistent LND storage. Keep credentials and business data out of checkpoints.
- At a milestone, handover or pause, commit the relevant source and documentation. Preserve any required uncommitted work separately as a reviewed patch or file copy. Record the full commit, branch, checkout and Git common directory, test evidence paths and fixture source.
- Verify a second recoverable copy of each active or paused checkpoint, such as an authorized private remote ref or a Git bundle stored separately from the checkout. Verify the saved commit is readable from that copy. Preserve important evidence separately as well. A checkpoint copy does not authorize deployment.
