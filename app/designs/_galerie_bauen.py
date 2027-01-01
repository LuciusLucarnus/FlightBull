"""Baut die HTML-Galerie aller Design-Screenshots (app/designs/index.html).

Ein einziges Design: FlightBull (Schwarz / Weiß / Rot, ruhiges redaktionelles Design, Version 4.14).
"""
from html import escape
from pathlib import Path

import struct

HIER = Path(__file__).resolve().parent
DESIGN = "flightbull"

SEITEN = [
    ("start", "Startseite", "Startseite 4.18: Kopf mit Logo, FLIGHTBULL und „Dart Scorer · Version 4.18“; Hauptziel „Spiel starten“ mit vier Modus-Kacheln (X01, Cricket, Training, Gruppenspiele) ohne verschachtelte Icon-Kästen. Darunter „Weitere Modi“ als ruhige Liste mit „Online spielen“ (Beta), Fortschritt mit Serie und Tagesziel nebeneinander und Wochenliga als eigene Zeile, Tages-Checkout mit „Spielen →“ in eigener Zeile, Wochenziele mit Fortschrittsring und Serie sowie Trainings-Drills mit den persönlichen Bestwerten, der neue Wrapped-Einstieg („Dein Dart-Jahr in Zahlen“, 21 Spiele, Deutsch / English) und der dezente Live-Scanner-Link. Tab-Leiste in normaler Schreibweise bei 13 px."),
    ("logo", "Logo 3.3: Brand-Dateien", "Die gelieferten Originaldateien unverändert: App-Icon, Android-Foreground für das adaptive Icon, weißes Zeichen, Logo auf transparentem und auf dunklem Hintergrund – inklusive c2pa-Metadaten. Verwendet in App-Icon, Startbildschirm, Kopfzeile, Splash und Galerie."),
    ("daily", "Tages-Checkout: Übersicht", "Genau eine Aufgabe pro Tag und Stufe (leicht, mittel, schwer), aus dem Datum erzeugt – für alle gleich und ohne Server reproduzierbar. Mit Tages-Serie und Bestwert."),
    ("daily-aufgabe", "Tages-Checkout: Aufgabe", "Checkout aus realistischem Rest mit 2 oder 3 Darts: Dart-Eingabe über das Pad, Restanzeige, Stufenwahl und Erklärung, warum die Route funktioniert."),
    ("daily-training", "Tages-Checkout: Trainingsmodus", "Die Tagesaufgabe im Trainingsmodus mit offizieller Scheibe in Schwarz/Weiß/Rot, Wurfmarkierung und Umschalten zurück zur Eingabe."),
    ("daily-ergebnis", "Tages-Checkout: Ergebnis", "Gelöst oder nicht gelöst, beste gefundene Route, Erklärung der Route und Fortschritt der Tages-Serie."),
    ("auto-scoring", "Live-Scanner: Kamera einrichten", "Live-Scanner-Seite 4.14: nur noch der eine klare Weg – kurze Anleitung in drei Schritten (Kamera wählen, einmal „Neu ausrichten“ mit 20 oben, 6 rechts, 3 unten, 11 links und leerem Board, loslegen), „Live-Scanner starten“ als Hauptknopf und Foto-/Würfe-Scannen als Rückfallebene. Keine Server-Adresse, kein Python-Dienst, kein Kalibrierblatt."),
    ("live-scanner", "Live-Scanner: Dart erkannt", "Live-Scanner 4.8 auf dem Handy: Sind mehrere Kameras vorhanden, wählt man sie oben im Scanner mit Namen (hier ist die Rückkamera gewählt); die zuletzt gewählte Kamera wird gemerkt. Die Kamera läuft direkt in der App, das Bild bleibt auf dem Gerät und wird nicht gespeichert. Das große Live-Bild zeigt das Board mit Overlay, oben links das rote „Live“-Badge, darunter der letzte erkannte Dart (S20 · eingetragen) und die klare Statuszeile. Große Knöpfe: Pause, Neu ausrichten, Kamera aus; Handeingabe bleibt jederzeit möglich."),
    ("live-scanner-pruefen", "Live-Scanner: Bitte prüfen", "Live-Scanner 4.8 mit Kamera-Auswahl oben: Unsichere Treffer (nah an einer Feldgrenze, Clock oder instabile Feldzuordnung) werden nicht direkt eingetragen. Das Prüfpanel zeigt Dart und Punkte (S1 · 1 Punkt) mit „Verwerfen“ und „Eintragen“. Der Live-Streifen pausiert, bis entschieden ist; nichts wird ohne Bestätigung eingetragen."),
    ("live-scanner-ausrichten", "Live-Scanner: Neu ausrichten", "Live-Scanner 4.8: Einmal je Kameraposition ausrichten. Das Kamerabild friert ein, die Kamera bleibt an; die Kamera-Auswahl bleibt oben sichtbar. Vier Punkte antippen (20 oben, 6 rechts, 3 unten, 11 links), Kalibrierung speichern, danach das leere Board aufnehmen. Die gesetzten Marken sind nummeriert, der nächste Punkt wird in der Statuszeile genannt; die Einrichtung wird pro Kamera gespeichert."),
    ("handy-kamera", "Einstellungen am Handy: Kamera", "Kamera-Karte in den Handy-Einstellungen 4.14: nur noch der Live-Scanner mit kurzer Anleitung, „Live-Scanner starten“ als Hauptknopf und „Foto scannen“ als Rückfallebene. Das Bild bleibt auf dem Gerät, die Einrichtung wird je Kamera gespeichert; alte Kamera-Knöpfe und Server-Adressen sind entfernt."),
    ("kategorie-training", "Trainingsspiele", "121, Around the Clock, Bob's 27, Catch 40, Shanghai und der Aufwärm-Timer – allein, mit Bots oder Freunden."),
    ("kategorie-gruppe", "Gruppenspiele", "Elimination, Killer, Shanghai und X01 Teams – eigene Partyspiele für mehrere Spieler."),
    ("setup", "Spiel vorbereiten", "X01 mit Anna und Bot Mittel: kompaktere Spielerzeilen mit Avatar, Name, Wurfreihenfolge und großer Zahl rechts (501/BOT), einklappbarer Bot-Katalog („Anzeigen“), Regeln mit ruhigen weißen Schaltern (AN/AUS), Wurfbild-Aufzeichnung, Elo, Dart-Set, Geist-Leg und großem rotem Spiel-starten-Knopf. Bot-Box und unnötige Rahmen sind entfernt, die Innenabstände auf eine klare Skala gebracht; Handicap-Felder stehen auf dem Handy untereinander in voller Breite."),
    ("ghost-setup", "Geist-Leg im Setup", "Der beste Leg eines Spielers auf einem Modus und Dart-Set als Geist – im Setup auswählbar, mit Best-Leg, Darts und Average."),
    ("setup-handicap", "Spiel vorbereiten: Handicap & Wurfbild", "X01 mit Anna und Bot Mittel: Startrest 401 für Anna im Handicap-Block, Elo-Schalter springt auf Aus (ohne Elo), dazu Wurfbild-Aufzeichnung, Dart-Set, Geist-Leg und roter Start-Knopf."),
    ("setup-handicap-auto", "Spiel vorbereiten: Automatisches Handicap aus Elo", "X01 mit Anna und Ben: Die App rechnet aus dem Elo-Unterschied die Vorgabe und den Startrest sichtbar aus („Elo-Unterschied → Vorgabe“), mit Schalter zum Aus- und Einschalten; ohne Elo-Daten bleibt das Feld leer. Handicap-Spiele sind immer ohne Elo. Kopfzeile V 4.14."),
    ("erklaerung", "Erklärung: Trainingsspiele", "Erklärungsfenster als Bottom-Sheet von unten: Griff oben (48 px hoch, volle Breite), abgerundete Oberkante, maximal 88 % der Höhe, innen scrollbar und mit Safe-Area unten – der Inhalt startet immer ganz oben (kein abgeschnittener Titel mehr), Schließen geht über den ruhigen Sekundärknopf, den X-Knopf oben rechts (48 × 48 px), den Griff oben, die Zurück-Taste oder Tippen daneben."),
    ("spiel-x01", "Spiel: 501/301", "Spiel 4.14 im alten dunklen Schwarz/Weiß/Rot-Design, kompakt ohne Scrollen: Kopf mit 501/301, Lokal-Status und vier Icon-Knöpfen (Mini, Große Anzeige, Einstellungen, Mehr); flache Spielerleiste mit „am Zug“ in Rot, Rest und Legs; Aufnahme mit Finish-Zeile, Dart-Fächern und Korrektur-Stift; 4-spaltiges Eingaberaster mit 48-px-Tasten (1–20, Zurück, 0, 25, 50) und DOPPEL/DREIFACH; Tab-Leiste unten. Kein Teal, kein Papierweiß."),
    ("checkout-persoenlich", "Spiel: Persönlicher Checkout", "Finishtipp aus den eigenen Doppel-Stats: Bei 56 Punkten schlägt FlightBull statt D20 D8 den persönlichen Weg D16 D12 vor – mit der Trefferquote des bevorzugten Doppels („Dein Weg · D12 1/1 · 100,0 %“). Fällt kein eigener Weg besser aus, bleibt der Standardweg."),
    ("ghost-spiel", "Geist-Leg im Spiel", "Der Geist läuft parallel mit: nach jedem Dart zeigt das Panel Geist-Rest, eigenen Rest, Vorsprung oder Rückstand und den letzten Geist-Dart."),
    ("sprache", "Sprach-Eingabe im Mehr-Blatt", "Sprach-Eingabe 4.14 über das Mehr-Blatt im Spiel: Ansage-Knopf, Sprachwahl DE/EN und Hinweis; das kompakte Spiel bleibt im alten dunklen Design darunter erhalten."),
    ("spiel-cricket", "Spiel: Cricket", "Cricket 4.14 kompakt im alten Design: Marken, Punkte, Zielzahl, Wurfeingabe und Tabellen im Mehr-Blatt."),
    ("cricket-variante", "Cricket-Variante", "Standard oder Cut Throat wählen – mit Erklärung und im eigenen Design."),
    ("spiel-cutthroat", "Spiel: Cricket · Cut Throat", "Strafpunkte statt Punkte: Treffer auf offene Gegnerfelder, die wenigsten Punkte gewinnen. Kompakte 4.14-Ansicht im alten Schwarz/Weiß/Rot-Design."),
    ("spiel-clock", "Spiel: Around the Clock", "Aktuelles Ziel markiert, Wurfeingabe, Fortschritt beider Spieler. Kompakte 4.14-Ansicht im alten Schwarz/Weiß/Rot-Design."),
    ("spiel-doppel", "Spiel: Doppel-Training", "Nur Doppel zählen: D1 bis D20, am Ende D-Bull – 25 ist gesperrt. Kompakte 4.14-Ansicht im alten Schwarz/Weiß/Rot-Design."),
    ("setup-121", "Spiel vorbereiten: 121", "Checkout-Training mit 9 Darts, 10 Versuchen, der Wahl „Zurückfallen“ oder „Bleiben“ und Wurfbild-Aufzeichnung."),
    ("spiel-121", "Spiel: 121", "Aktuelles Ziel, Bestes und Versuch, Finish-Vorschlag und Fortschritt aller Spieler. Kompakte 4.14-Ansicht im alten Schwarz/Weiß/Rot-Design."),
    ("spiel-bobs27", "Spiel: Bob's 27", "D1 bis D20 und Bull: aktuelles Doppel, Punkte und Fortschritt. Kompakte 4.14-Ansicht im alten Schwarz/Weiß/Rot-Design."),
    ("spiel-catch40", "Spiel: Catch 40", "Checkouts 61 bis 100 mit Double-Out, Punkten und Fortschritt. Kompakte 4.14-Ansicht im alten Schwarz/Weiß/Rot-Design."),
    ("spiel-shanghai", "Spiel: Shanghai", "20 Runden, ein markiertes Ziel pro Runde und Fortschritt. Kompakte 4.14-Ansicht im alten Schwarz/Weiß/Rot-Design."),
    ("spiel-killer", "Spiel: Killer", "Eigene Zahl, Killer-Status, Leben der Spieler und Wurfeingabe. Kompakte 4.14-Ansicht im alten Schwarz/Weiß/Rot-Design."),
    ("spiel-elimination", "Spiel: Elimination", "501 für 3 bis 8 Spieler: Reststände im Blick, um Gegner zurückzuwerfen. Kompakte 4.14-Ansicht im alten Schwarz/Weiß/Rot-Design."),
    ("spiel-teams", "Spiel: X01 Teams", "Zwei Teams mit geteiltem Punktestand, Legs und wer gerade wirft. Kompakte 4.14-Ansicht im alten Schwarz/Weiß/Rot-Design."),
    ("einstellungen-spiel", "Spiel: Einstellungen", "Zahnrad im Spiel (4.14): Elo-Schalter, Board, Spielerbilder, Wurfbild erfassen, Kamera-Hilfe, Caller, Zuschauer-Anzeige mit Link und QR-Code, Regeln, Fortsetzen oder Beenden im alten dunklen Design."),
    ("sieg", "Spielende", "Sieg-Modal 4.14 im alten dunklen Design: Gewinner, Elo-Vorschau oder „ohne Elo“, Revanche-Knopf für gleiche Spieler und Einstellungen sowie neue Zahlen."),
    ("ergebnis-teilen", "Spielende: Teilen-Knopf", "Sieg-Modal mit „Teilen“-Knopf am Spielende (auch am Leg-Ende und nach Abbruch): erzeugt die Ergebnis-Karte als PNG für das Teilen-Menü des Android-Geräts oder die Bild-Vorschau."),
    ("ergebnis-karte-vorschau", "Ergebnis-Karte: Teilen als Bild", "Fallback ohne Web Share: Die erzeugte PNG-Karte (1080 × 1080) wird in der App als Bild angezeigt und lässt sich speichern, kopieren oder über „Zurück“ wieder zum Ergebnis führen – hier mit Handicap-Hinweis, Avg, Checkout-Quote, bester Aufnahme und besten Darts."),
    ("ergebnis-karte-sieg", "Ergebnis-Karte: Sieg mit Handicap", "Die teilbare PNG-Karte im Schwarz/Weiß/Rot-Stil mit FlightBull-Schrift: Spieler, Ergebnis, Avg, Checkout-Quote, beste Aufnahme, beste Darts, Modus, Datum und Elo-Handicap-Vorgabe."),
    ("ergebnis-karte-abbruch", "Ergebnis-Karte: Abbruch", "Auch ein abgebrochenes Spiel lässt sich als Karte teilen: Stand, Rest, Statistik und „Abgebrochen“ – ohne dass das Spiel im Verlauf landet."),
    ("zugende", "Zug-Ende", "Zug-Ende 4.6: dunkles Vollbild statt roter Fläche – oben der Spielstand-Kopf, in der Mitte die Summe des Zuges riesig in Weiß mit rotem „GEWORFEN“-Label, unten der helle WEITER-Balken mit rotem 4-Sekunden-Ring, der von selbst zum nächsten Spieler wechselt. Rot bleibt sparsamer Akzent unter 10 %."),
    ("zugende-bust", "Zug-Ende: Bust", "Bust 4.6: „BUST“ groß in Weiß auf Dunkel, darunter der Grund („Überworfen“ oder „Kein Double“) in hellem Rot und die geworfene Summe klein – die Eingabe ist gesperrt, der helle WEITER-Balken springt sofort zum nächsten Spieler."),
    ("zugende-daily", "Tages-Checkout: Zug-Ende gelöst", "Gelöst in Weiß auf Schwarz: „GELÖST“ mit Grund, Darts und geworfener Summe in der Zug-Ende-Anzeige von Tages-Checkout; danach sind die Felder leer und Ergebnis, Route und Erklärung erscheinen wie bisher."),
    ("zugende-daily-nicht", "Tages-Checkout: Zug-Ende nicht gelöst", "Nicht gelöst auf Dunkel mit rotem Label: „NICHT GELÖST“ mit Grund, Darts und geworfener Summe; die Aufgabe bleibt bestehen und die Erklärung zur Route steht danach wie bisher bereit."),
    ("ghost-ergebnis", "Geist-Leg: Ergebnis", "„Geist geschlagen“ oder um wie viele Darts verloren – mit Vergleich pro Aufnahme: Geist-Aufnahme, Rest, eigene Aufnahme, eigener Rest und Differenz."),
    ("mini-ansicht", "Mini-Ansicht", "Kleines dunkles Panel 4.14 mit dem letzten Stand des laufenden Spiels – bleibt beim Reiterwechsel sichtbar und lässt sich kopieren oder teilen; 48-px-Schließen-Knopf."),
    ("weiter-spielen", "Weiterspielen: Hinweis nach Neuladen", "Startseite nach einem Neuladen mitten im Leg: Die Karte „Weiterspielen“ steht oben mit Modus (501 · Single-In · Double-Out · Handicap · ohne Elo), Am Zug, letzten Würfen, Handicap (Elo-Unterschied 10 → Vorgabe 5, Start 496 für Bot Mittel), Rest, Legs und Statistik beider Spieler – mit „Weiterspielen“ (stellt alles wieder her) und „Verwerfen“. Kopfzeile V 4.14."),
    ("weiter-online", "Weiterspielen: Online-Spiel", "Online-Spiel im Raum JJSXR nach dem Neuladen: Der Hinweis erscheint nur, solange der Raum auf dem Server noch existiert – mit rotem Badge „Online · JJSXR“, Spielern, Rest, Darts und „Weiterspielen“ (tritt dem Raum wieder bei) oder „Verwerfen“. Kopfzeile V 4.14."),
    ("weiter-online-weg", "Weiterspielen: Online-Raum beendet", "Der Raum existiert nicht mehr: klarer roter Hinweis „Der Online-Raum XY447 existiert nicht mehr. Du kannst das Spiel lokal weiterspielen oder verwerfen.“ – mit „Lokal weiterspielen“ und „Verwerfen“; kein automatisches Weiterspielen gegen einen toten Raum. Kopfzeile V 4.14."),
    ("aufwaermen", "Aufwärm-Timer", "Kurze Routine mit 20 Darts auf die 20, Doppel- und Bull-Training, Countdown, Trefferquote und kleinem Bericht am Ende."),
    ("grossanzeige", "Große Anzeige", "Vollbild-Modus mit sehr großen Zahlen für Rest und letzte Aufnahme – lesbar aus 2 Metern. Ein Tipp schließt die Anzeige."),
    ("korrektur", "Aufnahme korrigieren", "Aufnahme korrigieren 4.14 im alten dunklen Design: falsch eingegebene Aufnahme in kompakter Liste (48-px-Zeilen) auswählen und mit dem Ziffernblock neu eingeben – ohne das Leg neu zu starten."),
    ("turnier-neu", "Turnier: Neues Turnier", "K.O., Doppel-K.O. oder Jeder gegen jeden, Spielform, Elo-Schalter, Spieler und Bots – mit Turnier-Code laden und Team-Generator."),
    ("turnier", "Turnier: Turnierbaum", "Halbfinale, Finale und Ergebnisse – mit Turnier teilen und Teams mischen."),
    ("turnier-doppelko", "Turnier: Doppel-K.O.", "Gewinnerrunde, Verliererrunde und großes Finale mit Entscheidungsspiel."),
    ("team-generator", "Team-Generator", "Teams fair per Zufall oder nach Elo-Stärke mischen – mit Elo-Summe, Durchschnitt und Differenz."),
    ("turnier-teilen", "Turnier teilen", "Turnierstand als Link oder Code teilen – Mitspieler sehen den Stand auf ihrem Gerät, ganz ohne Server."),
    ("online-start", "Online: Start", "Online-Seite 4.14: ruhiger Hinweis „Server noch nicht online“ mit dem Satz, dass Online-Spiele kommen, sobald der Server läuft, und Offline-Spielen normal weitergeht. Kein Server-Adressfeld und keine Server-Zeile mehr; Name, Raum erstellen, Beitreten und Live-Lobby sind deaktiviert. Die Online-Logik bleibt für den späteren Server erhalten."),
    ("botkarten", "Bots: Kartensammlung", "Spielerkarten für alle 27 Bots in ruhiger Liste: 12 Profi-Bots (Luke Littler 96, Luke Humphries 94 …), 12 Hausmarken und 3 Trainings-Bots, Fortschritt 5/27 und Filter als 2×2-Raster ohne abgeschnittene Chips. Gesperrte Karten sind kompakt (ohne leere Werte), freigespielte zeigen ihre Werte; Rot nur als Akzent auf freien Karten."),
    ("botkarte", "Bots: Spielerkarte groß", "Großansicht der Karte von Luke Littler: Rating 96, Profi #1, England · The Nuke, sechs Werte (Average 101,0 · 180-Rate 0,445/Leg · Checkout-Quote 43,9 % · Highest Turn 180 · Doppel-Quote 67 % · Konstanz 87), Elo 1880 und Quelle OcheData 2025/2026. Eine Karte wird frei, wenn man den Bot in einem Leg schlägt."),
    ("online-lobby", "Online: Wartebereich", "Raumcode mit Kopier-Knopf, Spielerliste, Handicap für X01 (Startrest und Extra-Darts, automatisch ohne Elo), Online-Liga und Spielstart durch den Gastgeber."),
    ("online-liga", "Online-Liga", "Saison-Tabelle im Online-Raum über mehrere Abende – Punkte pro Spiel, Spiele und Legs, synchronisiert über den Server-Raum (Online ist bis zum Start des Servers deaktiviert)."),
    ("online-pause", "Online: Pause & Wiederverbindung", "Verbindungsabbruch im Online-Spiel: Ist ein Spieler länger als 6 Sekunden offline, pausiert das Spiel für alle („Anna ist offline“), die Eingabe ist gesperrt und der Spielstand bleibt erhalten. Kommt die Verbindung zurück, geht es automatisch weiter; ein eigener Wurf wird vorgemerkt und nach dem Wiederverbinden automatisch gesendet."),
    ("live-host", "Live-Lobby: Host-Bildschirm", "Großer Host-Bildschirm für Laptop oder TV: 6-stelliger Lobby-Code, beigetretene Spieler, Frage mit Countdown, vier Antworten mit Verteilung, Rangliste nach jeder Runde und Knopf für die nächste Frage (Online ist bis zum Start des Servers deaktiviert)."),
    ("live-spieler", "Live-Lobby: Spieler am Handy", "Spieler-Ansicht auf 390 px: Frage mit vier großen Antwortflächen, Countdown, nach der Auflösung richtig/falsch mit Punkten (100 plus Speed-Bonus) und die Rangliste."),
    ("verlauf", "Gespielte Spiele", "Alle abgeschlossenen Spiele mit Datum, Modus, Spielern, Ergebnissen und Average – Filter in zwei Spalten plus vollem Ergebnis-Feld (nichts abgeschnitten), jedes Spiel als ruhige Karte mit Gewinnerzeile und dezentem „Replay öffnen →“ statt roter Buttons auf jeder Karte."),
    ("replay", "Replay: Gespieltes Spiel", "Ein Spiel Wurf für Wurf durchgehen: Scheibe in offiziellen Board-Farben mit Treffer, Restscore danach, Running Average, Liste aller Aufnahmen, Anfang/Ende, Vor/Zurück, Slider und Autoplay-Tempo. Profi- und benannte Bots sind als Gegner markiert."),
    ("verlauf-detail", "Verlauf: Details", "Zahlen, Elo-Veränderung und Löschen."),
    ("statistik", "Statistik", "Statistik, Teil 1 (geteilt, damit jedes Bild unter dem 8192-px-Limit bleibt): Kopf mit Titel und Match-Info, vier Kennzahl-Kacheln (3-Dart-Average, First-9-Average, Doppel-Quote, Beste Aufnahme – jeweils gegen den häufigsten Gegner), Wurfbild-Verteilung in offiziellen Boardfarben, Leg-Verlauf (weiße und rote Linie auf dunklem Raster) und Elo-Rangliste mit Ligen."),
    ("elo-verlauf", "Statistik: Elo-Verlauf pro Spieler", "Liniendiagramm des Elo-Verlaufs der letzten Spiele in Weiß/Rot auf dunklem Gitter (Stil wie das X01-Fortschrittsdiagramm): aktueller Wert 1210, bester Wert 1219 und Änderung der letzten 10 Spiele +10, dazu Spieler-Chips (Anna, David, Ben, Clara), Startwert 1200 und Hinweis „Spiele ohne Elo zählen nicht“. Kopfzeile V 4.14, auf 390 px lesbar."),
    ("elo-verlauf-ein-spiel", "Statistik: Elo-Verlauf mit einem Spiel", "Bei nur einem gewerteten Spiel erscheint statt eines leeren Diagramms der sinnvolle Hinweis „Erst ein gewertetes Spiel – der Elo-Verlauf erscheint ab dem zweiten Spiel.“ – mit aktuellem Wert 1220, Bestwert und Änderung der letzten Spiele. Kopfzeile V 4.14."),
    ("formkurve", "Statistik: Formkurve", "Statistik: Formkurve 4.14 – Liniendiagramm des rollierenden 3-Dart-Schnitts der letzten 10 Legs in Weiß/Rot auf dunklem Gitter (Stil wie der Elo-Verlauf): Ø 54,7, Spieler-Chips (Anna, Ben, Clara, David) und Hinweis „Letzte 10 von 12 Legs mit Average“. Kopfzeile V 4.14, auf 390 px lesbar."),
    ("statistik-details", "Statistik: Details", "Statistik, Teil 2 (seitenweise statt einer zu hohen Seite): Head-to-Head, Rekorde mit ruhigen Delta-Chips, Wurf-Statistik, erweiterte Statistik, Jahresrückblick und Statistik pro Dart-Set. Seit 4.1: breite Tabellen (ab 6 Spalten) werden auf dem Handy zu lesbaren Karten mit Zeilenbezeichnung statt rechts abgeschnitten zu wirken; Kennzahlen und Vergleich sind größer (nichts unter 13 px), KPI-Karten ruhiger, „Spiele im Filter“ zeigt das Datum vollständig."),
    ("head-to-head", "Statistik: Head-to-Head", "Direkte Bilanz gegen Freunde und Lieblingsgegner aus den gespeicherten 1-gegen-1-Spielen: Siege, Niederlagen, Siegquote, Average beider Seiten, bestes Leg (Darts und Average) und die letzten direkten Spiele – mit Gegner-Chips (hier Anna gegen Ben, Clara, Bots, Ida Eisern und Luke Littler; ausgewählt: Bot Mittel 0:2)."),
    ("rekorde", "Statistik: Rekorde", "Persönliche Bestleistungen: bester Leg (9 Darts), bester 3-Dart-Average, bester Average eines Legs, meiste 180er, beste Doppelquote, längster Checkout und meistgespielte Aufnahme – mit Datum, Delta zum alten Wert („2 Darts besser als vorher“), Verlauf der letzten Werte, Bestenliste pro Modus und Teilen-Knopf."),
    ("rekord-feier", "Neuer Rekord: Feier-Hinweis", "Nach dem Spielende feiert ein eigener Hinweis neue Bestwerte mit Delta und Spieler – hier der neue Rekord für den längsten Checkout."),
    ("wrapped", "Jahresrückblick: Folien", "Wrapped 4.18 als Vollbild-Folienshow mit bis zu 9 Folien: Legs, Average, Bestleistung, meistgespielter Modus, längste Serie, Lieblings-Doppel, Trefferquote, bester Monat und Jahresmotto – auf Deutsch oder Englisch (DE/EN oben rechts), ab dem ersten Spiel des Jahres über die Startseite erreichbar."),
    ("wrapped-average", "Jahresrückblick: Average", "Folie 2 von 9 auf Deutsch: großer 3-Dart-Average (52,9 Ø) mit bester Aufnahme (180). Rechts oben der DE/EN-Umschalter, unten Fortschritt und Zurück/Weiter."),
    ("wrapped-motto", "Jahresrückblick: Jahresmotto", "Letzte Folie in Rot (#E63E4A) mit dem Jahresmotto (hier „Konstanz schlägt Glück.“) in Weiß, darunter die Jahreszahlen – danach teilen als Bild. Kopf und Leiste in #17181C, Text #F4F5F7."),
    ("wrapped-teilen", "Jahresrückblick: Teilen als Bild", "Vorschau-Modal nach „Als Bild teilen“, wenn das Gerät keinen System-Teilen-Dialog für Dateien hat: die Karte (1080 × 1350) als Bild, darunter „Bild speichern“ und „Schließen“. Mit System-Teilen geht stattdessen flightbull-jahresrueckblick-<jahr>.png direkt an die Teilen-Auswahl."),
    ("wrapped-karte", "Jahresrückblick: Geteilte Karte (1080 × 1350)", "Die fertige Wrapped-Karte als PNG in Originalgröße 1080 × 1350: dunkler Grund #17181C, Raster, roter Balken, große Jahreszahl 2026, alle 9 Folien mit Werten und Jahresmotto, Fußzeile „FlightBull · Dart Scorer“. Wird über „Als Bild teilen“ erzeugt und über den System-Teilen-Dialog oder als Datei gespeichert."),
    ("statistik-erweitert", "Statistik: Erweitert", "Filter nach Spieler, Dart-Set, Modus, Zeitraum und Gegner: 3-Dart- und First-9-Average, Checkout-Quote, 180er und 140+, bester Leg, beste Aufnahme, Darts pro Leg, Bust-Rate, Tendenz über 5 und 20 Spiele, Vergleich zum eigenen Schnitt, Doppel-Quote pro Doppel, Trefferquote pro Zahl und Übersicht gestern / diese Woche / diesen Monat."),
    ("wurfbild", "Statistik: Wurfbild-Verteilung", "Dartboard-Verteilung in offiziellen Boardfarben: Segmente und Ringe je nach Trefferzahl heller, weiße Zahlen am Außenring, Legende mit Bull-Anteil, Trefferquote je Zahl, Stärken und Schwächen – aus X01- und Trainingsspielen."),
    ("leg-verlauf", "Statistik: Leg-Verlauf", "Average-Kurve in Weiß und Rot und Liste aller Legs mit Würfen, Average, Checkout-Quote und Dauer – zeigt, ob man am Matchende nachlässt."),
    ("coach", "Coach: Lektionen in Stufen", "Coach 4.18: Trainingsplan aus eigenen Stats, Fortschritt mit „5 frei · 10 mit Pro“ und Knopf „Pro freischalten“, darunter 15 eigene Lektionen in 5 Stufen mit „Frei“- und „Pro“-Kennzeichnung (die fünf Grundlagen-Lektionen sind frei, alle weiteren mit Pro). Alles offline, ehrlicher Hinweis auf lokales Pro ohne Zahlung."),
    ("trainingsplan", "Coach: Trainingsplan aus Stats", "Plan aus den eigenen Statistiken: schwache Doppel (D3 · D7 · D8, 0 von 16), schwache Zahlen (2 und 4, je 0 Treffer), Checkout-Quote (13,2 %) und 3-Dart-Average (54,2) – mit konkreter Übung, Startknopf für den passenden Modus, Erledigt-Haken und Fortschritt 0/4 pro Woche."),
    ("coach-lektion", "Coach: Lektion", "Kurzer Lektionstext mit Tipp und direkt startbarer Übung – hier „Stand und Wurf“."),
    ("coach-uebung", "Coach: Übung läuft", "Übung mit Dart-für-Dart-Zähler, Treffer/Kein Treffer, Zurück und Zielwert."),
    ("coach-ergebnis", "Coach: Ergebnis", "Auswertung der Übung mit Quote, Treffern, Bestehen und Speichern des Fortschritts."),
    ("coach-paywall", "Coach: Pro-Schranke", "Pro-Schranke 4.18: „Alle Lektionen freischalten“, Liste was Pro öffnet (10 zusätzliche Lektionen in fünf Stufen), ehrlicher Hinweis (keine Zahlung eingebaut, Pro lokal zum Testen) und roter Knopf „Pro lokal freischalten“ mit „kein Echtgeld · keine Zahlung“."),
    ("coach-pro", "Coach: Pro lokal freigeschaltet", "Alle 15 Lektionen freigeschaltet, Pro-Kennzeichen auf dem Gerät gespeichert."),
    ("ich", "Ich: Design, Dart-Sets & Abzeichen", "Einstellungen 4.14: Ein Design (FlightBull), Ton-Schalter standardmäßig Aus, Live-Scanner als einziger Kamera-Weg mit „Live-Scanner starten“ und Foto-/Würfe-Scannen, „Am Handy spielen (optional)“ unverändert, eigene und geliehene Dart-Sets, Sitzungs-Abzeichen, Zuschauer-Anzeige, Profilkarte für den aktiven Spieler (Name ändern, Pro-Schalter, Zurücksetzen mit Bestätigung), Backup, Daten und Über (Version 4.14)."),
    ("ton", "Einstellungen: Ton für 180 und bestes Leg", "Optionaler Ton für eine 180 und ein neues bestes Leg mit Schalter in den Einstellungen – standardmäßig AUS. Eingeschaltet ertönt bei einer 180 ein kurzer Dreiklang und beim neuen besten Leg eine aufsteigende Tonfolge."),
    ("zuschauer-link", "Zuschauer-Anzeige: Link & QR-Code", "Zuschauer-Link für TV oder Laptop mit QR-Code in den Einstellungen (und im Zahnrad-Menü im Spiel): Der Link zeigt das laufende Spiel nur an, ohne Eingabe, über den lokalen Server auf Port 3012 – im gleichen WLAN auch ohne Internet."),
    ("zuschauer-tv", "Zuschauer-Anzeige auf dem TV", "Große Zuschauer-Anzeige (1280 × 800, hier auf Galeriebreite verkleinert): Live-Status, Modus, Leg 2 von 3, große Rest-Karten mit aktivem Spieler, Leg-Punkte, letzte Aufnahme mit 180!-Markierung – nur lesen, aktualisiert sich jede Sekunde automatisch."),
    ("backup", "Backup: Alle Daten exportieren", "Backup-Dialog: alle Daten (Spieler, Spiele, Statistiken, Fortschritt, Einstellungen, laufendes Spiel) als JSON-Datei speichern oder als Text kopieren; auf einem anderen Gerät über „Backup importieren“ per Datei oder Einfügen mit Bestätigung wieder einlesen."),
    ("tagesziel", "Serie, Tagesziel & Wochenliga", "Serie, einstellbares Tagesziel (Darts, Legs, Lektionen, Aufgaben) mit Fortschritt und Knopf zur Wochenliga."),
    ("wochenliga", "Wochenliga", "Wochenliga als Bottom-Sheet von unten mit Griff (48 px) und sicherem Schließen-Knopf (48 × 48 px): Stufen Bronze, Silber, Gold, Platin und Elite, Punkte aus Legs, Trainingsdarts, Aufgaben und 180ern, Freunde aus der Online-Liga oder Bots auf eigener Stufe, Auf- und Abstieg am Wochenende."),
    ("wochenziele", "Wochenziele", "Wochenziele 4.14 auf der Startseite: eigenes Ziel pro Woche (3 Legs 501, 20 Minuten Doppeltraining oder 10 Drills) mit Fortschrittsring (hier 10/10), Serie in Wochen und klarem Abschluss-Hinweis „Wochenziel geschafft!“ – hier 10 Drills in KW 52, Serie 2 Wochen in Folge."),
    ("drills", "Trainings-Drills", "Trainings-Drills 4.14: Around the Clock, Bob's 27 und Doppel-Leiter als eigene Karten mit Fortschritt, gespeichertem persönlichem Bestwert und letztem Lauf (24 Darts, 300 Punkte, 420 Punkte) sowie „Starten →“ für jeden Drill."),
    ("drill-bobs", "Drill: Bob's 27", "Drill Bob's 27 4.14 im Spiel: Ziel D2 mit letztem Dart, Fortschritt 1/20, Summe 41, Bestwert 300 Punkte; D1 dreimal getroffen, D2 zweimal – Treffer aufs Doppel zählen +2N, jeder Fehlwurf −N. Eigene 5-spaltige Eingabe mit Einfach/Doppel/Dreifach, Zurück und Daneben, ohne Scrollen."),
    ("drill-ergebnis", "Drill: Neuer Rekord", "Drill-Ergebnis 4.14: Around the Clock in 20 Darts – „Neuer Rekord“-Banner, 4 Darts weniger als vorher, Fortschritt 20/20, Summe 210, 20 Darts, Zeit 2:32 min, gespeicherter Bestwert und „Nochmal“."),
]


BREIT = {"logo"}


def bild_masse(seite: str):
    datei = HIER / DESIGN / (seite + ".png")
    with open(datei, "rb") as f:
        kopf = f.read(24)
    return struct.unpack(">II", kopf[16:24])


def main() -> None:
    seiten_anzahl = len(SEITEN)
    teile = []
    for key, titel, text in SEITEN:
        bw, bh = bild_masse(key)
        breit = ' data-breit="1"' if key in BREIT else ''
        teile.append(
            f'<button type="button" class="seite" data-page="{key}"{breit} '
            f'data-titel="{escape(titel)}" data-text="{escape(text)}" '
            f'aria-label="{escape(titel)} vergrößern">'
            f'<img src="{DESIGN}/{key}.png" width="{bw}" height="{bh}" loading="lazy" alt="{escape(titel)} – FlightBull">'
            f'<span class="seite-text"><strong>{escape(titel)}</strong><small>{escape(text)}</small></span>'
            f'</button>'
        )

    w, h = bild_masse("start")
    html = f"""<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FlightBull · Design-Galerie</title>
<style>
  @font-face {{ font-family: "Barlow Condensed"; src: url("../fonts/barlow-condensed-600.woff2") format("woff2"); font-weight: 600; font-style: normal; font-display: swap; }}
  @font-face {{ font-family: "Barlow Condensed"; src: url("../fonts/barlow-condensed-700.woff2") format("woff2"); font-weight: 700; font-style: normal; font-display: swap; }}
  @font-face {{ font-family: "Barlow Condensed"; src: url("../fonts/barlow-condensed-800.woff2") format("woff2"); font-weight: 800; font-style: normal; font-display: swap; }}
  :root {{
    --bg: #08090a; --karte: #101113; --karte2: #141518; --text: #f4f5f7; --leise: #a8aab0; --leiser: #8d8f96;
    --linie: #26272b; --linie2: #34363b; --rot: #e63e4a;
    --cond: "Barlow Condensed", "Arial Narrow", "Liberation Sans Narrow", "DejaVu Sans Condensed", sans-serif-condensed, Impact, sans-serif;
    --body: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  }}
  * {{ box-sizing: border-box; }}
  html {{ scroll-behavior: smooth; }}
  body {{ margin: 0; color: var(--text); font-family: var(--body); line-height: 1.45;
    background-color: var(--bg);
    background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);
    background-size: 28px 28px; }}
  button {{ font: inherit; color: inherit; cursor: pointer; }}
  .wrap {{ width: min(1340px, 100% - 36px); margin: 0 auto; }}
  header.top {{ border-bottom: 1px solid var(--linie); padding: 26px 0 28px; background: rgba(8,9,10,.92); }}
  .top-in {{ display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }}
  .marke {{ width: 58px; height: 58px; display: grid; place-items: center; border: 1px solid var(--linie2); background: var(--karte); padding: 5px; }}
  .marke img {{ width: 100%; height: 100%; object-fit: contain; display: block; }}
  .top h1 {{ margin: 0; font-family: var(--cond); font-size: clamp(28px, 4vw, 44px); font-weight: 800; letter-spacing: .04em; text-transform: uppercase; line-height: .95; }}
  .top .unter {{ margin: 5px 0 0; color: var(--leise); font-family: var(--cond); font-size: 15px; letter-spacing: .04em; }}
  .top .meta {{ margin-left: auto; display: flex; gap: 8px; flex-wrap: wrap; }}
  .pill {{ padding: 6px 10px; border: 1px solid var(--linie2); background: var(--karte); font-family: var(--cond); font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: var(--leise); white-space: nowrap; }}
  section {{ padding: 28px 0 6px; }}
  .abschnitt-kopf {{ display: flex; align-items: baseline; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin-bottom: 14px; }}
  .abschnitt-kopf h2 {{ margin: 0; font-family: var(--cond); font-size: 26px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; }}
  .abschnitt-kopf p {{ margin: 0; color: var(--leise); font-family: var(--cond); font-size: 14px; }}
  .uebersicht {{ display: grid; grid-template-columns: minmax(0, 420px); gap: 14px; }}
  .karte {{ display: flex; align-items: center; gap: 14px; text-align: left; padding: 10px; border: 1px solid var(--linie2); background: var(--karte); }}
  .karte-bild {{ flex: 0 0 78px; width: 78px; height: 98px; overflow: hidden; background: #08090a; border: 1px solid var(--linie); }}
  .karte-bild img {{ width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }}
  .karte-text strong {{ display: block; font-family: var(--cond); font-size: 22px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; }}
  .karte-text small {{ display: block; color: var(--leise); font-family: var(--cond); font-size: 13px; margin-top: 2px; }}
  .tabs-wrap {{ position: sticky; top: 0; z-index: 5; background: rgba(8,9,10,.94); border-top: 1px solid var(--linie); border-bottom: 1px solid var(--linie); margin: 22px 0 0; padding: 10px 0; }}
  .tabs {{ display: flex; gap: 8px; overflow-x: auto; }}
  .tab {{ display: inline-flex; align-items: center; gap: 8px; padding: 8px 12px; border: 1px solid var(--linie2); background: var(--karte); font-family: var(--cond); font-size: 14px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; white-space: nowrap; color: var(--text); }}
  .tab em {{ font-style: normal; font-weight: 600; color: var(--leise); }}
  .tab-punkt {{ width: 12px; height: 12px; background: var(--rot); display: inline-block; }}
  .panel {{ padding-top: 22px; }}
  .panel-kopf {{ display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 18px; flex-wrap: wrap; }}
  .panel-kopf .ueber {{ margin: 0 0 2px; font-family: var(--cond); font-size: 11px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; color: var(--leiser); }}
  .panel-kopf h2 {{ margin: 0; font-family: var(--cond); font-size: clamp(28px, 4vw, 44px); font-weight: 800; letter-spacing: .04em; text-transform: uppercase; line-height: .95; }}
  .panel-kopf h2 span {{ font-weight: 600; color: var(--leise); }}
  .panel-text {{ margin: 8px 0 0; color: var(--leise); font-family: var(--cond); font-size: 15px; max-width: 820px; }}
  .panel-swatches {{ display: inline-flex; gap: 6px; padding-top: 6px; }}
  .panel-swatches i {{ width: 24px; height: 24px; border: 1px solid var(--linie2); display: block; }}
  .seiten {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; align-items: start; }}
  .seite {{ display: block; width: 100%; margin: 0; padding: 0; text-align: left; border: 1px solid var(--linie); background: var(--karte); overflow: hidden; transition: border-color .15s ease, transform .15s ease; }}
  .seite:hover {{ transform: translateY(-2px); border-color: var(--linie2); }}
  .seite img {{ display: block; width: 100%; height: auto; max-height: 560px; object-fit: cover; object-position: top; background: #08090a; }}
  .seite-text {{ display: block; padding: 11px 13px 13px; border-top: 1px solid var(--linie); }}
  .seite-text strong {{ display: block; font-family: var(--cond); font-size: 17px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; }}
  .seite-text small {{ display: block; margin-top: 3px; color: var(--leise); font-family: var(--cond); font-size: 13px; line-height: 1.35; }}
  footer {{ padding: 26px 0 46px; color: var(--leiser); font-family: var(--cond); font-size: 13px; border-top: 1px solid var(--linie); margin-top: 28px; }}
  footer code {{ background: var(--karte2); border: 1px solid var(--linie); padding: 1px 5px; font-size: 12px; color: var(--text); }}
  .lb {{ position: fixed; inset: 0; z-index: 50; display: none; background: rgba(0,0,0,.9); }}
  .lb.offen {{ display: block; }}
  .lb-innen {{ height: 100%; overflow: auto; padding: 62px 58px 30px; display: flex; justify-content: center; align-items: flex-start; }}
  .lb-karte {{ background: var(--karte); color: var(--text); border: 1px solid var(--linie2); padding: 12px 12px 14px; max-width: 100%; }}
  .lb-karte img {{ display: block; width: min(488px, 100%); height: auto; background: #000; border: 1px solid var(--linie); }}
  .lb-karte img.breit {{ width: min(976px, 100%); }}
  .lb-text {{ padding: 10px 2px 0; max-width: 488px; }}
  .lb-text.breit {{ max-width: 976px; }}
  .lb-text strong {{ display: block; font-family: var(--cond); font-size: 20px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; }}
  .lb-text small {{ display: block; margin-top: 3px; color: var(--leise); font-family: var(--cond); font-size: 14px; line-height: 1.35; }}
  .lb-zaehler {{ color: var(--leiser); font-family: var(--cond); font-size: 12px; letter-spacing: .12em; text-transform: uppercase; margin-top: 8px; display: block; }}
  .lb-schliessen, .lb-pfeil {{ position: fixed; z-index: 2; display: grid; place-items: center; background: var(--karte2); color: var(--text); border: 1px solid var(--linie2); }}
  .lb-schliessen:hover, .lb-pfeil:hover {{ border-color: var(--text); }}
  .lb-schliessen {{ top: 14px; right: 16px; width: 42px; height: 42px; font-size: 24px; line-height: 1; }}
  .lb-pfeil {{ top: 50%; transform: translateY(-50%); width: 44px; height: 64px; font-size: 28px; }}
  .lb-zurueck {{ left: 10px; }} .lb-vor {{ right: 10px; }}
  @media (max-width: 900px) {{
    .top .meta {{ margin-left: 0; }}
  }}
  @media (max-width: 560px) {{
    .wrap {{ width: min(1340px, 100% - 24px); }}
    .seiten {{ grid-template-columns: 1fr; }}
    .lb-innen {{ padding: 58px 8px 86px; }}
    .lb-pfeil {{ top: auto; bottom: 14px; transform: none; width: 52px; height: 48px; }}
    .lb-zurueck {{ left: calc(50% - 66px); }} .lb-vor {{ right: calc(50% - 66px); }}
  }}
</style>
</head>
<body>
<header class="top">
  <div class="wrap top-in">
    <span class="marke"><img src="brand/flightbull-mark-white.svg" alt="FlightBull Logo"></span>
    <div>
      <h1>FlightBull · Design-Galerie</h1>
      <p class="unter">Ein Design: FlightBull · Schwarz / Weiß / Rot · {seiten_anzahl} Seiten</p>
    </div>
    <div class="meta">
      <a class="pill" href="vergleich-4-1/index.html" style="text-decoration:none;color:inherit">Vorher/Nachher 4.0 → 4.1</a>
      <span class="pill">FlightBull · Version 4.14</span>
      <span class="pill">{seiten_anzahl} Screenshots</span>
    </div>
  </div>
</header>

<main class="wrap">
  <section id="uebersicht">
    <div class="abschnitt-kopf">
      <h2>Das Design auf einen Blick</h2>
      <p>Tippe die Karte an – unten erscheinen alle {seiten_anzahl} Seiten.</p>
    </div>
    <div class="uebersicht">
      <button type="button" class="karte aktiv" data-page="start">
        <span class="karte-bild"><img src="{DESIGN}/start.png" width="{w}" height="{h}" loading="lazy" alt="Startseite FlightBull"></span>
        <span class="karte-text"><strong>FlightBull</strong><small>Ruhig & klar · {seiten_anzahl} Seiten · Schwarz / Weiß / Rot</small></span>
      </button>
    </div>
  </section>

  <div class="tabs-wrap">
    <div class="tabs" role="tablist" aria-label="Design wählen">
      <button type="button" class="tab" role="tab" aria-selected="true"><span class="tab-punkt"></span>FlightBull <em>Version 4.14</em></button>
    </div>
  </div>

  <div id="panels">
    <article class="panel" id="panel-{DESIGN}">
      <div class="panel-kopf">
        <div>
          <p class="ueber">FlightBull · Version 4.14</p>
          <h2>FlightBull <span>Schwarz / Weiß / Rot</span></h2>
          <p class="panel-text">Ruhiges, redaktionelles Design in Schwarz / Weiß / Rot: flache, dünn umrandete Karten, kaum Rundung, viel Weißraum, klare Abschnitte und normale Überschriften. Fließtext ab 16 px, nichts unter 13 px, keine winzigen gesperrten Großbuchstaben-Labels; große Zahlen bleiben kondensiert und fett. Jeder Knopf und jede Zeile ist mindestens 48 px hoch, die untere Tab-Leiste ist groß und gut tippbar. Die Startseite führt mit dem Hauptziel „Spiel starten“ und vier großen Modus-Kacheln; Fortschritt, Tages-Checkout und Wrapped sind ruhig gruppiert, Kamera bleibt als einfacher Live-Scanner erreichbar: Laptop-Webcam, USB-Webcam oder Handy-Kamera mit Kamera-Auswahl und Einrichtung je Kamera, ohne Server-Adresse, Python-Dienst oder Kalibrierblatt. Auf dem Handy läuft der Live-Scanner direkt in der App mit automatischer Eintragung ruhiger Darts und Prüfpanel für unsichere Treffer. Online zeigt einen ruhigen Hinweis „Server noch nicht online“; die Online-Logik bleibt für den späteren Server erhalten.</p>
        </div>
        <span class="panel-swatches" aria-hidden="true"><i style="background:#08090a"></i><i style="background:#f4f5f7"></i><i style="background:#e63e4a"></i></span>
      </div>
      <div class="seiten">{''.join(teile)}</div>
    </article>
  </div>

  <footer>
    Screenshots im Handy-Format (390 CSS-Pixel breit, PNG 488 px breit) mit Beispieldaten. Jede Seite ist als PNG im Ordner
    <code>app/designs/{DESIGN}/</code> gespeichert. Diese Galerie liegt unter <code>app/designs/index.html</code>
    und ist in der App über <code>/designs/index.html</code> erreichbar, solange der PC-Server läuft.
  </footer>
</main>

<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Screenshot groß ansehen">
  <button type="button" class="lb-schliessen" id="lbZu" aria-label="Schließen">×</button>
  <button type="button" class="lb-pfeil lb-zurueck" id="lbZurueck" aria-label="Vorherige Seite">‹</button>
  <button type="button" class="lb-pfeil lb-vor" id="lbVor" aria-label="Nächste Seite">›</button>
  <div class="lb-innen" id="lbInnen">
    <div class="lb-karte">
      <img id="lbBild" alt="">
      <div class="lb-text">
        <strong id="lbTitel"></strong>
        <small id="lbText"></small>
        <span class="lb-zaehler" id="lbZaehler"></span>
      </div>
    </div>
  </div>
</div>

<script>
(function () {{
  var liste = Array.prototype.slice.call(document.querySelectorAll(".seite"));
  var index = 0;
  var letzterFokus = null;
  var lb = document.getElementById("lb");
  var lbBild = document.getElementById("lbBild");
  var lbTitel = document.getElementById("lbTitel");
  var lbText = document.getElementById("lbText");
  var lbZaehler = document.getElementById("lbZaehler");

  function zeigeBild(i) {{
    if (!liste.length) return;
    index = (i + liste.length) % liste.length;
    var el = liste[index];
    var seite = el.dataset.page;
    lbBild.src = "{DESIGN}/" + seite + ".png";
    lbBild.alt = el.dataset.titel + " – FlightBull";
    lbBild.classList.toggle("breit", el.dataset.breit === "1");
    lbText.classList.toggle("breit", el.dataset.breit === "1");
    lbTitel.textContent = el.dataset.titel;
    lbText.textContent = el.dataset.text;
    lbZaehler.textContent = (index + 1) + " / " + liste.length + " · FlightBull";
    document.getElementById("lbInnen").scrollTop = 0;
  }}
  function oeffne(el) {{
    letzterFokus = el;
    zeigeBild(liste.indexOf(el));
    lb.classList.add("offen");
    document.body.style.overflow = "hidden";
    document.getElementById("lbZu").focus();
  }}
  function schliesse() {{
    lb.classList.remove("offen");
    document.body.style.overflow = "";
    if (letzterFokus && letzterFokus.focus) letzterFokus.focus();
  }}
  liste.forEach(function (el) {{
    el.addEventListener("click", function () {{ oeffne(el); }});
  }});
  document.querySelectorAll(".karte").forEach(function (k) {{
    k.addEventListener("click", function () {{
      var ziel = document.querySelector(".tabs-wrap");
      if (ziel) ziel.scrollIntoView({{ behavior: "smooth", block: "start" }});
    }});
  }});
  document.getElementById("lbZu").addEventListener("click", schliesse);
  document.getElementById("lbZurueck").addEventListener("click", function () {{ zeigeBild(index - 1); }});
  document.getElementById("lbVor").addEventListener("click", function () {{ zeigeBild(index + 1); }});
  lb.addEventListener("click", function (e) {{ if (e.target === lb || e.target.id === "lbInnen") schliesse(); }});
  document.addEventListener("keydown", function (e) {{
    if (!lb.classList.contains("offen")) return;
    if (e.key === "Escape") schliesse();
    else if (e.key === "ArrowLeft") zeigeBild(index - 1);
    else if (e.key === "ArrowRight") zeigeBild(index + 1);
  }});
}})();
</script>
</body>
</html>
"""
    ziel = HIER / "index.html"
    ziel.write_text(html, encoding="utf-8")
    print("Galerie geschrieben:", ziel, "mit", seiten_anzahl, "Seiten")


if __name__ == "__main__":
    main()
