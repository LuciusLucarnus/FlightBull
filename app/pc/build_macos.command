#!/bin/bash
# Baut pc/FlightBull-macOS-<arm64|intel>.zip mit FlightBull.app (Doppelklick).
#
# UNGEPRÜFT: Dieses Skript wurde nicht auf einem Mac ausgeführt. Es braucht
# einen Mac mit Internetzugang und python3 (Xcode Command Line Tools).
#
# Aufruf: Doppelklick im Finder (öffnet Terminal) oder
#   bash pc/build_macos.command            # host-Architektur (arm64 oder x86_64)
#   FB_ARCH=x86_64 bash pc/build_macos.command   # Intel-Build von Apple Silicon
#   FB_ARCH=arm64  bash pc/build_macos.command   # Apple-Silicon-Build (auch auf Intel)
#
# Enthalten: Go-Startprogramm in FlightBull.app, eingebettete
# Python-3.12-Laufzeit (python-build-standalone), app.py, vision.py, web/,
# numpy und OpenCV (headless). Info.plist mit NSCameraUsageDescription;
# Ad-hoc-Signatur (kein Apple-Entwicklerkonto, keine Notarisierung).
set -euo pipefail

PC_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$(cd "$PC_DIR/.." && pwd)"
BUILD="${BUILD_DIR:-/tmp/fb-pc-macos-build}"
DL="$BUILD/dl"

PY_VERSION="3.12.10"
PBS_TAG="20250409"
NUMPY_VERSION="1.26.4"
OPENCV_VERSION="4.10.0.84"
GO_VERSION="${GO_VERSION:-1.27.5}"
APP_VERSION="4.12"

if [ "$(uname -s)" != "Darwin" ]; then
  echo "Dieses Skript baut die macOS-App und läuft nur auf einem Mac." >&2
  exit 1
fi

HOST_ARCH="$(uname -m)"
ARCH="${FB_ARCH:-$HOST_ARCH}"
case "$ARCH" in
  arm64|aarch64)
    ARCH_NAME="arm64"
    GOARCH="arm64"
    PBS_ARCH="aarch64-apple-darwin"
    WHEEL_PLATFORM="macosx_11_0_arm64"
    MIN_MACOS="11.0"
    ;;
  x86_64|amd64|intel)
    ARCH_NAME="intel"
    GOARCH="amd64"
    PBS_ARCH="x86_64-apple-darwin"
    WHEEL_PLATFORM="macosx_12_0_x86_64"
    MIN_MACOS="12.0"
    ;;
  *)
    echo "Unbekannte Architektur: $ARCH (erlaubt: arm64, x86_64)" >&2
    exit 1
    ;;
esac

mkdir -p "$DL"
export COPYFILE_DISABLE=1

# --- Go besorgen (nur wenn kein passendes go im PATH ist) -------------------
GO_BIN="${GO_BIN:-}"
if [ -z "$GO_BIN" ]; then
  if command -v go >/dev/null 2>&1; then
    GO_BIN="$(command -v go)"
  else
    if [ ! -x "$BUILD/go/bin/go" ]; then
      echo "Lade Go $GO_VERSION (darwin-$GOARCH) ..."
      [ -f "$DL/go.tar.gz" ] || curl -fsSL "https://go.dev/dl/go${GO_VERSION}.darwin-${GOARCH}.tar.gz" -o "$DL/go.tar.gz"
      rm -rf "$BUILD/go"
      tar -xzf "$DL/go.tar.gz" -C "$BUILD"
    fi
    GO_BIN="$BUILD/go/bin/go"
  fi
fi
export GOPATH="${GOPATH:-$BUILD/gopath}"
export GOCACHE="${GOCACHE:-$BUILD/gocache}"

# --- python3 mit pip prüfen --------------------------------------------------
if ! command -v python3 >/dev/null 2>&1; then
  echo "python3 fehlt. Bitte die Xcode Command Line Tools installieren: xcode-select --install" >&2
  exit 1
fi
if ! python3 -m pip --version >/dev/null 2>&1; then
  echo "pip fehlt, versuche python3 -m ensurepip ..."
  python3 -m ensurepip --user >/dev/null 2>&1 || true
fi
if ! python3 -m pip --version >/dev/null 2>&1; then
  echo "pip fehlt. Bitte python3 mit pip installieren (z. B. von python.org)." >&2
  exit 1
fi

# --- Python-Laufzeit und macOS-Räder laden ----------------------------------
PBS_FILE="cpython-${PY_VERSION}+${PBS_TAG}-${PBS_ARCH}-install_only_stripped.tar.gz"
if [ ! -f "$DL/$PBS_FILE" ]; then
  echo "Lade Python $PY_VERSION (python-build-standalone, $PBS_ARCH) ..."
  curl -fsSL "https://github.com/astral-sh/python-build-standalone/releases/download/${PBS_TAG}/cpython-${PY_VERSION}%2B${PBS_TAG}-${PBS_ARCH}-install_only_stripped.tar.gz" -o "$DL/$PBS_FILE"
fi
# pip wählt bei --platform das passende Wheel; Dateinamen können abweichen.
if ! ls "$DL"/numpy-${NUMPY_VERSION}-cp312-cp312-macosx_*.whl >/dev/null 2>&1 \
   || ! ls "$DL"/opencv_python_headless-${OPENCV_VERSION}-*-macosx_*.whl >/dev/null 2>&1; then
  echo "Lade numpy $NUMPY_VERSION und OpenCV $OPENCV_VERSION (headless, macOS $ARCH_NAME) ..."
  python3 -m pip download --only-binary=:all: --platform "$WHEEL_PLATFORM" \
    --python-version 312 --implementation cp --abi cp312 --dest "$DL" \
    "numpy==${NUMPY_VERSION}" "opencv-python-headless==${OPENCV_VERSION}"
fi

# --- Laufzeit zusammenstellen ----------------------------------------------
RT_DIR="$BUILD/runtime"
rm -rf "$RT_DIR" "$BUILD/py"
mkdir -p "$RT_DIR" "$BUILD/py"
tar -xzf "$DL/$PBS_FILE" -C "$BUILD/py"
cp -a "$BUILD/py/python/." "$RT_DIR/"
SITE="$RT_DIR/lib/python3.12/site-packages"
mkdir -p "$SITE"
NUMPY_FILE="$(ls "$DL"/numpy-${NUMPY_VERSION}-cp312-cp312-macosx_*.whl | head -1)"
CV_FILE="$(ls "$DL"/opencv_python_headless-${OPENCV_VERSION}-*-macosx_*.whl | head -1)"
unzip -q "$NUMPY_FILE" -d "$SITE"
unzip -q "$CV_FILE" -d "$SITE"

rm -rf "$RT_DIR/include" "$RT_DIR/share" \
  "$RT_DIR"/lib/tk* "$RT_DIR"/lib/tcl* "$RT_DIR"/lib/Tix* "$RT_DIR"/lib/itcl* \
  "$RT_DIR"/lib/thread* "$RT_DIR"/lib/tdbc* "$RT_DIR"/lib/libtcl* "$RT_DIR"/lib/libtk* \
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

( cd "$RT_DIR" && tar -czf "$BUILD/payload.tar.gz" . )
echo "payload.tar.gz: $(du -h "$BUILD/payload.tar.gz" | cut -f1)"

# --- Startprogramm (Go) bauen ----------------------------------------------
BUILD_GO="$BUILD/gobuild-macos-$ARCH_NAME"
rm -rf "$BUILD_GO"
mkdir -p "$BUILD_GO"
cp "$PC_DIR/launcher/macos/main.go" "$PC_DIR/launcher/go.mod" "$BUILD_GO/"
cp "$BUILD/payload.tar.gz" "$BUILD_GO/payload.tar.gz"
(
  cd "$BUILD_GO"
  GOOS=darwin GOARCH="$GOARCH" CGO_ENABLED=0 \
    "$GO_BIN" build -trimpath -ldflags '-s -w' -o "$BUILD_GO/FlightBull" .
)

# --- FlightBull.app zusammenbauen -------------------------------------------
APP_BUNDLE="$BUILD/FlightBull.app"
rm -rf "$APP_BUNDLE"
mkdir -p "$APP_BUNDLE/Contents/MacOS" "$APP_BUNDLE/Contents/Resources"
cp "$BUILD_GO/FlightBull" "$APP_BUNDLE/Contents/MacOS/FlightBull"
chmod 755 "$APP_BUNDLE/Contents/MacOS/FlightBull"
printf 'APPL????' > "$APP_BUNDLE/Contents/PkgInfo"

ICON_KEY=""
ICON_SRC="$APP_DIR/web/flightbull-app-icon-1024.png"
if [ -f "$ICON_SRC" ] && command -v sips >/dev/null 2>&1 && command -v iconutil >/dev/null 2>&1; then
  ICONSET="$BUILD/FlightBull.iconset"
  rm -rf "$ICONSET"
  mkdir -p "$ICONSET"
  for SZ in 16 32 128 256 512; do
    sips -z "$SZ" "$SZ" "$ICON_SRC" --out "$ICONSET/icon_${SZ}x${SZ}.png" >/dev/null 2>&1 || true
    DBL=$((SZ * 2))
    sips -z "$DBL" "$DBL" "$ICON_SRC" --out "$ICONSET/icon_${SZ}x${SZ}@2x.png" >/dev/null 2>&1 || true
  done
  if iconutil -c icns "$ICONSET" -o "$APP_BUNDLE/Contents/Resources/FlightBull.icns" >/dev/null 2>&1; then
    ICON_KEY='  <key>CFBundleIconFile</key>
  <string>FlightBull.icns</string>'
  fi
fi

cat > "$APP_BUNDLE/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key>
  <string>FlightBull</string>
  <key>CFBundleDisplayName</key>
  <string>FlightBull</string>
  <key>CFBundleIdentifier</key>
  <string>de.dartabend.flightbull.pc</string>
  <key>CFBundleVersion</key>
  <string>${APP_VERSION}</string>
  <key>CFBundleShortVersionString</key>
  <string>${APP_VERSION}</string>
  <key>CFBundleExecutable</key>
  <string>FlightBull</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>LSMinimumSystemVersion</key>
  <string>${MIN_MACOS}</string>
  <key>LSApplicationCategoryType</key>
  <string>public.app-category.games</string>
  <key>NSHighResolutionCapable</key>
  <true/>
  <key>NSCameraUsageDescription</key>
  <string>FlightBull braucht die Kamera für den Live-Scanner am Dartboard.</string>
${ICON_KEY}
</dict>
</plist>
PLIST
plutil -lint "$APP_BUNDLE/Contents/Info.plist" >/dev/null 2>&1 || echo "Hinweis: plutil-Prüfung nicht möglich."

# Ad-hoc-Signatur (kein Entwicklerkonto). Gatekeeper meldet die App trotzdem
# als nicht notarisiert; Nutzer öffnen sie per Rechtsklick > Öffnen.
if command -v codesign >/dev/null 2>&1; then
  codesign --force --deep --sign - "$APP_BUNDLE" >/dev/null 2>&1 || echo "Hinweis: Ad-hoc-Signatur mit codesign fehlgeschlagen."
fi

# --- ZIP packen --------------------------------------------------------------
if [ "$ARCH_NAME" = "arm64" ]; then
  ZIP="$PC_DIR/FlightBull-macOS-arm64.zip"
else
  ZIP="$PC_DIR/FlightBull-macOS-intel.zip"
fi
rm -f "$ZIP"
ditto -c -k --keepParent "$APP_BUNDLE" "$ZIP"

echo "Fertig: $ZIP"
ls -lh "$ZIP"
shasum -a 256 "$ZIP"
