# FlightBull für Windows (PC)

**Download:** [`pc/FlightBull.exe`](FlightBull.exe) – 64-bit Windows, ca. 68 MB, keine Installation, kein Python nötig.

Direkte Download-Adresse im öffentlichen Repo:
<https://github.com/LuciusLucarnus/FlightBull/raw/main/app/pc/FlightBull.exe>

## Starten

1. `FlightBull.exe` herunterladen und z. B. in einen eigenen Ordner auf dem PC legen.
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

## Live-Scanner

Der Live-Scanner läuft im Browser-Fenster über `http://localhost:3012`:
Kamera erlauben, oben die Kamera wählen, einmal **Neu ausrichten**
(20 oben, 6 rechts, 3 unten, 11 links, leeres Board bestätigen), fertig.
**Foto-Scannen** bleibt als Rückfallebene. Online zeigt weiter
**Server noch nicht online**; es gibt kein Server-Adressfeld.

## Was steckt drin?

- Go-Startprogramm (`launcher/main.go`) mit eingebettetem `payload.zip`
- Python 3.12.10 (Windows, ohne Konsolenfenster `pythonw.exe`)
- `app.py`, `vision.py`, `web/`, numpy 1.26.4 und OpenCV 4.10.0.84
- Symbol `../icon.ico` und Manifest

Alles läuft lokal. Es gibt keine Installation, keine Registry-Einträge und
keinen Autostart.

## Selbst bauen (unter Linux)

```bash
cd app
bash pc/build_windows_exe.sh
```

Der Build lädt Go, Python-Einbettung und die Windows-Räder beim ersten Lauf
nach `/tmp/fb-pc-build` (änderbar mit `BUILD_DIR=...`) und erzeugt
`pc/FlightBull.exe`. Voraussetzungen: `curl`, `python3` mit `pip`, `unzip`,
`tar`.

## Getestet

Unter Wine 10 (Windows-10-Umgebung) auf Linux: Start der EXE, Entpacken der
Laufzeit, Server auf Port 3112 (Test-Port; Port 3012 war in der Bauumgebung
durch einen fremden Testserver belegt), `index.html`, JS/CSS/SVG/Icons,
`/api/state`, `/api/info`, `/api/kamera/status`, Speichern von `daten.json`
neben der Exe, zweiter Start (0,2 s), Ausweichen auf den nächsten freien Port,
Playwright-UI-Test (390×844 und 1280×900) und die 9 `test_vision.py`-Tests
mit der eingebetteten Windows-Python-Laufzeit.

Nicht getestet: echte Windows-10/11-Installation, echtes Edge-/Chrome-Fenster,
echte Webcam/Kamera-Berechtigung und Handy-Zugriff im WLAN.
