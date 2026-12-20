# Vendored libraries

Kept in the app so the manuals work offline. Downloaded from the npm registry on 2026-12-17; each package's sha512 integrity checked against the registry.

- `pdfjs/`: pdfjs-dist 3.11.174 (Apache-2.0, LICENSE here): `pdf.min.js`, `pdf.worker.min.js`.
- `tesseract/`: on-device text recognition for scanned manuals.
  - tesseract.js 5.1.1 (Apache-2.0): `tesseract.min.js`, `worker.min.js`.
  - tesseract.js-core 5.1.1 (Apache-2.0): `tesseract-core-simd-lstm.js` and `.wasm` (for devices with WebAssembly SIMD), `tesseract-core-lstm.js` and `.wasm` (for devices without it).
  - @tesseract.js-data/eng 1.0.0 (MIT): `eng.traineddata.gz`, the 4.0.0_best_int English model.
- `three/`: three 0.187.0 (MIT, LICENSE here), downloaded from the npm registry on 2026-12-20, sha512 integrity checked against the registry. Used only by the 3D look test page (`3d-test.html`), not by the app, and not in the offline cache.
  - `three.module.js` and `three.core.js` from `build/` (the package ships no minified copies).
  - `OrbitControls.js` from `examples/jsm/controls/`: the spin and pinch-zoom camera.
