# Cross-project printing reference

Fold 7 H8 native Android printing and runtime diagnostics belong to the separate `lnd-hybrid-lab` project. The owner reports that implementation is complete at checkpoint `5e58cf6` and that its physical H8 print passed with a 6,079-byte payload, 26 chunks, negotiated MTU 240, and successful acknowledged GATT writes.

This is a cross-project reference only. It is **not** acceptance evidence for LND Classic, Printer Bridge v0.3.2.3, or LND's direct Web Bluetooth fallback. Web Bluetooth is a browser transport and is not the native Android transport evaluated by Hybrid Lab.

No printing diagnostics are authorized for LND Classic, Printer Bridge, or a separate diagnostic tool. The Bridge-versus-native performance comparison is deferred. Do not copy Hybrid Lab implementation or acceptance status into LND Classic records beyond this project-boundary reference.
