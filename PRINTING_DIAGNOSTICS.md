# Printing diagnostics and controlled transport comparison

## Fold 7 H8 physical result

Owner-provided physical evidence reports a successful native Android Printer Bridge print. The screenshot records **6,079/6,079 bytes acknowledged**, **26 chunks**, **negotiated MTU 240**, and successful GATT write callbacks for every chunk. Record this as a pass for this observed print/transport result only; it does not add unreported device or workflow acceptance.

## Existing instrumentation inspected read-only

The recovered Printer Bridge v0.3.2.3 source already uses monotonic `System.nanoTime()` around a job and each callback wait. It reports bytes, actual MTU/chunk size, completed chunks, total job time, accumulated callback-loop time and average chunk time. Its HTTP log separately reports request/body-read, job, response and total times. The per-write log identifies successful GATT callbacks.

The inspected Bridge source does **not** currently report the requested connection-establishment duration, a per-job connection-reuse flag, first-ack-to-last-ack elapsed time, calculated throughput, or a retained last-five result list. `lastJobTiming` exposes only the most recent job timing; the existing Bridge log has per-callback entries with wall-clock display timestamps. LND's current raster diagnostic records its own send duration and a short in-memory raster history, but does not add those missing Bridge fields.

No runtime diagnostics were added: the owner explicitly prohibited modifying LND Classic and Printer Bridge. Implementing the complete metric set requires changing one of those runtimes or separately authorizing a standalone diagnostic tool. The current request does not authorize the latter. Existing checkpoints and source remain unchanged.

## Controlled Bridge versus LND Web Bluetooth comparison

Here “Bridge” means the Android Printer Bridge `/job` transport; “native” means LND's existing direct Web Bluetooth fallback. This comparison uses LND's existing 32×32 synthetic raster fixture, sends only two tiny test images, and creates no order or payment. A same-payload comparison currently requires Chrome DevTools attached to the exact LND page because the standard native UI does not expose the Bridge benchmark's raw payload for direct Web Bluetooth.

Prerequisites: printer idle, paper loaded, no counter transaction in progress, Bridge v0.3.2.3 installed, LND open on the test device, and an authorized Chrome remote-debugging session attached to that page. Do not change application source, clear data, or change saved print settings for this comparison. If remote debugging is unavailable, defer the exact same-payload comparison rather than substitute different fixtures.

1. In the page's DevTools console, build and hash one payload from the existing Tiny fixture. Keep the same page/context open for both sends:

   ```js
   window.__h8Payload = btConcatBytes(
     new Uint8Array([0x1b, 0x40, 0x1b, 0x61, 0x01]),
     btSolidRaster(32, 32),
     new Uint8Array([10, 10, 10])
   );
   window.__h8Hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', window.__h8Payload))]
     .map(x => x.toString(16).padStart(2, '0')).join('');
   console.log({ bytes: window.__h8Payload.length, sha256: window.__h8Hash });
   ```

2. Confirm the Bridge UI says READY. Send the exact in-memory bytes through Bridge and record the byte count/hash, actual `JOB START`/`JOB TIMING`, MTU/chunk, callback result and HTTP timing:

   ```js
   await bridgeSendJob(window.__h8Payload, { benchmarkLabel: 'H8-tiny-32x32' });
   ```

3. Record the current print-transport setting. In the Bridge app, use its existing **Disconnect** control and wait until it is disconnected. Do not force-stop the service. In LND, select the existing Web Bluetooth transport and use its visible **Connect Bluetooth Printer** control to connect to the same printer. This keeps Bluetooth permission behind the normal user gesture and avoids competing GATT connections.

4. Send the same retained bytes natively and measure the native write call with the browser's monotonic `performance.now()`. Record the same byte count/hash and whether `writeValueWithResponse` is available:

   ```js
   const started = performance.now();
   await btWrite(window.__h8Payload);
   console.log({ bytes: window.__h8Payload.length, sha256: window.__h8Hash,
     nativeWriteMs: +(performance.now() - started).toFixed(2) });
   ```

5. Confirm the two hashes and lengths match. The fixture prints a 32×32 test raster plus feed bytes, approximately one short test strip per transport. Stop after the two sends. Restore the previously selected LND transport, then reconnect Bridge using its normal UI if it is to resume service.

Bridge timing can be compared from its current logs; native timing above is only the full sequential write duration. The current UI does not expose native first/last per-chunk acknowledgment timestamps or a comparable connection-reuse field, so do not claim those submetrics from this procedure. Do not infer confirmed physical image quality or drawer behavior from timing/byte acknowledgments alone.

## Metrics requested for a separately authorized implementation

If runtime changes are later authorized, use monotonic clocks and define the measurements consistently:

- Connection establishment: start of a new connection attempt through READY, including discovery/MTU negotiation; exclude it from a reused connection's job duration and label `connectionReused=true`.
- First-to-last acknowledged write: monotonic time between successful callbacks for the first and final chunks; retain acknowledged chunk count and failure status.
- Total job duration: job acceptance through final successful callback, with Bridge HTTP overhead reported separately.
- Effective throughput: payload bytes divided by total job seconds; state clearly that this is application payload throughput, not BLE link-layer throughput.
- Keep the latest five completed/failed job summaries in a bounded in-memory ring; do not retain payload bytes, customer data, or printer identifiers in the summary.
