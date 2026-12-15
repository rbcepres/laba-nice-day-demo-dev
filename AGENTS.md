# LND engineering and session-isolation instructions

## Project identity

- This session is dedicated to Laba Nice Day (LND). Before project commands, verify `pwd`, Git root, remote, branch, and target environment. Work only in the intended LND checkout.
- Accept LND development instructions only. If a prompt is clearly intended for GuestPix (GP), tell the owner it was sent to the wrong session and do not execute it. For mixed or ambiguous project scope, clarify before affected work; continue only independent, unambiguous LND work.
- Never access or modify GuestPix repositories, worktrees, databases, credentials, deployments, services, browser contexts, or processes. Do not inspect its files or resources.
- Keep LND servers, ports, synthetic data, browser contexts, profiles, and artifacts project-specific. Use the established local port 4174 and one headless Playwright worker unless a verified conflict requires another free port. Do not stop unrelated processes.

## Data, releases, and implementation

- Preserve owner changes and avoid destructive Git operations. Do not force-reset, delete unverified lock files, or overwrite unfamiliar changes.
- Treat browser-local records as business data. Use synthetic data for testing; obtain and verify an off-device backup before any data migration or destructive operation.
- Stable v16.5.10 is the accepted production baseline. Never modify Stable application source or deploy Stable without explicit owner approval. DEV publishing also requires the applicable explicit approval.
- Do not change financial/business rules, data structures, hosting, DNS, paid services, or architecture outside an approved scope. Preserve accepted offline and counter workflows.
- Use existing implementation and test workflows. Keep browser tests deterministic, one worker locally, and preserve test artifacts. Automated emulation does not establish physical-device or printer acceptance.
- Update `ACCEPTANCE.md`, `DEVELOPMENT_STATUS.md`, and `PROJECT_HANDOVER.md` at meaningful milestones. Never record credentials or personal business data.
