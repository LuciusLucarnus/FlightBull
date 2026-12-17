#!/usr/bin/env bash
# Baut app/pc/FlightBull.exe (64-bit Windows, ohne Konsole).
#
# Enthalten sind: Go-Startprogramm, eingebettete Python-3.12-Laufzeit,
# app.py, vision.py, web/ sowie numpy und OpenCV (Windows-Räder).
# Der Build läuft unter Linux; Go erzeugt die Windows-EXE per Cross-Build.
#
# Aufruf (aus app/ oder pc/):
#   bash pc/build_windows_exe.sh
# Benötigt: curl, python3 mit pip, unzip, tar und ein Internetzugang beim
# ersten Lauf. Go und rsrc werden bei Bedarf nach $BUILD geladen.
set -euo pipefail

PC_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$(cd "$PC_DIR/.." && pwd)"
BUILD="${BUILD_DIR:-/tmp/fb-pc-build}"

PY_VERSION="3.12.10"
NUMPY_VERSION="1.26.4"
OPENCV_VERSION="4.10.0.84"
GO_VERSION="${GO_VERSION:-1.27.5}"
RSRC_VERSION="v0.10.2"

WIN_DIR="$BUILD/win"
RT_DIR="$BUILD/runtime"
OUT="$PC_DIR/FlightBull.exe"

mkdir -p "$WIN_DIR"

# --- Go besorgen (nur wenn kein passendes go im PATH ist) -------------------
GO_BIN="${GO_BIN:-}"
if [ -z "$GO_BIN" ]; then
  if command -v go >/dev/null 2>&1; then
    GO_BIN="$(command -v go)"
  else
    if [ ! -x "$BUILD/go/bin/go" ]; then
      echo "Lade Go $GO_VERSION ..."
      curl -fsSL "https://go.dev/dl/go${GO_VERSION}.linux-amd64.tar.gz" -o "$BUILD/go.tar.gz"
      rm -rf "$BUILD/go"
      tar -xzf "$BUILD/go.tar.gz" -C "$BUILD"
    fi
    GO_BIN="$BUILD/go/bin/go"
  fi
fi
export GOPATH="${GOPATH:-$BUILD/gopath}"
export GOCACHE="${GOCACHE:-$BUILD/gocache}"
export PATH="$(dirname "$GO_BIN"):$GOPATH/bin:$PATH"

# --- Python-Einbettung und Windows-Räder laden ------------------------------
EMBED="$WIN_DIR/python-${PY_VERSION}-embed-amd64.zip"
if [ ! -f "$EMBED" ]; then
  echo "Lade Python $PY_VERSION (Windows embeddable) ..."
  curl -fsSL "https://www.python.org/ftp/python/${PY_VERSION}/python-${PY_VERSION}-embed-amd64.zip" -o "$EMBED"
fi
NUMPY_WHL="numpy-${NUMPY_VERSION}-cp312-cp312-win_amd64.whl"
CV_WHL="opencv_python-${OPENCV_VERSION}-cp37-abi3-win_amd64.whl"
if [ ! -f "$WIN_DIR/$NUMPY_WHL" ] || [ ! -f "$WIN_DIR/$CV_WHL" ]; then
  echo "Lade numpy $NUMPY_VERSION und OpenCV $OPENCV_VERSION (Windows) ..."
  python3 -m pip download --only-binary=:all: --platform win_amd64 \
    --python-version 312 --implementation cp --abi cp312 --dest "$WIN_DIR" \
    "numpy==${NUMPY_VERSION}" "opencv-python==${OPENCV_VERSION}"
fi

# --- Laufzeit zusammenstellen ----------------------------------------------
rm -rf "$RT_DIR"
mkdir -p "$RT_DIR/Lib/site-packages"
unzip -q "$EMBED" -d "$RT_DIR"
printf 'python312.zip\n.\nLib\\site-packages\n' > "$RT_DIR/python312._pth"
unzip -q "$WIN_DIR/$NUMPY_WHL" -d "$RT_DIR/Lib/site-packages"
unzip -q "$WIN_DIR/$CV_WHL" -d "$RT_DIR/Lib/site-packages"
# Tests, Typ-Stubs und Cache-Dateien werden nicht gebraucht.
find "$RT_DIR/Lib/site-packages" -type d -name tests -prune -exec rm -rf {} + 2>/dev/null || true
find "$RT_DIR/Lib/site-packages" -type d -name __pycache__ -prune -exec rm -rf {} + 2>/dev/null || true
find "$RT_DIR/Lib/site-packages" -type f \( -name '*.pyi' -o -name 'py.typed' \) -delete
cp "$APP_DIR/app.py" "$APP_DIR/vision.py" "$RT_DIR/"
cp -a "$APP_DIR/web" "$RT_DIR/web"

python3 - "$RT_DIR" "$BUILD/payload.zip" <<'PY'
import os, sys, zipfile
from pathlib import Path
src, out = Path(sys.argv[1]), Path(sys.argv[2])
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for p in sorted(src.rglob("*")):
        if p.is_file():
            z.write(p, p.relative_to(src).as_posix())
print("payload.zip:", round(out.stat().st_size / 1048576, 1), "MB")
PY

# --- Startprogramm (Go) und Ressourcen bauen -------------------------------
BUILD_GO="$BUILD/gobuild"
rm -rf "$BUILD_GO"
mkdir -p "$BUILD_GO"
cp "$PC_DIR/launcher/main.go" "$PC_DIR/launcher/go.mod" "$PC_DIR/launcher/FlightBull.exe.manifest" "$BUILD_GO/"
cp "$APP_DIR/icon.ico" "$BUILD_GO/icon.ico"
cp "$BUILD/payload.zip" "$BUILD_GO/payload.zip"

if ! command -v rsrc >/dev/null 2>&1; then
  echo "Installiere rsrc ..."
  "$GO_BIN" install "github.com/akavel/rsrc@${RSRC_VERSION}"
fi
(
  cd "$BUILD_GO"
  rsrc -arch amd64 -ico icon.ico -manifest FlightBull.exe.manifest -o rsrc_windows_amd64.syso
  GOOS=windows GOARCH=amd64 CGO_ENABLED=0 \
    "$GO_BIN" build -trimpath -ldflags '-H=windowsgui -s -w' -o "$OUT" .
)

echo "Fertig: $OUT"
ls -lh "$OUT"
sha256sum "$OUT" || true
