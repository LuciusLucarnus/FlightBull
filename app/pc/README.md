# FlightBull für Windows, macOS und Linux (PC)

Flache Desktop-App für FlightBull: lokaler Server auf Port 3012, App im
eigenen Browserfenster, Live-Kamera-Scanner über `http://localhost:3012`,
Daten in `daten/` neben der App. Keine Installation, kein Python nötig.

| System | Download | Stand |
| --- | --- | --- |
| Windows 64-bit | [`pc/FlightBull.exe`](FlightBull.exe) (71.123.968 Bytes, 67,8 MiB, SHA-256 `394e3aee97228c49ee4f9333d68970f14d67465f9a458c873aa8481395297cec`) | 4.18, gebaut; Start unter Wine/Windows für 4.18 offen |
| Linux x86_64 | [`pc/FlightBull-linux-x86_64.tar.gz`](FlightBull-linux-x86_64.tar.gz) (94.109.105 Bytes, 89,8 MiB, SHA-256 `cc7733f6ff91e47da017c04d3d8d61d7edc3a1ee23b47461ba0b2b3696a4161a`) | Quellstand 4.24 mit Kennung 4.18, gebaut und headless gestartet und geprüft |
| macOS arm64 (Apple Silicon) | noch kein Download im Repo; auf einem Mac bauen mit [`pc/build_macos.command`](build_macos.command) → `pc/FlightBull-macOS-arm64.zip` | 4.18, Quellen aktualisiert, Bauweg ungeprüft (braucht Mac) |
| macOS x86_64 (Intel) | wie oben; `FB_ARCH=x86_64 bash pc/build_macos.command` → `pc/FlightBull-macOS-intel.zip` | 4.18, Quellen aktualisiert, Bauweg ungeprüft (braucht Mac) |

Direkte Download-Adressen im öffentlichen Repo:

- Windows: <https://github.com/LuciusLucarnus/FlightBull/raw/main/app/pc/FlightBull.exe>
- Linux: <https://github.com/LuciusLucarnus/FlightBull/raw/main/app/pc/FlightBull-linux-x86_64.tar.gz>

Die Windows- und Linux-Pakete heißen 4.18 und enthalten den Web-Stand 4.18
(Oberfläche und Server in `app/web/` und `app.py`). Der macOS-Bauweg
(`build_macos.command`) steht auf 4.18; gebaut wurde er nicht, dafür braucht
es einen Mac.

## Windows

1. **`FlightBull.exe`** herunterladen und z. B. in einen eigenen Ordner auf dem PC legen.
2. Doppelklick auf **`FlightBull.exe`**. Es erscheint **keine schwarze Konsole**.
3. Die App startet den lokalen Server auf **Port 3012** und öffnet
   `http://localhost:3012` in einem eigenen Fenster mit Microsoft Edge oder
   Google Chrome (`--app=http://localhost:3012`). Ist kein Edge/Chrome da,
   öffnet sich der Standardbrowser.
4. Beim ersten Start entpackt die Exe die eingebaute Laufzeit einmalig nach
   `%LOCALAPPDATA%\FlightBull\` (dauert ein paar Sekunden). Danach startet sie
   sofort.
5. Neben der Exe entsteht der Ordner **`daten`** mit Spielstand, Verlauf und
   Kameraeinrichtung. Sicherung: den Ordner `daten` kopieren.

Beim ersten Start fragt Windows vielleicht nach der Firewall. Erlaube den
Zugriff für private Netzwerke, dann kann auch das Handy die App im gleichen
WLAN öffnen (**Einstellungen → Am Handy spielen**).

## Linux (x86_64)

**Download:** [`pc/FlightBull-linux-x86_64.tar.gz`](FlightBull-linux-x86_64.tar.gz)
– **94.109.105 Bytes** (89,8 MiB), SHA-256
`cc7733f6ff91e47da017c04d3d8d61d7edc3a1ee23b47461ba0b2b3696a4161a`.

1. Paket herunterladen und entpacken: im Dateimanager Rechtsklick → „Hier
   entpacken“ oder `tar -xzf FlightBull-linux-x86_64.tar.gz`. Es entsteht der
   Ordner `FlightBull-linux-x86_64/` mit drei Dateien: `FlightBull`,
   `FlightBull.sh`, `FlightBull.desktop`.
2. Starten (das Paket ist ein `tar.gz`, kein AppImage – absichtlich, damit
   **kein FUSE** nötig ist):
   - **Doppelklick auf `FlightBull`** (die eigentliche App, ohne Terminal).
     Falls der Dateimanager nur fragt: „Ausführen“ wählen.
   - Alternativ **Doppelklick auf `FlightBull.sh`** (in GNOME: Rechtsklick →
     „Als Programm ausführen“; in KDE fragt er nach „Ausführen“).
   - Alternativ `FlightBull.desktop` (GNOME: Rechtsklick → „Allow Launching“ /
     „Als Programm zulassen“).
   - Oder im Terminal: `./FlightBull` – das Terminal darf danach zu sein, der
     Server läuft in einer eigenen Sitzung weiter.
3. Verhalten wie unter Windows:
   - Server auf **Port 3012**; ist er belegt, nimmt die App den nächsten freien
     Port (3013, 3014, …). Der Launcher findet einen schon laufenden eigenen
     Server und öffnet nur das Fenster.
   - Eigenes App-Fenster mit Google Chrome, Chromium, Microsoft Edge, Brave
     oder Vivaldi (`--app=http://localhost:3012/ --window-size=1280,900`), sonst
     Standardbrowser über `xdg-open`.
   - Erster Start: eingebaute Laufzeit wird einmalig nach
     `~/.local/share/FlightBull/runtime-4.18-<hash>` entpackt (bzw.
     `$XDG_DATA_HOME/FlightBull/…`; ca. 250 MB, dauert ~2 s). Danach sofort.
   - **`daten/`** entsteht neben `FlightBull` (Spielstand, Verlauf,
     Kameraeinrichtung). Sicherung: den Ordner `daten` kopieren.
   - Live-Scanner im Browserfenster über `http://localhost:3012`: Kamera
     erlauben, Kamera wählen, **Neu ausrichten**, leeres Board bestätigen.
     **Foto-Scannen** bleibt als Rückfallebene. Online zeigt weiter **Server
     noch nicht online**.
4. Voraussetzungen: 64-bit Linux (x86_64) mit glibc ≥ 2.17 und grafischer
   Oberfläche mit einem Browser. Kein Python, kein FUSE, keine Installation.
5. Hinweise: Es gibt keine Signatur (ähnlich wie bei Windows ohne
   SmartScreen-Freigabe). Das Paket nur aus diesem Repo laden. Manche Browser
   zeigen beim Download einen Hinweis „Datei aus dem Internet“. Wenn der
   Dateimanager `FlightBull.sh` im Texteditor öffnet, fehlt nur das
   Ausführungsrecht: Rechtsklick → Eigenschaften → Zugriffsrechte →
   „Ausführbar“ oder im Terminal `chmod +x FlightBull FlightBull.sh`.
   Beim ersten Start kann die Firewall (ufw/firewalld) fragen; für das Handy
   im gleichen WLAN Zugriff auf das private Netz/LAN erlauben.

## macOS (Apple Silicon und Intel)

**Hier liegt noch kein fertiges macOS-Paket im Repo**, weil in der
Bauumgebung kein Mac verfügbar war. Der Bauweg ist fertig und läuft auf einem
Mac per Doppelklick:

1. `app/pc/build_macos.command` auf den Mac holen (Repo klonen oder die Datei
   speichern) und im Finder **doppelklicken**. Es öffnet sich ein Terminal,
   das den Bau ausführt.
   Voraussetzungen: macOS 11+ (arm64) bzw. 12+ (Intel), Internet, `python3`
   mit pip (Xcode Command Line Tools: `xcode-select --install`), `curl`,
   `unzip`, `tar`.
2. Das Skript baut für die Architektur des Macs (auf Apple Silicon `arm64`,
   auf Intel `x86_64`):
   - lädt bei Bedarf Go 1.27.5 für macOS, CPython 3.12.10 von
     python-build-standalone und die passenden Räder numpy 1.26.4 und
     OpenCV 4.10.0.84 (headless),
   - baut den Go-Launcher (`launcher/macos/main.go`) mit eingebettetem
     `payload.tar.gz` (Python, numpy, OpenCV, `app.py`, `vision.py`, `web/`),
   - erzeugt `FlightBull.app` mit `Info.plist`
     (`CFBundleIdentifier de.dartabend.flightbull.pc`, Version 4.18,
     `CFBundleExecutable FlightBull`, `NSCameraUsageDescription`, Icon aus dem
     App-PNG falls `sips`/`iconutil` da sind) und signiert ad-hoc
     (`codesign --sign -`, kein Apple-Entwicklerkonto, keine Notarisierung),
   - packt das ZIP mit `ditto`: `app/pc/FlightBull-macOS-arm64.zip` bzw.
     `app/pc/FlightBull-macOS-intel.zip` und gibt Größe und SHA-256 aus.
   Für den jeweils anderen Chip (Cross-Build auf demselben Mac):
   `FB_ARCH=x86_64 bash pc/build_macos.command` (Intel) oder
   `FB_ARCH=arm64 bash pc/build_macos.command` (Apple Silicon).
3. ZIP entpacken und **`FlightBull.app`** per Doppelklick starten (nach dem
   ersten Öffnen, siehe Gatekeeper). Verhalten wie unter Windows/Linux:
   Server auf **Port 3012** (nächster freier Port), eigenes Chrome-/Edge-/
   Brave-Fenster (`--app=…`), sonst Standardbrowser (`open`), Laufzeit
   einmalig in `~/Library/Application Support/FlightBull/runtime-4.18-<hash>`,
   **`daten/`** neben `FlightBull.app`, Live-Scanner über
   `http://localhost:3012`.
4. **Gatekeeper-Hinweis (wichtig, da nicht notarisiert):** macOS blockiert
   den ersten Start einer App ohne Entwicklerkonto. So öffnen:
   - Im Finder mit **Rechtsklick (oder Control-Klick) → „Öffnen“** und im
     Dialog noch einmal **„Öffnen“** wählen.
   - Oder **Systemeinstellungen → Datenschutz & Sicherheit** → Abschnitt
     „Sicherheit“ → **„Trotzdem öffnen“**.
   Danach startet ein normaler Doppelklick. Falls die App nach dem Entpacken
   als „beschädigt“ erscheint, hilft `xattr -dr com.apple.quarantine
   FlightBull.app` im Terminal (gleicher Effekt wie Rechtsklick → Öffnen).
   Der Browser fragt beim ersten Live-Scanner nach der Kamera-Berechtigung;
   die `NSCameraUsageDescription` steht in der `Info.plist`.
5. **Ungetestet (ehrlich):** `build_macos.command` wurde **nicht** auf einem
   Mac ausgeführt. Geprüft wurde nur, dass `launcher/macos/main.go` sich unter
   Linux für macOS `arm64` und `x86_64` übersetzen lässt (Mach-O-Binaries) und
   dass die Shell-Syntax des Skripts stimmt (`bash -n`). Der komplette Bau, das
   `.app`-Bündel, die Ad-hoc-Signatur, Gatekeeper und der Start müssen einmal
   auf einem echten Mac laufen.

## Live-Scanner (alle Systeme)

Der Live-Scanner läuft im Browser-Fenster über `http://localhost:3012`:
Kamera erlauben, oben die Kamera wählen, einmal **Neu ausrichten**
(20 oben, 6 rechts, 3 unten, 11 links, leeres Board bestätigen), fertig.
**Foto-Scannen** bleibt als Rückfallebene. Online zeigt weiter
**Server noch nicht online**; es gibt kein Server-Adressfeld.

## Was steckt drin?

- **Windows (`FlightBull.exe`, 4.18):** Go-Startprogramm
  (`launcher/main.go`) mit eingebettetem `payload.zip`, Python 3.12.10
  (Windows, `pythonw.exe`), `app.py`, `vision.py`, `web/`, numpy 1.26.4,
  OpenCV 4.10.0.84 und Symbol/Manifest.
- **Linux (`FlightBull-linux-x86_64.tar.gz`, 4.18):** Go-Startprogramm
  (`launcher/linux/main.go`) mit eingebettetem `payload.tar.gz`,
  python-build-standalone CPython 3.12.10 (x86_64, glibc ≥ 2.17),
  `app.py`, `vision.py`, `web/`, numpy 1.26.4, OpenCV 4.10.0.84 (headless,
  ohne GUI-Module) sowie `FlightBull.sh` und `FlightBull.desktop`.
- **macOS (`FlightBull.app`, 4.18, Bau auf Mac):** Go-Startprogramm
  (`launcher/macos/main.go`) mit eingebettetem `payload.tar.gz`,
  python-build-standalone CPython 3.12.10 (arm64 oder x86_64), `app.py`,
  `vision.py`, `web/`, numpy 1.26.4, OpenCV 4.10.0.84 (headless), `Info.plist`,
  Icon, Ad-hoc-Signatur.

Alles läuft lokal. Es gibt keine Installation, keine Registry-Einträge, keine
Autostart-Einträge und keinen Dienst.

## Selbst bauen

**Windows (unter Linux):**

```bash
cd app
bash pc/build_windows_exe.sh
```

Der Build lädt Go, Python-Einbettung und die Windows-Räder beim ersten Lauf
nach `/tmp/fb-pc-build` (änderbar mit `BUILD_DIR=...`) und erzeugt
`pc/FlightBull.exe`. Voraussetzungen: `curl`, `python3` mit `pip`, `unzip`,
`tar`.

**Linux (unter Linux):**

```bash
cd app
bash pc/build_linux.sh
```

Lädt Go 1.27.5, python-build-standalone CPython 3.12.10 und die
Linux-Räder nach `/tmp/fb-pc-linux-build` (änderbar mit `BUILD_DIR=...`) und
erzeugt `pc/FlightBull-linux-x86_64.tar.gz`. Voraussetzungen: `curl`,
`python3` mit `pip`, `unzip`, `tar`, `gzip`.

**macOS (auf einem Mac):**

```bash
cd app
bash pc/build_macos.command                 # host-Architektur
FB_ARCH=x86_64 bash pc/build_macos.command  # Intel
FB_ARCH=arm64 bash pc/build_macos.command   # Apple Silicon
```

Baut nach `/tmp/fb-pc-macos-build` und schreibt
`pc/FlightBull-macOS-arm64.zip` bzw. `pc/FlightBull-macOS-intel.zip`.
Voraussetzungen: macOS, Xcode Command Line Tools (`python3`, `curl`, `unzip`,
`tar`), Internet. Das Skript ist ungeprüft (siehe oben).

## Getestet

**Windows (4.18, gebaut, nicht unter Wine oder auf Windows gestartet):** Gebaut mit `pc/build_windows_exe.sh` (Go 1.27.5, Python 3.12.10 embeddable, numpy 1.26.4, OpenCV 4.10.0.84, `app.py`, `vision.py`, `web/` 4.18, Launcher `runtime-4.18-`, Manifest `4.18.0.0`). `test_pc_exe.py` liest das eingebettete `payload.zip`: `web/` und `app.py` mit Stand 4.18 (`V 4.18`, `flightbull-4-18`, `VERSION = "4.18"`, `flightbull-shell-4.18.0`), kein 4.10/4.14/4.15/4.17-Rest, und prüft die Marker `runtime-4.18-` und `4.18.0.0`. Größe 71.123.968 B. Ein Start der 4.18-EXE unter Wine 10 oder auf echtem Windows und damit die Laufzeit `runtime-4.18-<hash>` stehen noch aus.

**Windows (4.17, unter Wine 10 auf Linux getestet):** Frischer Wine-Prefix,
EXE mit `FLIGHTBULL_NO_BROWSER=1` gestartet. Laufzeit (182 MB) nach
`%LOCALAPPDATA%\FlightBull\runtime-4.17-791fb5b41ce1` entpackt, Ordner
`daten/` neben der EXE angelegt. `/` 200 mit `V 4.17`, `/ui.js` 200 mit dem
Turnier-Code (`pokal-spielen`, `K.o.-Turnier`). Eingebettetes `payload.zip`
enthält `web/` und `app.py` mit Stand 4.17 (kein 4.10/4.14/4.15-Rest;
Manifest `4.17.0.0`). Nicht getestet bzw. nicht
wiederholt: echte Windows-10/11-Installation, echtes Edge-/Chrome-Fenster,
echte Webcam/Kamera-Berechtigung, Handy-Zugriff im WLAN, `POST /api/state`,
`test_vision.py` mit der eingebetteten Windows-Python-Laufzeit (zuletzt in
4.13: 9/9 grün).

**Linux (Quellstand 4.24 mit Kennung 4.18, in der Cloud-Linux-Umgebung gebaut und ohne Display gestartet):** Gebaut am 31.12.2026 mit `bash pc/build_linux.sh` (Go-Launcher, python-build-standalone CPython 3.12, numpy, OpenCV headless, `app.py` mit `/pose/`-Route, `vision.py`, `web/` mit Wurf-Analyse `wurf.js`, lokalen MediaPipe-Pose-Dateien unter `web/pose/`, den Stilblöcken bis `flightbull-4-23` und dem Schalter-Block `flightbull-4-24`, Launcher `runtime-4.18-`). Paket 94.109.105 B, SHA-256 `cc7733f6ff91e47da017c04d3d8d61d7edc3a1ee23b47461ba0b2b3696a4161a`; im Paket: `FlightBull` 98.717.856 B, `FlightBull.sh` 213 B, `FlightBull.desktop` 236 B; `payload.tar.gz` 88 MB. Entpackt nach `/tmp/fb-linux-test-424`, gestartet mit frischem `HOME` und `XDG_DATA_HOME`, `FLIGHTBULL_NO_BROWSER=1`, `FLIGHTBULL_NO_DIALOG=1`, `FLIGHTBULL_PORT=3137`:
- Laufzeit nach `$XDG_DATA_HOME/FlightBull/runtime-4.18-c8e8d53e915b` entpackt (Namensschema `runtime-4.18-`), nach 4 s antwortete der Server.
- `/api/info` 200 (`version` 4.18), `/` 200 mit den Stilblöcken `flightbull-4-20` bis `flightbull-4-24` und `fb-sw-knopf`, `/ui.js` 200 mit `schalterHtml` und `fbSchalterAnimieren`, `/logik.js` 200.
- Die Laufzeit lief bis zum Beenden auf Port 3137, danach war der Port zu.
- Nicht geprüft: echtes Browserfenster (kein Display, `FLIGHTBULL_NO_BROWSER=1`), `POST /api/state`, zweiter Start, `FlightBull.sh` aus einem anderen Verzeichnis; Schalter-Optik, Animation und Tastatur wurden nur im Browser-Test auf dem Quellstand geprüft (Playwright, 360 × 640).
- Der vorige 4.23-Build (94.115.729 B, SHA-256 `949371187510f9c1cbdf5ddc051d8ffe690f5ce341cc44aa7a5420d237f4821f`) wurde durch diesen Neubau ersetzt; der 4.22-Build (94.114.227 B) ist damit zwei Neubauten zurück.

**Linux (Quellstand 4.21 mit Kennung 4.18, in der Cloud-Linux-Umgebung gebaut und ohne Display gestartet):** Gebaut am 30.12.2026 mit `bash pc/build_linux.sh` (Go-Launcher, python-build-standalone CPython 3.12, numpy, OpenCV headless, `app.py`, `vision.py`, `web/` mit Gewinn-Entscheidung, Spielerkarten-Zone, Free/Pro, Avataren und wöchentlicher Coach-Auffüllung, Launcher `runtime-4.18-`). Paket 83.261.270 B, SHA-256 `d3bebf1e3e42fdc8b455abaff57b51b3275c19aa87aca4152b6bc7c5500f3fac`; im Paket: `FlightBull` 87.855.264 B, `FlightBull.sh` 213 B, `FlightBull.desktop` 236 B. Entpackt nach `/tmp/fb-linux-test-421`, gestartet mit frischem `HOME` und `XDG_DATA_HOME`, `FLIGHTBULL_NO_BROWSER=1`, `FLIGHTBULL_NO_DIALOG=1`, `FLIGHTBULL_PORT=3137`:
- Laufzeit nach `$XDG_DATA_HOME/FlightBull/runtime-4.18-0a48adebd46b` entpackt (Namensschema `runtime-4.18-`), nach 6 s antwortete der Server.
- `/api/info` 200, `/` 200 mit `V 4.18`, `flightbull-4-18`, `flightbull-4-19`, `flightbull-4-20` und dem neuen Stilblock `flightbull-4-21`, `/avatars/coach.svg` 200 mit `image/svg+xml`; `ui.js` enthält die Gewinn-Auswahl (`zeigeGewinnWahl`, `gewinnNeueRunde`, `fb-gewinn-wahl`), `logik.js` enthält `weiterSpielen: weiterSpielen` und `PRO_FREIER_BOT`.
- Die Laufzeit lief bis zum Beenden auf Port 3137, danach war der Port zu.
- Nicht geprüft: echtes Browserfenster (kein Display, `FLIGHTBULL_NO_BROWSER=1`), Kamera, `POST /api/state`, zweiter Start, `FlightBull.sh` aus einem anderen Verzeichnis.
- Der vorige 4.20-Build (83.260.633 B, SHA-256 `476bbd8288b2f957b2955506e9bf0a381a8b79ccc6c79c729d545078154d689e`) wurde durch diesen Neubau ersetzt.

**Linux (4.17, echt in der Cloud-Linux-Umgebung getestet):** Entpackt aus
`FlightBull-linux-x86_64.tar.gz`, `./FlightBull` mit
`FLIGHTBULL_NO_BROWSER=1` in frischem `HOME`/`XDG_DATA_HOME` gestartet
(Standardport 3012):
- Laufzeit nach `$XDG_DATA_HOME/FlightBull/runtime-4.17-3012ea5cca3b`
  entpackt (243 MB), nach 2 s lief der Server.
- `/` 200 (`V 4.17`), `/ui.js` 200 mit dem Turnier-Code (`pokal-spielen`,
  `K.o.-Turnier`), `/api/state` 200 mit leerem Ausgangszustand.
- Die App lief bis zum Beenden auf Port 3012, danach war der Port zu.
- Eingebettetes `payload.tar.gz` enthält `web/` und `app.py` mit Stand 4.17
  (kein 4.10/4.14/4.15-Rest, geprüft mit `test_pc_exe.py`).
- Größen: `FlightBull` 87.826.592 B, `FlightBull.sh` 213 B,
  `FlightBull.desktop` 236 B; Paket 83.234.316 B.
- Nicht in diesem 4.17-Lauf wiederholt: `POST /api/state`, `test_vision.py`
  mit der gebündelten Laufzeit (in 4.13: 9/9 grün), zweiter Start,
  `FlightBull.sh` aus einem anderen Verzeichnis.

**macOS (4.18, Quellen aktualisiert, nicht gebaut):** Auf dieser Maschine fehlt ein Mac: kein Darwin-System, keine Xcode Command Line Tools, kein `codesign`, kein `ditto`. `pc/build_macos.command` bricht auf Linux sofort ab (`Dieses Skript baut die macOS-App und läuft nur auf einem Mac.`, Exit 1). Deshalb gibt es kein macOS-Paket im Repo. Der Befehl auf einem Mac im geklonten Repo: `cd app && bash pc/build_macos.command` (für Intel zusätzlich `FB_ARCH=x86_64 bash pc/build_macos.command`). Er erzeugt `pc/FlightBull-macOS-arm64.zip` bzw. `pc/FlightBull-macOS-intel.zip`. Geprüft sind nur die Quellen: `pc/build_macos.command` (`APP_VERSION="4.18"`, Info.plist mit `CFBundleVersion` und `CFBundleShortVersionString` 4.18, `GOOS=darwin`), `pc/launcher/macos/main.go` (`runtime-4.18-`). Der Rest (Bau auf dem Mac, `.app`, Ad-hoc-Signatur, Gatekeeper, Start, Kamera) ist offen. Eine GitHub-Action ist nicht eingerichtet; sie ließe sich ohne Push nicht prüfen.

## Was Lukas tun muss

1. **Linux:** `FlightBull-linux-x86_64.tar.gz` auf einem echten Linux-Desktop
   herunterladen, entpacken und per Doppelklick auf `FlightBull` starten
   (Browserfenster, Kamera, `daten/` prüfen). Ohne Display ist das Paket
   bereits gestartet und geprüft (siehe oben).
2. **macOS:** Einmal auf einem Mac im geklonten Repo
   `cd app && bash pc/build_macos.command` (und für Intel ggf.
   `FB_ARCH=x86_64 bash pc/build_macos.command`) laufen lassen. Das
   entstehende `FlightBull-macOS-arm64.zip` bzw. `-intel.zip` prüfen
   (Rechtsklick → Öffnen, Start, Kamera-Scanner, `daten/` neben der App),
   ins Repo unter `app/pc/` legen und in der Landing Page verlinken. Das ZIP
   sollte unter GitHubs 100-MB-Grenze bleiben (Payload wie Linux ca. 80 MB).
3. Die Pakete: Android `app/FlightBull.apk` 585.827 Bytes
   (SHA-256 `299b65b60df1a3c25a8f384976165ab15f995131e7b3ea68aad4357e14b58ac8`),
   `app/FlightBull.aab` 574.129 Bytes (SHA-256
   `3f29b95e207ce4f5de1827bb620f90cc7b4054bfcd32205f55777349edc6442e`),
   `app/FlightBull.apk.idsig` 13.746 Bytes (SHA-256
   `de125e22593454a6a3dd42b47e3e8923d6f607e65a5485bf042f23480b9978d8`);
   Zertifikat-SHA-256 `ba698b5989e75bcbfceb88d5ae237c44c52a7a274381a31b2faf83ba27d1ea0d`,
   mit dem echten Keystore gebaut. Windows `app/pc/FlightBull.exe` 71.123.968
   Bytes (SHA-256 `394e3aee97228c49ee4f9333d68970f14d67465f9a458c873aa8481395297cec`).
   Android-APK, AAB und Windows-EXE sind unverändert der frühere 4.18-Build ohne
   Free/Pro, Avatare, wöchentliche Coach-Auffüllung, Spielerkarten-Zone, Gewinn-Entscheidung,
   Wurf-Analyse, rollende Ziffern und Schiebeschalter. Linux
   `app/pc/FlightBull-linux-x86_64.tar.gz` 94.109.105 Bytes (SHA-256
   `cc7733f6ff91e47da017c04d3d8d61d7edc3a1ee23b47461ba0b2b3696a4161a`) wurde
   am 31.12.2026 aus dem Quellstand 4.24 gebaut und trägt weiter die Kennung 4.18.
   Die Landing Page nennt Android, Windows und Linux 4.18.
