Vendored, pinned third-party code (served from this site, no CDN):
- mediabunny.min.mjs: mediabunny 1.62.0 (MPL-2.0), dist/bundles/mediabunny.min.mjs
- mediabunny-aac-encoder.min.mjs: @mediabunny/aac-encoder 1.62.0 (MPL-2.0), import path rewritten to ./mediabunny.min.mjs
- three-r128.min.js: three.js r128 (MIT), from cdnjs; same file as the SRI hash in index.html and app.html
- fonts/: Big Shoulders Display, Instrument Sans, Martian Mono from Google Fonts (SIL Open Font License 1.1), Latin and Latin Extended subsets
- pyodide-0.27.7/: not committed. `scripts/fetch-engine.sh` downloads Pyodide 0.27.7 (MPL-2.0) with numpy, scipy and OpenBLAS at build time and checks each file's SHA-256
