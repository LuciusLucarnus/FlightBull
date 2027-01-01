"use strict";

/* Selbsttest der 4.14-Oberflächentexte. Aufruf: node test_ui_texte.cjs */
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const APP = __dirname;
const ui = fs.readFileSync(path.join(APP, "web/ui.js"), "utf8");
const index = fs.readFileSync(path.join(APP, "web/index.html"), "utf8");
const lokal = fs.readFileSync(path.join(APP, "web/lokal.js"), "utf8");
const sw = fs.readFileSync(path.join(APP, "web/sw.js"), "utf8");
const appPy = fs.readFileSync(path.join(APP, "app.py"), "utf8");
const bauen = fs.readFileSync(path.join(APP, "handy-app/bauen.sh"), "utf8");
const logik = fs.readFileSync(path.join(APP, "web/logik.js"), "utf8");

let anzahl = 0;
let fehler = 0;

function test(name, fn) {
  try {
    fn();
    anzahl++;
    console.log("ok   " + name);
  } catch (e) {
    fehler++;
    console.error("FAIL " + name);
    console.error(e && e.stack ? e.stack.split("\n").slice(0, 6).join("\n") : e);
  }
}

function holeFunktion(quelle, name) {
  const treffer = quelle.match(new RegExp("  (?:async )?function " + name + "\\("));
  assert.ok(treffer, "Funktion fehlt: " + name);
  const start = treffer.index;
  const rest = quelle.slice(start + 1);
  const m = rest.match(/\n  (?:async )?function /);
  return m ? rest.slice(0, m.index) : rest;
}

function ohne(text, muster, label) {
  assert.ok(!text.includes(muster), (label || "Text") + " enthält noch: " + muster);
}

function mit(text, muster, label) {
  assert.ok(text.includes(muster), (label || "Text") + " fehlt: " + muster);
}

test("Version 4.18 und versionCode 38 sind überall gesetzt", function () {
  mit(ui, 'const VERSION = "4.18";', "ui.js");
  mit(lokal, 'const VERSION = "4.18";', "lokal.js");
  mit(index, 'id="markeVersion">V 4.18<', "index.html");
  mit(sw, 'const CACHE = "flightbull-shell-4.18.0";', "sw.js");
  mit(appPy, 'VERSION = "4.18"', "app.py");
  mit(bauen, 'VERSION_NAME="4.18"\nVERSION_CODE=38', "bauen.sh");
});

test("Online-Server wird nur über die zentrale Adresse gesteuert", function () {
  mit(ui, 'const ONLINE_SERVER_ADRESSE = "";');
  const basis = holeFunktion(ui, "onlineBasis");
  mit(basis, "ONLINE_SERVER_ADRESSE");
  ohne(basis, "S.onlineServer");
  ohne(basis, "location.origin");
  const bereit = holeFunktion(ui, "onlineBereit");
  mit(bereit, "onlineBasis()");
  assert.ok(!/https?:\/\//.test(basis), "onlineBasis enthält keine fest verdrahtete URL");
});

test("Online zeigt ruhigen Hinweis und kein Adressfeld", function () {
  const karte = holeFunktion(ui, "onlineServerKarteHtml");
  mit(karte, "Server noch nicht online");
  mit(karte, "Online-Spiele kommen, sobald der Server läuft. Offline kannst du normal weiterspielen.");
  ohne(karte, '<input');
  ohne(karte, 'id="onlineServer"');
  ohne(karte, "Online-Server:");
  ohne(karte, "192.168.");
  ohne(ui, 'id="onlineServer"');
  ohne(ui, "online-server-zeile");
  ohne(ui, "online-server-karte");
  ohne(ui, "erreichbaren FlightBull-Server");
});

test("Online-Knöpfe und Eingaben sind ohne Server deaktiviert", function () {
  const start = holeFunktion(ui, "onlineStartHtml");
  mit(start, "onlineBereit()");
  mit(start, 'class="start start-online\' + (bereit ? "" : " online-gesperrt")');
  const erstellt = start.slice(start.indexOf('data-aktion="online-erstellen"'), start.indexOf('data-aktion="online-erstellen"') + 120);
  mit(erstellt, "!bereit");
  const beitritt = start.slice(start.indexOf('data-aktion="online-beitreten"'), start.indexOf('data-aktion="online-beitreten"') + 120);
  mit(beitritt, "!bereit");
  const liveHost = start.slice(start.indexOf('data-aktion="live-erstellen"'), start.indexOf('data-aktion="live-erstellen"') + 140);
  mit(liveHost, "!bereit");
  const liveGast = start.slice(start.indexOf('data-aktion="live-beitreten"'), start.indexOf('data-aktion="live-beitreten"') + 140);
  mit(liveGast, "!bereit");
  mit(start, "id=\"onlineName\"");
  mit(start, "' + gesperrt");
  const variante = holeFunktion(ui, "onlineVarianteHtml");
  mit(variante, "const gesperrt = onlineBereit()");
  const erstellen = holeFunktion(ui, "onlineErstellen");
  mit(erstellen, "if (!onlineBereit()) return;");
});

test("Kamera-Seite zeigt nur Live-Scanner ohne Adresse oder Python-Dienst", function () {
  const seite = holeFunktion(ui, "startScorerHtml");
  mit(seite, "Live-Scanner starten");
  mit(seite, 'data-aktion="live-scannen"');
  mit(seite, 'data-aktion="scannen"');
  mit(seite, "Neu ausrichten");
  for (const alt of [
    "Python-Scorer", "Kalibrierblatt", "ADRESSE / PORT", "scorerUrl", "Verbindung testen",
    "Testwurf", "Standbild", "Synthetische Messwerte", "192.168.", "Kamera für den alten Weg",
    "Videolink", "Trennen", "Verbinden"
  ]) ohne(seite, alt, "startScorerHtml");
});

test("Einstellungen zeigen nur den Live-Scanner und kein altes Kamera-Feld", function () {
  for (const name of ["handyEinstellungenHtml", "einstellungenHtml"]) {
    const seite = holeFunktion(ui, name);
    mit(seite, "Live-Scanner starten", name);
    mit(seite, 'data-aktion="live-scannen"', name);
    mit(seite, 'data-aktion="scannen"', name);
    for (const alt of [
      "Kamera für den alten Weg", "Videolink vom Handy", "kameraUrl", "kamera-art",
      "kamera-testen", "kamera-vorschau", "kamera-stopp", "kamera-einrichten", "kamera-referenz",
      "kamera-reset", "Python-Scorer", "Kalibrierblatt", "192.168.", "Verbindung testen",
      "Board einrichten", "Kamera testen", "Referenz neu aufnehmen", "Kamera zurücksetzen"
    ]) ohne(seite, alt, name);
  }
  const desktop = holeFunktion(ui, "einstellungenHtml");
  mit(desktop, "Am Handy spielen (optional)");
  mit(desktop, "localhost:3012");
  mit(desktop, "handyUrl");
});

test("Startseite verweist auf den Live-Scanner statt Kamera-Scorer", function () {
  const start = holeFunktion(ui, "startHomeHtml");
  mit(start, "Live-Scanner");
  ohne(start, "Kamera-Scorer");
  ohne(start, "Auto-Scoring ist optional");
});

test("Keine LAN-IP-Hinweise mehr in Oberfläche und HTML", function () {
  ohne(ui, "192.168.");
  ohne(index, "192.168.");
  const daten = holeFunktion(ui, "datenKarten");
  ohne(daten, "FlightBull-Server");
});

test("Alter Auto-Scorer wird nicht mehr in Spiel oder Setup eingeblendet", function () {
  const spiel = holeFunktion(ui, "spielHtml");
  ohne(spiel, "scorerSpielPanelHtml");
  ohne(spiel, "autoBadge");
  const setup = holeFunktion(ui, "startSetupHtml");
  ohne(setup, "AUTO-SCORING AKTIV");
  ohne(setup, "Scorer einrichten");
  assert.ok(ui.trimEnd().endsWith("})();"), "ui.js endet vollständig");
});

test("Trainings-Drills: drei Modi, Bestwert und Neuer-Rekord-Hinweis", function () {
  const liste = holeFunktion(ui, "drillListeHtml");
  mit(liste, "data-aktion=\"drill-start\"");
  mit(liste, "Bestwert");
  const spiel = holeFunktion(ui, "drillSpielHtml");
  mit(spiel, "data-aktion=\"drill-abbrechen\"");
  mit(spiel, "drillFortschritt");
  mit(spiel, "drillSumme");
  mit(spiel, "drillBest");
  mit(spiel, "drillPadHtml");
  const pad = holeFunktion(ui, "drillPadHtml");
  mit(pad, "data-aktion=\"drill-wurf\"");
  mit(pad, "data-aktion=\"drill-mult\"");
  mit(pad, "data-aktion=\"drill-undo\"");
  mit(pad, "Daneben");
  const erg = holeFunktion(ui, "drillErgebnisHtml");
  mit(erg, "Neuer Rekord");
  mit(erg, "Leiter gerissen");
  mit(erg, "data-aktion=\"drill-nochmal\"");
  const speichern = holeFunktion(ui, "drillFertigSpeichern");
  mit(speichern, "Neuer Rekord");
  mit(speichern, "wochenzieleAktualisieren");
  const karte = holeFunktion(ui, "drillsKarteHtml");
  mit(karte, "data-aktion=\"drills-oeffnen\"");
  mit(karte, "Trainings-Drills");
  const home = holeFunktion(ui, "startHomeHtml");
  mit(home, "drillsKarteHtml()");
  mit(home, "wochenzieleKarteHtml()");
  const start = holeFunktion(ui, "startHtml");
  mit(start, 'S.startAnsicht === "drills"');
  const aktion = ui.slice(ui.indexOf('if (a === "drills-oeffnen")'));
  mit(aktion, 'a === "drill-wurf"');
  mit(aktion, 'a === "drill-undo"');
  mit(aktion, 'a === "drill-nochmal"');
  // Keine Wett- oder Coin-Elemente
  ohne(ui, "Münze");
  ohne(ui, "coin");
  ohne(ui, "Wette");
});

test("Formkurve: Diagramm im Statistikbereich im Stil des Elo-Verlaufs", function () {
  const karte = holeFunktion(ui, "formkurveKarteHtml");
  mit(karte, "Formkurve");
  mit(karte, "Rollierender 3-Dart-Schnitt der letzten 10 Legs");
  mit(karte, "formkurveSvg(daten)");
  mit(karte, "data-aktion=\"form-spieler\"");
  mit(karte, "fb-form-karte");
  mit(karte, "fb-elo-verlauf");
  mit(karte, "abschnitt-titel");
  const svg = holeFunktion(ui, "formkurveSvg");
  mit(svg, "elo-verlauf-svg");
  mit(svg, "elo-linie");
  mit(svg, "elo-punkt");
  mit(svg, "elo-wert-label");
  mit(svg, "aria-label=\"Formkurve");
  const stat = holeFunktion(ui, "statistikHtml");
  mit(stat, "formkurveKarteHtml()");
  mit(stat, "eloVerlaufKarteHtml()");
  assert.ok(stat.indexOf("eloVerlaufKarteHtml()") < stat.indexOf("formkurveKarteHtml()"), "Formkurve steht nach dem Elo-Verlauf");
  const start = ui.slice(ui.indexOf('if (a === "form-spieler")'));
  mit(start, 'S.formSpieler = el.dataset.wert');
  mit(ui, "formSpieler: \"\",");
});

test("Wochenziele: Ziel wählen, Fortschrittsring, Serie und Abschluss-Hinweis", function () {
  const karte = holeFunktion(ui, "wochenzieleKarteHtml");
  mit(karte, "id=\"wochenziele\"");
  mit(karte, "Wochenziele");
  mit(karte, "data-aktion=\"wochenziel-waehlen\"");
  mit(karte, "ringSvg(");
  mit(karte, "Serie:");
  mit(karte, "in Folge");
  mit(karte, "fb-wz-fertig");
  mit(karte, "Wochenziel geschafft");
  const home = holeFunktion(ui, "startHomeHtml");
  assert.ok(home.indexOf("dailyKarteHtml()") < home.indexOf("wochenzieleKarteHtml()") && home.indexOf("wochenzieleKarteHtml()") < home.indexOf("drillsKarteHtml()"), "Wochenziele stehen nach Tages-Checkout und vor den Drills");
  const aktualisieren = holeFunktion(ui, "wochenzieleAktualisieren");
  mit(aktualisieren, "L.wochenzielPruefen");
  mit(aktualisieren, "Wochenziel geschafft");
  const archiv = holeFunktion(ui, "archivHinzufuegen");
  mit(archiv, "wochenzieleAktualisieren(true)");
  const aktion = ui.slice(ui.indexOf('if (a === "wochenziel-waehlen")'));
  mit(aktion, "L.wochenzielSetzen");
  mit(aktion, "L.wochenzielPruefen");
  mit(ui, "normalisiereWochenziele");
  mit(ui, "normalisiereDrills");
});

test("Runde 4.14: CSS-Block und Drill-Ansicht ohne Kopf", function () {
  mit(index, '<style id="flightbull-4-14">');
  mit(index, ".fb-drill-pad .pad-raster");
  mit(index, ".fb-wz-ring-lauf");
  mit(index, ".fb-drills-karte");
  mit(index, "body[data-theme=\"flightbull\"].drill-aktiv .kopf { display: none; }");
  mit(ui, 'classList.toggle("drill-aktiv"');
  mit(logik, "summe: info.key === \"bobs\" ? 27 : 0");
});

test("Runde 4.15: Saison-Liga – Anlegen, Tabelle, Karte, ehrlich lokal", function () {
  mit(index, '<style id="flightbull-4-15">');
  mit(index, ".fb-saison-tabelle { width: 100%; border-collapse: collapse; table-layout: fixed;");
  mit(index, "grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)");
  mit(index, ".fb-saison .chip.fb-saison-chip-wahl { min-height: 44px;");
  mit(index, ".fb-saison-karte-btn { flex: 1 1 180px; min-height: 48px; }");
  mit(index, ".fb-saison-leg-zeile { display: flex; flex-direction: column; gap: 2px; width: 100%; min-height: 60px;");
  const neu = holeFunktion(ui, "saisonNeuHtml");
  mit(neu, 'id="saisonName"');
  mit(neu, 'id="saisonStart"');
  mit(neu, 'id="saisonEnde"');
  mit(neu, 'data-aktion="saison-modus"');
  mit(neu, 'schalterHtml(f.doubleOut, "saison-doubleout"');
  mit(neu, "fb-saison-chip-wahl");
  mit(neu, 'data-aktion="saison-name-add"');
  mit(neu, 'data-aktion="saison-anlegen"');
  mit(neu, "Jeder spielt einmal gegen jeden");
  const detail = holeFunktion(ui, "saisonDetailHtml");
  mit(detail, "Pl.");
  mit(detail, "Spieler");
  mit(detail, "Legs");
  mit(detail, "Diff.");
  mit(detail, "Pkt.");
  mit(detail, "3 Punkte pro Sieg, 1 pro Unentschieden. Sortierung: Punkte, dann Leg-Differenz, dann 3-Dart-Schnitt");
  mit(detail, 'data-aktion="saison-karte"');
  mit(detail, "Spielplan");
  mit(detail, "kein Online-Abgleich, keine Konten");
  mit(ui, "Doppelte Einträge fragen vorher nach");
  mit(ui, "Noch keine Saison");
  mit(ui, "Alles bleibt lokal");
  mit(ui, "Jede Saison liegt nur in deinen Daten auf diesem Gerät");
  // Doppelt eintragen: Rückfrage über frage(...) mit Ersetzen/Trotzdem
  const eintrag = ui.slice(ui.indexOf('if (a === "saison-eintrag-speichern")'), ui.indexOf('if (a === "saison-aus-leg")'));
  mit(eintrag, "frage(");
  mit(eintrag, "ist schon eingetragen");
  mit(eintrag, "L.saisonPartieEintragen");
  const legAktion = ui.slice(ui.indexOf('if (a === "saison-leg-uebernehmen")'), ui.indexOf('if (a === "saison-partie-loeschen")'));
  mit(legAktion, "L.saisonSpielVerwendet");
  mit(legAktion, "frage(");
  mit(legAktion, "Trotzdem noch für");
  mit(legAktion, "L.saisonErgebnisFuerPartie");
  const legDialog = holeFunktion(ui, "saisonAusLegOeffnen");
  mit(legDialog, "L.saisonSpielPasst");
  mit(legDialog, "Kein passendes gespieltes Leg gefunden");
  mit(legDialog, "n[0] === p.heim && n[1] === p.gast");
  mit(legDialog, "schon in Partie");
  // Karte im vorhandenen Teilen-Muster
  const bild = holeFunktion(ui, "saisonBildZeichnen");
  mit(bild, "c.width = 1080; c.height = 1350;");
  mit(bild, "MEISTER");
  mit(bild, "BESTE ZAHLEN");
  mit(bild, "Bester 3-Dart-Schnitt");
  mit(bild, "Meiste Siege");
  mit(bild, "Beste Leg-Differenz");
  mit(bild, "Meiste 180er");
  mit(bild, "Höchstes Finish");
  mit(bild, "FLIGHTBULL · DART SCORER");
  const teilen = holeFunktion(ui, "saisonTeilen");
  mit(teilen, "saisonBildZeichnen");
  mit(teilen, "teileBildBlob");
  mit(teilen, "navigator.share");
  mit(teilen, "flightbull-saison-");
  mit(teilen, "bild-speichern");
  // Kein Online-Abgleich, keine Konten, kein Wett-/Coin-Feature im Saison-Code
  const saisonUi = ui.slice(ui.indexOf("Runde 4.15: Saison-Liga für Freunde"), ui.indexOf("Runde 4.17: K.o.-Turnier für Freunde"));
  assert.ok(saisonUi.length > 20000, "Saison-UI-Block gefunden");
  ["fetch(", "XMLHttpRequest", "WebSocket", "EventSource", "/api/", "supabase", "onlineRoom", "online-raum"].forEach(function (wort) {
    assert.strictEqual(saisonUi.indexOf(wort), -1, "Saison-Code enthält keinen Online-Aufruf (" + wort + ")");
  });
  ["Coin", "Wette", "Quote", "€"].forEach(function (wort) {
    assert.strictEqual(saisonUi.indexOf(wort), -1, "Saison-Code enthält kein Wett-/Coin-Feature (" + wort + ")");
  });
  // Home-Einstieg und Logik-Anbindung
  const home = holeFunktion(ui, "startHomeHtml");
  mit(home, 'data-aktion="saison-oeffnen"');
  mit(home, "Saison-Liga");
  assert.ok(home.indexOf("saison-oeffnen") < home.indexOf("online-oeffnen"), "Saison-Liga steht vor Online");
  ["L.saisonTabelle(", "L.saisonFortschritt(", "L.saisonBeste(", "L.saisonPartieEintragen(", "L.saisonErgebnisFuerPartie(", "L.saisonSpielVerwendet("].forEach(function (wort) { mit(ui, wort); });
  ["saisonSpielplan", "saisonErstellen", "normalisiereSaisons", "saisonSpielPasst", "saisonErgebnisAusSpiel", "saisonErgebnisFuerPartie", "saisonSpielVerwendet", "saisonPartieEintragen", "saisonPartieLeeren", "saisonFortschritt", "saisonTabelle", "saisonBeste"].forEach(function (name) { mit(logik, name + ": " + name); });
  mit(logik, "SAISON_MIN_SPIELER = 2");
  mit(logik, "SAISON_MAX_SPIELER = 8");
  mit(logik, "SAISON_PUNKTE_SIEG = 3");
  mit(logik, "SAISON_PUNKTE_UNENTSCHIEDEN = 1");
  mit(logik, "SAISON_ANZAHL_MAX = 20");
});

test("Runde 4.17: K.o.-Turnier – Auslosung, Bracket, Bot-Duell, Karte, ehrlich lokal", function () {
  mit(index, '<style id="flightbull-4-17">');
  mit(index, ".fb-pokal-paar { display: flex; flex-direction: column;");
  mit(index, "body[data-theme=\"flightbull\"] .fb-pokal-paare { display: flex; flex-direction: column;");
  mit(index, ".fb-pokal-spielen { min-height: 46px; min-width: 128px;");
  mit(index, ".fb-pokal-frage-knoepfe .knopf { min-height: 46px;");
  mit(index, ".fb-pokal-bot-zeile { display: flex; flex-direction: column; gap: 2px; width: 100%; min-height: 56px;");
  const neu = holeFunktion(ui, "pokalNeuHtml");
  mit(neu, 'id="pokalName"');
  mit(neu, 'id="pokalNeuerName"');
  mit(neu, 'data-aktion="pokal-groesse"');
  mit(neu, 'data-aktion="pokal-bestof"');
  mit(neu, 'data-aktion="pokal-teilnehmer"');
  mit(neu, 'data-aktion="pokal-teilnehmer-weg"');
  mit(neu, 'data-aktion="pokal-name-add"');
  mit(neu, 'data-aktion="pokal-bot-modal"');
  mit(neu, "Bot hinzufügen");
  mit(neu, 'data-aktion="pokal-anlegen"');
  mit(neu, "Auslosen &amp; starten");
  mit(neu, '[4, 8].map');
  mit(neu, '[1, 3, 5].map');
  mit(neu, "' Spieler</button>'");
  mit(neu, "Best of ' + w + '</button>'");
  mit(neu, "501 mit Double-Out");
  mit(neu, "Hintergrund");
  const botModal = holeFunktion(ui, "pokalBotModalOeffnen");
  mit(botModal, "L.botReihe()");
  mit(botModal, "L.proBots()");
  mit(botModal, "Hausmarken");
  mit(botModal, "Profi-Bots");
  mit(botModal, "Elo ");
  mit(botModal, 'data-aktion="pokal-bot-wahl"');
  const detail = holeFunktion(ui, "pokalDetailHtml");
  mit(detail, "Bracket");
  mit(detail, "Turniersieger");
  mit(detail, "Beste Zahlen");
  mit(detail, 'data-aktion="pokal-karte"');
  mit(detail, "Turnier-Karte teilen");
  mit(detail, 'data-aktion="pokal-loeschen"');
  mit(detail, "Turnier beendet – noch nicht gespeichert");
  mit(detail, "Turnier speichern");
  mit(detail, "Nicht speichern");
  mit(detail, "kein Online-Abgleich, keine Konten, kein Wett-/Coin-Feature");
  const paar = holeFunktion(ui, "pokalPaarHtml");
  mit(paar, "L.pokalMatchBereit(m)");
  mit(paar, 'data-aktion="pokal-spielen"');
  mit(paar, "Spielen");
  mit(paar, "Bot-Duell");
  mit(paar, "Wartet auf Sieger");
  mit(paar, "weiter →");
  const bracket = holeFunktion(ui, "pokalBracketHtml");
  mit(bracket, "L.pokalRundenName");
  mit(bracket, "fb-pokal-paare");
  const frage = holeFunktion(ui, "pokalSpeichernFragen");
  mit(frage, "Soll das Turnier gespeichert werden?");
  mit(frage, 'data-aktion="pokal-speichern"');
  mit(frage, 'data-aktion="pokal-karte"');
  mit(frage, 'data-aktion="pokal-verwerfen"');
  mit(frage, "keine Konten, keine Online-Turniere, kein Wett-/Coin-Feature");
  const bots = holeFunktion(ui, "pokalBotsSpielen");
  mit(bots, "L.pokalOffeneBots");
  mit(bots, "L.pokalBotMatch");
  mit(bots, "pokalSpeichernFragen");
  const starten = holeFunktion(ui, "pokalMatchStarten");
  mit(starten, "L.pokalMatchSpiel");
  mit(starten, "spiel.pokal =");
  mit(starten, "L.pokalSpielMerken");
  const liste = holeFunktion(ui, "pokalListeHtml");
  mit(liste, "Alles bleibt lokal: keine Konten, keine Online-Turniere, kein Wett- oder Coin-Feature.");
  mit(liste, 'data-aktion="pokal-neu"');
  mit(liste, 'data-aktion="pokal-detail"');
  mit(liste, "Neues Turnier auslosen");
  // Karte im vorhandenen Teilen-Muster
  const bild = holeFunktion(ui, "pokalBildZeichnen");
  mit(bild, "c.width = 1080; c.height = 1350;");
  mit(bild, "FLIGHTBULL K.O.-TURNIER");
  mit(bild, "TURNIERSIEGER");
  mit(bild, "BRACKET");
  mit(bild, "BESTE ZAHLEN");
  mit(bild, "Bester Schnitt");
  mit(bild, "Meiste 180er");
  mit(bild, "Höchstes Finish");
  mit(bild, "Meiste Legs");
  mit(bild, "FLIGHTBULL · DART SCORER");
  mit(bild, "L.pokalRundenName");
  const teilen = holeFunktion(ui, "pokalTeilen");
  mit(teilen, "pokalBildZeichnen");
  mit(teilen, "teileBildBlob");
  mit(teilen, "navigator.share");
  mit(teilen, "flightbull-pokal-");
  mit(teilen, "bild-speichern");
  // Kein Online-Abgleich, keine Konten, kein Wett-/Coin-Feature im Pokal-Code
  const pokalUi = ui.slice(ui.indexOf("Runde 4.17: K.o.-Turnier für Freunde"), ui.indexOf("Ergebnis-Karte (PNG zum Teilen)"));
  assert.ok(pokalUi.length > 20000, "Pokal-UI-Block gefunden");
  ["fetch(", "XMLHttpRequest", "WebSocket", "EventSource", "/api/", "supabase", "onlineRoom", "online-raum", "S.online", "L.online", "localStorage", "sessionStorage", "wetten", "guthaben", "einsatz", "kauf"].forEach(function (wort) {
    assert.strictEqual(pokalUi.indexOf(wort), -1, "Pokal-Code enthält keinen Online-/Wett-Aufruf (" + wort + ")");
  });
  // Home-Einstieg und Anbindung ans laufende Spiel
  const home = holeFunktion(ui, "startHomeHtml");
  mit(home, 'data-aktion="pokal-oeffnen"');
  mit(home, "K.o.-Turnier");
  assert.ok(home.indexOf("pokal-oeffnen") < home.indexOf("saison-oeffnen"), "K.o.-Turnier steht vor Saison-Liga");
  assert.ok(home.indexOf("pokal-oeffnen") < home.indexOf("online-oeffnen"), "K.o.-Turnier steht vor Online");
  const startHtmlFn = holeFunktion(ui, "startHtml");
  mit(startHtmlFn, 'if (S.startAnsicht === "pokal") return pokalHtml();');
  const archiv = holeFunktion(ui, "spielBeendenArchivieren");
  mit(archiv, "L.pokalAusSpiel(S.daten.pokale[pi], spiel.pokal.matchId, spiel)");
  const abschluss = holeFunktion(ui, "spielAbschliessen");
  mit(abschluss, "pokalBotsSpielen(pokalRef.id)");
  mit(abschluss, 'S.startAnsicht = pokalRef ? "pokal" : "home";');
  const abbrechen = holeFunktion(ui, "spielAbbrechen");
  mit(abbrechen, "L.pokalSpielMerken(S.daten.pokale[pi], spiel.pokal.matchId, null)");
  mit(abbrechen, 'S.startAnsicht = pokalAbbr ? "pokal" : "home";');
  mit(ui, 'if (a === "sieg-pokal") { spielAbschliessen(false);');
  mit(ui, "daten.pokale = L.normalisierePokale(daten.pokale);");
  mit(ui, "L.pokalErstellen(");
  mit(ui, "L.pokalFortschritt(");
  mit(ui, "L.pokalBeste(");
  mit(ui, "L.pokalTeilnehmer(");
  // Logik-Exporte und Regeln
  ["POKAL_GROESSEN = [4, 8]", "POKAL_BEST_OF = [1, 3, 5]", "POKAL_ANZAHL_MAX = 20"].forEach(function (x) { mit(logik, x); });
  ["pokalErstellen", "pokalSpielplan", "normalisierePokale", "pokalErgebnis", "pokalAusSpiel", "pokalMatchSpiel", "pokalBotMatch", "pokalSpielMerken", "pokalOffeneBots", "pokalFortschritt", "pokalBeste", "pokalRundenName", "pokalTeilnehmer", "pokalMatch", "pokalMatchBereit"].forEach(function (name) { mit(logik, name + ": " + name); });
  mit(logik, "Mindestens ein Mensch muss mitspielen.");
  mit(logik, "Ein K.o.-Turnier geht mit 4 oder 8 Teilnehmern.");
  mit(logik, "Bitte Best of 1, 3 oder 5 Legs wählen.");
});

test("Runde 4.18: Jahresrückblick – Folien, Deutsch/Englisch, App-Farben, Teilen als Bild", function () {
  const block = ui.slice(ui.indexOf("const WRAPPED_UI = {"), ui.indexOf("/* ---------- Runde 4.15: Saison-Liga für Freunde ---------- */"));
  assert.ok(block.length > 6000, "Wrapped-UI-Block gefunden");
  ["wrappedOeffnen", "wrappedZeichne", "wrappedBildZeichnen", "wrappedTeilen", "wrappedSpracheSetzen"].forEach(function (name) { mit(block, "function " + name); });
  // Beide Sprachen mit eigenen Texten und Umschalter
  mit(block, 'kopf: "FLIGHTBULL JAHRESRÜCKBLICK"');
  mit(block, 'kopf: "FLIGHTBULL WRAPPED"');
  mit(block, 'zurueck: "ZURÜCK"');
  mit(block, 'zurueck: "BACK"');
  mit(block, 'teilen: "ALS BILD TEILEN"');
  mit(block, 'teilen: "SHARE AS IMAGE"');
  mit(block, "data-aktion=\"wrapped-sprache\"");
  mit(block, "data-wert=\"de\"");
  mit(block, "data-wert=\"en\"");
  mit(block, "L.wrappedFolien(S.wrapped.daten, S.wrappedSprache, wrappedProOpt())");
  mit(ui, 'if (a === "wrapped-sprache") { wrappedSpracheSetzen(el.dataset.wert); return; }');
  mit(ui, "localStorage.setItem(\"flightbull-wrapped-sprache\"");
  // App-Farben und große Zahlen im Canvas-Bild
  mit(block, 'const ink = "#F4F5F7", rot = "#E63E4A", grund = "#17181C"');
  mit(block, 'c.width = 1080; c.height = 1350;');
  mit(block, 'x.fillText("FLIGHTBULL · DART SCORER", 64, 1302);');
  // Teilen: Android-Brücke, System-Teilen (navigator.share mit Datei), sonst Vorschau mit Speichern
  mit(block, "teileBildBlob(blob, name, titel,");
  mit(block, "navigator.canShare({ files: [datei] })");
  mit(block, "navigator.share({ files: [datei], title: titel })");
  mit(block, 'data-aktion="bild-speichern"');
  mit(block, "flightbull-jahresrueckblick-");
  // Einstieg auf der Startseite ab dem ersten Spiel des Jahres, ohne Mindestzahl 3
  const einstieg = holeFunktion(ui, "wrappedEinstiegHtml");
  mit(einstieg, "if (anzahl < 1) return \"\";");
  mit(einstieg, 'data-aktion="wrapped-oeffnen"');
  mit(einstieg, "Deutsch / English");
  const karte = holeFunktion(ui, "wrappedKarteHtml");
  mit(karte, 'data-aktion="wrapped-oeffnen"');
  mit(karte, "Legs, Average, Bestleistung, meistgespielter Modus, längste Serie, Lieblings-Doppel, Trefferquote, bester Monat");
  // Wrapped-Code bleibt lokal: kein Server, kein Online-Abgleich
  ["fetch(", "XMLHttpRequest", "WebSocket", "EventSource", "/api/", "S.online", "L.online", "wetten", "guthaben"].forEach(function (wort) {
    assert.strictEqual(block.indexOf(wort), -1, "Wrapped-Code enthält keinen Online-Aufruf (" + wort + ")");
  });
  // Logik und Stil
  ["TREFFERQUOTE", "BESTER MONAT", "HIT RATE", "BEST MONTH", "LEGS", "AVERAGE", "BESTLEISTUNG", "LÄNGSTE SERIE", "LIEBLINGS-DOPPEL", "JAHRESMOTTO", "YEAR MOTTO"].forEach(function (x) { mit(logik, x); });
  mit(logik, "function wrappedFolien(r, sprache, opt)");
  mit(logik, "function jahresrueckblickText(r, sprache)");
  const style = index.slice(index.indexOf('<style id="flightbull-4-18">'), index.indexOf("</style>", index.indexOf('<style id="flightbull-4-18">')));
  mit(style, "#F4F5F7");
  mit(style, "#E63E4A");
  mit(style, "#17181C");
  mit(style, ".wr-lang");
  mit(style, ".wr-rechts");
});


test("Runde 4.19: Free/Pro-Seite, Avatare, Coach-Auffüllung, Statistik-Split", function () {
  // Pro-Verkaufsseite mit einem Tarif, Test-Schalter und klarem Weg zurück
  const proHtml = holeFunktion(ui, "proHtml");
  mit(proHtml, "FlightBull Pro");
  mit(proHtml, "EIN TARIF");
  mit(proHtml, "Pro als Abo");
  mit(proHtml, 'schalterHtml(pro, "pro-lokal-toggle"');
  mit(proHtml, "data-aktion=\"pro-zum-spiel\"");
  mit(proHtml, "data-aktion=\"pro-zurueck\"");
  mit(proHtml, "IMMER KOSTENLOS");
  mit(proHtml, "MIT PRO");
  mit(proHtml, "Kein Echtgeld, keine Zahlung, kein Konto.");
  mit(proHtml, "Profi-Bots");
  mit(proHtml, "Wurfbild-Heatmap");
  mit(proHtml, "Tiefere Statistik");
  mit(proHtml, "Coach ohne Limit");
  mit(proHtml, "Eigene Bots bauen");
  mit(proHtml, "Jahres-Rückblick komplett");
  mit(proHtml, "Head-to-Head & Export");
  mit(ui, 'if (S.proSeite) html = proHtml();');
  mit(ui, 'if (a === "pro-oeffnen")');
  mit(ui, 'if (a === "pro-zurueck")');
  mit(ui, 'if (a === "pro-zum-spiel")');
  mit(ui, 'if (a === "pro-lokal-toggle")');
  mit(ui, 'if (S.proSeite) { S.proSeite = false; render();');
  mit(ui, 'document.body.classList.toggle("pro-seite-aktiv", !!S.proSeite);');

  // Free bleibt frei, Pro-Bots nur mit klarem Schild und genau ein Gratis-Test
  const leiste = holeFunktion(ui, "botLeiste");
  mit(leiste, "L.botGesperrt(b.name, pro)");
  mit(leiste, "Gratis-Test");
  mit(leiste, 'class="fb-pro-schild">Pro</span>');
  mit(leiste, "L.eigeneBots()");
  mit(leiste, 'data-aktion="eigener-bot-neu"');
  mit(ui, 'if (L.botGesperrt(name, proAktiv())) { toast("Dieser Bot braucht FlightBull Pro."); proOeffnen("bots"); return; }');
  mit(logik, 'const PRO_FREIER_BOT = "Luke Littler";');
  mit(logik, "function botGesperrt(name, proAktiv)");
  const eigene = holeFunktion(ui, "eigenerBotBauenAusForm");
  mit(eigene, "L.eigeneBotBauen(");
  mit(eigene, "L.setzeEigeneBots(");
  mit(ui, 'if (a === "eigener-bot-bauen")');
  mit(ui, 'if (a === "eigener-bot-loeschen")');

  // Avatare in Bot-Liste, Spielerstreifen und beim Coach
  mit(holeFunktion(ui, "avatarHtml"), "L.botAvatar(p.name)");
  mit(holeFunktion(ui, "startSpielerChips"), "L.botAvatar(p.name)");
  mit(leiste, "L.botAvatar(b.name)");
  mit(ui, "L.coachAvatar()");
  mit(ui, 'class="fb-coach-av"');
  mit(index, 'id="flightbull-4-19"');
  const style419 = index.slice(index.indexOf('<style id="flightbull-4-19">'), index.indexOf("</style>", index.indexOf('<style id="flightbull-4-19">')));
  [".fb-pro-seite", ".fb-pro-hero", ".fb-pro-tarif", ".fb-coach-av", ".fb-pro-schild", ".bot-kat-av", ".fb-dgl-karte", ".fb-dgl-zeile", ".wr-chart", ".wr-vergleich"].forEach(function (x) { mit(style419, x); });
  mit(style419, "#E63E4A");
  mit(style419, "#F4F5F7");
  mit(style419, "#17181C");
  // Avatare als lokale Dateien, ohne externe Links
  const fs = require("fs");
  const ordner = path.join(APP, "web/avatars");
  const svgs = fs.readdirSync(ordner).filter(function (f) { return f.endsWith(".svg"); });
  assert.strictEqual(svgs.length, 29);
  svgs.forEach(function (f) {
    const s = fs.readFileSync(path.join(ordner, f), "utf8");
    assert.ok(s.indexOf("<svg") >= 0 && s.indexOf("</svg>") > 0, f);
    assert.strictEqual(/https?:\/\//.test(s.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "")), false, "externer Link in " + f);
  });
  mit(sw, "avatars/luke-littler.svg");
  mit(sw, "avatars/coach.svg");
  mit(appPy, 'pfad.startswith("/avatars/")');
  mit(bauen, 'cp "$WEB/avatars/"*.svg "$HIER/assets/web/avatars/"');

  // Coach: wöchentliche Auffüllung, Stand in der Ansicht, Verbrauch nach Bestehen
  mit(ui, "L.coachAuffuellen(S.daten.coach");
  mit(ui, "L.coachVerbrauchen(S.daten.coach, l.id");
  mit(ui, "function coachOffen(l)");
  mit(ui, "L.coachLektionOffen(l, proAktiv(), S.daten.coach)");
  const coachListe = holeFunktion(ui, "coachListeHtml");
  mit(coachListe, '"Vorrat voll: alle " + L.COACH_FREI_ANZAHL + " freien Lektionen sind da."');
  mit(coachListe, "Nächste freie Lektion: ");
  mit(coachListe, "Pro aktiv: alle Lektionen offen, kein Limit.");
  mit(coachListe, "Verbraucht");
  mit(coachListe, "data-aktion=\"coach-paywall\"");
  mit(ui, 'if (a === "coach-paywall") { S.coach.lektionId = null; S.coach.ansicht = "liste"; proOeffnen("coach"); return; }');

  // Statistik-Split: Basis bleibt frei, Pro-Teil mit Littler, Wurfbild-Split, Export
  const stat = holeFunktion(ui, "statistikHtml");
  mit(stat, "const proBlock = pro");
  mit(stat, ": statProTeaserHtml();");
  mit(stat, "duGegenLittlerHtml()");
  mit(stat, "wurfbildKarteHtml()");
  mit(stat, "erweiterteStatistikHtml()");
  mit(stat, "h2hKarteHtml()");
  mit(stat, "exportKarteHtml()");
  mit(stat, "wrappedKarteHtml()");
  mit(stat, "eloKarteHtml()");
  const dgl = holeFunktion(ui, "duGegenLittlerHtml");
  mit(dgl, "L.duGegenLittler(S.daten.verlauf || [], aktiverSpielerName())");
  mit(dgl, "DU GEGEN LITTLER");
  const wb = holeFunktion(ui, "wurfbildKarteHtml");
  mit(wb, "wb-zeile-sdt");
  mit(wb, "Single · Doppel · Triple");
  mit(wb, "x.single || 0");
  mit(wb, "x.doppel || 0");
  mit(wb, "x.triple || 0");
  const exp = holeFunktion(ui, "exportDatei");
  mit(exp, "L.exportPdf(");
  mit(exp, "L.exportCsv(");
  mit(ui, "backupSpeichern(name, inhalt)");
  mit(ui, 'if (a === "export-pdf" || a === "export-csv")');
  mit(logik, "duGegenLittler: duGegenLittler,");
  mit(logik, "exportCsv: exportCsv,");
  mit(logik, "exportPdf: exportPdf,");

  // Wrapped: Pro-Folien nur mit Pro, Chart und Vergleich auch im Bild
  const wrappedBlock = ui.slice(ui.indexOf("const WRAPPED_UI = {"), ui.indexOf("/* ---------- Runde 4.15: Saison-Liga für Freunde ---------- */"));
  mit(wrappedBlock, "function wrappedChartHtml(");
  mit(wrappedBlock, "function wrappedVergleichHtml(");
  mit(wrappedBlock, "L.wrappedFolien(r, sp, wrappedProOpt())");
  mit(wrappedBlock, "function wrappedProOpt()");
  mit(wrappedBlock, "wr-pro-knopf");
  mit(wrappedBlock, "wrappedProOpt()");
  mit(ui, 'if (a === "wrapped-pro") { wrappedSchliessen(); proOeffnen("wrapped"); return; }');
  mit(logik, "chart: \"DEIN JAHR IN MONATEN\", vergleich: \"DU GEGEN LITTLER\"");
  mit(logik, 'chart: "YOUR YEAR BY MONTH", vergleich: "YOU VS LITTLER"');

  // Keine Bezahlung, keine echten Zahlungen, kein Betting
  ["payment", "stripe", "paypal", "checkout-kauf", "guthaben"].forEach(function (wort) {
    assert.strictEqual(ui.toLowerCase().indexOf(wort), -1, "ui.js enthält kein " + wort);
  });
});


test("Runde 4.20: Spielerkarten als Stapel oben rechts, aktive Karte unten links, weiche Zieh-Animation", function () {
  // Stil: alter Look, neue Anordnung, reduzierte Bewegung ohne Animation
  mit(index, '<style id="flightbull-4-20">');
  const style = index.slice(index.indexOf('<style id="flightbull-4-20">'), index.indexOf("</style>", index.indexOf('<style id="flightbull-4-20">')));
  [".spieler-zone", ".spieler-zone-inner", ".spieler-stapel", ".stapel-chip", ".sp-mehr-chip", ".sp-pfeil", ".sp-flug",
    "calc(var(--d, 0) * -8px)", "calc(var(--d, 0) * 5px)", "z-index: calc(5 - var(--d, 0))", "height: 96px;",
    "grid-template-areas: \"kopf kopf\" \"wert legs\" \"letzte letzte\"", "@media (max-width: 700px) and (max-height: 700px)",
    "(orientation: landscape) and (max-height: 520px)", "(max-width: 380px)", "will-change: transform, opacity"].forEach(function (x) { mit(style, x, "flightbull-4-20"); });
  mit(style, "prefers-reduced-motion: reduce");
  mit(style, "transition: none !important; animation: none !important;");

  // Stapel oben rechts: oberste Karte ist der nächste Spieler, höchstens drei sichtbar, Rest als +N
  const zone = holeFunktion(ui, "spielerZoneHtml");
  mit(zone, "for (let k = 1; k < n; k++) {");
  mit(zone, "const i = (aktiv + k) % n;");
  mit(zone, "wartend.concat(fertig)");
  mit(zone, "const sichtbar = alle.slice(0, 3);");
  mit(zone, "const mehr = alle.length - sichtbar.length;");
  mit(zone, 'class="spieler-stapel" role="group" aria-label="Nächste Spieler"');
  mit(zone, 'class="spieler-chip stapel-chip');
  mit(zone, "data-tiefe=\"' + tiefe + '\" style=\"--d:' + tiefe");
  mit(zone, 'class="sp-mehr-chip"');
  mit(zone, "weitere Spieler");
  mit(zone, 'class="sp-pfeil"');
  mit(zone, 'aria-hidden="true"');
  // Aktive Karte unten links: Name, "am Zug", Wert mit Label, Legs, letzter Wurf
  mit(zone, 'class="spieler-chip aktiv');
  mit(zone, '<span class="chip-zug">am Zug</span>');
  mit(zone, "spielerWert(spiel, pa)");
  mit(zone, 'class="chip-label"');
  mit(zone, 'class="legs"');
  mit(zone, 'class="chip-letzte"');
  mit(zone, "Noch kein Wurf");
  mit(zone, "avatarHtml(");
  const wert = holeFunktion(ui, "spielerWert");
  ["Rest", "Ziel", "Leben", "Punkte", "Strafpunkte"].forEach(function (x) { mit(wert, '"' + x + '"', "spielerWert"); });
  mit(holeFunktion(ui, "spielerRausStatus"), 'spiel.modus === "killer" && p.leben <= 0');

  // Animation: kritisch gedämpfte Feder (Apple-Prinzip), neue Karte aus dem Stapel, alte zurück, Pfeil
  const feder = holeFunktion(ui, "spFeder");
  mit(feder, "el.animate(");
  mit(feder, "const w = (2 * Math.PI) / response;");
  mit(feder, "Math.exp(-w * t)");
  mit(feder, 'easing: "linear"');
  const zug = holeFunktion(ui, "spZonenZug");
  mit(zug, "const quelle = schonAktiv ? stapelM : (altRects[String(aktiv)] || stapelM);");
  mit(zug, "spFeder(aktivEl");
  mit(zug, "spFeder(karte");
  mit(zug, 'classList.add("sp-flug")');
  mit(zug, 'const pfeil = zone.querySelector(".sp-pfeil")');
  const anim = holeFunktion(ui, "spSpielAnimieren");
  mit(anim, 'window.matchMedia("(prefers-reduced-motion: reduce)").matches');
  mit(anim, "if (S.zugende) return;");
  mit(anim, "spSpielSnap.vorher");
  mit(anim, "if (!ruhig && (neu || wechsel)) spZonenZug(zone, aktiv, neu, wechsel, alt);");
  // Zug-Ende liegt über dem Spiel: Kartenwechsel wird beim Schließen sichtbar nachgeholt
  const ze = holeFunktion(ui, "zugendeFuerErgebnis");
  mit(ze, "spSpielSnap.aktiv = -1;");

  // Einbau: Kompakt-Spiel zeigt die Zone statt der alten Kopfzeile, Teams behalten alles
  const spiel = holeFunktion(ui, "spielHtml");
  mit(spiel, "istTeamModus(spiel) ? teamLeiste(spiel) : spielerZoneHtml(spiel)");
  mit(spiel, "aufnahmeHtml(spiel, p, !istTeamModus(spiel))");
  const aufnahme = holeFunktion(ui, "aufnahmeHtml");
  mit(aufnahme, "const kopf = ohneKopf ? \"\" : '<div class=\"aufnahme-kopf\">");
  const render = holeFunktion(ui, "render");
  mit(render, ".spieler-zone .spieler-chip[data-spieler]");
  mit(render, "spAltDaten = { rects: rects, aktiv:");
  mit(render, "spSpielAnimieren(alterInhalt, laufend, spAltDaten)");
  // Eingabe bleibt darunter: 1–20, Zurück/0/25/50, Doppel/Dreifach
  mit(ui, 'data-aktion="undo"');
  mit(ui, 'data-aktion="daneben"');
  mit(ui, 'data-aktion="wurf" data-seg="\' + n + \'" data-mult="\' + mult + \'"');
  mit(ui, 'data-aktion="wurf" data-seg="25" data-mult="1"');
  mit(ui, 'data-aktion="wurf" data-seg="25" data-mult="2"');
  mit(ui, 'data-aktion="mult" data-wert="2"');
  mit(ui, 'data-aktion="mult" data-wert="3"');
  ohne(zone, "<input");
});


test("Runde 4.21: Weiterspielen, Neue Runde, Spiel beenden statt direktem Endscreen", function () {
  // Stil: drei große Knöpfe übereinander, vorhandene Knopf-Farben, 360 px ohne Scrollen
  mit(index, '<style id="flightbull-4-21">');
  const style = index.slice(index.indexOf('<style id="flightbull-4-21">'), index.indexOf("</style>", index.indexOf('<style id="flightbull-4-21">')));
  [".fb-gewinn-wahl", ".fb-gewinn-stand", ".fb-gewinn-knopf", "flex-direction: column", "width: 100%", "min-height: 58px",
    "min-height: 56px", "text-transform: none", "@media (max-width: 380px)", "@media (max-height: 560px)", "align-items: flex-start"].forEach(function (x) { mit(style, x, "flightbull-4-21"); });
  ohne(style, "#", "flightbull-4-21 nutzt keine neuen Farbwerte");

  // Auswahl: Gewinner-Text oben, darunter die drei Aktionen in der gewünschten Reihenfolge
  const wahl = holeFunktion(ui, "zeigeGewinnWahl");
  mit(wahl, "'<p class=\"ueber\">Spiel beendet</p><h2>' + esc(name) + \" gewinnt</h2>\"");
  mit(wahl, 'class="hinweis fb-gewinn-stand"');
  mit(wahl, 'data-aktion="gewinn-weiter"');
  mit(wahl, '<span class="fb-gewinn-titel">Weiterspielen</span> <span class="fb-gewinn-sub">(nächster Leg)</span>');
  mit(wahl, 'data-aktion="gewinn-neue-runde"');
  mit(wahl, '<span class="fb-gewinn-titel">Neue Runde</span>');
  mit(wahl, "Zur Konfiguration mit denselben Spielern");
  mit(wahl, 'data-aktion="gewinn-ende"');
  mit(wahl, '<span class="fb-gewinn-titel">Spiel beenden</span>');
  mit(wahl, "Endstand mit Statistik und Average");
  mit(wahl, "teamName(gewinner.team)");
  assert.ok(wahl.indexOf('gewinn-weiter') < wahl.indexOf('gewinn-neue-runde') && wahl.indexOf('gewinn-neue-runde') < wahl.indexOf('gewinn-ende'), "Reihenfolge: Weiterspielen, Neue Runde, Spiel beenden");
  // Nicht schließbar wie der bisherige Endscreen: eine der drei Aktionen muss gewählt werden
  mit(wahl, "\n      false\n    );");

  // Verteiler: lokale Spiele zeigen die Auswahl, Online, Turnier, K.o. und Bot-Duell den alten Endscreen
  const verteiler = holeFunktion(ui, "zeigeGewinn");
  mit(verteiler, "if (!gewinnWahlErlaubt(spiel)) { zeigeSieg(); return; }");
  mit(verteiler, "zeigeGewinnWahl();");
  const erlaubt = holeFunktion(ui, "gewinnWahlErlaubt");
  mit(erlaubt, "if (onlineAktiv() || spiel.botDuell || spiel.turnier || spiel.pokal) return false;");
  mit(holeFunktion(ui, "onlineSiegZeigen"), "zeigeSieg();");
  mit(holeFunktion(ui, "ergebnisKarteZurueck"), "zeigeSieg();");

  // Alte Aufrufstellen (lokal) laufen über den Verteiler, Leg-Ende und Zug-Ende bleiben unverändert
  ["wurfEingeben", "dartsUebernehmen", "sprachDartsAusfuehren", "sprachBustAusfuehren", "korrSpeichern"].forEach(function (name) {
    const f = holeFunktion(ui, name);
    mit(f, "zeigeGewinn();", name);
    ohne(f, "zeigeSieg()", name);
  });
  const bot = holeFunktion(ui, "botWurfJetzt");
  mit(bot, 'if (r.spiel.botDuell) { if (r.ereignis === "spiel") zeigeSieg(); return; }');
  mit(bot, 'else if (r.ereignis === "spiel") zeigeGewinn();');
  mit(holeFunktion(ui, "zeigeLeg"), 'data-aktion="modal-zu">Weiter</button>');
  mit(holeFunktion(ui, "zugendeFuerErgebnis"), "zeigeZugende({ art: \"spiel\"");
  mit(ui, "if (S.daten.laufendesSpiel && S.daten.laufendesSpiel.sieger != null) zeigeGewinn();");
  // Der bisherige Endscreen mit Statistik und Average bleibt für „Spiel beenden“ erhalten
  const sieg = holeFunktion(ui, "zeigeSieg");
  ["sieg-undo", "sieg-revanche", "sieg-neu", "sieg-weiter", "ergebnis-teilen", "<table class=\"statistik\">", "schnitt"].forEach(function (x) { mit(sieg, x, "zeigeSieg"); });
  ohne(sieg, "gewinn-", "zeigeSieg bleibt der bisherige Endscreen");

  // Aktionen: Weiterspielen, Neue Runde, Spiel beenden
  mit(ui, 'if (a === "gewinn-weiter") { gewinnWeiterspielen(); return; }');
  mit(ui, 'if (a === "gewinn-neue-runde") { gewinnNeueRunde(); return; }');
  mit(ui, 'if (a === "gewinn-ende") { zeigeSieg(); return; }');

  // Weiterspielen: gleiche Spieler und Einstellungen, Undo geleert, Kartenwechsel über render, Caller normal
  const weiter = holeFunktion(ui, "gewinnWeiterspielen");
  mit(weiter, "neu = L.weiterSpielen(spiel);");
  mit(weiter, "S.daten.laufendesSpiel = neu;");
  mit(weiter, "S.undo = [];");
  mit(weiter, "S.mult = 1;");
  mit(weiter, "schliesseModal();");
  mit(weiter, "speichern();");
  mit(weiter, "render();");
  mit(weiter, "callerNachAufnahme({ aktiv: gewinner }, neu);");
  ohne(weiter, "zeigeSieg", "Weiterspielen zeigt keinen Endscreen");
  ohne(weiter, "spielBeendenArchivieren", "Weiterspielen archiviert nicht");
  ohne(weiter, "S.auswahl", "Weiterspielen ändert die Spielerauswahl nicht");

  // Neue Runde: Ergebnis archivieren, Konfiguration mit denselben Spielern und Einstellungen vorbelegen
  const runde = holeFunktion(ui, "gewinnNeueRunde");
  mit(runde, "spielBeendenArchivieren(spiel);");
  mit(runde, 'S.startAnsicht = "setup";');
  mit(runde, 'S.tab = "spiel";');
  mit(runde, "S.legs = Math.max(1, Math.min(3, Number(spiel.legsBasis || e.legs) || 1));");
  mit(runde, "S.auswahl = spiel.spieler.map(");
  mit(runde, "bot: !!p.bot, stufe: p.stufe || 0");
  mit(runde, "S.handicap[p.name] = { start: hs, extraDarts: ed };");
  mit(runde, "S.hcAuto = !!spiel.handicapAuto;");
  mit(runde, "S.eloAktiv = e.elo !== false;");
  mit(runde, "S.doubleOut = e.doubleOut !== false;");
  mit(runde, "S.doubleIn = !!e.doubleIn;");
  mit(runde, "S.cricketVariante = e.variante === \"cutthroat\" ? \"cutthroat\" : \"standard\";");
  mit(runde, "S.daten.laufendesSpiel = null;");
  mit(runde, "schliesseModal();");
  mit(runde, "speichern();");
  mit(runde, "render();");

  // Spiellogik: weiterSpielen setzt Punkte zurück, lässt Legs und Statistik weiterlaufen
  const logikFn = holeFunktion(logik, "weiterSpielen");
  mit(logikFn, "if (!spiel.legsBasis) spiel.legsBasis = zielAlt;");
  mit(logikFn, "spiel.einstellungen.legs = Math.max(zielAlt, gewinnerLegs) + 1;");
  mit(logikFn, "spiel.sieger = null;");
  mit(logikFn, "naechstesLeg(spiel, gewinner);");
  mit(holeFunktion(logik, "naechstesLeg"), "legZuruecksetzen(spiel);");
  mit(logik, "weiterSpielen: weiterSpielen,");
});


test("Runde 4.22: Wurf-Analyse mit Kamera, Skelett, Handpfad, Vergleich und Tipps", function () {
  const wurf = fs.readFileSync(path.join(APP, "web/wurf.js"), "utf8");
  // Oberfläche und Einbindung
  mit(index, '<style id="flightbull-4-22">', "index.html");
  mit(index, '<div id="wurf" class="wurf" role="dialog" aria-modal="true" aria-label="Wurf-Analyse" hidden></div>', "index.html");
  mit(index, '<script src="wurf.js"></script>', "index.html");
  mit(index, "background: #17181C; color: #F4F5F7;", "index.html");
  mit(index, "background: #E63E4A; border-color: #E63E4A; color: #fff;", "index.html");
  mit(index, ".wurf-buehne", "index.html");
  mit(index, ".wurf-countdown", "index.html");
  // Einstieg aus der App, auch aus dem Startbildschirm
  mit(ui, 'class="modus-zeile wurf-einstieg" data-aktion="wurf-oeffnen"', "ui.js");
  mit(ui, "Skelett, Handpfad &amp; Tipps zur Wurfbewegung", "ui.js");
  mit(ui, "'<button type=\"button\" class=\"knopf leise\" data-aktion=\"wurf-oeffnen\">Wurf-Analyse</button>'", "ui.js");
  mit(ui, 'if (a === "wurf-oeffnen") {', "ui.js");
  mit(ui, 'if (a && a.indexOf("wurf-") === 0) {', "ui.js");
  mit(ui, "if (window.FlightBullWurf) window.FlightBullWurf.aktion(a, el);", "ui.js");
  mit(ui, 'if (e.key === "Escape" && window.FlightBullWurf && window.FlightBullWurf.istOffen()) {', "ui.js");
  mit(ui, "if (window.FlightBullWurf) window.FlightBullWurf.aufraeumen();", "ui.js");
  // Wurf-Modul: lokal, ohne Netz, ohne Pro-Schranke, auf Deutsch und Englisch
  mit(wurf, 'import("./pose/vision_bundle.mjs")', "wurf.js");
  mit(wurf, 'FilesetResolver.forVisionTasks("pose/wasm")', "wurf.js");
  mit(wurf, 'modelAssetPath: "pose/pose_landmarker_lite.task"', "wurf.js");
  mit(wurf, 'runningMode: "VIDEO", numPoses: 1', "wurf.js");
  mit(wurf, 'detectForVideo(video, jetzt)', "wurf.js");
  mit(wurf, 'delegate: "GPU"', "wurf.js");
  mit(wurf, 'delegate: "CPU"', "wurf.js");
  mit(wurf, "window.FlightBullWurf = {", "wurf.js");
  mit(wurf, 'titel: "Wurf-Analyse"', "wurf.js");
  mit(wurf, 'titel: "Throw analysis"', "wurf.js");
  mit(wurf, "tippsTitel: \"Tipps für deinen Wurf\"", "wurf.js");
  mit(wurf, 'tippsTitel: "Tips for your throw"', "wurf.js");
  mit(wurf, "nochEinWurf: \"Noch ein Wurf\"", "wurf.js");
  mit(wurf, "vergleichen: \"Zwei Würfe vergleichen\"", "wurf.js");
  mit(wurf, "vergleichAlt", "wurf.js");
  mit(wurf, "legendeRot", "wurf.js");
  mit(wurf, "legendeWeiss", "wurf.js");
  mit(wurf, "L.wurfAuswerten", "wurf.js");
  mit(wurf, "L.wurfVergleichen", "wurf.js");
  mit(wurf, "L.wurfBester", "wurf.js");
  mit(wurf, 'navigator.mediaDevices.getUserMedia', "wurf.js");
  ohne(wurf, "http://", "wurf.js");
  ohne(wurf, "https://", "wurf.js");
  ohne(wurf, "/api/", "wurf.js");
  ohne(wurf, "fetch(", "wurf.js");
  ohne(wurf, "proAktiv", "wurf.js");
  ohne(wurf, "proGesperrt", "wurf.js");
  ohne(wurf, "FlightBullPro", "wurf.js");
  ohne(wurf, "—", "wurf.js");
  // Logik exportiert und wird nur aus den erkannten Punkten berechnet
  for (const name of ["wurfAuswerten", "wurfVergleichen", "wurfBester", "WURF_KNOCHEN", "WURF_GELENKE"]) {
    mit(logik, "  " + name + ": " + name, "logik.js Export");
  }
  mit(logik, "releaseT: Math.round(glatt[r].t),", "logik.js");
  const auswerten = holeFunktion(logik, "wurfAuswerten");
  mit(auswerten, "if (roh.length < 4) return leer(\"zu_kurz\");");
  mit(auswerten, 'return leer("keine_pose");');
  mit(auswerten, 'return leer("keine_bewegung");');
  ohne(auswerten, "km/h =", "logik.js");
  // Service Worker und Server liefern das neue Modul aus; Pose-Dateien bleiben ausserhalb der Shell
  mit(sw, '"ui.js",\n  "wurf.js",', "sw.js");
  ohne(sw, "pose_landmarker", "sw.js");
  mit(appPy, '"/wurf.js": ("wurf.js", "text/javascript; charset=utf-8")', "app.py");
  mit(appPy, 'pfad.startswith("/pose/")', "app.py");
  mit(bauen, '"$WEB/wurf.js"', "bauen.sh");
  mit(bauen, "pose", "bauen.sh");
  // Lokale Pose-Dateien liegen im Web-Ordner
  for (const datei of ["vision_bundle.mjs", "pose_landmarker_lite.task", "wasm/vision_wasm_internal.js", "wasm/vision_wasm_internal.wasm", "LICENSE-APACHE-2.0.txt", "HINWEIS.txt"]) {
    assert.ok(fs.existsSync(path.join(APP, "web/pose", datei)), "web/pose fehlt: " + datei);
  }
  const hinweis = fs.readFileSync(path.join(APP, "web/pose/HINWEIS.txt"), "utf8");
  mit(hinweis, "MediaPipe", "HINWEIS.txt");
  mit(hinweis, "Apache", "HINWEIS.txt");
});

test("Runde 4.23: Rollende Ziffern auf allen Score-Anzeigen, reduzierte Bewegung respektiert", function () {
  // Stil: neue Roll-Klassen, 380 ms, Richtungen, reduzierte Bewegung
  mit(index, '<style id="flightbull-4-23">', "index.html");
  const block = index.slice(index.indexOf('<style id="flightbull-4-23">'));
  const css = block.slice(0, block.indexOf("</style>"));
  mit(css, ".fb-roll-zelle", "index.html");
  mit(css, "fbRollRunter 380ms", "index.html");
  mit(css, "fbRollHoch 380ms", "index.html");
  mit(css, "@media (prefers-reduced-motion: reduce)", "index.html");
  mit(css, "animation: none !important", "index.html");
  ohne(css, "#E63E4A", "index.html");
  ohne(css, "#17181C", "index.html");
  ohne(css, "background", "index.html");
  // Roll-Logik in ui.js: Zerlegung über L.rollZerlegen, neue Zahl sofort im DOM
  mit(ui, "L.rollZerlegen(alt, neu)", "ui.js");
  mit(ui, "prefers-reduced-motion: reduce", "ui.js");
  mit(ui, 'data-richtung', "ui.js");
  mit(ui, "--fb-roll-h", "ui.js");
  mit(ui, "fb-roll-zelle fb-roll-stand", "ui.js");
  mit(ui, "fbRollZahl(rest, alt.rest.textContent, rest.textContent)", "ui.js");
  mit(ui, "fbRollZahl(wert, alt.werte[id], wert.textContent)", "ui.js");
  mit(ui, "fbRollZahl(el, alt.team[i], el.textContent)", "ui.js");
  mit(ui, "fbRollZahl(gross, alt.gross.textContent, gross.textContent)", "ui.js");
  mit(ui, "fbRollZahl(b, alt.grossChips[id], b.textContent)", "ui.js");
  mit(ui, "fbRollZahl(el, alt.leg, el.textContent)", "ui.js");
  mit(ui, "fbRollPips(legs, alt.legs[id], legs.textContent)", "ui.js");
  mit(ui, "fbRollPips(el, alt.teamLegs[i], el.textContent)", "ui.js");
  mit(ui, "alterInhalt.querySelectorAll(\".team-legs\")", "ui.js");
  mit(ui, 'Array.prototype.map.call(alterInhalt.querySelectorAll(".team-punkte"), function (el) { return el.textContent; })', "ui.js");
  mit(ui, "el.getClientRects().length === 0", "ui.js");
  // Markup: Zuordnung der Anzeigen zu Spieler, Team und Leg
  mit(ui, 'class="rest-zahl\' + zielKlasse + \'" data-spieler="\' + spiel.aktiv', "ui.js");
  mit(ui, '" data-spieler="\' + i + \'"><span class="gross-chip-name">', "ui.js");
  mit(ui, '" data-spieler="\' + spiel.aktiv + \'">\' + w.zahl', "ui.js");
  mit(ui, 'Leg <span class="fb-leg-nr">\' + spiel.leg + \'</span> · Best of ', "ui.js");
  mit(ui, 'Leg <span class="fb-leg-nr">\' + spiel.leg + \'</span> · \' : "") + esc(regeln)', "ui.js");
  mit(ui, 'fbRollen(alterInhalt, { rest: altRest, werte: altWerte, legs: altLegs, team: altTeam, teamLegs: altTeamLegs, gross: altGross, grossChips: altGrossChips, leg: altLeg })', "ui.js");
  // Version bleibt 4.18
  mit(ui, 'const VERSION = "4.18"', "ui.js");
});

test("Runde 4.24: Ein Schiebeschalter (role=switch, aria-checked) für die ganze App", function () {
  // Stil: Pille, Knopf, Akzentfarbe an, Grau aus, 44 px Tap-Ziel, Fokus, reduzierte Bewegung
  mit(index, '<style id="flightbull-4-24">', "index.html");
  const block = index.slice(index.indexOf('<style id="flightbull-4-24">'));
  const css = block.slice(0, block.indexOf("</style>"));
  mit(css, ".fb-sw {", "index.html");
  mit(css, ".fb-sw-spur {", "index.html");
  mit(css, ".fb-sw-knopf {", "index.html");
  mit(css, "min-height: 44px", "index.html");
  mit(css, "border-radius: 999px", "index.html");
  mit(css, "background: #E63E4A", "index.html");
  mit(css, "background: #3a3c43", "index.html");
  mit(css, "transform: translateX(20px)", "index.html");
  mit(css, 'body[data-theme="flightbull"] .fb-sw-spur { border-radius: 999px !important; }', "index.html");
  mit(css, 'body[data-theme="flightbull"] .fb-sw-knopf { border-radius: 50% !important; }', "index.html");
  mit(css, ".fb-sw:focus-visible", "index.html");
  mit(css, "outline: 2px solid #F4F5F7", "index.html");
  mit(css, "@media (prefers-reduced-motion: reduce)", "index.html");
  mit(css, "transition: none !important", "index.html");
  ohne(css, "#17181C", "index.html");
  // Bauteil wirklich ausführen: Zustand, ARIA, Attribute
  const quelle = holeFunktion(ui, "schalterHtml");
  const escH = function (v) { return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); };
  const schalterHtml = new Function("esc", quelle + "; return schalterHtml;")(escH);
  const an = schalterHtml(true, "ton-toggle", { label: "Ton bei 180 und bestem Leg" });
  mit(an, 'class="fb-sw an"', "schalterHtml");
  mit(an, 'role="switch"', "schalterHtml");
  mit(an, 'aria-checked="true"', "schalterHtml");
  mit(an, 'type="button" data-aktion="ton-toggle"', "schalterHtml");
  mit(an, '<button class="fb-sw an"', "schalterHtml");
  mit(an, 'aria-label="Ton bei 180 und bestem Leg"', "schalterHtml");
  mit(an, '<span class="fb-sw-spur" aria-hidden="true"><span class="fb-sw-knopf"></span></span>', "schalterHtml");
  ohne(an, "aria-pressed", "schalterHtml");
  const aus = schalterHtml(false, "ton-toggle", { label: "Ton" });
  mit(aus, 'class="fb-sw"', "schalterHtml");
  mit(aus, 'aria-checked="false"', "schalterHtml");
  ohne(aus, "fb-sw an", "schalterHtml");
  const mitWert = schalterHtml(true, "spiel-option", { wert: "caller", label: "Caller (Ansage)" });
  mit(mitWert, 'data-aktion="spiel-option"', "schalterHtml");
  mit(mitWert, 'data-wert="caller"', "schalterHtml");
  const gesperrt = schalterHtml(false, "online-elo", { label: "Elo zählen", gesperrt: " disabled" });
  mit(gesperrt, " disabled>", "schalterHtml");
  const stumm = schalterHtml(true, null, { label: "Elo zählen" });
  mit(stumm, "<span ", "schalterHtml");
  mit(stumm, 'aria-checked="true"', "schalterHtml");
  mit(stumm, 'aria-disabled="true"', "schalterHtml");
  // Animation: 220 ms mit leichtem Einrasten, Farbe blendet mit, reduzierte Bewegung aus
  mit(ui, "function fbSchalterAnimieren(wurzel, vorher, fokusSchluessel)", "ui.js");
  mit(ui, "function fbSchalterGleiten(el, altAn, neuAn)", "ui.js");
  mit(ui, 'duration: 220, easing: "cubic-bezier(.34, 1.22, .64, 1)"', "ui.js");
  mit(ui, 'duration: 200, easing: "ease-out"', "ui.js");
  mit(ui, 'if (fbRollRuhig() || !el || typeof el.animate !== "function") return;', "ui.js");
  mit(ui, "fbSchalterAnimieren(alterInhalt, altSchalter, altFokusSchalter);", "ui.js");
  mit(ui, "fbSchalterAnimieren(el, altSchalter, altFokusSchalter);", "ui.js");
  mit(ui, "fokusZiel.focus({ preventScroll: true })", "ui.js");
  mit(ui, "if (!(altFokusSchalter && el.contains(document.activeElement))) {", "ui.js");
  // Überall das eine Bauteil: keine alten .schalter-Buttons mehr
  ohne(ui, 'class="schalter ', "ui.js");
  ["online-elo", "hc-auto", "wurfbild-toggle", "saison-doubleout", "elo-toggle", "double-out", "double-in", "spiel-wurfbild", "spiel-option", "spiel-elo", "turnier-elo", "ton-toggle", "ich-pro-toggle", "pro-lokal-toggle", "coach-pro-aus", "plan-erledigt"].forEach(function (aktion) {
    mit(ui, '"' + aktion + '"', "ui.js");
  });
  mit(ui, 'schalterHtml(an, "spiel-option", { wert: key, label: titel })', "ui.js");
  mit(ui, 'zeile("caller", "Caller (Ansage)"', "ui.js");
  mit(ui, 'schalterHtml(!!er, "plan-erledigt"', "ui.js");
  mit(ui, 'schalterHtml(pro, "pro-lokal-toggle"', "ui.js");
  mit(ui, 'schalterHtml(true, "coach-pro-aus"', "ui.js");
  mit(ui, 'schalterHtml(pro, "ich-pro-toggle"', "ui.js");
  mit(ui, 'schalterHtml(an, "ton-toggle"', "ui.js");
  mit(ui, 'schalterHtml(!ohneElo, "spiel-elo"', "ui.js");
  mit(ui, 'schalterHtml(!!o.elo, "online-elo"', "ui.js");
  mit(ui, 'schalterHtml(S.doubleOut, "double-out"', "ui.js");
  mit(ui, 'schalterHtml(S.doubleIn, "double-in"', "ui.js");
  // Version bleibt 4.18
  mit(ui, 'const VERSION = "4.18"', "ui.js");
});

if (fehler) {
  console.error("\n" + fehler + " Test(s) fehlgeschlagen, " + anzahl + " grün.");
  process.exit(1);
}
console.log("\n" + anzahl + " Tests grün.");
