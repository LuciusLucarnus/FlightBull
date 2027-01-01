# FlightBull: Plan für den geschlossenen Test in Google Play

Stand: 28.12.2026. Version 4.18, versionCode 38. Nichts hochgeladen, kein Play-Konto angelegt, keine Gebühr bezahlt. Dieser Plan ist die Vorbereitung für den geschlossenen Test mit Freunden. Zugangsdaten, Schlüssel und E-Mail-Adressen der Tester stehen nicht im Repo.

## Kurz gesagt

- **Kontotyp:** persönliches Entwicklerkonto. Für persönliche Konten, die nach dem 13.11.2023 angelegt wurden, verlangt Google vor dem Produktionszugang einen geschlossenen Test mit mindestens 12 Testern, die 14 Tage am Stück angemeldet (opt-in) bleiben.
- **Gebühr:** 25 US-Dollar einmalig. Identität prüfen, ein Android-Gerät mit der Play-Console-App bestätigen.
- **Ablauf:** AAB 4.18 in den Track „Geschlossener Test“ hochladen, 14 Freunde einladen (12 + Puffer), 14 Tage testen lassen, danach Produktionszugang beantragen. Google nennt für die Prüfung des Antrags in der Regel bis zu 7 Tage.
- **Zahlung:** In 4.18 gibt es keine Bezahlung und keinen Preis. Pro ist nur ein lokales Testkennzeichen. Play Billing und ein Preis sind für diesen Test nicht nötig.

Quelle der Play-Regeln: <https://support.google.com/googleplay/android-developer/answer/14151465> und <https://support.google.com/googleplay/android-developer/answer/6112435> (Stand 28.12.2026).

## Testphase

| Zeitpunkt | Schritt | Wer |
| --- | --- | --- |
| Vor Tag 1 | Play-Console-Konto anlegen, Gebühr zahlen, Identität und Android-Gerät bestätigen | Lukas |
| Vor Tag 1 | App anlegen (`de.dartabend.app`, Name FlightBull, Standardsprache Deutsch), Store-Eintrag mit Texten, Symbol, Feature-Grafik und 10 Screenshots füllen | Lukas |
| Vor Tag 1 | Datenschutz-URL öffentlich bereitstellen, Kontakt-E-Mail nur im Play-Eintrag eintragen, Data Safety und Content Rating ausfüllen | Lukas |
| Tag 0 | AAB 4.18 (`app/FlightBull.aab`, 574.129 B, versionCode 38) in den Track „Geschlossener Test“ hochladen, Release-Notes 4.18 eintragen | Lukas |
| Tag 0 | Testerliste (E-Mail-Liste oder Google-Gruppe, 14 Adressen) anlegen, Opt-in-Link teilen | Lukas |
| Tag 1 bis 14 | Jeder Tester öffnet den Opt-in-Link, tritt bei, installiert FlightBull aus Google Play und bleibt 14 Tage durchgehend angemeldet | Tester |
| Tag 1 bis 14 | Testfeld durchspielen, Rückmeldungen sammeln, Fehler notieren | Tester und Lukas |
| Ab Tag 15 | Mit mindestens 12 durchgehend angemeldeten Testern „Produktionszugang beantragen“ im Dashboard ausfüllen | Lukas |
| Nach Freigabe | Produktion starten oder weiter im geschlossenen Test bleiben | Lukas |

Wichtig für die Tester: Wer sich abmeldet und später neu beitritt, beginnt die 14 Tage von vorn. Ein Tester, der weniger als 14 Tage am Stück angemeldet ist, zählt nicht.

## Tester-Gruppe

- **Wer:** Freunde mit Android-Handy, die ein eigenes Google-Konto nutzen (nicht das Entwicklerkonto).
- **Wie viele:** 14 einladen, damit mindestens 12 die 14 Tage durchhalten. Google verlangt mindestens 12.
- **Voraussetzung:** Android 7 oder neuer (minSdk 24), Play Store installiert, Google Play auf dem Gerät angemeldet.
- **Was Tester tun:**
  1. Opt-in-Link öffnen und beitreten.
  2. FlightBull über Google Play installieren und 14 Tage installiert und angemeldet lassen.
  3. Start öffnen, X01 301 gegen Bots bis zum Ende spielen.
  4. Wrapped öffnen, alle Folien durchblättern, auf Englisch umschalten, als Bild teilen.
  5. Coach öffnen: 5 freie Lektionen und die Pro-Schranke ansehen, Pro nicht freischalten.
  6. Rekorde und Einstellungen öffnen.
  7. Zurückmelden: Fehler, unklare Texte, zu kleine Knöpfe, Abstürze. Screenshot oder kurze Beschreibung reicht.

## Release-Notes 4.18

Text für das Feld „Versionshinweise“ in der Play Console (Grenze 500 Zeichen je Sprache).

### Deutsch

Jahresrückblick (Wrapped) mit 9 Folien: Legs, Average, Bestleistung, Modus, Serie, Doppel, Trefferquote, Monat und Motto. Auf Deutsch und Englisch, teilbar als Bild. Coach: Die 5 Grundlagen-Lektionen sind frei, 10 weitere sind mit Pro markiert. Pro lässt sich in dieser Version lokal als Test freischalten; eine Bezahlung gibt es noch nicht. Wrapped erscheint in Schwarz, Weiß und Rot. Die Teilen-Vorschau passt jetzt auch auf kleine Displays.

### English

Year in review (Wrapped) with 9 slides: legs, average, best leg, mode, streak, double, hit rate, month and motto. In German and English, share it as an image. Coach: the 5 basic lessons are free, 10 more are marked Pro. In this version Pro can be unlocked locally for testing; there is no payment yet. Wrapped now uses black, white and red. The share preview now fits small screens too.

## Checkliste für Lukas

Play Console und Konto:

- [ ] Google-Play-Entwicklerkonto (persönlich) anlegen. Gebühr 25 US-Dollar einmalig mit Kreditkarte zahlen (keine Prepaidkarte), mindestens 18 Jahre, Name wie im Ausweis.
- [ ] Identität bestätigen und ein Android-Gerät mit der Play-Console-App bestätigen.
- [ ] App in der Play Console anlegen: Paketname `de.dartabend.app`, Name FlightBull, Kategorie Sport oder Spiele, kostenlos.
- [ ] Store-Eintrag füllen: Kurz- und Langbeschreibung aus `app/store/beschreibung-de.md` und `app/store/beschreibung-en.md`, App-Symbol, Feature-Grafik `app/store/feature-grafik.png`, die 10 Store-Screenshots 1080×1920 aus `app/store/screenshots/` in der Reihenfolge `01-spiel.png`, `02-bots.png`, `03-pro.png`, `04-wurfbild.png`, `05-coach.png`, `06-eigene-bots.png`, `07-wrapped-chart.png`, `08-wrapped-vergleich.png`, `09-start.png`, `10-rekorde.png` (die Bilder 11 bis 14 zeigen Details für die Landing Page). Die Bilder zeigen den Quellstand mit Free/Pro; Paket und Screenshots müssen vor dem Upload zusammenpassen.
- [ ] Datenschutz-URL öffentlich bereitstellen (Text: `app/store/datenschutz.md`). Die Kontakt-E-Mail trägst du nur im Play-Eintrag ein, nicht im Repo.
- [ ] Data Safety ausfüllen: keine Daten an Dritte, alles lokal, Kamera nur auf Anforderung. Content Rating (Fragebogen), Zielgruppe, keine Werbung.
- [ ] Länder und Track wählen. Keine In-App-Käufe eintragen, solange Pro lokal und kostenlos ist.

Zahlung und Pro:

- [ ] Entscheiden, ob Pro später über Google Play Billing kostenpflichtig wird. Für 4.18 und den geschlossenen Test ist nichts einzurichten.

Tester einladen:

- [ ] Google-Gruppe oder E-Mail-Liste mit 14 Freunden in der Play Console anlegen. Die Adressen bleiben in der Play Console, nicht im Repo.
- [ ] `app/FlightBull.aab` (4.18, versionCode 38) im Track „Geschlossener Test“ hochladen und die Release-Notes 4.18 eintragen.
- [ ] Opt-in-Link teilen und die Tester bitten, 14 Tage am Stück angemeldet zu bleiben.
- [ ] Nach 14 Tagen mit mindestens 12 durchgehend angemeldeten Testern den Produktionszugang beantragen und die Fragen zu Test und App beantworten.
- [ ] Nach der Freigabe entscheiden, ob 4.18 in Produktion geht oder der Test weiterläuft.

## Was der geschlossene Test nicht abdeckt

- Windows, Linux und macOS laufen nicht über Google Play. Diese Pakete pflegt Lukas außerhalb des Stores (Landing Page, GitHub).
- Ein echter Gerätetest auf Android steht noch aus, ebenso ein Update von 4.17 auf 4.18 auf einem Gerät.
- Fehlerberichte aus dem Test gehen nicht automatisch an uns; die Tester melden sie selbst.
