# DEV .28 G01-04 checkpoint

- Branch `feature/ux-modal-g01-dev24`, worktree `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`, common Git directory `/Users/rcepres/LND/laba-nice-day-demo-dev/.git`.
- Accepted behaviors retained from .26 and .27. Both Fold screens failed Preview on .27. G01-04 physical acceptance remains open and G02 remains gated.
- Application commit `86648450e9d0e61e3f169c93dada0ce053edad5f`. Local bundle `/Users/rcepres/LND/recovery/lnd-ux-modal-g01-dev28-20261226.bundle`, SHA-256 `92f753bb0f66ca0f8ae7e6045f3c5791c46eb1aa2f6e12ff76e0453863b701f1`. A separate Git database restored the feature ref and passed `git fsck`.

## Diagnostic evidence

The physical results were reproduced with the actual review button and mobile Chromium at DPR 3. In the 344 × 760 CSS pixel cover model the .27 button bottoms were at 2038 CSS px before scrolling. With .28 both button bottoms are at 734 CSS px before, during and after scrolling. In the 690 × 720 unfolded model the .27 modal measured 672 CSS px and did not meet the old 760 CSS px split threshold. On .28 the preview ends at x=432 and the action pane begins at x=450. The document owns vertical scrolling and action targets stay within the visible viewport. The screenshots were rendered by Chrome using synthetic content.

- Reproduction on .27: `artifacts/tablet-ux/host-side-runs/20261226T090435Z-5007-modal-focused/`.
- .28 focused, auth disabled, 11/11: `artifacts/tablet-ux/host-side-runs/20261226T090722Z-5781-modal-focused/`.
- .28 focused, auth enabled, 11/11: `artifacts/tablet-ux/host-side-runs/20261226T090734Z-5907-modal-focused/`.
- .28 cumulative, auth disabled, 215 passed, 19 configuration skips: `artifacts/tablet-ux/host-side-runs/20261226T090748Z-6022-full/`.
- .28 cumulative, auth enabled, 233 passed, 1 configuration skip: `artifacts/tablet-ux/host-side-runs/20261226T091151Z-5772-auth-enabled/`.
- The 47 inventory and pricing Node tests passed in both cumulative runs.

Each run retains the Playwright JSON with before, middle and after geometry and the rendered viewport screenshots in the case output. See `UXM_G01_DEV28_PHYSICAL_ACCEPTANCE.md` for the owner device retest. Actual receipt preview remains G04-B/F24.

## Production hotfix

.27 owner physical acceptance passed for manual backup and both inventory reset pre-operation backups. Its backup implementation matches the isolated .3 runtime paths. Production release readiness and the separate authorization gate are recorded in `PRODUCTION_BACKUP_HOTFIX_READINESS.md` in the .3 worktree.

## DEV publication

GitHub Pages run 51927049548 succeeded. Public review page, modal CSS/JS, release config, service worker, app shell and manifest returned HTTP 200 and matched the committed bytes. G01-04 awaits owner physical retest.
