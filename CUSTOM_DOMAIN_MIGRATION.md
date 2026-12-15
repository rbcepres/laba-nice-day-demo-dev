# Stable Custom Domain Migration Plan

Status: **required before actual shop operations; migration preparation is owner-authorized. Paused before associating the hostname because GitHub ownership verification is not yet evidenced. No DNS, Pages, application URL, or hosting setting has been changed.**

Target Stable URL: `https://lnd.rbcepres.com/`

Existing Stable URL to retain as rollback reference: `https://rbcepres.github.io/laba-nice-day-demo/`

## Verified current state

- Stable repository Pages uses the legacy branch deployment from `main` at `/`; its current Pages hostname is the existing `rbcepres.github.io` project URL and no custom hostname is configured. Read-only GitHub API check on 2026-12-15 reports `cname: null`, `build_type: legacy`, source `main`/`/`, HTTPS enforced, and the authenticated `rbcepres` account has repository admin permission.
- Owner reports the Cloudflare CNAME record is prepared but not yet saved. Public DNS checks on 2026-12-15 return no answer for `lnd.rbcepres.com` CNAME and no GitHub Pages verification TXT record for either the target host or account domain. The authoritative zone is served by Cloudflare nameservers. This confirms Cloudflare is the DNS provider, but does not by itself prove account/domain ownership to GitHub.
- GitHub Pages supports a custom subdomain. For this target, the expected DNS record is `CNAME lnd -> rbcepres.github.io` (do not append the repository path). Avoid wildcard DNS records.
- The current DEV PWA manifest uses `start_url: "./"`, `scope: "./"`, and `display: "standalone"`. Its service worker and assets are referenced relative to the site root. At the custom hostname these resolve from `/`; the deployed manifest, root scope, icons, offline reload, and install flow must be verified after cutover.
- The app uses browser-local persistence. Origin includes scheme, host, and port, so `https://rbcepres.github.io` and `https://lnd.rbcepres.com` have separate localStorage, IndexedDB, service-worker registrations, CacheStorage, and site permissions. DEV and Stable currently share the `rbcepres.github.io` origin despite different paths; the custom hostname will provide browser-enforced origin isolation.
- The JSON backup exports the full app state, including settings and test records. There is no settings-only export/import. Proof images in IndexedDB are not part of JSON backup, an owner-accepted MVP limitation.
- Printer Bridge calls `http://127.0.0.1:8765` from the secure app origin. A new hostname will have a separate browser permission grant. The current JS fetch calls do not set `targetAddressSpace`; current Chrome Local Network Access guidance says to specify `targetAddressSpace: 'loopback'` for secure-page fetches to `127.0.0.1`, requires the first permission-triggering request to be associated with a user gesture, and requires user permission. The current bridge status polling starts when Printing settings render; the shop-tablet Chrome version and permission behavior must be confirmed on the custom origin. This is a **specific compatibility risk requiring pre-shop physical retest**, not proof of a current failure. Printer Bridge was physically accepted from the previous origin; the custom origin must be retested. A confirmed failure needs a scoped correction decision; this plan does not change LND or Bridge code.

## Data and settings decision

No actual Stable business transactions exist yet; current records are testing data. At cutover, choose explicitly:

1. **Fresh production state (recommended):** install from the custom domain and configure the shop anew. This avoids moving test orders and ledger records.
2. **Preserve the complete current browser state:** export a verified JSON backup off-device and import it on the custom domain. This also imports test transactions and other app records; inspect the backup contents and accept that consequence before import.
3. **Preserve settings only:** record the needed shop configuration from the existing app and re-enter it on the new origin. A selective settings migration is not implemented. Do not edit the JSON or localStorage by hand as a shortcut.

The old-origin data remains on the old origin until separately removed. Keep the existing Stable installation/profile and backup intact through acceptance. Do not uninstall, clear browser data, or reset either origin as part of cutover.

## Authorized cutover procedure — DNS publication remains owner-controlled

1. **Verify ownership first:** in GitHub account `rbcepres`, open **Settings → Pages → Add a domain** and enter `lnd.rbcepres.com`. GitHub supplies a unique TXT value and hostname (expected pattern: `_github-pages-challenge-rbcepres.lnd.rbcepres.com`). The owner must add that exact TXT record in Cloudflare and keep it in place. After public DNS shows the exact value, finish verification in GitHub. Do not substitute the prepared CNAME for this proof. GitHub documents that verification occurs at account level and prevents another GitHub account from claiming the domain.
2. After ownership is verified, in the Stable repository’s **Settings → Pages**, set `lnd.rbcepres.com`. Pages is configured for legacy `main` root publishing, so GitHub will add a root `CNAME` file commit and initiate a Pages deployment. Review that generated commit and deployment; do not manually overwrite unrelated source.
3. Only after GitHub Pages shows the custom domain associated with Stable, save the prepared Cloudflare record: `CNAME lnd -> rbcepres.github.io` (DNS only, TTL Auto). Remove only conflicting records for the `lnd` label if found. Do not change apex/root records, DEV, or unrelated DNS. Verify with authoritative/public DNS lookups and allow propagation.
4. Wait for Pages domain validation and certificate provisioning. Confirm the certificate is valid, then enable **Enforce HTTPS**. GitHub notes DNS propagation can take up to 24 hours and HTTPS enforcement may not become available immediately.
5. Test both `https://lnd.rbcepres.com/` and the old Stable URL. Verify the correct Stable app/version, manifest `start_url` and `scope`, standalone launch, service-worker root scope/cache, offline first-load-after-cache, and no cross-origin data appearing automatically.
6. Install the custom-domain PWA as a separate app from Chrome only after the web URL and HTTPS work. Keep the old PWA installed until all acceptance passes; confirm the new app stays standalone and records remain on the expected origin.
7. Apply the chosen settings/data plan. If importing a full backup, verify settings, test records, payment history, inventory, printing configuration, reload persistence, and offline operation before any real business use.
8. Re-accept Printer Bridge on the custom origin: allow any Chrome Local Network/loopback permission prompt, verify Bridge READY, send a synthetic test receipt/label, then confirm offline printing and reconnect. Do not infer successful paper output from a status endpoint. Cash drawer tests remain owner-approved exceptions unless reopened.
9. Run the production smoke checks and record DNS answers, TLS, Pages commit/deployment, app/SW version, PWA standalone diagnostic, browser origin, data choice, and printer evidence. Actual shop operations remain blocked until the owner accepts this migration and evidence.

## Verification checklist

- [ ] Stable Pages `main`/root source and generated `CNAME` commit reviewed.
- [ ] `lnd.rbcepres.com` resolves as the intended CNAME to `rbcepres.github.io`; no wildcard or conflicting label record.
- [ ] Pages domain status is verified; HTTPS certificate valid; HTTPS enforcement enabled.
- [ ] Stable application and matching service-worker cache/version load at the custom URL.
- [ ] Existing URL behavior is understood and the retained URL is tested as a rollback route.
- [ ] Manifest scope/start URL and service-worker scope are root-relative and correct.
- [ ] New PWA installs and opens standalone; old PWA/profile is retained through acceptance.
- [ ] New origin does not silently expose DEV/old-origin localStorage or caches.
- [ ] Backup/settings choice is recorded; any full-state import is verified after reload/restart.
- [ ] Offline app reload, local transactions, reports, persistence, and recovery pass.
- [ ] Printer Bridge permission, READY, physical print, offline print, and reconnect pass on the production origin.
- [ ] Owner accepts the production-origin change before actual shop operations.

## Rollback

1. Stop using the new custom-domain PWA for counter operations. Preserve its browser data and export it separately if any test or business records were created there.
2. In Stable repository Pages settings, remove the custom domain and restore the original Pages URL. Review the generated CNAME removal/update commit and wait for a successful Pages deployment.
3. Remove only the `lnd` CNAME in Cloudflare after Pages no longer claims that hostname; do not modify the apex domain or unrelated records.
4. Verify the original Stable URL, application version, service-worker cache, PWA launch, existing old-origin data, and offline reload.
5. If app code also changed during the release, deploy the prior Stable source commit through the documented promotion/rollback process. Code rollback does not migrate or revert either origin's browser-local data.
6. Keep both origins' local data/backups until the owner resolves which set is authoritative. Never clear browser storage as a rollback step.

## Latest migration checkpoint — 2026-12-15

- Owner confirmed GitHub ownership verification is complete. The verification TXT `_github-pages-challenge-rbcepres.lnd.rbcepres.com` is visible from both Cloudflare authoritative nameservers and Google DNS.
- Stable Pages configuration remains `cname: null`, legacy `main`/root, HTTPS enforced. Stable `main` is still commit `1a4a28492fe1844cde81508b27884d87d8bc597f`; live application and service-worker cache remain v16.5.10.
- Attempted the owner-authorized Pages custom-domain setting using the authenticated `rbcepres` GitHub CLI account. GitHub returned HTTP 403 `Resource not accessible by personal access token`. No Pages setting, Stable commit, or deployment changed. Do not refresh or replace authentication in this task.
- The prepared Cloudflare CNAME is still absent from public DNS. It is **not yet safe to save** because Stable Pages has not claimed/configured the hostname. Owner action: in the Stable repository **Settings → Pages**, set custom domain `lnd.rbcepres.com` while retaining `main` and `/`; GitHub should create the root `CNAME` commit and start its Pages build. Once this is visible, recheck Pages state and notify the owner that the Cloudflare CNAME may be saved.
- This owner-authorized domain configuration is not approval to change application source, migrate browser data, alter DEV, or promote a new Stable application version. Preserve the current Stable app/cache version while verifying the generated Pages commit/build.

The custom-domain migration remains a pre-shop production release gate. The owner authorized the domain verification, Stable Pages association, and subsequent DNS verification sequence. Actual CNAME creation remains owner-controlled; application changes, data migration, and any other Stable release still require their applicable explicit approval.

References: [GitHub Pages custom-domain setup](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site), [GitHub Pages HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https), [MDN localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage), [MDN service workers](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration), [Chrome Local Network Access](https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access).
