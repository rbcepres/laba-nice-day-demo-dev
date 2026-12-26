# G01 `.27` preview correction checkpoint — 2026-12-26

## Identity and scope

- Worktree: `/Users/rcepres/LND/worktrees/lnd-ux-modal-g01-dev24`
- Branch: `feature/ux-modal-g01-dev24`
- Baseline: published `.26` application commit `ded01c1ef12b3957e2a84a8cc81e71f47070dd86`, with local documentation checkpoint `f56a0e84a559a374132eef45c5aff890db106b3f` on top.
- Candidate: `v16.5.13-dev.2.2.27`; enhanced authentication remains disabled in the release file.
- Scope: G01-04 shared Preview foundation and regression evidence only, plus release/cache/test version markers and this acceptance documentation. Existing receipt dialog/printing files and workflow were not changed.
- The previous `.26` publication and all six physical PASS results are preserved. `.26` G01-04 was the sole reported physical FAIL. G02 remains gated.

## Correction

`.26` selected split preview mode from preview content, but its forced grid only attempted to fall back based on viewport width. On the Fold cover, application preference and viewport classification did not reflect the actual modal's usable width; the grid retained a control column with no usable control placement. `.27` measures `#genericModalBox.clientWidth` and observes subsequent size changes. Below 760 CSS px, Preview is a single flex column; above that measured width, document content is the left grid area and controls/footer are the right area. Content and actions have independent scroll/access paths; narrow layout keeps the footer visible while preview content scrolls. No empty grid track is reserved at narrow widths.

The G01 physical checklist records the latest `.26` PASS/FAIL matrix and requests a focused `.27` preview retest across Fold states, orientations and both application column preferences. The equivalent receipt preview reversal remains G04-B/F24 and is not part of this code change.

## Verification

- Focused G01 modal suite, auth disabled: **11/11 PASS**, one worker. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T075925Z-90924-modal-focused/`.
- Focused G01 modal suite, auth enabled: **11/11 PASS**, one worker. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T081914Z-93203-modal-focused/`.
- Auth-disabled cumulative suite: **215 passed / 19 config-specific skips / 0 failed**, 234 discovered; one worker. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T080004Z-91164-full/`.
- Auth-enabled cumulative suite: **233 passed / 1 config-specific skip / 0 failed**, 234 discovered; one worker. Evidence: `artifacts/tablet-ux/host-side-runs/20261226T081943Z-93681-auth-enabled/`.
- The auth-enabled cumulative attempt at `20261226T080414Z-92527-auth-enabled` had a synthetic-state wait timeout in a suite setup hook. The focused auth-enabled suite passed and one complete cumulative retry passed. The failed-attempt trace/screenshots remain in that evidence directory. No business assertion was removed or bypassed.
- The new layout assertions measure computed display, preview/footer/button rectangles, actual scroll range/position, viewport visibility and page overflow; they do not rely only on layout classes.

## Production hotfix `.3` compatibility check

The exact `.3` pre-backup behavior is in G01 `.26`/`.27`. `inventory-redesign.js` is byte-identical to the isolated `.3` worktree. `.3` `local-auth.js` differs only by a blank line from G01; the pre-backup correction itself is in the identical `inventory-redesign.js` path. The six `.26` modal physical results did not exercise normal backup export, reset pre-backup, or archive safeguards, so they cannot be reused as physical acceptance of the `.3` correction. The `.27` physical request remains limited to G01-04.

Supported credential records contain hashes/verifiers, not plaintext PIN values. Auth-disabled `.3` pre-operation backup preserves those credential records in their existing format (`pinHash` for legacy, `credential` verifier for enhanced records); enabled-mode export removes credential verifier and lockout/session secrets. No backup behavior is changed by G01-04.

## Publication and current gate

Published as a fast-forward to DEV `main` at `a915d7e4614cc14483a22df23844f5571624db20` from `.26` app commit `ded01c1ef12b3957e2a84a8cc81e71f47070dd86`. The hosted review URL is <https://rbcepres.github.io/laba-nice-day-demo-dev/ux-modal-g01-review.html>. Read-only public checks returned HTTP 200 and byte-identical copies of `ux-modal-g01-review.html`, `release-config.js`, `sw.js`, `ux-modal-foundation.css`, `ux-modal-foundation.js`, `index.html`, and `manifest.webmanifest`. The published candidate ID and cache are `.27`; `authenticationEnabled` is false. DEV branding and manifest are unchanged. No Production/Stable files or data were touched.

Automated verification is complete; owner physical acceptance remains pending. G01 is not accepted until G01-04 passes physically; G02 cannot start before that gate. No Stable deployment is authorized. INT-02 remains paused.
