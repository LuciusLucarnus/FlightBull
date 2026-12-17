# FlightBull Sensor-Dart – Firmware-Grundgerüst

Dieser Ordner gehört zum Sensor-Dart-Prototypen aus [docs/sensor-dart.md](../docs/sensor-dart.md).
Er ist ein **Grundgerüst für den Tisch-/Testschlitten-Prototypen**, kein fertiger Dart.

## Was ist getestet – und was nicht?

| Prüfung | Ergebnis |
| --- | --- |
| Reine C++-Logik (`speed_estimator.cpp`, `ble_packet.cpp`) mit synthetischen Zahlen | **bestanden:** 38 Prüfungen, `HOST TEST PASSED: 38 checks` |
| Echter PlatformIO-Build und Linken für ESP32-C3 | **bestanden:** PlatformIO Core 6.2.0, Platform `espressif32@9.0.0`, Arduino-ESP32 4.0.0; RAM 6,0 %, Flash 51,3 %; `pio run` → `SUCCESS` |
| Flashen auf ein echtes Board | **nicht gelaufen** – kein Board angeschlossen |
| Test auf echter Hardware | **nicht gelaufen** – es gab keine Platine, keinen Sensor und keinen Dart |

Die synthetischen Zahlen im Host-Test sind reine Rechenbeispiele. Sie sind **keine Messwerte** und belegen keine Genauigkeit am echten Dart. Der Build beweist nur, dass der Code mit dem gepinnten ESP32-Arduino-Core kompiliert und linkt.

## Dateien

```text
firmware/
├── README.md
├── requirements.txt                PlatformIO für den Build
├── host_test/
│   └── test_speed_estimator.cpp    Mathematik-Test für Schätzer + JSON-Paket
└── sensor_dart/
    ├── platformio.ini              ESP32-C3-SuperMini-Umgebung (Platform gepinnt)
    └── src/
        ├── main.cpp                I2C, BMI160/MPU6050, 800-Hz-Schleife, BLE 4.x
        ├── speed_estimator.h/.cpp  reine C++-Logik ohne Arduino-Abhängigkeit
        └── ble_packet.h/.cpp       JSON-Paket für die BLE-Charakteristik
```

## Host-Test starten (im Ordner `hardware`)

```bash
g++ -std=c++17 -Wall -Wextra -Werror \
  -Ifirmware/sensor_dart/src \
  firmware/sensor_dart/src/speed_estimator.cpp \
  firmware/sensor_dart/src/ble_packet.cpp \
  firmware/host_test/test_speed_estimator.cpp \
  -o /tmp/flightbull_host_test && /tmp/flightbull_host_test
```

Erwartete Ausgabe: `HOST TEST PASSED: 38 checks`

## PlatformIO-Build und Flashen

PlatformIO einmalig installieren (im Ordner `hardware`):

```bash
.venv/bin/python -m pip install -r firmware/requirements.txt
```

**Build (in dieser Runde ausgeführt, Ergebnis `SUCCESS`):**

```bash
cd firmware/sensor_dart
../../.venv/bin/pio run
```

Der Build lief mit PlatformIO Core 6.2.0, Platform `espressif32@9.0.0` und Arduino-ESP32 4.0.0. Der Linker meldete 19.780 Bytes RAM (6,0 %) und 671.829 Bytes Flash (51,3 %). Die Platform ist in `platformio.ini` gepinnt, weil `main.cpp` die neue einheitliche BLE-API aus Arduino-ESP32 4.x nutzt (`#include <BLE.h>`, `BLE.begin(...)`, `BLEProperty`, `BLEPermission`). Ältere Arduino-Cores haben eine andere BLE-API und bauen diese Datei nicht ohne Anpassung.

**Flashen und Serial-Monitor (dokumentiert, NICHT ausgeführt – kein Board angeschlossen):**

```bash
# im Ordner firmware/sensor_dart
../../.venv/bin/pio run -t upload
../../.venv/bin/pio device monitor -b 115200
```

Wenn der Upload nicht startet: **BOOT** halten, **RESET** kurz drücken, **BOOT** loslassen und den Upload erneut starten. Die beiden Flags `ARDUINO_USB_MODE=1` und `ARDUINO_USB_CDC_ON_BOOT=1` sind für die native USB-Schnittstelle der SuperMini gesetzt. Nutzt dein Board einen USB-Serial-Chip (z. B. CH340), entferne diese beiden Flags in `platformio.ini`.

## Pins und Anschluss

Standard in `platformio.ini`:

| Signal | GPIO | Hinweis |
| --- | --- | --- |
| I2C SDA | GPIO8 | Strapping-Pin; auf vielen SuperMinis auch blaue LED (aktiv low) |
| I2C SCL | GPIO9 | Strapping-Pin; auch BOOT-Taste |
| 3,3 V | 3V3 | **nur 3,3 V**, nie 5 V an GPIO |
| GND | GND | gemeinsame Masse mit IMU und LDO |

GPIO8/GPIO9 sind bei vielen SuperMini-Boards die Standard-I2C-Pins. Sie sind aber Strapping-Pins: GPIO9 muss beim Start hoch sein, sonst geht das Board in den Download-Modus. Die 4,7-kΩ-Pull-ups nach 3,3 V und der nicht gedrückte BOOT-Knopf halten beide hoch. Die blaue LED an GPIO8 kann beim I2C-Betrieb flackern. Die BOOT-Taste darf während einer Messung nicht gedrückt werden, weil sie SCL nach Masse zieht.

Ruhigere Alternative: in `platformio.ini` `-D I2C_SDA_PIN=4 -D I2C_SCL_PIN=5` setzen und genauso verdrahten. Die genaue Pinbelegung deines SuperMini-Boards immer am Aufdruck und Schaltplan prüfen, weil es verschiedene Varianten gibt.

Die komplette Schaltung, Schutzmaßnahmen und die Lade-/Akku-Hinweise stehen in [docs/sensor-dart.md](../docs/sensor-dart.md).

## Was die Firmware macht

1. `setup()` startet Serial, I2C mit 400 kHz und initialisiert den BMI160 (oder mit `-D USE_MPU6050=1` den MPU6050).
2. `loop()` liest den Sensor mit nominal **800 Hz** per I2C und gibt jeden Messwert an `SpeedEstimator::processSample()`.
3. Der Schätzer sucht: Startbeschleunigung → Freiflug → Aufprall → Ruhe. Er sammelt Peak-Werte, Gyro-Peak und das Impuls-Integral `launch_impulse_mps`.
4. Nur wenn ein vollständiges Ereignis erkannt wurde, wird ein JSON-Paket per BLE benachrichtigt und zusätzlich auf Serial ausgegeben.

**Wichtig:** Die Schwellwerte in `speed_estimator.h` sind Platzhalter. `makeCalibration()` in `main.cpp` setzt `valid = false`. Solange keine echte Kalibrierung eingetragen ist, sendet die Firmware `ok=0`, `v_mps=0.00` und `q=0.00`. Das ist Absicht und verhindert erfundene Geschwindigkeiten.

### Datei `main.cpp` anpassen

Nach Referenztests (siehe Hauptdokument) in `makeCalibration()` eintragen:

```cpp
c.a = /* aus Messung */;
c.b = /* aus Messung */;
c.min_speed_mps = /* z. B. kleinste kalibrierte Geschwindigkeit */;
c.max_speed_mps = /* z. B. größte kalibrierte Geschwindigkeit */;
c.feature_min = /* kleinster Impuls im Kalibrierdatensatz */;
c.feature_max = /* größter Impuls im Kalibrierdatensatz */;
c.valid = true;
```

Die Platzhalter-Schwellwerte in `EstimatorConfig` erst ändern, wenn echte Logs zeigen, wo Start, Freiflug und Aufprall liegen.

## BLE-Schnittstelle

| Eintrag | Wert |
| --- | --- |
| Gerätename | `FlightBull-Dart-01` |
| Service-UUID | `f1b00001-7a3c-4b5e-9d2a-0f6c1d2e3a4b` |
| Charakteristik-UUID | `f1b00002-7a3c-4b5e-9d2a-0f6c1d2e3a4b` |
| Eigenschaften | `READ`, `NOTIFY` (CCCD wird von der BLE-Bibliothek automatisch verwaltet) |
| MTU | 185 angefordert (Standard-MTU 23 ist zu klein für das JSON) |
| Kodierung | UTF-8-JSON, **ohne** Zeilenumbruch am Ende |

Paketformat (ein Paket pro abgeschlossenem Wurfereignis):

```json
{"v":1,"seq":7,"t_ms":31415,"v_mps":18.40,"q":0.82,"n":512,"ok":1}
```

| Feld | Bedeutung |
| --- | --- |
| `v` | Protokollversion, aktuell `1` |
| `seq` | laufende Nummer des Ereignisses seit Boot |
| `t_ms` | `millis()` beim Senden (nicht synchronisierte Gerätezeit) |
| `v_mps` | geschätzte Geschwindigkeit in m/s, auf 2 Nachkommastellen; `0.00` bei `ok=0` |
| `q` | Qualitätswert 0…1 aus festen Regeln; `0.00` bei `ok=0`; **kein** gemessener Fehlerbalken |
| `n` | Anzahl der Samples im Ereignis |
| `ok` | `1` = Geschwindigkeit gültig (Kalibrierung gültig), `0` = ungültig/nicht kalibriert |

Beispiel mit ungültiger Kalibrierung:

```json
{"v":1,"seq":1,"t_ms":5000,"v_mps":0.00,"q":0.00,"n":201,"ok":0}
```

Ein Test mit der App „nRF Connect“ oder „LightBlue“ (noch nicht auf Hardware durchgeführt): Verbinden, Service suchen, `NOTIFY` aktivieren, einen Testsprung auf dem Schlitten machen. `ok` bleibt ohne Kalibrierung `0`. Der Build nutzt auf dem ESP32-C3 standardmäßig den NimBLE-Stack; die alte `BLE2902`-Klasse gibt es in Arduino-ESP32 4.x nicht mehr.

## Schätzer-Verhalten im Detail

- **Ruhe:** Die Betragsstärke der Beschleunigung wird langsam als 1-g-Basis nachgeführt. Das funktioniert ohne bekannte Einbaulage, weil nur der Betrag genutzt wird. Der Dart muss beim Start und nach einem erkannten Wurf kurz ruhig sein, damit die Basis stimmt.
- **Start:** Übersteigt `|a| - Basis` den Platzhalter `launch_trigger_g` (2,0 g), beginnt das Ereignis.
- **Impuls:** Bis zum erkannten Freiflug wird `max(0, |a| - Basis) · 9,80665 m/s² · dt` aufsummiert. Das ist die Rohgröße `launch_impulse_mps`. Sie sieht zwar wie eine Geschwindigkeit aus, ist aber **keine** gemessene Dart-Geschwindigkeit: Gravitation wird je nach Lage nur teilweise erfasst, die Hand dreht den Dart, und der Ablösezeitpunkt ist unbekannt.
- **Freiflug:** Mehrmals `|a| < 0,35 g` (Platzhalter). Wird das innerhalb von `max_launch_s` nicht erkannt, geht es trotzdem weiter, aber die Qualität sinkt.
- **Aufprall:** `|a| ≥ 6 g` (Platzhalter) nach dem Freiflug. Der Aufprall-Peak wird nur protokolliert, nicht für die Geschwindigkeit genutzt.
- **Ruhe nach Aufprall:** `|a|` nahe 1 g für 16 Samples (bei 800 Hz 20 ms) oder Timeout. Erst dann wird ein Ergebnis freigegeben.
- **Ohne Aufprall:** Nach `max_flight_s` wird das Ereignis verworfen und der Schätzer neu gestartet.

Diese Regeln sind ein Startpunkt. Ob 6 g für den Aufprall oder 0,35 g für den Freiflug bei echten Würfen passen, ist **offen** und muss auf dem Testsled gemessen werden. Der BMI160 geht nur bis ±16 g; bei Aufprall und ggf. schon beim Start kann er übersteuern. Die Firmware markiert Start-Peaks ab 15 g mit einem Qualitätsabzug, ersetzt aber keinen echten Hoch-g-Sensor.

## Bekannte Grenzen des Grundgerüsts

- I2C-Polling bei 800 Hz ist zeitlich knapp. 12 Bytes Sensor + Adress-/Register-Overhead brauchen bei 400 kHz grob 0,4 ms pro Lesung, das Periodenraster ist 1,25 ms. BLE, Serial und I2C-Fehler können Samples kosten. Die Firmware zählt `dropped_samples` und `read_errors` und synchronisiert nach Rückstand neu; sie kompensiert fehlende Samples nicht. Für belastbare Messungen ist der BMI160-FIFO oder eine tiefere Pufferung nötig.
- Es gibt in diesem Grundgerüst noch keinen Rohdaten-Logger für die Kalibrierung. Für die erste Referenzmessung müssen die IMU-Rohwerte zusätzlich aufgezeichnet werden (z. B. kompakte Zeilen mit 921600 Baud oder ein Puffer im RAM, der nach dem Ereignis ausgelesen wird).
- Der MPU6050 ist nur ein Notfall-Ersatz. Er wird mit 800 Hz gepollt, läuft aber mit 1 kHz Ausgabe; das ist kein synchroner FIFO-Betrieb.
- Die BLE-Übertragung ist unverschlüsselt und ohne Pairing. Für den Prototyp ist das einfach; für ein Produkt braucht es ein Sicherheits- und Datenschutzkonzept.
- Kein Deep Sleep, kein Ladestandsmesser, keine Batterieüberwachung im Code. Der Prototyp läuft am Tisch und wird vor dem Fliegen ausgeschaltet.
