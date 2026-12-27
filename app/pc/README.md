# FlightBull für Windows, macOS und Linux (PC)

Flache Desktop-App für FlightBull: lokaler Server auf Port 3012, App im
eigenen Browserfenster, Live-Kamera-Scanner über `http://localhost:3012`,
Daten in `daten/` neben der App. Keine Installation, kein Python nötig.

| System | Download | Stand |
| --- | --- | --- |
| Windows 64-bit | [`pc/FlightBull.exe`](FlightBull.exe) (71.096.320 Bytes, 67,8 MiB, SHA-256 `a6e9941498158a2ac9a5de7e31d31428a037cde90d440c4349a2b00c0e972c81`) | 4.14, gebaut und unter Wine getestet |
| Linux x86_64 | [`pc/FlightBull-linux-x86_64.tar.gz`](FlightBull-linux-x86_64.tar.gz) (83.209.442 Bytes, 79,4 MiB, SHA-256 `c5b463987b66ac0c67dbacd27d1ad238d7677c95954be1d3540e0403d0f37dc5`) | 4.14, gebaut und getestet |
| macOS arm64 (Apple Silicon) | noch kein Download im Repo; auf einem Mac bauen mit [`pc/build_macos.command`](build_macos.command) → `pc/FlightBull-macOS-arm64.zip` | 4.14, Bauweg ungeprüft (braucht Mac) |
| macOS x86_64 (Intel) | wie oben; `FB_ARCH=x86_64 bash pc/build_macos.command` → `pc/FlightBull-macOS-intel.zip` | 4.14, Bauweg ungeprüft (braucht Mac) |

Direkte Download-Adressen im öffentlichen Repo:

- Windows: <https://github.com/LuciusLucarnus/FlightBull/raw/main/app/pc/FlightBull.exe>
- Linux: <https://github.com/LuciusLucarnus/FlightBull/raw/main/app/pc/FlightBull-linux-x86_64.tar.gz>

Die PC-Pakete heißen 4.14 und enthalten den Web-Stand 4.14 (Oberfläche und
Server in `app/web/` und `app.py`).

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
– **83.209.442 Bytes** (79,4 MiB), SHA-256
`c5b463987b66ac0c67dbacd27d1ad238d7677c95954be1d3540e0403d0f37dc5`.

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
     `~/.local/share/FlightBull/runtime-4.14-<hash>` entpackt (bzw.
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
     (`CFBundleIdentifier de.dartabend.flightbull.pc`, Version 4.14,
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
   einmalig in `~/Library/Application Support/FlightBull/runtime-4.14-<hash>`,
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

- **Windows (`FlightBull.exe`, 4.14):** Go-Startprogramm
  (`launcher/main.go`) mit eingebettetem `payload.zip`, Python 3.12.10
  (Windows, `pythonw.exe`), `app.py`, `vision.py`, `web/`, numpy 1.26.4,
  OpenCV 4.10.0.84 und Symbol/Manifest.
- **Linux (`FlightBull-linux-x86_64.tar.gz`, 4.14):** Go-Startprogramm
  (`launcher/linux/main.go`) mit eingebettetem `payload.tar.gz`,
  python-build-standalone CPython 3.12.10 (x86_64, glibc ≥ 2.17),
  `app.py`, `vision.py`, `web/`, numpy 1.26.4, OpenCV 4.10.0.84 (headless,
  ohne GUI-Module) sowie `FlightBull.sh` und `FlightBull.desktop`.
- **macOS (`FlightBull.app`, 4.14, Bau auf Mac):** Go-Startprogramm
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

**Windows (4.14, unter Wine 10 auf Linux getestet):** Frischer Wine-Prefix,
Start der EXE aus leerem Ordner, Entpacken der Laufzeit (182 MB) nach
`%LOCALAPPDATA%\FlightBull\runtime-4.14-7a7cf7601ba8`, Server auf Port 3112
(Test-Port): `/api/info` meldet Version 4.14 und `pfad` = `Z:\…\daten` neben
der Exe, `/` enthält `V 4.14` und `flightbull-4-14`, `/ui.js`
`VERSION = "4.14"`, `/lokal.js` 4.14, `/sw.js` `flightbull-shell-4.14.0`,
`/logik.js`, `/manifest.webmanifest`, `/api/state` und `/api/kamera/status`
200; `POST /api/state` schreibt `daten/daten.json` (412.294 B mit Beispieldaten,
gültiges JSON). Eingebettetes `payload.zip` enthält `web/` und `app.py`
byte-gleich zum Stand 4.14 (kein 4.13-Rest); Manifest `4.14.0.0`. Die 9
`test_vision.py`-Tests mit der eingebetteten Windows-Python-Laufzeit wurden in
4.14 nicht wiederholt (in 4.13: 9/9 grün). Nicht getestet: echte
Windows-10/11-Installation, echtes Edge-/Chrome-Fenster, echte
Webcam/Kamera-Berechtigung und Handy-Zugriff im WLAN.

**Linux (4.14, echt in der Cloud-Linux-Umgebung getestet):** Entpackt aus
`FlightBull-linux-x86_64.tar.gz`, `./FlightBull` mit
`FLIGHTBULL_NO_BROWSER=1` auf Test-Port 3113 gestartet:
- Laufzeit nach `$XDG_DATA_HOME/FlightBull/runtime-4.14-71af0f56d0ed`
  entpackt (243 MB).
- `/` 200 (`V 4.14`, `flightbull-4-14`), `/ui.js` 200 (`VERSION = "4.14"`),
  `/sw.js` 200 (`flightbull-shell-4.14.0`), `/api/state` 200, `/api/info` 200
  mit `version` = `4.14` und `pfad` = `…/FlightBull-linux-x86_64/daten`.
- `daten/` wird neben der App angelegt; Speichern über `POST /api/state`
  schreibt `daten/daten.json` (gültiges JSON; mit Beispieldaten 412.294 B).
- Eingebettetes `payload.tar.gz` enthält `web/` und `app.py` byte-gleich zum
  Stand 4.14 (kein 4.13-Rest).
- Größen: `FlightBull` 87.802.016 B, `FlightBull.sh` 213 B,
  `FlightBull.desktop` 236 B; Paket 83.209.442 B.
- Nicht in diesem 4.14-Lauf wiederholt: `test_vision.py` mit der gebündelten
  Laufzeit (in 4.13: 9/9 grün), zweiter Start, `FlightBull.sh` aus einem
  anderen Verzeichnis.

**macOS (4.14, nicht getestet):** Kein Mac vorhanden. Geprüft nur: Go-Launcher
lässt sich unter Linux für `darwin/arm64` und `darwin/amd64` übersetzen
(Mach-O 64-bit, PIE); `bash -n pc/build_macos.command` OK; Info.plist-Vorlage
enthält `NSCameraUsageDescription`, `CFBundleExecutable`, Version 4.14. Der
Rest (Bau auf dem Mac, `.app`, Ad-hoc-Signatur, Gatekeeper, Start, Kamera)
ist offen.

## Was Lukas tun muss

1. **Linux:** `FlightBull-linux-x86_64.tar.gz` auf einem echten Linux-Desktop
   herunterladen, entpacken und per Doppelklick auf `FlightBull` starten
   (Browserfenster, Kamera, `daten/` prüfen). Download-Adresse an die Landing
   Page geben (der andere Chat baut den Download-Bereich).
2. **macOS:** Einmal auf einem Mac im geklonten Repo
   `bash app/pc/build_macos.command` (und für Intel ggf.
   `FB_ARCH=x86_64 bash app/pc/build_macos.command`) laufen lassen. Das
   entstehende `FlightBull-macOS-arm64.zip` bzw. `-intel.zip` prüfen
   (Rechtsklick → Öffnen, Start, Kamera-Scanner, `daten/` neben der App),
   ins Repo unter `app/pc/` legen und in der Landing Page verlinken. Das ZIP
   sollte unter GitHubs 100-MB-Grenze bleiben (Payload wie Linux ca. 80 MB).
3. Alle Pakete sind jetzt 4.14: Android (vc35) `app/FlightBull.apk`
   561.251 Bytes (SHA-256 `08516ccc24580da7ba38799c2e029589ddb3f34b1653d1941c8d4ba1a2d846d7`),
   `app/FlightBull.aab` 549.546 Bytes (SHA-256
   `24f8f756450cce3aea030770024f28e8e0204ea1d157acc7fef96673e541ce73`),
   `app/FlightBull.apk.idsig` 13.746 Bytes (Zertifikat-SHA-256
   `ba698b5989e75bcbfceb88d5ae237c44c52a7a274381a31b2faf83ba27d1ea0d`);
   Windows `app/pc/FlightBull.exe` 71.096.320 Bytes (SHA-256
   `a6e9941498158a2ac9a5de7e31d31428a037cde90d440c4349a2b00c0e972c81`);
   Linux `app/pc/FlightBull-linux-x86_64.tar.gz` 83.209.442 Bytes (SHA-256
   `c5b463987b66ac0c67dbacd27d1ad238d7677c95954be1d3540e0403d0f37dc5`).
   Die Landing Page nennt bei Android, Windows und Linux 4.14.
