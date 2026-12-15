# LND Stable v16.5.10 — Release and Gate 6 Status

## Deployment result

- Published source commit: 1a4a28492fe1844cde81508b27884d87d8bc597f on Stable main; remote ref matches.
- GitHub Pages deployment: 8553823134, state success, Pages environment URL https://rbcepres.github.io/laba-nice-day-demo/.
- Stable commit changed only index.html and sw.js. Existing untracked owner documentation and artifacts in the Stable checkout were preserved.
- Live page, manifest and service worker each returned HTTP 200.
- Visible application version: v16.5.10.
- Service-worker cache: lnd-demo-v16.5.10.
- Manifest: display standalone; start_url and scope remain relative (./). Existing public URL retained.
- Isolated headless smoke confirmed active service-worker registration and successful offline reload. This did not verify the installed PWA launcher mode or owner business data.
- Gate 6 remains open until owner production smoke results are received. Gate 4 stays closed with the owner-approved drawer-test exceptions recorded below.

## Release provenance and rollback

The release is based on accepted DEV .19 app source commit e96d0acdd9c521beba5e5078a33851707afbced4. The prepared bundle and file checksums remain at release-candidates/stable-v16.5.10/ in the DEV checkout. It set app version v16.5.10 and cache lnd-demo-v16.5.10. Static validation confirmed that normalizing only those identifiers reproduces the accepted DEV .19 index.html and sw.js; unchanged manifest/icon/logo assets were verified byte-for-byte.

Previous Stable rollback commit: 63ff30144423048993189c2b4f0b3b7597170f44. Rollback requires restoring its index.html and sw.js and publishing a new Pages commit; it does not undo browser-local data changes. The owner confirmed a fresh JSON backup was created, stored off-device and verified before promotion. The accepted GCash proof-image backup limitation remains: proof images in IndexedDB are not included in JSON backups.

## Gate 4 disposition

**Gate 4: CLOSED with owner-approved exceptions.** Drawer behaviors are untested and not passes.

Gate 4 closed with owner-approved exceptions:
- Physical drawer activation on Cash payment was not tested.
- Physical confirmation that GCash-only does not activate the drawer was not tested.
- Both checks and any remediation are deferred; they are exceptions, not passes. The attendant has physical drawer keys.
- Printer transport acceptance passed: negotiated MTU 240, acknowledged job chunk 237 bytes, successful write callbacks.
- Owner-reported tablet-only acceptance was 12/12 PASS aggregate; physical Bridge readiness, receipt/reprint, labels, offline printing, reconnect recovery, and reboot/background checks passed.

## Gate 6 owner production smoke

**Gate 6 remains OPEN pending owner confirmation.**

Use the concise checklist in OWNER_DEVICE_ACCEPTANCE.md. It is read-only with respect to existing customer and transaction records:
1. Launch the existing installed PWA at the current Stable URL and confirm v16.5.10.
2. Confirm known existing records, payment history, settings and local reports remain accessible without editing or saving them.
3. With the app already loaded, verify it opens/reloads offline and still shows local records; reconnect and confirm no loss or duplication.
4. Report Pass/Fail for launch/version, record access, offline reload and reconnect without sharing customer-identifying information.

Do not repeat already accepted .19 physical printing and Bridge checks unless a regression is observed. Do not run the drawer checks without a new owner decision. Gate 6 must not be marked complete until the owner reports the production smoke results.

## Post-production roadmap preserved

The four approved landscape layout refinements remain the first-priority post-production UX work. Other approved deferrals remain in ROADMAP.md and are not part of v16.5.10.

Keep the existing GitHub Pages URL for this release. Defer lnd.rbcepres.com until the next Stable iteration. That work must plan cross-origin export/import and verification of browser-local business data, data recovery/rollback, and DEV/Stable storage and service-worker isolation. PWA installation, offline use, and Printer Bridge origin behavior must be assessed. No DNS, custom-domain, hosting or architecture change was made.
