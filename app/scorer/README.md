# FlightBull Kamera-Scorer

Eigenständiger lokaler Dienst für das Auto-Scoring von FlightBull (Version 1.9).
Er läuft auf einem Laptop oder Mini-PC neben der Scheibe, bekommt Bilder von
drei USB-Webcams (120° versetzt) und schickt jeden erkannten Wurf per
HTTP/SSE an die App. Die App trägt den Wurf automatisch in das laufende Spiel
ein. Alles läuft im eigenen Netz, ohne Cloud und ohne Anmeldung.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `board.py` | Dartboard-Geometrie: Ringe, 20 Zahlen, Single/Double/Triple/Bull/Miss |
| `kalibrierung.py` | Kalibrierblatt (SVG/PNG), Marker-Erkennung, Homographie je Kamera |
| `simulation.py` | Synthetische Kameras, Bildverarbeitung, Fusion und Messwerte |
| `dienst.py` | HTTP-/SSE-Server auf Port 8765, CLI, Zustand, Kalibrierung/Referenz |
| `test_scorer.py` | Unit- und API-Tests (unittest) |
| `test_client.py` | Test-Client für die App-Seite ohne echte Hardware |
| `__init__.py` | Paketkennung, Version |

Voraussetzungen: Python 3 mit `opencv-python-headless` (oder
`opencv-python`), `numpy` und `pillow` (siehe `app/requirements.txt`).
Beispiel im Projektordner:

```bash
app/.venv/bin/python app/scorer/dienst.py --sim
```

## Start

### Simulationsmodus (ohne Kameras)

```bash
python scorer/dienst.py --sim
# oder ohne --kameras (dann startet automatisch der Simulationsmodus):
python scorer/dienst.py
```

Der Dienst erzeugt synthetische Würfe an bekannten Positionen und schickt sie
durch denselben Bildverarbeitungsweg wie im Kameramodus: drei perspektivische
Kamerabilder, Rauschen, Frame-Differenz gegen die leere Referenz, Kontur/Tip,
Homographie zurück auf die Board-Ebene, Median-Fusion der drei Kameras und
Segmentzuordnung. Kalibrierung und Referenz werden synthetisch gesetzt.
Die Ausgabe ist immer als `synthetisch: true` gekennzeichnet.

### Kameramodus (echte Hardware)

Hardware-Aufbau:

- Drei USB-Webcams, 120° versetzt um die Scheibe (linke, mittlere, rechte
  Kamera), jeweils mit freier Sicht auf das Board.
- Ringlicht gleichmäßig vor der Scheibe, kein Gegenlicht, keine Reflexionen.
- Kameras fest montiert, damit sich die Perspektive nicht verändert.
- Rechner (Laptop/Mini-PC) mit Python und OpenCV, per WLAN/LAN mit dem
  Gerät der App verbunden.

```bash
python scorer/dienst.py --kameras 0,1,2 --host 0.0.0.0 --port 8765
```

Ohne `--sim` und mit drei Kameraindizes startet der Kameramodus. Die App
verbindet sich mit `http://<IP-des-Rechners>:8765`. Der Port 8765 muss in der
Firewall für das lokale Netz freigegeben sein.

## Kalibrierung und Referenz

1. **Kalibrierblatt** herunterladen: `GET /api/kalibrierblatt` (SVG) bzw.
   `GET /api/kalibrierblatt?format=png`, oder per CLI:
   `python scorer/dienst.py --kalibrierblatt /tmp/flightbull-kalibrierblatt.svg`
   (auch `.png` möglich). Das Blatt ist A4 (210 × 297 mm) und muss mit
   **100 %** gedruckt werden (nicht „auf Seite einpassen“).
2. Blattmittig auf die Boardmitte legen, **20 oben**. Die vier schwarzen
   Marker liegen jeweils 80 mm von der Blattmitte entfernt und müssen in allen
   drei Kameras sichtbar sein.
3. In der App (oder per `POST /api/kalibrieren`) kalibrieren. Der Dienst
   erkennt die vier Marker je Kamera, berechnet die Homographie auf die
   Board-Ebene und meldet den Reprojektionsfehler in Millimetern. Fehlen
   Marker, kommt HTTP 422 mit deutscher Meldung.
4. Kalibrierblatt entfernen, Board leeren und `POST /api/referenz` senden.
   Damit wird die leere Scheibe als Referenz für die Frame-Differenz
   gespeichert.
5. Testwurf über die App oder `POST /api/testwurf` auslösen.

Der Kameramodus ist mit synthetischen Bildern getestet. Echte Webcams,
Beleuchtung, USB-Bandbreite und Verschlusszeiten müssen auf der Zielhardware
geprüft und ggf. nachjustiert werden.

## HTTP- und SSE-Schnittstelle

Standardbasis: `http://127.0.0.1:8765` (oder Rechner-IP). Alle Antworten
setzen `Access-Control-Allow-Origin: *`; `OPTIONS` wird beantwortet.

| Methode | Pfad | Aussage |
| --- | --- | --- |
| GET | `/` , `/api/status` | Status: `ok`, `dienst`, `version`, `simuliert`, `kalibriert`, `referenz`, `kameras`, `letzter_wurf`, `anzahl_wuerfe` |
| GET | `/api/stream` | SSE-Stream; beim Verbinden `event: status`, dann `event: wurf` oder `event: nicht_erkannt`, Keepalive `: ping` |
| GET | `/api/letzter` | letzter Wurf oder `wurf: null` |
| GET | `/api/vorschau` | JPEG-Standbild (`?kamera=0..2&t=...`), auch als Platzhalter verfügbar |
| GET | `/api/kalibrierblatt` | Kalibrierblatt als SVG (`?format=png` für PNG) |
| GET | `/api/messwerte` | synthetische Messwerte (`?neu=1` neue Messung) |
| POST | `/api/kalibrieren` | Kalibrierung (Simulation oder drei Kamerabilder; optional `{"bilder":[base64,...]}`) |
| POST | `/api/referenz` | leere Referenz aufnehmen |
| POST | `/api/testwurf` | Testwurf; Body optional `{"fall":"treffer"|"miss"|"nicht_erkannt","x_mm":..,"y_mm":..}` |
| POST | `/api/wurf` | externen Wurf einliefern (wird gespeichert und per SSE gesendet) |

### Wurf-JSON

```json
{
  "id": "w-000001",
  "zeit": "2026-12-16T09:46:29.193Z",
  "timestamp": 1797414389.193,
  "segment": "Triple",
  "nummer": 20,
  "punkte": 60,
  "ring": "triple",
  "koordinaten": {"x_mm": 0.0, "y_mm": -103.9, "x_norm": 0.0, "y_norm": -0.611},
  "erkannt": true,
  "quelle": "simulation",
  "synthetisch": true,
  "konfidenz": 0.93,
  "kameras": 3
}
```

- `segment`: `Single`, `Double`, `Triple`, `Bull` oder `Miss`.
- `nummer`: 1–20, bei Bull 25, bei Miss 0.
- `ring`: `single`, `double`, `triple`, `aussen` (25), `innen` (50) oder `miss`.
- Koordinaten in Millimetern relativ zur Boardmitte (x rechts, y unten) und
  normiert auf den Boardradius 170 mm.
- Ein **Miss** (Dart außerhalb der Scheibe) ist ein erkannter Wurf mit
  `segment: "Miss"`. Ein **nicht erkannter** Wurf ist ein separates Hinweis-Event
  `event: nicht_erkannt` mit `{"typ":"nicht_erkannt","text":"Wurf nicht erkannt – bitte manuell eintragen.","id":"h-...","zeit":"...","timestamp":...}`.
- `POST /api/wurf` akzeptiert dieselben Felder; `id`, `zeit`, `punktzahl`
  werden bei Bedarf ergänzt bzw. aus Segment/Nummer/Ring berechnet.

SSE-Beispiel (App):

```js
const es = new EventSource("http://127.0.0.1:8765/api/stream");
es.addEventListener("wurf", e => console.log(JSON.parse(e.data)));
es.addEventListener("nicht_erkannt", e => console.warn(JSON.parse(e.data).text));
```

## Tests und Test-Client

```bash
app/.venv/bin/python app/scorer/test_scorer.py
app/.venv/bin/python app/scorer/test_client.py
# gegen einen bereits laufenden Dienst:
app/.venv/bin/python app/scorer/test_client.py --url http://127.0.0.1:8765
# synthetischer Selbsttest mit Bericht:
app/.venv/bin/python app/scorer/dienst.py --selftest
```

`test_scorer.py` prüft Boardgeometrie, Kalibrierblatt-Erkennung und
Homographie, die synthetische Bildverarbeitung, Messwerte sowie die HTTP-API
inklusive SSE. `test_client.py` startet den Dienst selbst im Simulationsmodus
und prüft die App-Seite: Status, CORS, Kalibrierung, Referenz, Kalibrierblatt,
Vorschau, SSE, Testwurf (Treffer/Miss/nicht erkannt), externen POST und
Messwerte. Er gibt am Ende `PASS`/`FAIL` und die synthetischen Messwerte aus.

## Synthetische Messwerte

`GET /api/messwerte` und `--selftest` liefern selbst berechnete Werte aus 60
synthetischen Würfen (deterministischer Seed, bekannte Sollpositionen,
Bildverarbeitung wie im Kameramodus). Sie sind **kein Nachweis für echte
Kameras** und ausdrücklich gekennzeichnet:

- `synthetisch: true`
- `hinweis: "Synthetische Messwerte – keine echten Kameras."`
- `anzahl`, `korrekt`, `quote_prozent`, `nicht_erkannt`
- `positionsfehler_mm` mit `mittel`, `median`, `max`
- `nach_segment` mit Single/Double/Triple/Bull/Miss
- `reprojektionsfehler_mm`, `seed`, `dauer_s`, `erkennungsweg`

Aktueller synthetischer Lauf:

- 60 Würfe gesamt, 60 korrekt erkannt (100,0 %), 0 nicht erkannt
- Positionsfehler: Mittel 1,30 mm, Median 1,18 mm, Max 3,04 mm
- Reprojektionsfehler der synthetischen Kalibrierung: 0,00 mm

## Offene Punkte für echte Hardware

- Kameratreiber, Auflösung und Framerate der drei USB-Webcams.
- USB-Bandbreite, Belichtung und Verschlusszeit bei drei gleichzeitigen Kameras.
- Gleichmäßige Ausleuchtung mit Ringlicht, Vermeidung von Schatten und Reflexionen.
- Druckgröße des Kalibrierblatts (100 % auf A4) und Erkennung bei schrägem Blick.
- Schwellwerte der Frame-Differenz und Kontur/Tip-Erkennung mit echten Darts.
- Fusion bei Verdeckung einzelner Kameras und Verhalten bei schnellen Würfen.
- Latenz und Stabilität der Verbindung zwischen App und Scorer im WLAN.
