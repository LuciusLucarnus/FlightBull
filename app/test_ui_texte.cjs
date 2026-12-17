"use strict";

/* Selbsttest der 4.11-Oberflächentexte. Aufruf: node test_ui_texte.cjs */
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

test("Version 4.11 und versionCode 33 sind überall gesetzt", function () {
  mit(ui, 'const VERSION = "4.11";', "ui.js");
  mit(lokal, 'const VERSION = "4.11";', "lokal.js");
  mit(index, 'id="markeVersion">V 4.11<', "index.html");
  mit(sw, 'const CACHE = "flightbull-shell-4.11.0";', "sw.js");
  mit(appPy, 'VERSION = "4.11"', "app.py");
  mit(bauen, 'VERSION_NAME="4.11"\nVERSION_CODE=33', "bauen.sh");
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

if (fehler) {
  console.error("\n" + fehler + " Test(s) fehlgeschlagen, " + anzahl + " grün.");
  process.exit(1);
}
console.log("\n" + anzahl + " Tests grün.");
