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

test("Version 4.17 und versionCode 37 sind überall gesetzt", function () {
  mit(ui, 'const VERSION = "4.17";', "ui.js");
  mit(lokal, 'const VERSION = "4.17";', "lokal.js");
  mit(index, 'id="markeVersion">V 4.17<', "index.html");
  mit(sw, 'const CACHE = "flightbull-shell-4.17.0";', "sw.js");
  mit(appPy, 'VERSION = "4.17"', "app.py");
  mit(bauen, 'VERSION_NAME="4.17"\nVERSION_CODE=37', "bauen.sh");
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
  mit(neu, 'data-aktion="saison-doubleout"');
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


if (fehler) {
  console.error("\n" + fehler + " Test(s) fehlgeschlagen, " + anzahl + " grün.");
  process.exit(1);
}
console.log("\n" + anzahl + " Tests grün.");
