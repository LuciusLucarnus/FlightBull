# FlightBull Hardware

**Stand:** 16.12.2026

FlightBull Hardware ist die Hardware-Seite für die Dart-App **FlightBull**: drei Kameras sollen Würfe automatisch erkennen, und ein Sensor-Dart soll die Wurfgeschwindigkeit liefern. In dieser Runde gibt es **keine gekaufte oder gebaute Hardware**. Fertig sind:

1. **[Projektplan](docs/projektplan.md)** mit Architektur, Stufen, Stückliste mit Preisschätzungen (Preisstand 16.12.2026) und ehrlichen Grenzen.
2. **Kamera-Scoring-Werkzeug in Python** (`flightbull_scoring/`) mit Kalibrierung, Frame-Differenz, Linien-Fit, Fusion der drei Kameras, Feldzuordnung und JSON-Ausgabe – getestet mit **synthetischen Videos**.
3. **Sensor-Dart-Plan** ([docs/sensor-dart.md](docs/sensor-dart.md)) mit Schaltung, Kalibrierung, Testschlitten und Miniaturisierung sowie ein **Firmware-Grundgerüst** (`firmware/`), das per Host-Test geprüft ist und für den ESP32-C3 erfolgreich mit PlatformIO baut.
4. **App-Schnittstelle**: `throws.jsonl` pro Wurf und eine getestete HTTP-/SSE-Brücke (`serve`).

> **Wichtig:** Die synthetischen Ergebnisse beweisen nur die Software-Geometrie. Es gibt keine echte Trefferquote, keine echte Geschwindigkeitsmessung und keinen fertigen Sensor-Dart. Ein kaufbarer Sensor-Dart ist in dieser Runde nicht realistisch (Begründung im [Projektplan](docs/projektplan.md)).

---

## 1. Schnellstart

Voraussetzungen: Python 3.10 oder neuer und ein MJPG-fähiges OpenCV. Getestet mit Python 3.12, OpenCV 5.1, NumPy 2.5 und pytest 9.2.

```bash
cd hardware

# Einmalig: lokale Umgebung anlegen und Abhängigkeiten installieren
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt

# 1) Synthetische Testszene erzeugen (12 Würfe, 3 Kameras, 30 fps)
.venv/bin/python -m flightbull_scoring generate --out data/synthetic

# 2) Drei Kameras kalibrieren
.venv/bin/python -m flightbull_scoring calibrate --synthetic data/synthetic

# 3) Würfe auswerten (JSONL + Kontrollbilder)
.venv/bin/python -m flightbull_scoring process --synthetic data/synthetic --out data/results

# 4) Erkennung mit den bekannten Sollwerten vergleichen
.venv/bin/python -m flightbull_scoring evaluate \
  --truth data/synthetic/truth.json \
  --throws data/results/throws.jsonl \
  --out data/results/evaluation.json

# 5) Automatische Tests
.venv/bin/python -m pytest -q
```

Unter Windows heißen die Aufrufe `.venv\Scripts\python.exe -m flightbull_scoring ...`.

Die JSON-Ergebnisse dieses Laufs liegen unter `data/results/`; die großen Testmedien (Videos und PNG-Bilder) werden mit den Befehlen oben erzeugt:

| Prüfung | Ergebnis |
|---|---|
| Erkannte Felder | **12 von 12 richtig** (100,0 %) |
| Positionsfehler | Mittel **0,38 mm**, Maximum **0,69 mm** |
| Kameras pro Wurf | alle 3 Kameras genutzt |
| `pytest` | **63 Tests bestanden** |

Diese Zahlen gelten nur für die synthetische Szene. Die vollständige Tabelle steht in [`data/results/evaluation.json`](data/results/evaluation.json), die Würfe stehen in [`data/results/throws.jsonl`](data/results/throws.jsonl).

### Erzeugte Dateien

```text
data/synthetic/
  board_topdown.png                  Draufsicht der synthetischen Scheibe
  manifest.json                      Kameras, Clips, Zeitstempel (ohne Sollwerte)
  truth.json                         bekannte Sollpositionen (nur für Tests)
  calibration.json                   gelernte Homografien
  calibration/cam0.png ... cam2.png  Kalibrierbilder
  calibration/target_print_A4.svg    druckbares Kalibrierblatt (A4 quer, 100 %)
  calibration/target_print_280x180mm.png
  clips/throw_01_cam0.avi ...       12 Würfe x 3 Kameras, je 32 Frames
data/results/
  throws.jsonl                       eine JSON-Zeile pro Wurf
  evaluation.json                    Vergleich mit truth.json
  annotated/throw_01.png ...         Kontrollbilder (werden mit process erzeugt)
```

Im Repo liegen die JSON-Dateien, die Skripte, die Doku und die SVG-Druckvorlage. Die 36 AVI-Clips und 17 PNG-Bilder werden mit `generate` und `process` lokal erzeugt und sind nicht eingecheckt.

---

## 2. Projektaufbau

```text
hardware/
├── README.md                     diese Datei
├── requirements.txt
├── docs/
│   ├── projektplan.md            Architektur, Stufen, Stückliste, Grenzen, Schnittstelle
│   └── sensor-dart.md            Schaltung, Firmware, Kalibrierung, Testschlitten, Barrel
├── flightbull_scoring/
│   ├── board.py                  Ringe, Zahlen, Single/Double/Triple/Bull/Miss
│   ├── calibration.py            Marker erkennen, Homografie berechnen
│   ├── synthetic.py              Testboard, Kameras, Videos erzeugen
│   ├── detection.py              Frame-Differenz, Linien-Fit, Rückprojektion
│   ├── fusion.py                 Schnittpunkt, Konsens, Ausreißer verwerfen
│   ├── pipeline.py               Ablauf pro Wurf + Kontrollbilder
│   ├── evaluate.py               Vergleich mit Sollwerten
│   ├── protocol.py               JSON-Schema, Validierung
│   ├── server.py                 HTTP/SSE-Brücke für die App
│   └── cli.py                    Kommandozeile
├── tests/                        63 Tests (Board, Kalibrierung, Fusion, Pipeline, Server)
├── firmware/
│   ├── README.md                 Firmware-Anleitung, BLE-Protokoll, Grenzen
│   ├── requirements.txt          PlatformIO für den Build
│   ├── sensor_dart/              PlatformIO-Projekt (ESP32-C3, BMI160/MPU6050)
│   └── host_test/                C++-Host-Test für Schätzer + Paketformat
└── data/                         erzeugte Testdaten und Ergebnisse
```

---

## 3. So arbeitet das Kamera-Scoring

1. **Board-Geometrie:** Standard-Steel-Board in Millimetern. Ursprung ist die Boardmitte, `x` nach rechts, `y` nach oben. Die 20 liegt oben. Double 162–170 mm, Triple 99–107 mm, äußeres Bull bis 15,9 mm, inneres Bull bis 6,35 mm. Außerhalb von 170 mm: `MISS`.
2. **Kalibrierung:** Das Kalibrierblatt hat vier kodierte Marker (38 mm, Boardpositionen ±110 mm / ±65 mm). Pro Kamera werden die vier Marker erkannt, entzerrt und dekodiert. Aus den 16 Markerecken wird eine **Homografie** gelernt: Sie rechnet Bildpixel in Board-Millimeter um. Der Gegenprobe-Fehler wird als `reprojection_rmse_px` gespeichert.
3. **Synthetische Szene:** Drei Kameras sitzen 120° versetzt bei 72° Bildwinkel und etwa 47 cm Abstand. Eine Draufsicht der Scheibe wird perspektivisch projiziert. Ein Dart steckt senkrecht im Board und wird als 3D-Körper gezeichnet. Jedes Video hat 10 leere Frames, 14 Frames mit Dart und 8 leere Frames. Dazu kommen Helligkeitsschwankung, Sensorrauschen und MJPG-Kompression.
4. **Frame-Differenz:** Der Median der ersten leeren Frames ist das Vergleichsbild. Die Kanal-Differenz wird geschwellt und morphologisch geglättet. Ein Ereignis gilt als stabil, wenn es mehrere Frames lang genug Fläche hat. Der Median über die stabilen Frames unterdrückt Rauschen.
5. **Linien-Fit:** Aus der größten länglichen Silhouette wird mit `cv2.fitLine` die Dartachse gefittet. Die Form (Länge, Streckung) ergibt den `fit_score` zwischen 0 und 1. Angeschnittene Objekte am Bildrand werden verworfen.
6. **Rückprojektion:** Die Bildgerade wird mit der inversen Homografie in eine Gerade in der Board-Ebene umgerechnet. Eine Kamera kennt nur diese Gerade, nicht den Punkt darauf.
7. **Fusion:** Alle Paarschnitte und der gewichtete Ausgleich der Kameralinien sind Kandidaten. Bewertet wird, wie viele Kameralinien innerhalb der Konsensgrenze von **2,0 mm** liegen. Das beste Konsenspaar wird gewichtet neu ausgeglichen. So kann eine fehlerhafte Kamera verworfen werden; zwei Kameras reichen für einen Treffer, drei sind besser.
8. **Feldzuordnung:** Radius und Winkel ergeben `S5`, `T20`, `D16`, `25`, `50` oder `MISS`.
9. **Ausgabe:** `throws.jsonl` und ein Kontrollbild pro Wurf.

### Kalibrierung mit echten Kameras

Das Blatt [`data/synthetic/calibration/target_print_A4.svg`](data/synthetic/calibration/target_print_A4.svg) auf A4 quer mit **100 % / tatsächlicher Größe** drucken (nicht „an Seite anpassen“). Kontrolle mit Lineal: Die oberen beiden Tag-Mitten haben 220 mm Abstand, oben/unten 130 mm. Das Blatt flach und mittig auf das Board legen, jede Kamera einzeln fotografieren und `calibrate` mit den drei Bildern aufrufen. Die synthetischen Kalibrierbilder liegen bereits im gleichen Format vor.

**Noch nicht umgesetzt:** Live-Aufnahme von echten Webcams. Das Werkzeug verarbeitet derzeit Clips mit dem beschriebenen Ablauf (leer → Dart steckt → leer). Kameraanschluss, Dauerbetrieb mit mehreren Darts im Board, Armbewegungen und Linsenkorrektur sind die nächsten Schritte (Stufe 2 im Projektplan).

---

## 4. JSON-Ausgabe pro Wurf

Jede Zeile in `data/results/throws.jsonl` ist ein JSON-Objekt. So sieht Wurf 1 aus (gekürzt um die zweite und dritte Kamera):

```json
{
  "schema_version": "1.0",
  "event": "throw",
  "status": "ok",
  "event_id": "bfe51f74-89db-48a0-a09e-888a44fff3f7",
  "session_id": "synthetic-session-001",
  "throw_index": 1,
  "timestamp": "2026-12-16T12:00:00Z",
  "hit": {
    "call": "T20",
    "number": 20,
    "ring": "triple",
    "multiplier": 3,
    "score": 60,
    "x_mm": -0.02,
    "y_mm": 102.72
  },
  "fusion": {
    "confidence": 0.901,
    "spread_mm": 0.074,
    "rms_mm": 0.046,
    "agreement": true,
    "cameras_used": 3,
    "inlier_ids": ["cam0", "cam1", "cam2"],
    "agreement_threshold_mm": 2.0
  },
  "cameras": [
    {
      "camera_id": "cam0", "ok": true, "fit_score": 0.606, "residual_mm": 0.074,
      "used": true, "line_length_px": 130.0, "area_px": 2309, "aspect": 3.92,
      "event_frames": [10, 23], "error": null
    }
  ],
  "dart": null
}
```

| Feld | Bedeutung |
|---|---|
| `status` | `"ok"` oder `"detection_failed"`. Bei einem Fehler ist `hit` gleich `null`. Ein technischer Fehler wird nie als `MISS` ausgegeben. |
| `hit.call` | Kurzname des Feldes: `T20`, `D16`, `S5`, `25`, `50`, `MISS`. |
| `hit.number`, `hit.ring`, `hit.multiplier`, `hit.score` | Zahl (oder `null` bei Bull/Miss), Ring, Multiplikator, Punkte. |
| `hit.x_mm`, `hit.y_mm` | Trefferposition in Board-Millimetern. |
| `fusion.confidence` | Vertrauen 0..1 aus Linienqualität, Streuung und Kamerazahl. Kein gemessener Fehlerbalken. |
| `fusion.spread_mm` | Größter Abstand zwischen Fusionspunkt und genutzten Kameralinien. |
| `fusion.agreement`, `cameras_used`, `inlier_ids` | Konsens der Kameras. |
| `cameras[]` | Pro Kamera: Erkennung, Linienfit, Abstand zum Fusionspunkt, genutzt ja/nein. |
| `dart` | `null` oder Geschwindigkeitsobjekt mit `speed_mps`, `speed_kmh`, `source`, `quality`, `measured_at`, optional `device_id`. |

**Geschwindigkeiten werden nicht erfunden.** Ohne Sensor-Dart ist `dart` immer `null`. Wer eine Geschwindigkeitsdatei mitgibt, bekommt sie nur an den passenden `throw_index` gehängt:

```bash
.venv/bin/python -m flightbull_scoring process \
  --synthetic data/synthetic --out data/results_speed --speed-file speeds.jsonl
```

Beispiel für `speeds.jsonl` (Formbeispiel, keine Messung):

```json
{"throw_index": 1, "speed_mps": 18.0, "source": "imu", "quality": "ok", "measured_at": "2026-12-16T12:00:00Z"}
```

Das vollständige Schema steht in [docs/projektplan.md, Abschnitt 5](docs/projektplan.md#5-schnittstelle-zur-flightbull-app).

---

## 5. Schnittstelle für die FlightBull-App

### Variante A: Datei

`data/results/throws.jsonl` lesen: eine Zeile, ein JSON-Objekt. Neue Würfe werden angehängt.

### Variante B: HTTP + SSE

```bash
.venv/bin/python -m flightbull_scoring serve --throws data/results/throws.jsonl --host 127.0.0.1 --port 8765
```

| Methode | Pfad | Zweck |
|---|---|---|
| `GET` | `/health` | Status, Anzahl Würfe und wartende Geschwindigkeiten. |
| `GET` | `/api/v1/throws` | Alle Würfe; `?since=1` liefert nur Würfe mit `throw_index > 1`. |
| `GET` | `/api/v1/throws/latest` | Letzter Wurf. |
| `GET` | `/api/v1/throws/stream` | SSE-Stream: neue Würfe als `event: throw` mit JSON in `data:`. |
| `POST` | `/api/v1/speed` | Geschwindigkeit zuordnen. |

Beispiele mit `curl`:

```bash
curl http://127.0.0.1:8765/health
curl "http://127.0.0.1:8765/api/v1/throws?since=0"
curl -N http://127.0.0.1:8765/api/v1/throws/stream

# Geschwindigkeit einem vorhandenen Wurf zuordnen (18.0 ist nur ein Beispielwert):
curl -X POST http://127.0.0.1:8765/api/v1/speed \
  -H "Content-Type: application/json" \
  -d '{"speed_mps": 18.0, "source": "imu", "quality": "ok", "throw_index": 1}'
```

Wie die Zuordnung funktioniert:

- Mit `throw_index` wird die Geschwindigkeit direkt an diesen Wurf gehängt (`200`), außer er hat schon eine (`409`) oder existiert nicht (`404`).
- Ohne `throw_index`: Die Brücke verfolgt die JSONL-Datei. Kommt zuerst die Geschwindigkeit (`202`, wartet) und dann innerhalb des Zeitfensters ein neuer Wurf (`--speed-window`, Standard 3 s), wird sie an diesen Wurf gehängt. Kommt die Geschwindigkeit kurz nach einem frisch angehängten Wurf, wird sie an diesen unpaaren Wurf gehängt (`200`).
- Die Zuordnung passiert im Speicher. Die JSONL-Datei wird nicht umgeschrieben. Ein Neustart der Brücke liest die Datei neu.
- CORS ist offen (`*`), damit eine lokale App im Browser zugreifen kann.

Die Brücke ist automatisch getestet (GET, POST, SSE, Fehlercodes). Die BLE-Seite im Dart ist ein eigenes Paketformat (siehe [firmware/README.md](firmware/README.md)); ein fertiger BLE-zu-HTTP-Brückendienst ist noch nicht enthalten.

---

## 6. Sensor-Dart: Plan und Firmware

- **Plan:** [docs/sensor-dart.md](docs/sensor-dart.md) – Auswahl ESP32-C3 SuperMini + BMI160 (MPU6050 als Alternative), Schaltung mit TP4056, LDO, I²C-Pins und Akku-Schutz, BLE-Paket, Kalibrierung per Hochgeschwindigkeitskamera oder HB100-Radar, Messplan, Testschlitten → größeres Barrel → Miniaturisierung.
- **Firmware:** [firmware/README.md](firmware/README.md) – PlatformIO-Projekt (Platform `espressif32@9.0.0` gepinnt), I²C-Treiber für BMI160/MPU6050, 800-Hz-Rasterschleife, Zustandsautomat für Start/Freiflug/Aufprall/Ruhe, BLE-Notify mit JSON über die neue BLE-API (`#include <BLE.h>`).
- **Wichtig:** Die Firmware sendet ohne gültige Kalibrierung absichtlich `ok=0` und `v_mps=0.00`. Alle Schwellwerte sind Platzhalter. Es gibt keine erfundenen Messwerte.

Was am Firmware-Code geprüft wurde:

```bash
# 1) Reine C++-Logik + JSON-Paket mit synthetischen Zahlen
g++ -std=c++17 -Wall -Wextra -Werror \
  -Ifirmware/sensor_dart/src \
  firmware/sensor_dart/src/speed_estimator.cpp \
  firmware/sensor_dart/src/ble_packet.cpp \
  firmware/host_test/test_speed_estimator.cpp \
  -o /tmp/flightbull_host_test && /tmp/flightbull_host_test

# 2) Echter PlatformIO-Build für ESP32-C3 (Platform und Core einmalig installieren)
.venv/bin/python -m pip install -r firmware/requirements.txt
(cd firmware/sensor_dart && ../../.venv/bin/pio run)
```

Ergebnis: `HOST TEST PASSED: 38 checks` und `========================= [SUCCESS]` mit PlatformIO Core 6.2.0, `espressif32@9.0.0` (Arduino-ESP32 4.0.0), RAM 6,0 % und Flash 51,3 %. Build-Ordner und Toolchains sind nicht dauerhaft im Projekt; der Build erzeugt sie neu. **Nicht gelaufen:** Flashen, echte I²C-/BLE-Kommunikation, Akkulaufzeit, Wurfversuche. Die Befehle stehen in [firmware/README.md](firmware/README.md).

---

## 7. Grenzen – ehrlich gesagt

- **Nur Synthetik geprüft.** Die Videos werden vom eigenen Programm erzeugt. Es gibt keine Linsenverzerrung, keine Bewegungsschatten, keine Spiegelungen, keine Arme vor der Kamera, keine alten Darts im Board. Die echte Trefferquote ist unbekannt. „Bis 99 %“ ist ein Werbe-/Erfahrungswert von Autodarts, kein Messergebnis dieses Projekts.
- **Noch keine echten Kameras.** Der Code liest Videoclips, keine Webcam-Streams. Kalibrierung und Bildqualität an echten Kameras müssen zuerst getestet werden.
- **Kalibrierung ist empfindlich.** Ein Stoß an Kamera oder Board verschiebt die Zuordnung. Halterungen müssen steif sein, das Blatt muss plan liegen. Die 640×480-Synthetik erreicht 0,38 mm mittleren Fehler; echte Kameras mit Verzerrung, Rauschen und rollendem Verschluss werden schlechter sein.
- **Ein technischer Fehler ist kein Miss.** `detection_failed` mit `hit: null` ist bewusst getrennt von `MISS` (Dart außerhalb des Doppelrings). Das muss die App richtig anzeigen.
- **30-fps-Webcams reichen nicht für die Geschwindigkeit.** Bei 20 m/s liegt zwischen zwei Bildern etwa 0,67 m. Geschwindigkeit braucht Sensor-Dart oder Radar.
- **IMU misst keine Geschwindigkeit.** Sie misst Beschleunigung und Drehrate. Die Firmware berechnet daraus ein Impulsmerkmal und rechnet es erst mit einer Kalibrierung gegen eine Referenz in m/s um. Ohne Referenzmessungen gibt es keine gültige Geschwindigkeit.
- **HB100 allein reicht nicht.** Das Radar liefert ein Mikrovolt-Signal, das verstärkt, gefiltert und per FFT ausgewertet werden muss. Es sieht auch andere Bewegungen.
- **Miniaturisierung ist offen.** ESP32-C3-Breakout, BMI160-Modul, Akku und Ladeelektronik passen nicht in ein etwa 7 mm dünnes Barrel. Zuerst Testschlitten oder größeres Barrel. Ein fertiger Verkaufs-Dart braucht eigene Platine, Antennenkonzept, Gehäuse, Dauerfestigkeit, Akkusicherheit und CE-/Funkprüfungen.
- **Akku-Sicherheit:** LiPo nie quetschen, nicht unbeaufsichtigt laden, TP4056-Ladestrom für kleine Zellen anpassen. Alle Details im [Sensor-Dart-Dokument](docs/sensor-dart.md).
- **Keine Live-Trefferzuordnung über Zeitstempel:** Die synthetischen Würfe kommen als getrennte Clips. Die Wurf-Erkennung in einem durchgehenden Mehrkamera-Stream ist noch nicht gebaut.

---

## 8. Was als Nächstes kommt

1. **App-Anbindung:** JSONL oder HTTP/SSE in FlightBull einlesen und mit den Beispieldaten prüfen.
2. **Echte Kameras (Stufe 2):** drei Webcams + LED-Ring an steifen Halterungen, Kalibrierblatt drucken, erste 50–100 beschriftete Würfe aufnehmen und die echte Trefferquote messen. Erst dann über Live-Streams und Linsenkorrektur entscheiden.
3. **Sensor-Dart (Stufe 3):** ESP32-C3 + BMI160 auf Breadboard, Firmware flashen (Build ist grün), Schaltung und I²C prüfen, Rohdaten-Logger ergänzen, Testschlitten bauen. Referenz mit Hochgeschwindigkeitskamera oder HB100, 30–60 Würfe, lineare Kalibrierung mit Prüfmenge. `valid=true` erst eintragen, wenn echte Daten vorliegen.
4. **BLE-Brücke:** Paket `{"v":1,"seq":...,"v_mps":...,"ok":1}` vom Dart entgegennehmen und an `POST /api/v1/speed` weitergeben.
5. **Erst danach:** größeres Testbarrel, Schock-/Gewichtsmessung, Miniaturisierung, Feldtest.

---

## 9. Quellen und weitere Dokumente

- [Projektplan inkl. Stückliste und Quellen](docs/projektplan.md)
- [Sensor-Dart-Plan inkl. Schaltung, Kalibrierung und Quellen](docs/sensor-dart.md)
- [Firmware-Anleitung](firmware/README.md)
- [Ergebnisbericht der Demo](data/results/evaluation.json)
- [Autodarts DIY](https://autodarts.diy/) – Vorbild für 3-Kamera-Scoring mit LED-Ring
- [HB100-Datenblatt](https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/6360/HB100.pdf) – 10,525 GHz, 5 V, 30–40 mA, schwaches Doppler-Signal
- [BMI160-Datenblatt](https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bmi160-ds000.pdf) – ±16 g, Gyroskop, 1024-Byte-FIFO, typ. 925 µA
