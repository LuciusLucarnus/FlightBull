#!/usr/bin/env bash
# Baut FlightBull.apk und FlightBull.aab ohne Gradle.
#
# Standard (HAERTUNG=1):
#   Web:  Terser minify/mangle -> Schatten-Modul (haertung.py) -> aapt2
#   DEX:  javac -> R8 (shrink, obfuscate, repackage) -> classes.dex
#   APK:  aapt2 -> zipalign -> apksigner
#   AAB:  aapt2 --proto-format -> module.zip -> bundletool build-bundle -> jarsigner
# Ohne Härtung (HAERTUNG=0): unminifizierte Web-Dateien und d8 statt R8.
#
# Werkzeuge: JDK 17, Android build-tools 36.0.0, Android Platform 36, bundletool
# (z. B. 1.18.3), Terser (global oder per npx terser@5). Standardmäßig liegen sie
# unter /tmp/dart-android:
#   $ANDROID_TOOLS/sdk/build-tools/36.0.0
#   $ANDROID_TOOLS/sdk/platforms/android-36/android.jar
#   $ANDROID_TOOLS/bundletool.jar   (oder BUNDLETOOL=/pfad/zu/bundletool.jar)
# ANDROID_TOOLS überschreibt den Basisordner; TERSER=/pfad/zu/terser setzt Terser.
#
# Signatur: Die Signierdaten stehen NICHT im Repo. Gelesen werden
#   KEYSTORE       Pfad zur Keystore-Datei (.jks)
#   KEYSTORE_PASS  Keystore-Passwort
#   KEY_ALIAS      Alias (Standard: dartabend)
#   KEY_PASS       Schlüssel-Passwort (Standard: KEYSTORE_PASS)
# Alternativ eine gitignorierte Datei handy-app/keystore.properties anlegen:
#   storeFile=/pfad/zum/schluessel.jks
#   storePassword=<passwort>
#   keyAlias=dartabend
#   keyPassword=<passwort>
# Umgebungsvariablen haben Vorrang vor der Datei. Ohne gültige Signierdaten
# bricht das Skript mit einer klaren Meldung ab.
set -euo pipefail

HIER="$(cd "$(dirname "$0")" && pwd)"
TOOLS="${ANDROID_TOOLS:-/tmp/dart-android}"
JDK="$TOOLS/jdk"
SDK="${ANDROID_SDK:-$TOOLS/sdk}"
BT="$SDK/build-tools/36.0.0"
PLATTFORM="$SDK/platforms/android-36"
ANDROID_JAR="$PLATTFORM/android.jar"
BUNDLETOOL="${BUNDLETOOL:-$TOOLS/bundletool.jar}"
WEB="$HIER/../web"
BAU="$HIER/build"
ZIEL_APK="$HIER/../FlightBull.apk"
ZIEL_AAB="$HIER/../FlightBull.aab"
HAERTUNG="${HAERTUNG:-1}"
PROPS="$HIER/keystore.properties"

VERSION_NAME="4.18"
VERSION_CODE=38
MIN_SDK=24
TARGET_SDK=36

prop() {
  local datei="$1" schluessel="$2" zeile k v
  [ -f "$datei" ] || return 0
  while IFS= read -r zeile || [ -n "$zeile" ]; do
    zeile="${zeile%$'\r'}"
    case "$zeile" in
      ''|'#'*) continue ;;
    esac
    case "$zeile" in
      *=*) ;;
      *) continue ;;
    esac
    k="${zeile%%=*}"
    v="${zeile#*=}"
    k="${k#"${k%%[![:space:]]*}"}"
    k="${k%"${k##*[![:space:]]}"}"
    v="${v#"${v%%[![:space:]]*}"}"
    v="${v%"${v##*[![:space:]]}"}"
    if [ "$k" = "$schluessel" ]; then
      printf '%s' "$v"
      return 0
    fi
  done < "$datei"
}

wenn_datei_wert="$(prop "$PROPS" storeFile)"
if [ -z "${KEYSTORE:-}" ] && [ -n "$wenn_datei_wert" ]; then
  case "$wenn_datei_wert" in
    /*) KEYSTORE="$wenn_datei_wert" ;;
    *) KEYSTORE="$HIER/$wenn_datei_wert" ;;
  esac
fi
if [ -z "${KEYSTORE_PASS:-}" ]; then
  KEYSTORE_PASS="$(prop "$PROPS" storePassword)"
fi
if [ -z "${KEY_ALIAS:-}" ]; then
  KEY_ALIAS="$(prop "$PROPS" keyAlias)"
fi
KEY_ALIAS="${KEY_ALIAS:-dartabend}"
if [ -z "${KEY_PASS:-}" ]; then
  KEY_PASS="$(prop "$PROPS" keyPassword)"
fi
KEY_PASS="${KEY_PASS:-${KEYSTORE_PASS:-}}"

if [ -z "${KEYSTORE:-}" ]; then
  echo "Fehler: Kein Signierschlüssel konfiguriert." >&2
  echo "Setze KEYSTORE auf den Pfad zur Keystore-Datei (.jks) und KEYSTORE_PASS auf das Passwort," >&2
  echo "optional KEY_ALIAS (Standard: dartabend) und KEY_PASS (Standard: KEYSTORE_PASS)." >&2
  echo "Alternativ eine gitignorierte Datei $PROPS anlegen:" >&2
  echo "  storeFile=/pfad/zum/schluessel.jks" >&2
  echo "  storePassword=<passwort>" >&2
  echo "  keyAlias=dartabend" >&2
  echo "  keyPassword=<passwort>" >&2
  exit 1
fi
if [ ! -f "$KEYSTORE" ]; then
  echo "Fehler: Signierschlüssel nicht gefunden: $KEYSTORE" >&2
  exit 1
fi
if [ -z "${KEYSTORE_PASS:-}" ]; then
  echo "Fehler: KEYSTORE_PASS fehlt (oder storePassword in $PROPS)." >&2
  exit 1
fi
export KEYSTORE_PASS KEY_PASS

for pflicht in "$JDK/bin/javac" "$BT/aapt2" "$BT/d8" "$BT/lib/d8.jar" "$BT/zipalign" "$BT/apksigner" "$ANDROID_JAR" "$BUNDLETOOL"; do
  if [ ! -e "$pflicht" ]; then
    echo "Fehlt: $pflicht" >&2
    if [ "$pflicht" = "$BUNDLETOOL" ]; then
      echo "Bitte bundletool laden (z. B. https://github.com/google/bundletool/releases/download/1.18.3/bundletool-all-1.18.3.jar) und als $BUNDLETOOL ablegen oder BUNDLETOOL setzen." >&2
    else
      echo "Bitte JDK 17, Android build-tools $TARGET_SDK und Platform $TARGET_SDK unter $SDK ablegen oder ANDROID_TOOLS/ANDROID_SDK setzen." >&2
    fi
    exit 1
  fi
done

if [ "$HAERTUNG" = "1" ]; then
  if [ -n "${TERSER:-}" ]; then
    TERSER_CMD=("$TERSER")
  elif command -v terser >/dev/null 2>&1; then
    TERSER_CMD=("$(command -v terser)")
  elif command -v npx >/dev/null 2>&1; then
    TERSER_CMD=(npx --yes terser@5)
  else
    echo "Fehlt: terser (oder npx für npx terser@5). TERSER=/pfad/zu/terser setzen oder HAERTUNG=0 bauen." >&2
    exit 1
  fi
fi

export JAVA_HOME="$JDK"
export PATH="$JDK/bin:$PATH"

echo "1/10 Aufräumen und Web-Dateien kopieren (Härtung: $HAERTUNG)"
rm -rf "$BAU" "$HIER/assets/web"
mkdir -p "$BAU/gen" "$BAU/classes" "$BAU/dex" "$BAU/aab" "$HIER/assets/web/fonts" "$HIER/assets/web/avatars" "$HIER/assets/web/pose/wasm"
cp "$WEB/index.html" "$WEB/logik.js" "$WEB/lokal.js" "$WEB/ui.js" "$WEB/wurf.js" "$WEB/flightbull-app-icon.svg" "$WEB/flightbull-android-foreground.svg" "$WEB/flightbull-mark-white.svg" "$WEB/flightbull-logo-white.svg" "$WEB/flightbull-logo-dark-bg.svg" "$WEB/zuschauer.html" "$WEB/manifest.webmanifest" "$WEB/sw.js" "$HIER/assets/web/"
cp "$WEB/fonts/"*.woff2 "$HIER/assets/web/fonts/"
cp "$WEB/avatars/"*.svg "$HIER/assets/web/avatars/"
cp "$WEB/pose/vision_bundle.mjs" "$WEB/pose/pose_landmarker_lite.task" "$WEB/pose/LICENSE-APACHE-2.0.txt" "$WEB/pose/HINWEIS.txt" "$HIER/assets/web/pose/"
cp "$WEB/pose/wasm/"* "$HIER/assets/web/pose/wasm/"
mkdir -p "$HIER/assets/web/icons"
cp "$WEB/icons/"*.png "$HIER/assets/web/icons/"

PYTHON="${PYTHON:-$HIER/../.venv/bin/python}"
if [ ! -x "$PYTHON" ]; then PYTHON=python3; fi

if [ "$HAERTUNG" = "1" ]; then
  echo "2/10 JavaScript kompakt machen (Terser: minify, mangle, keine Kommentare)"
  for f in logik.js lokal.js ui.js; do
    "${TERSER_CMD[@]}" "$WEB/$f" --compress --mangle --format comments=false -o "$HIER/assets/web/$f"
  done
  echo "3/10 Schatten-Modul und DEX-Schattenklassen erzeugen (haertung.py)"
  "$PYTHON" "$HIER/haertung.py" \
    --web-dir "$HIER/assets/web" \
    --java-out "$BAU/haertung-src" \
    --version "$VERSION_NAME"
  "${TERSER_CMD[@]}" "$HIER/assets/web/runtime.js" --compress --mangle --format comments=false -o "$BAU/runtime.min.js"
  mv "$BAU/runtime.min.js" "$HIER/assets/web/runtime.js"
else
  echo "2/10 JavaScript-Minifizierung übersprungen (HAERTUNG=0)"
  echo "3/10 Schatten-Modul übersprungen (HAERTUNG=0)"
fi

echo "4/10 App-Symbole erzeugen"
"$PYTHON" "$HIER/icon_bauen.py"

echo "5/10 Ressourcen und Manifest verpacken (aapt2)"
"$BT/aapt2" compile --dir "$HIER/res" -o "$BAU/res.zip"
# Proto-Format für das App Bundle; erzeugt auch die R.java für den Java-Quelltext.
"$BT/aapt2" link \
  --proto-format \
  -o "$BAU/aab/base.zip" \
  -I "$ANDROID_JAR" \
  --manifest "$HIER/AndroidManifest.xml" \
  -R "$BAU/res.zip" \
  --auto-add-overlay \
  -A "$HIER/assets" \
  --java "$BAU/gen" \
  --min-sdk-version "$MIN_SDK" \
  --target-sdk-version "$TARGET_SDK" \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME"
# Binäres Format für die APK.
"$BT/aapt2" link \
  -o "$BAU/base.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$HIER/AndroidManifest.xml" \
  -R "$BAU/res.zip" \
  --auto-add-overlay \
  -A "$HIER/assets" \
  --min-sdk-version "$MIN_SDK" \
  --target-sdk-version "$TARGET_SDK" \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME"

echo "6/10 Java-Quelltext übersetzen (javac)"
if [ "$HAERTUNG" = "1" ]; then
  find "$HIER/src" "$BAU/gen" "$BAU/haertung-src" -name '*.java' > "$BAU/quellen.txt"
else
  find "$HIER/src" "$BAU/gen" -name '*.java' > "$BAU/quellen.txt"
fi
if [ "$HAERTUNG" = "1" ]; then
  # -g:none entfernt LineNumberTable, LocalVariableTable und SourceFile schon in den .class-Dateien.
  "$JDK/bin/javac" -encoding UTF-8 -source 8 -target 8 -Xlint:-options -g:none \
    -bootclasspath "$ANDROID_JAR" -classpath "$ANDROID_JAR" \
    -d "$BAU/classes" @"$BAU/quellen.txt"
else
  "$JDK/bin/javac" -encoding UTF-8 -source 8 -target 8 -Xlint:-options \
    -bootclasspath "$ANDROID_JAR" -classpath "$ANDROID_JAR" \
    -d "$BAU/classes" @"$BAU/quellen.txt"
fi

echo "7/10 Dex-Datei bauen"
find "$BAU/classes" -name '*.class' > "$BAU/klassen.txt"
if [ "$HAERTUNG" = "1" ]; then
  # R8: ungenutzten Code entfernen, Klassennamen umbenennen, Debug-Infos streichen.
  "$JDK/bin/java" -cp "$BT/lib/d8.jar" com.android.tools.r8.R8 \
    --release \
    --lib "$ANDROID_JAR" \
    --min-api "$MIN_SDK" \
    --output "$BAU/dex" \
    --pg-conf "$HIER/proguard-rules.pro" \
    --pg-map-output "$BAU/mapping.txt" \
    @"$BAU/klassen.txt"
else
  "$BT/d8" --lib "$ANDROID_JAR" --min-api "$MIN_SDK" --output "$BAU/dex" @"$BAU/klassen.txt"
fi

echo "8/10 APK zusammensetzen und ausrichten"
cp "$BAU/base.apk" "$BAU/ungesichert.apk"
(cd "$BAU/dex" && zip -q -j "$BAU/ungesichert.apk" classes.dex)
"$BT/zipalign" -f -p 4 "$BAU/ungesichert.apk" "$BAU/ausgerichtet.apk"

echo "9/10 APK signieren (apksigner)"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASS --key-pass env:KEY_PASS \
  --ks-key-alias "$KEY_ALIAS" --out "$ZIEL_APK" "$BAU/ausgerichtet.apk"
"$BT/apksigner" verify "$ZIEL_APK"

echo "10/10 App Bundle bauen und signieren (bundletool, jarsigner)"
# bundletool erwartet das Modul-Zip mit manifest/AndroidManifest.xml, resources.pb, res/, assets/, dex/.
mkdir -p "$BAU/aab/entpackt" "$BAU/aab/modul/manifest" "$BAU/aab/modul/dex"
(cd "$BAU/aab/entpackt" && unzip -q "$BAU/aab/base.zip")
mv "$BAU/aab/entpackt/AndroidManifest.xml" "$BAU/aab/modul/manifest/AndroidManifest.xml"
cp "$BAU/aab/entpackt/resources.pb" "$BAU/aab/modul/"
cp -R "$BAU/aab/entpackt/res" "$BAU/aab/entpackt/assets" "$BAU/aab/modul/"
cp "$BAU/dex/classes.dex" "$BAU/aab/modul/dex/classes.dex"
(cd "$BAU/aab/modul" && zip -q -r -X "$BAU/aab/modul.zip" .)
"$JDK/bin/java" -jar "$BUNDLETOOL" build-bundle \
  --modules="$BAU/aab/modul.zip" \
  --output="$ZIEL_AAB" \
  --overwrite
"$JDK/bin/jarsigner" -keystore "$KEYSTORE" -storepass:env KEYSTORE_PASS -keypass:env KEY_PASS \
  -sigalg SHA256withRSA -digestalg SHA-256 "$ZIEL_AAB" "$KEY_ALIAS"
"$JDK/bin/jarsigner" -verify "$ZIEL_AAB" >/dev/null
"$JDK/bin/java" -jar "$BUNDLETOOL" validate --bundle="$ZIEL_AAB" >/dev/null

echo "Fertig: $ZIEL_APK"
echo "Fertig: $ZIEL_AAB"
ls -lh "$ZIEL_APK" "$ZIEL_AAB"
