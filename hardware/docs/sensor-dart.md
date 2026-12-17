# Sensor-Dart-Prototyp – Plan, Schaltung, Kalibrierung und Grenzen

**Stand:** 16.12.2026 · **Status:** Plan und Firmware-Grundgerüst, keine Hardware gebaut, keine Messwerte am Dart.

Dieses Dokument beschreibt den Sensor-Dart für FlightBull Hardware. Der Dart soll die Wurfgeschwindigkeit schätzen und per Bluetooth Low Energy (BLE) an die App oder eine Brücke senden. Das Kamera-Scoring auf dem Board ist ein getrenntes Werkzeug; der Sensor-Dart liefert nur die Geschwindigkeit.

**Was in dieser Runde geprüft wurde**

- Reine C++-Logik (Ereigniserkennung, Geschwindigkeitsschätzung, JSON-Paket): Host-Test mit **38 bestandenen Prüfungen** und synthetischen Zahlen.
- Echter PlatformIO-Build für ESP32-C3: **bestanden** mit PlatformIO Core 6.2.0, `espressif32@9.0.0` (Arduino-ESP32 4.0.0). RAM 19.780 Bytes (6,0 %), Flash 671.829 Bytes (51,3 %). Die Firmware nutzt die neue BLE-API `#include <BLE.h>`.
- **Nicht geprüft:** Flashen, I2C-Kommunikation mit echtem BMI160, BLE-Verbindung, Laufzeit, Genauigkeit, Akkulaufzeit, Aufprallfestigkeit.
- Preise: am 16.12.2026 aus Shops notiert, inkl. MwSt., ohne Versand; Preise ändern sich.

---

## 1. Ziel und ehrliche Einordnung

Der Sensor-Dart soll drei Dinge liefern:

1. **Bewegung messen:** Beschleunigung und Drehrate mit einem Beschleunigungssensor und Gyroskop (zusammen IMU genannt).
2. **Wurfereignis erkennen:** Startbeschleunigung, Freiflug, Aufprall und Ruhe unterscheiden.
3. **Geschwindigkeit melden:** Eine aus dem Messsignal **kalibrierte Schätzung** per BLE senden.

**Ganz wichtig:** Ein Beschleunigungssensor misst keine Geschwindigkeit. Er misst Beschleunigung und die Erdanziehung. Geschwindigkeit entsteht erst durch Integration über die Zeit. Dabei gibt es drei Probleme:

- **Unbekannter Ablösezeitpunkt:** Niemand sagt dem Sensor exakt, wann die Finger den Dart loslassen. Colibri Darts nutzt dafür zusätzlich kapazitive Berührungssensoren am Barrel; unser erster Prototyp hat die nicht.
- **Lage und Gravitation:** Die Erdanziehung zeigt je nach Drehung des Darts in andere Sensorachsen. Ein Betragsverfahren reduziert das Problem, beseitigt es aber nicht.
- **Drift und Sättigung:** Kleine Fehler summieren sich beim Aufintegrieren. Beim Aufprall können sehr hohe Kräfte auftreten, die weit über dem Messbereich von ±16 g liegen können. Wie hoch sie wirklich sind, ist unbekannt und muss gemessen werden.

Deshalb ist die Ausgabe im Grundgerüst **ohne Kalibrierung ungültig** (`ok=0`, `v_mps=0.00`). Es werden keine Geschwindigkeiten erfunden. Erst wenn Messdaten gegen eine Referenz vorliegen, wird `a` und `b` in `makeCalibration()` eingetragen und `valid=true` gesetzt.

### Warum 30-fps-Webcams nicht für die Geschwindigkeit reichen

Bei 30 Bildern pro Sekunde und 20 m/s legt der Dart zwischen zwei Bildern etwa **0,67 m** zurück (`20 / 30`). Er ist auf dem Bild also nur ein Strich. Für die **Trefferposition** am Board sind drei Kameras gut, weil der Dart nach dem Einschlag still sitzt. Für die **Fluggeschwindigkeit** braucht man eine viel höhere Bildrate (z. B. 240–1000 fps) oder ein anderes Messverfahren wie Radar.

### Vorbild Colibri Darts

Colibri Darts (Tschechien) zeigt auf seiner Website einen funktionierenden Prototypen mit Beschleunigungssensor, Gyroskop, Mini-Computer, Ultrakondensatoren, Bluetooth und kapazitiven Fingertouch-Sensoren im Dart. Das Unternehmen sucht laut eigener Präsentation noch Investoren für Miniaturisierung und Serienproduktion; es ist kein fertiges Massenprodukt. Auf das Patent CZ 2024-174 wird hingewiesen. Wir schauen uns das nur als Vorbild an und kopieren weder Schaltung noch Patentansprüche.

---

## 2. Bauteilauswahl

### 2.1 Mikrocontroller

| Merkmal | ESP32-C3 SuperMini | Seeed XIAO nRF52840 |
| --- | --- | --- |
| Funk | Bluetooth 5 **nur BLE**, kein Classic-Bluetooth; WLAN | Bluetooth 5.4 BLE, NFC |
| Rechenkern | RISC-V, 160 MHz | ARM Cortex-M4 mit FPU, 64 MHz |
| Speicher | typische SuperMini-Boards: 4 MB Flash; weniger RAM als klassischer ESP32 | 1 MB Flash, 256 KB RAM, 2 MB QSPI-Flash |
| Versorgung | 3,3 V Logik, 5-V-Eingang nur für USB/Board-Regler | 3,3 V Logik, USB-C, Batterieeingang |
| Größe | kleines Breakout-Board, breadboardfähig | 21 × 17,8 mm |
| Stärke | billig, viele Beispiele, für Lukas bekannt | sehr klein, stromsparend (laut Seeed 5 µA Deep Sleep), gut für spätere Miniaturisierung |
| Schwäche | Funkstromspitzen, weniger Stromspar-Komfort im Arduino-Alltag | teurer, weniger known-good Beispiele für Einsteiger |

**Entscheidung:** Für den ersten Tisch- und Testsclitten-Prototypen nehmen wir den **ESP32-C3 SuperMini**. Er ist günstig, liefert BLE 5 und reicht für 800-Hz-Messung plus BLE-Paket. Der nRF52840 ist die bessere Wahl für einen späteren, stromsparenden Miniaturdart, aber erst nachdem Messprinzip und Kalibrierung funktionieren.

### 2.2 Sensor (IMU)

| Merkmal | BMI160 (erste Wahl) | MPU6050 (Alternative) |
| --- | --- | --- |
| Beschleunigung | ±2 / ±4 / ±8 / ±16 g, 16 Bit | ±2 / ±4 / ±8 / ±16 g |
| Gyroskop | ±125 bis ±2000 °/s | ±250 bis ±2000 °/s |
| Schnittstelle | I²C oder SPI | I²C |
| Besonderheit | 1024-Byte-FIFO, Sensor-Zeitstempel, sehr klein (2,5 × 3,0 × 0,83 mm) | sehr billig, viele Lehrmaterialien |
| Strom | laut Bosch-Datenblatt typ. 925 µA, wenn Beschleunigung und Gyro voll laufen | nicht hier geprüft |
| Empfehlung | primär, weil ODR bis 1600 Hz sauber einstellbar und FIFO vorhanden | günstiger Notfall-Ersatz für erste I²C- und BLE-Tests |

**Breakout statt nackter Chip:** Für Stufe A kommt ein fertiges BMI160-Modul ans Breadboard, z. B. das DFRobot-Gravity-Modul (ca. 9,90 €). Solche Module haben oft eigene Spannungsregler, Level-Shifter und Pull-up-Widerstände. Deshalb gilt: **Schaltplan des konkreten Moduls prüfen**. Die I²C-Leitungen dürfen niemals über 3,3 V gezogen werden, und zusätzliche 4,7-kΩ-Pull-ups nur setzen, wenn das Modul noch keine hat.

### 2.3 Warum 800–1600 Hz Abtastrate?

Ein Wurf dauert kurz. Beschleunigungsphase und Aufprall können nur wenige Millisekunden lang sein. Bei 800 Hz liegt alle 1,25 ms ein Messwert vor; bei 100 Hz nur alle 10 ms. Für die erste Version stellen wir **800 Hz** ein. Ob 800 Hz reichen oder 1600 Hz nötig sind, wird nicht geraten, sondern auf dem Testsled mit Referenzmessung geprüft.

Wichtig: Der BMI160 muss dafür wirklich auf 800 Hz konfiguriert sein. Ein Standardwert von 100 Hz würde die kurzen Peaks verschmieren. Die Firmware nutzt Rohregister über I²C mit 400 kHz. Das ist zeitlich knapp (siehe Firmware-README) und muss auf echter Hardware mit einem Logiktester oder Zählern im Serial-Log geprüft werden.

---

## 3. Schaltung

### 3.1 Blockschaltbild

```text
5-V-Ladekontakte (Pogo)        LiPo 1S, 3,7 V, 100–150 mAh, geschützt
        │                                   │
        │ IN+ / IN−                         │ B+ / B−
        ▼                                   ▼
┌───────────────────────────┐      ┌──────────────────┐
│ TP4056-Lademodul          │◄────►│ Schutz DW01/8205A│ (auf vielen Modulen integriert)
│ IN+  IN−   B+  B−  OUT+   │      │ Akku + / Akku −  │
└───────────────────────────┘      └──────────────────┘
        │ OUT+ (geschützt)  [Schalter, optional]
        ▼
┌───────────────────────────┐
│ AP2112K-3.3 LDO           │  1 µF/10 µF am Eingang, 10 µF + 100 nF am Ausgang
│ VIN  EN  GND  VOUT        │  EN an VIN
└───────────────────────────┘
        │ 3,3 V                     │ GND
        ├───────────────────────────┼───────────────┐
        ▼                           ▼               ▼
┌──────────────────┐       ┌────────────────┐  ┌─────────────┐
│ ESP32-C3 3V3     │       │ BMI160 VDD     │  │ BMI160 GND  │
│ ESP32-C3 GND     │       │ BMI160 VDDIO   │  │ CSB → 3V3   │
│ GPIO8 SDA  ◄─────┼───────┤ SDA            │  │ SDO → GND   │
│ GPIO9 SCL  ◄─────┼───────┤ SCL            │  │ INT frei    │
└──────────────────┘       └────────────────┘  └─────────────┘
    100 nF + 10 µF nahe ESP32-3V3 und nahe BMI160-VDD/VDDIO
    I²C-Pull-ups: 4,7 kΩ von SDA und SCL nach 3,3 V – nur falls Modul keine hat!
```

Hinweis: Viele TP4056-Module haben bereits Schutzbauteile (DW01 + 8205A) und Ausgänge `OUT+`/`OUT−`. Ein reines TP4056-Modul ohne Schutz darf nicht direkt an einen ungeschützten LiPo. Im Zweifel ein **geschütztes Modul** und einen **geschützten Akku** verwenden.

### 3.2 Anschlusstabelle

| Von | Nach | Hinweis |
| --- | --- | --- |
| Ladeschale 5 V | TP4056 `IN+` | Nur 5 V; Ladeschale verpolungssicher bauen |
| Ladeschale GND | TP4056 `IN−` / GND | Gemeinsame Masse |
| LiPo `+` | TP4056 `B+` | Polarität vor dem Anlöten zweimal prüfen |
| LiPo `−` | TP4056 `B−` | Kurze, dicke Leitungen |
| TP4056 `OUT+` | Schalter → AP2112K `VIN` und `EN` | Optionaler Schalter trennt die Elektronik |
| TP4056 `OUT−` | AP2112K `GND`, ESP32 GND, BMI160 GND | Sternförmig/nahe verbinden |
| AP2112K `VOUT` | ESP32 `3V3`, BMI160 `VDD` und `VDDIO` | 3,3 V; **nicht gleichzeitig** USB-5-V-Versorgung und LDO-Ausgang auf 3V3 speisen |
| AP2112K `VIN` | 10 µF + 100 nF nach GND | Nahe am LDO |
| AP2112K `VOUT` | 10 µF + 100 nF nach GND | Zusätzlich 10 µF + 100 nF nahe ESP32-3V3 und BMI160 |
| ESP32 `GPIO8` | BMI160 `SDA` | Standard-Pin; 3,3 V Logik |
| ESP32 `GPIO9` | BMI160 `SCL` | Standard-Pin; 3,3 V Logik |
| BMI160 `CSB` | 3,3 V | Wählt I²C-Modus statt SPI |
| BMI160 `SDO` | GND | I²C-Adresse `0x68` |
| BMI160 `SDA`, `SCL` | je 4,7 kΩ nach 3,3 V | **Nur** falls das Modul keine Pull-ups hat |
| BMI160 `INT1/INT2` | nicht angeschlossen | Erste Version pollt über I²C |

**LDO:** AP2112K-3.3 liefert laut Datenblatt bis 600 mA und hat bei 300 mA typisch 125 mV Dropout. Das reicht für ESP32-C3 + BMI160, wenn die 3,3-V-Rail sauber gepuffert ist. Funkstromspitzen und Brownout müssen auf echter Hardware mit Oszilloskop geprüft werden.

**Keine Doppelversorgung:** Die SuperMini-Boards haben einen eigenen 3,3-V-Regler. Wenn USB angeschlossen ist, kann der 5-V-Pin das Board versorgen. Speist du gleichzeitig 3,3 V aus dem AP2112K auf den `3V3`-Pin, können sich die Regler gegenseitig speisen. Für den Prototyp gilt: **Entweder USB zum Flashen/Testen (LDO/Akku getrennt) oder Akku/LDO (USB getrennt).** Ob dein SuperMini-Board eine Diode gegen Rückspeisung hat, steht im Schaltplan deines Boards – nicht raten.

### 3.3 I²C-Pins und Strapping-Warnungen

Die typische SuperMini-Pinbelegung nutzt **GPIO8 = SDA** und **GPIO9 = SCL**. Beide sind **Strapping-Pins**, die der Chip beim Start liest:

- **GPIO9** ist mit der BOOT-Taste verbunden. Ist GPIO9 beim Reset low, startet das Board in den Download-Modus statt in die Firmware. Die 4,7-kΩ-Pull-ups nach 3,3 V halten SCL hoch. Die BOOT-Taste während einer Messung nicht drücken – sie zieht SCL nach Masse.
- **GPIO8** muss für den Download-Modus hoch sein und treibt auf vielen SuperMini-Boards die blaue LED (aktiv low, also an bei low). Beim I²C-Verkehr kann die LED flackern. Das ist normal.
- **GPIO2** ist ebenfalls ein Strapping-Pin und sollte nicht nach Masse gezogen werden. Wir nutzen ihn nicht.

**Ruhigere Alternative:** GPIO4 (SDA) und GPIO5 (SCL). Beide sind keine Strapping-Pins und nicht mit LED/BOOT belegt; sie sind zugleich JTAG-Pins, was für dieses Projekt keine Rolle spielt, solange kein externer JTAG-Debugger hängt. In `platformio.ini` änderst du dann `-D I2C_SDA_PIN=4 -D I2C_SCL_PIN=5` und verdrahtest entsprechend.

**Immer prüfen:** Es gibt mehrere SuperMini-Varianten mit leicht anderer Beschriftung. Pinbelegung und Schaltplan des eigenen Boards kontrollieren. Niemals 5 V an GPIO8/9 oder an den BMI160 legen, wenn das Modul auf 3,3 V läuft. GPIO11–17 sind intern mit dem Flash verbunden, GPIO18/19 mit USB – diese nicht verwenden.

### 3.4 Laden, Ladeschale und Akku-Sicherheit

Der TP4056 lädt eine einzelne Lithium-Zelle auf 4,2 V. **Das übliche 1-A-Standardmodul ist für einen 150-mAh-Akku viel zu stark.** Der Ladestrom wird über den Widerstand `Rprog` am PROG-Pin eingestellt. Grob gilt laut Datenblatt/Anleitungen `I ≈ 1200 / Rprog` (mA, Rprog in kΩ): 1,2 kΩ ergeben etwa 1 A, 20–30 kΩ ergeben etwa 40–60 mA. Für einen 150-mAh-Akku sind 0,5 C = 75 mA eine übliche Obergrenze; viele winzige Zellen dürfen laut Datenblatt nur mit 0,5 C oder weniger geladen werden. **Datenblatt des konkreten Akkus prüfen** und `Rprog` passend ändern (z. B. 20–30 kΩ) oder ein kleines Lademodul mit passendem Strom verwenden. Auf dem Modul ist der Widerstand oft mit `122` (1,2 kΩ) beschriftet.

Weitere Regeln für die Ladeschale:

- **Verpolungssicherung:** Pogo-Pins und Magnete so anordnen, dass die Kontakte nur in einer Richtung zusammenpassen (unterschiedliche Abstände, versetzte Magnete, Nasen). Zusätzlich eine Serien-Schottky-Diode oder eine ideale Diodenschaltung in `IN+` einplanen. Die Diode senkt die Eingangsspannung leicht ab; prüfen, dass am TP4056 noch genug Spannung ankommt (5 V minus Diodenspannung liegt meist im erlaubten Bereich).
- **Kontakte:** Goldene Federkontakte (Pogo-Pins) mit ausreichendem Federweg, damit Wackeln keinen Kurzschluss macht. Plus und Minus deutlich beschriften.
- **Nur im Ladeschlitten laden:** Der TP4056 beendet die Ladung erst, wenn der Ladestrom unter etwa ein Zehntel fällt. Hängt die Elektronik dauerhaft am Ausgang, kann dieser Strom nie unterschritten werden und die Ladung terminiert nicht sauber. Deshalb im Prototyp **nur laden, wenn der Schalter aus ist** (Ladeschale ohne Last). Später ist eine echte Lastteilung mit Lastschalter nötig.
- **Schutz:** TP4056-Module haben meist **keine Temperaturüberwachung** (TEMP-Pin oft auf Masse). Geschützten 1S-LiPo verwenden, nur auf feuerfester Unterlage und unbeaufsichtigt nie laden, nicht bei Kälte unter 0 °C oder Hitze laden, aufgeblähte oder beschädigte Akkus sofort ausmustern, Kurzschlüsse vermeiden. Ein LiPo-Ladebeutel ist sinnvoll.
- **Kein Löten direkt am Akku** ohne Schutz gegen Kurzschluss der Drähte. Akku vor dem Anschließen mit dem Multimeter prüfen (Polarität, Spannung ca. 3,6–4,2 V).

### 3.5 Superkondensator statt Akku – nur für kurze Tischversuche

Ein 1-F-Superkondensator mit 5,5 V (intern meist zwei 2,5–2,7-V-Zellen in Reihe mit Balancing; sonst selbst balancieren) ist **kein direkter Akku-Ersatz**:

- Er darf **niemals direkt parallel zum LiPo** geschaltet werden. Beide haben unterschiedliche Spannungslagen; es können hohe Ausgleichsströme fließen.
- Die Spannung sinkt beim Entladen linear. Der LDO braucht Eingangsspannung über 3,3 V plus Dropout; unter etwa 3,4–3,5 V ist Schluss. Rechenbeispiel (kein Messwert): `E = 0,5 · C · (U_hoch² − U_teil²) = 0,5 · 1 F · (5,0² − 3,4²) = 6,72 J`. Bei 50 mA Last und 3,3 V (165 mW) wären das ideal etwa 41 s; LDO-Verluste, Selbstentladung und hohe Stromspitzen verkürzen das.
- Ein Supercap braucht eine eigene Strombegrenzung/Ladung. Einfach 5 V an einen leeren Supercap zu legen zieht einen sehr hohen Ladestrom.

**Empfehlung:** Für den ersten Prototyp den LiPo mit passend eingestelltem TP4056 nutzen. Den Supercap nur auf dem Labortisch testen, wenn Ladeelektronik und Spannungsüberwachung klar sind. Für einen späteren Miniaturdart ist ein Supercap interessant (schnelles Laden in der Schale, kurze Laufzeit), aber das ist Stufe C und braucht eigene Entwicklung.

---

## 4. Firmware-Grundgerüst

Die Firmware liegt unter [`firmware/sensor_dart/`](../firmware/sensor_dart/) und ist in [`firmware/README.md`](../firmware/README.md) beschrieben.

**Datenfluss:**

```text
BMI160/MPU6050 ──I²C, 800 Hz──► SpeedEstimator ──BLE-Notify──► App / Brücke
                                   │
                                   └─ Serial-Debug: Peak, Impuls, Qualität, Grund
```

**Ereigniszustände:** `IDLE` (Ruhe) → `LAUNCH` (Startbeschleunigung, Impuls wird aufsummiert) → `COAST` (Freiflug) → `SETTLE` (Aufprall erkannt, warten bis Ruhe) → Ergebnis. Ohne Aufprall wird verworfen. Alle Schwellwerte sind Platzhalter und in `speed_estimator.h` dokumentiert.

**BLE-Schnittstelle:**

- Gerätename: `FlightBull-Dart-01`
- Service-UUID: `f1b00001-7a3c-4b5e-9d2a-0f6c1d2e3a4b`
- Charakteristik-UUID: `f1b00002-7a3c-4b5e-9d2a-0f6c1d2e3a4b` (READ + NOTIFY; das CCCD wird in Arduino-ESP32 4.x automatisch verwaltet)
- MTU 185 angefordert, JSON ohne Zeilenumbruch:

```json
{"v":1,"seq":7,"t_ms":31415,"v_mps":18.40,"q":0.82,"n":512,"ok":1}
```

`ok=1` bedeutet: Kalibrierung gültig und Geschwindigkeit berechnet. `ok=0` bedeutet: nicht kalibriert oder ungültig; dann sind `v_mps=0.00` und `q=0.00`. `q` ist ein einfacher Regelwert (0…1) und **kein gemessener Fehlerbalken**. In der App sollten nur Pakete mit `ok=1` als Geschwindigkeit verwendet werden. Die Brücke zur FlightBull-App kann dieses BLE-Paket übernehmen und zusammen mit dem Kameratreffer als Wurfdaten speichern.

**Getestete Logik:** Der Host-Test in `firmware/host_test/test_speed_estimator.cpp` prüft mit synthetischen Rechteckpulsen: Ruhe löst nicht aus, ein vollständiger Wurf ergibt ein Ereignis, der Impuls stimmt mit `Beschleunigung · g · Zeit` überein, die Kalibrierung `speed = a · feature + b` wird angewandt, größere Pulse ergeben größere Geschwindigkeiten, ohne Kalibrierung kommt `ok=0`, Begrenzung und Qualitätsabzüge funktionieren, ein Wurf ohne Aufprall wird verworfen und das JSON-Format stimmt exakt. **Diese synthetischen Werte sind keine Dart-Messungen.** Zusätzlich kompiliert und linkt `pio run` die Firmware für den ESP32-C3; das beweist die Buildfähigkeit, nicht das Laufzeitverhalten.

**Wichtig für die Kalibrierung:** Das Grundgerüst sendet nur das fertige Ergebnis. Für die erste Referenzmessung braucht man zusätzlich die Rohdaten aller IMU-Samples eines Wurfs. Die können nicht einfach mit 115200 Baud über Serial gestreamt werden (bei 800 Hz und sechs Zahlen ist das zu viel). Sinnvoll ist ein Puffer im RAM, der nach dem Ereignis mit hoher Baudrate (z. B. 921600) oder in Blöcken über BLE ausgelesen wird. Das ist der nächste Firmware-Schritt, bevor Kalibrierdaten entstehen.

---

## 5. Kalibrierung der Geschwindigkeit

### 5.1 Grundidee

Der Schätzer bildet aus der Startbeschleunigung das Merkmal `launch_impulse_mps` (Einheit m/s, aber **kein** Geschwindigkeitsmesswert):

```text
launch_impulse = Summe( max(0, |a| − g_Basis) · 9,80665 m/s² · dt )
```

Gesucht ist eine Zuordnung `Geschwindigkeit = f(launch_impulse)`. Im Grundgerüst ist `f` eine Gerade `v = a · x + b`. `a` und `b` werden aus Vergleichsmessungen bestimmt. Das funktioniert nur für **denselben Dart, dieselbe Einbaulage und denselben Wurfstil**; ändert sich die Masse, der Schwerpunkt oder die Sensorposition, muss neu kalibriert werden. Wenn der Zusammenhang nicht linear ist, kann man später mehrere Stützstellen oder ein Polynom verwenden; dafür müssen zuerst Daten vorliegen.

### 5.2 Referenzverfahren A: Hochgeschwindigkeitskamera

Eine Kamera mit 240–1000 fps (Schule, Leihe oder Smartphone-Zeitlupe) filmt den Flug seitlich vor einem Maßstab. Aus mindestens zwei gut sichtbaren Bildern:

```text
v = Strecke zwischen zwei Dartpositionen / (Bildanzahl · 1/fps)
```

Zu beachten: Kamera möglichst senkrecht zur Flugbahn, Flugbahn nicht schräg zur Bildebene, Maßstab im gleichen Abstand wie der Dart, Verzerrung des Objektivs prüfen. 240 fps sind bei 20 m/s etwa 8,3 cm pro Bild; die Strecke muss groß genug sein und der Dart klar erkennbar bleiben. Eine höhere Bildrate ist besser. Die Kamera liefert die Referenzgeschwindigkeit **vor dem Aufprall**, nicht die Durchschnittsgeschwindigkeit über mehrere Sekunden.

### 5.3 Referenzverfahren B: HB100-Dopplerradar

Das HB100 ist ein X-Band-Radarmodul mit **10,525 GHz** Sendefrequenz. Bewegt sich ein Ziel direkt auf das Radar zu oder weg, entsteht eine Dopplerfrequenz:

```text
f_d = 2 · v · f_t · cos(θ) / c        →        v = f_d · c / (2 · f_t · cos(θ))
```

Dabei ist `f_t = 10,525 · 10⁹ Hz`, `c ≈ 2,998 · 10⁸ m/s` und `θ` der Winkel zwischen Flugbahn und Radarstrahl. Bei `θ = 0` gilt:

```text
1 m/s  →  f_d = 2 · 1 · 10,525·10⁹ / 2,998·10⁸  ≈  70,2 Hz
```

Die HB100-Anwendungsschrift nennt 19,49 Hz pro km/h; das passt zu unseren etwa 70,2 Hz pro m/s (70,2 / 3,6 ≈ 19,5). Schräger Winkel verkleinert die gemessene Frequenz um `cos(θ)`.

**Praxisfallen des HB100:**

- Das IF-Ausgangssignal ist **sehr klein (Mikrovoltbereich)** und enthält Störungen. Es braucht einen hochverstärkenden, rauscharmen Tiefpass-/Bandpass-Verstärker (mehrere Stufen, saubere 5-V-Versorgung, gute Masseführung, Abschirmung). Direkt an einen ESP32-ADC anschließen funktioniert nicht zuverlässig.
- Das Radar sieht **alles Bewegte** im Strahl: Mitwerfer, Hand, herunterfallende Darts, andere Spieler. Für die Kalibrierung nur den Dart im Flugzeitfenster auswerten und Personen stillstehen lassen; ggf. den Strahl mit einer einfachen Blechblende/hornartigen Abschirmung bündeln.
- Frequenzauswertung per FFT oder Nulldurchgängen, z. B. auf einem Laptop mit Audio-/Messinterface oder Oszilloskop. Das Radar selbst braucht ebenfalls eine Plausibilitätsprüfung (z. B. gegen Kamera oder bekannte Pendelgeschwindigkeit).
- Das Modul nicht öffnen oder verstimmen (Mikrowellen-Oszillator); 5-V-Versorgung (4,75–5,25 V, ca. 30–40 mA laut Datenblatt) sauber einhalten und nicht direkt in die Antenne fassen.

**Kosten:** HB100 plus Verstärkerbauteile werden hier grob auf 10–25 € geschätzt (nicht recherchiert, nicht in der Stückliste). Oszilloskop oder Audio-Interface sind oft in der Schule vorhanden.

### 5.4 Messplan und Auswertung

1. **Aufbau festlegen:** Testschlitten oder Dummy-Dart, Sensor fest und markiert einbauen, Kabel zugentlastet. Einmal gewählte Einbaulage nicht während der Messreihe ändern.
2. **Rohdaten aufnehmen:** Pro Wurf alle IMU-Samples mit Zeitstempel plus Referenzgeschwindigkeit speichern. Referenz und IMU müssen demselben Wurf zugeordnet werden (z. B. laufende Versuchsnummer im Video und im Log).
3. **Versuchsumfang:** mindestens 3 Geschwindigkeitsstufen (weich, mittel, kräftig), je 10–20 gültige Würfe. Das sind etwa 30–60 Würfe. Zusätzlich Fehlversuche (fallen gelassen, Stöße) dokumentieren.
4. **Bereinigen, aber ehrlich:** Würfe mit erkennbarer Sensor-Sättigung (Start-Peak nahe 16 g) oder fehlendem Freiflug markieren. Nicht stillschweigend löschen; getrennt auswerten und später den Messbereich anpassen (z. B. anderer Sensorbereich oder anderer Einbau).
5. **Modell fitten:** Für die erste Version lineare Regression `v = a · x + b` auf einem Teil der Daten (z. B. 80 %). Die restlichen 20 % als Prüfmenge nutzen und **nicht** zum Fitten verwenden. Alternativ mehrere Merkmale (Start-Peak, Gyro-Peak, Aufprall-Peak) untersuchen, aber erst nach Datenlage.
6. **Fehler berichten:** Mittlerer absoluter Fehler (MAE), quadratischer Mittelwert (RMSE) und größter Fehler auf der Prüfmenge, jeweils in m/s und km/h. Auch getrennt nach Geschwindigkeitsstufe anschauen. Ohne diese Zahlen gibt es keine belastbare Genauigkeitsangabe.
7. **Grenzen setzen:** `feature_min`, `feature_max`, `min_speed_mps`, `max_speed_mps` aus dem kalibrierten Bereich ableiten. Außerhalb wird die Qualität herabgesetzt oder die Ausgabe verworfen.
8. **Gegenprobe:** Mindestens 10 Blindwürfe durch eine andere Person oder an einem anderen Tag. Ändert sich der Aufbau, gilt die Kalibrierung nicht mehr.

**Erst danach** werden `a`, `b`, der gültige Bereich und `valid=true` in `makeCalibration()` in `main.cpp` eingetragen. Die Platzhalter-Schwellwerte im Schätzer werden anhand der echten Logs angepasst, nicht vorher.

### 5.5 Was auf echter Hardware gemessen werden muss

Diese Liste ist die Grundlage für belastbare Aussagen. Keine dieser Zahlen ist in diesem Projekt bereits gemessen:

- tatsächliche Abtastrate, Jitter und Anzahl verworfener Samples (800 Hz nominal)
- Rauschpegel im Ruhezustand, Gyro-Nullpunktdrift
- Start-Peak in g, Impuls, Gyro-Peak bei verschiedenen Wurfstärken
- Aufprall-Peak in g und wie oft der ±16-g-Bereich übersteuert
- Größe und Streuung des Merkmals bei gleicher Referenzgeschwindigkeit
- Kalibrierfehler auf Prüfdaten (MAE, RMSE, Maximum)
- BLE-Latenz, Paketverlust, Verbindungsstabilität, MTU-Verhandlung
- Stromaufnahme im Ruhe-, Mess- und Sendebetrieb, Laufzeit mit 150-mAh-Akku
- Ladeverhalten (Strom, Temperatur, Abschaltung) und Schutzfunktionen
- Gewicht, Schwerpunkt und Flugverhalten des Testaufbaus
- mechanische Haltbarkeit nach vielen Würfen

---

## 6. Mechanischer Aufbau in drei Stufen

### Stufe A – Breadboard auf Testschlitten (jetzt)

- ESP32-C3 SuperMini, BMI160-Breakout, LDO, Akku/Laderschutz auf Breadboard oder Lochrasterplatine.
- Alles auf einen **Schlitten** oder ein größeres Gehäuse (z. B. 30–50 mm langes 3D-Druck-Gehäuse) bauen. Der Schlitten läuft auf einer geraden Schiene und wird von einer reproduzierbaren Vorrichtung beschleunigt (z. B. Gummizug, Feder, linearer Antrieb) und am Ende sanft gebremst.
- Sensorachse und Einbaulage markieren. Der Sensor muss starr mit dem Schlitten verbunden sein; wackelnde Breadboard-Kabel erzeugen Fehlauslöser.
- Zuerst mit Kabel/USB testen (Serial-Debug), danach mit Akku und BLE.
- Noch **nicht werfen**. Erst Messkette, Schwellwerte und Referenzaufnahme verstehen.

### Stufe B – Größeres Testbarrel / Cutaway-Gehäuse

- Ein 3D-gedrucktes oder gekauftes Kunststoffrohr mit z. B. 20–25 mm Außendurchmesser, längs aufgeschnitten oder als Halbschale, nimmt die Elektronik auf. Es wird an einen echten Dart (Spitze + Barrel-Adapter oder Schaft) montiert oder als Dummy-Dart mit gleicher Masse gebaut.
- Damit prüft man Handhabung, Spin, BLE-Reichweite und Aufprall-Schock, **ohne** alles in 7 mm pressen zu müssen.
- Der Aufbau ist schwerer und unausgewogen. Deshalb nur in ein weiches Ziel (Schaumstoff, Matte) werfen, Schutzbrille tragen, niemand steht in der Flugbahn. Kein loser Akku, keine offenen Drähte, Elektronik gepolstert und zugentlastet.
- Nach jedem Wurf auf Beschädigungen, heiße Bauteile, aufgeblähten Akku und lockere Teile prüfen. Bei Verdacht sofort stoppen.
- Messen: Gewicht und Schwerpunkt vor/nach Einbau, Flugstabilität, Aufprallpeaks, ob der Sensor sättigt, Haltbarkeit.

### Stufe C – Miniaturisierung in einen echten Dart

Ziele und offene Fragen, **bevor** man darüber nachdenkt:

- **Platine:** starre oder starr-flexible Leiterplatte, etwa 6–8 mm breit. Der BMI160 ist 2,5 × 3,0 × 0,83 mm groß (LGA-Gehäuse), braucht aber saubere Bestückung (oft schwer von Hand lötbar). Alternativ nRF52840 mit kleiner Antenne und wenig Peripherie.
- **Antenne:** Metall-Barrel schirmt Funk ab. Die Antenne muss in einem Kunststoffbereich (z. B. Schaft/Flights oder Kunststoff-Barrel) mit freier Sicht liegen; Kupfer-freie Keep-out-Zone einhalten und Funkreichweite messen. Ein Metallgehäuse um die Antenne killt BLE.
- **Energie:** 10–15 mAh-LiPo-Zellen sind winzig und brauchen sehr kleine Ladeströme; ESP32-Funkstromspitzen können so eine Zelle stark belasten. Ein kleiner Supercap mit Pogo-Ladung ist eine Alternative für kurze Laufzeit, braucht aber eigene Lade- und Spannungsüberwachung. Beides ist Stufe C.
- **Gewicht und Balance:** Gängige Steel-Darts wiegen grob 18–26 g (dein Dart kann abweichen – wiegen!). Elektronik, Akku, Schutzdioden und Gehäuse ergänzen mehrere Gramm. Das verändert Schwerpunkt und Flugverhalten. Jede Miniaturisierung muss auf einer Präzisionswaage und im Flugtest bewertet werden.
- **Schock:** Der Aufprall kann den Sensor stark übersteuern. Wie viel g der Dart wirklich sieht, ist unbekannt. Zuerst Dummy-Darts mit Beschleunigungslogger auf dem Schlitten und im weichen Ziel messen. Erst danach entscheiden, ob ±16 g reicht oder ein Hoch-g-Sensor nötig ist.
- **Fertiges Produkt:** Ein alltagstauglicher, fertiger Sensor-Dart ist **in dieser Runde nicht realistisch**. Dafür braucht es robuste Miniatur-Platine, Antennen-Design, Ladegerät, Gehäuse, Dauerfestigkeit, Batteriesicherheit sowie CE/RED-/EMV-Prüfungen und Fertigungstoleranzen. Colibri Darts zeigt, dass es grundsätzlich geht, ist aber selbst noch in der Prototyp-/Finanzierungsphase.

---

## 7. Bring-up-Checkliste (Reihenfolge einhalten)

1. **Vor dem Anschließen:** Schaltplan gegen das eigene Modul prüfen (BMI160-Breakout: Spannungsregler? Pull-ups? CSB/SDO-Logik). Alle Verbindungen auf Kurzschluss zwischen 3,3 V und GND durchklingeln. LiPo-Polarität prüfen.
2. **TP4056 prüfen:** Modul mit Schutz? `Rprog` auf passenden Strom für den Akku geändert? Nur mit aufsichtsfähigem Aufbau und passendem Akku laden. Spannung am `OUT+` messen (nicht direkt am Akku, falls Schutzschaltung dazwischen ist).
3. **3,3-V-Rail prüfen:** Erst mit Labornetzteil mit Strombegrenzung (z. B. 3,3 V, 100 mA Begrenzung) oder über USB mit getrenntem LDO. Stromaufnahme im Ruhezustand notieren. 3,3 V an ESP32 und BMI160 messen. **Nie 5 V an 3V3 oder GPIO.**
4. **I2C prüfen:** Firmware flashen, Serial öffnen. Die IMU muss unter `0x68` antworten (bei Fehler gibt der Code automatisch einen I2C-Scan aus). Die Chip-ID des BMI160 muss `0xD1` sein; der Code prüft das. Wenn nicht: SDA/SCL vertauscht, Masse fehlt, Pull-ups fehlen, CSB nicht auf 3,3 V oder Modul nicht versorgt (beim MPU6050: AD0-Pin und WHO_AM_I prüfen).
5. **Ruhewerte prüfen:** Sensor flach hinlegen, `|a|` sollte etwa 1 g sein; Drehen in alle Richtungen ändert die Achsen, der Betrag bleibt etwa 1 g. Gyro sollte in Ruhe nahe 0 °/s liegen (Rauschen notieren).
6. **Abtastung messen:** Tatsächliche Rate, Jitter und `dropped_samples` prüfen. Dafür z. B. ein Status-Pin oder Serial-Zähler über eine feste Zeit nutzen; bei 800 Hz müssen in 10 s etwa 8000 Samples ankommen. Abweichungen dokumentieren.
7. **BLE prüfen:** Mit „nRF Connect“ oder „LightBlue“ verbinden. Gerätename `FlightBull-Dart-01`, Service und Charakteristik müssen erscheinen. MTU aushandeln (185). `ok=0`-Paket nach einem Testsprung ansehen; es darf kein erfundener Wert kommen.
8. **Schwellwerte und Sättigung testen:** Schlitten mit verschiedenen Stärken starten, Rohdaten und Serial-Ausgabe ansehen. Prüfen, ob Start, Freifall, Aufprall und Ruhe zuverlässig erkannt werden. Fehlauslöser durch Schütteln, Hinlegen, fallen lassen testen.
9. **Referenzkalibrierung:** Kamera oder HB100 aufbauen, 30–60 Würfe mit Rohdaten aufnehmen, Modell fitten, Prüfmenge auswerten, `a`, `b`, Bereich und `valid=true` eintragen. Danach erneut Testwürfe: `ok=1` und plausible Werte nur im kalibrierten Bereich.
10. **Akku-/Ladetest:** Nur überwacht. Ladestrom, Zellspannung, Temperatur und Ladeende prüfen. Laufzeit messen. Schalter aus beim Laden. Akku nach Tests auf Beschädigung prüfen.
11. **Erst dann Stufe B:** Elektronik in größeres Testgehäuse, weiches Ziel, Schutzbrille, niemand im Flugweg. Gewicht, Schwerpunkt, Schock und Haltbarkeit messen.

---

## 8. Stückliste für den Dart-Bench-Prototyp (Stufe A)

**Preisstand:** 16.12.2026, inkl. MwSt., **ohne Versand**. Preise sind Momentaufnahmen und können stark schwanken. „Schätzung“ bedeutet: kein konkretes Angebot in dieser Runde geprüft.

| Pos. | Teil | Menge | Preis (€) | Quelle / Bemerkung |
| --- | --- | --- | --- | --- |
| 1 | ESP32-C3 SuperMini | 1 | 4,49 | Blinkyparts; andere Shops ca. 4,50–7,00 € |
| 2 | BMI160-Breakout (DFRobot Gravity SEN0250) | 1 | 9,90 | Botland; Modul-Schaltplan/Pull-ups prüfen |
| 3 | 1S-LiPo 3,7 V, 100–150 mAh, **geschützt** | 1 | ca. 8,00 (Schätzung, 7–10) | Referenz: 150-mAh-1S-LiPo bei Hobbyexclusiv 6,99 €; RC-Zellen sind oft **ungeschützt** – geschützte Zelle wählen |
| 4 | TP4056-USB-C-Lademodul **mit Schutz** | 1 | 0,85 | Roboter-Bausatz; Standard 1 A – `Rprog` für kleinen Akku ändern! |
| 5 | AP2112K-3.3, 10-µF/100-nF-Kondensatoren, 4,7-kΩ-Widerstände, Schalter | 1 Set | ca. 4,00 (Schätzung) | Elektronikteile; Pull-ups nur falls Modul keine hat |
| 6 | Breadboard 400 Kontakte + Jumper-Set 65 Kabel | 1 Set | 3,00 | BerryBase: 1,60 € + 1,40 € |
| 7 | Pogo-Pins, Magnete, kleine Ladeschale/Gehäuse | 1 Set | ca. 6,00 (Schätzung) | Mechanik/Kleinteile; verpolungssicher aufbauen |
| 8 | Testschlitten / größeres Testbarrel (3D-Druck-Material, Stange, Schrauben) | 1 Satz | ca. 10,00 (Schätzung) | Eigenen 3D-Drucker/Schulwerkstatt vorausgesetzt; Fremddruck teurer |
| | **Summe (Beispielrechnung mit Mittelwerten)** | | **ca. 46,24 €** | Spanne ca. **40–61 €**, zzgl. Versand; ohne Referenz-Messtechnik |

**Nicht in der Summe:**

- **Alternative MPU6050** statt BMI160: 4,59 € bei Conrad (Joy-IT-Modul) → etwa 5 € günstiger, aber nur Notlösung.
- **Superkondensator 1 F 5,5 V** (optional, nur Tischtest): 2,79–3,49 € laut Conrad-Sortiment; eigene Ladeelektronik nötig.
- **Referenz:** Hochgeschwindigkeitskamera/Smartphone mit Zeitlupe (oft vorhanden oder ausleihbar) oder HB100 + Verstärker (Schätzung 10–25 € plus Oszilloskop/Messinterface).
- **Werkzeug:** Multimeter, Lötkolben, Labornetzteil mit Strombegrenzung, Oszilloskop/Logikanalysator, Präzisionswaage, Schutzbrille, LiPo-Ladebeutel.
- **Kleinteile** wie USB-Kabel, Steckbrettdrähte, Schrumpfschlauch, Klebeband.

**Sicherheits-Wichtig:** Der 1-A-Standardladestrom des TP4056 ist für Pos. 3 ungeeignet. Vor dem ersten Laden `Rprog` ändern oder ein passendes Lademodul verwenden.

---

## 9. Grenzen und nächste Schritte

### Was dieser Prototyp nicht kann

- **Keine direkte Geschwindigkeitsmessung:** Die IMU liefert nur Beschleunigung und Drehrate. Die Geschwindigkeit ist eine kalibrierte Schätzung und hängt von Dart, Einbau, Werfer und Wurfstil ab.
- **Kein fertiger Dart:** Breadboard und Testbarrel sind groß und schwer. Ein Einbau in einen Standarddart ist Stufe C und nicht in dieser Runde gelöst.
- **Kein Hoch-g-Messsystem:** BMI160/MPU6050 enden bei ±16 g. Aufprallspitzen können übersteuern; die tatsächliche Höhe ist unbekannt.
- **Keine Rohdatenaufzeichnung in der Firmware:** Für die Kalibrierung muss der Logger noch ergänzt werden.
- **Kein Produkt:** Keine Zertifizierung, kein Gehäuse-Design, keine Serienfertigung, kein Pairing/Sicherheitskonzept.

### Nächste Schritte in sinnvoller Reihenfolge

1. Bauteile für Stufe A und Ladeschale aufbauen; TP4056 zuerst auf sicheren Ladestrom anpassen.
2. I²C- und BLE-Bring-up nach Checkliste; reale Abtastrate, Jitter und Ruherauschen messen.
3. Rohdaten-Logger im Firmware-Grundgerüst ergänzen (Puffer im RAM, Auslesen nach Ereignis).
4. Testsclitten bauen und Aufprall-/Startpeaks messen; Schwellwerte anpassen.
5. Referenzmessung mit Kamera oder HB100 aufbauen; 30–60 Würfe aufnehmen.
6. Kalibrierung fitten und auf Prüfmenge bewerten; erst dann `valid=true` setzen und Fehlerzahlen veröffentlichen.
7. Stufe B (größeres Testgehäuse) und danach entscheiden, ob Stufe C (Miniaturdart) technisch und finanziell sinnvoll ist.

---

## 10. Quellen

Alle Links am 16.12.2026 abgerufen. Preise sind Shop-Momentaufnahmen.

**Technik**

- Bosch Sensortec, BMI160-Datenblatt: <https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bmi160-ds000.pdf>
- Bosch BMI160 SensorAPI, Registerkonstanten: <https://raw.githubusercontent.com/boschsensortec/BMI160_SensorAPI/master/bmi160_defs.h>
- Linux-Kernel, BMI160-Treiber (ODR- und Registerwerte): <https://github.com/torvalds/linux/blob/master/drivers/iio/imu/bmi160/bmi160_core.c>
- Espressif, ESP32-C3 Technical Reference Manual (Strapping-Pins): <https://documentation.espressif.com/esp32-c3_technical_reference_manual_en.pdf>
- NuttX-Dokumentation, ESP32-C3-SuperMini (BOOT/GPIO8/GPIO9): <https://nuttx.apache.org/docs/latest/platforms/risc-v/esp32c3/boards/esp32c3-supermini/index.html>
- Bluegrays, ESP32-C3 Super Mini Pinout (I²C-Standardpins, Einschränkungen): <https://bluegrays.com/en/blog/esp32-c3-super-mini-pinout>
- Seeed Studio, XIAO nRF52840 (Daten, Größe, Deep Sleep): <https://www.seeedstudio.com/Seeed-XIAO-BLE-nRF52840-p-5201.html>
- Diodes Incorporated, AP2112-Datenblatt: <https://www.diodes.com/assets/Datasheets/AP2112.pdf>
- HB100 X-Band-Modul, Datenblatt (DigiKey): <https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/6360/HB100.pdf>
- HB100-Anwendungsschrift mit Doppler-Gleichung: <https://hacksterio.s3.amazonaws.com/uploads/attachments/284898/HB100_Microwave_Sensor_Application_Note.pdf>
- Bluegrays, TP4056 anschließen (Rprog-Ladestromtabelle): <https://bluegrays.com/de/blog/tp4056-anschliessen-18650-lademodul>
- Colibri Darts, Hardware und Prototyp: <https://www.colibridarts.com/> und Präsentation: <https://www.colibridarts.com/_files/ugd/4bb8a0_b7066cd3369242e38f2b4d9f1cbee6e2.pdf>
- Colibri Darts, Patentseite: <https://www.colibridarts.com/patent>

**Preise (16.12.2026)**

- Blinkyparts, ESP32-C3 SuperMini 4,49 €: <https://shop.blinkyparts.com/de/ESP32-C3-SuperMini-Kompaktes-WiFi-Bluetooth-5.0-Modul-mit-USB-C/blink23158>
- Botland, BMI160 Gravity SEN0250 9,90 €: <https://botland.de/schwerkraft-beschleunigungsmesser-und-gyroskope/19380-schwerkraft-bmi160-6dof-imu-3-achsen-beschleunigungsmesser-und-gyroskop-dfrobot-sen0250-6959420913381.html>
- Hobbyexclusiv, E-flite 1S 150 mAh 6,99 €: <https://www.hobbyexclusiv.de/E-flite-1S-37V-150mAh-45C-LiPo-Akku>
- Roboter-Bausatz, TP4056 USB-C 0,85 €: <https://www.roboter-bausatz.de/p/tp4056-1a-lithium-ionen-lipo-lademodul-fuer-arduino-usb-c>
- BerryBase, Breadboard 400 1,60 €: <https://berrybase.de/breadboard-mit-400-kontakten>
- BerryBase, Jumper-Set 65 Teile 1,40 €: <https://www.berrybase.de/jumper-kabel-kit-set-mit-65-kabeln-in-4-laengen-fuer-breadboards>
- Conrad, Joy-IT MPU6050 4,59 €: <https://www.conrad.de/de/p/joy-it-mpu6050-beschleunigungssensor-1-st-passend-fuer-entwicklungskits-bbc-micro-bit-arduino-raspberry-pi-rock-pi-banana-pi-c-control-calliope-2136256.html>
- Conrad, Superkondensatoren (1-F-Typen 2,79–3,49 €): <https://www.conrad.de/de/o/superkondensatoren-0245960.html>

