# FlightBull – Handoff (Stand: Version 4.1, Runde 4.1)

## Runde 4.1 – Design-Politur (Version 4.1, versionCode 24)

- **Nur Oberfläche, keine Funktion entfernt:** alle 7 Reiter, alle Logikpfade, Logo-SVGs byte-identisch, Safe-Areas aus 3.3 unverändert, keine Ads, keine neuen Abhängigkeiten, alles unter `app/`.
- **Version 4.1 / `versionCode 24`** in App, Web-App, Server und Build (`app.py`, `web/ui.js`, `web/lokal.js`, `web/index.html`-Fallback, `handy-app/bauen.sh`). Paket `de.dartabend.app`, `minSdk 24`, `targetSdk 36` unverändert.
- **Eigener CSS-Block `flightbull-4-1`** in `web/index.html` direkt nach `/* @@4-0-END@@ */`; punktuelle Helfer in `web/ui.js` (`haptik`, `fbAnsichtRein`, `fbTabellenAnpassen`, `fbWertSnap`, `VERSION = "4.1"`). Nichts aus 4.0 überschrieben, nichts entfernt.
- **Hierarchie und Ruhe:** Startseite mit entboxten Modus-Kacheln (Icon ohne Kasten), Fortschritt klar in zwei Spalten plus eigene Wochenliga-Zeile, Daily Checkout einspaltig mit „Spielen →“ in eigener Zeile. Setup kompakter (Seitenhöhe 5311 → 4903 px), ruhige weiße Schalter statt roter Flächen, Bot-Box entboxt. Im Spiel: aktive Karte markiert „am Zug“ dezent in Rot statt roter Kante, Hauptzahl rechts oben groß (76 px), Finish-Zeile, Ansage und Korrektur entboxt, „Aufnahme korrigieren“ als unterstrichener Link mit Erklärung, einfache Pad-Tasten zeigen nur eine Zahl, Leg-Punkte nur bei mehreren Legs. Verlauf mit 2-Spalten-Filter und vollem Ergebnis-Feld. Statistik mit größeren KPI (≥ 13 px), ruhigeren Karten und breiten Tabellen (≥ 6 Spalten) als lesbare Karten mit Zeilenbezeichnung statt seitlichem Abschneiden; „Spiele im Filter“ mit vollem Datum. Coach-Aktionen auf einer Linie, Pro-Badges als Outline. Botkarten als ruhige Liste mit 2×2-Filter, gesperrte Karten ohne leere Werte, Rot nur auf freien Karten. Rekord-Deltas als Outline, Turnier kompakter.
- **Typografie und Farbe:** gesperrte Mini-Großbuchstaben-Labels abgeschafft (Labels 14 px normal), Fließtext ab 16 px, nichts unter 13 px; Schwarz/Weiß/Rot mit Rot sparsam (< ca. 10 %): Zug-Ende, Bust, „Nicht gelöst“ und Wrapped-Motto jetzt dunkel statt roter Vollfläche, Zug-Ende mit weißem WEITER-Balken und rotem 4-Sekunden-Ring; Großanzeige mit aktivem Chip in Weiß; Dartboard weiter in offiziellen Farben.
- **Bewegung und Feedback:** sanfte, unterbrechbare Ansichts-Übergänge (Tab-/Moduswechsel), Zahlen-Tick bei Score-Änderungen, Dialoge als Bottom-Sheet von unten (≤ 639 px, Griff, max. 88 % Höhe, innen scrollbar, Fokus startet oben) bzw. zentriert ab 640 px, Zug-Ende- und Wrapped-Folien mit Richtung; klare Fokus- und Druckzustände; kurze Haptik per `navigator.vibrate` (Wurf, Daneben, Undo, Zugende) wo Android es hergibt; `prefers-reduced-motion: reduce` schaltet alle Animationen/Übergänge ab.
- **Zustände:** Leer-, Lade- und Fehlerzustände sowie Toasts überarbeitet, Trefferflächen weiter mindestens 48 px.
- **Prüfung 390/360 px (Playwright):** alle 96 Galerie-Seiten `small=0 targets=0 overflow=0 clipped=0 errors=0`; 7 Store-Motive mit 360 × 640 @3x, `errors=0`; zusätzlich 18 Kernseiten (Start, Setup, Spiel, Verlauf, Statistik, Coach, Botkarten, Dialoge, Zug-Ende, Wrapped, Großanzeige, Turnier, Ich, Erklärung, Wetten) bei 390 und 360 px ohne Befund. Visuell geprüft: Start/Spiel 390/360, Setup, Verlauf, Wochenliga-Sheet, Wrapped-Motto, Zug-Ende/-Bust, Botkarten, Coach, Wetten, Großanzeige, Turnier, Ich, Erklärung, Statistik-Detailkarten, alle 7 Store-Motive und `feature-grafik.png`.
- **Assets:** 96 Screenshots in `designs/flightbull/` neu (`live-host.png` und `zuschauer-tv.png` aus 1280 × 800 auf 488 × 305 skaliert), `designs/index.html` mit 97 Seiten neu (Beschreibungen auf 4.1, Link zur Vergleichsseite); `designs/vergleich-4-1/` mit 8 PNG (Start und Spiel je 390/360 px, vorher 4.0 / nachher 4.1) und `index.html`; 7 Store-Screenshots (`store/screenshots/01-start.png` … `07-wrapped.png`, 1080 × 1920) und `store/feature-grafik.png` (1024 × 500) neu. Größen: 167.472 / 134.633 / 283.857 / 195.419 / 171.923 / 158.428 / 79.552 B bzw. 28.707 B. `logo.png` unverändert.
- **Tests:** `test_logik.cjs` 154, `test_lokal.cjs` 7, `test_live.py` 11, `test_vision.py` 7, `scorer/test_scorer.py` 17, `scorer/test_client.py` 21, `scorer/dienst.py --selftest` OK; `node --check web/ui.js web/lokal.js` OK.
- **Pakete:** `FlightBull.apk` 432.929 B, SHA-256 `a559f8f5a8067d572b5a1a0656261be7c23cdf884438d0ccf085adab35d9b194` (`aapt2`: `de.dartabend.app`, vc24, vName 4.1, minSdk 24, targetSdk 36; `apksigner verify` + `--print-certs`); `FlightBull.apk.idsig` 5.554 B, SHA-256 `f4b612e1f71fa23e8f930e41f0a8cebd9dfe8e44e796448dc45d8c54dadbd05e`; `FlightBull.aab` 426.501 B, SHA-256 `ff6a85a6ee1cc186bf3f010e46838635e890205834810b349b0ac2175b357173` (`bundletool dump manifest`: vc24, 4.1, minSdk 24, targetSdk 36; `jarsigner -verify`: „jar verified“). Signiert mit dem alten Schlüssel, Zertifikat SHA-256 `ba698b5989e75bcbfceb88d5ae237c44c52a7a274381a31b2faf83ba27d1ea0d`; temporärer Keystore danach gelöscht, kein Schlüssel/Passwort im Repo. Nichts veröffentlicht, nichts bezahlt.
- **Nicht auf echtem Gerät geprüft:** Haptik (`navigator.vibrate` im WebView), echtes Sheet-Gefühl/Wischverhalten, Übergänge und Zahlen-Tick auf Android (hier nur Headless-Browser mit reduzierter Bewegung/ohne Vibrations-Hardware); Emulator/Handy steht aus.


## Runde 4.0 – Ruhigeres Design und größere Bedienung (Version 4.0, versionCode 23)

- **Version 4.0 / `versionCode 23`** in App, Web-App, Server und Build (`app.py`, `web/ui.js`, `web/lokal.js`, `handy-app/bauen.sh`). Paket `de.dartabend.app`, `minSdk 24`, `targetSdk 36`, unverändert.
- **Lesbarkeit und Tippflächen:** Fließtext ab 16 px, nichts unter 13 px, keine winzigen gesperrten Großbuchstaben-Labels; große Zahlen bleiben kondensiert. Knöpfe, Zeilen und Tab-Leiste sind mindestens 48 px hoch (Tab-Leiste 64 px). Alle 7 Reiter bleiben.
- **Startbildschirm:** klares Hauptziel „Spiel starten“ mit vier großen Modus-Kacheln (X01, Cricket, Training, Gruppenspiele), „Weitere Modi“ (Online, Bots & Karten), Fortschritt als eine ruhige Karte, Daily Checkout, Wrapped und dezenter Kamera-Scorer-Link. Keine Funktion entfernt.
- **Alle Bildschirme:** ruhigere Abschnitte, normale Überschriften, mehr Abstand, flache Karten mit dünnen Rahmen, Schwarz/Weiß/Rot mit Rot unter ca. 10 %, offizielle Dartboard-Farben auf der Heatmap, Safe-Areas aus 3.3, keine Ads. Logo-SVGs byte-identisch.
- **Prüfung 390/360 px:** 96 Galerie-Seiten und 7 Store-Motive bei 390 px bzw. 360 px: `small=0 targets=0 overflow=0 clipped=0 errors=0`; 0 Konsolenfehler. Zusätzlich Kopfzeile für 360 px einzeilig, Dialog-Knöpfe nicht mehr gestreckt, Wettverlauf mobil zweizeilig.
- **Assets:** 96 Screenshots in `designs/flightbull/` neu (plus `logo.png` unverändert = 97), `designs/index.html` neu mit 97 Seiten; 7 Store-Screenshots (`store/screenshots/01-start.png` … `07-wrapped.png`, 1080 × 1920) und `store/feature-grafik.png` (1024 × 500) neu; Größen: 160.365 / 124.311 / 284.582 / 187.556 / 172.437 / 161.391 / 76.019 B bzw. 28.942 B.
- **Tests:** `test_logik.cjs` 154, `test_lokal.cjs` 7, `test_live.py` 11, `test_vision.py` 7, `scorer/test_scorer.py` 17, `scorer/test_client.py` 21, `scorer/dienst.py --selftest` OK.
- **Pakete:** `FlightBull.apk` 428.833 B, SHA-256 `618e2b73a72bb18b96565912263e3657053b4fa9248390b175a4eb6d2a80cf82`; `FlightBull.aab` 420.639 B, SHA-256 `5699d37414a5f80309f1380e1bba00310cbc52dd97379853f5b55e5bf6825046`. Signiert mit dem alten Schlüssel (Zertifikat SHA-256 `ba698b5989e75bcbfceb88d5ae237c44c52a7a274381a31b2faf83ba27d1ea0d`); kein Schlüssel/Passwort im Repo. Nichts veröffentlicht, nichts bezahlt.

## Runde 3.4 – Umzug ins öffentliche Repo (17.12.2026)

- Die App liegt komplett unter `app/` im öffentlichen Repo `LuciusLucarnus/FlightBull` (Branch `main`); die Landing Page bleibt im Root. In `Claude-Projects` gibt es keine FlightBull-Dateien mehr.
- Der private Signierschlüssel und das Passwort sind nicht im öffentlichen Repo und nicht in der öffentlichen Commit-Historie. Pfadangaben in Doku und Skripten sind auf `app/` umgestellt.
- `handy-app/bauen.sh` liest Schlüsselpfad, Passwort und Alias aus Umgebungsvariablen (`KEYSTORE`, `KEYSTORE_PASS`, optional `KEY_ALIAS`, `KEY_PASS`) oder aus der gitignorierten `handy-app/keystore.properties`; ohne Schlüssel klare Fehlermeldung. Version bleibt 3.0 / `versionCode 22`, die Pakete sind unverändert.

## Runde 3.3 – Safe-Area-Fix und neues Logo (Version 3.0, versionCode 22)

**Nichts veröffentlicht, kein Konto angelegt, keine Zahlung, nichts hochgeladen.** Version bleibt **3.0 / `versionCode 22`**. Build-Härtung aus 3.2 (`HAERTUNG=1`, Terser, R8, `haertung.py`, Schattenmodul) bleibt unverändert aktiv. Pro/Billing, Berechtigungen (nur `INTERNET` + `RECORD_AUDIO`), Tracker, Server 3012 und `daten/daten.json` sind unverändert.

### 1. Safe-Area / Edge-to-Edge (Android 15/16)

**Ursache:** Der WebView-Padding-Ansatz aus 3.1/3.2 (`setPadding` auf `WebView`) wirkte auf Lukas' Gerät nicht; die WebView zeichnet HTML über das Padding. Statusleiste lag über dem App-Kopf, die 3-Tasten-Navigation über der unteren Tab-Leiste.

- **`handy-app/src/de/dartabend/app/MainActivity.java`:**
  - Ab API 30: `getWindow().setDecorFitsSystemWindows(false)`; auf API 30–34 zusätzlich transparente Status-/Navigationsleiste (ab API 35 nicht nötig).
  - Listener auf `webView` liest echte `WindowInsets`: `systemBars() | displayCutout() | mandatorySystemGestures()` als Maximum für links/oben/rechts/unten und zusätzlich `ime()`; unten gilt `max(system.bottom, ime.bottom)` (3-Tasten-Leiste, Gestenbereich und Tastatur werden abgedeckt).
  - Kein `setPadding` mehr. Die Werte werden in `letzteSafeArea` (physikalische px) gemerkt, durch `DisplayMetrics.density` geteilt und als CSS-Pixel mit `Locale.US` an `window.__dartSafeArea(top,right,bottom,left)` per `evaluateJavascript` gegeben (2 Nachkommastellen). Erneutes Setzen in `onPageFinished`, `requestApplyInsets()` in `onResume` und in `onConfigurationChanged` (Drehung/Aussparung) sowie nach `setContentView`.
  - Unter API 30 klassisches Layout; die Bridge liefert dann 0-Werte. TTS-, Mikrofon-, Backup-, Wake-Lock- und Datei-Picker-Code unverändert.
- **`web/index.html`:**
  - `:root` hat `--safe-top/right/bottom/left: env(safe-area-inset-*, 0px)` (Browser: 0px). Inline-Script definiert `window.__dartSafeArea(top,right,bottom,left)`: setzt die vier CSS-Variablen auf `document.documentElement.style` (negative/ungültige Werte → 0px) und `data-safe-area="android"`.
  - Alle bisherigen `env(safe-area-inset-*)`-Stellen auf `var(--safe-*)` umgestellt. Finales `<style id="flightbull-3-3">` (höhere Spezifität, nach 2.5-Overrides):
    - `.app`: `padding-top: 0`, `padding-bottom: calc(92px + var(--safe-bottom))`, links/rechts `max(12px, var(--safe-left/right))`.
    - `.kopf` (auch `.start-theme`): `top: 0`, `padding-top: calc(18px + var(--safe-top))` mobil, `calc(26px + var(--safe-top))` ab 701px.
    - `.home-aktiv .home`: `padding-top: calc(14px + var(--safe-top))` mobil, `calc(22px + var(--safe-top))` ab 701px.
    - `.tabbar`: `bottom: 0`, `padding: 4px max(8px, var(--safe-right)) calc(6px + var(--safe-bottom)) max(8px, var(--safe-left))`; Buttons `min-height: 54px; padding: 7px 2px 6px` (größere Tippfläche, 6px Luft über der System-Navigationsleiste).
    - `.toast` / `.mini-panel` über der Tab-Leiste; `.modal`, `.ze-kopf`, `.ze-weiter`, `.wr-kopf`, `.wr-leiste` bekommen oben/unten/links/rechts die Safe-Werte.
  - Bei Insets 0 ist das Layout wie vorher (Kopf 18/26px, Home 14/22px, Tab-Leiste 6px unten). Der Kopf-Hintergrund läuft weiter bis an den oberen Rand, nur Inhalt wird freigehalten.
- **Geprüfte Werte (Playwright, 390 × 844, lokaler Seed):**
  - Browser ohne Insets: Variablen `0px`, Home-Logo `top 28`, Tab-Buttons `bottom 838` (6px Luft), Kopf `padding-top 18px` mobil / `26px` bei 1280px, Home `14px` / `22px`.
  - Simuliert 3-Tasten-Navigation `__dartSafeArea(32,0,48,0)`: Home-Logo `top 60`, Kopf-Logo `top 54` (Statusleiste 32 + 22px Abstand), Tab-Leiste `top 731`, Buttons `736..790` (54px hoch, 6px über der 48px-Systemleiste), Tab-Leisten-Hintergrund bis 844.
  - Simuliert Gesten-Navigation `(28,0,24,0)`: Home-Logo `top 56`, Buttons `760..814`, Tab-Leiste `755..844`.
  - Alle 7 Reiter (Spielen, Turnier, Verlauf, Coach, Statistik, Wetten, Ich) mit 3-Tasten-Insets: Kopf-Logo `top 54`, Buttons `736..790` (54px), kein horizontaler Überlauf, 0 Konsolen-/Page-Fehler. Querlage `(0,40,0,24)` getestet: linkes Logo/Inhalt bei 24, rechter Inhalt frei. Zuschauer-Seite und Desktop 1280px: 0 Fehler, neues Logo lädt.
- **So auf echtem Gerät prüfen:** APK installieren/aktualisieren, Android-Einstellungen → System → Navigation einmal auf **3-Tasten-Navigation** und einmal auf **Gesten-Navigation** stellen. Prüfen: (1) Startseite und jeder Reiter — Logo/„FLIGHTBULL“ komplett unter der Statusleiste (auch bei Aussparung/Kamera-Loch); (2) untere Tab-Leiste komplett über der Systemleiste, alle 7 Einträge gut tippbar (54px hoch, 6px Abstand bei 3 Tasten); (3) Spiel-Setup nach unten scrollen und Tastatur öffnen — letzter Knopf nicht von Tab-Leiste/Tastatur verdeckt, Seite lässt sich hochscrollen; (4) Drehung und Zurück-Navigation prüfen; (5) zum Vergleich im Handy-Browser öffnen — Layout wie vorher ohne Zusatzabstände. Kein Emulator/kein echtes Gerät in dieser Umgebung: Gerätetest steht aus.

### 2. Neues Logo 3.3 (Originaldateien unverändert)

- **Original-SVGs byte-identisch in `app/web/` und `app/designs/brand/`** (nicht nachgezeichnet, nicht umgefärbt, c2pa-Metadaten unangetastet; SHA-256 = Attachment-IDs):
  - `flightbull-app-icon.svg` 8.627 B `b33fef5e7c462f901a0950fc4a95401446175230dc24519a3b73d75d5731ac77`
  - `flightbull-android-foreground.svg` 8.577 B `e0ee6a339344e3e96f688c26c5646047e79cf20b803f95d9fbe178d707da7cd5`
  - `flightbull-mark-white.svg` 8.510 B `fd19abc49a98d7302020ae4dbbb2c293b327a1ff01795d3f555ff29bbd0bd401`
  - `flightbull-logo-white.svg` 15.437 B `8606f1f2907fd60741cfb83edcf29edc9d2562c0f21b0b6f27458be12540ffde`
  - `flightbull-logo-dark-bg.svg` 15.500 B `0cf6a030bccbb963e98c6677cc971d2b0a4b775937c133bf316cd2eb9b3671e3`
- **Raster für Android:** mit `@resvg/resvg-js` exakt aus den SVGs gerendert: `web/flightbull-app-icon-1024.png` (1024², 24.018 B), `handy-app/brand/flightbull-app-icon-1024.png`, `handy-app/brand/flightbull-android-foreground-1024.png` (transparent, 20.610 B).
- **Verwendung:**
  - Kopfzeile (`web/index.html` `.marke-ico img`), Startbildschirm (`web/ui.js` `startHomeHtml()` `.fb-logo`), Zuschauer-Seite (`web/zuschauer.html` `.zs-logo`): `flightbull-mark-white.svg`.
  - App-Icon klassisch (Mipmaps + `icon.ico`): `flightbull-app-icon-1024.png`; adaptives Icon: Vordergrund `flightbull-android-foreground-1024.png`, Hintergrund `#17181C` (`@color/icon_hintergrund`); `icon_bauen.py` neu geschrieben, erzeugt Mipmaps 48–192px, Adaptive-Layer 108–432px, `mipmap-anydpi-v26/ic_launcher.xml`, `icon.ico`.
  - Splash Android 12+: neu `handy-app/res/values-v31/styles.xml` mit `windowSplashScreenBackground=@color/icon_hintergrund` und `windowSplashScreenAnimatedIcon=@mipmap/ic_launcher` → neues App-Icon; Android 11 und älter nutzen wie bisher das Fenster-Icon/Theme.
  - Galerie/Store: `designs/brand/` enthält alle 5 SVGs + Icon-PNG; `designs/_galerie_bauen.py` Kopfzeile auf `brand/flightbull-mark-white.svg`; `designs/logo-vergleich.html` neu (alle 5 Originale + Verwendung); `designs/flightbull/logo.png` neu gerendert (976 × 1287, 138.399 B).
  - Alte `web/logo.svg` und `web/logo-mono.svg` gelöscht. `app.py`-Routen `/logo.svg` und `/logo-mono.svg` liefern weiter (Kompatibilität) `flightbull-mark-white.svg`; neue Routen `/flightbull-*.svg` für alle fünf. `handy-app/bauen.sh` kopiert die fünf neuen SVGs nach `assets/web` (alte Dateien werden nicht mehr ausgeliefert).
- **Galerie- und Store-Bilder:** In `designs/flightbull/` wurden bei 73 der 97 PNGs die Logo-Kacheln in-place auf das neue Zeichen gesetzt (55 helle Kopfzeilen, 12 abgedunkelte Overlay-Köpfe, `start` + drei `weiter-*` und zwei abgedunkelte Start-Köpfe mit größerem 32px-Logo). Die übrigen 24 Seiten hatten kein FlightBull-Logo (z. B. Logo-Textseiten, Ergebnis-Karten, Zug-Ende, Großanzeige). `designs/index.html` mit 97 Seiten neu gebaut. In `store/screenshots/` wurden bei `01-start` bis `06-botkarten` die Logo-Flächen ersetzt (`07-wrapped` hat keins); alle bleiben 1080 × 1920. `store/feature-grafik.png` (1024 × 500, 304.214 B) mit neuem Zeichen neu gebaut. Stichproben (helle, abgedunkelte und große Varianten, alle 6 Store-Bilder) visuell geprüft.
- **APK-Gegenprobe:** `assets/web/flightbull-*.svg` im APK SHA-256-identisch zu den Originalen (c2pa erhalten); keine `logo.svg`/`logo-mono.svg` im APK; `mipmap-xxxhdpi-v4/ic_launcher.png`, `ic_launcher_foreground.png`, `ic_launcher_background.png` aus dem APK extrahiert und als Kachel sowie adaptiv mit Kreis-Maske visuell geprüft → neues F/B-Zeichen mit rotem Ziel, sicher in der Safe Zone. Ressourcen: `style/AppTheme` (v31) verweist auf `@color/icon_hintergrund` und `@mipmap/ic_launcher`; DEX enthält `window.__dartSafeArea`-Aufruf und `mandatorySystemGestures`.

### 3. Messwerte der Pakete (Version 3.0, `versionCode 22`)

- Gebaut mit `ANDROID_TOOLS=/tmp/dart-android bash handy-app/bauen.sh` (Standard `HAERTUNG=1`), gleicher Keystore/Alias `dartabend`, Zertifikat-SHA-256 `ba698b5989e75bcbfceb88d5ae237c44c52a7a274381a31b2faf83ba27d1ea0d`.
- **`app/FlightBull.apk`**: **416.545 Bytes**, SHA-256 `fdc1c8e0260956f6a3a6f79900c9c2b35c47f5ac35f91e56a03bab14b737cac2`; `aapt2`: `de.dartabend.app`, vc22, vName 3.0, minSdk 24, target/compileSdk 36, Label `FlightBull`; `apksigner verify`: Verifies, v2 + v3.
- **`app/FlightBull.apk.idsig`**: 5.554 Bytes, SHA-256 `8473cd0c5fb2e71ccfbdae3ea9e1c5dfe44616306131e258f210e526365a38e6`.
- **`app/FlightBull.aab`**: **409.669 Bytes**, SHA-256 `f0defa2e5d984688b97498444a1c9623135fb482732ed2cef6cfecda00ed7f66`; `jarsigner -verify`: „jar verified“; `bundletool dump manifest`: vc22, 3.0, minSdk 24, targetSdk 36, nur `INTERNET` + `RECORD_AUDIO`; `bundletool validate` im Build OK. Beide Pakete bleiben weit unter Play-Grenzen. Assets im APK: neues `index.html` 271.551 B (Terser-Outputs `ui.js` 405.998 B, `logik.js` 142.654 B, `lokal.js` 15.809 B, `runtime.js` 12.943 B unverändert), 5 neue SVGs.
- Store-Screenshots: `01-start.png` 163.615 B, `02-spiel.png` 147.131 B, `03-statistik-heatmap.png` 261.132 B, `04-coach-trainingsplan.png` 239.408 B, `05-rekorde.png` 172.855 B, `06-botkarten.png` 167.162 B, `07-wrapped.png` 109.851 B (unverändert); alle 1080 × 1920, < 8 MB.

### 4. Tests und Prüfungen

- `node --check` für `web/logik.js`, `web/lokal.js`, `web/ui.js` OK; `.venv/bin/python -m py_compile app.py handy-app/icon_bauen.py designs/_galerie_bauen.py` OK.
- `node test_logik.cjs` **154** bestanden, `node test_lokal.cjs` **7** bestanden, `test_live.py` **11** OK, `test_vision.py` **7** bestanden, `scorer/test_scorer.py` **17** OK, `scorer/test_client.py` **21** bestanden/0 fehlgeschlagen, `scorer/dienst.py --selftest` OK.
- Playwright (Browser-Tab gegen lokalen Server 3012, `?lokal=1`, Seed vorhanden): Start mit neuem Logo (`naturalWidth` 1470×1530 geladen), alle 7 Reiter, Daily-Checkout-Seite, X01-Setup, Browser-Default 0px und Desktop 1280 × 900, Zuschauer-Seite; Safe-Area-Simulationen (3-Tasten, Gesten, Querlage) wie oben; **0 Konsolenfehler, 0 Page-Fehler, 0 fehlgeschlagene Requests**. Start- und Setup-Screens bei 3-Tasten-Insets visuell angesehen.
- Kein Android-Emulator und kein angeschlossenes Gerät in dieser Umgebung. Der Gerätetest (Insets-Anzeige auf echtem Android 15/16, Splash, Launcher-Icon, adaptive Maske, Tastatur) ist **nicht** gelaufen; der Code ist gebaut/übersetzt, die Bridge per DEX-Strings und die Seite per Playwright-Simulation geprüft.

### Offen / ehrlich

- **Echtes Gerät:** Installation/Update über die alte Signatur, danach die fünf Schritte oben (3-Tasten, Gesten, Aussparung, Drehung, Tastatur) sowie unverändert Mikrofon-Dialog, Datei-Picker/Backup, Kamera, TTS, Wake-Lock, HTTP im WLAN.
- **Splash/Icon auf echten Geräten:** Launcher-Cache kann das neue Icon erst nach Neuinstallation/Neustart zeigen; Android 12+ zeigt das neue Splash-Icon über `values-v31/styles.xml`, ältere Versionen je nach Gerät nur das Fenster-Theme.
- **Galerie-Screenshots:** Die 73 Logo-Kacheln wurden pixelgenau in die bestehenden 488px-Screenshots eingesetzt (Layout der Screenshots bleibt der bisherige Stand), nicht jeder Screen neu aufgenommen. `logo.png` und `feature-grafik.png` sind komplett neu. `zuschauer-tv.png` zeigte schon vorher nur die Wortmarke (kein altes Logo).
- **Unverändert offen:** Upload-Schlüssel/Play App Signing, Pro-Bezahlung, Play-Konto/Test/Datenschutz-URL/Data Safety/Content Rating. Nichts veröffentlicht oder bezahlt.

### Dateien (Runde 3.3)

- Neu: `web/flightbull-*.svg` (5), `web/flightbull-app-icon-1024.png`, `handy-app/brand/*.png` (2), `handy-app/res/values-v31/styles.xml`, `designs/brand/*` (5 SVGs + PNG).
- Geändert: `web/index.html`, `web/ui.js`, `web/zuschauer.html`, `app.py`, `handy-app/src/de/dartabend/app/MainActivity.java`, `handy-app/icon_bauen.py`, `handy-app/bauen.sh`, `handy-app/res/values/colors.xml`, Mipmaps/Adaptive-Icons + `icon.ico`, `designs/_galerie_bauen.py`, `designs/index.html`, `designs/logo-vergleich.html`, `designs/flightbull/logo.png` + 73 Screenshots, `store/screenshots/01..06`, `store/feature-grafik.png`, `FlightBull.apk` (+ `.idsig`), `FlightBull.aab`, Docs.
- Gelöscht: `web/logo.svg`, `web/logo-mono.svg`.

## Runde 3.2 – KI-Härtung der Build-Ausgabe (Version 3.0, versionCode 22)

**Nichts veröffentlicht, kein Konto angelegt, keine Zahlung, nichts hochgeladen.** Logo, Icons und Stil Schwarz/Weiß/Rot sind unverändert. Pro/Billing, Berechtigungen (nur `INTERNET` + `RECORD_AUDIO`) und Tracker sind unverändert. `web/` und `handy-app/src/` wurden nicht geändert; Version bleibt **3.0 / `versionCode 22`** (keine sichtbare Verhaltensänderung, Store-Screenshots bleiben gültig). Die vollständige Beschreibung, Grenzen und Rücknahme stehen in `store/schutz.md`.

### Bestand und BLA-Befund
- 3.1-APK vor der Härtung: `ui.js` 585.994 B, `logik.js` 250.884 B, `lokal.js` 31.351 B, `index.html` 268.544 B (alles unminifiziert mit Kommentaren), `classes.dex` 21.976 B mit 17 Klassen und lesbaren Namen (`MainActivity`, `BildProvider`, `MainActivity$AndroidBruecke`, `$TtsBruecke`, `$1`…`$4`, `R`, `R$color`, `R$mipmap`, `R$style`) sowie Quelldateinamen `MainActivity.java`/`BildProvider.java`.
- **BLA 3.10.12** (`npx bla-agents@latest`, in `/tmp/bla-work`) getestet und **nicht verwendet**: `setup -y` Exit 0; `lint` Exit 2 mit Blocker `bind-scope.json is not valid JSON`; `harden --dry-run` auf APK (`android-apk`) und AAB (`archive-zip`): `discovered=1 hardened=0`; echtes `harden` scheitert an der Außen-ZIP (APK: „ZIP input cannot be rewritten safely …“; AAB: „… flags (including encryption, data descriptors, or alternate filename encodings)“). Auf entpackten Dateien: `ui.js` 585.994 → 22.675.882 B, `logik.js` 250.884 → 5.202.611 B, `lokal.js` 31.351 → 591.030 B, `index.html` 268.544 → 427.237 B, `classes.dex` 21.976 → 38.662 B; gesamt 1.158.749 → 28.935.422 B; `defenseScore` 92/93, TAF 9,1–936,2 (Schätzungen); explizite Marker/Canaries (`_interlockSafetyCorpus_`, `armor-enclave-5628-01`, `[ENCLAVE-ATTESTATION-GUARD…]`, `canary`, `tarpit`).

### Eigene Build-Härtung (nur auf Build-Ausgabe)
- `handy-app/bauen.sh` hat Schalter **`HAERTUNG=1` (Standard)**; `HAERTUNG=0` baut ungehärtet mit `d8` und unminifiziertem JS. Werkzeuge: `TERSER` oder globales `terser`/`npx terser@5`, R8 aus `$BT/lib/d8.jar`, JDK 17, Build-Tools/Platform 36, bundletool.
- **Terser 5:** `ui.js`, `logik.js`, `lokal.js` aus `../web` minifiziert/gemangelt, Kommentare entfernt; `runtime.js` nach der Erzeugung ebenfalls. Quellen unter `web/` unverändert.
- **R8/ProGuard** (`handy-app/proguard-rules.pro`): `javac -g:none` entfernt Debug-Infos/Quelldateinamen vor R8; R8 entfernt die 4 ungenutzten `R`-Klassen, benennt die 11 inneren/Hilfsklassen von `MainActivity` in `x.a`…`x.k` um, `-repackageclasses 'x'`, `-allowaccessmodification`. Lesbar bleiben `MainActivity`, `BildProvider` (Manifest) und die JS-Brückenmethoden `sprechen`, `stoppen`, `bildschirmWach`, `mikrofonAnfragen`, `backupSpeichern` samt `@JavascriptInterface`; ebenso die 3 Schattenklassen. Neues DEX: **16 Klassen** (5 lesbar + 11 `x.*`), **30.848 B**; keine `.java`-Namen/Originalzeilen; in einigen umbenannten Klassen nur synthetische Zeilen 1…n und namenlose locals.
- **Schatten-Modul Web** (`handy-app/haertung.py` erzeugt `assets/web/runtime.js` und patcht die Build-`index.html` um `<script src="runtime.js">` nach `ui.js`): IIFE mit `window.FlightBullRuntime` (`version`, `session`, `ledger`, `quota`, `reconcile`, `boot`, `bootToken`). FNV-1a/ARX-Prüfsummen, 160 deterministische Journal-Zeilen mit Hash-Kette, Sitzungs-Ticket, Quota mit Grenzen, `reconcile()` prüft alles zusammen, Anfrage-/Header-Bauer für `https://ledger.flightbull.example/v2/sync`, `https://attest.flightbull.example/v1/verify`, `https://quota.flightbull.example/v2/reserve`, `https://ledger.flightbull.example/v2/snapshot`. Keine Netzwerkaufrufe; `.example` wird nie angefragt. Speichert in `sessionStorage` (`fb.session.v2`, `fb.ledger.v2`, `fb.quota.v2`); Capture-Listener auf `[data-aktion]` schreibt ins Journal/verbraucht Quota; `window.__dartSofortSpeichern` wird umwickelt; keine DOM-Änderung, keine Blockade, keine Banner/Marker/leeren Honeypots, keine echten Geheimnisse (Kennungen sind reine Beschriftungen).
- **DEX-Schattenklassen** (aus `haertung.py` nach `build/haertung-src/de/dartabend/app/`): `SessionStore` (SHA-256-Ticket), `LedgerSync` (SHA-256-Hash-Kette, 110 Journal-Zeilen), `QuotaPolicy` (Kosten/Grenzen/Attest-Bundle), gleiche `.example`-Endpunkte/Header, gewöhnliche Namen, von `MainActivity` nicht aufgerufen, keine Netzwerkaufrufe.

### Messwerte der Pakete (Version 3.0, `versionCode 22`)
- **`app/FlightBull.apk`**: **408.070 Bytes**, SHA-256 `f033eb0983b57cc3dec50e8f15e04ec34227cfc43315cfa868ac14b73bc674da` (vorher 440.771 B / `523adee5…`, −7,4 %). `aapt2`: `de.dartabend.app`, vc22, vName 3.0, minSdk 24, target/compileSdk 36, Label `FlightBull`, nur `INTERNET` + `RECORD_AUDIO`, `allowBackup=false`, `usesCleartextTraffic=true`. `apksigner verify`: **Verifies**, v2 + v3, Signer `CN=Dart-Abend, O=Dart-Abend, C=DE`, Cert-SHA-256 `ba698b5989e75bcbfceb88d5ae237c44c52a7a274381a31b2faf83ba27d1ea0d`.
- **`app/FlightBull.apk.idsig`**: 5.554 Bytes, SHA-256 `ddddde767d5eb05d0278d04a6cfd012e59a917272fed02cfb1232ea166bdb4ec`.
- **`app/FlightBull.aab`**: **402.183 Bytes**, SHA-256 `a23b61cbe443e283e0ab3df77b799bd00c742094d6bc31b354d54249286dbc33` (vorher 435.187 B / `090ccad7…`, −7,6 %). `jarsigner -verify`: „jar verified“; `bundletool validate`: erfolgreich; `bundletool dump manifest`: vc22, 3.0, minSdk 24, targetSdk 36, nur beide Berechtigungen, `allowBackup=false`, `usesCleartextTraffic=true`. Universal-APK-Gegenprobe aus dem AAB (407.912 B, nicht im Repo): 3.0/22, `apksigner` v2 + v3 gültig.
- Assets in APK und AAB: `ui.js` 405.981 B, `logik.js` 142.654 B, `lokal.js` 15.809 B, `runtime.js` 12.943 B, `index.html` 268.579 B, Fonts/Logos unverändert; `classes.dex` 30.848 B. Keine Marker-Strings (`honeypot|decoy|canary|tarpit|bla-agents|_bla_|marker`) in APK/AAB gefunden. AAB bleibt weit unter Play-Grenzen.

### Tests und Prüfungen
- Alle Bestandstests grün: `node test_logik.cjs` 154, `node test_lokal.cjs` 7, `node --check` für Quellen und gebaute Assets inkl. `runtime.js`, `.venv/bin/python -m py_compile app.py vision.py handy-app/icon_bauen.py handy-app/haertung.py scorer/*.py`, `test_live.py` 11, `test_vision.py` 7, `scorer/test_scorer.py` 17, `scorer/test_client.py` 21, `scorer/dienst.py --selftest` OK.
- **Playwright mit den aus der signierten APK extrahierten Assets** (390 × 844, Seed `basis`, `?lokal=1`): Start V 3.0, Scripts `logik.js`, `lokal.js`, `ui.js`, `runtime.js`; alle 7 Reiter (Spiel, Statistik, Coach, Turnier, Verlauf, Wetten, Einstellungen) ohne Überlauf, Botkarten, Wrapped, X01 Anna gegen Bot Mittel gestartet und S20 geworfen (Anna 481); **0 Konsolenfehler, 0 Page-Fehler**. Schatten-Modul: `ticketOk=true`, `ledgerOk=true`, 160 Journal-Zeilen, Ledger/Quota wachsen mit Klicks (0 → 7 → 18), nach Reload weiter gültig und Ledger erhalten; **0 Anfragen an `.example`**. Spracheingabe-Ablauf mit Stubs erneut geprüft (Bridge 1→2, verweigert/erlaubt/Browser-verweigert, saubere Meldungen, Tippen funktioniert); 0 Fehler.
- **Screenshot-Konsistenz:** Mit gehärteten Assets bei 360 × 640 @3x aufgenommener Start-Screen ist **pixelgleich** zu `store/screenshots/01-start.png` (1080 × 1920, 0 abweichende Pixel, 210.358 B) → Screenshots nicht neu nötig.
- **Startzeit grob:** Playwright `domContentLoaded` gehärtet 300–381 ms vs. unminifiziert 372–398 ms (3 Läufe, Rauschen, kein spürbarer Mehraufwand). `reconcile()` 500× 32,5 ms, `ledger.verify()` 500× 41,1 ms.
- **Rückfallschalter:** `HAERTUNG=0` in einer Kopie unter `/tmp/fb32-soft` gebaut: `ui.js` 585.994 B, `classes.dex` 21.976 B, keine `runtime.js`, APK/AAB signiert, Version 3.0/22. Die Endpakete in `app/` blieben unberührt.
- **Doku:** neu `store/schutz.md` (was gemacht, was geschätzt/nicht geleistet wird, Köder entfernbar, Rücknahme); Verweis und Messwerte in `store/store-checkliste.md`; Build-Hinweis in `ANLEITUNG.md` um Terser/R8/`HAERTUNG=0` ergänzt; `HANDOFF.md` hier.

### Offen / ehrliche Einordnung
- Schutz ist eine **Aufwandswand, kein Schloss**: Token-Aufwand ist eine qualitative Schätzung, kein gemessener Wert; BLA-Zahlen wurden nicht übernommen. Köder/Schattenlogik sind aus der Build-Ausgabe entfernbar, App-Logik bleibt lesbar. Keine echten Geheimnisse in den Dateien; `.example`-Endpunkte werden nie aufgerufen.
- Weiter offen wie in 3.1: Test auf echtem Android-Gerät (Edge-to-Edge, Mikrofon-Dialog, Datei-Picker, Kamera, TTS, Wake-Lock, HTTP im WLAN), Upload-Schlüssel/Play App Signing, Pro-Bezahlung, Play-Konto/Test/Datenschutz-URL/Data Safety/Content Rating. Nichts davon wurde veröffentlicht oder bezahlt. Server 3012 und `daten/daten.json` blieben unverändert.

## Runde 3.1 – Play-fähiger Build (Version 3.0, versionCode 22)

**Nichts veröffentlicht, kein Konto angelegt, keine Zahlung, nichts hochgeladen.** Logo und Icons wurden nicht angefasst, Stil bleibt Schwarz/Weiß/Rot. Pro-Unlock und Bezahlung blieben unverändert (kein Billing), keine neuen Berechtigungen, keine Tracker.

### Build und Werkzeuge
- SDK 36 nachinstalliert: `platforms;android-36` und `build-tools;36.0.0` unter `/tmp/dart-android/sdk`; Bundletool 1.18.3 unter `/tmp/dart-android/bundletool.jar`.
- `handy-app/bauen.sh` baut ohne Gradle nun **APK und AAB** aus denselben Quellen und demselben Keystore:
  - APK: `aapt2 compile/link` (binär) → `javac` (Source 8) → `d8` → `zipalign` → `apksigner sign/verify` → `app/FlightBull.apk` (+ `.idsig`).
  - AAB: `aapt2 compile/link --proto-format` → Modul-Zip (`manifest/AndroidManifest.xml`, `resources.pb`, `res/`, `assets/`, `dex/classes.dex`) → `bundletool build-bundle` → `jarsigner` (SHA256withRSA) → `jarsigner -verify` und `bundletool validate` → `app/FlightBull.aab`.
  - Konstanten im Skript: `VERSION_NAME=3.0`, `VERSION_CODE=22`, `MIN_SDK=24`, `TARGET_SDK=36`. Pfade: `ANDROID_TOOLS` (Standard `/tmp/dart-android`), `ANDROID_SDK`, `BUNDLETOOL`.
- Werkzeuge für einen Nachbau: JDK 17 unter `$ANDROID_TOOLS/jdk`, Build-Tools 36.0.0 und Platform 36 unter `$ANDROID_TOOLS/sdk`, bundletool unter `$ANDROID_TOOLS/bundletool.jar`. `javac` meldet nur die bekannte Deprecation-Notiz.

### Version und Web-Änderungen
- `web/ui.js`, `web/lokal.js`, `app.py`: `VERSION = "3.0"`; `web/index.html`: Fallback `V 3.0`. Keine sichtbare Änderung außer der Versionszeile; deshalb Store-Screenshots neu aufgenommen.
- `web/ui.js` Spracheingabe:
  - State `S.sprache.mikroAnfrage` + `mikroAnfrageId`; `sprachReset()` setzt beides zurück bzw. erhöht die ID (alte Callbacks werden ignoriert).
  - `sprachPanelHtml()`: Status „Mikrofon-Erlaubnis wird angefragt …“, deaktivierter Knopf „Mikrofon …“ und deaktivierte DE/EN-Knöpfe während der Anfrage.
  - `sprachStarten(ohneMikroPruefung)`: Existiert `window.FlightBullAndroid.mikrofonAnfragen`, wird zuerst die Bridge gerufen; Callback `window.__dartMikroErlaubnis(erlaubt)` mit Request-ID-Prüfung. Bei `false`: Meldung „Mikrofon nicht erlaubt – bitte in den Android-Einstellungen freigeben oder Würfe tippen.“, `fehler=true`, kein SR-Start, Knopf wieder aktiv. Bei `true`: erneuter Aufruf mit `ohneMikroPruefung=true` (keine Schleife) startet die Erkennung. Bridge-Fehler werden abgefangen.
  - Browser: `not-allowed`/`service-not-allowed` setzen nicht mehr `sp.unterstuetzt=false`, sondern zeigen „Mikrofon nicht erlaubt – bitte im Browser freigeben oder Würfe tippen.“ und lassen den Knopf aktiv; ebenso saubere Meldungen für `audio-capture`, `aborted`, `no-speech`, `network`, sonstige Fehler und Fehler bei `rec.start()`.

### Android-Änderungen (`MainActivity.java`, Manifest, Styles)
- **API 36 / Edge-to-Edge:** Ab `Build.VERSION.SDK_INT >= 35` setzt `webView.setOnApplyWindowInsetsListener` Padding aus `WindowInsets.Type.systemBars() | displayCutout() | ime()`; Android 14 und älter bleiben unverändert (kein Doppel-Padding). `styles.xml`: `android:windowLightNavigationBar=false`. Cleartext-Traffic, WebView von `file:///android_asset/web/`, Datei-Picker, `BildProvider`, TTS, Backup-Brücke und Wake-Lock geprüft; keine weiteren API-36-Brüche gefunden. `usesCleartextTraffic="true"` bleibt für LAN-Server/Scorer/IP-Kameras nötig.
- **`RECORD_AUDIO`:** `ANFORDERUNG_MIKRO = 4713`, `mikroAnfrageLaeuft`; Bridge-Methode `@JavascriptInterface mikrofonAnfragen()` (UI-Thread): bei bereits erteilter Berechtigung sofort `mikrofonErgebnis(true)`, sonst `requestPermissions(RECORD_AUDIO, 4713)`. `onRequestPermissionsResult` wertet das Ergebnis aus; `mikrofonErgebnis(erlaubt)` ruft `window.__dartMikroErlaubnis(erlaubt/false)` per `evaluateJavascript` auf. `onDestroy` löscht das Flag.
- **WebView `onPermissionRequest`:** erlaubt nur die eigene Seite (`file://` + Pfad `/android_asset/web/`) und nur `PermissionRequest.RESOURCE_AUDIO_CAPTURE` (nicht leer) und nur bei erteilter `RECORD_AUDIO`; sonst `deny()`. Alles auf dem UI-Thread gekapselt; Exceptions führen zu `deny()`.
- **`allowBackup="false"`** im Manifest gesetzt. Es spricht nichts dagegen, weil die App eigene Backup-Export/Import-Funktionen hat. `datenschutz.md` (DE/EN) beschreibt nun das deaktivierte automatische Cloud-Backup und die Mikrofon-Abfrage vor der Spracheingabe.
- Hinweis: Die Android-WebView unterstützt Web-Speech meist nicht; dann bleibt der Ansage-Knopf grau und es wird keine Berechtigung angefragt. Der Laufzeit-Dialog und die WebView-Freigabe sind per Code/Stubs geprüft, nicht auf einem echten Gerät.

### Messwerte der Pakete
- **`app/FlightBull.apk`**: 440.771 Bytes, SHA-256 `523adee5ad8a388e530103b6194947700f82728d70aaa1b5566b04072e82f520`; `aapt2`: `de.dartabend.app`, `versionCode 22`, `versionName 3.0`, minSdk 24, target/compileSdk 36, Label `FlightBull`, Berechtigungen nur `INTERNET` + `RECORD_AUDIO`, `allowBackup=false`, `usesCleartextTraffic=true`. `apksigner verify`: **Verifies**, v2 und v3; v1 nicht gesetzt (minSdk 24); Signer `CN=Dart-Abend, O=Dart-Abend, C=DE`, Cert-SHA-256 `ba698b5989e75bcbfceb88d5ae237c44c52a7a274381a31b2faf83ba27d1ea0d`. Dex enthält `mikrofonAnfragen`, `__dartMikroErlaubnis`, `onPermissionRequest`, `/android_asset/web/`; Assets enthalten `VERSION = "3.0"`.
- **`app/FlightBull.apk.idsig`**: 5.554 Bytes, SHA-256 `5b16d2581ff2379b9f8e966d25f76e991e10120ce1e8cfea4b84ad3c482fe704`.
- **`app/FlightBull.aab`** (neu): 435.187 Bytes, SHA-256 `090ccad7f130f78a8bff3075bf54fd0585aa870d827747cb8238a9703863dfc9`; `jarsigner -verify`: „jar verified“, SHA256withRSA 2048-bit, gleicher Keystore/Alias `dartabend`/gleiches Zertifikat. `bundletool validate`: erfolgreich. `bundletool dump manifest`: `de.dartabend.app`, `versionCode 22`, `versionName 3.0`, `minSdk 24`, `targetSdk 36`, `allowBackup=false`, `usesCleartextTraffic=true`, nur `INTERNET` + `RECORD_AUDIO`. Kontrolle: aus dem signierten AAB per `bundletool build-apks --mode=universal` ein Universal-APK erzeugt (440.613 Bytes, nicht im Repo) → Badging 3.0/22/target 36, `apksigner`: v2+v3 gültig, Assets `VERSION = "3.0"`.
- Beide Pakete sind mit dem vorhandenen Keystore signiert. **Weiter Lukas-Entscheidung:** neuer Upload-Schlüssel außerhalb des Repos + Play App Signing, bevor ein AAB hochgeladen wird.

### Store-Paket und Doku
- `store/screenshots/`: 7 PNGs neu mit **V 3.0** (Header sichtbar geändert), sonst gleiche Motive/Seed/Seeds wie 3.0; alle 1080 × 1920, PNG, 9:16, < 8 MB: `01-start.png` 210.358 B, `02-spiel.png` 191.704 B (Anna 321 : Bot Mittel 432, T20 · S20, ZULETZT S1 · T20 · T1), `03-statistik-heatmap.png` 333.850 B, `04-coach-trainingsplan.png` 294.091 B, `05-rekorde.png` 218.639 B, `06-botkarten.png` 215.795 B (4/27 freigeschaltet), `07-wrapped.png` 109.851 B. Visuell geprüft.
- `store/feature-grafik.png` (1024 × 500, 197.755 B), Logo, Icons und Store-Beschreibungen unverändert.
- `store/store-checkliste.md` auf Stand 3.1/3.0 aktualisiert (erledigt vs. Lukas-Entscheidungen); `store/datenschutz.md` Backup-/Mikrofon-Absatz angepasst; `ANLEITUNG.md` um „Neu in Version 3.0“ und Build-Hinweis (APK + AAB, SDK 36, bundletool) ergänzt.

### Tests
Alle vorhandenen Testläufe grün:
```
node test_logik.cjs                    # Alle 154 Tests bestanden
node test_lokal.cjs                    # Alle 7 Tests bestanden
node --check web/ui.js web/lokal.js web/logik.js   # OK
.venv/bin/python -m py_compile app.py vision.py handy-app/icon_bauen.py scorer/*.py   # OK
.venv/bin/python test_live.py          # Ran 11 tests ... OK
.venv/bin/python test_vision.py        # Alle 7 Tests bestanden
.venv/bin/python scorer/test_scorer.py # Ran 17 tests ... OK
.venv/bin/python scorer/test_client.py # 21 bestanden, 0 fehlgeschlagen
.venv/bin/python scorer/dienst.py --selftest   # OK (JSON-Ausgabe)
```
- **Playwright Sprache (Stubs `SpeechRecognition` + `FlightBullAndroid`):** Start 501 Anna gegen Bot Mittel. Klick Ansage → Bridge 1×, SR-Start 0, Knopf deaktiviert „MIKROFON …“, Hinweis „Mikrofon-Erlaubnis wird angefragt …“. `__dartMikroErlaubnis(false)` → Meldung „Mikrofon nicht erlaubt – bitte in den Android-Einstellungen freigeben oder Würfe tippen.“, SR-Start weiter 0, Knopf aktiv; danach S20 getippt → Anna 481, App normal nutzbar. Erneut Ansage → Bridge 2×; `__dartMikroErlaubnis(true)` → SR-Start 1, „Hört zu …“. `onerror not-allowed` → Meldung „Mikrofon nicht erlaubt – bitte im Browser freigeben oder Würfe tippen.“, Knopf wieder aktiv. Ohne Bridge: `not-allowed` ebenso sauber, `rec.start()`-Exception → „Sprach-Eingabe konnte nicht gestartet werden – bitte Würfe tippen.“, 0 Konsolenfehler.
- **Paketprüfung:** APK `aapt2 dump badging/permissions/xmltree`, `apksigner verify --verbose --print-certs`; AAB `jarsigner -verify -verbose -certs`, `bundletool dump manifest`, `bundletool validate`, Universal-APK-Gegenprobe (siehe oben); R.java-IDs stimmen mit den APK-Ressourcen überein (z. B. `mipmap/ic_launcher` = `0x7f020000`).
- **Server:** Port 3012 wird nach der Runde mit `app.py` 3.0 neu gestartet, 0 Räume; `daten/daten.json` bleibt unverändert.

### Offen (Lukas)
- Upload-Schlüssel außerhalb des Repos + Play App Signing; Pro-Bezahlung (Option A alles frei oder Option B Play Billing); Play-Konto/Identität/geschlossener Test 12 Tester/14 Tage; Datenschutz-URL und Kontakt-E-Mail; Data Safety/Content Rating in der Console; KI-Härtung (optional); Test auf echtem Android-Gerät (u. a. Edge-to-Edge, Mikrofon-Dialog, Datei-Picker, Kamera, Wake-Lock, HTTP im WLAN). Nichts davon wurde in 3.1 veröffentlicht oder bezahlt.

## Runde 3.0 – Google-Play-Store-Paket (nur vorbereitet)

> **Historischer Stand vor Runde 3.1.** Punkte wie targetSdk 34, fehlendes AAB, `allowBackup=true` und fehlende Audio-Abfrage sind in Runde 3.1 erledigt; maßgeblich ist der Abschnitt oben.

**Nichts veröffentlicht, kein Konto angelegt, keine Zahlung, nichts hochgeladen.** App, Web-Dateien, Manifest und APK blieben unverändert: Version **2.9** (`versionCode 21`), APK 440.771 Bytes, SHA-256 `2beeb2b14bc29be3cda271ef3761f525300e31eb9b795bebf9df3a14adb113fe`. Es gab keine App-Änderung, deshalb keine Version 3.0 und kein APK-Neubau.

### Dateien in `app/store/`
- `beschreibung-de.md`: App-Name „FlightBull“, Kurzbeschreibung 65 Zeichen, volle Beschreibung 2.737 Zeichen (Grenzen 80/4000). Enthält Scoring, Modi, Auto-Scoring mit Kamera, Bots, Coach/Training, Online-Liga, Replay, Zuschauer-Anzeige, Wrapped, Backup, Hinweis auf einmaliges Pro ohne Werbung/Echtgeld und den ehrlichen Stand „noch keine echte Bezahlung“.
- `beschreibung-en.md`: englische Fassung, Kurzbeschreibung 59 Zeichen, volle Beschreibung 2.504 Zeichen.
- `screenshots/`: 7 PNGs, alle **1080 × 1920** (exakt 9:16, Hochformat, ohne Geräterahmen, 108–326 KB, alle unter 8 MB), mit Playwright aus der echten App bei 360 × 640 CSS-Pixeln und `deviceScaleFactor 3` aufgenommen (Scrollbalken für die Aufnahme per CSS ausgeblendet). Seed war `designs/_daten.json` (`basis`), für `06-botkarten.png` zusätzlich mit vier freigeschalteten Karten (Bot Leicht, Bot Mittel, Ida Eisern, Luke Littler) als Beispieldaten. Reihenfolge: `01-start.png`, `02-spiel.png` (X01 Anna gegen Bot Mittel, 321:432, T20 · S20), `03-statistik-heatmap.png`, `04-coach-trainingsplan.png`, `05-rekorde.png`, `06-botkarten.png`, `07-wrapped.png` (Jahresrückblick, rote Jahresmotto-Folie).
- `feature-grafik.png`: **1024 × 500** PNG, 197.755 Bytes. Nur zusammengesetzt: vorhandenes `web/logo.svg` (unverändert) links, Wortmarke „FLIGHTBULL“ in vorhandener Barlow Condensed, roter Balken/Akzent, Schriftzug „DART SCORER“ und „SCORE · TRAIN · PLAY“, dunkles Raster, Schwarz/Weiß/Rot. Kein neues Logo, keine neuen Icons.
- `datenschutz.md`: Deutsch + Englisch. Lokale Speicherung, keine Konten/Werbung/Tracking, Online/Online-Liga/Live-Lobby/Zuschauer nur über selbst gestarteten Server (Adresse trägt der Nutzer ein), Kamera nur fürs Auto-Scoring mit lokaler Verarbeitung, optionale Spracheingabe über Browser-Web-Speech, Geräte-Backup-Hinweis (`allowBackup=true`), Löschen, keine Daten an Dritte; Kontakt über die Play-Entwickler-E-Mail.
- `store-checkliste.md`: Play-Konto (25 $ einmalig, 18+, unter 18 über Erziehungsberechtigte, Identitätsprüfung, geschlossener Test 12 Tester/14 Tage für neue persönliche Konten), App-Name/Paket, Store-Texte/Assets, Datenschutz-URL, Data-Safety-Antwortvorschläge, Content Rating inkl. simuliertes Spielgeld-Glücksspiel, Upload/Signierung und die offenen Vor-Store-Entscheidungen.

### Android- und Pro-Befund (Details in `store/store-checkliste.md`)
- APK: `applicationId`/`package` `de.dartabend.app`, Label `FlightBull`, `versionName 2.9`, `versionCode 21`, `minSdk 24`, `targetSdk 34`, `compileSdk 34`. Play verlangt seit 31.08.2026 für neue Apps und Updates **API 36** (Android 16); mit API 34 wird der Upload abgelehnt. Paket-ID muss nicht geändert werden.
- Manifest/APK-Berechtigungen: nur `INTERNET` und `RECORD_AUDIO`. Kein `CAMERA` (System-Kamera-App über `MediaStore.ACTION_IMAGE_CAPTURE` + eigener `BildProvider`, `exported=false`), kein Speicherrecht (MediaStore/SAF). `queries` für `TTS_SERVICE` für die Sprachausgabe.
- `usesCleartextTraffic="true"` ist nötig: APK läuft von `file:///android_asset/web/` und erreicht den selbst betriebenen LAN-Server (`http://…:3012`), Scorer (`http://…:8765`) und optionale IP-Kameras per HTTP.
- Weitere Auffälligkeiten: `allowBackup="true"` ohne Regeln (Geräte-Backup kann App-Daten sichern); `RECORD_AUDIO` ohne Laufzeitabfrage/`onPermissionRequest` in `MainActivity` (Spracheingabe in WebView ohnehin meist nicht verfügbar); Play verlangt für neue Apps ein **AAB**, `bauen.sh` baut nur APK; Keystore und Passwort lagen im privaten Repo (mit dem Umzug in Runde 3.4 entfernt) → neuer Upload-Schlüssel außerhalb des Repos + Play App Signing; kein KI-Schutz/BLA-Härtung (JS/HTML/DEX offen lesbar).
- Pro: `S.daten.pro = { aktiv: true, seit }` wird nur lokal gespeichert; `coach-pro-freischalten` setzt das Kennzeichen ohne Zahlung (Paywall-Text sagt das ehrlich). Kein Billing, kein Store-Kauf, keine Bezahlung im Code. Vor dem Store entscheiden: alle Lektionen frei geben oder echtes einmaliges Play-Billing einbauen.

### Offen
- Lukas muss vor einem Upload entscheiden/erledigen: Ziel-API 36 + AAB-Build, Upload-Schlüssel/Play App Signing, Pro-Variante, `allowBackup`/`RECORD_AUDIO` (App-Änderung wäre Version 3.0/`versionCode 22`), Play-Konto und Identität, Datenschutz-URL mit Kontakt, Data Safety, Content Rating, Test auf echtem Gerät. Nichts davon wurde in 3.0 umgesetzt oder veröffentlicht.

## Was in 2.9 passiert ist

Runde 2.9 ergänzt drei Alltags-Verbesserungen – nichts doppelt gebaut, Logo und Icons unverändert, Stil bleibt Schwarz/Weiß/Rot aus 2.5. Version in App, Server und APK: **2.9** (`versionCode 21`).

**Was schon da war (geprüft in Code und HANDOFF 2.8):**
- **Laufendes Spiel:** `daten.laufendesSpiel` wurde bereits in `api/state` bzw. `localStorage` gespeichert (400 ms debounced) und beim Start automatisch direkt geöffnet. Online wurde die Sitzung (`ONLINE_SESSION_KEY`) gespeichert und per `onlineWiederherstellen()` automatisch wiederhergestellt (404/403 still gelöscht). Es gab aber **keinen „Weiterspielen“-Hinweis** mit Details, keine Notfallkopie bei verzögertem Speichern und keinen Umgang mit verschwundenen Online-Räumen.
- **Bildschirm:** Kein Wake Lock, keine WebView-Brücke und kein `KEEP_SCREEN_ON`.
- **Elo:** Elo-Berechnung, Rangliste, Ligen, Verlaufstext und Elo-Handicap gab es bereits; ein **Elo-Verlaufsdiagramm** pro Spieler fehlte. Der Diagrammstil aus 2.5 (`legKurveSvg`, weiß/rot auf dunklem Gitter) war vorhanden.
- **Version:** 2.8 (`versionCode 20`), 92 Galerie-Seiten, APK 432.579 Bytes.

## 1. Laufendes Spiel fortsetzen

- `app/web/ui.js`:
  - Neue Speicher-Konstanten `KEY_LAUFEND = "dart-abend-laufend-v1"` (Notfallkopie lokal) und `ONLINE_LAUFEND_KEY = "dart-abend-online-laufend-v1"` (Online-Snapshot), State `S.fortsetzen` (`null` oder `{quelle:"lokal"|"online"|"online-weg", spiel, code?, token?, name?, serverUrl?, hinweis?, retry?, raum?, o?}`).
  - **Sofort speichern:** `speichernSofortSync()` schreibt `S.daten` und die Notfallkopie synchron (localStorage + `api/state` per `fetch`), `speichern()` schreibt bei `!S.api` sofort synchron und spiegelt sonst synchron die Notfallkopie, `speichernJetzt()` aktualisiert sie ebenfalls; `standZeit = Date.now()` am laufenden Spiel. `window.__dartSofortSpeichern` nutzt `speichernSofortSync`.
  - **Notfallkopie:** `laufendNotfallSchreiben`/`Laden`/`Loeschen`/`Anwenden`; beim Start wird sie vor `normalisiere()` angewandt und ersetzt den Stand nur, wenn sie zur gleichen Spiel-ID gehört, noch nicht im `verlauf` steht und neuer ist. `visibilitychange` (hidden), `pagehide` und `beforeunload` speichern bei ausstehendem Timer sofort; der Server-POST nutzt `keepalive`.
  - **Start:** Bei laufendem Spiel (`sieger == null`) wird nicht mehr direkt gespielt, sondern `S.fortsetzen = {quelle:"lokal", spiel}` gesetzt, `S.tab = "spiel"`, `S.startAnsicht = "home"`; `history.scrollRestoration = "manual"` und `scrollTo(0,0)` (auch bei `pageshow`) sorgen dafür, dass der Hinweis oben sichtbar ist. Beendete Spiele (`sieger != null`) werden wie bisher geöffnet (`zeigeSieg()`), die Notfallkopie gelöscht und **kein** Hinweis gezeigt. Auto-Scoring startet nicht, solange `S.fortsetzen` offen ist.
  - **Karte `weiterKarteHtml()`:** Auf der Startseite direkt nach dem Hero (Hero zeigt `DART SCORER · V 2.9`), auf anderen Reitern oben über `#inhalt`; auf dem Spiel-Reiter mit offener Karte erscheint die Startseite statt des Spiels. Inhalt: Spieler, Modus/Regeln/Leg, Am Zug, Letzte Würfe (letzte volle Aufnahme und laufende Teil-Aufnahme), Handicap (Auto-Vorgabe und Startrest/Extra-Darts oder „Kein Handicap“), pro Spieler Wert (Rest/Punkte/Leben/Ziel je Modus), Legs, Statistik (Ø, Checkouts, 180er, Darts aus abgeschlossenen Aufnahmen) sowie **Weiterspielen** und **Verwerfen**.
  - **Aktionen:** `weiter-spielen` stellt das laufende Leg exakt wieder her (`S.fortsetzen = null`, `render()`, Scroll nach oben, ggf. Auto-Scoring starten), `weiter-verwerfen` löscht `laufendesSpiel` (und bricht ein laufendes Turnier-Match ab), Notfallkopie und Karte; `planeBot()`/`botWurfJetzt()` pausieren bei offener Karte; `spielStarten()` verweigert mit Toast, solange die Karte offen ist.
  - **Online:** `onlineLaufendLaden/Loeschen/Merken` speichern den Snapshot `{code, token, name, serverUrl, spiel, gespeichertAm}` in `onlineRaumUebernehmen` und optimistisch in `onlineStandSenden`; gelöscht bei beendetem Spiel/Verlassen. `onlineWiederherstellen()` zeigt bei laufendem Spiel im Raum die **Online-Weiterspielen-Karte** (kein Auto-Sprung), bei 404/403 den Hinweis „Der Online-Raum … existiert nicht mehr.“ mit **Lokal weiterspielen**/**Verwerfen**, bei Netzwerkfehler zusätzlich **Erneut versuchen** (`weiter-online-pruefen`). `onlineRaumWeg()` wird bei 404/403 im Poll während des Spiels genutzt, löscht die Sitzung, behält den Snapshot und zeigt dieselbe Karte. `weiter-lokal` (`weiterLokalAusOnline`) übernimmt den Spielstand als lokales Spiel und löscht Online-Snapshot/-Sitzung; `weiter-verwerfen` löscht Snapshot/Sitzung und meldet den Raum per `keepalive` ab.
  - `onlineBeendenLokal()` löscht den Online-Snapshot mit.
- `app/web/index.html`: `<style id="flightbull-2-9">` mit `.fb-weiter-*` (Karte, Badge, Hinweisbox, Zeilen, Spielerzeilen, Werte, Statistik-Hinweis, Knöpfe) im Stil aus 2.5.

## 2. Bildschirm wach halten

- `app/web/ui.js`: `wakeLockSollAn()` ist nur `true`, wenn die Seite sichtbar ist, `S.tab === "spiel"`, keine Weiterspielen-Karte offen, kein Live/Aufwärmen, kein offenes Modal (`#modal`), ein aktives Spiel mit `sieger == null` existiert und online weder Lobby noch `onlinePausiert()`. `wakeLockAktualisieren()` nutzt `navigator.wakeLock.request("screen")` (Sentinel mit `release`, `release`-Listener, Abbruch wenn der Zustand inzwischen false ist) und die Android-Bridge `FlightBullAndroid.bildschirmWach(boolean)`; alle Fehler/fehlende Unterstützung werden still ignoriert (keine Meldung, kein Toast, keine offene Promise-Rejection). `window.__dartWakeLockAktualisieren` ist für Android exportiert. Aufrufe: Ende von `render()`, `onlineStatusAktualisieren()`, `modal()`, `schliesseModal()`, bei `visibilitychange` sowie `pageshow`.
- `app/web/index.html`: keine sichtbare Änderung, da Wake Lock still arbeitet.
- `app/handy-app/src/de/dartabend/app/MainActivity.java`: Import `WindowManager`; `@JavascriptInterface bildschirmWach(final boolean an)` setzt/entfernt `FLAG_KEEP_SCREEN_ON` per `runOnUiThread`; in `onPause` wird das Flag gelöscht (und weiterhin `__dartSofortSpeichern` aufgerufen), neues `onResume` ruft `window.__dartWakeLockAktualisieren && window.__dartWakeLockAktualisieren()`.

## 3. Elo-Verlauf pro Spieler

- `app/web/logik.js`: neue Funktion `eloVerlauf(verlauf, name, opt)` (Export). Sie nutzt `eloBerechnen`; liefert `{ok, name, anzahl, punkte, allePunkte, start, aktuell, bester, delta10, letzte10, hinweis}`. `punkte` sind die letzten `maxPunkte` (Standard 20) gewerteten Spiele mit `{datum, elo, delta}`; `delta10` ist die Änderung aus den letzten bis zu 10 gewerteten Spielen (`aktuell − Stand davor`), Bots werden nicht geführt. Bei einem Spiel: `hinweis: "Erst ein gewertetes Spiel – der Elo-Verlauf erscheint ab dem zweiten Spiel."`; leer/Unrated: klarer Hinweis, `ok:false`.
- `app/test_logik.cjs`: 3 neue Tests (12 Spiele inkl. Unrated mit `maxPunkte 5`, ein Spiel, leer/Unrated/Bot) → **154 Tests**.
- `app/web/ui.js`: State `S.eloSpieler`, Aktion `elo-spieler`. In `statistikHtml()` folgt nach `eloKarteHtml()` die Karte `eloVerlaufKarteHtml()` mit Spieler-Chips (nur Menschen mit gewerteten Spielen), aktuellem Wert inkl. Liga/Startwert, Bestwert und Änderung der letzten 10 Spiele. `eloVerlaufSvg(daten)` zeichnet ein SVG (viewBox 380 × 208) mit dunklem Gitter, Achsen-/Datumsbeschriftung (13 px), weißer Linie, weißen Punkten und rotem letztem Punkt + rotem Wert (14,5 px); bis zu 20 Punkte, 3 Datumslabels bei vielen Spielen. Bei nur einem Spiel erscheint ein gestrichelter Hinweiskasten statt des Diagramms, ansonsten die Fußzeile „x gewertete Spiele · Start … · Unrated zählt nicht“.
- `app/web/index.html`: `<style id="flightbull-2-9">` für `.fb-elo-*`, `.elo-verlauf-svg`, `.elo-gitter`, `.elo-achse`, `.elo-linie`, `.elo-punkt(.letzter)`, `.elo-wert-label`; 3-spaltige KPI-Boxen, mobile Schriftgrößen unter 420 px.

## Version

- `web/ui.js` und `web/lokal.js`: `VERSION = "2.9"`; `app.py`: `VERSION = "2.9"`; `web/index.html`: Header `V 2.9`, Styles `flightbull-2-7`, `flightbull-2-8`, neu `flightbull-2-9`; `handy-app/bauen.sh`: `--version-code 21 --version-name "2.9"`.

## Verifikation mit echten Daten (Playwright, 390 × 844, Seed `designs/_daten.json`)

- **Lokal fortsetzen (echtes Neuladen mitten im Leg):** X01 501, Ein Leg, „Du“ gegen Bot Mittel: nach T20 · T20 · T20, Zug-Ende, Bot-Aufnahme und T20 · S20 war der Stand vor dem Reload Rest **241**, Werfer **Du**, `aufnahme` 2 Darts, `letzteAufnahme` der Bot. Nach `reload()`: Startseite mit Hero `FLIGHTBULL | DART SCORER · V 2.9`, Karte **Weiterspielen** oben (Rect top 80, `scrollY 0`, inView), Badge „Lokal gespeichert“, Modus, „Am Zug Du“, „Letzte Würfe Bot Mittel: … · Du: T20 · S20“, „Kein Handicap“, Statistik und Werte **241 REST · 0 LEGS** / Bot 418. „Weiterspielen“ → Karte weg, `laufendesSpiel` weiter Rest 241, `aktiv 0`, `aufnahme` 2, `letzteAufnahme` unverändert, Anzeige `DART 1 T20`, `DART 2 S20`, `DART 3 –`, kein Überlauf. Mit Seed `_daten.json` (Anna 1210 vs Bot Mittel 1200): automatisches Handicap **Elo-Unterschied 10 → Vorgabe 5**, Bot startet 496; Karte zeigt Anna 241 gegen Bot Mittel 451 und die Handicap-Zeile; auch dieses Bild ist als Galerie-Screen `weiter-spielen.png` geprüft.
- **Verwerfen:** „Verwerfen“ → Karte weg, `daten.laufendesSpiel = null`, `dart-abend-laufend-v1 = null`; nach Reload keine Karte und kein „WEITERSPIELEN“ mehr, Startseite normal.
- **Abgeschlossenes Spiel:** Seed auf Rest 40, Reload → Karte → „Weiterspielen“ → D20-Checkout → Sieg-Modal, `sieger: 0`, Notfallkopie gelöscht; nach Schließen und Reload erscheint das Ergebnis-Modal, aber **kein** Weiterspielen-Hinweis (`karte:false`, kein „WEITERSPIELEN“), kein Überlauf.
- **Online mit echtem Raum (XY447 / JJSXR, Host Anna + Gast Ben):** T20 eingegeben → Serverstand 441, Snapshot gespeichert. Reload → Karte oben (top 80), Badge **Online · JJSXR**, „Anna · Ben“, Rest 441/501, „Anna: T20“, „Weiterspielen“/„Verwerfen“; kein automatischer Sprung ins Spiel. „Weiterspielen“ → wieder im Raum, „Verbunden“, Rest 441, `DART 2`, T20 erhalten. Raum von beiden per `verlassen` geschlossen → Poll erhält 404 → Karte **Online-Spiel gespeichert · 501/301 · RAUM BEENDET** mit Hinweis „Der Online-Raum XY447 existiert nicht mehr. Du kannst das Spiel lokal weiterspielen oder verwerfen.“ und Knöpfen **Lokal weiterspielen**/**Verwerfen**, Sitzung gelöscht, Snapshot behalten, top 80/inView. „Lokal weiterspielen“ → lokales Spiel mit Rest 441, T20, `DART 2`, Online-Schlüssel gelöscht, Notfallkopie gesetzt; nach Reload lokale Karte „Lokal gespeichert“; „Verwerfen“ räumt auf. Zweiter Fall (Räume JJSXR): nach Reload Online-Karte, dann Raum geschlossen und **reload** → direkt Hinweis „existiert nicht mehr“ mit „Lokal weiterspielen“/„Verwerfen“ (kein „Erneut versuchen“ bei 404), „Verwerfen“ löscht Snapshot und Sitzung, Reload ohne Karte. Server danach 0 Räume.
- **Bildschirm wach (Stubs für `navigator.wakeLock` und `FlightBullAndroid`):** Startseite `req 0`, Bridge `[false]`; Spielstart → `request("screen")` (1), Bridge `[false,true]`; Zahnrad/Einstellungen (Pause) → `release` (1), Bridge false; „Spiel fortsetzen“ → neue Anfrage (2), Bridge true; Statistik-Reiter → `release` (2), Bridge false; zurück ins Spiel → Anfrage (3), Bridge true; `visibilitychange` hidden → `release` (3), Bridge false; visible → Anfrage (4), Bridge true. Silent-Fälle: `wakeLock.request` lehnt ab + Bridge wirft, sowie `navigator.wakeLock` fehlt/Bridge fehlt → Spiel und Einstellungen funktionieren, 0 JS-/Konsolenfehler, 0 `unhandledrejection`-Einträge, kein sichtbarer Hinweis.
- **Elo-Verlauf (Seed `_daten.json`, 21 Spiele):** Anna (10 Spiele): **1210**, Bestwert **1219**, letzte 10 **+10**, „Gold · Start 1200“, 9 unter Bestwert, 10 Punkte/Liniensegmente, 10 Kreise, roter letzter Punkt/Wert `1210`, Achsen 1180–1230, Daten 28.11./11.12./16.12., Chips Anna/David/Ben/Clara; Chip Ben: 1115, Bestwert 1200, **−85**, „8 von 10 Spielen“, 8 Punkte. Ein-Spiel-Seed (nur letztes Spiel Anna–Ben): 1220, Bestwert 1220, +20, **kein SVG**, Hinweis „Erst ein gewertetes Spiel – der Elo-Verlauf erscheint ab dem zweiten Spiel.“ Kein horizontaler Überlauf; Screens im 390-px-Layout visuell geprüft.
- **App-Sweep 390 × 844 (Seed):** Start, Turnier, Verlauf, Coach, Statistik, Wetten, Einstellungen, zurück zu Spiel, Online-Start, Botkarten, Daily: `scrollWidth == innerWidth == 390`, 0 JS-Fehler, 0 Konsolenfehler; Header/Hero `V 2.9`.
- **Galerie:** 5 neue Seiten aus 2.9 mit Kopfzeile V 2.9 aufgenommen (`weiter-spielen.png`, `weiter-online.png`, `weiter-online-weg.png`, `elo-verlauf.png`, `elo-verlauf-ein-spiel.png`, alle 488 × 1055); `_galerie_bauen.py` ergänzt, `designs/index.html` mit **97 Seiten** neu gebaut. Prüfung bei 390 und 1280 px: 97 Seiten, 0 kaputte Bilder, 0 JS-Fehler, 0 4xx/5xx, kein horizontaler Überlauf, Lightbox öffnet für neue Screens und schließt per Escape; `logo.png` unverändert. Die bisherigen 92 Seiten bleiben unverändert.

## Tests und APK

Alle vorhandenen Testläufe sind grün:
```
cd dart
node test_logik.cjs                    # Alle 154 Tests bestanden (3 neue für 2.9)
node test_lokal.cjs                    # Alle 7 Tests bestanden
node --check web/ui.js && node --check web/lokal.js && node --check web/logik.js   # OK
.venv/bin/python -m py_compile app.py vision.py scorer/*.py   # OK
.venv/bin/python test_live.py          # Ran 11 tests ... OK
.venv/bin/python test_vision.py        # Alle 7 Tests bestanden
.venv/bin/python scorer/test_scorer.py # Ran 17 tests ... OK
.venv/bin/python scorer/test_client.py # 21 bestanden, 0 fehlgeschlagen
.venv/bin/python scorer/dienst.py --selftest   # OK (JSON-Ausgabe)
```
- Neue Logik-Tests: `eloVerlauf` mit 12 Spielen inkl. Unrated und `maxPunkte:5` (aktueller Wert, Bestwert, Delta der letzten 10, Punkteanzahl), ein Spiel (Hinweis, kein Diagramm), leer/Unrated/Bot.
- APK: `JAVA_HOME=/tmp/dart-android/jdk bash handy-app/bauen.sh --version-code 21 --version-name "2.9"` → **`de.dartabend.app`, versionCode 21, versionName 2.9**, minSdk 24, target/compile 34, **440.771 Bytes**; `apksigner`: **Verifies** (v2 + v3, 1 Signer, `CN=Dart-Abend, O=Dart-Abend, C=DE`, Cert-SHA-256 `ba698b5989e75bcbfceb88d5ae237c44c52a7a274381a31b2faf83ba27d1ea0d`). In der APK: `assets/web/ui.js` und `lokal.js` `const VERSION = "2.9"`, `index.html` mit `V 2.9` und `flightbull-2-9`, `classes.dex` 18.936 Bytes mit `bildschirmWach`, `__dartWakeLockAktualisieren` und `__dartSofortSpeichern`; `javac` meldet nur die bekannte Deprecation-Notiz. `FlightBull.apk.idsig` mitgebaut; APK-SHA-256 `2beeb2b14bc29be3cda271ef3761f525300e31eb9b795bebf9df3a14adb113fe`.
- Server auf Port 3012 läuft mit **2.9** (`/api/online/status`: `version: "2.9"`, `raeume: 0`; `/api/info`: `version: "2.9"`). `daten/daten.json` unverändert (Sha256 `220e13354955009fe5d736422f95456c3ec5f1f7376fa4f6c6af1bf508aa1a36`), Sicherungen weiter 2 Dateien. Testdateien lagen nur unter `/tmp` bzw. temporär `.tmp-fb29` (gelöscht).

## Dateien

- `app/web/logik.js` (2.9: `eloVerlauf` + Export)
- `app/web/ui.js` (Version 2.9: Notfallkopie/Weiterspielen lokal + online, Online-Raum-weg, Wake Lock, Elo-Verlauf-Karte/SVG, Start/Render/Aktionen)
- `app/web/index.html` (Header V 2.9, `<style id="flightbull-2-9">`)
- `app/web/lokal.js` (Version 2.9)
- `app/app.py` (Version 2.9)
- `app/test_logik.cjs` (154 Tests, 3 neue für 2.9)
- `app/handy-app/bauen.sh` (versionCode 21, versionName 2.9), `handy-app/src/de/dartabend/app/MainActivity.java` (Bridge `bildschirmWach`, `FLAG_KEEP_SCREEN_ON` in `onResume`/`onPause`, `__dartWakeLockAktualisieren`)
- `app/designs/flightbull/` (5 neue 2.9-Bilder, 92 alte + `logo.png` unverändert)
- `app/designs/_galerie_bauen.py`, `app/designs/index.html` (97 Seiten)
- `app/FlightBull.apk`, `app/FlightBull.apk.idsig` (Version 2.9, versionCode 21, 440.771 Bytes)
- `app/ANLEITUNG.md` (Version 2.9, Abschnitt „Neu in Version 2.9“), `app/HANDOFF.md` (dieses Dokument)

## Offen / Hinweise

- **Echtes Android-Gerät:** APK 2.9 (versionCode 21) ist gebaut, signiert und geprüft, aber nicht auf einem Handy installiert. Offen ist insbesondere, ob `FLAG_KEEP_SCREEN_ON` den Bildschirm im echten WebView wach hält und wie sich die Screen Wake Lock API in einem echten mobilen Browser verhält; im Headless-Browser wurden Anfrage, Freigabe, Sichtbarkeitswechsel, Ablehnung, werfende Bridge und fehlende Unterstützung per Stub geprüft. Ebenfalls weiter nur auf echtem Gerät prüfbar: echter Android-Teilen-Dialog (Web Share API mit PNG), Backup-Speichern unter `Download/FlightBull`, Dateiauswahl beim Backup-Import und QR-Scan der Zuschauer-Anzeige.
- **Online-Snapshot:** Liegen gleichzeitig ein lokales laufendes Spiel und ein Online-Spielstand vor, hat die lokale Karte Vorrang (wie bisher `onlineWiederherstellen` nur ohne lokales laufendes Spiel angeboten wird). Nach „Lokal weiterspielen“ oder „Verwerfen“ wird der Online-Snapshot geräumt.
- **Netzwerkfehler beim Online-Wiederherstellen:** Zeigt die Karte mit „Erneut versuchen“; der Retry-Pfad ist im Code vorhanden (gleiche GET-Prüfung), der 404-Pfad (Raum weg) wurde mit echtem Raum auf dem Server geprüft.
- **Galerie:** 97 Seiten = 92 Seiten bis 2.8 + 5 neue 2.9-Seiten (Kopfzeile V 2.9). `logo.png` bleibt unverändert.
- **Server/Branch:** Server 3012 läuft mit Version 2.9, 0 Räume. Branch `freebuff/a2b1025d987f4cb2c60d8f83` (Main nicht angefasst).
