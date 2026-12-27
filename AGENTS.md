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
- Stable `v16.5.13-auth-deferred.3` is the current owner-recorded Production release. Never modify or deploy Stable without fresh release-specific owner approval. The standing DEV publication authorization applies only after its safeguards pass; it does not authorize Stable changes.
- Keep environment branding isolated. DEV-only names, badges, favicons and `dev-` install icons must be guarded by the canonical DEV URL and excluded from Stable promotion bundles. Before any Stable promotion, inspect the exact manifest, icon references, header at the production URL, and worker cache name; preserve Stable's own PWA identity and assets.
- Do not change financial/business rules, data structures, hosting, DNS, paid services, or architecture outside an approved scope. Preserve accepted offline and counter workflows.
- Use existing implementation and test workflows. Keep browser tests deterministic, one worker locally, and preserve test artifacts. Automated emulation does not establish physical-device or printer acceptance.
- Update `ACCEPTANCE.md`, `DEVELOPMENT_STATUS.md`, and `PROJECT_HANDOVER.md` at meaningful milestones. Never record credentials or personal business data.
- Customer deletion/archive/restore and Packaged inventory accounting, migration, package selection and opening policy were approved by the owner on 2026-12-16 for the current DEV scope. Follow `DECISIONS.md` and `ACCEPTANCE.md`; preserve all safeguards. Further destructive-policy changes or DEV publication still require explicit approval.

## Development Preservation Standard

- Keep active and paused checkouts under `~/LND/worktrees/`. Before creating a linked worktree or recording a checkpoint, verify the Git common directory and object database are persistent too. A checkout path alone does not establish recoverability.
- Reserve temporary directories for reproducible resources such as browser profiles and test servers. Store test reports, traces, screenshots, evidence indexes and handovers in persistent LND storage. Restrict access to private records. Keep session logs, credentials and real business data out of Git and public artifacts.
- At milestones, pauses and handovers, record the full commit, branch, checkout and Git common directory, fixture source and evidence paths. Commit relevant source and documentation. Preserve necessary uncommitted changes as reviewed patches or copies.
- Verify the expected remote branch and commit when a remote checkpoint is authorized. Check deployment triggers and repository visibility before pushing. Use a separate verified bundle for work that must stay local. Check the independent recovery copy by restoring it into a separate Git database, verifying the expected commit and checking object integrity. Preserve important evidence separately and check its hashes. A remote source ref does not preserve untracked evidence, and two directories on the same disk do not protect against device loss.
- Keep sensitive recovery material in private storage. For off-device preservation use an approved encrypted destination and verify a copy can be read and restored independently of the Mac. Track outstanding copies explicitly. Checkpoint storage does not authorize publication or deployment.

## Autonomous Browser Verification Standard

- Prefer managed Chrome in the persistent LND checkout. Use `bash scripts/run-host-playwright.sh gated managed` where the runner is present. The script still defaults to external mode if the browser mode argument is omitted. Use one Playwright worker, synthetic fixtures and fresh contexts. Retain application port 4174 unless a verified conflict requires another free project-specific port.
- Run Chrome, Playwright and the test server in the same permitted execution context. Where the local sandbox blocks loopback or Chrome startup, request narrowly scoped host execution for that invocation. Keep Chrome's sandbox and system security settings enabled. Avoid owner-run SSH when authorized autonomous host execution is available.
- Start installed Chrome headless with a unique private disposable profile and a dynamically allocated CDP port bound to loopback. Bound readiness checks and verify the task-owned browser process, CDP port file and version endpoint before running tests. Record startup diagnostics separately from test failures.
- Track and clean up only the invocation-owned process group, browser contexts, test server and temporary profile. Verify ownership before signaling. If process ownership is ambiguous, leave the resource for review. Never stop an unrelated or owner-managed browser.
- Gate full regression on browser smoke, focused tests and supporting checks. Preserve focused and full outputs separately in persistent ignored artifacts, including tested commit, fixture, runner mode, logs, JSON, traces and screenshots as applicable. Keep optional screenshot work out of functional smoke checks and diagnose failures at the last recorded operation.
- Keep external Chrome mode as a fallback, using `bash scripts/run-host-playwright.sh gated external` only with a dedicated, authorized, reachable LND endpoint. Never attach to a personal, production or unrelated browser. Physical hardware acceptance remains a separate gate.


## LND-INT-GATE-01 — mandatory feature preservation and integration gate

- Maintain `FEATURE_PRESERVATION_REGISTER.md` as the permanent cumulative register for all LND features, accepted fixes, configuration, migration, security, operational behavior, deferred requirements and release evidence. Update it at implementation, acceptance, integration and deployment milestones.
- Before parallel work resumes, record branch/worktree/common Git database, exact checkpoint and unique work. Preserve isolated changes and explicit merge-back obligations. Do not infer a current state from historical handover paths or short hashes.
- Before merge, publication or Stable promotion, map every affected register item to the integrated implementation and exact verification evidence. Compare against current Stable and relevant accepted DEV baselines. Git ancestry/build success alone never proves behavioral preservation.
- Run focused and cumulative regression with synthetic data and one worker in both auth configurations where applicable. Explain removed/changed assertions, lower counts, skips, fixture/config changes and coverage gaps; do not weaken original test intent. Include data, upgrade, offline, backup and recovery coverage. A bridge test double never proves physical printing.
- Report IMPLEMENTED, INTEGRATED, DEPLOYED and ACCEPTED separately. Deferred, blocked and untested work is not accepted. An unexplained missing accepted feature is a release blocker. Intentional removal or behavior change needs explicit owner approval.
- Keep the register and release reconciliation in the intended project history. Never publish Stable, touch live data, or delete unique work as a side effect of this gate.
- Keep unique implementation work in persistent project-managed worktrees backed by a persistent parent Git object database; temporary directories such as `/private/tmp` must never be the only copy. Push approved source checkpoints to dedicated remote branches. Record unpushed commits, uncommitted source/evidence and the exact worktree/ref at every handover.
- Before removing a worktree or parent repository, verify unique commits and edits from an independent repository or approved backup, verify expected refs and object integrity, and preserve acceptance evidence beside the source checkpoint. Preserve unique uncommitted changes through reviewed patches or secure checkpoint copies; never include credentials or shop data in Git.
- Apply these safeguards to documentation-only branches and recovery work as well as application work. A local worktree in the same Git database is not an independent recovery copy.
