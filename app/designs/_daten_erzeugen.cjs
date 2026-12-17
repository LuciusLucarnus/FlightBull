"use strict";
/* Erzeugt Beispieldaten für die Screenshot-Galerie (app/designs/_daten.json). */
const fs = require("fs");
const path = require("path");
const L = require("../web/logik.js");

// Fester Zufallsgenerator, damit die Galerie-Daten bei jedem Lauf gleich bleiben.
let __seed = 20261216;
Math.random = function () {
  __seed = (__seed * 1664525 + 1013904223) >>> 0;
  return __seed / 4294967296;
};

function simBisFertig(opt, max) {
  let s = L.neuesSpiel(opt);
  let n = 0;
  while (s.sieger === null && n < (max || 20000)) {
    s = L.wurf(s, L.botWurf(s)).spiel;
    n++;
  }
  if (s.sieger === null) throw new Error("Simulation nicht fertig: " + JSON.stringify(opt));
  return s;
}

/* ---------- Verlauf ---------- */
const verlaufDefs = [
  { opt: { modus: "x01", spieler: ["Anna", "Ida Eisern"], start: 501, doubleOut: true, legs: 3, wurfbild: true }, tage: 0, tag: 16, stunde: 20 },
  { opt: { modus: "x01", spieler: ["Anna", "Luke Littler"], start: 501, doubleOut: true, legs: 1, wurfbild: true }, tage: 0, tag: 16, stunde: 18 },
  { opt: { modus: "x01", spieler: ["Luke Littler", "Luke Humphries"], start: 501, doubleOut: true, legs: 1, wurfbild: true }, tage: 0, tag: 16, stunde: 17 },
  { opt: { modus: "x01", spieler: ["Ben", "Mara Meisterhand"], start: 501, doubleOut: true, legs: 1, wurfbild: true }, tage: 0, tag: 15, stunde: 20 },
  { opt: { modus: "x01", spieler: ["Anna", "Bot Mittel"], start: 501, doubleOut: true, legs: 3, wurfbild: true }, tage: 1 },
  { opt: { modus: "x01", spieler: ["Ben", "Bot Stark"], start: 501, doubleOut: true, legs: 3, wurfbild: true }, tage: 2 },
  { opt: { modus: "x01", spieler: ["Anna", "Ben", "Clara"], start: 501, doubleOut: true, legs: 2, wurfbild: true }, tage: 3 },
  { opt: { modus: "cricket", spieler: ["Anna", "Bot Mittel"] }, tage: 4 },
  { opt: { modus: "cricket", spieler: ["Ben", "Bot Leicht"] }, tage: 5 },
  { opt: { modus: "clock", spieler: ["Anna", "Clara"], wurfbild: true }, tage: 6 },
  { opt: { modus: "clock", nurDoppel: true, spieler: ["Clara", "Bot Mittel"], wurfbild: true }, tage: 7 },
  { opt: { modus: "killer", spieler: ["Anna", "Ben", "Bot Mittel"] }, tage: 8 },
  { opt: { modus: "x01", spieler: ["David", "Bot Mittel"], start: 501, doubleOut: true, legs: 2, wurfbild: true }, tage: 9 },
  { opt: { modus: "x01", spieler: ["Anna", "Bot Leicht"], start: 501, doubleOut: true, wurfbild: true }, tage: 10 },
  { opt: { modus: "cricket", spieler: ["Clara", "Bot Stark"] }, tage: 11 },
  { opt: { modus: "clock", spieler: ["Ben", "Bot Leicht"], wurfbild: true }, tage: 12 },
  { opt: { modus: "killer", spieler: ["Ben", "Clara", "Bot Leicht"] }, tage: 14 },
  { opt: { modus: "x01", spieler: ["Clara", "Bot Mittel"], start: 501, doubleOut: true, wurfbild: true }, tage: 15 },
  { opt: { modus: "x01", spieler: ["David", "Bot Stark"], start: 301, doubleOut: true, wurfbild: true }, tage: 16 },
  { opt: { modus: "clock", nurDoppel: true, spieler: ["Anna", "Bot Leicht"], wurfbild: true }, tage: 17 }
];
const verlauf = [];
verlaufDefs.forEach(function (def, i) {
  const s = simBisFertig(def.opt);
  const e = L.archivEintrag(s);
  const ende = new Date(Date.UTC(2026, 11, def.tag != null ? def.tag : 15 - def.tage, def.stunde != null ? def.stunde : 17 + (i % 4), 10 + (i * 7) % 45, 0));
  const start = new Date(ende.getTime() - (18 + (i * 5) % 30) * 60000);
  e.id = "smp-" + String(i + 1).padStart(2, "0");
  if (def.tag === 16 && def.stunde === 17) { e.turnier = null; e.profiBotDuell = true; }
  e.gestartet = start.toISOString();
  e.beendet = ende.toISOString();
  // Plausible Leg-Dauern für die Galerie (die Simulation läuft in Millisekunden).
  (e.legVerlauf || []).forEach(function (lv, li) { lv.dauer = 92 + ((i * 37 + li * 43) % 138); });
  verlauf.push(e);
  console.log("Spiel " + (i + 1) + ": " + L.modusName(s) + " -> Sieger " + e.sieger);
});

/* ---------- Dart-Sets, Abzeichen, Aufwärm-Berichte und lokale Online-Ligen ---------- */
const dartSetEigen = { id: "eigen", name: "Meine Steeldarts", art: "eigen" };
const dartSetLeih = { id: "leih-aaron", name: "Leihdarts von Aaron", art: "leih" };
verlauf.forEach(function (e, i) {
  e.dartSet = i % 3 === 1 ? dartSetLeih : dartSetEigen;
});
// Ein sauberes 501-Leg mit zwei 180ern für den Jahresrückblick (leih-aaron, damit der eigen-Geist unberührt bleibt).
let spiel180 = L.neuesSpiel({ modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], start: 501, doubleOut: true, legs: 1, wurfbild: true });
function wirfFolge(s, folge) {
  folge.forEach(function (x) { s = L.wurf(s, x).spiel; });
  return s;
}
const daneben = { daneben: true };
spiel180 = wirfFolge(spiel180, [
  { segment: 20, mult: 3 }, { segment: 20, mult: 3 }, { segment: 20, mult: 3 }, daneben, daneben, daneben,
  { segment: 20, mult: 3 }, { segment: 20, mult: 3 }, { segment: 20, mult: 3 }, daneben, daneben, daneben,
  { segment: 20, mult: 3 }, { segment: 19, mult: 3 }, { segment: 12, mult: 2 }
]);
const e180 = L.archivEintrag(spiel180);
e180.id = "smp-21";
e180.dartSet = dartSetLeih;
e180.gestartet = "2026-12-16T19:12:00.000Z";
e180.beendet = "2026-12-16T19:26:00.000Z";
(e180.legVerlauf || []).forEach(function (lv) { lv.dauer = 84; });
verlauf.push(e180);
const abzeichen = [];
const bisherigeSpiele = [];
verlauf.slice().reverse().forEach(function (e) {
  L.abzeichenNeu(bisherigeSpiele, e, abzeichen).forEach(function (b) { abzeichen.push(b); });
  bisherigeSpiele.push(e);
});
if (!abzeichen.some(function (b) { return b.id === "erster180"; })) {
  abzeichen.unshift({ spieler: "Anna", id: "erster180", titel: L.abzeichenInfo("erster180").titel, text: L.abzeichenInfo("erster180").text, datum: "2026-12-14T19:20:00.000Z", spielId: "smp-01" });
}
if (!abzeichen.some(function (b) { return b.id === "dreiLegs"; })) {
  abzeichen.unshift({ spieler: "Ben", id: "dreiLegs", titel: L.abzeichenInfo("dreiLegs").titel, text: L.abzeichenInfo("dreiLegs").text, datum: "2026-12-13T19:10:00.000Z", spielId: "smp-02" });
}
console.log("Abzeichen: " + abzeichen.map(function (b) { return b.titel + " (" + b.spieler + ")"; }).join(", "));
const aufwaermBerichte = [
  { datum: "2026-12-14T18:05:00.000Z", darts: 50, treffer: 34, quote: 34 / 50, dauer: 260, note: "Stark! Dein Arm ist warm.", uebungen: [] },
  { datum: "2026-12-12T17:40:00.000Z", darts: 50, treffer: 27, quote: 27 / 50, dauer: 275, note: "Guter Aufwärm-Start – bleib dran.", uebungen: [] }
];
const onlineLigaSpiele = [
  { id: "ol-1", datum: 1797000000, modus: "x01", team: false, spieler: ["Anna", "Ben"], legs: [2, 1], sieger: "Anna" },
  { id: "ol-2", datum: 1797086400, modus: "x01", team: false, spieler: ["Ben", "Clara"], legs: [2, 0], sieger: "Ben" },
  { id: "ol-3", datum: 1797172800, modus: "x01", team: false, spieler: ["Clara", "Anna"], legs: [1, 2], sieger: "Anna" }
];
const onlineLigen = {
  "K7M2Q": {
    name: "Saison 1",
    saison: 1,
    punkteSieg: 2,
    stand: "2026-12-14T20:10:00.000Z",
    tabelle: L.onlineLigaTabelle({ punkteSieg: 2, spiele: onlineLigaSpiele }),
    wochenliga: [
      { name: "Ben", woche: "2026-W51", punkte: 210, stufe: "silber" },
      { name: "Clara", woche: "2026-W51", punkte: 140, stufe: "silber" }
    ]
  }
};

/* ---------- Laufende Spiele für Screenshots ---------- */
/* Sucht einen Zustand, in dem der Mensch (Anna, Index 0) am Zug ist und
   noch kein Dart liegt. So startet beim Screenshot kein Bot-Timer. */
function findeZustand(opt, bedarf, versuche) {
  for (let v = 0; v < (versuche || 300); v++) {
    let s = L.neuesSpiel(opt);
    let n = 0;
    while (s.sieger === null && n < 30000) {
      if (bedarf(s)) return s;
      s = L.wurf(s, L.botWurf(s)).spiel;
      n++;
    }
  }
  throw new Error("Kein passender Zustand gefunden: " + JSON.stringify(opt));
}

const x01 = findeZustand(
  { modus: "x01", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }], start: 501, doubleOut: true, wurfbild: true },
  function (s) {
    return s.aktiv === 0 && s.aufnahme.length === 0 && s.spieler[0].punkte <= 170 && s.spieler[0].punkte >= 72 &&
      L.checkout(s.spieler[0].punkte, true) && s.spieler[1].punkte >= 60 && s.spieler[0].stats.darts >= 6;
  }
);
// Handicap-Spiel für die Galerie: Anna startet mit 401 und hat einen Extra-Dart.
x01.einstellungen.handicap = true;
x01.einstellungen.elo = false;
x01.einstellungen.wurfbild = true;
x01.spieler[0].handicapStart = 401;
x01.spieler[0].startPunkte = 401;
x01.spieler[0].extraDarts = 1;
x01.spieler[0].handicap = true;
x01.spieler[1].startPunkte = 501;
x01.aufnahmeStart = { punkte: x01.spieler[0].punkte, eingestiegen: false, ziel: 0 };
console.log("X01-Stand: Anna " + x01.spieler[0].punkte + " (Handicap 401, +1 Dart), Bot " + x01.spieler[1].punkte + ", aktiv " + x01.aktiv);

// Ruhiger Spielstand für die Sprach-Eingabe: Anna ist dran und hat genug Rest für 180.
const sprache = findeZustand(
  { modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], start: 501, doubleOut: true, wurfbild: true },
  function (s) {
    return s.aktiv === 0 && s.aufnahme.length === 0 && s.spieler[0].punkte >= 220 && s.spieler[0].punkte <= 400 &&
      s.spieler[0].stats.aufnahmen >= 3 && s.spieler[1].punkte >= 150;
  }
);
console.log("Sprach-Stand: Anna " + sprache.spieler[0].punkte + ", Ben " + sprache.spieler[1].punkte + ", aktiv " + sprache.aktiv);

const cricket = findeZustand(
  { modus: "cricket", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }] },
  function (s) {
    const a = s.spieler[0], b = s.spieler[1];
    const ma = Object.values(a.marks).reduce(function (x, y) { return x + y; }, 0);
    const mb = Object.values(b.marks).reduce(function (x, y) { return x + y; }, 0);
    return s.aktiv === 0 && s.aufnahme.length === 0 && ma >= 5 && mb >= 3 && a.punkte > 0 && a.punkte < 120;
  }
);
console.log("Cricket-Stand: Anna " + cricket.spieler[0].punkte + " Punkte, aktiv " + cricket.aktiv + ", Marken " + JSON.stringify(cricket.spieler[0].marks));

const clock = findeZustand(
  { modus: "clock", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }], wurfbild: true },
  function (s) {
    return s.aktiv === 0 && s.aufnahme.length === 0 && s.spieler[0].ziel >= 5 && s.spieler[0].ziel <= 9 && s.spieler[1].ziel >= 4;
  }
);
console.log("Clock-Stand: Anna " + clock.spieler[0].ziel + ", Bot " + clock.spieler[1].ziel + ", aktiv " + clock.aktiv);

const doppel = findeZustand(
  { modus: "clock", nurDoppel: true, spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }], wurfbild: true },
  function (s) {
    return s.aktiv === 0 && s.aufnahme.length === 0 && s.spieler[0].ziel >= 3 && s.spieler[0].ziel <= 7 && s.spieler[1].ziel >= 2;
  }
);
console.log("Doppel-Stand: Anna " + doppel.spieler[0].ziel + ", Bot " + doppel.spieler[1].ziel + ", aktiv " + doppel.aktiv);

const killer = findeZustand(
  { modus: "killer", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }] },
  function (s) {
    return s.aktiv === 0 && s.aufnahme.length === 0 && s.spieler[0].killer && s.spieler[0].leben >= 2 &&
      s.spieler[0].punkte >= 2 && s.spieler[1].leben > 0 && s.spieler[1].leben < 5;
  }
);
console.log("Killer-Stand: " + killer.spieler.map(function (p) { return p.name + " L" + p.leben + " P" + p.punkte + (p.killer ? "*" : ""); }).join(", ") + ", aktiv " + killer.aktiv);

// Sieg-Modal: laufendes 501-Spiel, Anna steht bei 40
const sieg = findeZustand(
  { modus: "x01", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }], start: 501, doubleOut: true },
  function (s) {
    return s.aktiv === 0 && s.aufnahme.length === 0 && s.spieler[0].stats.darts >= 12 &&
      s.spieler[0].punkte <= 170 && s.spieler[0].punkte > 40 && s.spieler[1].punkte > 60;
  }
);
sieg.spieler[0].punkte = 40;
sieg.aufnahmeStart.punkte = 40;
sieg.aufnahme = [];
console.log("Sieg-Stand: Anna 40 (vorher " + sieg.spieler[0].punkte + "), aktiv " + sieg.aktiv);

/* ---------- Neue Modi ---------- */
const cricketCutthroat = findeZustand(
  { modus: "cricket", variante: "cutthroat", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }] },
  function (s) {
    const a = s.spieler[0], b = s.spieler[1];
    const ma = Object.values(a.marks || {}).reduce(function (x, y) { return x + y; }, 0);
    const mb = Object.values(b.marks || {}).reduce(function (x, y) { return x + y; }, 0);
    return s.aktiv === 0 && s.aufnahme.length === 0 && ma >= 4 && mb >= 3 && a.punkte >= 25 && b.punkte >= 25;
  }
);
console.log("Cut-Throat-Stand: Anna " + cricketCutthroat.spieler[0].punkte + " P., Bot " + cricketCutthroat.spieler[1].punkte + " P.");

const t121 = findeZustand(
  { modus: "training121", verfehlt: "zurueck", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }], wurfbild: true },
  function (s) {
    const a = s.spieler[0];
    return s.aktiv === 0 && s.aufnahme.length === 0 && a.hoechstes >= 123 && a.hoechstes <= 126 && a.versuche >= 3 && a.versuche <= 6 && a.dartsImZiel === 0;
  }
);
console.log("121-Stand: Anna Ziel " + t121.spieler[0].ziel + ", Bestes " + t121.spieler[0].hoechstes + ", Versuch " + (t121.spieler[0].versuche + 1));

const bobs27 = findeZustand(
  { modus: "bobs27", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }], wurfbild: true },
  function (s) {
    const a = s.spieler[0], b = s.spieler[1];
    return s.aktiv === 0 && s.aufnahme.length === 0 && a.ziel >= 4 && a.ziel <= 12 && a.punkte >= 45 && a.punkte <= 180 && b.ziel >= 3;
  }
);
console.log("Bob's-27-Stand: Anna " + bobs27.spieler[0].punkte + " P., Ziel D" + (bobs27.spieler[0].ziel + 1) + ", Bot " + bobs27.spieler[1].punkte + " P.");

const catch40 = findeZustand(
  { modus: "catch40", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }], wurfbild: true },
  function (s) {
    const a = s.spieler[0];
    return s.aktiv === 0 && s.aufnahme.length === 0 && a.ziel >= 70 && a.ziel <= 96 && a.gesamt >= 8 && a.catchDarts === 0 && a.catchBesuche === 0 && a.punkte === a.ziel;
  }
);
console.log("Catch-40-Stand: Anna Ziel " + catch40.spieler[0].ziel + ", " + catch40.spieler[0].gesamt + " P.");

const shanghai = findeZustand(
  { modus: "shanghai", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }], wurfbild: true },
  function (s) {
    const a = s.spieler[0], b = s.spieler[1];
    return s.aktiv === 0 && s.aufnahme.length === 0 && a.ziel >= 6 && a.ziel <= 14 && a.punkte >= 90 && b.ziel >= 4 && !a.fertig;
  }
);
console.log("Shanghai-Stand: Anna Ziel " + shanghai.spieler[0].ziel + ", " + shanghai.spieler[0].punkte + " P., Bot " + shanghai.spieler[1].punkte + " P.");

const elimination = findeZustand(
  { modus: "elimination", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }, { name: "Ben" }] },
  function (s) {
    const a = s.spieler[0], b = s.spieler[1], c = s.spieler[2];
    return s.aktiv === 0 && s.aufnahme.length === 0 && a.stats.aufnahmen >= 3 && a.punkte >= 50 && a.punkte <= 450 &&
      b.punkte >= 40 && b.punkte <= 250 && c.punkte >= 40 && c.punkte <= 450 && b.punkte !== c.punkte;
  }
);
console.log("Elimination-Stand: " + elimination.spieler.map(function (p) { return p.name + " " + p.punkte; }).join(", "));

const teams = findeZustand(
  { modus: "x01-teams", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }, { name: "Clara" }, { name: "Bot Leicht", bot: true, stufe: 1 }], legs: 1 },
  function (s) {
    const a = s.spieler[0].punkte, b = s.spieler[1].punkte;
    return s.aktiv === 0 && s.aufnahme.length === 0 && s.leg === 1 && a >= 70 && a <= 260 && b >= 70 && b <= 300 && s.spieler[0].stats.aufnahmen >= 4;
  }
);
console.log("Teams-Stand: Team A " + teams.spieler[0].punkte + ", Team B " + teams.spieler[1].punkte + ", aktiv " + teams.aktiv);

/* ---------- Turnier ---------- */
let turnier = L.turnierErstellen({ name: "Weihnachtsturnier", spieler: ["Anna", "Bot Mittel", "Ben", "Bot Stark"], format: "ko", bestOf: 3 });
turnier.erstellt = "2026-12-14T18:30:00.000Z";
turnier = L.turnierErgebnis(turnier, "m0-0", { siegerName: "Anna", legsA: 2, legsB: 1 });

let turnierDoppelko = L.turnierErstellen({ name: "Weihnachtsturnier", spieler: ["Anna", "Bot Mittel", "Ben", "Bot Stark"], format: "doppelko", bestOf: 1 });
turnierDoppelko.erstellt = "2026-12-14T18:30:00.000Z";
["m0-0", "m0-1"].forEach(function (id) {
  const m = turnierDoppelko.matches.find(function (x) { return x.id === id; });
  turnierDoppelko = L.turnierErgebnis(turnierDoppelko, id, { siegerName: m.a, legsA: 1, legsB: 0 });
});
const wbFinale = turnierDoppelko.matches.find(function (x) { return x.bereich === "wb" && x.runde === 1; });
turnierDoppelko = L.turnierErgebnis(turnierDoppelko, wbFinale.id, { siegerName: wbFinale.a, legsA: 1, legsB: 0 });
const lb0 = turnierDoppelko.matches.find(function (x) { return x.bereich === "lb" && x.runde === 0; });
turnierDoppelko = L.turnierErgebnis(turnierDoppelko, lb0.id, { siegerName: lb0.b || lb0.a, legsA: 1, legsB: 0 });
console.log("Doppel-K.O.-Stand: " + turnierDoppelko.matches.map(function (m) { return m.id + ":" + (m.a || "-") + "-" + (m.b || "-") + (m.sieger ? "*" : ""); }).join(" | "));

const grobKopie = function (o) { return JSON.parse(JSON.stringify(o)); };
const gross = grobKopie(x01);
// Für die Große Anzeige: Annas letzte Aufnahme war T20 · T20 · S12 = 132.
gross.letzteAufnahme = { spieler: 0, darts: [{ segment: 20, mult: 3, daneben: false }, { segment: 20, mult: 3, daneben: false }, { segment: 12, mult: 1, daneben: false }] };
gross.aufnahme = [];
const korrektur = grobKopie(x01);
korrektur.aufnahme = [];

// Fertig gespieltes X01-Match für das Sieg-Fenster (mit Revanche-Knopf).
let siegFertig = null;
for (let v = 0; v < 20 && !siegFertig; v++) {
  const k = simBisFertig({ modus: "x01", spieler: [{ name: "Anna" }, { name: "Bot Mittel", bot: true, stufe: 2 }], start: 501, doubleOut: true, wurfbild: true });
  if (k.sieger === 0) siegFertig = k;
}
if (!siegFertig) throw new Error("Kein fertiges Sieg-Spiel gefunden");

const autoScoring = grobKopie(sprache);
autoScoring.autoScoring = true;
autoScoring.spieler[0].punkte -= 60;
autoScoring.aufnahmeStart = { punkte: autoScoring.spieler[0].punkte + 60, eingestiegen: false, ziel: 0 };
autoScoring.aufnahme = [{ segment: 20, mult: 3, daneben: false }];
const autoScoringGetrennt = grobKopie(sprache);
autoScoringGetrennt.autoScoring = true;

const coachErledigt = {
  "g-stand": { datum: "2026-12-10T18:20:00.000Z", typ: "darts", bestanden: true, treffer: 7, geschafft: 7, anzahl: 9, quote: 78 },
  "d-16": { datum: "2026-12-12T19:05:00.000Z", typ: "darts", bestanden: true, treffer: 6, geschafft: 6, anzahl: 10, quote: 60 },
  "c-40-60": { datum: "2026-12-14T18:40:00.000Z", typ: "checkout", bestanden: true, treffer: 4, geschafft: 4, anzahl: 5, quote: 80 }
};
const wettVerlauf = [
  { id: "w_smp_4", datum: "2026-12-16T17:05:00.000Z", spieler: "Luke Littler", gegner: "Luke Humphries", modus: "Profi-Bot-Duell", einsatz: 4, quote: 1.73, potenzial: 7, status: "offen", gewonnen: null, auszahlung: null, netto: null, abgerechnet: null },
  { id: "w_smp_3", datum: "2026-12-15T20:35:00.000Z", spieler: "Anna", gegner: "Ida Eisern", modus: "501/301", einsatz: 7, quote: 2.0, potenzial: 14, status: "gewonnen", gewonnen: true, auszahlung: 14, netto: 7, abgerechnet: "2026-12-15T20:58:00.000Z" },
  { id: "w_smp_2", datum: "2026-12-15T19:10:00.000Z", spieler: "Luke Humphries", gegner: "Luke Littler", modus: "Profi-Bot-Duell", einsatz: 5, quote: 2.37, potenzial: 12, status: "verloren", gewonnen: false, auszahlung: 0, netto: -5, abgerechnet: "2026-12-15T19:16:00.000Z" },
  { id: "w_smp_1", datum: "2026-12-14T19:25:00.000Z", spieler: "Anna", gegner: "Ben", modus: "501/301", einsatz: 10, quote: 1.96, potenzial: 20, status: "gewonnen", gewonnen: true, auszahlung: 20, netto: 10, abgerechnet: "2026-12-14T19:52:00.000Z" }
];
/* ---------- 2.1: Daily Checkout, Aktivität, Tagesziel, Wochenliga, Ghosts ---------- */
let daily = { ergebnisse: {}, serieBest: 0 };
["2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16"].forEach(function (datum) {
  const aufgaben = L.dailyAufgaben(datum);
  ["leicht", "mittel"].forEach(function (stufe) {
    const sol = aufgaben.stufen[stufe].loesung;
    const darts = sol ? sol.map(function (d) { return { segment: d.segment, mult: d.mult, daneben: false }; }) : [];
    daily = L.dailyErgebnisSpeichern(daily, datum, stufe, darts, true);
  });
});
const heuteDaily = L.dailyAufgaben("2026-12-16");
const schwerVersuch = [
  { segment: 20, mult: 3, daneben: false },
  { segment: 20, mult: 3, daneben: false },
  { segment: 20, mult: 1, daneben: false }
];
daily = L.dailyErgebnisSpeichern(daily, "2026-12-16", "schwer", schwerVersuch, false);
console.log("Daily heute: " + ["leicht", "mittel", "schwer"].map(function (k) { return k + " Rest " + heuteDaily.stufen[k].rest; }).join(", ") + " · Serie " + L.dailySerie(daily, "2026-12-16").aktuell);

let aktivitaet = {};
verlauf.forEach(function (e) { aktivitaet = L.aktivitaetAusArchiv(aktivitaet, e); });
["2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16"].forEach(function (datum) {
  aktivitaet = L.aktivitaetErfassen(aktivitaet, "Anna", datum, { aufgaben: 2, darts: 2, aufnahmen: 1 });
});
const ghostDaten = { verlauf: verlauf, ghosts: {} };
L.ghostsAktualisieren(ghostDaten);
const ghosts = ghostDaten.ghosts;
// Für die Galerie einen 501er-Geist für Anna setzen (der beste Leg ist sonst ein 301er).
let best501 = null;
for (let v = 0; v < 60; v++) {
  const k = simBisFertig({ modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], start: 501, doubleOut: true, wurfbild: true });
  if (k.sieger !== 0) continue;
  const e = L.archivEintrag(k);
  const idx = (e.spieler || []).findIndex(function (p) { return p && p.name === "Anna"; });
  const lv = (e.legVerlauf || []).find(function (x) { return x.gewinner === "Anna"; });
  const cand = lv && idx >= 0 ? L.ghostAusSpiel(e, idx, lv.leg, "eigen") : null;
  if (cand && (!best501 || cand.darts < best501.darts)) best501 = cand;
}
if (best501) ghosts["Anna|x01|eigen"] = best501;
const wochenligaEintrag = { woche: "2026-W50", punkte: 360, stufeAlt: "bronze", stufeNeu: "silber", aufstieg: true, abstieg: false, datum: "2026-12-13" };
const wochenliga = {
  spieler: "Anna", stufe: "silber", woche: "2026-W51", abgeschlossen: "",
  verlauf: [wochenligaEintrag], letzteAenderung: wochenligaEintrag
};
console.log("Aktivität: " + Object.keys(aktivitaet).map(function (n) { return n + " " + Object.keys(aktivitaet[n].tage).length + " Tage"; }).join(", "));
console.log("Ghosts: " + Object.keys(ghosts).map(function (k) { return k + " (" + ghosts[k].darts + " Darts)"; }).join(" | "));
console.log("Wochenliga-Punkte Anna: " + L.wochenligaPunkte(aktivitaet, "Anna", "2026-W51"));

const basis = {
  version: 1,
  namen: ["Anna", "Ben", "Clara", "David"],
  einstellungen: { kamera: { art: "webcam", index: 0, url: "" }, design: "flightbull", wurfbild: true, scorer: { url: "http://127.0.0.1:8765" } },
  laufendesSpiel: null,
  verlauf: verlauf,
  turnier: null,
  dartSets: [dartSetEigen, dartSetLeih],
  abzeichen: abzeichen,
  aufwaermBerichte: aufwaermBerichte,
  onlineLigen: onlineLigen,
  pro: { aktiv: false, seit: null },
  coach: { erledigt: coachErledigt },
  wetten: { coins: 112, letzterBonus: null, verlauf: wettVerlauf },
  daily: daily,
  aktivitaet: aktivitaet,
  tagesziel: { spieler: "Anna", art: "darts", ziel: 60 },
  wochenliga: wochenliga,
  ghosts: ghosts,
  streakFreeze: { woche: "", tage: [] }
};

const daten = {
  basis: basis,
  spiele: {
    x01: x01, sprache: sprache, cricket: cricket, clock: clock, doppel: doppel, killer: killer, sieg: sieg,
    cricketCutthroat: cricketCutthroat, t121: t121, bobs27: bobs27, catch40: catch40,
    shanghai: shanghai, elimination: elimination, teams: teams, gross: gross, korrektur: korrektur, siegFertig: siegFertig,
    autoScoring: autoScoring, autoScoringGetrennt: autoScoringGetrennt
  },
  turnier: turnier,
  turnierDoppelko: turnierDoppelko
};

const ziel = path.join(__dirname, "_daten.json");
fs.writeFileSync(ziel, JSON.stringify(daten));
console.log("Geschrieben:", ziel, "(" + Math.round(fs.statSync(ziel).size / 1024) + " KB)");
const elo = L.eloBerechnen(verlauf);
console.log("Elo:", Object.keys(elo.spieler).map(function (n) { return n + " " + elo.spieler[n].elo; }).join(" | "));
