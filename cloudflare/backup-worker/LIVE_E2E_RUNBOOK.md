# INT-02 live cloud E2E runbook

Scope: DEV only, synthetic records only. Execute after the Wrangler-first credential path is available. Do not recreate a plaintext API token file. This runbook does not authorize Production, shared DEV app publication before INT-01 finalization, or Stable changes.

## Preconditions

1. Confirm target Worker is `lnd-backup-auth-dev`, D1 is `lnd-backup-auth-dev` / `dac1039c-b4d3-4a8e-91f5-99ee2ce9574f`, and callback/origin are DEV. Confirm Personal-mode OAuth connection is healthy and owner identity matches configuration. Never print secret values or bearer/capability URLs.
2. Confirm the DEV dataset has no active test device or pending test transfer. Record counts and existing LND-managed backup IDs, pin states and retention settings. Do not change retention or delete anything outside the uniquely tagged synthetic test set.
3. Provision two unique test-device identities and isolated browser profiles A and B using the authorized DEV pairing workflow. Keep private keys, one-time codes, recovery phrase and upload session URIs in process memory only. Do not pair a real shop device during these tests.
4. Create a synthetic dataset with deterministic customers, orders, payments, inventory movements/exceptions and at least two IndexedDB media blobs. Record expected schema counts and independent SHA-256 digests. Keep the recovery envelope/passphrase in the isolated test vault/context, never logs.

## Upload and verification (device A)

1. Create the versioned `.lndbackup`, encrypt it, and assert that the bytes uploaded are ciphertext (no synthetic names/record strings/media signatures in the payload).
2. Start the Drive resumable upload through the DEV Worker. Save the upload session URI only in memory. Interrupt after an acknowledged partial chunk; confirm the Worker-owned state and Drive acknowledged range. Resume and finish.
3. Require successful completion, readback/digest verification, and a registered verified backup row. Confirm the owner-visible history lists the file and only non-sensitive metadata. Confirm no plaintext business data or backup bytes are stored in D1/Worker.
4. Attempt to overwrite the registered historical backup and delete/pin it using device credentials. These actions must be denied. Confirm the original Drive ID, bytes and metadata remain unchanged.

## Restore, replacement and revocation (device B)

1. In isolated profile B, initiate owner-authorized replacement. Confirm dataset ID/history are preserved, A becomes revoked, tracked A sessions are canceled, and B cannot upload until restore is confirmed.
2. Try to finish a previously issued A upload session after replacement. It must not create/register a usable backup. The current design returns a single-file Google resumable-session URI to the client; the current Drive v3 guide says to PUT using that URI and gives a one-week expiry, but does not document immediate revocation. If it remains usable, record this as an unresolved revocation gap. The URI cannot list/download/delete backup history; verify that digest checks prevent registration of tampered bytes. Do not claim immediate upload-session revocation.
3. If the URI remains usable, assess Worker-mediated streaming with active-device proof on every chunk as the containment option. Before implementation, verify request-body size limits, streaming memory behavior, free-plan CPU/request quotas, and transfer retry behavior. Keep this within DEV and ciphertext-only. If cost or architecture requirements change, stop for owner review.
4. From B, download the synthetic backup through the Worker, verify ciphertext digest, decrypt with the portable recovery envelope, restore to the isolated profile and compare business records, financial totals, inventory balances/history and each media digest with independent expected values. Check dataset identity is unchanged.
5. Wrong recovery passphrase and a bit-flipped/corrupt archive must fail before restore commit; B's pre-existing synthetic state must remain byte-for-byte unchanged.
6. Replay A's signed requests, request a new upload session, list history, download, pin, delete and attempt a second replacement. All must be denied or follow the explicit owner-authenticated route. Confirm B continues to work.

## Retention, pinning and cleanup

1. Use only uniquely tagged synthetic files in DEV. Exercise default daily/weekly/monthly retention with a deterministic test clock or isolated fixture. Verify current and pinned files are retained and only eligible verified DEV-owned files are removed after a new backup is verified.
2. Attempt retention operations with malformed dataset/environment metadata and unregistered file IDs. Verify fail-closed behavior and no deletion.
3. Verify a pinned file cannot be deleted through device routes; owner-authorized unpin/delete follows the product's confirmations and audit path.
4. Clean up only test-owned D1 rows and test-owned Drive files. Preserve the owner's OAuth connection, production/Stable resources, and all pre-existing files. Re-query counts and record the cleanup result without printing file IDs unnecessarily.

## Isolation and evidence

- Run browser profiles independently and keep each synthetic identity isolated. Verify DEV app origin/storage and production Stable origin/storage do not share sentinels, IndexedDB, worker registrations or cache names.
- Capture test IDs, timestamps, pass/fail, HTTP status classes and SHA-256 digests of synthetic ciphertext only. Redact OAuth tokens, cookies, pairing codes, recovery phrase, upload session URI and API credentials from output/artifacts.
- This E2E supplements, but does not replace, the clean local regression (40 inventory + 33 backup/Worker + 192 Playwright = **265/265**). Tablet-only checks are actual installed-PWA pairing, Android suspend/reopen/offline recovery and physical workflow usability.

## Current blockers

- Wrangler-first non-plaintext credential access is not yet available in this execution environment. Do not recreate the deleted temporary token file.
- INT-01 authentication physical acceptance/finalized canonical baseline is still pending. Do not integrate/publish INT-02 until it is finalized.
