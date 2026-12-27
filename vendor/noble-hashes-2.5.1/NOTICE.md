# Vendored SHA-256 source

The JavaScript modules in this directory are copied from `@noble/hashes` 2.5.1, published at <https://www.npmjs.com/package/%40noble/hashes> and maintained at <https://github.com/paulmillr/noble-hashes>.

Only `sha2.js`, `_md.js`, `_u64.js`, and `utils.js` are included. The MIT license is in `LICENSE`. The project also pins the source package in the root lockfile for reproducible provenance. The package states that Cure53 audited version 1.0.0; that does not establish that version 2.5.1 was independently audited. LND uses only the incremental standard SHA-256 path and verifies it against Web Crypto in regression tests.
