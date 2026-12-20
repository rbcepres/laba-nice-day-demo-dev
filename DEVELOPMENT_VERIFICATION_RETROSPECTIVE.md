# LND pricing reconstruction and browser verification retrospective

All timestamps below are UTC on December 20, 2026. Sources are the LND session timeline, Git commit timestamps and the private persistent Playwright reports.

| Milestone | Timestamp | Measured elapsed time |
| --- | --- | --- |
| Original pricing worktree created | 08:32:19.043 | Start |
| First recorded edit | 08:38:07.532 | 5m 48.489s from worktree creation |
| Original implementation checkpoint, 38e9ab7 | 09:25:26.677 | 53m 07.634s from worktree creation |
| Original final checkpoint, 99a773d | 12:33:23.622 | 241m 04.579s from worktree creation, browser acceptance still open |
| Reconstruction authorized | 12:52:55.426 | Start of reconstruction after initial recovery investigation |
| Replayed source committed, 0b9ed3c | 12:56:04 | 3m 08.574s from authorization |
| Successful 198-test browser suite completed | 13:07:32.880 | 4m 16.230s for that suite |
| Live DEV verification completed | 13:09:45.019 | 16m 49.593s from authorization |
| Deployment handover committed, 80470e9 | 13:10:06 | 17m 10.574s from authorization |

These windows cover different work. The reconstruction reused recorded implementation edits and an established test suite. Eleven intermediate file hashes matched recorded blobs. Exact original feature commits and raw pre-restart test artifacts were unavailable.

Active engineering time was not instrumented. The first recorded edit through the original implementation checkpoint spans 47m 19.145s of elapsed time, including inspection and command execution. The reconstructed Playwright reports measure 10m 07.519s of aggregate test execution across attempts, including the supplemental media test. Engineering overlapped some test runs, so the difference from elapsed time is not a reliable measure of active work.

The owner hosted three original runs. Their combined reported test runtime was approximately 2m 22s. The three handoff-to-feedback intervals were 23m 50.512s, 8m 19.698s and 9m 04.726s. Together they were 41m 14.936s of turnaround, including availability and reporting. Owner hands-on time was not logged. Reconstruction required zero owner-run SSH commands.

## Execution findings

Codex invoked the managed runner through scoped host execution. Playwright and the local server shared the permitted context with installed headless Chrome. Each Playwright stage owned a private profile and dynamic loopback CDP port. Startup took 261–515 ms. Playwright used one worker and fresh contexts. The successful path avoided the old external endpoint on port 19437. Its intermittent reachability was not repaired or retested. Earlier traces showed separate screenshot and page-creation stalls, so the successful managed path does not establish a single cause for every earlier failure.

Fresh reconstruction evidence passed 7/7 focused browser checks, 46/46 Node checks, 198/198 full Playwright checks and a supplemental merchant QR upgrade and rollback check. The published application matched the tested source. GitHub Pages build 1485306281 served DEV .18 from release `1bdfe9074921e9558de31b4e848a470e76be8034`. Live assets, service-worker control and cache, offline reload and synthetic second-origin isolation passed. Physical acceptance remains open.

## Reusable recommendations for other projects

1. Verify that both the checkout and Git object store are persistent. Use a remote ref only after verifying visibility and deployment triggers. Restore a separate copy to prove it works and archive untracked evidence independently.
2. Keep an existing pinned, healthy browser fixture where it works. If managed installed Chrome is needed, start the browser and test harness in the same permitted context. Use a task-owned profile, loopback, bounded startup, and ownership-verified cleanup.
3. Run smoke and focused tests before full regression. Record source SHA, fixture, dates, test results, traces and screenshots under separate stages. Keep screenshot collection from obscuring smoke results and classify failures by the last recorded operation.
4. Restrict raw session material to private storage. Encrypt approved off-device copies and verify an independent restore. Track human handoff time separately from browser runtime and active engineering time.

These recommendations are recorded for reuse. They do not change any other project.
