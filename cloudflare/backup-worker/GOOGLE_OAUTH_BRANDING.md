# LND Backup OAuth branding and data disclosure

Status: historical External-mode branding assessment. Owner selected Google Personal mode and completed its configuration in the DEV OAuth broker; these proposed External-branding steps and custom-host callback are superseded and must not be followed for current DEV setup. Stable and shared application DEV remain unchanged.

Current DEV callback: `https://lnd-backup-auth-dev.jolly-sun-a308.workers.dev/oauth/callback`. The Worker public landing/privacy/terms routes are served on its existing DEV hostname. Personal-mode authorization is connected for the owner. No additional authorized JavaScript origin is required for the server-side authorization-code flow. This file remains as the accurate record of the prior External-mode policy work; `README.md` is the current operational setup guide.

## Proposed Google Branding values

Use this isolated host on the existing LND domain:

- Application homepage: `https://backup-auth-dev.lnd.rbcepres.com/`
- Privacy policy: `https://backup-auth-dev.lnd.rbcepres.com/privacy`
- Terms of service: `https://backup-auth-dev.lnd.rbcepres.com/terms`
- Authorized domain: `rbcepres.com` (Google expects the top private/registrable domain for the URLs and OAuth redirect URI).
- Web OAuth authorized redirect URI: `https://backup-auth-dev.lnd.rbcepres.com/oauth/callback`
- Authorized JavaScript origins: none; authorization and callback are server-side on the Worker.
- Requested scopes: `openid`, `email`, and `https://www.googleapis.com/auth/drive.file`.
- Suggested app name: `Laba Nice Day Backup & Recovery`; use an owner-monitored support email.

The public pages and OAuth callback will be served by the DEV authorization Worker on a custom hostname. Cloudflare custom domains create the DNS record and certificate for the hostname when attached. Public DNS currently returns NXDOMAIN for this proposed hostname and the Worker domain list had no existing custom domains. The available token cannot read zone DNS records. Direct attachment was not performed because the deployment review rejected the operation that would change the OAuth callback and rotate the current Worker secret bindings. The current auth Worker remains at `https://lnd-backup-auth-dev.jolly-sun-a308.workers.dev`; the policy routes exist only in local code until the safe deployment path is approved.

Google requires production External app home/privacy/terms URLs on a verified domain you own, with the homepage linking to the same privacy URL configured in Branding. It also requires the top private domain for homepage, policy and redirect URIs in Authorized domains. The owner previously confirmed Search Console verification of `lnd.rbcepres.com`; confirm that the `rbcepres.com` top private domain is verified by a Google account that is also an Owner or Editor of this Google Cloud project. Verification of a subdomain alone may not satisfy the top-private-domain check. Do not use the shared `workers.dev` hostname in production Branding because it is not an LND-owned domain.

## What the deployed implementation does

The Worker requests Google OpenID identity (`openid`, `email`) to bind the connection to the configured owner and requests `drive.file` for LND-created/opened backup files only. It does not request general Drive access. It uses OAuth authorization code, offline access, PKCE, state, nonce and verified owner email.

LND creates the portable backup on the device and encrypts cloud backup contents before uploading directly to Google Drive. Backup bytes do not pass through the Worker. The Worker exchanges the authorization code, stores the refresh token encrypted in D1 with a Worker secret, returns short-lived access tokens to a paired device, and records limited owner/device/authentication metadata. It does not store business backup data, local PINs, the backup recovery passphrase, or backup encryption keys.

The backup archive can contain customers/contact information, orders, payments, inventory and movement history, audit attribution, settings, GCash proof images and merchant QR media. Drive metadata such as backup file name, size, time and app properties is not encrypted. The owner-held recovery passphrase is never transmitted to Google or the Worker. The shop owner and LND-authorized shop users can restore and view business records through the app; the Worker has no support feature that exposes decrypted backup contents and LND does not provide remote human review of Drive files. Browser-local keys are not hardware-backed; same-origin app code can request their use.

LND uses Google data only for the user-facing backup and recovery functions disclosed here. It does not sell Google data, use it for advertising, or train generalized machine-learning models. Google and Cloudflare process data as needed to provide the requested Drive and authorization functions under their own terms. This disclosure is intended to meet Google's Google API Services User Data Policy and Limited Use requirements; it is not a claim that Google has reviewed or certified the application.

## Retention, deletion and revocation

- Drive backup retention defaults to seven daily, four weekly and three monthly verified checkpoints. Owners may change the counts. Pinned and latest-known-good verified backups are protected. Cleanup runs during backup operations and is not guaranteed while Android suspends LND.
- The owner may delete eligible LND-managed backups in LND or delete them in Google Drive. Disconnecting Google authorization does not delete Drive backup files.
- Worker disconnect sends a Google token-revocation request, disables future renewal, clears the encrypted refresh-token field and clears the admin cookie. A network failure can prevent the revocation request from succeeding; an already issued access token can remain usable until expiry. The owner can also revoke LND under the Google Account's third-party connections.
- Revoking a tablet prevents new token issuance. Device metadata (identifier, label, public key, creation/last-seen/revocation times) remains in the DEV D1 record; there is currently no self-service deletion UI for these records. OAuth state and replay-challenge records have short expirations and are cleaned during later authorization/challenge requests. Unused expired pairing rows may remain until used or the DEV database is cleared.
- The Worker does not yet provide a user-facing delete-all-service-metadata operation. Do not claim disconnect erases device metadata or Drive backup files.

The Settings → Data Management screen now includes a concise disclosure and links to these policy routes in this isolated source tree. The DEV app's Worker URL and disclosure links are explicitly DEV-gated. Stable source is unchanged.

## Google review requirements and scope

Google's current guidance requires a production External app homepage, privacy policy and terms links; the homepage must describe the app and link to the same privacy policy URL used in Branding. The privacy policy and in-product disclosure must explain access, use, storage and sharing of Google data. All domains used by app URLs and OAuth clients must be verified and listed by their top private domain. `drive.file` is classified as non-sensitive and is the narrow Drive scope for LND-created/opened files; this avoids restricted-scope security-assessment requirements. Non-sensitive scopes do not remove production brand/domain requirements for an External app.

If and only if the OAuth application is genuinely for one Google account, Google's Personal mode may be an alternative to External production branding and is exempt from OAuth verification and the seven-day Testing token expiration. Personal mode is permanently bound to its creator account and cannot be switched to/from External or Internal; an existing External project cannot be converted. This branch does not change the configured audience. See official Google help linked below before choosing that irreversible alternative.

## Owner/authorization gate

The current Cloudflare API deployment update was rejected by automated review because it combined a callback change to an unprovisioned hostname with rotation of Worker secrets. D1 row-count inspection showed zero OAuth connections, devices, pairings, OAuth states and used challenges, but the rejected deployment was not retried through another route. To proceed with External Branding, the owner must explicitly authorize attaching `backup-auth-dev.lnd.rbcepres.com` to this DEV Worker (Cloudflare will create only that subdomain's record/certificate), changing the Worker callback to the matching `/oauth/callback`, and rotating the currently unused server keys while D1 is empty. No Stable hostname or shared DEV application route is involved.

Official references:

- [Manage OAuth App Branding](https://support.google.com/cloud/answer/15549049)
- [Google OAuth verification requirements](https://support.google.com/cloud/answer/13464321)
- [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy)
- [Google Drive API scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- [When Google verification is not needed / Personal mode](https://support.google.com/cloud/answer/13464323)
- [Cloudflare Worker Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
