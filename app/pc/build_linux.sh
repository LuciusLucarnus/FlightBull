#!/usr/bin/env bash
# Baut pc/FlightBull-linux-x86_64.tar.gz (64-bit Linux, ohne Terminal).
#
# Enthalten sind: Go-Startprogramm, eingebettete Python-3.12-Laufzeit
# (python-build-standalone), app.py, vision.py, web/ sowie numpy und
# OpenCV (headless, Linux-Räder). Der Build läuft unter Linux.
#
# Aufruf (aus app/ oder pc/):
#   bash pc/build_linux.sh
# Benötigt: curl, python3 mit pip, unzip, tar, gzip und Internetzugang beim
# ersten Lauf. Go und die Laufzeit werden bei Bedarf nach $BUILD geladen.
set -euo pipefail

PC_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$(cd "$PC_DIR/.." && pwd)"
BUILD="${BUILD_DIR:-/tmp/fb-pc-linux-build}"
DL="$BUILD/dl"

PY_VERSION="3.12.10"
PBS_TAG="20250409"
NUMPY_VERSION="1.26.4"
OPENCV_VERSION="4.10.0.84"
GO_VERSION="${GO_VERSION:-1.27.5}"

PBS_ARCH="x86_64-unknown-linux-gnu"
PBS_FILE="cpython-${PY_VERSION}+${PBS_TAG}-${PBS_ARCH}-install_only_stripped.tar.gz"
PKG_NAME="FlightBull-linux-x86_64"
RT_DIR="$BUILD/runtime"
PKG_DIR="$BUILD/pkg/$PKG_NAME"
OUT="$PC_DIR/$PKG_NAME.tar.gz"

mkdir -p "$DL"

# --- Go besorgen (nur wenn kein passendes go im PATH ist) -------------------
GO_BIN="${GO_BIN:-}"
if [ -z "$GO_BIN" ]; then
  if command -v go >/dev/null 2>&1; then
    GO_BIN="$(command -v go)"
  else
    if [ ! -x "$BUILD/go/bin/go" ]; then
      echo "Lade Go $GO_VERSION ..."
      [ -f "$DL/go.tar.gz" ] || curl -fsSL "https://go.dev/dl/go${GO_VERSION}.linux-amd64.tar.gz" -o "$DL/go.tar.gz"
      rm -rf "$BUILD/go"
      tar -xzf "$DL/go.tar.gz" -C "$BUILD"
    fi
    GO_BIN="$BUILD/go/bin/go"
  fi
fi
export GOPATH="${GOPATH:-$BUILD/gopath}"
export GOCACHE="${GOCACHE:-$BUILD/gocache}"

# --- Python-Laufzeit und Linux-Räder laden ----------------------------------
if [ ! -f "$DL/$PBS_FILE" ]; then
  echo "Lade Python $PY_VERSION (python-build-standalone) ..."
  curl -fsSL "https://github.com/astral-sh/python-build-standalone/releases/download/${PBS_TAG}/cpython-${PY_VERSION}%2B${PBS_TAG}-${PBS_ARCH}-install_only_stripped.tar.gz" -o "$DL/$PBS_FILE"
fi
if ! ls "$DL"/numpy-${NUMPY_VERSION}-cp312-cp312-manylinux_*x86_64.whl >/dev/null 2>&1 \
   || ! ls "$DL"/opencv_python_headless-${OPENCV_VERSION}-*-manylinux_*x86_64.whl >/dev/null 2>&1; then
  echo "Lade numpy $NUMPY_VERSION und OpenCV $OPENCV_VERSION (headless, Linux) ..."
  python3 -m pip download --only-binary=:all: --platform manylinux_2_17_x86_64 \
    --python-version 312 --implementation cp --abi cp312 --dest "$DL" \
    "numpy==${NUMPY_VERSION}" "opencv-python-headless==${OPENCV_VERSION}"
fi

# --- Laufzeit zusammenstellen ----------------------------------------------
rm -rf "$RT_DIR" "$BUILD/py"
mkdir -p "$RT_DIR" "$BUILD/py"
tar -xzf "$DL/$PBS_FILE" -C "$BUILD/py"
cp -a "$BUILD/py/python/." "$RT_DIR/"
SITE="$RT_DIR/lib/python3.12/site-packages"
mkdir -p "$SITE"
unzip -q "$DL"/numpy-${NUMPY_VERSION}-cp312-cp312-manylinux_*x86_64.whl -d "$SITE"
unzip -q "$DL"/opencv_python_headless-${OPENCV_VERSION}-*-manylinux_*x86_64.whl -d "$SITE"

# Nicht gebrauchte Teile entfernen (kleineres Paket, schnelleres Entpacken).
rm -rf "$RT_DIR/include" "$RT_DIR/share" \
  "$RT_DIR/lib/tk8.6" "$RT_DIR/lib/tcl8.6" "$RT_DIR/lib/tcl8" \
  "$RT_DIR"/lib/Tix* "$RT_DIR"/lib/itcl* "$RT_DIR"/lib/thread* "$RT_DIR"/lib/tdbc* \
  "$RT_DIR"/lib/libtcl* "$RT_DIR"/lib/libtk* \
  "$RT_DIR/lib/python3.12/test" "$RT_DIR/lib/python3.12/idlelib" \
  "$RT_DIR/lib/python3.12/ensurepip" "$RT_DIR/lib/python3.12/tkinter" \
  "$RT_DIR/lib/python3.12/turtledemo" "$RT_DIR/lib/python3.12/lib2to3" \
  "$RT_DIR/bin/idle3"* "$RT_DIR/bin/2to3"* "$RT_DIR/bin/pydoc3"* "$RT_DIR/bin/pip"* \
  "$RT_DIR/bin/python3.12-config"
find "$SITE" -maxdepth 1 -name 'pip*' -exec rm -rf {} + 2>/dev/null || true
find "$RT_DIR" -type d -name __pycache__ -prune -exec rm -rf {} + 2>/dev/null || true
find "$SITE" -type d \( -name tests -o -name test \) -prune -exec rm -rf {} + 2>/dev/null || true
find "$SITE" -type f \( -name '*.pyi' -o -name 'py.typed' \) -delete 2>/dev/null || true

cp "$APP_DIR/app.py" "$APP_DIR/vision.py" "$RT_DIR/"
cp -a "$APP_DIR/web" "$RT_DIR/web"

( cd "$RT_DIR" && tar --sort=name --owner=0 --group=0 --numeric-owner -cf - . ) | gzip -9 -n > "$BUILD/payload.tar.gz"
echo "payload.tar.gz: $(du -h "$BUILD/payload.tar.gz" | cut -f1)"

# --- Startprogramm (Go) bauen ----------------------------------------------
BUILD_GO="$BUILD/gobuild-linux"
rm -rf "$BUILD_GO" "$PKG_DIR"
mkdir -p "$BUILD_GO" "$PKG_DIR"
cp "$PC_DIR/launcher/linux/main.go" "$PC_DIR/launcher/go.mod" "$BUILD_GO/"
cp "$BUILD/payload.tar.gz" "$BUILD_GO/payload.tar.gz"
(
  cd "$BUILD_GO"
  GOOS=linux GOARCH=amd64 CGO_ENABLED=0 \
    "$GO_BIN" build -trimpath -ldflags '-s -w' -o "$PKG_DIR/FlightBull" .
)
chmod 755 "$PKG_DIR/FlightBull"

cat > "$PKG_DIR/FlightBull.sh" <<'SH'
#!/bin/sh
# FlightBull starten (auch per Doppelklick, falls das Dateimanager-Programm
# "Ausführen" erlaubt). Der lokale Server startet ohne Terminalfenster.
cd "$(dirname "$0")" || exit 1
exec ./FlightBull "$@"
SH
chmod 755 "$PKG_DIR/FlightBull.sh"

cat > "$PKG_DIR/FlightBull.desktop" <<'DESKTOP'
[Desktop Entry]
Type=Application
Name=FlightBull
Comment=Darts spielen mit lokalem Server (Port 3012)
Exec=sh -c "cd \"\$(dirname \"\$1\")\" && exec ./FlightBull" sh %k
Terminal=false
Categories=Game;SportsGame;
Icon=applications-games
DESKTOP
chmod 755 "$PKG_DIR/FlightBull.desktop"

# --- Paket packen ------------------------------------------------------------
tar -C "$BUILD/pkg" --sort=name --owner=0 --group=0 --numeric-owner -cf - "$PKG_NAME" | gzip -9 -n > "$OUT"

echo "Fertig: $OUT"
ls -lh "$OUT"
sha256sum "$OUT"
