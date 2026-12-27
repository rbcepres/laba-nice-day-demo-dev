# LND Backup DEV Worker

This DEV-only Worker brokers Google OAuth renewal and all Drive management. It is isolated from Classic Stable and the shared application DEV deployment. Do not use this binding, callback, D1 database or OAuth client for Stable.

## Single authorized cloud device

Exactly one paired device is authorized to use cloud backup in this environment. Every device operation is checked against the active device ID in D1 and requires proof of possession of its non-extractable P-256 key plus a short-lived one-use challenge. Replacing a device atomically revokes the prior device, preserves backup history and requires the replacement to restore the assigned dataset before uploads are enabled. The Worker—not the tablet—lists backups and controls pinning and retention. A tablet cannot delete or overwrite historical cloud files. Manual portable backup/restore and configuration-only export/import remain available without cloud pairing.

The Worker retains the Google refresh token encrypted with `TOKEN_WRAP_KEY` and refreshes access server-side. A reusable Google bearer token is never returned to the tablet. The tablet encrypts backup contents first, then uses a short-lived single-file resumable upload capability to send ciphertext directly to Drive. This avoids proxying large encrypted files through the Worker. A capability already issued for an in-progress upload may remain usable until Google expires that upload session; it cannot list, download, overwrite or delete other files. Device revocation blocks new signed Worker operations and prevents future upload sessions.

The Worker stores authorization/device metadata, a recovery dataset ID, verified backup metadata, retention settings, and encrypted resumable upload-session references. It does not store backup file contents, plaintext business data, local PINs, the recovery passphrase, or the local backup-encryption key. OAuth client and server keys are never checked into source.

## Worker bindings

The committed `wrangler.toml` contains only the DEV script identity, compatibility date, existing D1 database binding and required secret names. The current OAuth client ID, callback, owner email and allowed LND origin remain Cloudflare dashboard variables. Deploy with Wrangler `--keep-vars` so those dashboard variables survive. Secret values are managed by Cloudflare and are not included in this file or supplied again during code deployment.

Required existing secret bindings:

- `GOOGLE_CLIENT_SECRET`
- `TOKEN_WRAP_KEY`
- `ADMIN_SESSION_KEY`
- `CHALLENGE_SIGNING_KEY`

Dashboard variables:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_REDIRECT_URI`
- `OWNER_GOOGLE_EMAIL`
- `LND_DEV_ORIGIN`

The authorized redirect URI for the current DEV Worker is:

`https://lnd-backup-auth-dev.jolly-sun-a308.workers.dev/oauth/callback`

The Google OAuth client is Personal mode for the single owner. Requested scopes are `openid email https://www.googleapis.com/auth/drive.file`; the server-side authorization-code flow uses offline access, PKCE, state, nonce and verified owner identity. No JavaScript origin is required for this redirect flow.

## Deploy and migrate

Use a task-local Wrangler binary and an authorized Cloudflare token. Do not put the token in a file under the repository, command output or Wrangler configuration. Preserve dashboard variables:

```sh
wrangler d1 migrations apply lnd-backup-auth-dev --remote --config cloudflare/backup-worker/wrangler.toml
wrangler deploy --keep-vars --config cloudflare/backup-worker/wrangler.toml
```

Do not use `wrangler secret put` for deployment; existing secret values are already configured. Before deploying, verify the named Worker and D1 ID in `wrangler.toml` against Cloudflare. Never point this DEV config at a Stable resource.

## Tests

From the isolated LND worktree:

```sh
npm run test:backup-engine
```

The Worker tests use synthetic Google/OAuth/D1 fixtures. A passing unit suite alone is not live OAuth or physical acceptance evidence.

## Operational limits

Cloud backup scheduling is best-effort while LND is open, reopened or reconnects; Android may suspend a PWA. Cloud retention defaults to seven daily, four weekly and three monthly verified checkpoints; latest and pinned backups are protected. Retention moves verified, eligible owned files to Google Drive Trash and records that state in D1. The owner can recover a trashed backup from the admin page after the Worker rechecks its dataset, DEV environment, file ID, Drive SHA-256 and revision. Google may permanently remove Trash after 30 days; Trash continues to use Drive storage, and the Worker never empties it. The metadata check and Trash update are separate Drive API requests, so an external edit can race between them; a post-update check detects observed changes but does not make the operation atomic. If identity, ownership, checksum or revision checks fail, retention leaves the file and record in place. Cleanup runs after verified backup operations, not as a guaranteed background job. Cloudflare Worker and D1 free-tier quotas can cause requests to fail when exceeded; no paid plan is enabled for this feature.

The local encryption key is non-extractable in browser storage but not hardware-backed. Same-origin app code can invoke it. The owner must keep a verified `.lndkey` recovery envelope and its passphrase separately. Changing the passphrase does not invalidate old envelope copies; old copies remain usable until destroyed. JSON legacy exports do not include all IndexedDB media; `.lndbackup` is the media-inclusive format.

## Protocol V2 integrity and rollout

Device signatures use `LND-DEVICE-REQUEST-V2` and cover the HTTP method, endpoint path, the fresh signed one-use challenge, and a canonical SHA-256 digest of the complete unsigned request body. Challenge expiry, one-use consumption, endpoint binding, active-device checks and server-selected dataset isolation still apply. A V1 request is rejected by a V2 Worker; there is no fallback to a V1 signature or client-attested verification. A V2 request is not accepted as authenticated by a V1 Worker. Therefore V1/V2 mixed deployments fail closed for new backup operations.

For a coordinated DEV protocol rollout, first deploy the additive D1 migration and V2 Worker, then publish the matching DEV client and verify its new service-worker cache identity. Existing V1 clients and stale/offline PWA caches may continue local work, but cloud operations requiring a V2 signature fail closed until the app updates and obtains a fresh challenge. Keep local pending backups and existing Drive recovery points. Do not mark an interrupted or V1 upload verified. Resume only when the same stored upload session still has its exact device, dataset, object and integrity binding; otherwise let that session expire and start a new V2 session while preserving the local encrypted backup. Expired challenges are replaced with fresh challenges; they are never renewed or replayed. A browser must not infer success from a stale UI state.

Rollback to a V1 Worker is an operationally coordinated code rollback, not a protocol downgrade. V2 requests then fail closed; no signature or verification fallback is enabled. Preserve the V2 D1 columns and records during rollback. V1 code may ignore additive columns; it must not erase them. Before any V2 Worker rollback, inspect in-flight resumable sessions and leave the Drive files and D1 history intact. Re-publish a compatible V2 app only after the V2 Worker is restored. Existing legacy records without a Drive checksum and revision remain ineligible for automatic retention until independently reverified.

Drive supplies `sha256Checksum` and `headRevisionId` for the completed binary backup files used here, when those fields are available for the file. The Worker compares the Drive-generated checksum to the expected ciphertext SHA-256 committed at session creation, then binds verification to exact Drive file ID, revision, size, dataset, DEV environment, device/upload session and app properties. Missing or mismatched fields fail closed. This is ciphertext integrity evidence only: it does not prove successful decryption, manifest completeness, media completeness or a successful restore. These Drive API fields and timing have only synthetic Worker coverage in this checkpoint; live Drive verification is still required. Google API references: [Drive files resource](https://developers.google.com/workspace/drive/api/reference/rest/v3/files), [Drive upload guide](https://developers.google.com/workspace/drive/api/guides/manage-uploads).
