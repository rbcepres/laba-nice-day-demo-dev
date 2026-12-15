# LND .21 final acceptance regression

- Result: 90/90 passed; 0 unexpected, 0 skipped, 0 flaky.
- Duration: 70.2 seconds.
- One headless Chromium worker; synthetic data; isolated test contexts; dedicated local port 4174.
- Full retained 68-test suite plus 22 M4 checks.
- Responsive Basic Inventory screenshots: 1097×634, 1097×450 and 390×844.
- Includes Sales Recorder and Basic Order Management confirmation triggers, tracked stage-start with and without machine assignment, and duplicate prevention across operational-setting changes.

Preliminary run: 89/90 passed, with one timeout because the test selected a custom category before the modal's asynchronous change handler was attached. The test now waits for handler readiness; the focused rerun passed 1/1 and the final full run passed 90/90. Diagnostic evidence is in `failed-run-before-test-wait-fix/`.

Automated evidence only; owner physical acceptance remains pending.
