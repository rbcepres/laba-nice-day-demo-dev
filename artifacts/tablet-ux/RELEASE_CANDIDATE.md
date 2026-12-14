# Tablet UX candidate acceptance record

- Candidate: `v16.5.10-dev.2.2.12`
- Parent: DEV Pages baseline `d6c73cb807e23dfa21c41ecf83d303b756e2cd79`
- Worktree branch: `feature/tablet-landscape-v16.5.10-dev.2.2.12`
- State: local candidate; not pushed or deployed
- MVP milestone: Gate 4 of 6; automated tablet UX acceptance complete, physical acceptance pending
- Service worker cache: `lnd-demo-dev-v16.5.10-dev.2.2.12`
- Test command: `npm test` (Playwright, Chromium, one worker, local port 4174)
- Final automated result: 10/10 passed in 7.0 seconds; synthetic browser state only

## Automated coverage

- Wide landscape layout at 1280×800 and 1180×800, checkout placement and no duplicate total.
- 1024×768 fallback layout and payment control clearance after scrolling.
- Portrait tablet and phone navigation.
- Fresh/reset defaults and preservation of existing saved preferences.
- Standard consumables, customized quantities and restore-to-standard behavior.
- Cash tender, change, payment method selection and persisted order data.
- Keyboard-sized visual viewport checkout visibility.
- Receipt and label preview content and persistent modal actions.
- Offline service-worker reload and reconnect without duplicate order creation.
- Fresh-install and reset defaults already matched the approved settings in the `.11` source; the candidate preserves them. Existing saved settings remain unchanged.
- Screenshots for 1280×800, 1180×800, 1024×768, 800×1280 and 390×844 are in `before/` and `after/`.

## Owner acceptance still required

- Install/update the DEV PWA on the shop tablet and verify actual CSS viewport/orientation.
- Check Android keyboard opening, closing and checkout access with real touch input.
- Validate scroll behavior and modal action reachability on-device.
- Confirm the landscape panels remain readable and tappable at the tablet's actual viewport.
- Complete existing Printer Bridge and printer physical acceptance separately; this UI candidate does not establish print hardware acceptance.

No Stable source, Printer Bridge source/APK, DNS, hosting configuration or GuestPix resource was changed. No DEV publication was triggered.
