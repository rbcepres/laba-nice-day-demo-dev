# v16.5.13 Local Authentication — Technical Assessment

**Status:** design approved and implemented; integrated DEV candidate `.14` passed automated verification. Publication and physical acceptance are tracked separately below.
**Scope:** LND Classic DEV. No application code, Stable, Printer Bridge, Hybrid Lab, LND Online, or other project was changed.

## Baseline and integration tracking

- Accepted inventory baseline is DEV `.36`: app candidate `29f02fd528ef115c60b4e0373c14ba2005963d08`, release `94356d6d0f5ebf99583f88e0202fc4ad8cf8faf6`, docs checkpoint `35bb9cb36046e8dafb7de226ef90e9cedc644a10`; owner accepted physical inventory Sections A–D.
- Authentication implementation checkpoint: `7ed8f4db18fab945058f0eec4dfb976cbd05ce15` on `feature/v16.5.13-local-auth`; integrated candidate `f95343538d5139d4494fe6a8c8b73d265bec96d9` on `integration/v16.5.13-local-auth` (`v16.5.13-dev.2.2.14`).
- Integrated regression: inventory engine 40/40 and complete Playwright 184/184, one worker. Tablet authentication/approval dialogs were visually inspected at 1097×634. See `ACCEPTANCE.md` and `RELEASE_READINESS.md` for evidence and remaining gates.
- Feature branch: `feature/v16.5.13-local-auth`.
- Isolated worktree: `/private/tmp/lnd-local-auth`.
- Starting commit: `bd24465dcfadb892af08fcc527b185b224b458a5` (assessment checkpoint on the isolated feature branch).
- Intended merge target: the DEV repository's `main` branch, after v16.5.12 is finalized and the owner accepts its baseline. Do not merge this assessment branch into Stable.
- Integration state: candidate prepared, pending DEV live verification and owner physical acceptance. This temporary integration branch is not a permanent fork. After physical acceptance, merge the accepted changes to canonical DEV `main`, verify, then remove temporary worktrees safely. Stable v16.5.12 remains untouched.
- The DEV repository's existing worktree has generated historical screenshot artifacts. They were left in place and were not copied, staged, or modified for this assessment.

## Current implementation

### Profiles, roles, and authentication

- `index.html:1155–1165` defines four role profiles (`sysadmin`, `owner`, `manager`, `attendant`) and embeds three default accounts with fixed SHA-256 PIN hashes. `ROLE_PERMS` is an in-client role-to-permission list.
- `index.html:1166–1171` migrates/initializes profiles; `sha256()` hashes PINs using one unsalted SHA-256 operation. The PIN input and creation/edit UI accept 4–6 numeric digits (`index.html:1188–1189`). There is no per-user salt, work factor, attempt counter, or lockout.
- `index.html:1168–1170` derives the active profile from `state.session.userId` and exposes `window.currentUser` and `window.hasPermission` to application scripts. A locked session blocks `currentUser` only indirectly through session flow; the `currentUser` helper itself checks user ID and active status, not `session.locked`.
- `index.html:1181–1183` presents user selection and PIN login, plus user switching, explicit locking, and shift end/sign-out. No inactivity timer, visibility/background lock, or refresh reauthentication is present. An unlocked session ID is stored in the same persistent application record; a reload can continue the prior signed-in session.
- `index.html:1188–1189` supports user edits, PIN changes, user creation, and activation/deactivation. PIN reset is an administrative edit; no self-service recovery or recovery ceremony is defined.

### Authorization and restricted actions

- Navigation/settings visibility is primarily presentation logic in `index.html:1178,1202–1204`. Many individual inventory operations additionally check `hasPermission`; the inventory redesign adapter also supplies an authorization callback to the shared engine (`inventory-engine.js` and `inventory-redesign.js`). This is useful workflow control but is not a trusted security boundary: all state, roles, hashes, and JavaScript execute in the same browser origin.
- `index.html:1178` hides screens by setting CSS display. Direct screen/function invocation and DOM/script modification are not prevented by that UI gate.
- **Locked-session authorization defect:** `showLogin()` sets `state.session.locked = true` but retains `userId` (`index.html:1181`); `currentUser()` only checks that ID and `active` (`index.html:1168`), and `hasPermission()` does not check the lock (`index.html:1170`). Thus a locked user's role still satisfies permission checks used by action handlers. The full-screen overlay blocks ordinary taps, but a script/direct handler call while locked is still authorized. Fixing authorization to include lock state is a top-priority requirement, while carefully preserving workflows that intentionally continue through an approval dialog.
- Confirmed permission-map/handler mismatches:
  - `ROLE_PERMS` grants `backups.export` to owner/sysadmin but not manager/attendant (`index.html:1157–1159`). The General settings panel is available to attendants (`index.html:1202`) and contains Export Backup, CSV exports, Restore Backup, Check & Repair, and Reset Demo Data. Export and reset handlers at `index.html:792,858–860` do not enforce their corresponding permissions. Therefore a signed-in attendant can reach data export and the destructive full-demo reset through the rendered General settings controls. The reset removes the complete local application state and the IndexedDB payment-proof database after browser confirmation. This is a **critical shop-readiness authorization/data-loss gap** if those controls remain available with real records.
  - Restore is gated by `passcodeApproval` (`index.html:819–827,1184`), but that approval UI accepts any active manager, owner, or sysadmin. The permission map does not grant `backups.restore` to managers. The control is rendered in General settings. This is an **authorization-policy mismatch**; the intended restore-approver roles need owner confirmation.
  - `releaseTxn()` at `index.html:683` enforces completion and payment balance but has no explicit role permission check. Release may intentionally be an attendant duty, so this is a policy question rather than a confirmed violation. The current role matrix has no distinct `transactions.release` permission.
  - Some action functions rely on UI hiding while others guard directly. For example, `applyPermissions()` hides navigation, `addCustomer()` checks `customers.edit`, while `editCustomer()` begins with signed-in-user presence only (`index.html:693–694`). Attendants currently have `customers.edit`, so that specific behavior matches the present matrix; it illustrates the inconsistency that requires a handler-by-handler authorization audit.
- Locally running JavaScript is modifiable by anyone with same-origin developer tools or profile/storage access. A user can alter `localStorage`, overwrite `window.hasPermission`, or call state mutation functions. No browser-only redesign can provide tamper-proof roles, immutable audit records, or strong separation against a technically capable device user. The proposed local auth should be described as operational access control and deterrence, not server-grade authorization.

### Owner authorization and audit

- Generic approval uses a second profile selection and PIN (`index.html:1184`); cancellation/amendment have a separate PIN-only path (`index.html:1171,1412–1417`). This permits an attendant to stay signed in while an authorized person approves, consistent with the requested workflow.
- The generic approval selection is restricted in its UI to privileged roles but the validation logic and authorization decision are client-side. The approval is not bound to a named permission/scope or a short-lived operation token.
- Audit wrapping adds `actor` and `approvedBy` (`index.html:1185`), but approver identity is kept in a global `_approvalBy` slot. It is not intrinsically attached to one operation; abandoned or failed post-auth flows may leave attribution for a later event. Audit identity is stored as display names in several paths, so renames can make stable identity reconstruction difficult.
- The audit array is in the same mutable local state as transactions. It is append-oriented in ordinary flows, but not cryptographically tamper-evident.

### Storage, migration, backup, and offline use

- The entire app state, including users, `pinHash`, session user ID/lock state, financial records, and audit data, is serialized to `localStorage` key `lndPublicDemo` (`index.html:379` and auth save paths). PINs are not stored as plaintext, but the low-entropy unsalted SHA-256 hashes are easy to test offline. The JSON backup exports the full state (`index.html:792`) and is not encrypted; anyone holding a backup can attempt PIN recovery.
- `ensureAuth()` (`index.html:1166`) is versioned. For states below auth defaults version 5 it updates fixed built-in IDs, including resetting the default profile name, role, active flag, and PIN hash to embedded values. This can overwrite customized credentials for those IDs on an older persisted state. Migration must be changed to preserve owner-created credentials and must never silently reset them during an upgrade.
- Restore replaces application state with the selected backup after validation (`index.html:819–854`), so it can replace the user directory and credential verifier set. It uses a privileged approval flow, but has no credential-specific merge or independent recovery scheme.
- Offline login is feasible only because credential verifiers and session state are local. There is no remote identity provider, central revocation, trusted clock, cross-device account sync, or server-side permission enforcement. A lost device cannot have an account/session revoked remotely.
- Browser `localStorage` is origin-scoped. This assessment branch must use isolated profiles and synthetic data if testing is later approved. No browser tests were needed for this read-only assessment.

## Prioritized findings

| Priority | Finding | Evidence / impact | Recommendation |
|---|---|---|---|
| P0 — before actual shop records | Attendant-accessible data export and full reset lack action-level permission checks | `index.html:792,858–860`; General settings is allowed to attendants. Reset can erase orders, payments, customers, settings, inventory, users and payment-proof media in this browser. Export exposes all local state and weak credential hashes. | Gate controls and handlers by explicit permissions; require a fresh owner/admin authorization for destructive reset; make actual-shop builds omit or separately protect demo reset. Add backup/export access policy. Test direct function invocation as well as UI. |
| P0 — before actual shop records | Locked sessions retain effective handler permissions | `showLogin()` sets the lock flag but leaves the session user ID; `currentUser()`/`hasPermission()` ignore the lock (`index.html:1168,1170,1181`). A direct handler call can pass authorization behind the login overlay. | Make authorization require an unlocked, active session at the action boundary; test direct calls immediately after lock and during timeout/background transitions. |
| P1 — credential integrity | Unsalted single-round SHA-256 for 4–6 digit PINs and embedded verifier hashes | `index.html:1162–1167,1182,1189`; a copied state/backup supports fast offline enumeration; default verifier material ships in app code. | Use salted, deliberately expensive Web Crypto KDF verifiers (e.g. PBKDF2 with per-user random salt and calibrated work factor) with versioned format; no hardcoded operational accounts or PINs in production data. Recognize this raises cracking cost but cannot prevent it after state/backup theft. |
| P1 — session continuity | Unlocked session persists across refresh and has no idle/background timeout | `index.html:379,1181–1183`; next employee may inherit the prior role on shared tablet. | Store only minimal resumable session metadata; relock on configured idle period and app background/visibility transitions, with a short grace suitable for operations. Require PIN to switch/re-authenticate. Preserve in-progress form data where practical. |
| P1 — approval and audit attribution | Approval is generic, client-side, and ambient in `_approvalBy`; IDs are display-name-centric | `index.html:1171,1184–1185,1412–1417`; weak scope binding and possible misattribution undermine accountability. | Make each privileged action request a scoped approval result bound to one operation ID, required permission, actor ID, approver ID, timestamp and reason; consume once and clear on every failure/cancel. Preserve both identities in immutable snapshots. |
| P1 — legacy account migration | Auth defaults v5 may reset known built-in IDs on older state | `index.html:1166`; possible lockout/credential overwrite or silent reinstatement of demo verifier. | Add a non-destructive migration which preserves existing IDs/roles/credential verifiers and flags malformed profiles for owner repair; only create a first owner through an explicit bootstrap flow. Test older schemas and repeated upgrades. |
| P1 — no trusted security boundary | Role and business state share editable browser state and client code | `index.html:379,1168–1170`; a technically capable user with device/profile access can forge a role or audit entry. | State limitations plainly; pair local roles with managed Android user/device/kiosk controls, device encryption and OS screen lock. Do not promise tamper-proof financial or audit data without a trusted backend, which is outside this workstream. |
| P2 — recovery and lockout policy | No throttling, recovery path, device-loss procedure, or last-owner recovery process | `index.html:1182`; PIN retries are unlimited; strict lockout could strand offline shop operations. | Decide bounded retry delay/temporary lock behavior and an offline owner reset procedure with auditable consequences. Avoid irreversible lockout. A local counter can deter casual guessing but is resettable by someone who can alter storage. |
| P2 — authorization completeness | Permission map, rendered control visibility, and function guards are inconsistent; release permission is unspecified | `index.html:1170,1178,1202,683,792,858–860`; direct handlers may bypass presentation-level gates. | Inventory every mutation/export/reset/restore/settings entry point, define permission IDs and enforce in the handler/service boundary before implementation; make unauthorized attempts non-mutating and auditable. Obtain the release-role policy. |

## Recommended architecture for owner review

1. **Local operational identity:** stable user ID, display name, active status, role/permissions, versioned credential verifier, created/updated metadata. Never embed actual shop accounts or operational PINs in application defaults. Fresh install uses an explicit owner bootstrap, not a known demo owner PIN.
2. **Credential verifier:** Web Crypto PBKDF2 using unique cryptographic salt and calibrated iterations; versioned verifier format allows later KDF migration. Keep credential material separate from ordinary profile fields where practical, while acknowledging same-origin code can read it. Do not claim localStorage/IndexedDB encryption as protection if the key is available to the same app.
3. **Session state:** active actor ID plus lock state and activity timestamp. Relock on inactivity and app background; preserve ongoing checkout draft without keeping privileged actions authorized. Refresh starts locked unless a short, explicitly approved continuity policy is chosen.
4. **Action authorization:** central `authorize(action, context)` layer called by every mutating handler, not only UI rendering. It checks the authenticated actor, role permission, session lock and any operation-specific eligibility. Approval actions produce a one-use scoped grant; after the action, grant is consumed regardless of outcome.
5. **Dual identity/audit:** audit event records actor ID/name snapshot and approving user ID/name snapshot separately, plus permission/action, operation ID, timestamp and required reason. Use stable IDs for joins; append only in application workflows. This improves traceability but is not cryptographic tamper evidence.
6. **Recovery:** owner/admin PIN reset requires a fresh privileged credential and reason; keep at least one active owner/sysadmin. Provide a documented, offline recovery path that preserves records and creates an audit event. Owner must choose whether a separate recovery phrase or backup-mediated reset is acceptable; neither can be both strongly secret and automatically recoverable from a local-only app.
7. **Compatibility:** account migration is additive, idempotent, and preserves custom profiles and verifiers. Do not reset seeded account IDs. Backup includes verifier metadata only if the owner accepts its offline-cracking exposure; alternatively export encrypted credential-bearing backup with a separately supplied passphrase, while still keeping record backup usable. Restore must preserve or deliberately replace accounts according to an approved workflow and never silently merge/reassign identities.

## Proposed user workflows and business rules — approval required

- Employee selects own profile and enters PIN at start of shift. User switching locks immediately and logs out the former actor from new actions; shift closure behavior needs owner confirmation.
- The active attendant remains the **actor**. For a restricted action, the owner/admin uses a dedicated approval prompt and authenticates without replacing the attendant session. The operation/audit record stores both people. Decide which exact actions require second-person approval and which roles can approve each action.
- After a configurable idle period, lock the screen. Resume by PIN. Decide timeout, background grace, whether open order drafts persist, and whether active printing/stage operations can finish before lock.
- Failed PIN attempts use bounded delay rather than permanent lockout. Decide attempt thresholds and whether only that user or the whole device is delayed.
- Owner/admin resets another user's credential after identity verification, confirmation and reason; user is required to set a new PIN at next sign-in. Decide how to recover if all owner credentials are forgotten while offline.
- No automatic role escalation or account merging during import. A restore that would replace users requires explicit review/confirmation and backup; decide whether restore requires owner/sysadmin only or may be manager-approved.
- Define whether release, backup export, CSV export, repair, inventory reset, and account switching are attendant/manager/owner/system-administrator actions. The existing code contains conflicting cues for these operations.

## Alternatives and recommendation

| Option | Advantages | Limits | Assessment |
|---|---|---|---|
| Keep current profile picker and role gates | No migration or workflow change | No PIN verification on many refreshes; easy credential guessing; destructive controls ungated | Not suitable for actual shop use without closing P0 issues. |
| Improve local auth with per-user PIN/KDF, locking, centralized handler authorization, scoped approvals | Offline, low infrastructure, fits Classic; mitigates casual access and accidental cross-attendant actions | Same-device technical user can alter app/state; local backup verifiers can be attacked; no remote revocation | Recommended Classic approach if owner accepts stated limits and pairs it with dedicated-device controls. |
| Password + encrypted local data | Better confidentiality if key derives from secret and never persists | App must unlock/decrypt state; background/offline operation and auto-lock become more complex; forgotten password/recovery risks all records | Consider only if confidentiality at rest is a requirement; materially more scope. |
| Server-backed identity/RBAC | Trusted authorization, central revoke and stronger audit | Requires online infrastructure/synchronization and changes Classic architecture | Out of v16.5.13 local-only assessment/implementation scope; reserve for future Online design. |

**Recommendation:** implement operational local authentication only after the owner approves policies and understands the local-browser threat limit. Prioritize P0 handler gates immediately in the approved implementation plan. For real business data, additionally use the dedicated shop tablet's Android account/screen lock and restricted app/browser setup; do not rely on a PIN modal against someone with device admin/developer access.

## Migration and workflow impact

- Preserve transaction IDs, payment ledger entries, inventory movements and exceptions, customers, settings, printing configuration, receipts and history. Authentication changes should add/normalize user IDs, credential metadata, session fields and audit actor IDs without rewriting business records.
- Migration must not execute `ensureAuth()`'s current reset-to-default behavior on an existing customized built-in user. Take a verified off-device backup first for real data; migration should be versioned, idempotent and rollback-safe.
- Printing and offline operations must continue under the authenticated actor. A lock should not cancel an already-started print, drawer command or committed inventory event; reopening the UI requires authentication. Decide how to handle queued UI operations when locking.
- Backup/restore needs an explicit credential policy because current backups include `users`, PIN hashes and session. Never write plaintext credentials or recovery secrets to audit or logs. Test old backup formats and restore under signed-out/locked state.
- Account deletion should be deactivation when historical transactions/audit reference a user; preserve actor/approver identity snapshots. Any user archival policy requires confirmation before implementation.
- Existing historical events use display-name actors and cannot be reliably backfilled to stable user IDs; retain them unchanged and identify them as legacy attribution.

## Proposed implementation milestones and estimate

Estimate after this assessment; active engineering only, excluding owner waits and physical device availability:

| Milestone | Work | Estimate |
|---|---|---:|
| A — policy approval and permission matrix | Approve timeout, approval scopes, role rules, recovery, backup credential handling, release/export/reset permissions | 2–4 h |
| B — authorization audit and P0 safeguards | Enumerate and protect every mutation/export/reset/restore entry point; direct-call tests; remove or gate demo reset for shop use | 5–8 h |
| C — profiles, verifier migration and bootstrap | Versioned salted KDF, non-destructive migration, owner setup/reset, compatibility tests | 6–10 h |
| D — sessions and UX | Login/switch/logout, inactivity/background lock, continuity, offline recovery behavior | 4–7 h |
| E — scoped approvals and audit identity | One-use permission-bound grants, actor/approver IDs, failure cleanup and history display | 4–7 h |
| F — backup/restore and cross-workflow regression | Old/new backup tests, permissions, transactions, inventory, payments, printing, offline and upgrade tests | 5–8 h |
| G — physical acceptance and handover | Shared-tablet scenarios, timeout/recovery, audit review, deployment preparation | 2–4 h engineering plus 1–2 h owner tablet time |

The original **28–48 active engineering hours** estimate is superseded by the approved simplified scope. Revised estimate: **20–30 active engineering hours**, plus **1–2 owner hours** for physical acceptance; owner waiting is excluded. Implementation began after the approval dated 2026-12-19.

## Acceptance strategy

Automated, synthetic, isolated browser tests should exercise: legacy profile migration; first-owner bootstrap; KDF correctness and salt uniqueness; wrong PIN, retries and recovery; switching and explicit logout; idle/background lock and refresh; role permission matrix; direct invocation of every sensitive action; export/reset/restore role gates; scoped approval by role/action; actor versus approver audit; canceled/failed approval cleanup; backups from supported versions; localStorage tamper limitations documented; offline sign-in; and regression of order, payment, stock, stage, print, cash-drawer and reports workflows. Assert both that unauthorized action does not mutate state and that a permitted action writes the correct audit identities.

Physical checks on the shop tablet should cover shared-shift handoff, lock/re-entry speed, timeout while using checkout, offline login, owner approval without switching the attendant, recovery after a forgotten attendant PIN, recovery after all owner credentials are unavailable (once policy exists), and no disruption to an in-progress print or inventory operation. Browser emulation is not a substitute for those checks.

No test suites were run for this documentation-only assessment to minimize resource use and preserve the published candidate/environment.

## Owner decisions required before implementation

1. Confirm the intended protection level: operational deterrence on a controlled tablet, or confidentiality against someone with local device/profile access (the latter cannot be provided by this browser-local app alone).
2. Approve credential type and minimum (PIN, password, or configurable), first-owner bootstrap, and recovery when all privileged credentials are lost offline.
3. Approve inactivity timeout, background/refresh locking, and shift end versus simple lock semantics.
4. Approve role/action matrix, especially release, backup/CSV export, full reset, restore, repair, inventory resets, user administration, and approval eligibility/scopes.
5. Confirm whether backup files may contain salted credential verifiers or must use separately passphrase-encrypted credential data.
6. Confirm how legacy display-name audit entries remain labeled and the policy for deactivating users referenced by historical records.

## Approved implementation direction — 2026-12-19

The owner approved an interim operational-security implementation that will be replaced by v17 authentication. Scope is limited to the existing app's permissions, credentials, sessions, approvals, audit, account management, and backup/restore. No server, external identity, encrypted database, configurable permission framework, auto-timeout, or cryptographic audit chain.

Approved requirements AUTH-01–AUTH-07 are the implementation acceptance source. In particular: six-digit-minimum PINs; salted/versioned PBKDF2 verifiers; progressive temporary lockouts; explicit replacement of legacy/default credentials; offline owner recovery code; persistent manual sessions with target-user PIN for switching; action-boundary authorization; scoped single-use approvals; verifier-free backups; matching-ID local credential preservation during restore; credential enrollment for imported accounts; non-destructive profile migration; actor/approver IDs and name snapshots; and protection against removal/deactivation of the last active owner.

Revised estimate: **20–30 active engineering hours** for implementation, focused/full regression, and local release preparation; **1–2 owner hours** for physical acceptance, excluding owner wait. Milestones: (1) permissions/locked-session boundary; (2) verifier migration, setup, lockout, recovery; (3) switching, scoped approvals, audit; (4) backup/restore account handling; (5) focused and consolidated regression; (6) physical acceptance and later merge-back. Combine stages when safe; no intermediate publication is planned.

Known permission-matrix gap: there is no reset permission today. A fixed `app.reset` permission will be assigned to Owner and System Administrator, consistent with the existing roles, without making permissions configurable. `backups.restore` will be enforced according to the existing matrix (Owner/System Administrator; SysAdmin wildcard). Existing release/payment/readiness rules stay unchanged.

The workstream is isolated and unpublished while v16.5.12/.35 physical acceptance is pending. The current implementation is in `feature/v16.5.13-local-auth`, worktree `/private/tmp/lnd-local-auth`, based at assessment checkpoint `bd24465dcfadb892af08fcc527b185b224b458a5`. It must later be reconciled against finalized v16.5.12 and merged only after integrated regression and physical acceptance.


## Implementation checkpoint — 2026-12-19

Work remains local to `/private/tmp/lnd-local-auth` on `feature/v16.5.13-local-auth`; starting checkpoint `bd24465dcfadb892af08fcc527b185b224b458a5`. The current application version/cache markers are `.13` in the isolated branch only. No DEV or Stable publication occurred.

Implemented to date: versioned PBKDF2-HMAC-SHA-256 PIN verifiers (600,000 rounds, independent 16-byte salts); forced replacement of legacy verifiers before business access; progressive lockouts; persistent/manual lock and account switching; owner setup and recovery-code rotation; role-checked sensitive action wrappers; scoped fresh-PIN approvals and actor/approver audit IDs; credential-free backup export; safe restore identity/credential merge and rollback; user credential administration; manager/owner reset safeguards; and fresh authorized approval for inventory-only reset.

Focused browser evidence: 17/17 local-auth plus inventory-maintenance checks passed in the latest complete combined run before the final imported-account PIN-enrollment assertion was added; the changed restore enrollment check then passed independently. The focused group must be rerun before claiming a current aggregate. Earlier 10/12 combined checks exposed and corrected restore file-chooser synchronization; this was test synchronization, not weakened application validation. Full retained regression is not yet run. `local-auth.js` is included in the `.13` service-worker asset list.

Known boundary: this is browser-local operational deterrence. Same-origin code/storage access can alter profiles and business data; backups remain unencrypted and contain sensitive business records. No automatic lock/timeout, remote revocation, server identity, full encryption, or audit cryptography is added.
## Implementation verification checkpoint — 2026-12-19

The owner-approved interim design has been implemented locally on `feature/v16.5.13-local-auth` in `/private/tmp/lnd-local-auth` from `bd24465dcfadb892af08fcc527b185b224b458a5`. Candidate markers are v16.5.13-dev.2.2.13. The full Playwright suite passed 176/176 (one worker); the independent inventory engine suite passed 40/40; focused authentication and inventory-maintenance checks passed 17/17. Syntax and whitespace checks passed. The implementation remains unpublished and not physically accepted.

Current branch includes verifier migration/enrollment, recovery, lockout, persistent manual sessions, switch-PIN validation, action-boundary permission checks, scoped approvals, audit attribution, credential-free backup export, identity-safe restore, and account lifecycle safeguards. Existing payment/release policy was not redefined. The security limits remain unchanged: browser-local controls are not protection from a technically capable person with same-origin code or storage access, and backups still contain unencrypted sensitive business data.

The integration/acceptance phase is still pending. Keep the branch isolated until v16.5.12 is finalized, then rebase/reconcile, run integrated regression, obtain physical acceptance, merge into main DEV, and verify before closing the integration tracker. No shared deployment has occurred.
