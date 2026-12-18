# FlightBull – Anleitung

FlightBull (Oberfläche Version 4.13, PC-App als Windows-EXE in Runde 4.10; PC-Pakete 4.12 mit älterem Web-Stand) ist eine lokale App für Freunde und Familie. Sie zählt die Würfe, führt Turniere und erkennt Darts über den Live-Scanner automatisch. Alles bleibt auf deinem Gerät. Es gibt keine Anmeldung. Nur der optionale Online-Modus braucht später einen Server; die Kamera läuft direkt auf deinem Gerät.

## Neu in Version 4.13

Der Spielbildschirm ist wieder im alten dunklen FlightBull-Design mit Schwarz, Weiß und Rot: keine weiße Leiste, kein Teal-Spielerstreifen und kein neues Layout mehr. Die Spieler stehen wieder in der gewohnten dunklen Leiste mit rotem „am Zug“, die Tasten haben das alte Aussehen und das Eingabefeld wieder 4 Spalten für 1–20 mit Zurück, 0, 25 und 50 in der sechsten Reihe sowie **DOPPEL/DREIFACH** darunter.

Neu bleibt nur die Bewegung aus der Vorlage: Beim Start erscheinen die Spielerkarten nacheinander, beim Zugwechsel rückt die aktive Karte dezent nach und die Leiste scrollt zum aktiven Spieler. Wer im System Bewegungen reduziert hat (`prefers-reduced-motion`), sieht keine Animation.

Der Spielbildschirm ist trotzdem auf dem Handy ohne Scrollen komplett sichtbar – bei 390 × 844, 360 × 640 und am Desktop, mit 2, 3 oder 6 Spielern und in allen Modi (auch Teams). Alle Tasten sind mindestens 48 px groß. Über den Knopf **…** oben rechts öffnet sich ein dunkles **Mehr**-Blatt mit Tabellen/Listen, Ansage, Board, Kamera/Scannen, Einstellungen und **Spiel beenden**; Mini-Ansicht, Große Anzeige, Einstellungen und Korrektur bleiben oben erreichbar. Version 4.13 (`versionCode 34`).

Hinweis: Die PC-Pakete (Windows/Linux) enthalten den alten Web-Stand und brauchen später einen eigenen Neubau.

## Neu in Version 4.10 (Windows-EXE)

Die PC-App ist jetzt eine echte ausführbare Datei für 64-bit-Windows: **`pc/FlightBull.exe`** (ca. 68 MB). **Keine Installation, kein Python, keine schwarze Konsole.** Doppelklick auf `FlightBull.exe` startet den lokalen Server auf **Port 3012** und öffnet die App automatisch in einem eigenen Fenster mit Edge oder Chrome (`--app=http://localhost:3012`); ohne Edge/Chrome im Standardbrowser. Beim ersten Start entpackt die Exe ihre Laufzeit einmalig nach `%LOCALAPPDATA%\FlightBull\`, danach startet sie sofort. Der Ordner `daten` liegt wie gewohnt neben der Exe.

**Download:** [`pc/FlightBull.exe`](pc/FlightBull.exe) · <https://github.com/LuciusLucarnus/FlightBull/raw/main/app/pc/FlightBull.exe> · Details und Bauen: [pc/README.md](pc/README.md).

Am Verhalten der App ändert sich nichts: Live-Scanner mit Kamera-Erlaubnis, Kamera-Auswahl, **Neu ausrichten**, Foto-Scan, Spiel, Lokal-Daten, PWA und Einstellungen bleiben gleich. Online zeigt weiter **Server noch nicht online**, es gibt keine IP-Adressfelder. Die Oberfläche, `app/web` und die Android-App bleiben unverändert bei Version 4.9 (`versionCode 32`); die APK wurde nicht neu gebaut. Die EXE ist nicht signiert; Windows fragt beim ersten Start vielleicht nach „Weitere Informationen“ → „Trotzdem ausführen“.

## Neu in Version 4.9

Die Kamera kommt ohne Adresse aus: Auf der Live-Scanner-Seite und in den Einstellungen gibt es nur noch den einen klaren Weg mit kurzer Anleitung und **Live-Scanner starten**. Das Feld für einen Videolink, der Python-Scorer-Dienst mit Adresse, Verbindungstest, Kalibrierblatt, Testwurf, Standbild und Messwerten sowie die alten Kamera-Knöpfe sind aus der Oberfläche entfernt. Foto-Scannen bleibt als Rückfallebene. Die Erkennung, Pause/Weiter, Neu ausrichten, Kamera aus, Kamera-Wechsel und die Einrichtung je Kamera funktionieren unverändert.

Auch Online zeigt keine Server-Adresse mehr: Statt der Karte **Online-Server** und der Zeile „Online-Server: … Ändern“ steht auf der Seite **Mit Freunden online** ein ruhiger Hinweis **Server noch nicht online** mit dem Satz, dass Online-Spiele kommen, sobald der Server läuft, und Offline normal weitergeht. Die Online-Knöpfe sind in diesem Zustand deaktiviert, damit keine Fehlermeldungen oder hängenden Ladezustände entstehen. Die Online-Logik bleibt vollständig erhalten. Die später benötigte Server-Adresse steht an einer einzigen Stelle: `ONLINE_SERVER_ADRESSE` in `app/web/ui.js` (siehe [HANDOFF.md](HANDOFF.md)). Version 4.9 (`versionCode 32`).

### Was du in 4.9 kurz prüfen kannst
1. **Kamera:** Startseite → **Live-Scanner** oder Einstellungen → **Live-Scanner**. Die Seite zeigt nur die kurze Anleitung und **Live-Scanner starten**; nirgends eine IP-Adresse, ein Videolink, Python-Dienst oder Kalibrierblatt. **Neu ausrichten** mit 20/6/3/11 und leerem Board funktioniert wie bisher.
2. **Handy-Einstellungen:** Nur die Live-Scanner-Karte mit **Live-Scanner starten** und **Foto scannen**; keine alten Kamera-Knöpfe.
3. **Online:** **Online spielen** wird nicht mehr zur Server-Adresse gefragt. Oben steht **Server noch nicht online**, Raum erstellen/Beitreten/Live-Lobby sind deaktiviert, Offline-Spielen läuft normal.
4. **Am Handy spielen (optional):** Die WLAN-Adresse in den Einstellungen bleibt unverändert.

## Neu in Version 4.8

Der Kamera-Scorer ist jetzt überall gleich einfach: Der Live-Scanner läuft im Browser auf dem Laptop (auch mit USB-Webcam) und in der Handy-App. Sind mehrere Kameras angeschlossen (z. B. Laptop-Webcam und USB-Webcam), stehen sie oben im Live-Scanner mit Namen zur Auswahl; die zuletzt gewählte Kamera wird gemerkt. Beim ersten Start mit einer Kamera startet automatisch „Neu ausrichten“: Das Bild friert ein, du tippst 20 oben, 6 rechts, 3 unten und 11 links an, bestätigst das leere Board – danach läuft direkt das Live-Bild. Kalibrierung und Referenzbild werden mit der Kamera-Kennung gespeichert; ein späterer Start mit derselben Kamera geht ohne Neueinrichtung direkt los. Pause/Weiter, Neu ausrichten und Kamera aus bleiben im Live-Bild. Der bisherige Python-Scorer-Dienst mit Kalibrierblatt bleibt vollständig als optionaler zweiter Weg erhalten und steht auf der Auto-Scoring-Seite und in den Einstellungen unter dem empfohlenen Live-Scanner. Version 4.8 (versionCode 31).

### Was du in 4.8 kurz prüfen kannst
1. **Laptop mit USB-Webcam:** `starten.bat` starten, im Browser `http://localhost:3012` (oder `http://127.0.0.1:3012`) öffnen, Kamera erlauben, Spiel starten und **Live-Scanner starten**. Oben im Scanner die USB-Webcam wählen. Beim ersten Mal vier Punkte antippen und das leere Board bestätigen; danach laufen Bild und automatische Treffer wie in der Handy-App.
2. **Kamerawechsel:** Bei zwei Kameras oben im Scanner umschalten – die alte Kamera wird gestoppt, die neue startet, ohne das Spiel zu verlassen. Eine noch nicht eingerichtete Kamera startet automatisch mit „Neu ausrichten“.
3. **Späterer Start:** Scanner schließen (Kamera aus) und neu öffnen – die zuletzt gewählte Kamera startet ohne Neueinrichtung direkt im Live-Bild. Die andere Kamera behält ihre eigene Einrichtung.
4. **Handy-App:** Einstellungen → Live-Scanner zeigt die empfohlene Karte oben; unten bleiben „Kamera für den alten Weg“ und „Am Handy spielen (optional)“ erhalten. Der Live-Scanner nutzt auf dem Handy weiter zuerst die Rückkamera und bietet bei mehreren Kameras die Auswahl mit Namen.

## Neu in Version 4.7

Der Kamera-Scorer ist am Handy jetzt live: In der App (APK) und im Handy-Browser läuft die Rückkamera direkt im Live-Bild. Du wirfst einen Dart und hältst ihn kurz ruhig – die App erkennt ihn auf dem Gerät, trägt Zahl und Ring einmal automatisch ins laufende Spiel ein und zählt ihn danach nicht noch einmal. Nimmst du den Dart heraus, setzt sich die Erkennung still zurück. Nichts wird aufgenommen, gespeichert oder als Datei angelegt. Unsichere Treffer (nah an einer Feldgrenze, Clock oder abweichendes Bildformat) landen wie bisher im Prüfpanel mit „Verwerfen“ und „Eintragen“; sichere Treffer gehen direkt ins Spiel. Das Foto-Scannen bleibt als Rückfallebene erhalten, ebenso die Handeingabe.

Im Live-Scanner gibt es die Knöpfe **Pause/Weiter**, **Neu ausrichten** (das Kamerabild friert ein, vier Punkte antippen, danach das leere Board aufnehmen) und **Kamera aus**. Auf Android fragt die App beim ersten Start nach der Kamera-Berechtigung; lehnst du ab, zeigt sie eine klare Meldung und bietet „Foto scannen“ an. Im Handy-Browser über `http://…` im WLAN ist die Live-Kamera nicht verfügbar (Browser geben sie nur über HTTPS oder localhost frei) – dort erscheint ebenfalls die Meldung mit Foto-Fallback; die APK ist nicht betroffen. Wackeln oder eine Hand im Bild lösen keinen Treffer aus. Die Galerie hat 99 Seiten (4 neue Kamera-Seiten); die 7 Store-Screenshots bleiben unverändert, weil sie den Kamera-Bereich nicht zeigen. Version 4.7 (versionCode 30).

### Was du in 4.7 kurz prüfen kannst
1. **Live-Scanner in der App:** Einstellungen → Kamera → **Live-Scanner starten**. Die Rückkamera läuft, Badge „Live“, keine Aufnahme, kein Speichern. Drei Darts nacheinander werfen → jeder neue ruhige Dart erscheint einmal mit Zahl und Ring im Spiel, danach nicht doppelt.
2. **Ruhig halten/entfernen:** Dart stecken lassen → kein zweiter Eintrag. Dart herausnehmen → die Erkennung setzt still zurück; der nächste Dart wird wieder erkannt. Hand ins Bild oder Board wackeln → kein Treffer.
3. **Prüfen/Pause/Neu ausrichten/Kamera aus:** Unsicheren Treffer erzeugen (z. B. nah an einer Feldgrenze) → Prüfpanel mit „Verwerfen“/„Eintragen“. Pause hält die Erkennung an, Weiter macht weiter. Neu ausrichten friert das Bild ein und nimmt vier Punkte an. Kamera aus stoppt den Stream und gibt die Handeingabe frei.
4. **Berechtigung/Fallback:** Kamera-Berechtigung ablehnen → klare Meldung und „Foto scannen“. Foto-Scannen funktioniert weiter wie bisher.
5. **Handy-Browser:** Über HTTPS oder localhost läuft der Live-Scanner; über `http://<PC-IP>` erscheint die Meldung „Live-Kamera nicht verfügbar“ mit Foto-Fallback.

## Neu in Version 4.6

Der frühere Reiter für Quoten-Tipps und alles, was nur dafür existierte, ist vollständig entfernt: die eigene Ansicht, die Bedienelemente im Spiel-Setup, Kontostand und Tagesbonus, der Verlauf, die Sonderlogik, Styles, Tests und die zugehörigen Store- und Hilfetexte. Die App hat jetzt **sechs Reiter** (Spielen, Turnier, Verlauf, Coach, Statistik, Einstellungen); die Tab-Leiste ist gleichmäßig verteilt und die übrige Bedienung bleibt unverändert. Alte gespeicherte Stände und Backups mit den früheren Zusatzfeldern werden beim Laden still ignoriert und führen zu keinem Fehler. Die Galerie hat 95 Seiten, die Store-Screenshots sind neu erzeugt. Version 4.6 (versionCode 29).

### Was du in 4.6 kurz prüfen kannst
1. **Reiter:** Unten sind es sechs Reiter ohne Lücke; der frühere Reiter ist weg, alle übrigen Seiten öffnen wie gewohnt.
2. **Alte Daten:** Ein alter Spielstand oder ein altes Backup lässt sich weiter laden, ohne Fehlermeldung; die früheren Zusatzfelder tauchen nirgends auf.
3. **Store & Galerie:** Die Store-Screenshots und die Galerie unter `app/designs/index.html` zeigen die App ohne den früheren Reiter und mit Version 4.6.

## Neu in Version 4.5

Runde für die installierte Android-App, ohne neue Spielfunktionen und ohne Design-Umbau. Die WebView-Brücken sind abgeglichen: Haptik nutzt jetzt die native Vibrations-Brücke (mit `VIBRATE`-Berechtigung), die Ansage prüft den TTS-Status und weicht bei Bedarf auf die Browser-Sprachausgabe aus, und **Bild speichern** in den Vorschauen von Jahresrückblick und Ergebnis-Karte speichert das PNG nativ in **Galerie → Pictures/FlightBull** (Android 10+) bzw. im App-Ordner; Teilen läuft über den Android-Share-Dialog, im Browser bleibt der Download als Fallback. Fotos aus der Kamera kommen als sichere Content-URI zurück. Die **Zurück-Taste** schließt erst Dialoge und Ansichten, geht dann durch die zuletzt besuchten Reiter zurück und verlässt die App erst am Start-Tab; läuft eine Partie, fragt sie vorher **„Spiel läuft – App verlassen?“**. Beim Drehen und nach einem Prozess-Neustart bleibt die Partie über den gespeicherten WebView-Zustand erhalten. Status- und Navigationsleiste, Splash und WebView-Hintergrund sind durchgehend `#17181C` (kein weißes Aufblitzen), das adaptive Icon hat zusätzlich eine runde und eine monochrome Variante für Android 13+. Die App startet und spielt komplett offline aus den lokalen Dateien; die PWA-Registrierung stört in der APK nicht. Auf dem Handy sind Textauswahl/Long-Press für die Oberfläche ruhig gehalten, Eingabefelder und Backup-/Teilen-Texte bleiben aber markierbar; die Systemschrift wird jetzt mit skaliert. Ungefangene JS-Fehler zeigen einmal die ruhige Meldung „Etwas ist schiefgelaufen. Deine Daten bleiben gespeichert.“ Version 4.5 (versionCode 28).

### Was du in 4.5 kurz prüfen kannst
1. **Zurück:** Dialog öffnen und Zurück drücken → Dialog zu; Reiter wechseln und mehrfach Zurück → Reiter-Historie; im laufenden Spiel Zurück → Nachfrage „Spiel läuft – App verlassen?“.
2. **Drehen/Neustart:** Mitten im Spiel drehen oder die App aus dem Speicher werfen und neu öffnen → Partie und Einstellungen sind noch da, kein weißer Blitz.
3. **Systemleisten/Icon:** Status- und Navigationsleiste sind `#17181C`; der Startbildschirm blitzt nicht weiß; im Launcher wirken rundes und (ab Android 13) themed Icon sauber.
4. **Teilen/Speichern:** Jahresrückblick oder Ergebnis-Karte teilen → Android-Auswahl; **Bild speichern** → Bild liegt unter Pictures/FlightBull und erscheint in der Galerie.
5. **Offline/Fehler:** Flugmodus an → App startet und ein Spiel läuft; ein ungefangener Fehler zeigt die ruhige Toast-Meldung statt eines stillen Absturzes.

## Neu in Version 4.4

Robustheits- und Textrunde ohne neue Funktionen und ohne entfernte Funktionen. Die App hält jetzt große Systemschrift (150 % und 200 %) bei 360 und 390 px aus: kein abgeschnittener Text, keine überlappenden Knöpfe, kein horizontaler Überlauf, alle wichtigen Aktionen bleiben erreichbar. Die Tab-Leiste scrollt nur, wenn sie wirklich nicht mehr passt, und rückt den aktiven Reiter ins Sichtfeld. Im Querformat (740 × 360) und auf Tablet/Desktop (820 × 1180, 1280 × 800) nutzen Start, Spiel, Statistik und Tabellen die Breite sinnvoll; Dialoge bleiben auf lesbare Breite begrenzt. Der Server komprimiert Text-Assets mit Gzip, dadurch ist die App bei langsamem Netz deutlich schneller bedienbar (Slow 4G: 8,1 s → 3,2 s). Sichtbare Texte sind klarer und einheitlicher (u. a. „ohne Elo“ statt „Unrated“, „Geist-Leg“, „Wurfbild-Aufzeichnung“, „Tages-Checkout“, „Serie“, „Beste Aufnahme“, Dezimalkomma); Bedeutung und Anrede bleiben gleich. Fokusringe, `aria-live`-Statusmeldungen und der dunkle Zustand bei `prefers-color-scheme` sind nachgezogen. Version 4.4 (versionCode 27).

### Was du in 4.4 kurz prüfen kannst
1. **Große Schrift:** In den Android-Einstellungen die Schriftgröße auf 150 % oder 200 % stellen und Start, alle 6 Reiter sowie Erklärung, Wochenliga, Backup und Paywall öffnen – nichts wird abgeschnitten oder überlappt.
2. **Querformat/Tablet:** Handy quer halten oder Tablet/Desktop öffnen – Start, X01-Spiel, Statistik und Dialoge bleiben lesbar, Dialoge werden nicht über die ganze Breite gezogen.
3. **Tempo/Offline:** Bei langsamem Netz startet die App schneller; ein laufendes Spiel überlebt Neuladen und Offline-Gang als „Weiterspielen“.
4. **Texte:** „ohne Elo“, „Geist-Leg“, „Tages-Checkout“, „Serie“, „Beste Aufnahme“ und Dezimalkomma sind durchgängig; keine Werbefloskeln oder doppelten Ausrufezeichen mehr.

## Neu in Version 4.3

Design- und Feinschliff-Runde ohne neue Funktionen und ohne entfernte Funktionen. Die App ist ruhiger und besser lesbar: kleine Beschriftungen sind jetzt mindestens 13 px groß und in normaler Schreibweise statt gesperrter Großbuchstaben, die untere Tab-Leiste ist 13 px hoch beschriftet, und Texte brechen auch auf schmalen Handys (360 px) nicht mehr mitten in Wörtern oder lassen einzelne Wörter allein stehen (z. B. Daily-Titel, „am Zug“, „Replay →“, Trainingsplan-Knöpfe). Wurfbild (zweispaltige Liste ohne Scrollen), Leg-Verlauf (lesbare Achsen, zweispaltige Chips), Verlauf (Score bleibt zusammen), Coach, Botkarten, Ich (Kamera-Status und Set-Knöpfe einzeilig) und die Zuschauer-Anzeige sind aufgeräumt; Rot bleibt sparsamer Akzent, Logo und Dartboard-Farben sind unverändert.

Dialoge haben jetzt einen 48 px hohen Griff über die volle Breite und einen 48 × 48 px großen X-Knopf; schließen geht weiter über Griff, X, Zurück, Escape, Tippen daneben oder den Schließen-Knopf. Die Live-Lobby schließt ohne Netzwerkfehler. Der Kamera-Scorer zeigt ohne Dienst genau einen klaren Hinweis, die Handeingabe bleibt immer möglich; im Server-/Browser-Betrieb läuft die Abfrage über den Server, in der Offline-App im WLAN fragt die App den Scorer direkt. Version 4.3 (versionCode 26).

### Was du in 4.3 kurz prüfen kannst
1. **Start, Verlauf, Statistik:** Daily-Titel und Scores ohne einzelne Wörter in der letzten Zeile; Wurfbild-Legende und Leg-Verlauf-Achsen lesbar.
2. **Coach, Botkarten, Ich:** Trainingsplan-Knöpfe einzeilig, „Offen“ nicht doppelt, Botkarten in normaler Schreibweise, Kamera-Status und Set-Knöpfe einzeilig.
3. **Dialoge und Zuschauer:** Griff und X groß genug zum Tippen, Sheet bleibt über der Tab-Leiste; `/zuschauer` auch bei 360 px lesbar.
4. **Live-Lobby und Scorer:** Lobby schließen → Gast landet ohne Fehlermeldung in der Online-Übersicht; Scorer ohne Dienst → ein Hinweis, Handeingabe funktioniert.

## Neu in Version 4.2

Funktionstest der ganzen App mit Fehlerbehebungen, ohne neue Spielfunktionen: FlightBull lässt sich jetzt als PWA installieren und startet offline aus dem Service-Worker-Cache; der letzte Spielstand wird zusätzlich lokal gespiegelt und ist nach einem Offline-Neustart als „Weiterspielen“ da. Dialoge schließen per X-Knopf oben rechts, Griff oben, Zurück-Taste oder Tippen daneben, halten den Fokus im Dialog und bleiben über der Tab-Leiste. Unter **Ich** gibt es eine Profilkarte für den aktiven Spieler (Name ändern, Pro-Schalter, Zurücksetzen mit Bestätigung). Kontraste auf roten Flächen sind dunkler und erreichen mindestens 4,5:1, `prefers-reduced-motion` schaltet auch Übergänge von Pseudo-Elementen ab. Der Kamera-Scorer zeigt ohne Dienst klar „Keine Verbindung“ und fällt auf Handeingabe zurück; mit laufendem Simulationsdienst trägt er Treffer automatisch ein.

## Neu in Version 4.1

Design-Politur auf Basis der 4.0-Screenshots – nur Oberfläche, keine Funktion und keine Logik entfernt. Ruhigere Hierarchie mit klarer Hauptaktion und Hauptzahl, entboxte Kacheln und Zeilen, saubere Abstände, keine unglücklichen Umbrüche bei 360 px (z. B. „Double‑Out“), Labels in normaler Schrift statt gesperrter Mini-Großbuchstaben. Rot bleibt sparsamer Akzent: Zug-Ende, Bust, „Nicht gelöst“ und das Wrapped-Motto sind jetzt dunkel mit weißem Text statt roter Vollflächen. Dialoge kommen als Bottom-Sheet von unten, Scores ticken sanft, Tab- und Moduswechsel haben kurze Übergänge, Wurf/Undo/Zugende geben kurze Haptik (wo Android es hergibt) – `prefers-reduced-motion` schaltet alles ab. Im Spiel steht die große Restzahl rechts, einfache Pad-Tasten zeigen nur eine Zahl, breite Statistik-Tabellen werden auf dem Handy zu lesbaren Karten. Alle 6 Reiter, Safe-Areas, Logo-SVGs und Funktionen bleiben unverändert.

### Was Lukas auf dem Handy prüfen soll
1. **Startseite (390 und 360 px):** Kacheln, Fortschritt (Streak/Tagesziel nebeneinander, Wochenliga eigene Zeile), Daily Checkout, Wrapped – nichts gequetscht, kein Wort mitten umbrochen.
2. **Laufendes Spiel:** aktive Karte „am Zug“ in Rot, große Restzahl rechts, Finish-Weg, Wurf-Fächer, „Aufnahme korrigieren“, Pad-Tasten (Einfach nur eine Zahl), Haptik bei Wurf/Undo spürbar, Zahlen-Tick bei Score-Änderung.
3. **Zug-Ende / Bust / Nicht gelöst / Wrapped-Motto:** dunkler Screen, weißer WEITER-Balken mit rotem Ring, automatischer Weiterwechsel nach 4 Sekunden; Wrapped-Motto dunkel mit roter Oberkante.
4. **Dialoge (z. B. Erklärung, Wochenliga, Einstellungen):** Sheet kommt von unten, Griff oben, Inhalt startet oben, Schließen gut erreichbar, unten sicher über der Systemleiste; auf Tablet/Desktop zentriert.
5. **Statistik & Verlauf:** breite Tabellen als Karten ohne Abschneiden, KPI gut lesbar, Filter im Verlauf zweispaltig, Datum vollständig.
6. **Botkarten, Coach, Turnier, Ich:** ruhige Listen, 2×2-Filter, gesperrte Botkarten kompakt, Aktionen auf einer Linie, nichts unter 13 px.
7. **System:** 3-Tasten- und Gesten-Navigation (Safe-Areas wie in 3.3), Zurück-Taste, Drehung, reduzierte Bewegung in den Android-Einstellungen (keine Animationen), Update über die alte Signatur.

## Neu in Version 4.0

Ruhigeres, besser lesbares Design: Fließtext ab 16 px, nichts unter 13 px, jeder Knopf und jede Zeile mindestens 48 px hoch, die untere Tab-Leiste bleibt mit allen 6 Reitern gut tippbar. Die Startseite führt mit dem Hauptziel „Spiel starten“ und vier großen Modus-Kacheln; Fortschritt, Daily Checkout, Wrapped und der Kamera-Scorer sind ruhig darunter gruppiert. Alle Bildschirme haben klarere Abschnitte und mehr Abstand; alle Funktionen bleiben erhalten.

## Was die App kann

- **X01 / 501 / 301** mit einstellbarem Startwert, Double-Out und Double-In.
- **Cricket** mit den Zahlen 20 bis 15 und Bull – als **Standard** oder **Cut Throat**.
- **Trainingsspiele:** **121** (Checkout-Training mit 9 Darts), **Around the Clock** (der Reihe nach 1 bis 20, am Ende Bull – auf Wunsch nur Doppel), **Bob's 27** (D1 bis D20, dann Bull), **Catch 40** (Checkouts 61 bis 100) und **Shanghai** (20 Runden, ein Ziel pro Runde).
- **Gruppenspiele:** **Elimination** (501, Gegner mit dem passenden Dart zurücksetzen), **Killer** (eigene Zahl treffen, Gegner erwischen, letzter Überlebender gewinnt), **Shanghai** (auch als Gruppenspiel) und **X01 Teams** (301/501 in zwei Teams).
- **Allein, mit Freunden oder gegen Bots:** Jeder Modus geht solo gegen Bots, mit 2 bis 8 Spielern oder gemischt. Bots gibt es in **Leicht**, **Mittel** und **Stark** sowie als **benannte Bot-Reihe** mit 12 Gegnern von Milo Mücke (Elo 760) bis Zara Zen (Elo 1810) – mit Profil, Elo, Streuung, Doppel- und Checkout-Qualität. Dazu kommen **12 Profi-Bots** nach echten Dart-Profis wie Luke Littler, Luke Humphries und Gerwyn Price, sortiert nach Stärke; die Werte beruhen auf öffentlichen Statistiken und sind Näherungen.
- **Turnier** (eigener Reiter unten): offizielles K.-o.-System, **Doppel-K.O.** (mit Verliererrunde und Entscheidungsspiel) oder „Jeder gegen jeden“ (Liga), mit Menschen und Bots.
- **Elo wie im Schach:** Jeder startet mit 1200 Punkten. Ein Sieg gegen Stärkere bringt mehr, gegen Schwächere weniger. Die Elo-Rangliste steht in **Statistik**, der Verlauf in **Verlauf**. Bots haben je nach Stärke eine feste Elo (Leicht 900, Mittel 1200, Stark 1500), die sich nie ändert. Elo lässt sich für jedes Spiel ausschalten; Spiele ohne Elo werden als **ohne Elo** gekennzeichnet. **X01 Teams** zählt nicht in die Spielerstatistik und ist immer ohne Elo, bleibt aber im Verlauf.
- **Online spielen (Beta, vorbereitet):** In Version 4.9 ist Online noch nicht freigeschaltet: Die Seite **Mit Freunden online** zeigt **Server noch nicht online** und deaktivierte Knöpfe, kein Server-Adressfeld. Die Logik bleibt erhalten: Ein Gerät erstellt später einen Raum, die anderen treten mit dem Raumcode bei. Jeder trägt seine eigenen Würfe auf dem eigenen Gerät ein. Bricht bei einem Spieler die Verbindung ab (länger als 6 Sekunden), pausiert das Spiel automatisch für alle; sobald er wieder da ist, geht es weiter. Ein eigener Wurf bei Verbindungsabbruch wird vorgemerkt und nach der Wiederverbindung nachgesendet. Im Online-Bereich liegt außerdem die **Live-Lobby**: ein Quiz mit 6-stelligem Code, großem Host-Bildschirm (Laptop/TV), Countdown und Rangliste nach jeder Runde. Ohne Server bleibt die App komplett offline.
- **Live-Scanner (Auto-Scoring):** Die Kamera (Laptop-Webcam, USB-Webcam oder Handy-Kamera) läuft direkt in der App bzw. im Browser. Jeder ruhige neue Dart wird automatisch mit Zahl und Ring ins laufende Spiel eingetragen; unsichere Treffer kommen ins Prüfpanel. Foto-Scannen bleibt als Rückfallebene, die manuelle Eingabe ist immer möglich. Keine Server-Adresse, kein Python-Dienst, kein Kalibrierblatt.
- **Ein Design – FlightBull:** Schwarz, Weiß, Rot mit Logo, kondensierter Schrift, dunklem Raster, flachen Kacheln und Aktionsleiste. Kein Theme-Wechsel mehr nötig.
- **Checkout-Vorschläge aus eigenen Doppel-Stats:** Der Finish-Hinweis bevorzugt die Doppel, die zu deinen gespeicherten Doppel-Stats passen (z. B. „Dein Weg · D12 1/1“), und fällt sonst auf den Standardweg zurück.
- **Head-to-Head mit Freunden:** Unter **Statistik** die direkte Bilanz gegen einen Gegner aus den gespeicherten 1-gegen-1-Spielen – Siege, Niederlagen, Siegquote, Average, bestes Leg und die letzten direkten Spiele.
- **Trainingsplan aus eigenen Stats:** Oben im **Coach** ein Wochenplan mit schwachen Doppeln, schwachen Zahlen, Checkout-Quote und Average, passender Übung, Startknopf und gespeichertem Fortschritt.
- **Zuschauer-Anzeige für TV/Laptop:** Link und QR-Code auf den lokalen Server (Port 3012); die Seite zeigt das laufende Spiel nur an, ohne Eingabe, im gleichen WLAN auch ohne Internet.
- **Backup Export/Import:** Alle Daten als JSON-Datei oder Text sichern und auf einem anderen Gerät wieder einlesen. In der Handy-App speichert **Als Datei speichern** die Datei unter **Downloads → FlightBull** (Android 10+) bzw. im App-Ordner und nennt den genauen Speicherort; Import per Datei und per Einfügen funktioniert.
- **Optionaler Ton:** Kurzer Ton bei einer 180 und bei einem neuen besten Leg – in den Einstellungen an/aus, standardmäßig aus.
- **Statistik**, **Verlauf**.
- **Gespielte Spiele mit Replay:** Jedes abgeschlossene Spiel liegt in **Verlauf** mit Datum, Modus, Spielern, Ergebnis und Average und lässt sich filtern. Ein Spiel öffnet sich als Wurf-für-Wurf-Replay mit Scheibe, Restscore, Running Average, Aufnahmenliste, Anfang/Ende, Vor/Zurück und Autoplay-Tempo.
- **Erweiterte Statistik:** In **Statistik** gibt es pro Spieler und pro Dart-Set Filter nach Modus, Zeitraum und Gegner, eine Übersicht **Gestern / Diese Woche / Dieser Monat**, 3-Dart- und First-9-Average, Checkout-Quote, 180er und 140+, besten Leg, beste Aufnahme, Darts pro Leg, Bust-Rate, Tendenz über die letzten 5 und 20 Spiele, Vergleich zum eigenen Durchschnitt, Doppel-Quote pro Doppel und Trefferquote pro Zahl (1 bis 20 und Bull).
- **Coach mit Lektionen:** 15 eigene Lektionen in fünf Stufen (Grundlagen, Punkte, Doppel, Checkout, Konstanz). Die ersten 5 sind frei, die übrigen 10 öffnet **FlightBull Pro** über einen eigenen Paywall-Bildschirm. Pro lässt sich in dieser Version lokal und kostenlos als Kennzeichen speichern; eine echte Zahlung soll später über den Store laufen. Jede Lektion hat Text, Tipp und eine direkt startbare Übung. Oben im Coach steht außerdem der **Trainingsplan aus eigenen Stats** (siehe Version 2.6).
- **Wurfbild-Aufzeichnung mit Verteilung:** In X01 und den Trainingsspielen (121, Around the Clock, Bob's 27, Catch 40, Shanghai) zeichnet die App auf Wunsch jeden eingetragenen Dart auf – nach Segment und Ring (Doppel, Einfach, Triple) oder als Fehlwurf. Das kostet keinen zusätzlichen Tipp. In **Statistik** siehst du eine Verteilung der getroffenen Segmente und die Trefferquote je Zahl.
- **Leg-Verlauf:** Jedes Leg wird mit Darts, Average, Checkout-Quote und Dauer gespeichert. In **Statistik** gibt es eine Liste und eine Kurve über die Legs eines Matches.
- **Handicap:** In X01 kannst du lokal und in Online-Räumen pro Spieler einen niedrigeren Startrest (z. B. 501 gegen 401) oder 0 bis 2 zusätzliche Darts vergeben. Im lokalen Setup schlägt die App außerdem automatisch eine Vorgabe aus dem Elo-Unterschied vor („Elo-Unterschied 180 → Vorgabe 90“: der Schwächere startet mit 90 Punkten weniger, also 411 statt 501). Der Vorschlag lässt sich an- und ausschalten; ohne Elo-Daten bleibt er leer. Spiele mit Handicap sind immer **ohne Elo**.
- **Ergebnis-Karte teilen:** Am Leg-Ende, am Spielende und nach einem Abbruch erzeugt **Teilen** eine kompakte PNG-Karte (Spieler, Ergebnis, Average, Checkout-Quote, beste Aufnahme, beste Darts, Modus, Datum) im Schwarz/Weiß/Rot-Stil. Auf dem Handy öffnet sich der Android-Teilen-Dialog (Web Share API mit Datei); ohne diesen Weg zeigt die App die Karte mit **Bild speichern**, **Bild kopieren** und **Zurück**. Die Karte liegt außerdem als Bild in der Galerie.
- **Weiterspielen nach Neuladen/Neustart:** Läuft ein Spiel und die App wird neu geladen, das Handy gesperrt oder die App geschlossen, speichert FlightBull den Stand automatisch (inklusive Notfallkopie im Gerätespeicher). Beim nächsten Start erscheint oben die Karte **Weiterspielen** mit Spielern, Modus, Rest, Legs, aktuellem Werfer, letzten Würfen, Handicap und Statistik. **Weiterspielen** stellt alles exakt wieder her, **Verwerfen** löscht den Stand. Beendete Spiele und der Verlauf bleiben unberührt. Online-Spiele werden nur angeboten, solange der Raum auf dem Server existiert; ist er weg, erklärt ein Hinweis das und du kannst lokal weiterspielen oder verwerfen.
- **Bildschirm bleibt wach:** Während ein Spiel sichtbar läuft, hält FlightBull den Bildschirm über die Screen Wake Lock API wach – in der Android-App über ein eigenes WebView-Flag. In der Pause (Einstellungen im Spiel), im Menü/anderen Reitern, bei offenen Dialogen und im Hintergrund ist die Sperre aus. Fehlt die Unterstützung oder schlägt sie fehl, passiert still nichts.
- **Elo-Verlauf pro Spieler:** Unter **Statistik** zeigt eine eigene Karte ein Liniendiagramm des Elo-Verlaufs der letzten Spiele (bis 20) in Weiß/Rot auf dunklem Gitter, im gleichen Stil wie das X01-Fortschrittsdiagramm – mit aktuellem Wert, Bestwert und der Änderung der letzten 10 Spiele, auf 390 px lesbar. Bei nur einem gewerteten Spiel steht dort ein Hinweis statt eines leeren Diagramms; Spiele ohne Elo zählen nicht.
- **Rückgängig und Korrektur:** Ein Tipp nimmt den letzten Wurf zurück – auch über einen Bust hinweg. Eine falsch eingegebene Aufnahme lässt sich im Verlauf korrigieren, ohne das Leg neu zu starten.
- **Sofortige Revanche:** Nach dem Sieg startet ein Knopf mit denselben Spielern und Einstellungen direkt ein neues Spiel.
- **Große Anzeige:** Rest und letzte Aufnahme erscheinen in sehr großen Zahlen auf dunklem Hintergrund – gut aus zwei Metern Entfernung lesbar. Ein Tipp bringt dich zurück.
- **Kamera**: Webcam am PC, Handy per USB (wird automatisch gefunden), Handy im WLAN oder direkt im Handy-Browser mit der Handy-Kamera. Bei 501/301 und Cricket werden sichere Treffer direkt übernommen; unsichere und alle Around-the-Clock-Treffer zeigt die App zum Prüfen.
- **Sprach-Eingabe:** Score per Ansage eintragen – auf Deutsch oder Englisch, mit Rückmeldung, was verstanden wurde, und **Korrigieren**-Knopf. Ohne Mikrofon-Unterstützung wird der Knopf ausgegraut.
- **Online-Liga:** In einem Online-Raum eine Saison mit Tabelle über mehrere Abende spielen – mit gespielten Spielen, Legs und Punkten pro Sieg. Die Tabelle wird lokal gespeichert und über den Raum synchronisiert.
- **Team-Generator und Turnier teilen:** Teams fair per Zufall oder nach Elo-Stärke mischen. Ein Turnier lässt sich als Link oder Code teilen; Mitspieler laden den Stand auf ihrem Gerät.
- **Aufwärm-Timer:** Kurze Routine aus drei Übungen mit Countdown, Trefferquote und kleinem Bericht am Ende.
- **Dart-Sets (eigene und geliehene Darts):** Sets mit Namen anlegen (z. B. „Meine Steeldarts“ oder „Leihdarts von Aaron“) und die Statistik pro Set getrennt auswerten.
- **Sitzungs-Abzeichen:** Erster 180er, drei Legs in Folge, bester Average und sauberer Checkout – sichtbar im Profil, ohne Online-Zwang.
- **Mini-Ansicht:** Kleine, auch kopier- und teilbare Ansicht des letzten Spielstands, die über die Reiter hinweg sichtbar bleibt.
- **Tages-Checkout:** Jeden Tag drei Checkout-Aufgaben (leicht, mittel, schwer), aus dem Datum erzeugt und für alle gleich – mit Eingabe oder Trainingsmodus, bester Route, Erklärung und Tages-Serie.
- **Serie, Tagesziel und Wochenliga:** Serie für aktive Tage, einstellbares Tagesziel mit Fortschritt auf der Startseite, Wochenliga in fünf Stufen mit Auf- und Abstieg, Freunden aus der Online-Liga oder Bots.
- **Geist-Leg:** Der beste Leg pro Spieler, Modus und Dart-Set läuft im Spiel als Geist parallel mit – mit Restvergleich nach jedem Dart und Auswertung pro Aufnahme.
- **Jahresrückblick (Wrapped):** Eigener Knopf auf der Startseite, sobald du in diesem Jahr mindestens 3 Spiele gespielt hast – und eine Karte unter **Statistik**. Bis zu 8 große Folien zum Durchblättern (bester Leg, häufigste Zahl, meiste 180er, Lieblingsdoppel, Lieblings-Bot, längste Serie, meistgespielter Modus, Jahresmotto), am Ende **Teilen als Bild** (Canvas-PNG, auf dem Handy über den Teilen-Dialog, sonst mit Download).
- **Rekorde:** Unter **Statistik** eine Karte **Rekorde** mit den persönlichen Bestleistungen: bester Leg (wenigste Darts), bester 3-Dart-Average, bester Average eines Legs, meiste 180er in einem Leg, beste Doppelquote eines Legs (ab 2 Checkout-Versuchen), längster Checkout und meistgespielte Aufnahme. Jeder neue Rekord wird nach dem Spiel gefeiert („Neuer Rekord, 2 Darts besser als vorher“), mit Datum und altem Wert gespeichert und in einem kleinen Verlauf der letzten 10 Werte gezeigt. Dazu eine Bestenliste pro Modus und ein Teilen-Knopf.
- **Bot-Karten (FIFA-Stil):** Jeder Bot – die 12 Profi-Bots von Luke Littler bis Nathan Aspinall, die 12 Hausmarken und die 3 Trainings-Bots – hat eine Spielerkarte mit Rating (aus der Elo), Position/Spitzname, Land und sechs Werten (Average, 180-Rate, Checkout-Quote, Beste Aufnahme, Doppel-Quote, Konstanz). Unter **Startseite → Bots & Karten** gibt es die Sammlung mit Filtern und Großansicht. Eine Karte wird frei, sobald du den Bot in einem Leg schlägst.

## Neu in Version 3.3

Runde 3.3 behebt die Bedienbarkeit oben und unten auf Android und ersetzt das Logo überall durch die gelieferten Originaldateien. Die Versionsnummer bleibt **V 3.0** (`versionCode 22`); die Härtung aus 3.2 bleibt aktiv.

- **Safe-Area auf Android 15/16:** Die Android-App liest jetzt die echten WindowInsets (Systemleisten, Display-Aussparung, Pflicht-Gestenbereich und Tastatur) und gibt sie als CSS-Abstände an die Seite weiter. Der App-Kopf steht komplett unter der Statusleiste, die untere Navigation komplett über der System-Navigationsleiste – mit 54px hohen Tippflächen und 6px Abstand. Das gilt für **3-Tasten-Navigation** und **Gesten-Navigation**; im Browser bleibt das Layout wie vorher (Abstände 0).
- **Neues Logo, exakt:** Die fünf gelieferten SVGs (App-Icon, Android-Foreground, weißes Zeichen, Logo weiß, Logo auf dunklem Hintergrund) sind unverändert inklusive c2pa-Metadaten im Projekt eingebunden. Sie stehen in Kopfzeile, Startbildschirm, Zuschauer-Anzeige, App-Icon, adaptivem Icon (Vordergrund + Hintergrund #17181C) und Splash (Android 12+) sowie in Galerie- und Store-Grafiken. Die alten `logo.svg`/`logo-mono.svg` sind entfernt.
- **Tests:** Alle vorhandenen Testläufe sind grün. Das neue Safe-Area-Verhalten wurde im Browser mit simulierten Insets für 3-Tasten-, Gesten- und Querlage geprüft; ein Test auf einem echten Android-Handy steht noch aus.

## Neu in Version 3.0

Diese Runde macht die App technisch fit für Google Play. Sichtbar ändert sich nur die Versionszeile **V 3.0**; Logo, Icons und der Stil Schwarz/Weiß/Rot bleiben unverändert.

- **Ziel-API 36, Version 3.0 (`versionCode 22`):** `targetSdk` und `compileSdk` sind auf 36 gehoben, `minSdk` bleibt 24. Der Build erzeugt jetzt **APK und signiertes AAB** (App Bundle) mit demselben Keystore: `app/FlightBull.apk` und `app/FlightBull.aab`.
- **Android 15/16 (Edge-to-Edge):** Die App hält Inhalte aus Statusleiste, Navigationsleiste, Display-Aussparung und Tastatur heraus. Auf Android 14 und älter bleibt das bisherige Verhalten. Die HTTP-Verbindungen im eigenen WLAN (Server, Scorer, IP-Kameras) funktionieren weiterhin.
- **Mikrofon nur nach Abfrage:** Die optionale Spracheingabe fragt in der Android-App zuerst die Mikrofon-Berechtigung ab. Die WebView erlaubt Mikrofon nur für die eigene App-Seite. Lehnt man ab, bleibt die App normal nutzbar und Tippen geht weiter; im Browser werden fehlende Berechtigung oder fehlendes Mikrofon sauber als Hinweis angezeigt. Die Android-WebView unterstützt Web-Speech meist nicht; dann bleibt der Ansage-Knopf ausgegraut.
- **Kein automatisches Cloud-Backup:** `allowBackup` ist aus (`false`). Eigene Backups exportierst und importierst du weiterhin selbst als Datei.
- **Unverändert:** Pro-Freischaltung und Bezahlung (weiterhin keine echte Zahlung), keine neuen Berechtigungen (nur Internet und Mikrofon), keine Tracker. Die 7 Store-Screenshots wurden wegen der sichtbaren Versionszeile mit V 3.0 neu aufgenommen.
- **Gehärtete Build-Ausgabe (Runde 3.2):** APK und AAB werden beim Bauen gehärtet (R8 für DEX, Terser für JS, kleines Schatten-Modul plus drei DEX-Schattenklassen). Das ändert nichts an der Bedienung; Version 3.0/`versionCode 22` und die Screenshots bleiben. Der Schutz ist eine Aufwandswand gegen automatisches Analysieren, kein Schloss; Details und Rücknahme stehen in `store/schutz.md`.

## Neu in Version 2.9

Diese Runde bringt drei Alltags-Verbesserungen. Logo und Icons sind unverändert, der Stil bleibt Schwarz/Weiß/Rot aus 2.5. Die App zeigt jetzt **V 2.9**.

### Was schon da war
- Das laufende Spiel (`laufendesSpiel`) wurde bereits automatisch im Serverstand bzw. lokalen Speicher gesichert und beim nächsten Start ohne Rückfrage direkt geöffnet; die Online-Sitzung wurde automatisch wiederhergestellt. Es gab aber keinen „Weiterspielen“-Hinweis mit Details, keine Notfallkopie für verzögertes Speichern und keinen Umgang mit verschwundenen Online-Räumen.
- Für den Bildschirm gab es keine Wake-Lock-Unterstützung und in der APK kein `KEEP_SCREEN_ON`.
- Für Elo gab es Rangliste, Liga und Verlaufstext, aber kein Liniendiagramm pro Spieler.

### 1. Laufendes Spiel fortsetzen
Beim Neuladen, Sperren oder Schließen der App wird der Stand synchron gespeichert: lokal sofort, mit Server zusätzlich als Notfallkopie in `localStorage` und per `keepalive`-POST bei `pagehide`/`beforeunload`. Beim nächsten Start erscheint oben auf der Startseite die Karte **Weiterspielen** (auf anderen Reitern oben im Inhalt) mit Spielern, Modus/Regeln, Rest, Legs, aktuellem Werfer, letzten Würfen (letzte volle Aufnahme und laufende Darts), Handicap-Angaben und Statistik. **Weiterspielen** stellt das laufende Leg exakt wieder her (Rest, Werfer, Wurfnummer, Teil-Aufnahme, letzte Würfe, Legs), **Verwerfen** löscht den Stand. Beendete Spiele, Sieger-Modal und Verlauf bleiben unberührt; bei beendetem Spiel erscheint kein Hinweis. Online wird der Stand nur angeboten, wenn der Raum auf dem Server noch existiert: Nach dem Neuladen zeigt die Karte **Online · CODE** mit „Weiterspielen“ (tritt dem Raum wieder bei) oder „Verwerfen“. Ist der Raum während des Spiels oder beim Start verschwunden, erscheint ein klarer Hinweis („Der Online-Raum … existiert nicht mehr.“) mit **Lokal weiterspielen** und **Verwerfen**; bei einem Netzwerkfehler zusätzlich **Erneut versuchen**. „Lokal weiterspielen“ übernimmt den Stand als lokales Spiel. Automatische Bots und Auto-Scoring pausieren, solange der Hinweis offen ist.

### 2. Bildschirm wach halten
Die App hält den Bildschirm nur wach, während ein laufendes Spiel sichtbar auf dem Spiel-Reiter ist (nicht bei Pause/Online-Pause, offenem Dialog/Einstellungen, anderem Reiter, Hintergrund, Aufwärmen oder Live-Lobby). Genutzt wird die Screen Wake Lock API (`navigator.wakeLock.request("screen")`), zusätzlich die Android-Bridge `FlightBullAndroid.bildschirmWach(an)`; `MainActivity` setzt bzw. entfernt `FLAG_KEEP_SCREEN_ON`, in `onPause` wird es gelöscht und in `onResume` neu angefragt. Unterstützung und Fehler werden still ignoriert (keine Meldung, keine Konsolenfehler).

### 3. Elo-Verlauf pro Spieler
Unter **Statistik** steht nach der Elo-Rangliste die Karte **Elo-Verlauf** mit Spieler-Chips (nur Menschen mit gewerteten Spielen), aktuellem Wert, Bestwert und Änderung der letzten 10 Spiele. Das SVG-Liniendiagramm zeigt bis zu 20 gewertete Spiele in zeitlicher Reihenfolge als weiße Linie mit rotem letzten Punkt und rotem Wert auf dunklem Gitter (Achsen, Datumsbeschriftung, Startwert). Bei nur einem Spiel erscheint der Hinweis „Erst ein gewertetes Spiel – der Elo-Verlauf erscheint ab dem zweiten Spiel.“, bei keinem kein Diagramm; Spiele ohne Elo zählen nicht.

### Tests, Galerie und APK
Alle Tests sind grün: `test_logik.cjs` (154, davon 3 neu für den Elo-Verlauf), `test_lokal.cjs` (7), `test_live.py` (11), `test_vision.py` (7), `scorer/test_scorer.py` (17), `scorer/test_client.py` (21), `scorer/dienst.py --selftest`, `node --check` und `py_compile`. Playwright 390 × 844: alle Reiter, Online-Start, Botkarten und Daily ohne JS-Fehler und ohne horizontalen Überlauf; echtes Neuladen mitten im Leg (Rest 241, Werfer Anna, DART 3, Teil-Aufnahme T20 · S20) → Karte oben sichtbar, „Weiterspielen“ stellt Rest, Werfer, Wurfnummer und letzte Würfe exakt wieder her; „Verwerfen“ löscht Stand und Notfallkopie, nach Neuladen kein Hinweis; beendetes Spiel zeigt keinen Hinweis; Online mit echtem Raum: Neuladen zeigt „Online · CODE“, „Weiterspielen“ tritt wieder bei, Raum weg (während des Spiels und beim Start) → klarer Hinweis mit „Lokal weiterspielen“/„Verwerfen“, lokal weitergespielt und verworfen. Wake Lock per Stub geprüft: an im Spiel, aus in Einstellungen/Pause, im anderen Reiter und im Hintergrund, wieder an bei Rückkehr; abgelehnte Anfrage, werfende Bridge und fehlende Unterstützung bleiben still. Elo-Diagramm mit Seed (Anna 10 Spiele: 1210, Bestwert 1219, +10; Ben 8 Spiele: 1115, Bestwert 1200, −85) und Ein-Spiel-Hinweis geprüft. Die Galerie hat jetzt **97 Seiten**: 5 neue Screens aus 2.9 mit Kopfzeile **V 2.9** (`weiter-spielen`, `weiter-online`, `weiter-online-weg`, `elo-verlauf`, `elo-verlauf-ein-spiel`); die bisherigen 92 Seiten bleiben unverändert, `logo.png` unverändert. Geprüft bei 390 und 1280 px: 97 Seiten, 0 kaputte Bilder, 0 JS-Fehler, 0 4xx/5xx, kein Überlauf, Lightbox öffnet. APK: Version 2.9 mit `versionCode 21`, 440.771 Bytes, Signatur v2 + v3 geprüft.

### Offen
- Die APK 2.9 ist gebaut, signiert und geprüft, aber nicht auf einem echten Android-Handy installiert. Ob das WebView-Flag `FLAG_KEEP_SCREEN_ON` den Bildschirm auf dem Gerät wirklich wach hält und wie sich die Screen Wake Lock API in einem echten mobilen Browser verhält, konnte hier nur über Stubs im Headless-Browser geprüft werden (Aufruf, Freigabe, Sichtbarkeitswechsel, Fehlerfälle).
- Die bereits offenen Geräte-Punkte bleiben offen: echter Android-Teilen-Dialog (Web Share API mit PNG), Backup-Speichern unter `Downloads → FlightBull`, Dateiauswahl beim Backup-Import und QR-Scan der Zuschauer-Anzeige auf einem echten Handy.

## Neu in Version 2.8

Diese Runde ergänzt nur die zwei Punkte aus Lukas' Liste vom 2026-12-16, die in 2.6 fehlten. Logo und Icons sind unverändert, der Stil bleibt Schwarz/Weiß/Rot aus 2.5. Die App zeigt jetzt **V 2.8**.

### Was schon da war
- **Manuelles Handicap:** In X01 ließ sich pro Spieler schon ein niedrigerer Startrest (401 bis 101) oder 0–2 Extra-Darts einstellen – lokal und im Online-Wartebereich. Solche Spiele waren immer Unrated, standen mit Startrest/Extra-Darts in Spiel und Historie und zählten in Statistik und Head-to-Head, aber nicht für Elo.
- **Elo und Bild-Teilen:** Die Elo-Berechnung (auch feste Elo für Bots) und das Teilen des Wrapped-Bildes über Canvas, Web Share API mit Datei und Fallback-Vorschau gab es bereits.

### Automatisches Handicap aus Elo
Im X01-Setup (lokal, auch gegen Bots) steht im Handicap-Bereich jetzt der Kasten **Automatisch aus Elo** mit Schalter. Sind beide Seiten bekannt, schlägt die App eine Vorgabe aus dem Elo-Unterschied vor – Formel: **Vorgabe = Elo-Unterschied / 2, gerundet** (z. B. 180 → 90). Der Stärkere bleibt auf dem Startwert (z. B. 501), der Schwächere startet mit `Startwert − Vorgabe` (mindestens 2 Restpunkte), bei 180 also mit 411. Bei mehreren Spielern gilt die Vorgabe relativ zum höchsten Elo. Der Text im Setup erklärt alles, z. B. „Elo-Unterschied 95 → Vorgabe 48 · Ben (1115) startet bei 453 statt 501, Anna (1210) bei 501.“ Bots haben auch ohne Spiele ihre feste Elo (Leicht 900, Mittel 1200, Stark 1500 bzw. Profi-Werte); Menschen brauchen mindestens ein gewertetes Spiel. Gibt es keine Elo-Daten, steht dort „Keine Elo-Daten für … – kein Vorschlag, das Feld bleibt leer.“ und der Startrest bleibt auf Standard. Schaltet man die Automatik aus, gilt wieder der manuelle Wert („Elo zählen“ springt auf An). Wählt man bei aktiver Automatik von Hand einen anderen Startrest, schaltet sich die Automatik aus und der eigene Wert gilt. Extra-Darts bleiben unabhängig davon einstellbar. Da der Startrest tatsächlich geändert wird, ist das Spiel automatisch Unrated. Die gewählte Vorgabe und ihre Herkunft (`handicapAuto`: Elo-Unterschied, Vorgabe, Startrest, beteiligte Spieler) werden mit dem Spiel gespeichert; in **Verlauf** steht „Handicap · Unrated“, im Detail der Hinweis „Elo-Unterschied 95 → Vorgabe 48 (Ben startet bei 453)“. Statistik und Head-to-Head zählen das Spiel wie bisher, die Elo bleibt unverändert. Die Revanche übernimmt das Handicap.

### Teilbare Ergebnis-Karte
Am Leg-Ende, am Match-Ende (lokal und online) und nach einem Abbruch gibt es im Ergebnis-Dialog den Knopf **Teilen**. Er zeichnet eine kompakte Karte als PNG (1080 × 1080, bei vielen Spielern höher) im Schwarz/Weiß/Rot-Stil mit FlightBull-Schrift: **Spieler** mit Rest/Startrest, **Ergebnis**, **Average**, **Checkout-Quote**, **höchster Turn**, **beste Darts**, **Modus**, **Datum** und – falls gespielt – eine Handicap-Zeile (z. B. „Handicap · Unrated · Elo-Unterschied 95 → Vorgabe 48“). Auf dem Handy wird die Datei `flightbull-ergebnis-JJJJ-MM-TT.png` über die Web Share API an das Android-Teilen-Menü übergeben (mit Titel und Text, z. B. „Anna gewinnt · Anna 1 : 0 Ben“). Gibt es keinen Web-Share-Weg oder bricht er ab, zeigt die App die Karte als Bild mit **Bild speichern**, **Bild kopieren** und **Zurück**; **Zurück** bringt das Ergebnis-, Leg- oder Abbruch-Modal zurück, sodass „Ergebnis speichern“ weiter möglich ist. Vor dem Speichern wird nichts am Verlauf geändert. Beim Abbruch (Einstellungen → Spiel beenden) bleibt es dabei: Das Spiel wird nicht archiviert. Leere Namen zeigt die Karte als „Spieler 1“ usw., kurze Namen wie „A“ passen ebenfalls. Es gibt keine Verknüpfung zu sozialen Netzwerken und keine Accounts.

### Tests, Galerie und APK
Alle Tests sind grün: `test_logik.cjs` (151, davon 5 neu), `test_lokal.cjs` (7), `test_live.py` (11), `test_vision.py` (7), `scorer/test_scorer.py` (17), `scorer/test_client.py` (21), `scorer/dienst.py --selftest`, `node --check` und `py_compile`. Playwright 390 × 844: alle Reiter und das Setup ohne JS-Fehler und ohne horizontalen Überlauf (`scrollWidth == innerWidth`); Auto-Handicap mit Anna/Ben (95 → 48, Start 453), Anna gegen Bot Stark (290 → 145), drei Spielern (113 → 57), ohne Elo-Daten, mit Aus/An und manuellem Eingriff geprüft. Ergebnis-Karten bei Sieg (mit Handicap), Niederlage (ohne Handicap), Leg-Ende und Abbruch, dazu leere und kurze Namen: Web-Share-Stub mit PNG-Datei, Fallback mit Speichern/Kopieren/Zurück, Archiv/Elo/Statistik/Head-to-Head stimmen. Die Galerie hat jetzt **92 Seiten**: 5 neue Screens aus 2.8 mit Kopfzeile **V 2.8** (`setup-handicap-auto`, `ergebnis-teilen`, `ergebnis-karte-vorschau`, `ergebnis-karte-sieg`, `ergebnis-karte-abbruch`), die rohen Karten liegen als Bild bei; die 87 bisherigen Seiten bleiben der 2.6-Schnappschuss, `logo.png` unverändert. Geprüft: 0 kaputte Bilder, 0 JS-Fehler, 0 4xx/5xx, kein Überlauf bei 390/1280 px, Lightbox öffnet. APK: Version 2.8 mit `versionCode 20`, Signatur v2 + v3 geprüft.

### Offen
- Die APK 2.8 ist gebaut, signiert und geprüft, aber nicht auf einem echten Android-Handy installiert. Der echte Android-Teilen-Dialog (Web Share API mit PNG-Datei) und das Weitergeben an eine App wie WhatsApp oder Instagram konnten daher nicht auf einem Gerät getestet werden; im Headless-Browser geprüft sind der Web-Share-Aufruf mit Stub (Datei, Name, Typ, Größe) und der Fallback (Vorschau, Speichern, Kopieren, Zurück).
- Die bereits offenen Geräte-Punkte bleiben offen: Backup-Speichern unter `Downloads → FlightBull`, die Android-Dateiauswahl beim Backup-Import und ein QR-Scan der Zuschauer-Anzeige mit echtem Handy.

## Neu in Version 2.7

Diese Runde schließt nur die offenen Punkte aus 2.6 – keine neuen Funktionen, Logo und Icons unverändert, Stil bleibt Schwarz/Weiß/Rot. Die App zeigt jetzt **V 2.7**.

### Galerie komplett auf 2.6
Alle 87 Seiten der Galerie (`app/designs/index.html`) wurden aus dem Stand von 2.6 neu aufgenommen – auch die alten 72 Seiten. Alle App-Screens zeigen jetzt die Kopfzeile **V 2.6** und die echten 2.6-Oberflächen inklusive Trainingsplan, Head-to-Head, Backup, Zuschauer, Online-Pause und Ton. Nur die Logo-Seite (`logo.png`) ist unverändert. Die Galerie ist damit ein Schnappschuss der Oberfläche von 2.6; die App selbst trägt die Versionszeile V 2.7. Geprüft: 87 Seiten, 0 kaputte Bilder, 0 JS-Fehler, kein horizontaler Überlauf bei 390 px und 1280 px, Lightbox öffnet.

### Backup-Download in der Handy-App
In der APK speichert **Backup exportieren → Als Datei speichern** die Datei jetzt wirklich auf dem Handy:
- Android 10 und neuer: über den Android-Downloadspeicher in **Downloads → FlightBull** (ohne Speicherberechtigung). Der Name ist `flightbull-backup-JJJJ-MM-TT.json`.
- Ältere Android-Versionen: im App-Ordner von FlightBull (`Android/data/de.dartabend.app/files/Download`).
- Danach zeigt der Dialog einen klaren Hinweis mit dem genauen Speicherort (z. B. „Backup gespeichert: Download/FlightBull/flightbull-backup-2026-12-16.json – Datei liegt im Ordner Download/FlightBull …“) und zusätzlich einen kurzen Toast. Klappt das Speichern nicht, nennt der Hinweis den Fehler und verweist auf **Kopieren**.
- Im Browser bleibt alles wie bisher: Die Datei landet im Downloads-Ordner des Browsers, und derselbe Hinweis nennt das.
- **Import:** „Datei wählen“ öffnet in der APK jetzt die Dateiauswahl von Android (JSON-Dateien); die Kamera öffnet sich nur noch für Foto-Aufnahmen. Einfügen von Backup-Text funktioniert weiter wie bisher. „Kopieren“ bleibt als Rückfallebene erhalten.

### „Bestes Leg“-Ton über die echte Audio-Kette geprüft
Der Ton wurde im Browser mit Playwright über die echte WebAudio-Kette geprüft (Oszillatoren → Gain → Ausgang), nicht nur über die Logik:
- **Standard AUS:** Neues bestes Leg (9 Darts statt vorher 18) → Ghost wird gespeichert, aber es wird kein AudioContext und kein Oszillator erzeugt.
- **Ton AN** (über den Schalter in den Einstellungen): Neues bestes Leg → 4 Dreiecks-Oszillatoren mit 523,25 / 659,25 / 783,99 / 1046,5 Hz, jeder mit Gain verbunden, Gain am Audio-Ausgang, AudioContext läuft.
- **Ton AN, aber kein neues bestes Leg:** Leg mit 9 Darts gegen einen bestehenden 5-Darts-Ghost → Ghost bleibt bei 5, kein Oszillator.

### Kurzer Selbsttest
- **Backup-Roundtrip:** Export → Import als Datei und Import per Einfügen mit 5 Spielern, 21 Spielen, Coach-Fortschritt, Pro, Trainingsplan, Ghosts, Abzeichen und Daily. Alle Daten kamen identisch zurück, Bestätigung und Toast stimmen.
- **Online-Pause mit Wiederverbindung:** Zwei Browser (Anna als Gastgeberin, Ben als Gast) mit echtem Server. Ben schließt die Seite → nach 6 Sekunden erscheint bei Anna „Ben ist offline. Das Spiel pausiert …“, die Wurfeingabe ist gesperrt, der Spielstand bleibt [501, 501]. Ben öffnet die Seite neu → die Sitzung wird automatisch wiederhergestellt, die Pause verschwindet; Annas nächster Dart (S20) kommt an (481). Raum danach gelöscht, keine offenen Räume.
- **Zuschauer-Seite rein lesend:** `/zuschauer` hat 0 Eingabefelder, 0 Speicher-Schreibzugriffe und stellt nur GET-Anfragen an `/api/zuschauer/status`; leerer Zustand, Live-Anzeige, 180!-Markierung und Aktualisierung (Anna 121 → 81, Ben am Zug) funktionieren, kein Überlauf bei 390/1280 px, keine JS-Fehler.
- **Testdateien:** lagen nur unter `/tmp`, nicht im Projekt. Der Server-Spielstand (`daten/daten.json`), die täglichen Sicherungen und alle echten Nutzerdaten blieben unverändert (Prüfsumme vor/nach dem Test gleich), Räume am Ende 0.

### Tests und APK
Alle vorhandenen Testläufe sind grün: `test_logik.cjs` (146), `test_lokal.cjs` (7), `test_live.py` (11), `test_vision.py` (7), `scorer/test_scorer.py` (17), `scorer/test_client.py` (21), `scorer/dienst.py --selftest` sowie `node --check` und `py_compile`. Playwright bei 390 × 844 (Home, Setup, Spiel, alle Reiter, Backup-Dialoge, Online-Start): keine JS-Fehler, kein horizontaler Überlauf (`scrollWidth == innerWidth == 390`), Kopfzeile **V 2.7**. APK: Version 2.7 mit `versionCode 19`, Signatur geprüft (v2 + v3, 1 Signierer).

### Offen (nur auf echtem Gerät prüfbar)
- Installation der APK auf einem echten Android-Handy und der tatsächliche Speichern-Dialog: Landet die Backup-Datei auf Android 10+ wirklich unter **Downloads → FlightBull** und auf älteren Versionen im App-Ordner? Das ist im Code umgesetzt und kompiliert, konnte hier aber ohne Gerät/Emulator nicht ausgeführt werden.
- Die Android-Dateiauswahl beim Import (JSON) ist im Code verdrahtet (`ACTION_OPEN_DOCUMENT`, Kamera nur bei Foto-Aufnahmen); der Systemdialog selbst wurde nicht auf einem Gerät geöffnet.
- Der Ton wurde über die echte WebAudio-Kette im Headless-Browser geprüft; ob er auf einem Gerät hörbar ist, hängt von Lautstärke/Stummschaltung ab.

## Neu in Version 2.6

Alle sieben Funktionen dieser Runde waren in 2.5 noch nicht im Code und sind jetzt neu; nichts wurde doppelt gebaut. Logo und Icons sind unverändert, der Schwarz/Weiß/Rot-Stil aus 2.5 bleibt.

### Trainingsplan aus eigenen Stats
Im Reiter **Coach** steht oben der Trainingsplan für die aktuelle Kalenderwoche. Er wertet deine gespeicherten Spiele aus und schlägt zuerst das vor, was bei dir schwach ist: schwache Doppel (Doppel-Training), schwache Zahlen (Around the Clock), eine niedrige Checkout-Quote (Catch 40) und einen niedrigen 3-Dart-Average (121). Jeder Punkt nennt den Grund (z. B. „D3, D7, D8 – zusammen 0 von 16“), eine konkrete Übung, einen Startknopf für den passenden Modus und „Als erledigt markieren“. Spielst du den passenden Modus zu Ende, hakt sich der Punkt beim Archivieren von selbst ab. Der Fortschritt (z. B. 1/4, Balken) wird pro Woche gespeichert.

### Checkout-Vorschläge aus deinen Doppel-Stats
Der Finish-Vorschlag im Spiel bevorzugt jetzt die Doppel, die du laut deinem Verlauf am besten triffst (geglättete Trefferquote, weniger Darts zuerst). Weicht der persönliche Weg vom Standardweg ab, steht darunter z. B. „Dein Weg · D12 1/1 (100,0 %)“ – bei 56 Punkten schlägt die App dann D16 D12 statt D20 D8 vor. Ohne eigene Doppel-Daten oder bei Bots bleibt der Standardweg.

### Head-to-Head mit Freunden
Unter **Statistik** zeigt die Karte **Head-to-Head** die direkte Bilanz gegen einen Gegner aus deinen gespeicherten 1-gegen-1-Spielen: Siege, Niederlagen, Siegquote, Average beider Seiten, bestes Leg (Darts und Average) und die letzten direkten Spiele. Gegner wählst du über Chips; Menschen stehen vor Bots. Mehrspieler-, Team- und Trainingsspiele zählen nicht mit.

### Backup Export/Import
Unter **Ich** (Einstellungen) exportiert **Backup exportieren** alle Daten als JSON-Datei (`flightbull-backup-JJJJ-MM-TT.json`) oder als Text in die Zwischenablage: Spieler, Spiele, Statistiken, Fortschritt, Einstellungen und laufendes Spiel. **Backup importieren** liest eine Datei oder eingefügten Text ein, zeigt eine Zusammenfassung und ersetzt nach Bestätigung alle Daten auf dem Gerät.

### Zuschauer-Link fürs große Display
Läuft FlightBull auf dem Server (Port 3012), zeigt **Ich** die Karte **Zuschauer-Anzeige** mit Link und QR-Code (z. B. `http://192.168.1.20:3012/zuschauer`). Im laufenden Spiel findest du Link und QR-Code auch im Zahnrad-Menü. Öffne den Link auf TV oder Laptop im gleichen WLAN: Die Seite zeigt nur den Spielstand (Namen, Rest, Legs, letzte Aufnahme, 180!), aktualisiert jede Sekunde und hat keine Eingabefelder. Das klappt auch ganz ohne Internet. Im reinen Handy-Betrieb ohne Server oder in der APK erscheint statt des Links ein Hinweis auf den PC-Server.

### Online: Pause und Wiederverbindung
Im Online-Spiel merkt sich der Server für jeden Spieler ein Lebenszeichen (Polling ca. jede Sekunde). Ist ein Spieler länger als 6 Sekunden offline, pausiert das Spiel für alle: Ein roter Hinweis nennt den fehlenden Spieler, die Wurfeingabe ist gesperrt, der Spielstand bleibt erhalten. Kommt die Verbindung zurück, verschwindet die Pause automatisch. Bricht deine eigene Verbindung beim Wurf ab, merkt die App den Wurf vor, zeigt ihn weiter an und sendet ihn nach der Wiederverbindung automatisch nach („Wiederverbunden – dein Wurf wurde gesendet.“).

### Optionaler Ton für 180 und bestes Leg
Unter **Ich** schaltest du **Ton bei 180 und bestem Leg** ein oder aus. Standardmäßig ist der Ton **AUS**. Eingeschaltet ertönt bei einer 180 ein kurzer Dreiklang und bei einem neuen besten Leg (Ghost-Bestwert, lokal) eine aufsteigende Tonfolge – ohne Dateien, direkt über den Browser-/WebView-Ton.

### Tests und Galerie
`test_logik.cjs` (146 Tests, davon 5 neu), `test_lokal.cjs` (7), `test_live.py` (11, davon 3 neu für Pause und Zuschauer-Sicht), `test_vision.py` (7), `scorer/test_scorer.py` (17), `scorer/test_client.py` (21) und der Scorer-Selbsttest sind grün. Playwright-Check bei 390 px: alle Reiter ohne JS-Fehler und ohne horizontalen Überlauf; Trainingsplan, Head-to-Head, Checkout-Hinweis, Ton (180 an/aus), Backup-Export/-Import, Online-Pause mit Wiederverbindung und die Zuschauer-Anzeige (live, Aktualisierung, Sieger, Leerzustand) wurden geprüft. Die Galerie hat jetzt 87 Seiten. `statistik.png` ist geteilt in **statistik.png** (4311 px) und **statistik-details.png** (6647 px), beide unter 8192 px. Neu sind außerdem **Trainingsplan**, **Head-to-Head**, **Persönlicher Checkout**, **Online: Pause & Wiederverbindung**, **Ton**, **Zuschauer-Link**, **Zuschauer-Anzeige auf dem TV** und **Backup**. APK: Version 2.6 mit `versionCode 18`.

## Neu in Version 2.5

### Design-Pass: näher an der 3-Handy-Referenz

Nur Layout, Abstände, Typografie und Kontrast wurden geändert – keine neuen Funktionen, keine Änderung an der Logik, Logo und Icons unverändert. Die Oberfläche bleibt flach: 1-px-Rahmen in Grau, Radius 2–4 px, Großbuchstaben-Labels mit Laufweite, große kondensierte Zahlen, dezentes dunkles Raster. In der UI gibt es nur Schwarz, Weiß und Rot (Rot unter ca. 10 % der Fläche); das Dartboard behält seine offiziellen Farben. Frühere grüne und goldene Akzente (Coach, Liga, Daily gelöst, Geist, Replay, Bot-Karten) sind entfernt.

- **Start/Menü:** Kompakter Markenkopf mit kleinem Logo, **FLIGHTBULL** und Versionszeile **DART SCORER · V 2.5**. Darunter drei Fortschritts-Kacheln (Streak, Tagesziel, Wochenliga), die Daily-Checkout-Karte, der rote Auto-Scoring-Balken, das 2-Spalten-Raster **MODI** mit sechs flachen Kacheln (X01 mit rotem Balken links, Cricket, Training, Gruppenspiele, Online spielen, Bots & Karten), der Jahresrückblick-Einstieg und die Fußnote.
- **Spiel vorbereiten:** Spielerzeilen mit Avatar-Kreis, Name, Wurfreihenfolge und großer Zahl rechts (501 oder BOT), aktive Zeile mit rotem Balken links; 2-Spalten-Bot-Katalog; Schalter als kleine Pillen (rot AN, grau AUS); der Start-Knopf ist ein voller roter Balken mit Unterzeile (Modus · Startwert · Spielerzahl).
- **Spiel:** Kopf mit Modus-Titel, Match-Info-Zeile und rotem Status-Punkt (Lokal/Online); zwei große Score-Karten mit Name, riesiger Restzahl und letztem Wurf („Zuletzt …“); Dart-Fach-Reihe 1–4 mit Summe; 4-Spalten-Eingaberaster mit eckigen Tasten (1–20, Einfach/Doppel/Dreifach, 0, 25, 50, Undo); darunter die bisherige Aktionsleiste. Das Board bleibt in offiziellen Farben.
- **Statistik:** Oben vier Kennzahl-Kacheln (**3-Dart-Average**, **First-9-Average**, **Doppel-Quote**, **Höchster Turn**), jeweils mit Vergleich gegen den häufigsten Gegner („vs. Bot Mittel …“). Die **Wurfbild-Heatmap** ist jetzt in offiziellen Boardfarben gehalten (helle getroffene Segmente, Ringe in Rot/Grün, weiße Zahlen am Außenring, Legende inkl. Bull-Anteil) statt weiß/rot. Danach Leg-Verlauf (weiße und rote Linie auf dunklem Raster), Elo-Rangliste, Rekorde, Wurf-Statistik, erweiterte Statistik, Jahresrückblick und Statistik pro Dart-Set.
- **Alle weiteren Bereiche** (Daily Checkout, Rekorde, Bot-Karten, Live-Lobby, Wrapped, Zug-Ende, Turnier, Coach, Ich, Verlauf, Replay, Online) nutzen dieselben Rahmen, Abstände, Karten und Großbuchstaben-Labels. Alle Aktionen und Daten bleiben unverändert.

### Tests und Galerie

Die Tests bleiben grün: `test_logik.cjs` (141), `test_lokal.cjs` (7), `test_live.py` (8), `test_vision.py` (7), `scorer/test_scorer.py` und `scorer/test_client.py` sowie der Scorer-Selbsttest. Die Galerie unter `app/designs/index.html` hat weiterhin 78 Seiten; alle Screenshots (auch **statistik.png**, das noch aus 2.3 stammte) sind mit Version 2.5 neu aufgenommen, nur die Logo-Seite bleibt unverändert. Browser-Check mit Playwright bei 390 px: kein horizontaler Überlauf und keine JS-Fehler. Die APK (`app/FlightBull.apk`) ist Version 2.5 mit `versionCode 17`.

## Neu in Version 2.4

### Rekorde unter Statistik

Die Karte **Rekorde** zeigt für jeden Spieler sieben Bestleistungen, berechnet aus dem eigenen Verlauf (nur X01 und Elimination, keine Bots, keine Team-Spiele). Jeder Eintrag nennt Wert, Modus, Datum, den Abstand zum alten Wert (z. B. „30,4 besser als vorher“ oder „Erster Rekord“) und einen Balkenverlauf der letzten Werte. Bei mehreren Spielern wechselst du oben per Chip. Nach einem neuen Bestwert erscheint nach dem Spielende ein **Neuer Rekord**-Hinweis mit allen neuen Bestwerten. Die **Bestenliste pro Modus** vergleicht alle Spieler (X01/Elimination nach bestem Spiel-Schnitt, andere Modi nach Siegen); **Teilen** gibt eine Textliste über den Teilen-Dialog oder die Zwischenablage aus.

### Bot-Karten

Die Sammlung erreichst du auf der Startseite über **Bots & Karten**. 27 Karten in zwei Spalten: Profi-Bots mit Gold-Akzent, Hausmarken und Trainings-Bots mit rotem Akzent. Tippe eine Karte an, um sie groß mit allen sechs Werten, Elo und Quelle zu sehen. Gesperrte Karten zeigen ihre Werte erst, wenn du den Bot in einem Leg schlägst; dann erscheint „Bot-Karte freigeschaltet: …“ und der Fortschritt (z. B. 2 / 27) steigt. Die Werte der Profi-Bots stammen aus öffentlichen Statistiken (Näherung), die der übrigen Bots aus Elo, Streuung und Doppelstärke.

### Live-Lobby (Kahoot-Modus)

Im Online-Bereich startet der Gastgeber mit **Live-Lobby als Host starten** eine Lobby und bekommt einen 6-stelligen Code. Auf dem Host-Bildschirm (Laptop, TV oder Tablet) stehen Code, beigetretene Spieler, die Frage mit Countdown, die vier Antworten mit Verteilung und nach jeder Runde die Rangliste. Mitspieler öffnen **Online spielen → Live-Lobby**, geben den Code und ihren Namen ein und antworten am Handy. Es gibt 8 Quizfragen (Checkout-Fragen und „Welche Zahl ist das?“), je 15 Sekunden; richtige Antworten bringen 100 Punkte plus bis zu 50 Speed-Bonus. Der Host löst auf oder die Auflösung kommt automatisch, sobald alle Gäste geantwortet haben. **Vollbild** vergrößert den Host-Bildschirm. Die Lobby läuft über den bestehenden FlightBull-Server (Port 3012) und funktioniert damit auch im gleichen WLAN ohne Internet.

### Jahresrückblick (Wrapped)

Ab 3 Spielen im laufenden Jahr erscheint auf der Startseite der Knopf **Jahresrückblick**. Er öffnet eine Folienshow mit bis zu 8 Folien (bester Leg, häufigste Zahl, meiste 180er, Lieblingsdoppel, Lieblings-Bot, längste Serie, meistgespielter Modus, Jahresmotto). Mit **Zurück/Weiter** blätterst du durch; auf der letzten Folie erzeugt **Als Bild teilen** ein PNG (1080 × 1350) mit allen Jahreszahlen. Auf Geräten mit Teilen-Funktion öffnet sich der native Dialog, sonst eine Vorschau mit **Bild speichern**. Die Karte unter **Statistik** führt zum selben Rückblick.

### Tests und Galerie

Neu sind Tests für Rekorde, Karten-Freischaltung, Lobby-Code/Fragen und Wrapped-Folien (`test_logik.cjs`, jetzt 141 Tests) sowie die Server-Tests der Live-Lobby (`test_live.py`, 8 Tests). Die Galerie unter `app/designs/index.html` hat jetzt 78 Seiten: neu sind **Rekorde**, **Neuer Rekord: Feier-Hinweis**, **Bots: Kartensammlung**, **Bots: Spielerkarte groß**, **Live-Lobby: Host-Bildschirm**, **Live-Lobby: Spieler am Handy**, **Jahresrückblick: Jahresmotto** und **Jahresrückblick: Teilen als Bild**; Startseite, Online-Start und Jahresrückblick sind aktualisiert. Das Logo bleibt unverändert.

## Neu in Version 2.3

### Zug-Ende-Anzeige

Nach dem dritten Dart (bzw. dem letzten Dart eines Zuges) endet der Zug jetzt sichtbar: Die Eingabe wird gesperrt und über dem Spiel liegt ein Vollbild in Rot. Oben bleibt der dunkle Spielstand-Kopf mit allen Spielern sichtbar, in der Mitte steht groß die Summe des Zuges mit dem Label **GEWORFEN** und darunter die Darts. Bei einem **Bust** steht dort groß **BUST**, darunter der Grund (**Überworfen** oder **Kein Double**) und klein die geworfene Summe. Endet ein Leg, bleibt es beim bisherigen Sieg-Screen.

Unten läuft der rote **WEITER**-Balken: Ein Ring um die Zahl zählt von 4 herunter, danach wechselt die App von selbst zum nächsten Spieler. Tippen auf **WEITER** springt sofort weiter. Beim Wechsel sind die Darts des Zuges geleert, die Eingabe steht wieder auf Dart 1 und der aktive Spieler-Block wechselt sichtbar. Die Anzeige gilt in allen Modi mit Zugwechsel (X01, Cricket, 121, Around the Clock, Bob's 27, Catch 40, Shanghai, Elimination, Teams, Turniere und Training) sowie bei Bots, Online, Auto-Scoring und Sprach-Eingabe; Undo und Korrektur funktionieren danach wie bisher.

### Daily Checkout: Zug-Ende

Auch Daily Checkout nutzt die Zug-Ende-Anzeige. Nach dem letzten Dart steht **GELÖST** in Weiß auf Schwarz oder **NICHT GELÖST** in Weiß auf Rot, mit Grund, Darts und geworfener Summe. Danach sind die Felder für den nächsten Versuch leer, die Aufgabe bleibt bestehen und Ergebnis, Route und Erklärung erscheinen wie bisher.

### Galerie

Die Galerie unter `app/designs/index.html` hat jetzt 70 Seiten. Neu sind **Zug-Ende**, **Zug-Ende: Bust** sowie zwei Seiten zu Daily Checkout (gelöst und nicht gelöst). Das Logo bleibt wie in 2.2 unverändert.

## Neu in Version 2.2

### Neues Logo

Nur das Logo ist neu – Funktionen, Farben, Design und Layout bleiben wie in 2.1. Das Zeichen ist jetzt ein kantiges, weißes **F+B-Monogramm** mit **Dart-Flight oben rechts** und einem **roten Fadenkreuz-Ziel** genau auf dem Rasterkreuz. Alle weißen Balken sind gleich stark (16 Einheiten im Raster 240 × 240, Rasterweite 10), mit scharfen Ecken und flachen Enden. Das Ziel besteht aus rotem Ring, vier kurzen Ticks über den Ring hinaus und rotem Mittelpunkt; seine Mitte liegt auf dem Rasterkreuz (120, 150).

Das neue Logo steht überall: als `logo.svg` (farbig) und `logo-mono.svg` (einfarbig), in der Startseite (Monogramm, **FLIGHTBULL**, **DART SCORER**), im App-Kopf mit FLIGHTBULL, im App-Icon (klassische Kachel, adaptiver Vordergrund und Hintergrund für Android 8+) und in der Galerie. Die alte rote Bullen-Kopf-Marke ist überall entfernt. In der Galerie zeigt die neue Seite **Logo 2.2: Referenz & eigenes Logo** das Monogramm mit Raster, Wortmarke und Icon-Kachel im Vergleich; die Galerie hat jetzt 66 Seiten.

## Neu in Version 2.1

### Daily Checkout

Auf der Startseite öffnet **Daily Checkout** drei Aufgaben für den Tag: **Leicht** (2 Darts, Rest 41–100), **Mittel** (3 Darts, Rest 99–120) und **Schwer** (3 Darts, Rest 121–170). Die Aufgabe wird allein aus dem Datum erzeugt (FNV-Hash aus Datum und Stufe) und ist damit ohne Server für alle gleich und reproduzierbar. Jeder Rest ist mit 2 bzw. 3 Darts lösbar und endet auf einem Doppel.

Du gibst die Darts über das Pad ein oder wirfst sie im **Trainingsmodus** auf der Scheibe. Nach dem Abgeben siehst du **gelöst** oder **nicht gelöst**, die beste gefundene Route, deine eigene Route und eine Erklärung, warum die Route funktioniert (Rest, letzter Dart als Doppel). Die **Daily-Serie** zählt Tage in Folge mit mindestens einer gelösten Stufe; zusätzlich gibt es eine Serie pro Stufe. Eine verpasste Aufgabe ist nicht schlimm – die Serie startet dann neu. Der Bestwert bleibt gespeichert.

### Streak, Tagesziel und Wochenliga

Für jeden Spieler wird lokal gespeichert, an welchen Tagen er mindestens eine Aufnahme oder eine Trainingslektion gemacht hat. Daraus entsteht der **Streak** (Tage in Folge, mit Bestwert).

Unter **Ich → Streak, Tagesziel & Wochenliga** stellst du Spieler, Ziel-Art und Ziel ein: **Darts**, **Legs**, **Lektionen** oder **Aufgaben** (z. B. 60 Darts, 1 Leg, 1 Lektion). Die Startseite zeigt den Fortschritt des Tages als Karte mit Prozentbalken.

Die **Wochenliga** hat fünf Stufen: **Bronze, Silber, Gold, Platin, Elite**. Pro Kalenderwoche werden die Punkte aus Legs (×10), Trainingsdarts (×1), Aufgaben (×25) und 180ern (×15) gesammelt. In der Tabelle stehen Freunde aus deinen Online-Ligen; gibt es keine Freunde, spielst du gegen Bots auf deiner Stufe. Am Wochenende (Sonntag bzw. beim Wochenwechsel) werden Auf- und Abstieg gebucht: Bronze steigt ab 150 Punkten auf, Silber ab 300 (Abstieg unter 50), Gold ab 500 (unter 120), Platin ab 750 (unter 250), Elite hat keinen Aufstieg und steigt unter 400 ab. Alles wird lokal gespeichert und über den bestehenden Online-Raum synchronisiert (Aktion `wochenliga`).

### Ghost-Leg

Der **beste Leg** eines Spielers auf einem Modus wird als **Geist** gespeichert – nur aus gewonnenen Legs, getrennt nach Spieler, Modus und Dart-Set. Besser ist, wer weniger Darts braucht; bei gleicher Dartzahl zählt der höhere Average. Im **Spiel vorbereiten** wählst du unter **Ghost-Leg** einen passenden Geist aus (bei X01 mit demselben Startwert).

Im Spiel läuft der Geist parallel mit: Nach jedem Dart zeigt das Panel seinen Rest, deinen Rest, Vorsprung oder Rückstand und den letzten Geist-Dart. Am Ende steht **Geist geschlagen** oder **um wie viele Darts verloren** (bzw. Gleichstand), dazu ein Vergleich pro Aufnahme mit Geist-Aufnahme, Rest, eigener Aufnahme, eigenem Rest und Differenz.

### Jahresrückblick

Unter **Statistik** erstellt **Jahresrückblick erstellen** auf Knopfdruck eine lokale Karte für das laufende Jahr: bester Leg, häufigste Zahl, meiste 180er, Lieblingsdoppel, meiste Spiele gegen welchen Bot und längste Streak. **Karte teilen** kopiert den Text; es wird nichts hochgeladen und kein Server gebraucht.

## Neu in Version 2.0

### Bot-Reihe und Profi-Bots

Im Spiel-Setup, im Turnier und im Replay sind Bots mit Namen und Profil erkennbar. Die **Bot-Reihe** umfasst 12 Gegner von **Milo Mücke** (Elo 760, viel Streuung) bis **Zara Zen** (Elo 1810, präzise). Mit steigender Stärke sinken Streuung und Doppel-Fehler, während Doppel-Trefferquote und Checkout-Qualität steigen. Die **Profi-Bots** bilden 12 echte Profis nach Stärke sortiert ab – angeführt von Luke Littler, Luke Humphries und Gian van Veen. Die App kennzeichnet die Werte als Näherung auf Basis öffentlicher Statistiken (OcheData 2025/2026, Sporting News).

### Gespielte Spiele und Replay

Unter **Verlauf** stehen alle abgeschlossenen Spiele mit Datum, Modus, Spielern, Ergebnis und Average. Filter nach Spieler, Modus und Ergebnis helfen beim Finden. Öffne ein Spiel, um Wurf für Wurf durchzugehen: Die Scheibe zeigt den jeweiligen Treffer, dazu laufen Restscore und Average mit. **Anfang**, **Zurück**, **Vor**, **Ende**, ein Schieberegler und **Autoplay** mit vier Tempo-Stufen steuern das Replay; die Aufnahmenliste springt direkt zur Aufnahme. Alte Spiele ohne gespeichertes Wurf-Log zeigen einen Hinweis.

### Erweiterte Statistik

Der Bereich **Statistik → Erweitert** filtert nach Spieler, Dart-Set, Modus, Zeitraum (Gesamt, Gestern, Diese Woche, Dieser Monat) und Gegner. Er zeigt 3-Dart-Average, First-9-Average, Checkout-Quote, 180er, 140+, besten Leg, beste Aufnahme, Darts pro Leg, Bust-Rate, Spiele/Siege, Vergleich zum eigenen Durchschnitt, Tendenz über die letzten 5 und 20 Spiele, Doppel-Quote pro Doppel, Trefferquote pro Zahl (1 bis 20 und Bull) und die Statistik pro Dart-Set. Eine Übersicht fasst **Gestern / Diese Woche / Dieser Monat** zusammen.

### Coach und FlightBull Pro

Der Reiter **Coach** enthält 15 Lektionen in den Stufen Grundlagen, Scoring, Doppel, Checkout und Konstanz. Die ersten 5 Lektionen sind frei, darunter „Doppel 16 in 10 Darts“, „Checkout 40 bis 60“ und „Streuung auf der 20“. Jede Lektion besteht aus einem kurzen Text, einem Tipp und einer Übung mit Trefferzähler und Auswertung. Die übrigen 10 Lektionen öffnen einen eigenen **Pro-Paywall-Bildschirm**. Da noch kein Bezahlsystem eingebaut ist, speichert **Pro lokal freischalten** ein lokales Kennzeichen; der Bildschirm sagt ehrlich, dass die Zahlung später über den Store laufen soll. Es gibt keine echte Zahlung.

### Dartboard-Farben

Die Scheibe in Eingabe-Pad, Mini-Ansicht, Replay und Galerie trägt wieder die offiziellen Dartboard-Farben: schwarze und cremefarbene Sektoren, rote und grüne Doppel- und Triple-Ringe, roter Innenbull und grüner Außenbull. Schwarz/Weiß/Rot bleibt der App-Oberfläche vorbehalten; die Heatmap in der Statistik ist weiterhin eine weiß/rote Auswertung.

## Version 1.9

### Auto-Scoring mit Kamera-Scorer

Auto-Scoring ist der Hauptweg in FlightBull. Auf der Startseite führt die rote Hauptaktion **AUTO-SCORING** zur Einrichtungsseite. Dort trägst du Adresse und Port des Scorers ein (Standard `http://127.0.0.1:8765`), testest die Verbindung, kalibrierst mit dem Kalibrierblatt, löst einen Testwurf aus, lädst ein Kamera-Standbild und siehst die Messwerte. Der Status zeigt **Verbunden** oder **Getrennt**.

Mit **Spiel vorbereiten** wählst du wie gewohnt Modus, Spieler und Regeln. Im Spiel erscheint das Scorer-Panel: Jeder erkannte Wurf wird automatisch eingetragen, Busts werden erkannt, Doppel und Triple zählen, Bots spielen weiter und **Zurück** nimmt Würfe zurück. Erkennt der Scorer einen Wurf nicht oder reißt die Verbindung ab, zeigt die App einen klaren Hinweis; die manuelle Eingabe und das Pad bleiben immer nutzbar.

Der Dienst liegt unter `app/scorer/` (Python, OpenCV). Er bietet Kalibrierung, Testwurf, Live-Erkennung, Wurf-JSON mit Segment, Zahl, Koordinaten und Zeitstempel sowie HTTP-POST und einen SSE-Stream auf Port 8765. Ohne Kameras läuft er im **Simulationsmodus** mit synthetischen Würfen; die Messwerte sind klar als synthetisch gekennzeichnet. Start: `python scorer/dienst.py --simulation` (weitere Hinweise in `scorer/README.md`). Der Test-Client `scorer/test_client.py` prüft die App-Seite ohne echte Hardware.

### Neues Design

FlightBull hat ein einziges Design: dunkles Fast-Schwarz, Off-White, Rot nur für Ziel und Hauptaktion, Grau für Nebeninfos. Dazu das kantige F+B-Monogramm mit Dart-Flight und rotem Fadenkreuz-Ziel als Logo und App-Icon, die Startseite mit gestapeltem Monogramm, **FLIGHTBULL** und **DART SCORER**, flache dünn umrandete Kacheln, technische Großbuchstaben-Labels, große kondensierte Zahlen, ein dezentes dunkles Raster und die untere Aktionsleiste mit Icon und Label. Heatmap und Kurve sind weiß/rot. Die Galerie unter `app/designs/index.html` zeigt alle 78 Seiten in einer Lightbox.

## Version 1.8

### Sprach-Eingabe

Im laufenden lokalen Spiel (nicht im Online-Raum) gibt es eine Karte **Ansage** mit **DE** / **EN**. Tippe auf **Ansage** und sage zum Beispiel „einhundertachtzig“, „triple zwanzig“, „achtundfünfzig“, „kein Score“, „Fehlwurf“ oder „Bust“ – auf Deutsch oder Englisch. Die App zeigt, was sie verstanden hat, und trägt den Score ein. Mit **Korrigieren** nimmst du die Ansage zurück und stellst den Stand von vorher wieder her.

Die Sprach-Eingabe nutzt die **Web Speech API** des Browsers bzw. Systems. Sie braucht ein Mikrofon und eine Sprach-Erkennung; je nach Browser und Gerät kann dafür eine Internetverbindung nötig sein. Unterstützt der Browser die Web Speech API nicht (zum Beispiel oft die Android-WebView in der APK) oder ist kein Mikrofon da, wird der Knopf grau und die App zeigt einen Hinweis – tippe die Würfe dann wie gewohnt ein. Nach der Installation fragt Android beim ersten Gebrauch nach der Mikrofon-Erlaubnis, sofern die WebView die Sprach-Eingabe unterstützt.

### Online-Liga

Im Online-Raum gehört zu jedem Raum eine Liga-Saison. Der Gastgeber wählt im Wartebereich **Punkte pro Sieg** (2 oder 3; Standard 2). Jedes beendete Online-Spiel wird automatisch in die Tabelle eingetragen: Name, gespielte Spiele und Legs. X01 Teams erscheint dabei als Team A bzw. Team B. Die Tabelle wächst über mehrere Spiele und Abende, solange der Raum auf dem Server besteht. Der Gastgeber kann mit **Neue Saison** eine neue Tabelle beginnen. Die Tabelle wird im Raum auf dem Server geführt und zusätzlich lokal unter **Online-Ligen** gespeichert, damit du sie offline ansehen kannst.

### Team-Generator und Turnier teilen

Unter **Turnier** gibt es **Teams mischen**. Wähle die Mitspieler aus, entscheide zwischen **Fair per Zufall** und **Nach Stärke (Elo)** und tippe auf **Teams mischen**. Die Teams sind gleich groß; bei Elo zeigt die App die Elo-Summe, den Durchschnitt und die Differenz.

Mit **Turnier teilen** erzeugt die App aus dem aktuellen Turnier (Baum bzw. Tabelle und Ergebnisstand) einen Link bzw. einen Code, der mit `FB1.` beginnt. Andere öffnen den Link oder fügen den Code unter **Turnier → Turnier-Code laden** ein. Der Code enthält den Stand zum Zeitpunkt des Teilens und funktioniert ohne Server. Für einen neuen Stand einfach erneut teilen.

### Aufwärm-Timer

Unter **Trainingsspiele** gibt es den **Aufwärm-Timer** mit drei Übungen:

1. **20 Darts auf die 20** – 20 Darts, 1:30 Minuten.
2. **Doppel-Training** – 20 Darts auf Doppel (D1 bis D20, danach freie Doppel), 2:00 Minuten.
3. **Bull-Training** – 10 Darts auf Bull oder D-Bull, 1:00 Minute.

Jede Übung hat einen Countdown. Tippe nach jedem Dart auf **Treffer** oder **Daneben**; die App zählt Darts übrig und Trefferquote. Nach der letzten Übung (oder mit **Aufwärmen beenden**) erscheint ein kurzer Bericht mit Dauer, Treffern, Quote und Note. Die letzten 10 Berichte werden gespeichert.

### Eigene und geliehene Dart-Sets

Unter **Ich → Dart-Sets** legst du Sets mit Namen und Art an: **Eigene** oder **Geliehen** (z. B. „Meine Steeldarts“ oder „Leihdarts von Aaron“). Beim Spielstart wählst du unter **Dart-Set**, mit welchem Set du spielst. Jedes gespeicherte Spiel merkt sich das Set; unter **Statistik → Dart-Sets** siehst du Average, Spiele, Siege und Quote getrennt pro Set. Gelöschte Sets bleiben in alten Spielen im Verlauf mit Namen erhalten.

### Sitzungs-Abzeichen

Für lokale Spiele (ohne Online-Zwang) vergibt die App diese Abzeichen, sobald die Leistung zum ersten Mal geschafft ist:

- **Erster 180er:** Eine Aufnahme mit 180 Punkten.
- **Drei Legs in Folge:** Drei Legs hintereinander in einem Spiel gewonnen.
- **Bester Average:** Neuer persönlicher Bestwert im Schnitt (mindestens 9 Darts).
- **Sauberer Checkout:** Ein Leg mit Double-Out ab 60 Punkten gecheckt.

Neue Abzeichen erscheinen im Sieg-Fenster und dauerhaft unter **Ich → Sitzungs-Abzeichen** (Profil), mit Datum und Spieler. Alles wird offline gespeichert.

### Mini-Ansicht

Im laufenden Spiel gibt es in der Kopfzeile einen Knopf für die **Mini-Ansicht**. Sie zeigt kompakt Modus, Reststände, Legs und wer am Zug ist – und bleibt als kleines Panel über allen Reitern sichtbar, auch wenn du **Verlauf**, **Statistik** oder **Turnier** öffnest. Über **Kopieren** (und **Teilen**, wenn das Gerät es anbietet) gibst du den Stand als Text weiter.

Ein echtes Android-Home-Widget oder eine Watch-App ist in Version 2.0 nicht eingebaut: Beides bräuchte nativen Android-Code (AppWidgetProvider bzw. Wear-OS-Modul) und wäre auf jedem Gerät separat zu pflegen. Die Mini-Ansicht ist die saubere, überall verfügbare Lösung innerhalb der App.

## Starten

1. **`pc/FlightBull.exe`** herunterladen (64-bit-Windows, ca. 68 MB) und z. B. in einen eigenen Ordner legen. Keine Installation, kein Python nötig.
2. **`FlightBull.exe`** doppelklicken. Es öffnet sich keine schwarze Konsole.
3. Die Exe startet den lokalen Server auf **Port 3012** und öffnet `http://localhost:3012` in einem eigenen Fenster mit Edge oder Chrome (`--app=http://localhost:3012`); ohne Edge/Chrome im Standardbrowser.
4. Beim ersten Start entpackt sie die eingebaute Laufzeit einmalig nach `%LOCALAPPDATA%\FlightBull\` (dauert ein paar Sekunden). Danach startet sie sofort. Neben der Exe entsteht der Ordner `daten`.
5. Windows fragt beim ersten Start vielleicht nach der Firewall. Erlaube den Zugriff für private Netzwerke, dann kann auch das Handy die App im gleichen WLAN öffnen.

**Entwicklerweg mit Python (nur falls kein Windows-EXE-Start gewünscht):** Python installieren, `starten.bat` doppelklicken; beim ersten Mal legt die App eine eigene Umgebung an und lädt die Pakete (ein bis zwei Minuten, einmalig Internet).

## Exe bauen

Die fertige **`pc/FlightBull.exe`** liegt im Repo. Neu bauen (unter Linux, Go wird per Cross-Build für Windows genutzt):

1. Im Ordner `app/` **`bash pc/build_windows_exe.sh`** ausführen. Der Build lädt Go, Python 3.12 (Windows-Einbettung), numpy 1.26.4 und OpenCV 4.10.0.84 und erzeugt `pc/FlightBull.exe`.
2. Die Exe enthält das Go-Startprogramm, `app.py`, `vision.py`, `web/` und die Python-Laufzeit. Du kannst die Exe allein weitergeben. Beim ersten Start legt sie den Ordner `daten` daneben an.
3. Der alte Weg mit `bauen.bat` (PyInstaller unter Windows mit Python) bleibt als Entwickler-Alternative erhalten; für die Auslieferung gilt `pc/FlightBull.exe`.
4. Die Exe ist nicht signiert. Windows fragt beim ersten Start vielleicht nach: „Weitere Informationen“ → „Trotzdem ausführen“.

## Handy-App (APK)

Für Android-Handys gibt es **`FlightBull.apk`**. Die App läuft allein auf dem Handy, ohne PC, ohne WLAN und ohne Internet. Die Kamera-Auswertung läuft direkt auf dem Handy.

### Installieren

1. **`FlightBull.apk`** auf das Handy kopieren (per USB-Kabel, Laufwerk oder Cloud) oder direkt auf dem Handy herunterladen.
2. Die Datei in der Dateien-App antippen.
3. Android fragt vielleicht: „Unbekannte Apps installieren“ oder „Dieser Quelle vertrauen“. Erlaube es für die App, mit der du die Datei öffnest (z. B. Dateien oder Chrome).
4. **Installieren** antippen. Danach heißt die App **FlightBull**. Liegt die alte Dart-Abend-App schon auf dem Handy, wird sie beim Update ersetzt; Spielstand und Verlauf bleiben erhalten.
5. Beim ersten Öffnen braucht sie keine Anmeldung. Alle Daten bleiben auf dem Handy.

Die App lädt ohne Internet. In Version 4.9 ist Online noch nicht freigeschaltet; die App zeigt **Server noch nicht online** und deaktivierte Online-Knöpfe. Die spätere Server-Adresse wird zentral in der App gesetzt und nicht mehr eingetippt (siehe **Online spielen**). Für den Live-Scanner und für Fotos fragt Android beim ersten Mal nach der Kamera-Erlaubnis; für Fotos öffnet sich weiter die **Kamera des Handys**. Während ein Spiel läuft, hält die App den Bildschirm über `FLAG_KEEP_SCREEN_ON` wach; wird die App verlassen oder pausiert, gibt sie die Sperre frei. Ein laufendes Spiel wird beim Schließen gespeichert und beim nächsten Start als **Weiterspielen**-Hinweis angeboten. Die Zurück-Taste schließt zuerst Dialoge, geht dann durch die Reiter-Historie zurück und fragt bei laufender Partie vor dem Verlassen nach; Details stehen unter **Neu in Version 4.5**. Für die optionale Spracheingabe fragt Android vor dem Start nach der Mikrofon-Erlaubnis; lehnst du ab, tippst du normal weiter. Automatisches Cloud-Backup ist in der App deaktiviert; eigene Backups speicherst du selbst als Datei. Gespeicherte Bilder landen unter **Pictures/FlightBull** (Android 10+) bzw. im App-Ordner; geteilt wird über den Android-Share-Dialog.

### Kamera in der Handy-App

- **Einstellungen → Live-Scanner**: Die Karte **Live-Scanner** zeigt die kurze Anleitung, **Live-Scanner starten** als Hauptknopf und **Foto scannen** als Rückfallebene. Alte Kamera-Knöpfe und Server-Adressen sind entfernt.
- **Kamera-Auswahl:** Sind mehrere Kameras vorhanden, zeigt der Live-Scanner oben eine Auswahl mit Namen (z. B. Frontkamera und Rückkamera). Ohne Auswahl nutzt die App zuerst die Rückkamera. Ein Wechsel während des Live-Betriebs stoppt die alte Kamera und startet die neue, ohne das Spiel zu verlassen.
- **Einmal ausrichten:** Beim ersten Start mit einer Kamera startet automatisch **Neu ausrichten**. Das Bild friert ein; tippe **20 oben, 6 rechts, 3 unten, 11 links** an, speichere die Kalibrierung und bestätige das leere Board. Die Hinweiszeile nennt immer den nächsten Punkt. Kalibrierung und Referenzbild werden mit der Kamera-Kennung gespeichert; ein späterer Start mit derselben Kamera läuft direkt los. Eine andere Kamera wird einmal separat ausgerichtet.
- **Live-Bild:** Wirf einen Dart und halte ihn kurz ruhig. Die App trägt sichere Treffer automatisch mit Zahl und Ring ein; unsichere Treffer zeigt sie im Prüfpanel zum Bestätigen oder Verwerfen. Ein neuer Dart zählt nur einmal; nimmst du ihn heraus, setzt sich die Erkennung still zurück. **Pause/Weiter** hält die Erkennung an, **Neu ausrichten** friert das Bild für vier Punkte und ein neues leeres Board ein, **Kamera aus** beendet den Live-Bild-Stream und gibt die Handeingabe frei. Das Live-Bild wird nicht aufgenommen oder gespeichert.
- **Foto scannen:** Die Kamera öffnet sich. Foto vom Board machen und bestätigen. Die App wertet das Foto auf dem Handy aus. Das bleibt als Rückfallebene, wenn du keine Kamera-Erlaubnis gibst oder die Live-Kamera gerade nicht verfügbar ist.
- Halte das Handy fest. Bei schlechter Erkennung: Kamera mittig ausrichten und **Neu ausrichten** erneut durchführen (gilt für die aktuell gewählte Kamera).

### Daten auf dem Handy

- Die Daten liegen nur auf dem Handy (im App-Speicher). Es gibt keine Cloud und keine Sicherung auf dem PC. Automatisches Cloud-Backup ist für die App deaktiviert (`allowBackup="false"`).
- **Backup:** **Ich → Backup exportieren → Als Datei speichern** legt `flightbull-backup-JJJJ-MM-TT.json` unter **Downloads → FlightBull** ab (Android 10+; ältere Versionen: App-Ordner `Android/data/de.dartabend.app/files/Download`). Der Dialog nennt danach den genauen Speicherort. **Backup importieren** liest die Datei über **Datei wählen** (Dateiauswahl von Android, JSON) oder per Einfügen des Textes.
- Deinstallieren oder „App-Daten löschen“ löscht auch Spielstand und Verlauf.

### APK neu bauen

Nur nötig, wenn du den Code änderst. Der Quelltext liegt in `handy-app/`. Bauen geht auf Linux mit Java 17, Android SDK Platform 36, Build-Tools 36.0.0 (aapt2, d8/R8, zipalign, apksigner), bundletool und Terser (global oder per `npx terser@5`), zum Beispiel im Cloud-Projekt. Danach `handy-app/bauen.sh` ausführen. Das Skript erzeugt die neue **`FlightBull.apk`** und das signierte **`FlightBull.aab`** (App Bundle für Google Play) im Ordner `app/`. Es erwartet die Werkzeuge unter `/tmp/dart-android` (`jdk`, `sdk`, `bundletool.jar`) oder über `ANDROID_TOOLS`/`BUNDLETOOL`/`TERSER`. Standardmäßig härtet es die Build-Ausgabe (`HAERTUNG=1`: Terser, `handy-app/haertung.py`, R8 mit `proguard-rules.pro`); mit `HAERTUNG=0` baut es ungehärtet mit unminifiziertem JS und `d8`. Details und Rücknahme stehen in `store/schutz.md`. Der Signierschlüssel und das Passwort stehen nicht im Repo: `bauen.sh` liest `KEYSTORE` (Pfad zur `.jks`), `KEYSTORE_PASS` und optional `KEY_ALIAS`/`KEY_PASS` aus Umgebungsvariablen oder aus der gitignorierten Datei `handy-app/keystore.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`); ohne Schlüssel bricht der Build mit einer klaren Meldung ab. Für einen echten Play-Upload gehört ein eigener Upload-Schlüssel außerhalb des Repos dazu (siehe `store/store-checkliste.md`).

## Spielen

1. Unten **Spielen** antippen. Auf der Startseite wählst du **X01**, **Cricket** (Standard oder Cut Throat), **Trainingsspiele** (121, Around the Clock, Bob's 27, Catch 40, Shanghai) oder **Gruppenspiele** (Elimination, Killer, Shanghai, X01 Teams).
2. Bei Cricket wählst du zuerst die Variante, bei Trainings- und Gruppenspielen zuerst den Modus.
3. Namen antippen oder neu eintragen. Die Zahlen an den Namen zeigen die Wurfreihenfolge.
4. **Alleine gegen Bot** tippen (setzt dich und einen Bot ein) oder unter **Bots** Leicht, Mittel oder Stark hinzufügen. Mit **+ Bot** kommt ein weiterer Bot dazu. Tippe auf „Bot …“ in der Spielerliste, um seine Stärke zu wechseln. **Elimination** braucht 3 bis 8 Spieler, **X01 Teams** 4 oder 6.
5. Regeln einstellen, dann **Spiel starten**. Bei **X01** kannst du außerdem pro Spieler ein **Handicap** (niedrigerer Startrest oder zusätzliche Darts) vergeben; das Spiel ist dann **Unrated**. Für X01 und die Trainingsspiele gibt es den Schalter **Wurfbild erfassen**.
6. Würfe eintragen. Im Spiel tippst du die Zahl an:
   - **Eingabe:** Die Zahlen 1–20 stehen der Reihe nach im Raster. Mit **Doppel** oder **Dreifach** (unter dem Raster) tippst du vorher die Wertung an; sie gilt für einen Dart und springt danach auf Einfach zurück. Rechts stehen **Zurück** (nimmt den letzten Dart zurück), **0** (Daneben), **25** (Bull) und **50** (D-Bull).
   - **X01:** Zahl antippen, für Doppel oder Dreifach vorher **Doppel** oder **Dreifach** wählen. Bei kleinen Restwerten zeigt die App einen Finish-Vorschlag.
   - **Cricket:** Für Doppel oder Dreifach vorher die Taste wählen. 25 und 50 zählen als Bull mit 1 bzw. 2 Treffern. Zahlen, die bei Cricket nicht zählen, sind blasser. Bei **Cut Throat** bekommen Gegner Strafpunkte, solange sie ein Feld noch offen haben; wer alle Felder zuerst schließt, beendet das Spiel, und die wenigsten Punkte gewinnen.
   - **121:** Pro Versuch hast du 9 Darts (drei Aufnahmen), um 121 auf ein Doppel auszuchecken. Danach geht es mit 122, 123 usw. weiter. Vor dem Spiel wählst du unter **Bei Fehlwurf**, ob du zurückfällst (eine Zahl) oder auf derselben Zahl bleibst. Nach 10 Versuchen gewinnt die höchste geschaffte Zahl. Ein Überwerfen beendet die Aufnahme; die restlichen Darts zählen mit.
   - **Around the Clock:** Das aktuelle Ziel ist gold markiert. Einfach die Zahl antippen – jeder Ring zählt. Am Ende 25 oder 50 antippen. 0 zählt als Fehlwurf. Mit der Option **Nur Doppel** zählen nur Doppel (D1 bis D20, am Ende D-Bull; 25 ist gesperrt).
   - **Bob's 27:** 3 Darts auf D1, dann D2 bis D20, am Ende Bull. Jeder Doppeltreffer addiert 2 × Zahl (Bull 25 bzw. 50), eine Aufnahme ohne Treffer zieht 2 × Zahl ab (am Bull 25). Start ist 27; wer am Ende die höchste Punktzahl hat, gewinnt.
   - **Catch 40:** Checke 61 bis 100 der Reihe nach mit Double-Out, mit bis zu 6 Darts (zwei Aufnahmen). Ein Checkout mit 2 Darts bringt 3 Punkte, mit 3 Darts 2 Punkte (die 99 mit 3 Darts 3 Punkte), mit 4 bis 6 Darts 1 Punkt. Ein Überwerfen beendet die Aufnahme; die restlichen Darts verfallen, und ein Checkout danach zählt als 4 bis 6 Darts. Insgesamt sind 120 Punkte möglich.
   - **Shanghai:** 20 Runden, in Runde 1 ist die 1 das Ziel, in Runde 2 die 2 usw. Nur Treffer auf die Zielzahl zählen: Single einfach, Doppel doppelt, Triple dreifach. Triffst du Single, Doppel und Triple derselben Zahl in einer Aufnahme, gewinnst du sofort („Shanghai“). Sonst gewinnt die höchste Punktzahl nach Runde 20.
   - **Elimination:** 501 mit Double-Out für 3 bis 8 Spieler. Trifft dein Dart genau den Restpunktestand eines Gegners, wird dieser auf 501 zurückgesetzt – auch wenn dein Dart für dich selbst ein Bust ist. Wer zuerst auf 0 wirft, gewinnt.
   - **X01 Teams:** 301/501 mit Double-Out für 4 oder 6 Spieler in zwei Teams (die Plätze 1, 3, 5 gegen 2, 4, 6). Jedes Team teilt sich einen Punktestand, die Spieler werfen abwechselnd, und der Anwurf rotiert von Leg zu Leg. Team-Spiele zählen nicht in die Spielerstatistik und sind immer Unrated.
   - **Killer:** Jeder Spieler hat eine eigene Zahl (20, 19, 18, …). Triff deine eigene Zahl, um **Killer** zu werden. Als Killer nimmst du Gegnern Leben, wenn du ihre Zahl triffst: Einfach 1, Doppel 2, Dreifach 3 Leben. Wer keine Leben mehr hat, ist raus. Der letzte Überlebende gewinnt.
7. Nach drei Darts ist der nächste Spieler dran. Bots werfen von allein; solange ein Bot dran ist, ist die Eingabe gesperrt.
8. **Zurück** oben rechts im Raster nimmt den letzten Dart zurück – auch einen Bust. Gegen Bots springt es über die Bot-Aufnahmen bis zu deinem nächsten Wurf. Mit **Aufnahme korrigieren** änderst du eine frühere Aufnahme direkt im Verlauf, ohne das Leg neu zu starten.
9. Das **Zahnrad** oben rechts öffnet die Einstellungen im Spiel: **Elo zählen** (nur für dieses Spiel), **Board anzeigen**, **Spielerbilder**, **Kamera-Hilfe**, **Wurfbild erfassen** (in X01 und Trainingsspielen) und **Caller (Ansage)** ein- oder ausblenden, **Spielregeln anzeigen**, **Spiel fortsetzen** oder **Spiel beenden**.
10. Das Symbol für die **Große Anzeige** oben rechts zeigt Rest und letzte Aufnahme in sehr großen Zahlen auf hellem Hintergrund. Ein Tipp irgendwo schließt sie wieder.
11. Am Ende **Ergebnis speichern** oder direkt **Revanche** starten. Dort siehst du auch die neue Elo-Zahl – oder den Hinweis, dass das Spiel als **Unrated** gespeichert wird.
12. **Bildschirm wach:** Solange ein Spiel läuft und sichtbar ist, bleibt der Bildschirm an. Sobald du das Zahnrad (Pause/Einstellungen), einen anderen Reiter oder einen Dialog öffnest bzw. die App in den Hintergrund geht, wird die Sperre aus – beim Zurückkehren wieder an.
13. **Weiterspielen:** Wird die App mitten im Spiel neu geladen oder geschlossen, erscheint beim nächsten Start oben die Karte **Weiterspielen**. Mit **Weiterspielen** geht es genau dort weiter (Rest, Werfer, Wurfnummer, letzte Würfe), mit **Verwerfen** ist der Stand gelöscht.

Alle Regeln stehen auch als Erklärung in der App: Tippe auf das **i** neben dem Titel einer Kategorie, eines Modus oder bei den Turnierformaten.

## Wurfbild, Leg-Verlauf und Handicap im Detail

- **Wurfbild erfassen:** Optional und standardmäßig aus. Einschalten unter **Spiel vorbereiten** (für X01 und Trainingsspiele), im laufenden Spiel unter **Zahnrad → Wurfbild erfassen** oder in den allgemeinen Einstellungen. Jeder normal eingetragene Dart wird automatisch als Segment und Ring gezählt; ein Fehlwurf zählt als „daneben“. Wer das Tracking nicht nutzt, tippt und zählt wie bisher. Gespeicherte Spiele mit Tracking erscheinen in **Statistik → Wurfbild** mit Heatmap, Gesamtquote, stärkster und schwächster Zahl sowie Trefferquote je Zahl (1–20 und Bull).
- **Leg-Verlauf:** Bei jedem abgeschlossenen Leg speichert die App Darts, Aufnahmen, Punkte, Average, Checkout-Quote und Dauer. In **Statistik → Leg-Verlauf** wählst du ein Match und siehst den Average-Verlauf als Kurve und alle Legs als Liste – so erkennst du, ob du am Ende eines Matches nachlässt. Bei Spielen mit nur einem Leg ist die Kurve entsprechend kurz.
- **Handicap:** Nur bei **X01**. Wähle auf **Spiel vorbereiten** für jeden Spieler einen Startrest von 2 bis 500 (niedriger als der normale Startwert) und 0 bis 2 zusätzliche Darts pro Aufnahme. Der Startrest wird auf den normalen Startwert begrenzt. Ein Spiel mit Handicap ist immer **Unrated** – der Elo-Schalter wird gesperrt. In **Online-Räumen** stellt der Gastgeber das Handicap im Wartebereich ein; die Gäste sehen es nur. Änderungen sind nur vor dem Spielstart möglich.
- **Rückgängig und Korrektur:** **Zurück** nimmt den letzten Dart zurück, auch über einen Bust hinweg. Bei Bot-Spielen werden auch die Bot-Aufnahmen zurückgesetzt, bis du wieder am Zug bist. **Aufnahme korrigieren** öffnet die Liste deiner abgeschlossenen Aufnahmen; wähle eine aus und trage die Darts neu ein. Die App rechnet das Spiel ab dieser Aufnahme neu (inklusive Legs, Average und Wurfbild); der aktuelle, noch nicht abgeschlossene Wurf bleibt erhalten. Im Online-Modus gibt es beides nicht.
- **Sofortige Revanche:** Nach dem Sieg startet **Revanche** ein neues Spiel mit denselben Spielern, Regeln, Handicap und Wurfbild-Einstellungen. Das alte Spiel wird vorher im Verlauf gespeichert. Online kann der Gastgeber nach dem Spiel eine Revanche im gleichen Raum starten; die Einstellungen und das Handicap bleiben gleich.
- **Große Anzeige:** Das Symbol oben rechts im Spiel (neben dem Zahnrad) öffnet die Große Anzeige. Sie zeigt auf hellem Hintergrund den Rest des aktiven Spielers, die letzte Aufnahme mit Spieler, Darts und Summe sowie die Reststände aller Spieler. Ein Tipp irgendwo oder **Esc** schließt sie. Sie ist unabhängig vom gewählten Design immer hell.

## Designs

FlightBull hat ein einziges Design: **FlightBull** (Schwarz / Weiß / Rot, Technik-Layout). Unter **Ich → Design** siehst du die eine Design-Kachel. Alte gespeicherte Design-IDs werden automatisch auf FlightBull abgebildet; bestehende Spielstände bleiben erhalten. Die Galerie mit allen 99 Seiten liegt unter `app/designs/index.html`.

## Turnier

Den Turnier-Reiter findest du unten in der Leiste. Dort kannst du Teilnehmer und Bots eintragen; mit **Alleine gegen Bots** sind du und drei Bots gesetzt. Bots spielen ihre Turnierspiele automatisch, du wirfst nur deine eigenen Aufnahmen.

- **Offizielles K.-o.-System:** Wer verliert, ist raus. Je nach Spielerzahl gibt es Freilose. Der Turnierbaum zeigt alle Runden bis zum Finale.
- **Doppel-K.O.:** Nach der ersten Niederlage geht es in der Verliererrunde weiter, nach der zweiten ist man raus. Die Sieger von Gewinner- und Verliererrunde treffen im großen Finale aufeinander. Der Sieger der Verliererrunde muss es zweimal gewinnen, denn sein Gegner hat noch keine Niederlage – sonst gibt es ein Entscheidungsspiel.
- **Jeder gegen jeden:** Alle spielen gegeneinander. Die Tabelle zählt 2 Punkte pro Sieg, danach zählt die Leg-Differenz.
- Ein Turnierspiel startest du im Turnierbaum oder in der Spieleliste. Nach dem Spiel „Ergebnis speichern“. Dann rückt der Sieger weiter bzw. die Tabelle aktualisiert sich.

## Elo und Ligen

Unter **Statistik** findest du die Elo-Rangliste. Jeder startet bei 1200 Punkten. Ein Sieg gegen Stärkere bringt mehr, eine Niederlage gegen Schwächere kostet mehr. Aus der Elo-Zahl ergibt sich deine Liga:

- **Bronze:** unter 1050
- **Silber:** 1050 bis 1149
- **Gold:** 1150 bis 1299
- **Platin:** 1300 bis 1449
- **Diamant:** 1450 bis 1599
- **Legende:** ab 1600

In der Rangliste stehen hinter jedem Spieler seine Liga und ein Balken bis zur nächsten Liga („Noch 69 bis Platin“). Nach einem Spiel zeigen das Sieg-Fenster und der Verlauf einen Auf- oder Abstieg an. Die Liga folgt immer der aktuellen Elo-Zahl: Es gibt keine festen Spielzeiten.

**Bots** haben je nach Stärke immer dieselbe Elo: Leicht 900, Mittel 1200, Stark 1500. Sie steigen nicht auf und nicht ab. Deine Elo ändert sich gegen sie trotzdem – ein Sieg gegen einen starken Bot bringt mehr als gegen einen leichten.

### Elo ausschalten (Unrated)

Du kannst Elo überall ausschalten, zum Beispiel wenn du gegen Freunde spielst. Spiele ohne Elo heißen **Unrated**.

- **Vor dem Spiel:** Auf der Seite **Spiel vorbereiten** und im Formular **Neues Turnier** gibt es den Schalter **Elo zählen**. Auf **Spiel vorbereiten** merkt sich die App die Einstellung für das nächste Spiel; beim Turnier gilt sie für das neue Turnier.
- **Im laufenden Spiel:** Das **Zahnrad** oben rechts hat den Schalter **Elo zählen**. Er gilt nur für dieses Spiel.
- **Online:** Schon beim Erstellen des Raums. Im Online-Raum ist die Wahl fest; für die Gäste gilt sie auch.

Ein **Unrated-Spiel** kommt trotzdem in den **Verlauf** und in die **Statistik** (bei Turnieren läuft es im Turnier normal weiter). Es verändert aber keine Elo-Zahl, keine Liga und keine Rangliste – auch nicht die feste Elo der Bots. Im Verlauf steht dann „Unrated“, im Detail und im Sieg-Fenster „Unrated“ statt der Elo-Vorschau, und die Elo-Spalte zeigt „–“.

**X01 Teams** ist immer Unrated und zählt nicht in die Spielerstatistik, weil ein geteilter Punktestand niemandes persönlicher Average ist. Im **Verlauf** wird das Team-Spiel trotzdem gespeichert.

**Handicap** macht ein X01-Spiel ebenfalls automatisch zu einem **Unrated**-Spiel – lokal und online. Der Elo-Schalter ist dann gesperrt, und im Spiel sowie im Verlauf steht „Unrated“.

**Elo-Verlauf pro Spieler:** Unter **Statistik** zeigt die Karte **Elo-Verlauf** ein Liniendiagramm der letzten bis zu 20 gewerteten Spiele (weiße Linie, roter letzter Punkt und Wert auf dunklem Gitter) mit aktuellem Wert, Bestwert und der Änderung der letzten 10 Spiele. Mit den Spieler-Chips wechselst du zwischen Anna, David, Ben und Clara. Unrated-Spiele und Bots zählen nicht; bei nur einem gewerteten Spiel steht dort ein Hinweis statt eines leeren Diagramms.

## Online spielen (Beta)

Online ist ein einfacher Raum-Modus: Jeder spielt auf seinem eigenen Gerät und trägt seine Würfe selbst ein. Es gibt keine Konten und keine Anmeldung. **In Version 4.9 ist Online noch nicht freigeschaltet:** Auf der Seite **Mit Freunden online** steht der ruhige Hinweis **Server noch nicht online**, und die Knöpfe sind deaktiviert. Sobald der Server läuft, wird nur die zentrale Adresse gesetzt; die folgenden Schritte gelten dann.

1. Auf der Startseite **Online spielen** antippen.
2. Namen eintragen. Ein Gerät wählt das Spiel und erstellt mit **Raum erstellen** einen Raum (5-stelliger Code). Die Gäste tippen den Code unter **Raum beitreten** ein.
3. Im Wartebereich sehen alle den Code und wer da ist (bis zu 8 Spieler). Der Gastgeber startet, sobald alle da sind und die Spielerzahl passt. Pro Raum gibt es ein einzelnes Leg.
4. Jeder Spieler trägt nur seine eigenen Würfe ein; die anderen sehen sie nach kurzer Zeit. Bots, Kamera, Rückgängig und Caller gibt es online nicht.

**Spielarten:** Spielbar sind alle Modi außer Turnieren, jeweils mit festen Einstellungen: X01 (501, Double-Out), Cricket (Standard oder Cut Throat), Around the Clock (jeder Ring zählt oder nur Doppel), 121 (Zurückfallen oder Bleiben), Bob's 27, Catch 40, Shanghai, Killer, Elimination (3 bis 8 Spieler) und X01 Teams (4 oder 6 Spieler, immer Unrated). Die Varianten wählst du beim Erstellen des Raums; sie gelten für alle im Raum. Jeder Raum spielt ein einzelnes Leg. Turniere, auch Doppel-K.O., gibt es weiter nur lokal am Gerät.

**Online-Liga:** Zu jedem Raum gibt es eine Saison-Tabelle. Der Gastgeber stellt im Wartebereich ein, wie viele Punkte ein Sieg bringt (2 oder 3, Standard 2). Sobald ein Online-Spiel beendet ist, tragen Server und App das Ergebnis automatisch in die Tabelle ein; X01 Teams erscheint dabei als Team A bzw. Team B. Die Tabelle zeigt Name, Spiele, Legs und Punkte, wächst über mehrere Abende und wird im Raum synchronisiert. Der Gastgeber kann eine neue Saison starten; die alte Tabelle wird dann ersetzt. Die zuletzt bekannten Tabellen bleiben lokal unter **Online-Ligen** sichtbar. Ohne Serververbindung kannst du sie ansehen, aber nicht aktualisieren.

**Elo und Handicap:** Schon beim Erstellen des Raums legst du fest, ob Elo zählt. Standard ist **Aus**; die Wahl gilt für den ganzen Raum. Bei X01 Teams ist Elo immer **Aus**. Ein Raum ohne Elo ist ein **Unrated**-Spiel. Bei **X01** kann der Gastgeber im Wartebereich zusätzlich ein **Handicap** einstellen (Startrest 2–500 und 0–2 Extra-Darts pro Spieler). Ein Raum mit Handicap ist immer **Unrated**, die Elo-Wahl wird gesperrt. Nach dem Spiel kann jeder Spieler das Ergebnis in den eigenen Verlauf speichern – Elo ändert sich nur, wenn Elo im Raum eingeschaltet war.

**Live-Lobby:** Im Online-Bereich unter **Live-Lobby** startet der Gastgeber ein Quiz für die Gruppe (6-stelliger Code, 8 Fragen, 15 Sekunden pro Frage, Rangliste nach jeder Runde). Die Spieler treten mit Code und Namen bei, antworten am Handy, der Host steuert Start, Auflösen und die nächste Frage. Der Host kann die Lobby jederzeit schließen; dann landen alle zurück im Online-Bereich.

**Raum verlassen und Revanche:** Der Gastgeber kann nach dem Spiel mit **Revanche** direkt eine neue Runde mit denselben Spielern, Einstellungen und demselben Handicap starten. Wer den Raum verlässt, wird aus der Liste gestrichen; im laufenden Spiel bleibt sein Platz frei. Ist der letzte Spieler weg, wird der Raum gelöscht.

**Online weiterspielen:** Wird die App während eines Online-Spiels neu geladen oder geschlossen, merkt sie sich den Stand und die Raumdaten. Beim nächsten Start erscheint die Karte **Weiterspielen** mit „Online · Raumcode“, sofern der Raum auf dem Server noch existiert. **Weiterspielen** tritt dem Raum wieder bei und stellt den Stand her, **Verwerfen** löscht den gemerkten Stand und meldet dich vom Raum ab. Existiert der Raum nicht mehr (oder ist der Server nicht erreichbar), zeigt die App einen klaren Hinweis mit **Lokal weiterspielen** und **Verwerfen** (bei Netzwerkfehler zusätzlich **Erneut versuchen**). Ohne Server wird nichts automatisch fortgesetzt.

**Server (ab Freigabe):**
- In der Oberfläche gibt es kein Adressfeld und keine Zeile „Online-Server“ mehr. Die Online-Logik im Code bleibt vollständig erhalten.
- Die eine Stelle für die echte Server-Adresse ist die Konstante `ONLINE_SERVER_ADRESSE` oben in `app/web/ui.js`. Sie ist in 4.9 leer (`""`), deshalb zeigt die App **Server noch nicht online** und deaktiviert die Online-Knöpfe. Trägst du dort die echte Adresse ein (ohne Slash am Ende), ist die Online-Seite wieder nutzbar.
- Die Räume liegen nur im Speicher des Servers. Sie gelten bis 6 Stunden nach dem letzten Zugriff. Beim Neustart des Servers sind offene Räume weg.
- Die frühere Eingabe der PC-Adresse in der Handy-App entfällt. Am PC läuft der Server weiterhin mit der App mit.
- Jeder Raum gehört zu einer fortlaufenden Online-Liga (siehe **Online-Liga** oben). Die Tabellen liegen im Raum auf dem Server; nach einem Server-Neustart beginnen offene Räume und ihre Tabellen neu. Lokal gespeicherte Tabellen unter **Online-Ligen** bleiben auf dem Gerät erhalten.

## Kamera einrichten

### Live-Scanner am Laptop oder PC (empfohlen)

1. FlightBull am Laptop starten: **`starten.bat`** doppelklicken. Der Browser öffnet die App; falls nicht, im Browser **`http://localhost:3012`** oder **`http://127.0.0.1:3012`** öffnen. (Ist Port 3012 belegt, nimmt die App den nächsten freien Port und zeigt ihn an.)
2. Beim ersten Mal fragt der Browser nach dem Kamerazugriff: **Zulassen** wählen. Das geht nur über `localhost`/`127.0.0.1` oder HTTPS, nicht über `http://<PC-IP>` im WLAN.
3. Ein Spiel starten und oben in der Kamera-Karte **Live-Scanner starten** antippen. Alternativ: **Auto-Scoring → Live-Scanner starten**.
4. Sind mehrere Kameras angeschlossen (z. B. Laptop-Webcam und USB-Webcam), wähle oben im Scanner unter **Kamera** die richtige mit Namen aus. Die zuletzt gewählte Kamera merkt sich die App. Der Wechsel ist auch im laufenden Live-Betrieb möglich.
5. Beim ersten Mal mit dieser Kamera startet automatisch **Neu ausrichten**: Das Bild friert ein. Tippe nacheinander die Mitte der Doppelfelder an – **20 oben**, **6 rechts**, **3 unten**, **11 links**; die Statuszeile sagt dir, welcher Punkt als nächstes kommt. Dann **Kalibrierung speichern** und das leere Board mit **Leeres Board aufnehmen** bestätigen.
6. Fertig: Das Live-Bild läuft. Wirf einen Dart und halte ihn kurz ruhig; sichere Treffer werden automatisch eingetragen. **Pause/Weiter**, **Neu ausrichten** und **Kamera aus** stehen unten bereit. Kalibrierung und Referenzbild werden pro Kamera gespeichert; beim nächsten Start mit derselben Kamera geht es ohne Neueinrichtung direkt ins Live-Bild. Nach einem Kamerawechsel oder Umstellen der Kamera einmal neu ausrichten.

### Foto-Scannen als Rückfallebene

Wenn die Live-Kamera nicht verfügbar ist (z. B. keine Kamera-Berechtigung oder Browser ohne HTTPS/localhost), bleibt das Foto-Scannen: Auf dem Laptop heißt der Knopf **Würfe scannen**, auf dem Handy **Foto scannen**. Kamera-Adresse, Videolink und Python-Scorer-Dienst gibt es in der Oberfläche nicht mehr.

### Am Handy spielen (Handy-Kamera)

- Handy und PC müssen im **gleichen WLAN** sein. Die App am PC starten.
- Am PC **Einstellungen → Am Handy spielen (optional)** öffnen. Dort steht eine Adresse wie `http://192.168.1.20:42712/`.
- Diese Adresse im Browser des Handys öffnen. Die App erkennt das Handy und nutzt direkt die **Kamera des Handys**. Eine IP-Kamera-App oder ein USB-Kabel brauchst du dafür nicht.
- **Live scannen** antippen. Die Rückkamera läuft als Live-Bild; ein neuer ruhiger Dart wird automatisch eingetragen, unsichere Treffer erscheinen im Prüfpanel. Foto scannen bleibt als Rückfallebene.
- **Wichtig im Browser:** Der Live-Scanner braucht HTTPS oder localhost. Öffnest du die Adresse im WLAN über `http://…`, gibt der Browser die Kamera nicht für Live-Bild frei; dann zeigt die App eine klare Meldung und du nutzt **Foto scannen** (oder die Android-App).
- **Foto scannen** antippen. Die Handy-Kamera öffnet sich. Foto vom Board machen und bestätigen. Die App prüft das Foto auf dem PC.
- Bei **Neu ausrichten** im Live-Scanner friert das Bild ein, du tippst vier Punkte an und nimmst danach das leere Board auf.
- Nimm immer dieselbe Handy-Kamera (Rückkamera) und halte das Handy fest. Die Einrichtung gilt für die Kamera, mit der du sie gemacht hast. Wechselst du zwischen PC-Kamera und Handy, richte die Kamera neu ein.

### Einmal einrichten

Beim Live-Scanner startet diese Einrichtung automatisch, wenn für die gewählte Kamera noch Kalibrierung oder Referenz fehlen. Du kannst sie jederzeit über **Neu ausrichten** wiederholen.

1. **Neu ausrichten** drücken. Das Livebild erscheint.
2. Auf dem Bild die **Mitte der Doppelfelder** antippen, in dieser Reihenfolge:
   1. **20** (oben)
   2. **6** (rechts)
   3. **3** (unten)
   4. **11** (links)
3. **Kalibrierung speichern**.
4. Jetzt **alle Darts aus dem Board** nehmen. Licht wie beim Spielen. Dann das **leere Board aufnehmen** und bestätigen.
5. **Fertig**. Die Einrichtung wird mit der Kamera-Kennung gespeichert und gilt für diese Kamera.

### Mit der Kamera spielen

**Live-Scanner (empfohlen – Laptop-Webcam, USB-Webcam, Handy-App und Handy-Browser über HTTPS/localhost):** Kamera oben im Scanner wählen (bei mehreren Kameras), einmal ausrichten, dann Dart für Dart werfen. Jeder neue ruhige Dart wird nach kurzer Stabilisierung automatisch eingetragen; nimmst du die Darts nach dem Zug heraus, setzt sich die Erkennung still zurück. Bei unsicheren Treffern, Clock oder abweichendem Bildformat erscheint das Prüfpanel. Pause, Neu ausrichten und Kamera aus stehen im Live-Bild bereit. Wackeln oder eine Hand im Bild löst keinen Treffer aus.

**Foto-Scannen als Rückfallebene:**

- Drei Darts werfen und **stecken lassen**.
- Darts vom vorigen Spieler vorher herausnehmen.
- Die Aufnahme muss leer sein. **Würfe scannen** nimmt alle drei Darts zusammen auf.
- Bei **501/301** und **Cricket**: Sind alle drei Treffer sicher, übernimmt die App sie direkt. Kurz „Rückgängig“ möglich.
- Sonst zeigt sie das Kamerabild und die erkannten Darts. Du kannst Treffer entfernen, „Alle daneben“ wählen oder abbrechen und von Hand eintragen.
- Bei **Around the Clock** erscheint die Prüfliste immer. Die Reihenfolge zählt: mit **↑** und **↓** sortieren.

## Was die Kamera nicht kann

Eine Kamera ist ein Helfer, kein Schiedsrichter. Das gilt besonders für:

- sehr enge Darts, die im Bild zusammenlaufen,
- Bewegung oder ein Handy, das sich verschiebt,
- Gegenlicht, Schatten oder eine Lampe, die genau auf das Board strahlt,
- Darts, die vom Board abprallen (die Kamera sieht sie nicht).

Beim Live-Scanner wird pro Auswertung nur ein neuer Dart eingetragen. Wackeln oder eine Hand im Bild lösen keinen Treffer aus, können die Erkennung aber kurz verzögern. Im Handy-Browser braucht die Live-Kamera HTTPS oder localhost; über `http://…` im WLAN bleibt das Foto-Scannen.

Deshalb der Bestätigungsschritt. Die Erkennung ist bei **501/301** und **Cricket** am zuverlässigsten. Bei **Around the Clock** zählt die Reihenfolge. Deshalb zeigt die App dort immer die Prüfliste; sortiere die Treffer mit **↑** und **↓**.

Wenn die Erkennung schlechter wird: Kamera wieder mittig ausrichten und **Neu ausrichten** erneut durchführen. Nach einem Kamera-Umbau oder Wechsel der Kamera richtest du die neue Kamera über **Neu ausrichten** ein. Die Einrichtung wird pro Kamera gespeichert.

## Daten und Sicherung

- Alle Daten liegen in **`daten/daten.json`** neben der App.
- Tägliche Sicherungen liegen in **`daten/sicherungen`** (30 Tage). Zusätzlich gibt es `daten/letzte.json`.
- Die Daten liegen bewusst **nicht im Cache**. Windows kann den Cache leeren, dann wären Verlauf und Statistik weg.
- Backup: den ganzen App-Ordner kopieren. Mehr ist nicht nötig.

## Probleme

**Handy-App lässt sich nicht installieren**
Android blockiert vielleicht die Installation aus unbekannter Quelle. In der Meldung auf **Einstellungen** tippen und die Quelle erlauben (z. B. Dateien oder Chrome). Danach noch einmal auf **FlightBull.apk** tippen.

**Kamera in der Handy-App öffnet sich nicht**
Android nach der Kamera-Erlaubnis fragen lassen bzw. in den Android-Einstellungen für **FlightBull** die Kamera erlauben. Danach noch einmal scannen.

**Live-Scanner startet nicht / „Kamera-Berechtigung wurde nicht erteilt“**
In den Android-Einstellungen für **FlightBull** die Kamera erlauben und den Live-Scanner neu starten. Ohne Erlaubnis bleibt **Foto scannen** verfügbar. Im Handy-Browser über `http://…` im WLAN geht kein Live-Bild; nutze HTTPS/localhost, die FlightBull-App oder **Foto scannen**.

**„Kamera 1 lässt sich nicht öffnen“ oder „Keine Kamera gefunden“**
Eine andere App (Zoom, Teams, Kamera) belegt die Webcam. Diese App schließen, USB-Kabel prüfen oder im Live-Scanner oben eine andere Kamera wählen.

**Laptop- oder USB-Webcam erscheint nicht im Browser**
Über `http://localhost:3012` oder `http://127.0.0.1:3012` öffnen, in den Browser-Einstellungen die Kamera-Berechtigung für diese Seite erlauben und prüfen, ob eine andere App die Webcam belegt. Bei mehreren Kameras erscheint oben im Scanner die Auswahl mit Namen.

**Handy liefert kein Bild**
- **Live-Scanner:** In den Android-Einstellungen für FlightBull die Kamera erlauben und den Live-Scanner neu starten. Sind mehrere Kameras da, oben im Scanner eine andere wählen.
- **Im Handy-Browser:** Handy und PC im gleichen WLAN? Windows-Firewall für private Netzwerke erlauben? Läuft die App am PC noch? Kamera-Erlaubnis für den Browser geben, wenn das Handy danach fragt. Über `http://…` im WLAN braucht der Live-Scanner HTTPS oder localhost – sonst **Foto scannen** nutzen.

**Die App erkennt die Darts falsch**
Licht von vorne, Kamera mittig und fest. **Neu ausrichten** erneut durchführen und prüfen, ob die Kamera verrutscht ist.

**Die App startet nicht**
`starten.bat` noch einmal starten und die Meldung lesen. Fehlt Python, zuerst Python installieren. Weitere Hinweise stehen in `fehler.log`.

**Die Exe meldet eine fehlende Oberfläche**
Die Exe mit `bauen.bat` neu bauen. Sie muss die Oberfläche enthalten.

## Datenschutz

- Kein Internet nötig. In Version 4.9 ist der Online-Modus noch nicht freigeschaltet; es gibt keine Server-Adresse in der Oberfläche. Keine Anmeldung, keine Cloud.
- Sobald der Server läuft, gehen online nur Raumcode, Name und Würfe an den fest in der App konfigurierten Server. Die Räume liegen dort im Speicher und werden gelöscht, wenn sie leer sind oder 6 Stunden nicht benutzt wurden.
- Das Kamerabild bleibt auf deinem Gerät bzw. im eigenen WLAN und wird nur für die Erkennung verarbeitet. Fotos vom Handy gehen nur an den PC, auf dem die App läuft.
- Die Kamera läuft nur, solange du den Live-Scanner offen hast; **Kamera aus** beendet sie.
- Die Android-App hat automatisches Cloud-Backup deaktiviert; eigene Backups exportierst du selbst. Die optionale Spracheingabe fragt vor dem Start nach der Mikrofon-Berechtigung und speichert keine Aufnahmen.
- Wer die Adresse im gleichen WLAN kennt, kann die App im Browser öffnen. Öffne die App deshalb nur in deinem eigenen WLAN.
