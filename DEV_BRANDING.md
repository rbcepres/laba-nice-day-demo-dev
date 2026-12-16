# LND DEV branding and Stable promotion guard

## DEV identity

DEV v16.5.12-dev.2.2.32 changes only install identity and visual environment cues. Its manifest remains at `manifest.webmanifest`; `start_url` and `scope` remain `./`, display remains `standalone`, and the manifest still has no explicit `id` (the current effective identity remains derived from the unchanged start URL). Storage origin/key, service-worker registration scope and offline behavior are unchanged. DEV-specific icon files use the `dev-` prefix and are precached by the DEV worker.

The orange DEV header badge and DEV favicon are enabled only at the canonical DEV Pages path `/laba-nice-day-demo-dev/` on `rbcepres.github.io`. On production paths and the `lnd.rbcepres.com` origin, the badge is hidden and original generic favicon/apple-touch icon references are restored.

## Stable promotion exclusion

When preparing any future Stable promotion:

1. Do not copy the DEV `manifest.webmanifest` as-is. Stable keeps its own manifest metadata and existing icon assets; do not include `dev-icon-*.png` or `dev-favicon.png` in a Stable bundle.
2. Confirm the Stable manifest name/short name and icon paths are production values, its existing manifest URL, start URL, scope and effective ID are preserved, and the Stable service-worker cache has no DEV suffix.
3. Test the production URL and verify there is no visible DEV header badge and no `dev-` icon URL. The runtime guard intentionally stays false at the Stable custom-domain root and `/laba-nice-day-demo/` Pages path.
4. Compare the exact Stable promotion bundle against its own release manifest before publishing. Never change Stable as part of the DEV branding task.

The new icon filenames make DEV identity changes explicit to Chrome and avoid modifying the ordinary LND icons. Stable remains untouched.

## Existing Android PWA refresh

The manifest link and origin do not change, so the existing installed DEV app identity and its origin-local data are retained. Chrome may update the page shell/service worker before it updates launcher metadata. On current Chrome for Android (Chrome 144 identity-update behavior), name and icon changes are security-sensitive and may be offered for review from the app's three-dot menu; icon URL changes are intentional so Chrome recognizes the new icon set. Update timing depends on Chrome/device state.

Safe refresh after DEV .32 is published:

1. Keep the existing installed DEV PWA and its data. Connect the tablet to Wi-Fi, launch the existing app once, and let the updated app load.
2. If Chrome offers **Review app update** in the app's three-dot menu, review and accept the LND DEV name/icon change.
3. Close the PWA, leave Chrome online (and, if Chrome is waiting for its Android web-app package update, leave the device on Wi-Fi and charging), then reopen the existing launcher icon.
4. Confirm the launcher label shows `LND DEV` or `Laba Nice Day DEV`, the orange icon carries a visible `DEV` badge, the in-app header shows `DEV`, and existing local records remain available.

Do not uninstall the app, clear Chrome/site storage, or reset application data to refresh branding. If Chrome does not offer the identity update immediately, continue using the same installed app; the website/header branding is updated independently, and launcher metadata can be reviewed when Chrome surfaces the update. Browser versions and OEM launchers may display a shortened label or delay icon refresh.
