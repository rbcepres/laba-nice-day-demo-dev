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

Cloud backup scheduling is best-effort while LND is open, reopened or reconnects; Android may suspend a PWA. Cloud retention defaults to seven daily, four weekly and three monthly verified checkpoints; latest and pinned backups are protected. Cleanup runs after verified backup operations, not as a guaranteed background job. Cloudflare Worker and D1 free-tier quotas can cause requests to fail when exceeded; no paid plan is enabled for this feature.

The local encryption key is non-extractable in browser storage but not hardware-backed. Same-origin app code can invoke it. The owner must keep a verified `.lndkey` recovery envelope and its passphrase separately. Changing the passphrase does not invalidate old envelope copies; old copies remain usable until destroyed. JSON legacy exports do not include all IndexedDB media; `.lndbackup` is the media-inclusive format.
