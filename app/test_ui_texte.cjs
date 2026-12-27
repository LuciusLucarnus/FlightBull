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

test("Version 4.14 und versionCode 35 sind überall gesetzt", function () {
  mit(ui, 'const VERSION = "4.14";', "ui.js");
  mit(lokal, 'const VERSION = "4.14";', "lokal.js");
  mit(index, 'id="markeVersion">V 4.14<', "index.html");
  mit(sw, 'const CACHE = "flightbull-shell-4.14.0";', "sw.js");
  mit(appPy, 'VERSION = "4.14"', "app.py");
  mit(bauen, 'VERSION_NAME="4.14"\nVERSION_CODE=35', "bauen.sh");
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

if (fehler) {
  console.error("\n" + fehler + " Test(s) fehlgeschlagen, " + anzahl + " grün.");
  process.exit(1);
}
console.log("\n" + anzahl + " Tests grün.");
