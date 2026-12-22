#!/usr/bin/env bash
# Download the pinned Python engine (Pyodide + numpy + scipy) into web/vendor/,
# so the site serves it itself and the page never connects to a CDN.
# Every file is checked against a SHA-256 below; a mismatch stops the build.
# Runs as part of the Vercel build (vercel.json) and once before local testing.
set -euo pipefail
VER=0.27.7
SRC="https://cdn.jsdelivr.net/pyodide/v$VER/full"
DEST="$(cd "$(dirname "$0")/.." && pwd)/web/vendor/pyodide-$VER"
FILES=(
  "pyodide.js b4cb23a53aba19c221659b9fb40a2f18281d685691dc06647fb0afd0681baf98"
  "pyodide.asm.js 6b4c90de5b7172873f04f21884d0e9d2274e305fe32116558fe3e4fbe3618d51"
  "pyodide.asm.wasm a50dd1843f805a0b7c45b61037ee0d7b26dfe85efe0e18ef95a34ad24e401f5f"
  "python_stdlib.zip 16611534726e5d8ac2bd8f926410b2dcb8d6f49aa24913463533b457a2115c16"
  "pyodide-lock.json 9c45b916001a750f4102fc287494f3eab215909c7535c626a20db80fd6333e2c"
  "numpy-2.0.2-cp312-cp312-pyodide_2024_0_wasm32.whl ebb61241d962b98b21597d7ce43b67668a6d5bab3acec4fbe958657320d7cd08"
  "scipy-1.14.1-cp312-cp312-pyodide_2024_0_wasm32.whl 997c50a61564a8ce6a56ea98a42e7f4427e5eb98475a73233e83df6a184f415c"
  "openblas-0.3.26.zip 787ea9a8a5cd160204388d03324b3b7ce5c9aea14b5680cec987f837e76c5198"
)
mkdir -p "$DEST"
sha() { if command -v sha256sum >/dev/null; then sha256sum "$1" | cut -d' ' -f1; else shasum -a 256 "$1" | cut -d' ' -f1; fi; }
for entry in "${FILES[@]}"; do
  name=${entry% *}; want=${entry#* }
  f="$DEST/$name"
  if [ ! -f "$f" ] || [ "$(sha "$f")" != "$want" ]; then
    curl -sfL --retry 3 -o "$f.part" "$SRC/$name"
    got=$(sha "$f.part")
    if [ "$got" != "$want" ]; then echo "SHA-256 mismatch for $name: $got" >&2; rm -f "$f.part"; exit 1; fi
    mv "$f.part" "$f"
  fi
done
echo "engine ready in web/vendor/pyodide-$VER"
