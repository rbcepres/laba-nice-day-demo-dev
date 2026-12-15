# Stable Custom Domain Migration Plan

Status: **required before actual shop operations; GitHub ownership and Pages association are verified, and the owner-created CNAME resolves publicly. HTTPS certificate validation is not ready and HTTPS enforcement remains off. Further DNS/domain/HTTPS changes are paused pending separate owner approval.**

Target Stable URL: `https://lnd.rbcepres.com/`

Existing Stable URL to retain as rollback reference: `https://rbcepres.github.io/laba-nice-day-demo/`

## Verified current state

- Stable repository Pages is configured for `lnd.rbcepres.com` on the legacy `main`/root source. The owner-initiated CNAME commit is `b7aef408cbc1e680aa85cef9e239a09225793a6b`, parent `1a4a28492fe1844cde81508b27884d87d8bc597f`; its only changed file is the generated root `CNAME` containing `lnd.rbcepres.com`.
- GitHub Pages reports `status: built`, `protected_domain_state: verified`, and source `main`/`/`. Latest Pages build `1467211246` completed with status `built`. HTTPS enforcement is currently `false` while DNS/certificate provisioning is pending.
- The owner-provided GitHub verification TXT is visible from both Cloudflare authoritative nameservers and Google DNS. The owner-created CNAME resolves to `rbcepres.github.io` via Cloudflare authoritative nameservers and public resolvers. The Mac's default resolver had not yet resolved it during this check; direct public-resolver lookups succeeded.
- Stable's old URL still serves app v16.5.10 and service-worker cache `lnd-demo-v16.5.10`. Its manifest URL redirects to `http://lnd.rbcepres.com/manifest.webmanifest`. TLS requests to the custom hostname fail certificate hostname validation, and GitHub Pages reports HTTPS enforcement false. Do not use the custom origin for counter work until certificate provisioning, HTTPS enforcement, and custom-origin smoke checks pass.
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

## Remaining cutover procedure — paused pending separate owner approval

1. After separate owner approval, wait for GitHub Pages to provision a certificate for `lnd.rbcepres.com`; enforce HTTPS only after TLS validates. The GitHub CLI token used for this task lacks Pages write permission, so toggling enforcement may require the owner to use Stable repository **Settings → Pages → Enforce HTTPS**.
2. Test both `https://lnd.rbcepres.com/` and the old Stable URL. Verify the correct Stable app/version, manifest `start_url` and `scope`, standalone launch, service-worker root scope/cache, offline first-load-after-cache, and no cross-origin data appearing automatically.
3. Install the custom-domain PWA as a separate app from Chrome only after the web URL and HTTPS work. Keep the old PWA installed until all acceptance passes; confirm the new app stays standalone and records remain on the expected origin.
4. Apply the chosen settings/data plan. If importing a full backup, verify settings, test records, payment history, inventory, printing configuration, reload persistence, and offline operation before any real business use.
5. Re-accept Printer Bridge on the custom origin: allow any Chrome Local Network/loopback permission prompt, verify Bridge READY, send a synthetic test receipt/label, then confirm offline printing and reconnect. Do not infer successful paper output from a status endpoint. Cash drawer tests remain owner-approved exceptions unless reopened.
6. Run the production smoke checks and record DNS answers, TLS, Pages commit/deployment, app/SW version, PWA standalone diagnostic, browser origin, data choice, and printer evidence. Actual shop operations remain blocked until the owner accepts this migration and evidence.

## Verification checklist

- [x] Stable Pages `main`/root source and generated CNAME-only commit reviewed; Pages build succeeded.
- [x] `lnd.rbcepres.com` resolves as the intended CNAME to `rbcepres.github.io`; no wildcard or conflicting label record was found.
- [x] Pages domain status is verified.
- [ ] HTTPS certificate valid and HTTPS enforcement enabled (currently pending; TLS hostname validation fails).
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

Stable custom domain is verified and configured. Generated CNAME commit `b7aef408cbc1e680aa85cef9e239a09225793a6b` has parent Stable v16.5.10 commit `1a4a28492fe1844cde81508b27884d87d8bc597f` and changes only `CNAME`. Pages build `1467211246` succeeded. Owner saved the CNAME; authoritative and public resolvers return it. Pages reports verified domain and `main`/root source. Live old-origin app and cache still report v16.5.10. HTTPS enforcement remains off and TLS hostname validation fails. Further custom-domain/HTTPS changes are paused pending separate owner approval.

Static probes with TLS verification bypassed for diagnosis only returned HTTP 200 for the app shell, manifest, service worker and two icons. The manifest uses relative `start_url`/`scope` (`./`) and `display: standalone`; the page references relative service-worker registration. This is payload evidence only, not trusted HTTPS acceptance. Isolated Chromium acceptance could not complete: the sandboxed launch failed macOS process bootstrap, and an escalated bounded retry stalled during navigation and was stopped. No persistent profile or business records were used. Browser service-worker registration, offline reload, PWA installability and automated storage-isolation checks remain unverified.

GitHub Pages was checked twice about one minute apart; the certificate remains invalid for the custom hostname. No recurring watch automation is available in this session. The authenticated GitHub CLI cannot write Pages settings; once a valid certificate is available, the owner may need to enable **Enforce HTTPS** manually. Do not enable it before TLS validates or continue domain changes before separate approval.

References: [GitHub Pages custom-domain setup](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site), [GitHub Pages HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https), [MDN localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage), [MDN service workers](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration), [Chrome Local Network Access](https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access).
