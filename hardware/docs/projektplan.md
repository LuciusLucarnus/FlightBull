# FlightBull Hardware – Projektplan

**Stand:** 16.12.2026  
**Für:** Lukas und das FlightBull-Team  
**Ziel:** Eine automatische Dart-Auswertung mit Kameras und ein Sensor-Dart, der die Wurfgeschwindigkeit an die FlightBull-App meldet.

> **Wichtig:** In dieser Runde wird nichts gekauft. Es wird keine echte Hardware gebaut oder getestet. Fertig sind ein Plan, ein Kamera-Scoring-Werkzeug mit synthetischen Testvideos, eine getestete JSONL-/HTTP-/SSE-Schnittstelle und ein Firmware-Grundgerüst für den Sensor-Dart (Host-Tests und ESP32-PlatformIO-Build bestanden, echte Hardware offen). Alle Preise sind Schätzungen für die spätere Planung.

---

## 1. Vision und Architektur

FlightBull Hardware hat zwei Teile:

1. **Kamera-Scoring:** Drei USB-Webcams schauen auf das Dartboard. Ein Laptop findet den neuen Dart, rechnet seine Position auf dem Board aus und bestimmt das Feld.
2. **Sensor-Dart:** Ein kleiner Beschleunigungssensor im Dart erkennt den Wurf. Ein Mikrocontroller schätzt die Geschwindigkeit und sendet sie per Bluetooth an die App.

Beide Teile müssen nicht direkt miteinander sprechen. Sie treffen sich in der FlightBull-App oder in einer kleinen Brücke auf dem Laptop.

### 1.1 Aufbau

```text
  3 USB-Webcams (120 Grad versetzt, LED-Ring)
                 |
                 | Bilder / Videos
                 v
  +----------------------------------------------+
  | Laptop: flightbull_scoring                   |
  |  1. Scheibe kalibrieren                      |
  |  2. Frame-Differenz (Bild vorher/nachher)    |
  |  3. Linien-Fit des Darts                     |
  |  4. Linien der 3 Kameras schneiden           |
  |  5. Feld, Ring und Punktzahl bestimmen       |
  +----------------------------------------------+
          |                         |
          | JSONL-Datei             | HTTP + SSE (umgesetzt: serve)
          v                         v
  data/results/throws.jsonl ---> [FlightBull-App]
                                     ^
                                     | BLE (Bluetooth Low Energy)
                                     |
                          [Sensor-Dart: IMU -> ESP32-C3 / nRF52840]
                                     |
                                     | optional: POST /api/v1/speed
                                     v
                          [Brücke: flightbull_scoring serve]

  Hinweis: Die App kann die JSONL-Datei direkt lesen oder die HTTP/SSE-Brücke nutzen.
           Die Geschwindigkeit kommt entweder direkt per BLE in die App oder über die Brücke.
```

### 1.2 So arbeitet das Kamera-Scoring

1. **Kalibrieren:** Ein gedrucktes Blatt mit vier kodierten Markern (280 × 180 mm, A4 quer) liegt flach auf dem Board. Jede Kamera erkennt die Marker und nutzt alle 16 Markerecken. Daraus lernt das Programm, wie Bildpixel zu Millimetern auf dem Board gehören. Diese Umrechnung heißt **Homografie**.
2. **Leeres Board merken:** Vor jedem Wurf nimmt jede Kamera ein leeres Board als Vergleichsbild auf. Alte Darts im Board sind dann schon im Vergleichsbild enthalten.
3. **Neuen Dart finden:** Das Programm vergleicht jedes neue Bild mit dem Vergleichsbild (**Frame-Differenz**). Was sich geändert hat, ist der neue Dart.
4. **Linie fiten:** Aus der Dart-Silhouette wird eine Gerade berechnet. Der Dart sieht in jeder Kamera wie eine Linie aus.
5. **Position fusionieren:** Jede Kamera-Linie wird in Board-Millimeter umgerechnet. Die drei Linien treffen sich an der Dartspitze. Der Schnittpunkt ist die Trefferposition `(x_mm, y_mm)`.
6. **Feld bestimmen:** Ein Blick auf Radius und Winkel ergibt Single, Double, Triple, Bull oder Miss.
7. **Ausgeben:** Pro Wurf entsteht ein JSON-Objekt. Es wird in `data/results/throws.jsonl` geschrieben. JSONL bedeutet: eine Zeile, ein JSON-Objekt.

**Warum drei Kameras?** Eine Kamera sieht nur eine Linie. Erst mehrere Linien aus verschiedenen Richtungen schneiden sich an der Spitze. Der Winkel von 120 Grad sorgt dafür, dass die Linien nicht fast parallel sind.

### 1.3 Software und Befehle (umgesetzt)

Das Python-Paket heißt `flightbull_scoring`. Es braucht Python 3, OpenCV und NumPy. Die Umgebung liegt im Ordner `.venv`.

| Befehl | Aufgabe | Ergebnis |
|---|---|---|
| `generate` | Erzeugt Testboard, Kalibrierbilder und kurze Videos mit Darts an bekannten Positionen. | `data/synthetic/` |
| `calibrate` | Erkennt die Kalibriermarker in den drei Kameras und berechnet die Homografien. | `data/synthetic/calibration.json` |
| `process` | Verarbeitet alle Testwürfe: Frame-Differenz, Linien-Fit, Fusion, Feldzuordnung. | `data/results/throws.jsonl` und Kontrollbilder |
| `evaluate` | Vergleicht die erkannten Felder mit den bekannten Sollwerten aus `truth.json`. | Vergleichsbericht mit Trefferquote und Positionsfehler |
| `serve` | Startet die HTTP/SSE-Brücke für die App. | Endpunkte unter `/api/v1/...` |

Beispielbefehle (aus dem Ordner `hardware`):

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt

.venv/bin/python -m flightbull_scoring generate  --out data/synthetic
.venv/bin/python -m flightbull_scoring calibrate --synthetic data/synthetic
.venv/bin/python -m flightbull_scoring process   --synthetic data/synthetic --out data/results
.venv/bin/python -m flightbull_scoring evaluate  --truth data/synthetic/truth.json --throws data/results/throws.jsonl
.venv/bin/python -m flightbull_scoring serve     --throws data/results/throws.jsonl --port 8765
```

Unter Windows heißen die letzten Befehle `.venv\Scripts\python.exe -m flightbull_scoring ...`. Die genauen Optionen stehen in der `README.md`.

### 1.4 Firmware-Grundgerüst (Build und Host-Test bestanden, nicht auf Hardware)

Der Sensor-Dart ist ein eigener Zweig. Das Grundgerüst liegt unter `firmware/sensor_dart/`. Die reine C++-Logik besteht 38 Host-Prüfungen mit synthetischen Zahlen. Der echte PlatformIO-Build für den ESP32-C3 ist erfolgreich (PlatformIO Core 6.2.0, `espressif32@9.0.0`, Arduino-ESP32 4.0.0; RAM 6,0 %, Flash 51,3 %). Flashen, echte IMU-/BLE-Daten und Messungen fehlen noch.

- **IMU lesen:** Beschleunigung und Drehrate werden mit hoher Abtastrate in einen Puffer geschrieben.
- **Wurf erkennen:** Ein einfacher Peak-Erkenner sucht einen starken Beschleunigungsstoß. Ein zweiter Peak markiert den Aufprall.
- **Geschwindigkeit schätzen:** Aus dem Muster zwischen Start und Aufprall wird mit einem kalibrierten Faktor eine Geschwindigkeit geschätzt. Das ist **keine direkte Messung** (siehe Abschnitt 4.3).
- **Per Bluetooth senden:** Der Mikrocontroller sendet ein kleines JSON-Paket mit Sequenznummer, Zeitstempel, Geschwindigkeit und Qualitätswert. Die App bekommt es per BLE-Benachrichtigung.

Details zu Schaltung, Aufbau und Kalibrierung stehen in `docs/sensor-dart.md`.

---

## 2. Stufenplan

Jede Stufe hat ein Ziel, ein Ergebnis und ein klares Abbruch- oder Erfolgskriterium. Eine Stufe gilt erst als fertig, wenn ihr Kriterium geprüft ist.

### Stufe 0 – Grundlagen und Datenmodell

**Status:** In dieser Runde umgesetzt (Software-Grundlage).

- **Ziel:** Board-Geometrie, Koordinaten, JSON-Format und synthetische Testdaten festlegen.
- **Ergebnis:** Einheitliche Felder für Treffer, Fusion und Geschwindigkeit. Ein Generator erzeugt eine realistische Draufsicht der Scheibe und verzerrte Kamerabilder.
- **Erfolgskriterium:** Geometrie-Tests für alle Ringe und Zahlen laufen fehlerfrei. Das JSON-Format ist dokumentiert.
- **Risiko:** Falsche Board-Maße. Gegenmaßnahme: Maße zentral an einer Stelle im Code und mit Quellen dokumentieren.

### Stufe 1 – Kamera-Scoring mit synthetischen Daten

**Status:** In dieser Runde umgesetzt (Software). Echte Kameras werden nicht verwendet.

- **Ziel:** Die ganze Kette einmal ohne Hardware durchspielen.
- **Ergebnis:** Kalibrierung aus Kamerabildern, Frame-Differenz, Linien-Fit, Fusion der drei Kameras, Feldzuordnung, JSONL-Ausgabe, Kontrollbilder sowie HTTP-/SSE-Brücke.
- **Nachweis:** 63 automatische Python-Tests bestanden. Der Demo-Lauf ordnet 12 von 12 synthetischen Würfen richtig zu; der Positionsfehler liegt im Mittel bei 0,38 mm und maximal bei 0,69 mm. Jeder Wurf nutzt alle drei Kameras. Die Werte gelten nur für die synthetische Szene.
- **Erfolgskriterium:** Erfüllt für die zwölf synthetischen Würfe ohne Grenznähe. Echte Würfe und echte Kameras sind damit nicht geprüft.
- **Risiken:** Der Test beweist nur die Software-Logik. Er beweist **nicht**, dass echte Kameras 99 % erreichen. Synthetische Bilder haben keinen Linseneffekt, kein Rauschen durch Bewegung und keine echten Schatten.

### Stufe 2 – Echte Kameras, LED-Ring und Kalibrierung

**Status:** Geplant. Nicht in dieser Runde.

- **Ziel:** Drei echte Webcams an einem echten Steel-Dartboard betreiben.
- **Ergebnis:** Gedrucktes Kalibrierblatt, stabile Halterungen, live oder als Aufnahme getestete Kameras, echte Wurfaufnahmen mit von Hand notierten Sollwerten.
- **Erfolgskriterium (Soll):** Mindestens 50 bis 100 beschriftete Testwürfe werden ausgewertet. Die Trefferquote wird ehrlich getrennt nach Beleuchtung, Board und Darttyp angegeben. Erst danach entscheidet man, ob man die Anlage weiter verfeinert.
- **Risiken:** Linsenverzerrung, Schatten, Spiegelungen, ein dunkler Dart auf einem dunklen Feld, Kabel vor der Kamera, verrutschte Halterungen. Gegenmaßnahmen: LED-Ring, steife Halterungen, Kalibrierung wiederholen, mindestens zwei Kameras pro Wurf nutzen.

### Stufe 3 – Sensor-Dart auf Breadboard und Testschiene

**Status:** Teilweise. Firmware-Grundgerüst, PlatformIO-Build, Schaltungsplan und Host-Tests sind fertig. Hardware, Flashen, echte IMU-Daten und Kalibrierung sind geplant und nicht gebaut.

- **Ziel:** Die Elektronik zuerst groß und bequem aufbauen. Noch nicht im Dart-Barrel.
- **Ergebnis:** ESP32-C3 (oder nRF52840) mit BMI160 auf Breadboard, Akku mit sicherem Lademodul, Testschlitten auf einer Schiene oder in einem größeren Rohr. Die Firmware ist als Grundgerüst vorhanden: Sie liest die IMU nominal mit 800 Hz, erkennt Start/Freiflug/Aufprall/Ruhe und sendet ohne gültige Kalibrierung absichtlich `ok=0` per BLE. Rohdaten-Logger und Referenzkalibrierung fehlen noch.
- **Kalibrierung:** Referenzmessung mit HB100-Radar oder Hochgeschwindigkeitskamera. Beide Verfahren haben eigene Fehler. Deshalb mehrere bekannte Geschwindigkeiten messen und die Streuung dokumentieren.
- **Erfolgskriterium (Soll):** Die Firmware erkennt jeden Testwurf zuverlässig als Ereignis. Die geschätzte Geschwindigkeit wird gegen die Referenz verglichen. Ziel sind weniger als 10 % Abweichung nach der Kalibrierung; ob das erreichbar ist, zeigt erst der Versuch.
- **Risiken:** IMU-Rauschen, Integration driftet, Start- und Aufprallzeitpunkt sind unklar, die Testschiene verändert die Bewegung. Gegenmaßnahme: viele Wiederholungen, feste Testschiene, mehrere Geschwindigkeitsstufen, rohe Messdaten speichern.

### Stufe 4 – Miniaturisierung, App-Anbindung und Feldtest

**Status:** Geplant. Nicht in dieser Runde.

- **Ziel:** Aus dem Testaufbau einen tragbaren Prototyp machen und mit der FlightBull-App verbinden.
- **Ergebnis:** Eigene kleine Platine, Gehäuse im oder am Barrel, Ladeschale, BLE-Kopplung mit der App, zeitliche Zuordnung von Wurf und Geschwindigkeit. Danach ein Feldtest mit mehreren Spielern und sehr vielen Würfen.
- **Erfolgskriterium (Soll):** Der Prototyp übersteht einen Trainingsabend. BLE verbindet sich zuverlässig. Die App zeigt Treffer und Geschwindigkeit zusammen an. Die Kamera-Trefferquote wird über mindestens mehrere hundert echte Würfe gemessen.
- **Risiken:** Platzmangel im etwa 7 mm dünnen Barrel, Gewicht und Balance, Wärme, Akkulaufzeit, Verbindungsabbrüche, Ladekontakte, App-Kompatibilität. Dazu kommen Funkzulassung und Produktsicherheit (CE). Das ist kein Schulthema mehr, sondern braucht später professionelle Prüfung.

**Kurz gesagt:** Stufe 1 ist ein Software-Nachweis. Stufe 2 und 3 sind Machbarkeitstests. Ein fertiger Verkaufs-Dart ist erst nach Stufe 4 und weiteren Prüfungen denkbar.

---

## 3. Stückliste mit Preisschätzung

**Preisstand:** 16.12.2026. Alle Preise in Euro inklusive Mehrwertsteuer, **zzgl. Versand**. Es handelt sich um Momentaufnahmen und Schätzungen. Preise schwanken. **In dieser Runde wird nichts gekauft.**

### 3.1 Kamera-Scoring

| Nr. | Teil | Menge | Preis je Stück | Summe | Quelle / Hinweis |
|---|---|---:|---:|---:|---|
| 1 | USB-Webcam Logitech C920 (1080p, 30 fps) | 3 | 60–80 € | 180–240 € | Viking 59,99 €; Preisvergleich ab 78,54 €. Günstigere 720p-Webcams sind möglich, müssen aber in der Halle und bei LED-Licht getestet werden. |
| 2 | LED-Ring Target Corona (360 Grad) | 1 | 84,90 € | 84,90 € | cubedarts.de. Alternative: generischer 360-Grad-LED-Ring für 41,99 € (Kaufland, Marktplatzangebot). |
| 3 | Kamerahalterungen (3D-Druck oder Alu, selbst gebaut) | 3 | – | 20–40 € | **Schätzung**, kein Angebot geprüft. Filament, Schrauben, Aluprofil. Ein 3D-Drucker in der Schule wird angenommen. |
| 4 | Laptop | 1 | 0 € | 0 € | **Vorhanden angenommen.** Empfehlung: 16 GB RAM und drei getrennte USB-Anschlüsse. Autodarts empfiehlt für eigene Kameras eigene USB-Ports statt eines Hubs. |
| 4a | Alternative: gebrauchter Laptop (refurbished) | 1 | 320–500 € | 320–500 € | MediaMarkt/AfB-Angebote, z. B. 319 € (HP EliteBook 840 G6, 16 GB RAM) oder 499 € (HP ZBook Fury 15 G7, 16 GB RAM). Nur nötig, wenn kein Laptop vorhanden ist. |
| 5 | Steel-Dartboard + Surround | 1 | 0 € | 0 € | **Vorhanden angenommen**, nicht mitgerechnet. |

**Zwischensumme Kamera-Setup ohne Laptop:** ca. **285–365 €** mit Target Corona. Mit dem günstigeren LED-Ring ca. **242–322 €**. Mit refurbished Laptop ca. **605–865 €**.

### 3.2 Sensor-Dart-Prototyp

| Nr. | Teil | Menge | Preis je Stück | Summe | Quelle / Hinweis |
|---|---|---:|---:|---:|---|
| 6 | ESP32-C3 SuperMini (WLAN/BLE, USB-C) | 1 | 4,49–6,99 € | 4,49–6,99 € | BlinkyParts 4,49 €; arduino-projekte.info 6,99 €. Gute Wahl, weil Lukas ESP32 kennt. |
| 6a | Alternative: Seeed XIAO nRF52840 | 1 | 9,40–20,95 € | 9,40–20,95 € | Reichelt 9,40 € ohne Stiftleiste. Größere Variante „Sense Plus“ 20,95 €. Kleiner und stromsparender, aber teurer. |
| 7 | BMI160-Modul (6-Achsen-IMU) | 1 | 9,90 € | 9,90 € | Botland (DFRobot Gravity). Der Chip selbst ist nur 2,5 × 3,0 × 0,83 mm²; das Modul ist ein bequemes Entwicklungsboard. |
| 7a | Alternative: MPU6050-Modul | 1 | 4,59–5,00 € | 4,59–5,00 € | Conrad 4,59 €; Botland 5,00 €. Günstiger, oft stärker verrauscht. Für den ersten Versuch okay; BMI160 ist die bessere Wahl. |
| 8 | 1S-LiPo-Akku, 3,7 V, 150 mAh | 1 | 6,99 € | 6,99 € | Hobbyexclusiv (E-flite 150 mAh). **Achtung: sehr kleine Zelle, Ladestrom begrenzen!** |
| 8a | Alternative: Superkondensator 1 F, 5,5 V | 1 | 2,79–3,49 € | 2,79–3,49 € | Conrad. Speichert sehr wenig Energie, Spannung sinkt beim Entladen stark ab. Braucht Ladebegrenzung und wahrscheinlich einen Wandler. Nicht einfach gegen den Akku tauschen. |
| 9 | TP4056-USB-C-Lademodul | 1 | 0,85–3,07 € | 0,85–3,07 € | Roboter-Bausatz 0,85 €; Vipitec 3,07 €. **Standardmodule laden oft mit 1 A. Das ist für 150 mAh zu viel.** Ladestrom auf etwa 0,5 C (ca. 75 mA) anpassen oder ein passendes Modul wählen. |
| 10 | Ladeschale / Pogo-Pins / Magnete | 1 Satz | – | 5–10 € | **Schätzung**, kein Angebot geprüft. Für den ersten Prototyp besser USB-C-Kabel direkt am Lademodul nutzen. |
| 11 | Testbarrel / altes Barrel + 3D-gedruckter Testschlitten | 1 Satz | – | 15–30 € | **Schätzung**. Altes Barrel oder alter Dart eventuell vorhanden. Schiene aus Aluprofil oder Holz. |
| 12 | Breadboard, Jumper, Kleinteile | 1 Satz | – | 3–8 € | BerryBase: Breadboard 1,60 €, Jumper-Set 1,40 €. Rest (Widerstände, Stiftleisten, Kabel) geschätzt. |
| 13 | HB100-Doppler-Radar (optional, als Referenz oder Alternative) | 1 | – | 5–15 € | **Preis geschätzt**, kein Angebot geprüft. Datenblatt: 10,525 GHz, 5 V, typisch 30–40 mA. Das Rohsignal ist sehr schwach und braucht Verstärker, Filter und FFT. |

**Zwischensumme Sensor-Dart-Prototyp:**

- Basis (ESP32-C3, BMI160, LiPo, TP4056, Testschlitten, Kleinteile): ca. **40–65 €**.
- Mit Ladeschale und optionalem HB100: ca. **50–90 €**.
- Mit MPU6050 statt BMI160: etwa 5 € günstiger.

### 3.3 Gesamtschätzung

| Variante | Grobe Summe |
|---|---:|
| Kamera-Setup + Sensor-Prototyp, Laptop vorhanden, Target Corona, ohne Ladeschale/HB100 | ca. 325–430 € |
| Wie oben, inklusive Ladeschale und HB100 | ca. 335–455 € |
| Zusätzlich refurbished Laptop (320–500 €) | ca. 655–955 € |

Das sind Planungshausnummern. Versand, Werkzeug, 3D-Druck-Filament und ein eventuell nötiges neues Dartboard sind nicht einzeln enthalten. Es wurde nichts bestellt.

---

## 4. Grenzen und Risiken – ehrlich gesagt

### 4.1 Was die synthetischen Tests beweisen

Die Testvideos werden vom eigenen Programm aus bekannten Positionen erzeugt. Sie zeigen, ob Kalibrierung, Frame-Differenz, Linien-Fit, Fusion und Feldzuordnung zusammenpassen. Mehr nicht.

- Die Tests beweisen **keine** echte Trefferquote.
- Die Tests beweisen **keine** Funktion bei Gegenlicht, Schatten, Unschärfe oder Kabeln vor der Linse.
- Die Tests beweisen **keine** Geschwindigkeitsmessung.
- Die Zahl „bis zu 99 %“ stammt aus der Autodarts-Dokumentation als Möglichkeit. Für dieses Projekt ist sie kein Messergebnis. Eine belastbare Angabe braucht tausende echte, von Hand geprüfte Würfe unter verschiedenen Bedingungen.

### 4.2 Risiken beim Kamera-Scoring

- **Linsenverzerrung:** Reale Kameras verbiegen gerade Linien. Die einfache Homografie gleicht nur die Perspektive aus. Nötig sind gute, möglichst verzerrungsarme Kameras und/oder eine zusätzliche Linsenkorrektur.
- **Kalibrierung verrutscht:** Schon ein kleiner Stoß an einer Kamera oder am Board kann die Zuordnung verschieben. Gegenmaßnahme: steife Halterung, Prüfmarken, regelmäßig neu kalibrieren.
- **Licht und Schatten:** Der LED-Ring hilft, aber glänzende Darts oder ein dunkler Dart auf einem schwarzen Feld bleiben schwierig.
- **Bewegungsunschärfe:** Ein Dart ist schnell. Oft gibt es nur wenige scharfe Bilder. Die Software braucht Standbilder, in denen der Dart steckt.
- **Falsche Ereignisse:** Frame-Differenz erkennt jede Änderung. Ein Arm im Bild, das Herausziehen eines Darts oder ein herunterfallender Dart können Störungen auslösen. Gegenmaßnahme: klare Zustände („Dart steckt“ / „Board leer“) und Qualitätsprüfung.
- **Drähte und Bouncer:** Trifft der Dart einen Draht oder fällt er heraus, ist die Trefferposition mehrdeutig. Das muss später mit echten Würfen untersucht werden.
- **Rechenlast:** Drei Videos gleichzeitig zu dekodieren und zu verarbeiten, kann einen alten Laptop auslasten. Die Leistung wird erst auf echter Hardware gemessen.

### 4.3 Risiken bei der Geschwindigkeitsmessung

**30-fps-Webcams reichen nicht für die Geschwindigkeit.** Ein Bild alle 33 Millisekunden ist für die kurze Flugphase zu grob. Deshalb braucht es den Sensor-Dart oder ein Radar.

**IMU im Dart:**

- Eine IMU misst Beschleunigung und Drehrate. Sie misst **nicht direkt** die Geschwindigkeit.
- Geschwindigkeit wäre das Integral der Beschleunigung. Dieses Integral driftet stark, weil Sensorfehler und unbekannte Startzeitpunkte sich aufsummieren.
- Der Ausweg ist ein Mustervergleich: Peaks und Form der Beschleunigungskurve werden mit Referenzwürfen verglichen. Das muss für jeden Dartaufbau neu kalibriert werden.
- Die IMU sitzt im Dart und dreht sich mit. Beschleunigungssensoren messen auch die Erdanziehung. Lage und Drehung müssen deshalb sorgfältig verrechnet werden.
- Der Aufprall erzeugt einen sehr großen Stoß. Der Sensorbereich (±16 g beim BMI160) kann übersteuern. Ob der Aufprall noch brauchbar erkennbar ist, muss gemessen werden.

**HB100-Radar:**

- Das HB100 sendet bei 10,525 GHz und misst die Frequenzverschiebung des reflektierten Signals. Diese Verschiebung hängt von der Geschwindigkeit in Richtung des Radars ab.
- Das Ausgangssignal ist sehr schwach (Mikrovolt). Ohne Verstärker, Filter und saubere Stromversorgung ist es praktisch nicht nutzbar.
- Die Frequenz muss per FFT bestimmt werden. Ein kleiner Dart liefert wenig Reflexion. Ob das Signal im lauten Dartkeller ausreicht, ist offen.
- Das Radar erfasst nur den Anteil der Geschwindigkeit entlang seiner Blickachse. Schräger Wurf bedeutet Messfehler. Bewegungen im Raum können das Signal stören.
- Das HB100 ist ein Modul für Experimente. Funkzulassung und erlaubte Nutzung in Deutschland sind vor einem Einsatz außerhalb des Basteltischs zu prüfen.

**Kalibrierung:** Egal ob IMU oder Radar, man braucht eine unabhängige Referenz. Eine Hochgeschwindigkeitskamera mit bekannter Bildrate und ein Maßstab auf der Testschiene sind eine Möglichkeit. Ein zweites Radar ist eine andere. Beide Referenzen haben selbst Messfehler, die dokumentiert werden müssen. Erfundene Vergleichswerte gibt es hier nicht.

### 4.4 Risiken bei Mechanik und Miniaturisierung

- Ein normales Steel-Dart-Barrel ist innen nur etwa 7 mm dünn. Ein ESP32-C3-SuperMini-Board, ein BMI160-Breakout, ein Akku und ein Lademodul passen **nicht** hinein.
- Schon die bloße Platine und der Akku verändern Gewicht, Schwerpunkt und Flugverhalten. Der Dart muss neu ausbalanciert werden.
- Kabel und Stecker halten keine Wurfkräfte aus. Sie reißen oder lösen sich.
- Deshalb gilt: **Zuerst Testschlitten oder größeres Barrel.** Dort kann man messen, ob die Sensorik überhaupt brauchbare Daten liefert. Erst danach lohnt sich eine eigene kleine Platine für das Barrel.
- Ein fertiger, kaufbarer Sensor-Dart ist in dieser Runde **nicht realistisch**. Colibri Darts zeigt auf seiner Website einen Prototyp mit Beschleunigungssensor, Gyroskop, Ultrakondensatoren und Bluetooth. Das Unternehmen sammelt laut eigener Präsentation noch Geld für die Miniaturisierung und Serienfertigung. Es ist kein fertiges Massenprodukt, auf das man einfach aufsetzen kann. Ein Eigenbau in Barrel-Größe ist ein eigenes großes Projekt.

### 4.5 Risiken bei Akku, Laden und Elektronik

- **LiPo-Akkus sind empfindlich.** Nicht quetschen, nicht anstechen, nicht ohne Schutz laden. Beim Laden nie unbeaufsichtigt lassen. Eine feuerfeste Unterlage oder LiPo-Schutztasche benutzen.
- **Ladestrom prüfen:** TP4056-Module sind oft auf 1 A eingestellt. Ein 150-mAh-Akku darf damit nicht geladen werden. Etwa 75 mA (0,5 C) sind ein üblicher Richtwert; die genauen Grenzen stehen im Datenblatt des Akkus. Dafür muss der Programmierwiderstand am Modul geändert oder ein passendes Lademodul gekauft werden.
- **Polarität prüfen:** Falsch angelötete Akkus oder vertauschte Stecker zerstören Module sofort.
- **Superkondensator:** 1 F bei 5,5 V speichert nur wenig Energie. Beim Entladen sinkt die Spannung. Ein 3,3-V-System braucht deshalb einen Wandler oder eine sehr kurze Laufzeit. Für erste Versuche mit Kabel ist ein LiPo einfacher.
- **Stromversorgung der IMU:** Viele Module haben eigene Spannungsregler und Pegelwandler. Das ESP32-C3-Board liefert 3,3 V. Die Module müssen dazu passen. Schaltungsdetails stehen in `docs/sensor-dart.md`.

### 4.6 Risiken bei Bluetooth, App und Recht

- **Bluetooth:** BLE ist robust, aber nicht unfehlbar. Abstand, WLAN im 2,4-GHz-Band und der Körper des Spielers können die Verbindung stören. Große JSON-Pakete brauchen eine ausgehandelte Paketgröße (MTU); sonst muss das Paket kleiner sein.
- **Uhren laufen verschieden:** Laptop und Dart haben getrennte Zeitgeber. Ein Wurf und eine Geschwindigkeitsmeldung müssen über ein Zeitfenster und/oder eine Sequenznummer zusammengeführt werden. Die Verzögerung von BLE muss man messen.
- **App-Schnittstelle:** FlightBull entsteht in einem anderen Chat. Die endgültige App-Anbindung ist offen. Das JSON-Format in Abschnitt 5 ist der Vorschlag für die Schnittstelle.
- **Prototyp statt Produkt:** Ein Bastelprototyp hat keine CE-Kennzeichnung, keine geprüfte Funkzulassung und keine geprüfte Produktsicherheit. Ein Betrieb im eigenen Zimmer ist etwas anderes als ein Verkauf oder eine öffentliche Veranstaltung. Vor einer Veröffentlichung braucht es rechtliche und sicherheitstechnische Prüfung.

---

## 5. Schnittstelle zur FlightBull-App

Die App bekommt pro Wurf ein JSON-Objekt. In der Datei `throws.jsonl` steht ein Objekt pro Zeile. Die gleichen Objekte liefert die HTTP-Brücke (`serve`).

### 5.1 Trefferobjekt (Schema-Version 1.0)

Beispiel mit `dart: null` (kein Geschwindigkeitswert vorhanden). Die Zahlen sind nur Formbeispiele.

```json
{
  "schema_version": "1.0",
  "event": "throw",
  "status": "ok",
  "event_id": "0b6f3a9e-4e1c-4a56-9d7e-2f7c8b1a2d34",
  "session_id": "synthetic-session-001",
  "throw_index": 1,
  "timestamp": "2026-12-16T12:00:00Z",
  "hit": {
    "call": "T20",
    "number": 20,
    "ring": "triple",
    "multiplier": 3,
    "score": 60,
    "x_mm": 0.0,
    "y_mm": 103.0
  },
  "fusion": {
    "confidence": 0.93,
    "spread_mm": 0.6,
    "rms_mm": 0.4,
    "agreement": true,
    "cameras_used": 3,
    "inlier_ids": ["cam0", "cam1", "cam2"],
    "agreement_threshold_mm": 2.0
  },
  "cameras": [
    {
      "camera_id": "cam0", "ok": true, "fit_score": 0.93, "residual_mm": 0.4,
      "used": true, "line_length_px": 132.0, "area_px": 1900, "aspect": 5.2,
      "event_frames": [10, 23], "error": null
    }
  ],
  "dart": null
}
```

Das Beispiel ist gekürzt: `cameras` enthält in der echten Ausgabe alle drei Kameras. Die Zahlen sind Formbeispiele.

| Feld | Bedeutung |
|---|---|
| `schema_version` | Version des Formats, aktuell `"1.0"`. |
| `event` | Ereignisart, aktuell `"throw"`. |
| `status` | `"ok"` oder `"detection_failed"`. Bei `detection_failed` ist `hit` gleich `null`; es wird kein falscher `MISS` gemeldet. |
| `event_id` | Eindeutige Kennung dieses Wurfs. |
| `session_id` | Kennung des Laufs / der Aufnahme. |
| `throw_index` | Fortlaufende Nummer im Lauf, ab 1. |
| `timestamp` | Zeitpunkt in UTC als ISO-8601-Text. |
| `hit.call` | Kurzer Name: `T20`, `D16`, `S5`, `25`, `50` oder `MISS`. |
| `hit.number` | Zahl von 1 bis 20, oder `null` bei Bull und Miss. |
| `hit.ring` | `single`, `double`, `triple`, `outer_bull`, `inner_bull` oder `miss`. |
| `hit.multiplier` | 1, 2 oder 3; 0 bei Miss. |
| `hit.score` | Punktzahl: 0 bis 60. Outer Bull = 25, Inner Bull = 50. |
| `hit.x_mm`, `hit.y_mm` | Trefferposition in Millimetern. Ursprung ist die Boardmitte, x nach rechts, y nach oben. |
| `fusion.confidence` | Vertrauen der Fusion von 0 bis 1 (Linienqualität, Streuung, Kamerazahl). |
| `fusion.spread_mm` | Größter Abstand zwischen fusioniertem Punkt und den genutzten Kameralinien in Millimetern. Klein ist gut. |
| `fusion.rms_mm` | Quadratischer Mittelwert dieser Abstände. |
| `fusion.agreement` | `true`, wenn mindestens zwei Kameralinien innerhalb der Konsensgrenze (Standard 2,0 mm) übereinstimmen. |
| `fusion.cameras_used` | Anzahl der Kameras, die zur Fusion beigetragen haben (2 oder 3). |
| `fusion.inlier_ids` | Kamera-IDs, deren Linien zum Konsens gehören. |
| `cameras[]` | Pro Kamera: `ok`, `fit_score` (Linienfit 0..1), `residual_mm` (Abstand zum Fusionspunkt), `used`, `line_length_px`, `area_px`, `aspect`, `event_frames`, `error`. Die App sollte sich auf `hit` und `fusion` verlassen. |
| `dart` | `null` oder ein Geschwindigkeitsobjekt wie unten. |

Koordinaten: `x = 0`, `y = 0` ist die Boardmitte. `y` zeigt nach oben, also liegt die 20 bei positivem `y`. Ein Wurf außerhalb des Doppelrings (Radius größer als 170 mm) ergibt `MISS` mit Punktzahl 0.

**Geschwindigkeitsobjekt (`dart`):**

| Feld | Bedeutung |
|---|---|
| `speed_mps` | Geschwindigkeit in Metern pro Sekunde. |
| `speed_kmh` | Geschwindigkeit in Kilometern pro Stunde (`speed_mps × 3,6`). |
| `source` | Woher der Wert kommt, z. B. `"imu"`, `"radar"` oder `"manual"`. |
| `quality` | Qualitätsstufe, z. B. `"ok"`, `"low"` oder `"unknown"`. |
| `measured_at` | Zeitpunkt der Messung als ISO-8601-Text. |

Wenn kein Speed-Wert vorliegt, ist `dart` gleich `null`. Es werden niemals Werte erfunden oder geschätzt, die nicht gemessen wurden.

### 5.2 HTTP-Brücke (umgesetzt mit `serve`)

| Methode und Pfad | Zweck |
|---|---|
| `GET /health` | Prüft, ob die Brücke läuft, und nennt die Anzahl der Würfe und wartenden Geschwindigkeiten. |
| `GET /api/v1/throws` | Gibt gespeicherte Würfe zurück. Mit `?since=<n>` nur Würfe mit `throw_index > n`. |
| `GET /api/v1/throws/latest` | Gibt den letzten Wurf zurück (404, wenn noch keiner da ist). |
| `GET /api/v1/throws/stream` | SSE-Livestream. Neue Würfe kommen als Ereignis `throw`. SSE ist ein einseitiger HTTP-Kanal für Live-Daten. |
| `POST /api/v1/speed` | Nimmt eine Geschwindigkeitsmeldung an und ordnet sie einem Wurf zu. |

Die Brücke liest die JSONL-Datei und erkennt neu angehängte Zeilen (Abfrage alle 0,1 s). Eine Geschwindigkeit wird entweder direkt über `throw_index` zugeordnet, an einen frischen noch unpaaren Wurf innerhalb des Zeitfensters (`--speed-window`, Standard 3 s) gehängt oder kurz gespeichert, bis der nächste Wurf eintrifft. Die Zuordnung passiert im Speicher der Brücke; die JSONL-Datei wird nicht neu geschrieben. CORS ist für lokale App-Entwicklung offen (`*`).

Beispiel für `POST /api/v1/speed` (Werte sind Formbeispiele, keine Messung):

```json
{
  "device_id": "fb-dart-01",
  "speed_mps": 18.0,
  "speed_kmh": 64.8,
  "source": "imu",
  "quality": "ok",
  "measured_at": "2026-12-16T12:00:00Z"
}
```

`speed_kmh` ist optional und wird aus `speed_mps × 3,6` geprüft. `throw_index` ist optional. Antworten: `200` (zugeordnet), `202` (wartet auf nächsten Wurf), `400` (ungültige Daten), `404` (Wurf nicht gefunden), `409` (Wurf hat schon eine Geschwindigkeit).

Die App kann die JSONL-Datei direkt lesen, wenn sie auf demselben Laptop läuft. Für Live-Anzeige dienen HTTP und SSE. GET, POST, SSE und die Wurf-/Speed-Zuordnung sind automatisch getestet.

---

## 6. Nächste Schritte und offene Entscheidungen

### 6.1 Nächste Schritte

1. **App an der Schnittstelle anbinden:** JSONL, HTTP oder SSE in FlightBull einlesen. Die App-Seite mit den Beispieldaten aus `data/results/throws.jsonl` abgleichen.
2. **BLE-Brücke festlegen:** Wer liest das BLE-Paket des Darts und schickt es an `POST /api/v1/speed`? Welches Zeitfenster gilt für die Zuordnung?
3. **Stufe 2 vorbereiten:** Drei Webcams und LED-Ring besorgen, wenn das Budget steht. Halterungen konstruieren. Kalibrierblatt in 100 % Größe drucken und die Tag-Abstände nachmessen.
4. **Erste echte Würfe aufnehmen:** 50 bis 100 Würfe mit Sollwert notieren. Erst dann eine echte Trefferquote ausrechnen.
5. **Stufe 3 aufbauen:** ESP32-C3 + BMI160 auf Breadboard, Firmware aufspielen, Rohdaten aufzeichnen. Testschlitten bauen. Referenzmessung mit HB100 oder Hochgeschwindigkeitskamera vorbereiten.
6. **Erst danach miniaturisieren:** Wenn die Daten auf dem Testschlitten brauchbar sind, über eine eigene kleine Platine und ein Barrel-Gehäuse nachdenken.

### 6.2 Offene Entscheidungen

| Frage | Optionen | Tendenz |
|---|---|---|
| Wie liest die App die Würfe? | JSONL-Datei, HTTP, SSE | JSONL zuerst, SSE für Live. Endgültig mit dem App-Entwickler klären. |
| Welcher Mikrocontroller? | ESP32-C3 SuperMini, XIAO nRF52840 | ESP32-C3 für den Einstieg, weil bekannt und günstig. nRF52840 später, wenn es kleiner und stromsparender sein muss. |
| Welche IMU? | BMI160, MPU6050 | BMI160 für den ernsthaften Prototyp, MPU6050 nur zum billigen Einstieg. |
| Welche Energiequelle? | LiPo, Superkondensator | LiPo mit sicherem Lademodul für den Prototyp. Superkondensator erst, wenn Ladezeit und Laufzeit wirklich gebraucht werden. |
| Wie wird die Geschwindigkeit kalibriert? | HB100, Hochgeschwindigkeitskamera, beides | Mit dem arbeiten, was die Schule oder das Berufskolleg stellen kann. Beides getrennt prüfen. |
| Wo werden die Kameras befestigt? | Am LED-Ring, an eigener Wandhalterung | Eigene steife Halterung, damit die Kalibrierung nicht so leicht verrutscht. |
| Wann ist ein Kauf sinnvoll? | Sofort, nach Stufe 1, nach einem Vorführtermin | Erst nach Sichtung der Software-Demo und Genehmigung des Budgets. |

---

## 7. Quellen

**Technik und Vorbilder**

- Autodarts: DIY-Kamera-Scoring, drei Kameras, LED-Ring, „bis zu 99 %“ als Möglichkeit: <https://autodarts.diy/>
- Autodarts Systemvoraussetzungen (eigene USB-Ports, kein Hub): <https://docs.autodarts.com/getting-started/system-requirements/>
- Autodarts Kamera-Positionierung (120 Grad, Winkel): <https://github.com/NullP0int/autodarts.io-readme>
- Colibri Darts: Prototyp mit IMU, Ultrakondensatoren, Bluetooth; laut Unterlagen noch in Miniaturisierung und Finanzierung: <https://www.colibridarts.com/> und <https://www.colibridarts.com/_files/ugd/4bb8a0_b7066cd3369242e38f2b4d9f1cbee6e2.pdf>
- HB100-Datenblatt (10,525 GHz, 5 V, 30–40 mA, sehr schwaches Doppler-Signal): <https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/6360/HB100.pdf>
- HB100-Anwendungshinweis: <https://antennatestlab.com/wp-content/uploads/2019/07/HB100-Spec-Sheet-Radar-Sensor-Application-Note-Data-Sheet.pdf>
- BMI160-Datenblatt: <https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bmi160-ds000.pdf>
- MPU6050 bei Botland (Datenblattangaben ±16 g, ±2000 °/s): <https://botland.de/gyroskope/3888-mpu-6050-3-achsen-beschleunigungsmesser-und-i2c-gyroskop-dfrobot-modul-6959420908240.html>

**Preise (abgerufen am 16.12.2026)**

- Logitech C920 bei Viking (59,99 €): <https://viking.de/de/logitech-hd-pro-c920-webcam-p-8087350>
- Logitech C920 Preisvergleich (ab 78,54 €): <https://www.hardwareschotte.de/preisvergleich/Logitech-Hd-Pro-Webcam-C920-960-000768-Schwarz-p21523070>
- Target Corona LED-Ring (84,90 €): <https://cubedarts.de/products/target-corona-led-lichtring>
- Generischer 360-Grad-LED-Ring (41,99 €, Marktplatz): <https://www.kaufland.de/product/587999838>
- Refurbished-Laptops mit 16 GB RAM bei MediaMarkt (u. a. 319 € und 329 €): <https://www.mediamarkt.de/de/list/laptop-16-gb-ram>
- HP ZBook Fury 15 G7 refurbished (499 €): <https://www.mediamarkt.de/de/product/-185507694.html>
- ESP32-C3 SuperMini bei BlinkyParts (4,49 €): <https://shop.blinkyparts.com/de/ESP32-C3-SuperMini-Kompaktes-WiFi-Bluetooth-5.0-Modul-mit-USB-C/blink23158>
- ESP32-C3 SuperMini bei arduino-projekte.info (6,99 €): <https://arduino-projekte.info/products/esp32-c3-supermini-kompaktes-wi-fi-ble-development-board-mit-risc-v-power>
- Seeed XIAO nRF52840 bei Reichelt (9,40 € ohne Stiftleiste): <https://www.reichelt.com/de/en/shop/product/xiao_nrf52840_bt5_0_without_header-358357>
- Seeed XIAO nRF52840 Sense Plus bei Reichelt (20,95 €): <https://www.reichelt.de/de/de/shop/produkt/xiao_nrf52840_sense_plus_bt5_0-395758>
- BMI160-Modul bei Botland (9,90 €): <https://botland.de/schwerkraft-beschleunigungsmesser-und-gyroskope/19380-schwerkraft-bmi160-6dof-imu-3-achsen-beschleunigungsmesser-und-gyroskop-dfrobot-sen0250-6959420913381.html>
- MPU6050 bei Conrad (4,59 €): <https://www.conrad.de/de/p/joy-it-mpu6050-beschleunigungssensor-1-st-passend-fuer-entwicklungskits-bbc-micro-bit-arduino-raspberry-pi-rock-pi-banana-pi-c-control-calliope-p-2136256.html>
- E-flite 1S 150-mAh-LiPo bei Hobbyexclusiv (6,99 €): <https://www.hobbyexclusiv.de/E-flite-1S-37V-150mAh-45C-LiPo-Akku>
- Superkondensatoren bei Conrad (2,79–3,49 €): <https://www.conrad.de/de/o/superkondensatoren-0245960.html>
- TP4056 USB-C bei Roboter-Bausatz (0,85 €): <https://www.roboter-bausatz.de/p/tp4056-1a-lithium-ionen-lipo-lademodul-fuer-arduino-usb-c>
- TP4056 USB-C bei Vipitec (3,07 €): <https://www.vipitec.de/produkt/tp4056-c-laderegler-fuer-einen-li-ion-lipo-akku-mit-berladeschutz-und-tiefentladeschutz-usb-c-5-v-1-a_06-0010-00002>
- Breadboard und Prototyping bei BerryBase (Breadboard 1,60 €): <https://www.berrybase.de/bauelemente/prototyping>
- Jumper-Kabel-Set bei BerryBase (1,40 €): <https://www.berrybase.de/jumper-kabel-kit-set-mit-65-kabeln-in-4-laengen-fuer-breadboards>
