# LND Development Status

## MVP closure — complete

**Overall MVP completion: 100%. All six gates are closed.**

- Accepted Stable baseline: LND v16.5.10, commit 1a4a28492fe1844cde81508b27884d87d8bc597f on Stable main.
- GitHub Pages deployment 8553823134 succeeded at https://rbcepres.github.io/laba-nice-day-demo/.
- Live app version v16.5.10 and service-worker cache lnd-demo-v16.5.10 match.
- Gate 4: tablet-only owner acceptance 12/12 PASS (aggregate); listed Bridge, receipt/reprint, labels, offline printing, disconnect/reconnect, reboot/background, and transport checks PASS. The two cash drawer tests remain owner-approved exceptions: untested, not passes; any remediation deferred; attendant has physical keys.
- Gate 5: complete; fresh off-device JSON backup verified before promotion.
- Gate 6: owner production smoke PASS for launch/version, records and payment/settings/report access, offline reload with records intact, and reconnect without loss or duplication.
- Historical automated regression for DEV .19 remains 63/63, one headless worker, synthetic data. Production release verification additionally confirmed Pages success, HTTP 200, matching app/cache versions, manifest, active service worker, and isolated offline reload. No full regression rerun was needed.
- No implementation, DNS/custom-domain change, or further deployment was performed after Stable v16.5.10.

The accepted baseline, known limitations, owner-approved exceptions and proposed post-MVP roadmap are in PROJECT_HANDOVER.md, ACCEPTANCE.md, ROADMAP.md and RELEASE_READINESS.md. Post-MVP work is proposed for review and is not authorized to start by this status update.


## Post-MVP continuation status — local candidate .20

Owner-approved scope: M1–M3 are being implemented locally from the accepted Stable v16.5.10 behavior. The candidate is v16.5.10-dev.2.2.20, app and service-worker versions aligned. It has not been deployed. Stable remains v16.5.10 at commit `1a4a28492fe1844cde81508b27884d87d8bc597f`.

- M1 landscape panel/Settings scroll corrections and consumables summary are implemented; targeted check passed 1/1.
- M2 immediate customer partial search and Unpaid / PHP 0 quick selection are implemented; targeted checks passed 2/2.
- M3 receipt breakdown and compatible add-on presentation are implemented; targeted checks passed 2/2. Financial records/calculations and transport behavior are unchanged.
- M4 inventory review is in progress as assessment only; a legacy-vs-v15 consumption path requires deeper validation.
- Final consolidated Playwright regression passed **68/68** in 1.5 minutes, one headless worker, synthetic data, dedicated port 4174. It retains the .19 regression coverage and adds the five M1–M3 checks. Evidence and screenshots are under `artifacts/tablet-ux/v16.5.10-dev.2.2.20-final2/`.
- The first full run exposed stale version/receipt/summary assertions and a 7px landscape payment-panel overrun. Tests were updated to the .20 candidate, aligned with Stable v16.5.10 fixtures and current receipt/consumable labels; CSS now uses border-box sizing and fits the panel within the viewport. The final 68/68 run passed.
- Next: owner review of the local candidate and preliminary M4 inventory findings. DEV publication approval is needed before physical acceptance. No Stable promotion is authorized.

The six MVP gates remain closed and MVP remains 100% complete. Post-MVP: M1–M3 are implemented locally and regression passed; M4 is assessment-only; M5 is pending owner physical acceptance; M6 is pending release readiness and explicit approval. The immediate work increment is 3/6 implementation milestones complete, plus the M4 assessment in progress. See ROADMAP.md for effort estimates, dependencies and inventory findings.
