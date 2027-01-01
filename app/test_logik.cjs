"use strict";

/* Selbsttest der Spiellogik. Aufruf: node test_logik.cjs */
const assert = require("assert");
const L = require("./web/logik.js");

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

function eq(a, b, text) {
  assert.strictEqual(a, b, text);
}

function nah(a, b, text) {
  assert.ok(Math.abs(a - b) < 0.001, (text || "") + " " + a + " != " + b);
}

/* ---------- Checkout ---------- */

test("Checkout 170 ist T20 T20 D-Bull", function () {
  eq(L.checkout(170, true).map(function (d) { return d.label; }).join(" "), "T20 T20 D-Bull");
});

test("Checkout 100 nimmt den kürzesten Weg", function () {
  eq(L.checkout(100, true).map(function (d) { return d.label; }).join(" "), "T20 D20");
});

test("Checkout 50 ist D-Bull", function () {
  eq(L.checkout(50, true).map(function (d) { return d.label; }).join(" "), "D-Bull");
});

test("Checkout 2 ist D1", function () {
  eq(L.checkout(2, true).map(function (d) { return d.label; }).join(" "), "D1");
});

test("Checkout 3 ist S1 D1", function () {
  eq(L.checkout(3, true).map(function (d) { return d.label; }).join(" "), "S1 D1");
});

test("Checkout 169 geht nicht", function () {
  eq(L.checkout(169, true), null);
});

test("Checkout über 170 geht nicht mit Double-Out", function () {
  eq(L.checkout(171, true), null);
});

test("Checkout ohne Double-Out endet mit T20 T20 T20", function () {
  eq(L.checkout(180, false).map(function (d) { return d.label; }).join(" "), "T20 T20 T20");
});

test("Jeder Finish-Wert 2 bis 170 hat einen gültigen Weg", function () {
  const bogey = [159, 162, 163, 165, 166, 168, 169];
  for (let rest = 2; rest <= 170; rest++) {
    const weg = L.checkout(rest, true);
    if (bogey.indexOf(rest) >= 0) {
      eq(weg, null, "Wert " + rest + " muss unmöglich sein");
      continue;
    }
    assert.ok(weg, "Kein Weg für " + rest);
    assert.ok(weg.length >= 1 && weg.length <= 3, "Zu viele Darts für " + rest);
    eq(weg.reduce(function (a, d) { return a + d.score; }, 0), rest, "Summe falsch für " + rest);
    eq(weg[weg.length - 1].mult, 2, "Letzter Dart muss ein Doppel sein bei " + rest);
    weg.forEach(function (d) { assert.ok(d.score > 0, "Ungültiger Dart"); });
  }
});

/* ---------- 501/301 ---------- */

test("Drei T20 geben 180 und der nächste Spieler ist dran", function () {
  let spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 501 });
  for (let i = 0; i < 3; i++) spiel = L.wurf(spiel, { segment: 20, mult: 3 }).spiel;
  eq(spiel.spieler[0].punkte, 321);
  eq(spiel.aktiv, 1);
  eq(spiel.spieler[0].stats.darts, 3);
  eq(spiel.spieler[0].stats.punkte, 180);
  eq(spiel.spieler[0].stats.genau180, 1);
  eq(spiel.spieler[0].stats.aufnahmen, 1);
});

test("Bust stellt den Punktestand zurück", function () {
  let spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 40, doubleOut: true });
  const r = L.wurf(spiel, { segment: 20, mult: 3 });
  eq(r.ereignis, "bust");
  eq(r.spiel.spieler[0].punkte, 40);
  eq(r.spiel.aktiv, 1);
  eq(r.spiel.spieler[0].stats.punkte, 0);
});

test("Checkout mit Doppel beendet das Spiel", function () {
  const spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 40, doubleOut: true });
  const r = L.wurf(spiel, { segment: 20, mult: 2 });
  eq(r.ereignis, "spiel");
  eq(r.spiel.sieger, 0);
  eq(r.spiel.spieler[0].legs, 1);
  eq(r.spiel.spieler[0].stats.checkouts, 1);
  eq(r.spiel.spieler[0].stats.hoechstesFinish, 40);
  eq(r.spiel.spieler[0].stats.checkoutVersuche, 1);
});

test("Finish mit Einzel ist bei Double-Out ein Bust", function () {
  let spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 40, doubleOut: true });
  spiel = L.wurf(spiel, { segment: 20, mult: 1 }).spiel;
  eq(spiel.spieler[0].punkte, 20);
  const r = L.wurf(spiel, { segment: 20, mult: 1 });
  eq(r.ereignis, "bust");
  eq(r.spiel.spieler[0].punkte, 40);
  eq(r.spiel.aktiv, 1);
});

test("Double-In zählt erst nach einem Doppel", function () {
  let spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 101, doubleOut: true, doubleIn: true });
  spiel = L.wurf(spiel, { segment: 20, mult: 3 }).spiel;
  eq(spiel.spieler[0].punkte, 101);
  eq(spiel.spieler[0].eingestiegen, false);
  spiel = L.wurf(spiel, { segment: 20, mult: 2 }).spiel;
  eq(spiel.spieler[0].punkte, 61);
  eq(spiel.spieler[0].eingestiegen, true);
});

test("Best of 3 wechselt nach jedem Leg den Starter", function () {
  let spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 40, doubleOut: true, legs: 2 });
  spiel = L.wurf(spiel, { segment: 20, mult: 2 }).spiel;
  eq(spiel.sieger, null);
  eq(spiel.leg, 2);
  eq(spiel.aktiv, 1);
  eq(spiel.spieler[0].legs, 1);
  spiel = L.wurf(spiel, { segment: 20, mult: 2 }).spiel;
  eq(spiel.leg, 3);
  eq(spiel.aktiv, 0);
  eq(spiel.spieler[1].legs, 1);
  spiel = L.wurf(spiel, { segment: 20, mult: 2 }).spiel;
  eq(spiel.sieger, 0);
  eq(spiel.spieler[0].legs, 2);
});

test("Einzelwurf-Serie endet nach drei Darts", function () {
  const spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben", "Cem"], start: 501 });
  const r = L.wurfSerie(spiel, [
    { segment: 20, mult: 1 },
    { segment: 19, mult: 1 },
    { segment: 18, mult: 1 }
  ]);
  eq(r.spiel.aktiv, 1);
  eq(r.spiel.spieler[0].punkte, 444);
  eq(r.spiel.aufnahme.length, 0);
});

/* ---------- Cricket ---------- */

test("Cricket: drei Treffer schließen, weitere geben Punkte", function () {
  let spiel = L.neuesSpiel({ modus: "cricket", spieler: ["Anna", "Ben"] });
  spiel = L.wurf(spiel, { segment: 20, mult: 3 }).spiel;
  eq(spiel.spieler[0].marks["20"], 3);
  eq(spiel.spieler[0].punkte, 0);
  spiel = L.wurf(spiel, { segment: 20, mult: 3 }).spiel;
  eq(spiel.spieler[0].punkte, 60);
});

test("Cricket: kein Punkt, wenn alle Gegner das Feld zu haben", function () {
  let spiel = L.neuesSpiel({ modus: "cricket", spieler: ["Anna", "Ben"] });
  spiel.spieler[1].marks["20"] = 3;
  spiel = L.wurf(spiel, { segment: 20, mult: 3 }).spiel;
  spiel = L.wurf(spiel, { segment: 20, mult: 3 }).spiel;
  eq(spiel.spieler[0].punkte, 0);
  eq(spiel.spieler[0].marks["20"], 3);
});

test("Cricket: alle Felder zu und vorne gewinnt", function () {
  let spiel = L.neuesSpiel({ modus: "cricket", spieler: ["Anna", "Ben"] });
  ["20", "19", "18", "17", "16", "15"].forEach(function (n) { spiel.spieler[0].marks[n] = 3; });
  spiel = L.wurf(spiel, { segment: 25, mult: 2 }).spiel;
  eq(spiel.sieger, null);
  const r = L.wurf(spiel, { segment: 25, mult: 1 });
  eq(r.ereignis, "spiel");
  eq(r.spiel.sieger, 0);
});

test("Cricket: Bull zählt als Zahl 25", function () {
  let spiel = L.neuesSpiel({ modus: "cricket", spieler: ["Anna", "Ben"] });
  spiel = L.wurf(spiel, { segment: 25, mult: 1 }).spiel;
  eq(spiel.spieler[0].marks["25"], 1);
  spiel = L.wurf(spiel, { segment: 25, mult: 2 }).spiel;
  eq(spiel.spieler[0].marks["25"], 3);
});

test("Cricket: alle Felder zu, aber hinten – erst aufholen, dann gewinnen", function () {
  let spiel = L.neuesSpiel({ modus: "cricket", spieler: ["Anna", "Ben"] });
  ["20", "19", "18", "17", "16", "15", "25"].forEach(function (n) { spiel.spieler[0].marks[n] = 3; });
  spiel.spieler[1].punkte = 100;
  let r = L.wurf(spiel, { segment: 20, mult: 3 });
  eq(r.spiel.sieger, null);
  eq(r.spiel.spieler[0].punkte, 60);
  r = L.wurf(r.spiel, { segment: 20, mult: 3 });
  eq(r.spiel.sieger, 0);
});

/* ---------- Around the Clock ---------- */

test("Around the Clock: nur das aktuelle Ziel zählt", function () {
  let spiel = L.neuesSpiel({ modus: "clock", spieler: ["Anna", "Ben"] });
  spiel = L.wurf(spiel, { segment: 3, mult: 1 }).spiel;
  eq(spiel.spieler[0].ziel, 0);
  spiel = L.wurf(spiel, { segment: 1, mult: 1 }).spiel;
  eq(spiel.spieler[0].ziel, 1);
  spiel = L.wurf(spiel, { segment: 2, mult: 3 }).spiel;
  eq(spiel.spieler[0].ziel, 2);
});

test("Around the Clock: Bull beendet das Spiel", function () {
  let spiel = L.neuesSpiel({ modus: "clock", spieler: ["Anna", "Ben"] });
  spiel.spieler[0].ziel = 19;
  spiel = L.wurf(spiel, { segment: 20, mult: 1 }).spiel;
  eq(spiel.spieler[0].ziel, 20);
  const r = L.wurf(spiel, { segment: 25, mult: 1 });
  eq(r.ereignis, "spiel");
  eq(r.spiel.sieger, 0);
});

test("Around the Clock: Best of 3 setzt die Ziele zurück", function () {
  let spiel = L.neuesSpiel({ modus: "clock", spieler: ["Anna", "Ben"], legs: 2 });
  spiel.spieler[0].ziel = 20;
  const r = L.wurf(spiel, { segment: 25, mult: 1 });
  eq(r.ereignis, "leg");
  eq(r.spiel.leg, 2);
  eq(r.spiel.aktiv, 1);
  eq(r.spiel.spieler[0].ziel, 0);
  eq(r.spiel.spieler[1].ziel, 0);
  eq(r.spiel.spieler[0].legs, 1);
});

/* ---------- Verlauf und Statistik ---------- */

test("Archiv und Statistik rechnen richtig", function () {
  const spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 40, doubleOut: true });
  const r = L.wurf(spiel, { segment: 20, mult: 2 });
  const eintrag = L.archivEintrag(r.spiel);
  eq(eintrag.sieger, "Anna");
  eq(eintrag.legs[0], 1);
  const stat = L.statistik([eintrag]);
  const anna = stat.find(function (s) { return s.name === "Anna"; });
  eq(anna.spiele, 1);
  eq(anna.siege, 1);
  eq(anna.x01.darts, 1);
  eq(anna.schnitt, 120);
  eq(anna.x01.checkouts, 1);
});

/* ---------- Turnier ---------- */

test("K.-o. mit 5 Spielern hat 7 Spiele und drei Freilose", function () {
  const t = L.turnierErstellen({ spieler: ["A", "B", "C", "D", "E"], format: "ko", bestOf: 3 });
  eq(t.matches.length, 7);
  const r1 = t.matches.filter(function (m) { return m.runde === 0; });
  eq(r1.length, 4);
  eq(r1.filter(function (m) { return !m.a || !m.b; }).length, 3);
  const r2 = t.matches.filter(function (m) { return m.runde === 1; });
  eq(r2.length, 2);
  eq(r2.filter(function (m) { return !m.b; }).length, 1);
});

test("K.-o. Sieger wandern in die nächste Runde", function () {
  let t = L.turnierErstellen({ spieler: ["A", "B", "C", "D", "E"], format: "ko", bestOf: 3 });
  const m = t.matches.find(function (x) { return x.a === "D" && x.b === "E"; });
  assert.ok(m, "Spiel D gegen E fehlt");
  t = L.turnierErgebnis(t, m.id, { siegerName: "D", legsA: 2, legsB: 0 });
  const halbfinale = t.matches.filter(function (x) { return x.runde === 1; });
  assert.ok(halbfinale.some(function (x) { return x.a === "A" && x.b === "D"; }), "D fehlt im Halbfinale");
  const m2 = t.matches.find(function (x) { return x.runde === 1 && x.a === "B" && x.b === "C"; });
  assert.ok(m2, "Halbfinale B gegen C fehlt");
  t = L.turnierErgebnis(t, m2.id, { siegerName: "B", legsA: 2, legsB: 1 });
  const m3 = t.matches.find(function (x) { return x.runde === 1 && x.a === "A" && x.b === "D"; });
  t = L.turnierErgebnis(t, m3.id, { siegerName: "A", legsA: 2, legsB: 1 });
  const finale = t.matches.filter(function (x) { return x.runde === 2; })[0];
  assert.ok(finale.a && finale.b, "Finale ist nicht besetzt");
  t = L.turnierErgebnis(t, finale.id, { siegerName: finale.a, legsA: 2, legsB: 0 });
  eq(t.fertig, true);
  eq(t.sieger, finale.a);
});

test("Liga: Tabelle und Abschluss", function () {
  let t = L.turnierErstellen({ spieler: ["A", "B", "C"], format: "liga", bestOf: 1 });
  eq(t.matches.length, 3);
  t = L.turnierErgebnis(t, t.matches[0].id, { siegerName: t.matches[0].a, legsA: 1, legsB: 0 });
  t = L.turnierErgebnis(t, t.matches[1].id, { siegerName: t.matches[1].b, legsA: 0, legsB: 1 });
  t = L.turnierErgebnis(t, t.matches[2].id, { siegerName: t.matches[2].a, legsA: 1, legsB: 0 });
  eq(t.fertig, true);
  assert.ok(t.sieger);
  const tab = L.ligaTabelle(t);
  eq(tab.length, 3);
  eq(tab[0].punkte, 2);
});

test("Ein fertiges Spiel im Turnier bleibt unverändert", function () {
  let t = L.turnierErstellen({ spieler: ["A", "B"], format: "ko", bestOf: 1 });
  const m = t.matches[0];
  t = L.turnierErgebnis(t, m.id, { siegerName: "A", legsA: 1, legsB: 0 });
  const nochmal = L.turnierErgebnis(t, m.id, { siegerName: "B", legsA: 0, legsB: 1 });
  eq(nochmal.sieger, "A");
});

/* ---------- Doppel-Training ---------- */

test("Doppel-Training: nur Doppel zählen", function () {
  let spiel = L.neuesSpiel({ modus: "clock", nurDoppel: true, spieler: ["Anna", "Ben"] });
  eq(L.modusName(spiel), "Doppel-Training");
  spiel = L.wurf(spiel, { segment: 1, mult: 1 }).spiel;
  eq(spiel.spieler[0].ziel, 0);
  spiel = L.wurf(spiel, { segment: 1, mult: 3 }).spiel;
  eq(spiel.spieler[0].ziel, 0);
  spiel = L.wurf(spiel, { segment: 1, mult: 2 }).spiel;
  eq(spiel.spieler[0].ziel, 1);
  eq(spiel.aktiv, 1);
});

test("Doppel-Training: D-Bull beendet das Spiel, Bull nicht", function () {
  let spiel = L.neuesSpiel({ modus: "clock", nurDoppel: true, spieler: ["Anna", "Ben"] });
  spiel.spieler[0].ziel = 20;
  spiel = L.wurf(spiel, { segment: 25, mult: 1 }).spiel;
  eq(spiel.spieler[0].ziel, 20);
  const r = L.wurf(spiel, { segment: 25, mult: 2 });
  eq(r.ereignis, "spiel");
  eq(r.spiel.sieger, 0);
});

/* ---------- Killer ---------- */

test("Killer: eigene Zahl macht zum Killer, Treffer auf Gegner kosten Leben", function () {
  let spiel = L.neuesSpiel({ modus: "killer", spieler: ["Anna", "Ben"] });
  eq(spiel.spieler[0].zahl, 20);
  eq(spiel.spieler[1].zahl, 19);
  eq(spiel.spieler[0].leben, L.KILLER_LEBEN);
  spiel = L.wurf(spiel, { segment: 19, mult: 3 }).spiel;
  eq(spiel.spieler[1].leben, L.KILLER_LEBEN);
  spiel = L.wurf(spiel, { segment: 20, mult: 1 }).spiel;
  eq(spiel.spieler[0].killer, true);
  const r = L.wurf(spiel, { segment: 19, mult: 3 });
  eq(r.spiel.spieler[1].leben, L.KILLER_LEBEN - 3);
  eq(r.spiel.spieler[0].punkte, 3);
  eq(r.spiel.sieger, null);
});

test("Killer: letzter Überlebender gewinnt, Tote werden übersprungen", function () {
  let spiel = L.neuesSpiel({ modus: "killer", spieler: ["Anna", "Ben", "Cem"] });
  spiel.spieler[0].killer = true;
  spiel.spieler[1].leben = 1;
  spiel.spieler[2].leben = 1;
  let r = L.wurf(spiel, { segment: 19, mult: 1 });
  eq(r.spiel.spieler[1].leben, 0);
  eq(r.spiel.aktiv, 0);
  r = L.wurfSerie(r.spiel, [{ daneben: true }, { daneben: true }]);
  eq(r.spiel.aktiv, 2, "Ben ist tot und wird übersprungen");
  r = L.wurfSerie(r.spiel, [{ daneben: true }, { daneben: true }, { daneben: true }]);
  eq(r.spiel.aktiv, 0);
  r = L.wurf(r.spiel, { segment: 18, mult: 1 });
  eq(r.ereignis, "spiel");
  eq(r.spiel.sieger, 0);
});

test("Killer: Best of 3 belebt alle Spieler wieder", function () {
  let spiel = L.neuesSpiel({ modus: "killer", legs: 2, spieler: ["Anna", "Ben"] });
  spiel.spieler[0].killer = true;
  spiel.spieler[1].leben = 1;
  const r = L.wurf(spiel, { segment: 19, mult: 1 });
  eq(r.ereignis, "leg");
  eq(r.spiel.leg, 2);
  eq(r.spiel.spieler[1].leben, L.KILLER_LEBEN);
  eq(r.spiel.spieler[0].killer, false);
  eq(r.spiel.aktiv, 1);
});

/* ---------- Bots ---------- */

function botSpiel(modus, stufe, extra) {
  const o = { modus: modus, spieler: ["Mensch", { name: L.botName(stufe, []), bot: true, stufe: stufe }] };
  Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; });
  return L.neuesSpiel(o);
}

test("Bots: Namen und Stufen werden erkannt", function () {
  eq(L.istBotName("Bot Mittel"), true);
  eq(L.istBotName("Bot Stark 2"), true);
  eq(L.istBotName("Anna"), false);
  eq(L.botInfo("Bot Leicht 3").stufe, 1);
  eq(L.botName(2, ["Bot Mittel"]), "Bot Mittel 2");
  const s = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Bot Stark"] });
  eq(s.spieler[0].bot, false);
  eq(s.spieler[1].bot, true);
  eq(s.spieler[1].stufe, 3);
});

test("Bots: Feldauswertung trifft die richtigen Felder", function () {
  eq(L.feldAusWurf(0, 0).mult, 2);
  eq(L.feldAusWurf(0, 0).segment, 25);
  eq(L.feldAusWurf(0, 12).mult, 1);
  eq(L.feldAusWurf(0, 103).segment, 20);
  eq(L.feldAusWurf(0, 103).mult, 3);
  eq(L.feldAusWurf(0, 166).mult, 2);
  eq(L.feldAusWurf(0, 171).daneben, true);
});

test("Bots: spielen 501, Cricket, Around the Clock, Doppel-Training und Killer zu Ende", function () {
  ["x01", "cricket", "clock", "killer"].forEach(function (modus) {
    for (let stufe = 1; stufe <= 3; stufe++) {
      let s = botSpiel(modus, stufe, { start: 301 });
      let n = 0;
      while (s.sieger === null && n < 60000) {
        s = L.wurf(s, L.botWurf(s)).spiel;
        n++;
      }
      assert.ok(s.sieger !== null, modus + " Stufe " + stufe + " wurde nicht fertig");
    }
  });
  let s = botSpiel("clock", 2, { nurDoppel: true });
  let n = 0;
  while (s.sieger === null && n < 60000) { s = L.wurf(s, L.botWurf(s)).spiel; n++; }
  assert.ok(s.sieger !== null, "Doppel-Training wurde nicht fertig");
});

test("Bots: Stufe 3 ist stärker als Stufe 2, Stufe 2 stärker als Stufe 1", function () {
  function schnitt(stufe) {
    let punkte = 0;
    let darts = 0;
    for (let g = 0; g < 12; g++) {
      let s = L.neuesSpiel({ modus: "x01", spieler: [{ name: "A", bot: true, stufe: stufe }, { name: "B", bot: true, stufe: stufe }], start: 501 });
      let n = 0;
      while (s.sieger === null && n < 60000) { s = L.wurf(s, L.botWurf(s)).spiel; n++; }
      s.spieler.forEach(function (p) { punkte += p.stats.punkte; darts += p.stats.darts; });
    }
    return (punkte * 3) / darts;
  }
  const s1 = schnitt(1), s2 = schnitt(2), s3 = schnitt(3);
  assert.ok(s1 > 18 && s1 < 50, "Leicht zu stark oder zu schwach: " + s1);
  assert.ok(s2 > s1 + 6, "Mittel nicht klar über Leicht: " + s2);
  assert.ok(s3 > s2 + 10, "Stark nicht klar über Mittel: " + s3);
});

/* ---------- Elo ---------- */

test("Elo: Startwerte für Menschen und Bots", function () {
  eq(L.eloStart("Anna"), 1200);
  eq(L.eloStart("Bot Leicht"), 900);
  eq(L.eloStart("Bot Mittel 2"), 1200);
  eq(L.eloStart("Bot Stark"), 1500);
  nah(L.eloErwartung(1200, 1200), 0.5, "Gleichstark");
  nah(L.eloErwartung(1600, 1400) + L.eloErwartung(1400, 1600), 1, "Summe 1");
});

test("Elo: erstes Spiel 1200 gegen 1200 gibt +20 und -20", function () {
  const verlauf = [
    { id: "g1", beendet: "2026-01-01T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], sieger: "Anna" }
  ];
  const e = L.eloBerechnen(verlauf);
  eq(e.spieler.Anna.elo, 1220);
  eq(e.spieler.Ben.elo, 1180);
  eq(e.spieler.Anna.verlauf[0].delta, 20);
  eq(e.spieler.Ben.verlauf[0].delta, -20);
});

test("Elo: Sieg gegen Stärkere bringt mehr als gegen Schwächere", function () {
  const basis = [
    { id: "a", beendet: "2026-01-01T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], sieger: "Anna" },
    { id: "b", beendet: "2026-01-02T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], sieger: "Anna" },
    { id: "c", beendet: "2026-01-03T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], sieger: "Anna" }
  ];
  const vor = L.eloBerechnen(basis);
  const gegenSchwach = L.eloBerechnen(basis.concat([{ id: "d", beendet: "2026-01-04T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], sieger: "Anna" }]));
  const gegenStark = L.eloBerechnen(basis.concat([{ id: "e", beendet: "2026-01-04T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], sieger: "Ben" }]));
  const aGewinnt = gegenSchwach.spieler.Anna.elo - vor.spieler.Anna.elo;
  const bGewinnt = gegenStark.spieler.Ben.elo - vor.spieler.Ben.elo;
  assert.ok(bGewinnt > aGewinnt, "Sieg gegen Stärkere muss mehr bringen: " + bGewinnt + " vs " + aGewinnt);
});

test("Elo: K fällt nach zehn Spielen von 40 auf 32", function () {
  const verlauf = [];
  for (let i = 1; i <= 12; i++) {
    verlauf.push({ id: "g" + i, beendet: "2026-02-" + String(i).padStart(2, "0") + "T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], sieger: i % 2 ? "Anna" : "Ben" });
  }
  const e = L.eloBerechnen(verlauf);
  const d10 = Math.abs(e.spieler.Anna.verlauf[9].delta);
  const d11 = Math.abs(e.spieler.Anna.verlauf[10].delta);
  assert.ok(d10 > d11, "Elfter Delta muss kleiner sein als zehnter: " + d10 + " vs " + d11);
});

test("Elo: Mehrspieler-Spiel und Bot-Startwert", function () {
  const verlauf = [
    { id: "m1", beendet: "2026-03-01T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }, { name: "Cem" }], sieger: "Anna" }
  ];
  const e = L.eloBerechnen(verlauf);
  eq(e.spieler.Anna.elo, 1240);
  eq(e.spieler.Ben.elo, 1180);
  eq(e.spieler.Cem.elo, 1180);
  const botSieg = L.eloBerechnen([{ id: "m2", beendet: "2026-03-02T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Bot Leicht" }], sieger: "Anna" }]);
  assert.ok(botSieg.spieler.Anna.verlauf[0].delta < 20, "Sieg gegen Bot Leicht bringt weniger als 20");
  assert.ok(botSieg.spieler.Anna.verlauf[0].delta > 0, "Sieg bringt trotzdem Punkte");
});

test("Elo-Ligen: Schwellen, Fortschritt und Auf-/Abstieg", function () {
  eq(L.eloLiga(900).key, "bronze");
  eq(L.eloLiga(1049).key, "bronze");
  eq(L.eloLiga(1050).key, "silber");
  eq(L.eloLiga(1149).key, "silber");
  eq(L.eloLiga(1150).key, "gold");
  eq(L.eloLiga(1299).key, "gold");
  eq(L.eloLiga(1300).key, "platin");
  eq(L.eloLiga(1449).key, "platin");
  eq(L.eloLiga(1450).key, "diamant");
  eq(L.eloLiga(1599).key, "diamant");
  eq(L.eloLiga(1600).key, "legende");
  eq(L.eloLiga(2400).key, "legende");
  eq(L.eloLiga(1200).name, "Gold");
  eq(L.eloLiga(1200).ab, 1150);
  eq(L.eloLiga(1200).naechste.key, "platin");
  eq(L.eloLiga(1200).bis, 100);
  nah(L.eloLiga(1225).fortschritt, 0.5, "Mitte Gold");
  eq(L.eloLiga(900).bis, 150);
  eq(L.eloLiga(1600).naechste, null);
  eq(L.eloLiga(1600).bis, 0);
  eq(L.eloLiga(1600).fortschritt, 1);
  const ligen = L.eloLigen();
  eq(ligen.length, 6);
  eq(ligen[0].name, "Bronze");
  eq(ligen[0].bis, 1049);
  eq(ligen[5].name, "Legende");
  eq(ligen[5].bis, null);
  // Startwerte und Bots liegen in passenden Ligen
  eq(L.eloLiga(L.eloStart("Anna")).key, "gold");
  eq(L.eloLiga(L.eloStart("Bot Leicht")).key, "bronze");
  eq(L.eloLiga(L.eloStart("Bot Mittel")).key, "gold");
  eq(L.eloLiga(L.eloStart("Bot Stark")).key, "diamant");
  // Aufstieg: Siege gegen Bot Mittel bringen Anna über mehrere Ligen nach oben
  const siege = [];
  let vorElo = 1200;
  let aufstieg = false;
  for (let i = 0; i < 14; i++) {
    siege.push({ id: "w" + i, beendet: "2026-04-" + String(i + 1).padStart(2, "0") + "T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Bot Mittel" }], sieger: "Anna" });
    const nachElo = L.eloBerechnen(siege).spieler.Anna.elo;
    if (L.eloLiga(nachElo).index > L.eloLiga(vorElo).index) aufstieg = true;
    vorElo = nachElo;
  }
  assert.ok(aufstieg, "Anna muss durch Siege mindestens eine Liga aufsteigen");
  // Abstieg: zwei Niederlagen gegen Bot Leicht drücken Anna von Gold nach Silber
  const niederlagen = [
    { id: "n1", beendet: "2026-05-01T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Bot Leicht" }], sieger: "Bot Leicht" },
    { id: "n2", beendet: "2026-05-02T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Bot Leicht" }], sieger: "Bot Leicht" }
  ];
  const nachErster = L.eloBerechnen([niederlagen[0]]).spieler.Anna.elo;
  const nachZweiter = L.eloBerechnen(niederlagen).spieler.Anna.elo;
  eq(L.eloLiga(nachErster).key, "gold");
  eq(L.eloLiga(nachZweiter).key, "silber");
});

test("Elo ist pro Spiel ausschaltbar und Standard ist an", function () {
  const normal = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"] });
  eq(normal.einstellungen.elo, true);
  eq(L.archivEintrag(normal).elo, true);
  const ohne = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], elo: false });
  eq(ohne.einstellungen.elo, false);
  const eintrag = L.archivEintrag(ohne);
  eq(eintrag.elo, false);
  eq(eintrag.elo, false, "Archiv merkt sich: Elo aus");
  eq(ohne.spieler.length, 2, "Spiel selbst bleibt vollständig");
});

test("Unrated-Spiele (Elo aus) ändern die Rangliste nicht, zählen aber in der Statistik", function () {
  const mit = { id: "r1", beendet: "2026-06-01T10:00:00Z", modus: "x01", elo: true, spieler: [{ name: "Anna", legs: 1, stats: { darts: 9, punkte: 101, aufnahmen: 3 } }, { name: "Ben", legs: 0, stats: { darts: 9, punkte: 60, aufnahmen: 3 } }], sieger: "Anna" };
  const ohne = { id: "u1", beendet: "2026-06-02T10:00:00Z", modus: "x01", elo: false, spieler: [{ name: "Anna", legs: 0, stats: { darts: 9, punkte: 40, aufnahmen: 3 } }, { name: "Ben", legs: 1, stats: { darts: 9, punkte: 80, aufnahmen: 3 } }], sieger: "Ben" };
  const ohneGegner = { id: "u2", beendet: "2026-06-03T10:00:00Z", modus: "x01", elo: false, spieler: [{ name: "Anna", legs: 1, stats: {} }, { name: "Cem", legs: 0, stats: {} }], sieger: "Anna" };
  const nur = L.eloBerechnen([mit]);
  const mitOhne = L.eloBerechnen([mit, ohne, ohneGegner]);
  eq(mitOhne.spieler.Anna.elo, nur.spieler.Anna.elo);
  eq(mitOhne.spieler.Ben.elo, nur.spieler.Ben.elo);
  eq(mitOhne.spieler.Anna.spiele, 1);
  eq(mitOhne.spieler.Anna.siege, 1);
  eq(mitOhne.spieler.Anna.verlauf.length, 1);
  eq(mitOhne.spieler.Cem, undefined);
  eq(mitOhne.liste.length, 2);
  // Elo-Liga bleibt gleich
  eq(L.eloLiga(mitOhne.spieler.Anna.elo).key, L.eloLiga(nur.spieler.Anna.elo).key);
  // Verlauf/Statistik zählen das Unrated-Spiel trotzdem mit
  const stat = L.statistik([mit, ohne]);
  const anna = stat.find(function (s) { return s.name === "Anna"; });
  eq(anna.spiele, 2);
  eq(anna.siege, 1);
  eq(anna.x01.darts, 18);
  // Ein Unrated-Spiel vor allen anderen Spielen verändert den Start nicht
  const start = L.eloBerechnen([ohne, ohneGegner]);
  eq(start.liste.length, 0);
  // Danach zählt ein Spiel mit Elo ganz normal
  const danach = L.eloBerechnen([ohne, mit]);
  eq(danach.spieler.Anna.elo, nur.spieler.Anna.elo);
  eq(danach.spieler.Anna.spiele, 1);
});

test("Bots behalten ihre feste Elo, auch über viele Spiele", function () {
  const verlauf = [];
  for (let i = 1; i <= 8; i++) {
    verlauf.push({
      id: "b" + i,
      beendet: "2026-07-" + String(i).padStart(2, "0") + "T10:00:00Z",
      modus: "x01",
      spieler: [{ name: "Anna" }, { name: "Bot Mittel" }],
      sieger: i % 2 ? "Anna" : "Bot Mittel"
    });
  }
  const e = L.eloBerechnen(verlauf);
  eq(e.spieler["Bot Mittel"].elo, 1200);
  eq(e.spieler["Bot Mittel"].start, 1200);
  eq(e.spieler["Bot Mittel"].spiele, 8);
  eq(e.spieler["Bot Mittel"].siege, 4);
  assert.ok(e.spieler["Bot Mittel"].verlauf.every(function (v) { return v.elo === 1200 && v.delta === 0; }), "Bot-Elo bleibt immer 1200");
  assert.ok(e.spieler.Anna.elo !== 1200, "Anna verändert ihre Elo");
  assert.ok(e.spieler.Anna.verlauf.every(function (v) { return v.delta !== 0; }), "Annas Elo ändert sich in jedem Spiel");
  // Mehrspieler-Spiel mit mehreren Bots: nur der Mensch ändert seine Elo.
  const m = L.eloBerechnen([{ id: "m", beendet: "2026-08-01T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Bot Leicht" }, { name: "Bot Stark" }], sieger: "Anna" }]);
  eq(m.spieler["Bot Leicht"].elo, 900);
  eq(m.spieler["Bot Stark"].elo, 1500);
  eq(m.spieler["Bot Leicht"].verlauf[0].delta, 0);
  eq(m.spieler["Bot Stark"].verlauf[0].delta, 0);
  assert.ok(m.spieler.Anna.elo > 1200, "Anna gewinnt Elo gegen die Bots");
  // Ein Unrated-Spiel ändert auch die Bot-Elo nicht.
  const u = L.eloBerechnen(verlauf.concat([{ id: "u", beendet: "2026-07-09T10:00:00Z", modus: "x01", elo: false, spieler: [{ name: "Anna" }, { name: "Bot Mittel" }], sieger: "Anna" }]));
  eq(u.spieler["Bot Mittel"].elo, 1200);
  eq(u.spieler["Bot Mittel"].spiele, 8);
  eq(u.spieler.Anna.elo, e.spieler.Anna.elo);
});

test("Turnier merkt sich die Elo-Einstellung", function () {
  eq(L.turnierErstellen({ spieler: ["Anna", "Ben"] }).elo, true);
  eq(L.turnierErstellen({ spieler: ["Anna", "Ben"], elo: false }).elo, false);
});

/* ---------- Neue Trainingsmodi ---------- */

function startMerken(s) {
  const p = s.spieler[s.aktiv];
  s.aufnahmeStart = { punkte: p.punkte, eingestiegen: !!p.eingestiegen, ziel: p.ziel, checkoutMoeglich: false };
  return s;
}

test("121: 9 Darts über drei Aufnahmen – Rest bleibt, Checkout erhöht das Ziel", function () {
  let s = L.neuesSpiel({ modus: "training121", spieler: ["Anna", "Ben"] });
  eq(s.einstellungen.verfehlt, "zurueck");
  eq(s.einstellungen.legs, 1);
  s = L.wurf(s, { segment: 20, mult: 3 }).spiel;
  s = L.wurf(s, { daneben: true }).spiel;
  s = L.wurf(s, { daneben: true }).spiel;
  eq(s.aktiv, 1);
  eq(s.spieler[0].punkte, 61, "Rest bleibt nach der ersten Aufnahme");
  eq(s.spieler[0].dartsImZiel, 3);
  eq(s.spieler[0].versuche, 0);
  for (let i = 0; i < 3; i++) s = L.wurf(s, { daneben: true }).spiel;
  eq(s.aktiv, 0);
  s = L.wurf(s, { segment: 15, mult: 3 }).spiel;
  s = L.wurf(s, { segment: 8, mult: 2 }).spiel;
  eq(s.spieler[0].hoechstes, 121);
  eq(s.spieler[0].ziel, 122);
  eq(s.spieler[0].punkte, 122);
  eq(s.spieler[0].dartsImZiel, 0);
  eq(s.spieler[0].versuche, 1);
  eq(s.aktiv, 1);
});

test("121: Fehlversuch fällt zurück oder bleibt – Bust-Darts zählen mit", function () {
  function spielMitVersuch(verfehlt) {
    const s = L.neuesSpiel({ modus: "training121", spieler: ["Anna", "Ben"], verfehlt: verfehlt });
    s.spieler[0].hoechstes = 121;
    s.spieler[0].ziel = 122;
    s.spieler[0].punkte = 122;
    s.spieler[0].versuche = 1;
    return startMerken(s);
  }
  function bisAnna(s) {
    let schutz = 0;
    while (s.aktiv !== 0 && s.sieger === null && schutz++ < 12) s = L.wurf(s, { daneben: true }).spiel;
    return s;
  }
  // zurückfallen: Aufnahme 1 endet im Bust (T20, T20, T20: 122 -> 62 -> 2 -> Bust), 3 Darts zählen
  let a = spielMitVersuch("zurueck");
  a = L.wurf(a, { segment: 20, mult: 3 }).spiel;
  a = L.wurf(a, { segment: 20, mult: 3 }).spiel;
  const rb = L.wurf(a, { segment: 20, mult: 3 });
  a = rb.spiel;
  eq(rb.ereignis, "bust");
  eq(a.spieler[0].punkte, 122, "Bust stellt den Stand der Aufnahme wieder her");
  eq(a.spieler[0].dartsImZiel, 3);
  a = bisAnna(a);
  for (let v = 0; v < 2; v++) {
    eq(a.spieler[0].dartsImZiel, 3 * (v + 1));
    for (let i = 0; i < 3; i++) a = L.wurf(a, { daneben: true }).spiel;
    a = bisAnna(a);
  }
  eq(a.spieler[0].versuche, 2);
  eq(a.spieler[0].ziel, 121, "zurückgefallen auf 121");
  eq(a.spieler[0].punkte, 121);
  eq(a.spieler[0].dartsImZiel, 0);
  // bleiben: 3 Aufnahmen daneben
  let b = spielMitVersuch("bleiben");
  for (let v = 0; v < 3; v++) {
    if (b.aktiv !== 0) b = bisAnna(b);
    for (let i = 0; i < 3; i++) b = L.wurf(b, { daneben: true }).spiel;
  }
  eq(b.spieler[0].versuche, 2);
  eq(b.spieler[0].ziel, 122, "bleibt auf 122");
  eq(b.spieler[0].punkte, 122);
});

test("Catch 40: 2 Darts = 3 Punkte, 3 Darts = 2, 99 in 3 = 3", function () {
  function vorbereiten(ziel) {
    const s = L.neuesSpiel({ modus: "catch40", spieler: ["Anna", "Ben"] });
    s.spieler[0].ziel = ziel;
    s.spieler[0].punkte = ziel;
    return startMerken(s);
  }
  let s = vorbereiten(61);
  s = L.wurf(s, { segment: 15, mult: 3 }).spiel;
  s = L.wurf(s, { segment: 8, mult: 2 }).spiel;
  eq(s.spieler[0].gesamt, 3);
  eq(s.spieler[0].ziel, 62);
  eq(s.spieler[0].punkte, 62);
  s = vorbereiten(61);
  s = L.wurf(s, { segment: 15, mult: 3 }).spiel;
  s = L.wurf(s, { segment: 8, mult: 1 }).spiel;
  s = L.wurf(s, { segment: 4, mult: 2 }).spiel;
  eq(s.spieler[0].gesamt, 2);
  eq(s.spieler[0].ziel, 62);
  s = vorbereiten(99);
  s = L.wurf(s, { segment: 20, mult: 3 }).spiel;
  s = L.wurf(s, { segment: 19, mult: 1 }).spiel;
  s = L.wurf(s, { segment: 10, mult: 2 }).spiel;
  eq(s.spieler[0].gesamt, 3);
  eq(s.spieler[0].ziel, 100);
});

test("Catch 40: 4 bis 6 Darts = 1 Punkt – auch nach einem Überwerfen", function () {
  function zuAnna(s) {
    let schutz = 0;
    while (s.aktiv !== 0 && s.sieger === null && schutz++ < 15) s = L.wurf(s, { daneben: true }).spiel;
    return s;
  }
  function vorbereiten(ziel) {
    const s = L.neuesSpiel({ modus: "catch40", spieler: ["Anna", "Ben"] });
    s.spieler[0].ziel = ziel;
    s.spieler[0].punkte = ziel;
    return startMerken(s);
  }
  // 61: Aufnahme 1: S10, S10, S10 -> Rest 31; Aufnahme 2: S15, D8 -> 5 Darts
  let s = vorbereiten(61);
  for (let i = 0; i < 3; i++) s = L.wurf(s, { segment: 10, mult: 1 }).spiel;
  eq(s.spieler[0].punkte, 31);
  eq(s.spieler[0].catchDarts, 3);
  eq(s.spieler[0].catchBesuche, 1);
  s = zuAnna(s);
  s = L.wurf(s, { segment: 15, mult: 1 }).spiel;
  s = L.wurf(s, { segment: 8, mult: 2 }).spiel;
  eq(s.spieler[0].gesamt, 1);
  eq(s.spieler[0].ziel, 62);
  // 61: Überwerfen im ersten Dart (T20 -> Rest 1) beendet die Aufnahme; in Aufnahme 2 mit T15, D8 auschecken
  s = vorbereiten(61);
  const rb = L.wurf(s, { segment: 20, mult: 3 });
  s = rb.spiel;
  eq(rb.ereignis, "bust");
  eq(s.spieler[0].punkte, 61);
  eq(s.spieler[0].catchDarts, 3);
  eq(s.spieler[0].catchBesuche, 1);
  s = zuAnna(s);
  s = L.wurf(s, { segment: 15, mult: 3 }).spiel;
  s = L.wurf(s, { segment: 8, mult: 2 }).spiel;
  eq(s.spieler[0].gesamt, 1, "Checkout nach Überwerfen zählt als 4 bis 6 Darts");
  eq(s.spieler[0].ziel, 62);
});

test("Catch 40: zwei Aufnahmen ohne Checkout geben 0 Punkte und das nächste Ziel", function () {
  const s0 = L.neuesSpiel({ modus: "catch40", spieler: ["Anna", "Ben"] });
  s0.spieler[0].ziel = 70;
  s0.spieler[0].punkte = 70;
  let s = startMerken(s0);
  for (let v = 0; v < 2; v++) {
    for (let i = 0; i < 3; i++) s = L.wurf(s, { segment: 1, mult: 1 }).spiel;
    if (v === 0) {
      let schutz = 0;
      while (s.aktiv !== 0 && schutz++ < 15) s = L.wurf(s, { daneben: true }).spiel;
    }
  }
  eq(s.spieler[0].gesamt, 0);
  eq(s.spieler[0].ziel, 71);
  eq(s.spieler[0].punkte, 71);
  eq(s.spieler[0].catchDarts, 0);
  eq(s.spieler[0].catchBesuche, 0);
});

test("Shanghai: Single, Doppel und Triple einer Zahl in einer Aufnahme gewinnen sofort", function () {
  let s = L.neuesSpiel({ modus: "shanghai", spieler: ["Anna", "Ben"] });
  s = L.wurf(s, { segment: 1, mult: 1 }).spiel;
  s = L.wurf(s, { segment: 1, mult: 2 }).spiel;
  const r = L.wurf(s, { segment: 1, mult: 3 });
  eq(r.ereignis, "spiel");
  eq(r.spiel.sieger, 0);
  eq(r.spiel.spieler[0].punkte, 6);
  eq(L.archivEintrag(r.spiel).spieler[0].punkte, 6);
});

test("Shanghai: 20 Runden, nur die Zielzahl zählt, höchste Punktzahl gewinnt", function () {
  let s = L.neuesSpiel({ modus: "shanghai", spieler: ["Anna", "Ben"] });
  for (let runde = 1; runde <= 20; runde++) {
    eq(s.spieler[0].ziel, runde);
    s = L.wurf(s, { segment: runde, mult: 3 }).spiel;
    s = L.wurf(s, { segment: runde === 20 ? 1 : runde + 1, mult: 3 }).spiel;
    s = L.wurf(s, { daneben: true }).spiel;
    if (s.sieger !== null) break;
    for (let i = 0; i < 3; i++) s = L.wurf(s, { daneben: true }).spiel;
    if (s.sieger !== null) break;
  }
  eq(s.sieger, 0);
  eq(s.spieler[0].punkte, 630);
  eq(s.spieler[1].punkte, 0);
});

test("Bob's 27: Doppel geben Punkte, Fehlaufnahmen ziehen ab, Bull am Ende", function () {
  let s = L.neuesSpiel({ modus: "bobs27", spieler: ["Anna", "Ben"] });
  eq(s.spieler[0].punkte, 27);
  s = L.wurf(s, { segment: 1, mult: 2 }).spiel;
  s = L.wurf(s, { segment: 1, mult: 2 }).spiel;
  s = L.wurf(s, { segment: 1, mult: 1 }).spiel;
  eq(s.spieler[0].punkte, 31);
  eq(s.spieler[0].ziel, 1, "weiter mit D2");
  for (let i = 0; i < 3; i++) s = L.wurf(s, { daneben: true }).spiel;
  eq(s.spieler[1].punkte, 25);
  for (let i = 0; i < 3; i++) s = L.wurf(s, { daneben: true }).spiel;
  eq(s.spieler[0].punkte, 27);
  eq(s.spieler[0].ziel, 2, "weiter mit D3");
  // Bull-Runde: Anna trifft einfach und doppelt, Ben verpasst
  let b = L.neuesSpiel({ modus: "bobs27", spieler: ["Anna", "Ben"] });
  b.spieler.forEach(function (p) { p.ziel = 20; p.punkte = 100; });
  b = startMerken(b);
  b = L.wurf(b, { segment: 25, mult: 1 }).spiel;
  b = L.wurf(b, { segment: 25, mult: 2 }).spiel;
  b = L.wurf(b, { daneben: true }).spiel;
  eq(b.spieler[0].punkte, 175);
  eq(b.spieler[0].fertig, true);
  for (let i = 0; i < 3; i++) b = L.wurf(b, { daneben: true }).spiel;
  eq(b.spieler[1].punkte, 75);
  eq(b.sieger, 0);
});

/* ---------- Neue Gruppenspiele ---------- */

test("Cricket: Cut Throat gibt Strafpunkte an offene Gegner, die wenigsten Punkte gewinnen", function () {
  let g = L.neuesSpiel({ modus: "cricket", variante: "cutthroat", spieler: ["Anna", "Ben"] });
  eq(L.modusName(g), "Cricket · Cut Throat");
  g = L.wurf(g, { segment: 20, mult: 3 }).spiel;
  g = L.wurf(g, { segment: 20, mult: 3 }).spiel; // 20 bei Ben offen -> 60 Strafpunkte
  g = L.wurf(g, { segment: 19, mult: 3 }).spiel;
  eq(g.spieler[1].punkte, 60);
  for (let i = 0; i < 3; i++) g = L.wurf(g, { daneben: true }).spiel;
  for (const seg of [18, 17, 16]) g = L.wurf(g, { segment: seg, mult: 3 }).spiel;
  for (let i = 0; i < 3; i++) g = L.wurf(g, { daneben: true }).spiel;
  g = L.wurf(g, { segment: 15, mult: 3 }).spiel;
  g = L.wurf(g, { segment: 25, mult: 2 }).spiel;
  const r = L.wurf(g, { segment: 25, mult: 1 });
  eq(r.ereignis, "spiel");
  eq(r.spiel.sieger, 0);
  eq(r.spiel.spieler[0].punkte, 0);
  eq(r.spiel.spieler[1].punkte, 60);
  // Standard bleibt: Treffer auf eigenes geschlossenes Feld geben dem Werfer Punkte
  let st = L.neuesSpiel({ modus: "cricket", spieler: ["Anna", "Ben"] });
  st = L.wurf(st, { segment: 20, mult: 3 }).spiel;
  st = L.wurf(st, { segment: 20, mult: 3 }).spiel;
  eq(st.spieler[0].punkte, 60);
  eq(st.spieler[1].punkte, 0);
});

test("Elimination: gleicher Dart setzt Gegner auf 501 zurück, Checkout mit Doppel gewinnt", function () {
  let s = L.neuesSpiel({ modus: "elimination", spieler: ["Anna", "Ben", "Cem"] });
  s.spieler[0].punkte = 100;
  s.spieler[1].punkte = 60;
  s.spieler[2].punkte = 176;
  s = startMerken(s);
  let r = L.wurf(s, { segment: 20, mult: 3 }); // 60: Ben steht auf 60 -> zurück auf 501; Cem 176->116, Anna 100->40
  s = r.spiel;
  eq(s.spieler[1].punkte, 501);
  eq(s.spieler[2].punkte, 176, "andere Gegner behalten ihren Stand");
  eq(s.spieler[0].punkte, 40);
  eq(r.ergebnis.reset && r.ergebnis.reset[0], 1);
  s = L.wurf(s, { daneben: true }).spiel;
  s = L.wurf(s, { daneben: true }).spiel;
  for (let i = 0; i < 3; i++) s = L.wurf(s, { daneben: true }).spiel; // Ben
  for (let i = 0; i < 3; i++) s = L.wurf(s, { daneben: true }).spiel; // Cem
  eq(s.aktiv, 0);
  r = L.wurf(s, { segment: 20, mult: 2 });
  eq(r.ereignis, "spiel");
  eq(r.spiel.sieger, 0);
  // Auch ein eigener Bust setzt einen Gegner zurück
  let b = L.neuesSpiel({ modus: "elimination", spieler: ["Anna", "Ben", "Cem"] });
  b.spieler[0].punkte = 10;
  b.spieler[1].punkte = 60;
  b.spieler[2].punkte = 200;
  b = startMerken(b);
  const rb = L.wurf(b, { segment: 20, mult: 3 });
  eq(rb.ereignis, "bust");
  eq(rb.spiel.spieler[1].punkte, 501);
  eq(rb.spiel.spieler[0].punkte, 10);
});

test("X01 Teams: 4 oder 6 Spieler, geteilter Punktestand, Anwurf rotiert, Unrated", function () {
  assert.throws(function () { L.neuesSpiel({ modus: "x01-teams", spieler: ["A", "B"] }); });
  assert.throws(function () { L.neuesSpiel({ modus: "x01-teams", spieler: ["A", "B", "C"] }); });
  assert.throws(function () { L.neuesSpiel({ modus: "x01-teams", spieler: ["A", "B", "C", "D", "E"] }); });
  let s = L.neuesSpiel({ modus: "x01-teams", spieler: ["A", "B", "C", "D"], start: 40, legs: 2, elo: true });
  eq(s.einstellungen.elo, false, "Teams sind immer Unrated");
  eq(L.modusName(s), "X01 Teams");
  eq(s.spieler[0].team, 0);
  eq(s.spieler[1].team, 1);
  eq(s.spieler[2].team, 0);
  eq(s.spieler[3].team, 1);
  for (let i = 0; i < 3; i++) s = L.wurf(s, { daneben: true }).spiel;
  for (let i = 0; i < 3; i++) s = L.wurf(s, { daneben: true }).spiel;
  eq(s.aktiv, 2);
  eq(s.spieler[0].punkte, 40);
  eq(s.spieler[2].punkte, 40);
  s = L.wurf(s, { segment: 20, mult: 1 }).spiel;
  eq(s.spieler[0].punkte, 20);
  eq(s.spieler[2].punkte, 20);
  eq(s.spieler[1].punkte, 40);
  eq(s.spieler[3].punkte, 40);
  s = L.wurf(s, { segment: 10, mult: 2 }).spiel;
  eq(s.leg, 2, "Leg 2 beginnt");
  eq(s.aktiv, 1, "Anwurf rotiert: B beginnt Leg 2");
  eq(s.spieler[1].punkte, 40);
  eq(s.spieler[3].punkte, 40);
  s = L.wurf(s, { segment: 20, mult: 2 }).spiel;
  eq(s.leg, 3);
  eq(s.aktiv, 2, "Anwurf rotiert: C beginnt Leg 3");
  const rf = L.wurf(s, { segment: 20, mult: 2 });
  eq(rf.ereignis, "spiel");
  eq(rf.spiel.sieger, 2);
  const arch = L.archivEintrag(rf.spiel);
  eq(arch.team, true);
  eq(arch.elo, false);
  eq(L.statistik([arch]).length, 0, "Teams zählen nicht in die Spielerstatistik");
  eq(L.eloBerechnen([arch]).liste.length, 0, "Teams ändern keine Elo");
});

test("Turnier: Doppel-K.O. bei 4 Spielern mit Finale und Entscheidungsspiel", function () {
  let t = L.turnierErstellen({ format: "doppelko", spieler: ["A", "B", "C", "D"], bestOf: 1 });
  eq(t.format, "doppelko");
  eq(t.fertig, false);
  eq(t.matches.filter(function (m) { return m.bereich === "wb"; }).length, 3);
  eq(t.matches.filter(function (m) { return m.bereich === "lb"; }).length, 2);
  eq(t.matches.filter(function (m) { return m.bereich === "final"; }).length, 1);
  function offen(bereich, runde) {
    const m = t.matches.find(function (x) {
      return x.bereich === bereich && (runde == null || x.runde === runde) && x.a && x.b && !x.sieger;
    });
    assert.ok(m, "Kein offenes Match " + bereich + " " + runde);
    return m;
  }
  function spielen(m, name) {
    t = L.turnierErgebnis(t, m.id, { siegerName: name, legsA: 1, legsB: 0 });
  }
  const wb0 = t.matches.filter(function (m) { return m.bereich === "wb" && m.runde === 0; });
  eq(wb0.length, 2);
  spielen(wb0[0], wb0[0].a);
  spielen(wb0[1], wb0[1].b);
  const wbFinale = offen("wb", 1);
  eq(wbFinale.a, wb0[0].a);
  eq(wbFinale.b, wb0[1].b);
  spielen(wbFinale, wbFinale.a);
  const wbSieger = wbFinale.a;
  const lb0 = offen("lb", 0);
  spielen(lb0, lb0.a);
  const lb1 = offen("lb", 1);
  eq(lb1.a, lb0.a);
  eq(lb1.b, wbFinale.b);
  spielen(lb1, lb1.b);
  const lbSieger = lb1.b;
  const finale = offen("final");
  eq(finale.a, wbSieger);
  eq(finale.b, lbSieger);
  // Gewinnt der Verliererrunden-Sieger das erste Finale, gibt es ein Entscheidungsspiel
  spielen(finale, lbSieger);
  eq(t.fertig, false);
  eq(t.sieger, null);
  const reset = t.matches.find(function (m) { return m.bereich === "reset"; });
  assert.ok(reset && reset.a === wbSieger && reset.b === lbSieger, "Entscheidungsspiel fehlt");
  spielen(reset, lbSieger);
  eq(t.fertig, true);
  eq(t.sieger, lbSieger);
  // Gewinnt der Siegerrunden-Sieger das Finale, ist sofort Schluss
  let u = L.turnierErstellen({ format: "doppelko", spieler: ["A", "B", "C", "D"], bestOf: 1 });
  let schutz = 0;
  while (!u.fertig && schutz++ < 30) {
    const m = u.matches.find(function (x) { return x.a && x.b && !x.sieger; });
    assert.ok(m, "Match fehlt");
    const wbFinaleU = u.matches.find(function (x) { return x.bereich === "wb" && x.runde === 1; });
    const sieger = m.bereich === "final" ? wbFinaleU.sieger : (m.bereich === "lb" ? m.b || m.a : m.a);
    u = L.turnierErgebnis(u, m.id, { siegerName: sieger, legsA: 1, legsB: 0 });
  }
  eq(u.fertig, true);
  eq(u.sieger, u.matches.find(function (x) { return x.bereich === "wb" && x.runde === 1; }).sieger);
  eq(u.matches.some(function (m) { return m.bereich === "reset"; }), false, "Kein Entscheidungsspiel nötig");
});

test("Turnier: Doppel-K.O. mit 2, 5 und 8 Spielern läuft bis zum Sieger durch", function () {
  [2, 5, 8].forEach(function (anzahl) {
    const namen = ["A", "B", "C", "D", "E", "F", "G", "H"].slice(0, anzahl);
    let t = L.turnierErstellen({ format: "doppelko", spieler: namen, bestOf: 1 });
    let schutz = 0;
    while (!t.fertig && schutz++ < 100) {
      const m = t.matches.find(function (x) { return x.a && x.b && !x.sieger; });
      assert.ok(m, "offenes Match fehlt bei " + anzahl + " Spielern");
      const sieger = m.bereich === "final" ? m.b : m.a;
      t = L.turnierErgebnis(t, m.id, { siegerName: sieger, legsA: 1, legsB: 0 });
    }
    assert.ok(t.fertig && t.sieger, "nicht fertig bei " + anzahl + " Spielern");
    assert.ok(t.matches.every(function (x) { return x.entschieden || !!x.sieger; }), "nicht alle Matches entschieden bei " + anzahl);
    assert.ok(t.matches.every(function (x) { return !(x.a && x.b) || !!x.sieger; }), "offenes Match bei " + anzahl);
  });
});

test("Bots spielen alle neuen Modi zu Ende", function () {
  ["shanghai", "bobs27", "catch40", "training121"].forEach(function (modus) {
    for (let stufe = 1; stufe <= 3; stufe++) {
      let s = botSpiel(modus, stufe, {});
      let n = 0;
      while (s.sieger === null && n < 500000) { s = L.wurf(s, L.botWurf(s)).spiel; n++; }
      assert.ok(s.sieger !== null, modus + " Stufe " + stufe + " wurde nicht fertig");
    }
  });
  // Bot Mittel schafft 121 mindestens einmal in fünf Spielen
  let erfolg = false;
  for (let k = 0; k < 5 && !erfolg; k++) {
    let g = L.neuesSpiel({ modus: "training121", spieler: [{ name: "Bot Mittel", bot: true, stufe: 2 }, { name: "Bot Leicht", bot: true, stufe: 1 }] });
    let n = 0;
    while (g.sieger === null && n < 60000) { g = L.wurf(g, L.botWurf(g)).spiel; n++; }
    assert.ok(g.sieger !== null, "121 der Bots wurde nicht fertig");
    if (g.spieler[0].hoechstes >= 121) erfolg = true;
  }
  assert.ok(erfolg, "Bot Mittel soll 121 mindestens einmal schaffen");
  // Elimination mit 3 Spielern
  let e = L.neuesSpiel({ modus: "elimination", spieler: ["Mensch", { name: "Bot Mittel", bot: true, stufe: 2 }, { name: "Bot Leicht", bot: true, stufe: 1 }] });
  let ne = 0;
  while (e.sieger === null && ne < 120000) { e = L.wurf(e, L.botWurf(e)).spiel; ne++; }
  assert.ok(e.sieger !== null, "Elimination der Bots wurde nicht fertig");
  // X01 Teams mit 4 Bots
  let x = L.neuesSpiel({ modus: "x01-teams", spieler: ["Bot Mittel", "Bot Leicht", "Bot Mittel 2", "Bot Stark"], legs: 2 });
  let nx = 0;
  while (x.sieger === null && nx < 120000) { x = L.wurf(x, L.botWurf(x)).spiel; nx++; }
  assert.ok(x.sieger !== null, "X01 Teams der Bots wurde nicht fertig");
});

/* ---------- Wurfbild, Leg-Verlauf, Handicap, Korrektur, Revanche ---------- */

function drei(s, seg, mult) {
  let g = s;
  for (let i = 0; i < 3; i++) g = L.wurf(g, { segment: seg, mult: mult || 1 }).spiel;
  return g;
}

function alleDaneben(s) {
  let g = s;
  for (let i = 0; i < 3; i++) g = L.wurf(g, { daneben: true }).spiel;
  return g;
}

test("Wurfbild wird nur bei aktivem Tracking erfasst und ausgewertet", function () {
  let s = L.neuesSpiel({ modus: "x01", start: 301, spieler: ["Anna", "Ben"] });
  eq(s.einstellungen.wurfbild, false);
  eq(s.spieler[0].wurfbild, undefined);
  s = L.wurf(s, { segment: 20, mult: 3 }).spiel;
  eq(s.spieler[0].wurfbild, undefined);
  eq(L.archivEintrag(s).spieler[0].wurfbild, undefined);
  eq(L.wurfbildSpieler([L.archivEintrag(s)]).length, 0);

  let t = L.neuesSpiel({ modus: "x01", start: 301, spieler: ["Anna", "Ben"], wurfbild: true });
  eq(t.einstellungen.wurfbild, true);
  t = L.wurf(t, { segment: 20, mult: 3 }).spiel;
  t = L.wurf(t, { segment: 5, mult: 1 }).spiel;
  t = L.wurf(t, { daneben: true }).spiel;
  // Ben wirft dreimal daneben, danach trifft Anna die D1.
  t = alleDaneben(t);
  t = L.wurf(t, { segment: 1, mult: 2 }).spiel;
  const archiv = L.archivEintrag(t);
  const namen = L.wurfbildSpieler([archiv]);
  eq(namen.indexOf("Anna") >= 0, true);
  const bild = L.wurfbildAuswerten([archiv], "Anna");
  eq(bild.gesamt, 4);
  eq(bild.daneben, 1);
  eq(bild.treffer, 3);
  nah(bild.quote, 0.75);
  const seg20 = bild.segmente.find(function (x) { return x.segment === 20; });
  eq(seg20.anzahl, 1);
  eq(seg20.triple, 1);
  eq(seg20.doppel, 0);
  nah(seg20.anteil, 0.25);
  const seg5 = bild.segmente.find(function (x) { return x.segment === 5; });
  eq(seg5.single, 1);
  const seg1 = bild.segmente.find(function (x) { return x.segment === 1; });
  eq(seg1.doppel, 1);
  eq(bild.ringe[1], 1);
  eq(bild.ringe[2], 1);
  eq(bild.ringe[3], 1);
  eq(bild.segmente.length, 21);
  eq(bild.segmente.filter(function (x) { return x.anzahl === 0; }).length, 18);
  const ben = L.wurfbildAuswerten([archiv], "Ben");
  eq(ben.gesamt, 3);
  eq(ben.daneben, 3);
  eq(ben.treffer, 0);
  eq(L.wurfbildAuswerten([archiv], "Niemand").gesamt, 0);
});

test("Wurfbild zählt auch im Training und bleibt bei anderen Modi aus", function () {
  let c = L.neuesSpiel({ modus: "clock", spieler: ["Anna", "Ben"], wurfbild: true });
  eq(c.einstellungen.wurfbild, true);
  c = L.wurf(c, { segment: 1, mult: 2 }).spiel;
  let arc = L.archivEintrag(c);
  eq(L.wurfbildAuswerten([arc], "Anna").treffer, 1);
  eq(L.wurfbildAuswerten([arc], "Anna").ringe[2], 1);
  const k = L.neuesSpiel({ modus: "cricket", spieler: ["Anna", "Ben"], wurfbild: true });
  eq(k.einstellungen.wurfbild, false);
  eq(k.spieler[0].wurfbild, undefined);
});

test("Leg-Verlauf speichert Würfe, Average, Checkout-Quote und Dauer je Leg", function () {
  let s = L.neuesSpiel({ modus: "x01", start: 40, legs: 2, spieler: ["Anna", "Ben"], elo: false });
  s = L.wurf(s, { segment: 20, mult: 2 }).spiel; // Anna checkt 40 mit einem Dart
  eq(s.legVerlauf.length, 1);
  let l1 = s.legVerlauf[0];
  eq(l1.leg, 1);
  eq(l1.gewinner, "Anna");
  eq(typeof l1.dauer, "number");
  eq(l1.spieler[0].darts, 1);
  eq(l1.spieler[0].punkte, 40);
  nah(l1.spieler[0].average, 120);
  eq(l1.spieler[0].checkouts, 1);
  eq(l1.spieler[0].checkoutVersuche, 1);
  eq(l1.spieler[0].checkoutQuote, 1);
  eq(l1.spieler[1].darts, 0);
  eq(l1.spieler[1].checkoutQuote, null);
  eq(s.leg, 2);
  // Ben beginnt Leg 2 und checkt mit einem Dart.
  eq(s.spieler[s.aktiv].name, "Ben");
  s = L.wurf(s, { segment: 20, mult: 2 }).spiel;
  eq(s.legVerlauf.length, 2);
  let l2 = s.legVerlauf[1];
  eq(l2.leg, 2);
  eq(l2.gewinner, "Ben");
  eq(l2.spieler[1].darts, 1);
  eq(l2.spieler[1].punkte, 40);
  nah(l2.spieler[1].average, 120);
  eq(l2.spieler[0].darts, 0);
  eq(s.spieler[0].punkte, 40);
  eq(s.spieler[1].punkte, 40);
  // Anna gewinnt Leg 3 und damit das Spiel.
  s = L.wurf(s, { segment: 20, mult: 2 }).spiel;
  eq(s.sieger, 0);
  eq(s.legVerlauf.length, 3);
  eq(s.legVerlauf[2].gewinner, "Anna");
  const archiv = L.archivEintrag(s);
  eq(archiv.legVerlauf.length, 3);
  eq(archiv.legVerlauf[0].spieler[0].average, 120);
  const kopie = L.klon(archiv);
  kopie.legVerlauf[0].spieler[0].darts = 99;
  eq(archiv.legVerlauf[0].spieler[0].darts, 1);
});

test("Handicap: Startrest gilt für alle Legs und macht das Spiel Unrated", function () {
  let s = L.neuesSpiel({
    modus: "x01", start: 501, legs: 2, elo: true,
    spieler: [{ name: "Anna", handicapStart: 401 }, { name: "Ben" }]
  });
  eq(s.spieler[0].punkte, 401);
  eq(s.spieler[1].punkte, 501);
  eq(s.einstellungen.handicap, true);
  eq(s.einstellungen.elo, false);
  eq(s.spieler[0].handicapStart, 401);
  eq(s.spieler[1].handicapStart, undefined);
  eq(s.spieler[0].extraDarts, 0);
  const archiv = L.archivEintrag(s);
  eq(archiv.elo, false);
  eq(archiv.spieler[0].handicapStart, 401);
  // Anna checkt 40 zum Leggewinn – danach startet sie wieder mit 401.
  s.spieler[0].punkte = 40;
  s = L.wurf(s, { segment: 20, mult: 2 }).spiel;
  eq(s.leg, 2);
  eq(s.spieler[0].punkte, 401);
  eq(s.spieler[1].punkte, 501);
  // Ein zu hoher oder ungültiger Startrest wird ignoriert.
  const u = L.neuesSpiel({ modus: "x01", start: 501, elo: true, spieler: [{ name: "A", handicapStart: 501 }, { name: "B", handicapStart: 1 }] });
  eq(u.einstellungen.handicap, false);
  eq(u.einstellungen.elo, true);
  eq(u.spieler[0].punkte, 501);
  // Ohne Handicap bleibt Elo an.
  const n = L.neuesSpiel({ modus: "x01", start: 501, elo: true, spieler: ["Anna", "Ben"] });
  eq(n.einstellungen.elo, true);
  eq(L.archivEintrag(n).elo, true);
});

test("Handicap: zusätzliche Darts verlängern die Aufnahme", function () {
  let s = L.neuesSpiel({
    modus: "x01", start: 501, elo: true,
    spieler: [{ name: "Anna", extraDarts: 1 }, { name: "Ben" }]
  });
  eq(s.einstellungen.handicap, true);
  eq(s.einstellungen.elo, false);
  eq(L.dartsProAufnahme(s, s.spieler[0]), 4);
  eq(L.dartsProAufnahme(s, s.spieler[1]), 3);
  s = L.wurf(s, { segment: 1, mult: 1 }).spiel;
  s = L.wurf(s, { segment: 1, mult: 1 }).spiel;
  s = L.wurf(s, { segment: 1, mult: 1 }).spiel;
  eq(s.aktiv, 0);
  eq(s.aufnahme.length, 3);
  s = L.wurf(s, { segment: 5, mult: 1 }).spiel;
  eq(s.aktiv, 1);
  eq(s.spieler[0].punkte, 493);
  eq(s.spieler[0].stats.darts, 4);
  eq(s.spieler[0].stats.aufnahmen, 1);
  eq(s.aufnahmenLog.length, 1);
  eq(s.aufnahmenLog[0].darts.length, 4);
  // Ben wirft normal drei Darts.
  let t = alleDaneben(s);
  eq(t.aktiv, 0);
  let u = L.neuesSpiel({ modus: "x01", start: 301, spieler: [{ name: "Anna", extraDarts: 2 }, { name: "Ben" }] });
  eq(L.dartsProAufnahme(u, u.spieler[0]), 5);
  let v = alleDaneben(u);
  eq(v.aktiv, 0);
  v = L.wurf(v, { segment: 1, mult: 1 }).spiel;
  v = L.wurf(v, { segment: 1, mult: 1 }).spiel;
  eq(v.aktiv, 1);
  eq(v.spieler[0].stats.darts, 5);
  // In anderen Modi gibt es keine Extra-Darts.
  const c = L.neuesSpiel({ modus: "clock", spieler: [{ name: "Anna", extraDarts: 2 }, "Ben"] });
  eq(L.dartsProAufnahme(c, c.spieler[0]), 3);
});

test("Rückgängig über einen Bust führt mit einem Tipp zurück", function () {
  let s = L.neuesSpiel({ modus: "x01", start: 50, spieler: ["Anna", "Ben"] });
  const vorBust = L.klon(s);
  const stapel = [vorBust];
  const r = L.wurf(s, { segment: 20, mult: 3 }); // 60 > 50 → Bust
  eq(r.ereignis, "bust");
  eq(r.spiel.aktiv, 1);
  eq(r.spiel.spieler[0].punkte, 50);
  const zurueck = L.undoZiel(stapel);
  eq(stapel.length, 0);
  eq(zurueck.aktiv, 0);
  eq(zurueck.spieler[0].punkte, 50);
  eq(zurueck.aufnahme.length, 0);
  eq(zurueck.spieler[0].stats.darts, 0);
  eq(L.undoZiel([]), null);
});

test("Rückgängig über Bust und Bot-Aufnahme überspringt Bot-Würfe", function () {
  let s = L.neuesSpiel({ modus: "x01", start: 50, spieler: ["Anna", { name: "Bot Mittel", bot: true, stufe: 2 }, "Clara"] });
  const stapel = [L.klon(s)];
  const r = L.wurf(s, { segment: 20, mult: 3 }); // Anna bustet → Bot am Zug
  eq(r.ereignis, "bust");
  eq(r.spiel.aktiv, 1);
  let b = r.spiel;
  let schutz = 0;
  while (b.aktiv === 1 && b.sieger == null && schutz < 12) {
    stapel.push(L.klon(b));
    b = L.wurf(b, L.botWurf(b, Math.random)).spiel;
    schutz++;
  }
  assert.ok(b.aktiv !== 1 || b.sieger != null, "Bot sollte fertig werfen");
  eq(stapel.length > 1, true);
  const zurueck = L.undoZiel(stapel);
  eq(zurueck.aktiv, 0);
  eq(zurueck.spieler[0].punkte, 50);
  eq(zurueck.spieler[0].stats.darts, 0);
  eq(stapel.length, 0);
});

test("Aufnahme korrigieren spielt das Spiel neu ab und behält die Teil-Aufnahme", function () {
  let s = L.neuesSpiel({ modus: "x01", start: 301, spieler: ["Anna", "Ben"], elo: false });
  s = drei(s, 1, 1); // Anna: 301 → 298
  s = alleDaneben(s); // Ben
  s = drei(s, 1, 1); // Anna: 298 → 295
  s = alleDaneben(s); // Ben
  s = L.wurf(s, { segment: 1, mult: 1 }).spiel; // Anna Teil-Aufnahme: 294, 1 Dart
  eq(s.aufnahmenLog.length, 4);
  eq(s.spieler[0].punkte, 294);
  const neu = L.korrigiereAufnahme(s, 0, [
    { segment: 20, mult: 3 }, { segment: 20, mult: 3 }, { segment: 20, mult: 3 }
  ]);
  eq(neu.id, s.id);
  eq(neu.aktiv, 0);
  eq(neu.spieler[0].punkte, 117); // 301 - 180 - 3 - 1
  eq(neu.spieler[1].punkte, 301);
  eq(neu.aufnahme.length, 1);
  eq(neu.aufnahme[0].segment, 1);
  eq(neu.aufnahmenLog.length, 4);
  eq(neu.aufnahmenLog[0].darts[0].segment, 20);
  eq(neu.spieler[0].stats.darts, 6); // zwei abgeschlossene Aufnahmen; der laufende Dart zählt nach dem Aufnahme-Ende
  eq(neu.spieler[0].stats.aufnahmen, 2);
  eq(neu.spieler[0].stats.punkte, 183);
  eq(s.spieler[0].punkte, 294); // Original bleibt unverändert
  eq(s.aufnahmenLog[0].darts[0].segment, 1);
  // Kürzere Korrektur wird mit Fehlwürfen bis zum Aufnahme-Ende aufgefüllt.
  const kurz = L.korrigiereAufnahme(s, 0, [{ segment: 20, mult: 2 }]);
  eq(kurz.aufnahmenLog.length, 4);
  eq(kurz.aufnahmenLog[0].darts.length, 3);
  eq(kurz.aufnahmenLog[0].darts[0].mult, 2);
  eq(kurz.aufnahmenLog[0].darts[1].daneben, true);
  eq(kurz.spieler[0].punkte, 257); // 301 - 40 - 3 - 1
  eq(kurz.aktiv, 0);
  eq(kurz.aufnahme.length, 1);
  eq(kurz.spieler[0].stats.darts, 6);
  eq(kurz.spieler[0].stats.aufnahmen, 2);
  assert.throws(function () { L.korrigiereAufnahme(s, 0, []); });
  assert.throws(function () { L.korrigiereAufnahme(s, 99, [{ segment: 1, mult: 1 }]); });
  assert.throws(function () { L.korrigiereAufnahme(L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"] }), 0, [{ daneben: true }]); });
});

test("Korrektur über Bust hinweg rechnet Punkte und Legs neu", function () {
  let s = L.neuesSpiel({ modus: "x01", start: 60, legs: 2, spieler: ["Anna", "Ben"], elo: false });
  s = L.wurf(s, { segment: 20, mult: 2 }).spiel; // Anna: 60 → 20
  s = L.wurf(s, { segment: 10, mult: 2 }).spiel; // 20 → 0, Leggewinn Anna!
  eq(s.leg, 2);
  eq(s.legVerlauf.length, 1);
  eq(s.legVerlauf[0].gewinner, "Anna");
  // Ein Spiel, in dem Anna mit T20 überwirft, per Korrektur in ein Leggewinn-Spiel verwandeln.
  let b = L.neuesSpiel({ modus: "x01", start: 60, legs: 2, spieler: ["Anna", "Ben"], elo: false });
  b = L.wurf(b, { segment: 20, mult: 3 }).spiel; // 60 → Bust
  eq(b.aktiv, 1);
  eq(b.spieler[0].punkte, 60);
  const neu = L.korrigiereAufnahme(b, 0, [{ segment: 20, mult: 2 }, { segment: 10, mult: 2 }]);
  eq(neu.leg, 2);
  eq(neu.aktiv, 1); // Ben beginnt das nächste Leg
  eq(neu.spieler[0].legs, 1);
  eq(neu.spieler[0].punkte, 60);
  eq(neu.spieler[1].punkte, 60);
  eq(neu.aufnahme.length, 0);
  eq(neu.legVerlauf.length, 1);
  eq(neu.legVerlauf[0].gewinner, "Anna");
  eq(neu.legVerlauf[0].spieler[0].darts, 2);
});

test("Revanche startet mit gleichen Spielern und Einstellungen neu", function () {
  let s = L.neuesSpiel({
    modus: "x01", start: 501, doubleOut: true, doubleIn: true, legs: 2, elo: true, wurfbild: true,
    spieler: [{ name: "Anna", handicapStart: 401, extraDarts: 1 }, { name: "Ben" }, { name: "Bot Leicht", bot: true, stufe: 1 }]
  });
  s.turnier = { id: "t1", name: "Turnier", matchId: "m1" };
  s = L.wurf(s, { segment: 20, mult: 1 }).spiel;
  s.sieger = 1;
  s.beendet = new Date().toISOString();
  const r = L.revancheSpiel(s);
  assert.notStrictEqual(r.id, s.id);
  eq(r.modus, "x01");
  eq(r.sieger, null);
  eq(r.beendet, null);
  eq(r.turnier, null);
  eq(r.einstellungen.start, 501);
  eq(r.einstellungen.doubleOut, true);
  eq(r.einstellungen.doubleIn, true);
  eq(r.einstellungen.legs, 2);
  eq(r.einstellungen.handicap, true);
  eq(r.einstellungen.elo, false);
  eq(r.einstellungen.wurfbild, true);
  eq(r.spieler.map(function (p) { return p.name; }).join(","), "Anna,Ben,Bot Leicht");
  eq(r.spieler[2].bot, true);
  eq(r.spieler[2].stufe, 1);
  eq(r.spieler[0].punkte, 401);
  eq(r.spieler[0].handicapStart, 401);
  eq(r.spieler[0].extraDarts, 1);
  eq(r.spieler[1].punkte, 501);
  eq(r.spieler[0].wurfbild.gesamt, 0);
  eq(r.legVerlauf.length, 0);
  eq(r.aufnahmenLog.length, 0);
  eq(r.leg, 1);
  eq(r.aktiv, 0);
  // Revanche ohne Handicap behält Elo und Modus-Einstellungen.
  const normal = L.neuesSpiel({ modus: "x01", start: 301, legs: 3, elo: true, spieler: ["Anna", "Ben"] });
  const rn = L.revancheSpiel(normal);
  eq(rn.einstellungen.start, 301);
  eq(rn.einstellungen.legs, 3);
  eq(rn.einstellungen.elo, true);
  eq(rn.einstellungen.handicap, false);
  eq(rn.spieler[0].punkte, 301);
  const c = L.neuesSpiel({ modus: "clock", nurDoppel: true, spieler: ["Anna", "Ben"] });
  const rc = L.revancheSpiel(c);
  eq(rc.modus, "clock");
  eq(rc.einstellungen.nurDoppel, true);
  eq(rc.einstellungen.legs, 1);
  const team = L.neuesSpiel({ modus: "x01-teams", start: 301, spieler: ["A", "B", "C", "D"] });
  const rt = L.revancheSpiel(team);
  eq(rt.modus, "x01-teams");
  eq(rt.spieler.length, 4);
  eq(rt.einstellungen.elo, false);
});

/* ---------- Sprach-Eingabe ---------- */

test("parseZahl versteht deutsche und englische Zahlwörter", function () {
  eq(L.parseZahl("einhundertachtzig"), 180);
  eq(L.parseZahl("achtundfünfzig"), 58);
  eq(L.parseZahl("einhundertneunundneunzig"), 199);
  eq(L.parseZahl("siebzehn"), 17);
  eq(L.parseZahl("one hundred eighty"), 180);
  eq(L.parseZahl("fifty-eight"), 58);
  eq(L.parseZahl("one hundred and seventy"), 170);
  eq(L.parseZahl("180"), 180);
  eq(L.parseZahl("0"), 0);
  eq(L.parseZahl("hallo"), null);
  eq(L.parseZahl(""), null);
});

test("parseSprachBefehl erkennt deutsche und englische Darts", function () {
  const a = L.parseSprachBefehl("triple zwanzig");
  eq(a.typ, "dart"); eq(a.dart.segment, 20); eq(a.dart.mult, 3);
  const b = L.parseSprachBefehl("doppel 20");
  eq(b.typ, "dart"); eq(b.dart.segment, 20); eq(b.dart.mult, 2);
  const c = L.parseSprachBefehl("single eleven");
  eq(c.typ, "dart"); eq(c.dart.segment, 11); eq(c.dart.mult, 1);
  const d = L.parseSprachBefehl("T20");
  eq(d.typ, "dart"); eq(d.dart.segment, 20); eq(d.dart.mult, 3);
  const e = L.parseSprachBefehl("D-Bull");
  eq(e.typ, "dart"); eq(e.dart.segment, 25); eq(e.dart.mult, 2);
  const f = L.parseSprachBefehl("bull");
  eq(f.typ, "dart"); eq(f.dart.segment, 25); eq(f.dart.mult, 1);
  const g = L.parseSprachBefehl("bullseye");
  eq(g.typ, "dart"); eq(g.dart.segment, 25); eq(g.dart.mult, 2);
  const h = L.parseSprachBefehl("double twenty");
  eq(h.typ, "dart"); eq(h.dart.segment, 20); eq(h.dart.mult, 2);
  const i = L.parseSprachBefehl("triple 25");
  eq(i.typ, "unbekannt");
  const j = L.parseSprachBefehl("doppel 21");
  eq(j.typ, "unbekannt");
});

test("parseSprachBefehl erkennt Scores, Fehlwurf, kein Score und Bust", function () {
  const a = L.parseSprachBefehl("einhundertachtzig");
  eq(a.typ, "score"); eq(a.wert, 180);
  const b = L.parseSprachBefehl("achtundfünfzig");
  eq(b.typ, "score"); eq(b.wert, 58);
  const c = L.parseSprachBefehl("fifty eight");
  eq(c.typ, "score"); eq(c.wert, 58);
  eq(L.parseSprachBefehl("kein Score").typ, "keinScore");
  eq(L.parseSprachBefehl("no score").typ, "keinScore");
  eq(L.parseSprachBefehl("nichts").typ, "keinScore");
  eq(L.parseSprachBefehl("0").typ, "keinScore");
  eq(L.parseSprachBefehl("Fehlwurf").typ, "miss");
  eq(L.parseSprachBefehl("miss").typ, "miss");
  eq(L.parseSprachBefehl("Bust").typ, "bust");
  eq(L.parseSprachBefehl("busted").typ, "bust");
  eq(L.parseSprachBefehl("überworfen").typ, "bust");
  eq(L.parseSprachBefehl("hallo").typ, "unbekannt");
  eq(L.parseSprachBefehl("dreihundert").typ, "unbekannt");
  eq(L.parseSprachBefehl("").typ, "unbekannt");
});

test("scoreZuDarts liefert gültige Dart-Folgen", function () {
  const a = L.scoreZuDarts(180, 3, 501, true);
  eq(a.length, 3);
  eq(a.map(function (d) { return d.segment + "x" + d.mult; }).join(" "), "20x3 20x3 20x3");
  const b = L.scoreZuDarts(170, 3, 170, true);
  eq(b.map(function (d) { return d.segment + "x" + d.mult; }).join(" "), "20x3 20x3 25x2");
  const c = L.scoreZuDarts(100, 3, 100, true);
  eq(c.reduce(function (s, d) { return s + d.segment * d.mult; }, 0), 100);
  eq(c[c.length - 1].mult, 2);
  const d = L.scoreZuDarts(58, 3, 58, true);
  eq(d.reduce(function (s, x) { return s + (x.daneben ? 0 : x.segment * x.mult); }, 0), 58);
  eq(d[d.length - 1].mult, 2);
  const e = L.scoreZuDarts(0, 3, 501, true);
  eq(e.length, 3);
  eq(e.every(function (x) { return x.daneben; }), true);
  eq(L.scoreZuDarts(181, 3, 501, true), null);
  eq(L.scoreZuDarts(169, 3, 169, true), null);
  eq(L.scoreZuDarts(1, 3, 1, true), null);
  eq(L.scoreZuDarts(-1, 3, 501, true), null);
});

test("bustAusloesen setzt den Rest zurück und gibt den Zug weiter", function () {
  let s = L.neuesSpiel({ modus: "x01", start: 50, doubleOut: true, spieler: ["Anna", "Ben"] });
  s = L.wurf(s, { segment: 10, mult: 1 }).spiel;
  eq(s.spieler[0].punkte, 40);
  eq(s.aufnahme.length, 1);
  const vorher = L.klon(s);
  const r = L.bustAusloesen(s);
  eq(r.ereignis, "bust");
  eq(r.spiel.aktiv, 1);
  eq(r.spiel.spieler[0].punkte, 50);
  eq(r.spiel.aufnahme.length, 0);
  eq(s.spieler[0].punkte, 40); // Original bleibt unverändert
  eq(vorher.aktiv, 0);
  const fertig = L.neuesSpiel({ modus: "x01", start: 40, spieler: ["Anna", "Ben"] });
  fertig.sieger = 0;
  const rf = L.bustAusloesen(fertig);
  eq(rf.ereignis, "fertig");
  eq(rf.spiel.sieger, 0);
});

/* ---------- Online-Liga ---------- */

test("onlineLigaTabelle zählt Spiele, Legs und Punkte", function () {
  const liga = {
    punkteSieg: 2,
    spiele: [
      { spieler: ["Anna", "Ben"], legs: [2, 1], sieger: "Anna" },
      { spieler: ["Clara", "Anna"], legs: [2, 0], sieger: "Clara" },
      { spieler: ["Solo"], legs: [1], sieger: "Solo" }
    ]
  };
  const t = L.onlineLigaTabelle(liga);
  eq(t.length, 3);
  eq(t[0].name, "Clara");
  eq(t[0].punkte, 2);
  eq(t[0].spiele, 1);
  eq(t[0].legsFuer, 2);
  eq(t[0].legsGegen, 0);
  eq(t[0].diff, 2);
  eq(t[1].name, "Anna");
  eq(t[1].punkte, 2);
  eq(t[1].spiele, 2);
  eq(t[1].legsFuer, 2);
  eq(t[1].legsGegen, 3);
  eq(t[1].diff, -1);
  eq(t[2].name, "Ben");
  eq(t[2].punkte, 0);
  eq(t[2].spiele, 1);
  eq(t[2].legsFuer, 1);
  eq(t[2].legsGegen, 2);
  eq(L.onlineLigaTabelle(null).length, 0);
  eq(L.onlineLigaTabelle({ spiele: [] }).length, 0);
});

test("onlineLigaTabelle unterstützt 3-Punkte-Regel, Teams und Mehrspieler", function () {
  const liga = {
    punkteSieg: 3,
    spiele: [
      { spieler: ["Anna", "Ben"], legs: [2, 1], sieger: "Anna" },
      { spieler: ["Team A", "Team B"], legs: [2, 0], sieger: "Team A", team: true },
      { spieler: ["A", "B", "C"], legs: [2, 1, 0], sieger: "A" }
    ]
  };
  const t = L.onlineLigaTabelle(liga);
  function zeile(name) { return t.find(function (r) { return r.name === name; }); }
  eq(zeile("Anna").punkte, 3);
  eq(zeile("Ben").punkte, 0);
  eq(zeile("Team A").punkte, 3);
  eq(zeile("Team A").spiele, 1);
  eq(zeile("Team A").legsFuer, 2);
  eq(zeile("Team B").legsGegen, 2);
  eq(zeile("A").punkte, 3);
  eq(zeile("A").spiele, 1);
  eq(zeile("B").spiele, 1);
  eq(zeile("B").legsFuer, 1);
  eq(zeile("B").legsGegen, 2);
  eq(zeile("B").diff, -1);
  eq(zeile("C").punkte, 0);
  eq(zeile("C").legsFuer, 0);
  eq(zeile("C").legsGegen, 3);
  eq(zeile("C").diff, -3);
});

/* ---------- Team-Generator ---------- */

test("teamsMischen teilt nach Elo-Stärke fair auf", function () {
  const r = L.teamsMischen(["Anna", "Ben", "Clara", "Dirk"], "staerke", { Anna: 1400, Ben: 1300, Clara: 1150, Dirk: 1000 });
  eq(r.modus, "staerke");
  eq(r.teamA.spieler.join(","), "Anna,Dirk");
  eq(r.teamB.spieler.join(","), "Ben,Clara");
  eq(r.teamA.summe, 2400);
  eq(r.teamB.summe, 2450);
  eq(r.teamA.durchschnitt, 1200);
  eq(r.teamB.durchschnitt, 1225);
  eq(r.differenz, 50);
  eq(r.teamA.spieler.length, 2);
  eq(r.teamB.spieler.length, 2);
  // Ohne Elo-Werte gilt der Startwert 1200 für alle.
  const o = L.teamsMischen(["Anna", "Ben", "Clara", "Dirk"], "staerke", {});
  eq(o.differenz, 0);
  eq(o.teamA.spieler.length + o.teamB.spieler.length, 4);
  // Ungerade Spielerzahl: Teams bleiben höchstens einen Spieler auseinander.
  const u = L.teamsMischen(["Anna", "Ben", "Clara"], "staerke", { Anna: 1500, Ben: 1400, Clara: 1300 });
  assert.ok(Math.abs(u.teamA.spieler.length - u.teamB.spieler.length) <= 1);
  eq(u.teamA.spieler.concat(u.teamB.spieler).sort().join(","), "Anna,Ben,Clara");
  assert.throws(function () { L.teamsMischen(["Anna"], "staerke", {}); });
  assert.throws(function () { L.teamsMischen(["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M"], "zufall", {}); });
});

test("teamsMischen mischt per Zufall gleich groß", function () {
  const r = L.teamsMischen(["A", "B", "C", "D"], "zufall", {}, function () { return 0; });
  eq(r.modus, "zufall");
  eq(r.teamA.spieler.join(","), "B,D");
  eq(r.teamB.spieler.join(","), "C,A");
  eq(r.teamA.spieler.length, 2);
  eq(r.teamB.spieler.length, 2);
  const r2 = L.teamsMischen(["A", "B", "C", "D"], "zufall", {}, function () { return 0; });
  eq(r2.teamA.spieler.join(","), r.teamA.spieler.join(","));
  const r3 = L.teamsMischen([" A ", "B", "C", "D", "E"], "zufall", { A: 1300 });
  eq(r3.teamA.spieler.length, 3);
  eq(r3.teamB.spieler.length, 2);
  eq(r3.teamA.spieler.concat(r3.teamB.spieler).sort().join(","), "A,B,C,D,E");
});

/* ---------- Turnier-Code ---------- */

test("turnierCode und turnierAusCode erhalten den Turnierstand", function () {
  let t = L.turnierErstellen({ spieler: ["Anna", "Ben", "Müller", "Dirk"], format: "ko", bestOf: 3 });
  t.name = "FlightBull Cup";
  const m = t.matches[0];
  t = L.turnierErgebnis(t, m.id, { siegerName: m.a, legsA: 2, legsB: 1 });
  const code = L.turnierCode(t);
  eq(code.indexOf("FB1."), 0);
  const z = L.turnierAusCode(code);
  eq(z.id, t.id);
  eq(z.name, "FlightBull Cup");
  eq(z.format, "ko");
  eq(z.bestOf, 3);
  eq(z.elo, true);
  eq(z.spieler.join(","), "Anna,Ben,Müller,Dirk");
  eq(z.matches.length, t.matches.length);
  eq(z.matches[0].legsA, 2);
  eq(z.matches[0].legsB, 1);
  eq(z.matches[0].sieger, t.matches.find(function (x) { return x.id === m.id; }).sieger);
  eq(z.matches[0].spielId, null);
  eq(L.turnierAusCode("https://beispiel.de/?turnier=" + code).name, "FlightBull Cup");
  eq(L.turnierAusCode(code).fertig, false);
});

test("Doppel-K.o.- und Liga-Turnier überstehen den Code", function () {
  let d = L.turnierErstellen({ spieler: ["A", "B", "C", "D"], format: "doppelko", bestOf: 1, elo: false });
  d.name = "Doppel-Cup";
  const m = d.matches.find(function (x) { return x.a && x.b && !x.freilos; });
  d = L.turnierErgebnis(d, m.id, { siegerName: m.a, legsA: 1, legsB: 0 });
  const zd = L.turnierAusCode(L.turnierCode(d));
  eq(zd.format, "doppelko");
  eq(zd.elo, false);
  eq(zd.name, "Doppel-Cup");
  eq(zd.matches.length, d.matches.length);
  const bespielt = zd.matches.find(function (x) { return x.id === m.id; });
  eq(bespielt.legsA, 1);
  eq(bespielt.sieger, m.a);
  const mitQuelle = d.matches.find(function (x) { return x.quelleA && x.quelleB; });
  assert.ok(mitQuelle);
  const qDecoded = zd.matches.find(function (x) { return x.id === mitQuelle.id; });
  eq(qDecoded.quelleA.bereich, mitQuelle.quelleA.bereich);
  eq(qDecoded.quelleA.art, mitQuelle.quelleA.art);
  eq(qDecoded.quelleB.bereich, mitQuelle.quelleB.bereich);
  eq(qDecoded.quelleB.art, mitQuelle.quelleB.art);
  let l = L.turnierErstellen({ spieler: ["A", "B", "C"], format: "liga", bestOf: 1 });
  l.name = "Liga-Cup";
  l = L.turnierErgebnis(l, l.matches[0].id, { siegerName: l.matches[0].a, legsA: 1, legsB: 0 });
  const zl = L.turnierAusCode(L.turnierCode(l));
  eq(zl.format, "liga");
  eq(zl.matches.length, 3);
  eq(zl.matches[0].sieger, l.matches[0].a);
});

test("turnierCode lehnt ungültige Daten ab", function () {
  eq(L.turnierCode(null), "");
  eq(L.turnierCode({ spieler: ["A"], matches: [] }), "");
  eq(L.turnierAusCode(""), null);
  eq(L.turnierAusCode("kaputt"), null);
  eq(L.turnierAusCode("FB1."), null);
  const falsch = "FB1." + Buffer.from(JSON.stringify({ v: 2, s: ["A", "B"], m: [["m1"]] })).toString("base64url");
  eq(L.turnierAusCode(falsch), null);
  const ohneMatches = "FB1." + Buffer.from(JSON.stringify({ v: 1, s: ["A", "B"], m: [] })).toString("base64url");
  eq(L.turnierAusCode(ohneMatches), null);
});

/* ---------- Aufwärm-Timer ---------- */

test("Aufwärm-Routine enthält drei Übungen mit Zielen", function () {
  const r = L.aufwaermRoutine();
  eq(r.length, 3);
  eq(r.map(function (u) { return u.id; }).join(","), "zwanzig,doppel,bull");
  eq(r.map(function (u) { return u.darts; }).join(","), "20,20,10");
  eq(r.map(function (u) { return u.zeit; }).join(","), "90,120,60");
  const z = L.aufwaermNeueSitzung();
  eq(z.index, 0);
  eq(z.wurf, 0);
  eq(z.treffer, 0);
  eq(z.rest, 90);
  eq(z.fertig, false);
  eq(z.ergebnisse.length, 0);
});

test("Aufwärm-Timer zählt Treffer und wechselt die Übung", function () {
  const start = L.aufwaermNeueSitzung();
  let z = start;
  for (let i = 0; i < 20; i++) z = L.aufwaermWurf(z, true);
  eq(z.index, 1);
  eq(z.rest, 120);
  eq(z.ergebnisse.length, 1);
  eq(z.ergebnisse[0].id, "zwanzig");
  eq(z.ergebnisse[0].treffer, 20);
  eq(z.ergebnisse[0].darts, 20);
  eq(z.ergebnisse[0].quote, 1);
  eq(z.ergebnisse[0].abgebrochen, false);
  eq(z.ergebnisse[0].zeitAus, false);
  eq(start.index, 0); // Eingaben verändern den alten Stand nicht
  eq(start.wurf, 0);
  for (let i = 0; i < 4; i++) z = L.aufwaermWurf(z, false);
  eq(z.index, 1);
  eq(z.wurf, 4);
  eq(z.treffer, 0);
  for (let i = 0; i < 16; i++) z = L.aufwaermWurf(z, i % 2 === 0);
  eq(z.index, 2);
  eq(z.ergebnisse.length, 2);
  eq(z.ergebnisse[1].treffer, 8);
  eq(z.ergebnisse[1].darts, 20);
  eq(z.ergebnisse[1].quote, 0.4);
  for (let i = 0; i < 10; i++) z = L.aufwaermWurf(z, true);
  eq(z.fertig, true);
  eq(z.index, 2);
  eq(z.rest, 0);
  eq(z.ergebnisse.length, 3);
  eq(z.ergebnisse[2].treffer, 10);
  eq(z.ergebnisse[2].darts, 10);
});

test("Aufwärm-Timer läuft bei Zeitablauf weiter", function () {
  let z = L.aufwaermNeueSitzung();
  for (let i = 0; i < 90; i++) z = L.aufwaermSekunde(z);
  eq(z.index, 1);
  eq(z.rest, 120);
  eq(z.ergebnisse.length, 1);
  eq(z.ergebnisse[0].zeitAus, true);
  eq(z.ergebnisse[0].abgebrochen, false);
  eq(z.ergebnisse[0].treffer, 0);
  eq(z.ergebnisse[0].darts, 0);
  eq(z.ergebnisse[0].quote, 0);
  for (let i = 0; i < 120; i++) z = L.aufwaermSekunde(z);
  eq(z.index, 2);
  eq(z.rest, 60);
  eq(z.ergebnisse.length, 2);
  eq(z.ergebnisse[1].zeitAus, true);
  for (let i = 0; i < 60; i++) z = L.aufwaermSekunde(z);
  eq(z.fertig, true);
  eq(z.ergebnisse.length, 3);
  eq(z.ergebnisse[2].zeitAus, true);
  eq(z.rest, 0);
  const b = L.aufwaermBericht(z);
  eq(b.darts, 0);
  eq(b.treffer, 0);
  eq(b.quote, 0);
  eq(b.note, "Weiter üben – jeder Wurf zählt.");
  const fest = L.aufwaermSekunde(z);
  const fest2 = L.aufwaermWurf(fest, true);
  eq(fest2.fertig, true);
  eq(fest2.ergebnisse.length, 3);
  eq(fest2.wurf, 0);
});

test("Aufwärm-Timer bricht bei Zeitablauf nur die aktuelle Übung ab", function () {
  let z = L.aufwaermNeueSitzung();
  for (let i = 0; i < 3; i++) z = L.aufwaermWurf(z, true);
  for (let i = 0; i < 2; i++) z = L.aufwaermWurf(z, false);
  for (let i = 0; i < 90; i++) z = L.aufwaermSekunde(z);
  eq(z.index, 1);
  eq(z.ergebnisse.length, 1);
  eq(z.ergebnisse[0].treffer, 3);
  eq(z.ergebnisse[0].darts, 5);
  eq(z.ergebnisse[0].quote, 0.6);
  eq(z.ergebnisse[0].zeitAus, true);
  eq(z.ergebnisse[0].abgebrochen, false);
  eq(z.rest, 120);
});

test("Aufwärm-Beenden bricht ab und liefert einen Bericht", function () {
  let z = L.aufwaermNeueSitzung();
  z.start = Date.now() - 42000;
  for (let i = 0; i < 10; i++) z = L.aufwaermWurf(z, true);
  for (let i = 0; i < 5; i++) z = L.aufwaermWurf(z, false);
  const e = L.aufwaermBeenden(z);
  eq(e.fertig, true);
  eq(e.ergebnisse.length, 3);
  eq(e.ergebnisse[0].treffer, 10);
  eq(e.ergebnisse[0].darts, 15);
  nah(e.ergebnisse[0].quote, 2 / 3);
  eq(e.ergebnisse[0].abgebrochen, true);
  eq(e.ergebnisse[0].zeitAus, false);
  eq(e.ergebnisse[1].darts, 0);
  eq(e.ergebnisse[1].abgebrochen, true);
  eq(e.ergebnisse[2].abgebrochen, true);
  const b = L.aufwaermBericht(e);
  eq(b.darts, 15);
  eq(b.treffer, 10);
  nah(b.quote, 2 / 3);
  assert.ok(b.dauer >= 41 && b.dauer <= 45, "Dauer " + b.dauer);
  eq(b.note, "Stark! Dein Arm ist warm.");
  eq(b.uebungen.length, 3);
  eq(L.aufwaermBeenden(e).ergebnisse.length, 3);
  const mittel = L.aufwaermBericht({ ergebnisse: [{ darts: 10, treffer: 5 }] });
  eq(mittel.note, "Guter Aufwärm-Start – bleib dran.");
  const schwach = L.aufwaermBericht({ ergebnisse: [{ darts: 10, treffer: 2 }] });
  eq(schwach.note, "Weiter üben – jeder Wurf zählt.");
});

/* ---------- Dart-Sets ---------- */

test("archivEintrag speichert das gewählte Dart-Set", function () {
  let s = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 301 });
  s.dartSet = { id: "leih1", name: "Leihdarts von Aaron", art: "leih" };
  const a = L.archivEintrag(s);
  eq(a.dartSet.name, "Leihdarts von Aaron");
  eq(a.dartSet.art, "leih");
  a.dartSet.name = "Geändert";
  eq(s.dartSet.name, "Leihdarts von Aaron");
  const ohne = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"] });
  eq(L.archivEintrag(ohne).dartSet, undefined);
  eq(L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"] }).dartSet, undefined);
});

test("dartSetStatistik trennt die Statistik pro Dart-Set", function () {
  const verlauf = [
    {
      modus: "x01",
      dartSet: { id: "eigen1", name: "Meine Steeldarts", art: "eigen" },
      spieler: [
        { name: "Anna", legs: 2, stats: { darts: 9, punkte: 301, genau180: 1, checkouts: 1, hoechstesFinish: 121 } },
        { name: "Ben", legs: 1, stats: { darts: 9, punkte: 180, genau180: 0, checkouts: 0, hoechstesFinish: 0 } }
      ]
    },
    {
      modus: "x01",
      dartSet: { id: "leih1", name: "Leihdarts von Aaron", art: "leih" },
      spieler: [
        { name: "Anna", legs: 1, stats: { darts: 3, punkte: 100, genau180: 0, checkouts: 1, hoechstesFinish: 100 } },
        { name: "Bot Mittel", bot: true, legs: 0, stats: { darts: 3, punkte: 60, checkouts: 0 } }
      ]
    },
    {
      modus: "cricket",
      dartSet: { id: "leih2", name: "Leihdarts von Aaron", art: "leih" },
      spieler: [
        { name: "Anna", legs: 1, stats: { darts: 9, punkte: 50 } },
        { name: "Bot Mittel", bot: true, legs: 0, stats: { darts: 9, punkte: 10 } }
      ]
    },
    {
      modus: "x01",
      spieler: [{ name: "Anna", legs: 5, stats: { darts: 15, punkte: 500 } }]
    },
    {
      modus: "x01",
      dartSet: { id: "gast", name: "Gäste-Darts" },
      spieler: [{ name: "Clara", legs: 1, stats: { darts: 6, punkte: 120, checkouts: 1, hoechstesFinish: 40 } }]
    }
  ];
  const liste = L.dartSetStatistik(verlauf);
  eq(liste.length, 3);
  eq(liste.map(function (x) { return x.name; }).join(","), "Gäste-Darts,Leihdarts von Aaron,Meine Steeldarts");
  const leih = liste.find(function (x) { return x.name === "Leihdarts von Aaron"; });
  eq(leih.art, "leih");
  eq(leih.spiele, 2);
  eq(leih.legs, 2);
  eq(leih.darts, 3);
  eq(leih.punkte, 100);
  eq(leih.genau180, 0);
  eq(leih.checkouts, 1);
  eq(leih.hoechstesFinish, 100);
  nah(leih.schnitt, 100);
  eq(leih.spielerListe.length, 1);
  eq(leih.spielerListe[0].name, "Anna");
  eq(leih.spielerListe[0].schnitt, 100);
  const eigen = liste.find(function (x) { return x.name === "Meine Steeldarts"; });
  eq(eigen.art, "eigen");
  eq(eigen.spiele, 1);
  eq(eigen.legs, 3);
  eq(eigen.darts, 18);
  eq(eigen.punkte, 481);
  eq(eigen.genau180, 1);
  eq(eigen.checkouts, 1);
  eq(eigen.hoechstesFinish, 121);
  nah(eigen.schnitt, 481 * 3 / 18);
  eq(eigen.spielerListe.length, 2);
  eq(eigen.spielerListe[0].name, "Anna");
  nah(eigen.spielerListe[0].schnitt, 301 * 3 / 9);
  eq(eigen.spielerListe[1].name, "Ben");
  nah(eigen.spielerListe[1].schnitt, 60);
  const gast = liste.find(function (x) { return x.name === "Gäste-Darts"; });
  eq(gast.art, "eigen");
  eq(gast.spiele, 1);
  eq(gast.checkouts, 1);
  eq(gast.hoechstesFinish, 40);
  eq(L.dartSetStatistik([]).length, 0);
  eq(L.dartSetStatistik(null).length, 0);
});

/* ---------- Sitzungs-Abzeichen ---------- */

test("ABZEICHEN und abzeichenInfo liefern die vier Auszeichnungen", function () {
  eq(L.ABZEICHEN.length, 4);
  eq(L.ABZEICHEN.map(function (a) { return a.id; }).join(","), "erster180,dreiLegs,besterAverage,saubererCheckout");
  eq(L.abzeichenInfo("erster180").titel, "Erster 180er");
  eq(L.abzeichenInfo("unbekannt"), null);
});

test("abzeichenNeu vergibt 180er, Average und Checkout ohne Dubletten", function () {
  const neu = {
    id: "g1", modus: "x01", beendet: "2026-12-16T10:00:00.000Z",
    spieler: [{ name: "Anna", bot: false, legs: 2, stats: { darts: 9, punkte: 301, genau180: 1, checkouts: 1, hoechstesFinish: 121 } }]
  };
  const a = L.abzeichenNeu([], neu, []);
  eq(a.map(function (b) { return b.id; }).join(","), "erster180,besterAverage,saubererCheckout");
  eq(a.every(function (b) { return b.spieler === "Anna" && b.spielId === "g1" && b.datum === neu.beendet; }), true);
  eq(a[0].titel, "Erster 180er");
  eq(a[2].titel, "Sauberer Checkout");
  eq(L.abzeichenNeu([], neu, a).length, 0);
  const nurEiner = L.abzeichenNeu([], neu, [a[0]]);
  eq(nurEiner.map(function (b) { return b.id; }).join(","), "besterAverage,saubererCheckout");
});

test("abzeichenNeu erkennt drei Legs in Folge", function () {
  const drei = {
    id: "g2", modus: "x01", beendet: "2026-12-16T11:00:00.000Z",
    legVerlauf: [
      { gewinner: "Anna" }, { gewinner: "Ben" }, { gewinner: "Anna" }, { gewinner: "Anna" }, { gewinner: "Anna" }
    ],
    spieler: [{ name: "Anna", bot: false, legs: 3, stats: { darts: 0, punkte: 0 } }]
  };
  const a = L.abzeichenNeu([], drei, []);
  eq(a.map(function (b) { return b.id; }).join(","), "dreiLegs");
  const nichtFolge = {
    id: "g3", modus: "x01", beendet: "2026-12-16T12:00:00.000Z",
    legVerlauf: [
      { gewinner: "Anna" }, { gewinner: "Ben" }, { gewinner: "Anna" }, { gewinner: "Ben" }, { gewinner: "Anna" }
    ],
    spieler: [{ name: "Anna", bot: false, legs: 3, stats: { darts: 0, punkte: 0 } }]
  };
  const b = L.abzeichenNeu([], nichtFolge, []);
  eq(b.some(function (x) { return x.id === "dreiLegs"; }), false);
  // Ohne Leg-Verlauf (ältere Spiele) zählen gewonnene Legs.
  const alt = {
    id: "g4", modus: "x01", beendet: "2026-12-16T12:30:00.000Z",
    spieler: [{ name: "Anna", bot: false, legs: 3, stats: { darts: 0, punkte: 0 } }]
  };
  eq(L.abzeichenNeu([], alt, []).some(function (x) { return x.id === "dreiLegs"; }), true);
});

test("abzeichenNeu prüft Bestwert und ignoriert Bots, Teams und kleine Checkouts", function () {
  const alt = [{ modus: "x01", spieler: [{ name: "Anna", bot: false, stats: { darts: 9, punkte: 180 } }] }];
  const neu = {
    id: "g5", modus: "x01", beendet: "2026-12-16T13:00:00.000Z",
    spieler: [{ name: "Anna", bot: false, legs: 1, stats: { darts: 9, punkte: 300, checkouts: 1, hoechstesFinish: 60 } }]
  };
  eq(L.abzeichenNeu(alt, neu, []).map(function (b) { return b.id; }).join(","), "besterAverage,saubererCheckout");
  const schlechter = L.klon(neu);
  schlechter.spieler[0].stats.punkte = 180;
  schlechter.spieler[0].stats.checkouts = 0;
  schlechter.spieler[0].stats.hoechstesFinish = 0;
  eq(L.abzeichenNeu(alt, schlechter, []).length, 0);
  const unter9 = L.klon(neu);
  unter9.spieler[0].stats.darts = 8;
  unter9.spieler[0].stats.punkte = 300;
  unter9.spieler[0].stats.checkouts = 1;
  unter9.spieler[0].stats.hoechstesFinish = 40;
  eq(L.abzeichenNeu([], unter9, []).length, 0);
  const bot = {
    id: "g6", modus: "x01", beendet: "2026-12-16T13:30:00.000Z",
    legVerlauf: [{ gewinner: "Bot Stark" }, { gewinner: "Bot Stark" }, { gewinner: "Bot Stark" }],
    spieler: [
      { name: "Bot Stark", bot: true, legs: 3, stats: { darts: 9, punkte: 301, genau180: 1, checkouts: 1, hoechstesFinish: 121 } },
      { name: "Bot Leicht", bot: false, legs: 0, stats: { darts: 9, punkte: 301, genau180: 1, checkouts: 1, hoechstesFinish: 121 } }
    ]
  };
  eq(L.abzeichenNeu([], bot, []).length, 0);
  const team = {
    id: "g7", modus: "x01-teams", beendet: "2026-12-16T14:00:00.000Z",
    legVerlauf: [{ gewinner: "Anna" }, { gewinner: "Anna" }, { gewinner: "Anna" }],
    spieler: [
      { name: "Anna", bot: false, team: 0, legs: 3, stats: { darts: 9, punkte: 301, genau180: 1, checkouts: 1, hoechstesFinish: 121 } },
      { name: "Ben", bot: false, team: 1, legs: 0, stats: {} }
    ]
  };
  eq(L.abzeichenNeu([], team, []).length, 0);
  eq(L.abzeichenNeu([], null, []).length, 0);
});

test("scorerUrlNormalisieren ergänzt http und lehnt Ungültiges ab", function () {
  eq(L.scorerUrlNormalisieren("127.0.0.1:8765"), "http://127.0.0.1:8765");
  eq(L.scorerUrlNormalisieren(" http://192.168.1.20:8765/ "), "http://192.168.1.20:8765");
  eq(L.scorerUrlNormalisieren("https://scorer.local/base/"), "https://scorer.local/base");
  eq(L.scorerUrlNormalisieren(""), "");
  eq(L.scorerUrlNormalisieren("ftp://192.168.1.20"), "");
  eq(L.scorerUrlNormalisieren("javascript:alert(1)"), "");
});

test("scorerStatusPruefen liest den Dienststatus", function () {
  const st = L.scorerStatusPruefen({ ok: true, dienst: "flightbull-scorer", version: "1.9", simuliert: true, kalibriert: true, referenz: false, kameras: 3, anzahl_wuerfe: 7, letzter_wurf: { id: "w-1" } });
  eq(st.simuliert, true);
  eq(st.kalibriert, true);
  eq(st.referenz, false);
  eq(st.kameras, 3);
  eq(st.anzahlWuerfe, 7);
  eq(st.letzterWurf.id, "w-1");
  eq(L.scorerStatusPruefen({ ok: false }), null);
  eq(L.scorerStatusPruefen({ ok: true, dienst: "anderer" }), null);
});

test("scorerWurfDart wandelt Single, Double, Triple und Bull um", function () {
  const alsText = function (d) { return JSON.stringify(d); };
  eq(alsText(L.scorerWurfDart({ segment: "Triple", nummer: 20, punkte: 60, ring: "triple", erkannt: true })), alsText({ segment: 20, mult: 3 }));
  eq(alsText(L.scorerWurfDart({ segment: "Double", nummer: 16, punkte: 32, ring: "double", erkannt: true })), alsText({ segment: 16, mult: 2 }));
  eq(alsText(L.scorerWurfDart({ segment: "Single", nummer: 5, punkte: 5, ring: "single", erkannt: true })), alsText({ segment: 5, mult: 1 }));
  eq(alsText(L.scorerWurfDart({ segment: "Bull", nummer: 25, punkte: 25, ring: "aussen", erkannt: true })), alsText({ segment: 25, mult: 1 }));
  eq(alsText(L.scorerWurfDart({ segment: "Bull", nummer: 25, punkte: 50, ring: "innen", erkannt: true })), alsText({ segment: 25, mult: 2 }));
});

test("scorerWurfDart erkennt Miss und lehnt ungültige Würfe ab", function () {
  eq(JSON.stringify(L.scorerWurfDart({ segment: "Miss", nummer: 0, punkte: 0, ring: "miss", erkannt: true })), JSON.stringify({ daneben: true }));
  eq(L.scorerWurfDart({ segment: "Triple", nummer: 20, erkannt: false }), null);
  eq(L.scorerWurfDart({ segment: "Triple", nummer: 21, erkannt: true }), null);
  eq(L.scorerWurfDart({ segment: "Triple", nummer: 25, erkannt: true }), null);
  eq(L.scorerWurfDart({ segment: "Single", nummer: 0, erkannt: true }), null);
  eq(L.scorerWurfDart({ segment: "Unbekannt", nummer: 20, erkannt: true }), null);
  eq(L.scorerWurfDart(null), null);
});

test("scorerWurfText beschreibt Würfe kurz", function () {
  eq(L.scorerWurfText({ segment: "Triple", nummer: 20, punkte: 60 }), "TRIPLE 20 · 60");
  eq(L.scorerWurfText({ segment: "Double", nummer: 16, punkte: 32 }), "DOPPEL 16 · 32");
  eq(L.scorerWurfText({ segment: "Single", nummer: 5, punkte: 5 }), "SINGLE 5 · 5");
  eq(L.scorerWurfText({ segment: "Bull", nummer: 25, punkte: 50, ring: "innen" }), "BULL 50");
  eq(L.scorerWurfText({ segment: "Bull", nummer: 25, punkte: 25, ring: "aussen" }), "BULL 25");
  eq(L.scorerWurfText({ segment: "Miss", nummer: 0, punkte: 0 }), "MISS");
});

test("Auto-Scoring: Doppel-Checkout, Bust und Miss laufen über die normale Spiellogik", function () {
  const s = L.neuesSpiel({ modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], start: 32, doubleOut: true });
  const dart = L.scorerWurfDart({ segment: "Double", nummer: 16, punkte: 32, ring: "double", erkannt: true });
  const r = L.wurf(s, dart);
  eq(r.spiel.sieger, 0);
  eq(r.ereignis, "spiel");
  const b = L.neuesSpiel({ modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], start: 50, doubleOut: true });
  const rb = L.wurf(b, L.scorerWurfDart({ segment: "Triple", nummer: 20, punkte: 60, ring: "triple", erkannt: true }));
  eq(rb.ereignis, "bust");
  eq(rb.spiel.spieler[0].punkte, 50);
  eq(rb.spiel.aktiv, 1);
  const m = L.neuesSpiel({ modus: "x01", spieler: [{ name: "Anna" }, { name: "Ben" }], start: 501, doubleOut: true });
  const rm = L.wurf(m, L.scorerWurfDart({ segment: "Miss", nummer: 0, punkte: 0, ring: "miss", erkannt: true }));
  eq(rm.spiel.spieler[0].punkte, 501);
  eq(rm.spiel.aufnahme.length, 1);
  eq(rm.spiel.aufnahme[0].daneben, true);
});


/* ---------- Version 2.0: Bots, Replay, Statistik, Coach ---------- */

function rngFest(seed) {
  let x = seed >>> 0;
  return function () {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

test("Bot-Reihe: mindestens 10 benannte Bots mit klarer Steigerung", function () {
  const reihe = L.botReihe();
  assert.ok(reihe.length >= 10, "Mindestens 10 Bots");
  const namen = {};
  reihe.forEach(function (b, i) {
    assert.ok(b.name && b.profil && b.profil.length > 10, "Name und Profil: " + b.name);
    assert.ok(!namen[b.name], "Name doppelt: " + b.name);
    namen[b.name] = true;
    eq(L.istBotName(b.name), true, b.name + " ist Bot");
    eq(L.botInfo(b.name).elo, b.elo);
    eq(L.eloStart(b.name), b.elo);
    assert.ok(b.sigma > 0 && b.doppel > 0 && b.checkout > 0);
    if (i > 0) {
      const v = reihe[i - 1];
      assert.ok(b.elo > v.elo, "Elo steigt: " + b.name);
      assert.ok(b.sigma < v.sigma, "Streuung sinkt: " + b.name);
      assert.ok(b.doppel > v.doppel, "Doppel-Trefferquote steigt: " + b.name);
      assert.ok(b.checkout > v.checkout, "Checkout-Qualität steigt: " + b.name);
    }
  });
  const s = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Zara Zen"], start: 501 });
  eq(s.spieler[1].bot, true, "Benannter Bot wird im Spiel erkannt");
  eq(L.botWurf(s, rngFest(3)).daneben === undefined || typeof L.botWurf(s, rngFest(3)) === "object", true);
});

test("Pro-Bots: mindestens 8 echte Profis, sortiert nach Stärke, mit Hinweis", function () {
  const pro = L.proBots();
  assert.ok(pro.length >= 8, "Mindestens 8 Pro-Bots");
  assert.ok(pro.some(function (b) { return b.name === "Luke Littler"; }), "Luke Littler fehlt");
  assert.ok(L.PRO_BOT_HINWEIS.indexOf("Näherungen") >= 0, "Näherungshinweis fehlt");
  for (let i = 0; i < pro.length; i++) {
    const b = pro[i];
    assert.ok(b.pro === true && b.bot === true);
    assert.ok(b.avg > 90 && b.checkoutQuote > 30 && b.rate180 > 0.1, "Werte fehlen: " + b.name);
    assert.ok(b.quelle && b.quelle.length > 2, "Quelle fehlt: " + b.name);
    assert.ok(b.naeherungHinweis != null, "Näherungskennzeichnung fehlt");
    eq(L.istBotName(b.name), true);
    eq(L.botInfo(b.name).pro, true);
    eq(L.eloStart(b.name), b.elo);
    if (i > 0) {
      assert.ok(pro[i - 1].elo >= b.elo, "Nach Stärke sortiert: " + b.name);
      assert.ok(pro[i - 1].avg >= b.avg - 4, "Stärke grob nach Average: " + b.name);
    }
  }
});

test("Bot-Stärken: stärkere Bots gewinnen mehr Spiele", function () {
  function bilanz(a, b, n) {
    let siegeA = 0;
    for (let i = 0; i < n; i++) {
      let s = L.neuesSpiel({ modus: "x01", start: 501, doubleOut: true, spieler: [{ name: a, bot: true }, { name: b, bot: true }], legs: 1 });
      const r = rngFest(100 + i * 37);
      let schutz = 0;
      while (s.sieger === null && schutz++ < 30000) s = L.wurf(s, L.botWurf(s, r)).spiel;
      if (s.sieger === 0) siegeA++;
    }
    return siegeA;
  }
  const klar = bilanz("Zara Zen", "Milo Mücke", 12);
  assert.ok(klar >= 10, "Zara Zen muss klar gegen Milo Mücke gewinnen: " + klar + "/12");
  const mittel = bilanz("Mara Meisterhand", "Lena Locker", 12);
  assert.ok(mittel >= 9, "Mara Meisterhand muss gegen Lena Locker gewinnen: " + mittel + "/12");
  const pro = bilanz("Luke Littler", "Nathan Aspinall", 10);
  assert.ok(pro >= 7, "Luke Littler muss gegen Nathan Aspinall vorne liegen: " + pro + "/10");
});

test("Replay: Wurf für Wurf mit Restscore, Average, Checkout und Bust", function () {
  let s = L.neuesSpiel({ modus: "x01", start: 100, doubleOut: true, spieler: ["Anna", { name: "Mara Meisterhand", bot: true }], legs: 1 });
  const folge = [
    { segment: 20, mult: 1 }, { segment: 20, mult: 1 }, { segment: 20, mult: 1 },
    { segment: 1, mult: 1 }, { segment: 1, mult: 1 }, { segment: 1, mult: 1 },
    { segment: 20, mult: 2 }
  ];
  let letztes = null;
  folge.forEach(function (d) { letztes = L.wurf(s, d); s = letztes.spiel; });
  eq(s.sieger, 0);
  eq(letztes.ereignis, "spiel");
  const archiv = L.archivEintrag(s);
  assert.ok(Array.isArray(archiv.aufnahmenLog) && archiv.aufnahmenLog.length === 3, "Aufnahmen gespeichert");
  const rep = L.spielReplay(archiv);
  eq(rep.ok, true);
  eq(rep.frames.length, 7);
  eq(rep.aufnahmen.length, 3);
  eq(rep.frames[0].label, "S20");
  eq(rep.frames[0].restVorher, 100);
  eq(rep.frames[0].restNachher, 80);
  eq(rep.frames[0].spielerName, "Anna");
  eq(rep.frames[1].restNachher, 60);
  eq(rep.frames[2].turnSumme, 60);
  eq(rep.frames[3].bot, true, "Bot im Replay erkennbar");
  eq(rep.frames[3].spielerName, "Mara Meisterhand");
  eq(rep.frames[6].label, "D20");
  eq(rep.frames[6].checkout, true);
  eq(rep.frames[6].restNachher, 0);
  eq(rep.frames[6].sieger, 0);
  eq(rep.aufnahmen[0].summe, 60);
  eq(rep.aufnahmen[2].legGewinner, 0);
  eq(rep.aufnahmen[2].restNachher, 0);
  // Average läuft mit: nach 3 Darts mit 60 Punkten = 60.0, nach dem Checkout 100 Punkte in 4 Darts = 75.0
  eq(rep.frames[2].average, 60);
  eq(rep.frames[6].average, 75);
  const ohne = L.spielReplay({ modus: "x01", spieler: archiv.spieler });
  eq(ohne.ok, false);
  assert.ok(ohne.hinweis.indexOf("gespeichert") >= 0);
  // Bust bleibt im Replay sichtbar
  let b = L.neuesSpiel({ modus: "x01", start: 50, doubleOut: true, spieler: ["Anna", "Ben"] });
  b = L.wurf(b, { segment: 20, mult: 3 }).spiel;
  b = L.wurf(b, { daneben: true }).spiel;
  const rb = L.spielReplay(L.archivEintrag(b));
  eq(rb.ok, true);
  eq(rb.frames[0].bust, true);
  eq(rb.frames[0].restVorher, 50);
  eq(rb.frames[0].restNachher, 50);
  eq(rb.frames[0].average, 0);
});

test("Erweiterte Statistik: Average, First 9, Checkout, 180/140+, Doppel, Zahlen, Filter", function () {
  const jetzt = new Date(2026, 5, 15, 12, 0, 0).toISOString(); // 15.06.2026
  function spielMitLog(datum, spieler, folge, start, extra) {
    let s = L.neuesSpiel(Object.assign({ modus: "x01", start: start, doubleOut: true, spieler: spieler, legs: 1 }, extra || {}));
    folge.forEach(function (d) { if (s.sieger === null) s = L.wurf(s, d).spiel; });
    const a = L.archivEintrag(s);
    a.beendet = datum;
    return a;
  }
  const siegA = spielMitLog(new Date(2026, 5, 14, 18, 0, 0).toISOString(), ["Anna", "Ben"], [
    { segment: 20, mult: 3 }, { segment: 20, mult: 3 }, { segment: 20, mult: 3 },
    { segment: 1, mult: 1 }, { segment: 1, mult: 1 }, { segment: 1, mult: 1 },
    { segment: 20, mult: 3 }, { segment: 20, mult: 3 }, { segment: 20, mult: 3 },
    { segment: 1, mult: 1 }, { segment: 1, mult: 1 }, { segment: 1, mult: 1 },
    { segment: 20, mult: 3 }, { segment: 19, mult: 3 }, { segment: 12, mult: 2 }
  ], 501);
  const siegB = spielMitLog(new Date(2026, 5, 15, 10, 0, 0).toISOString(), ["Anna", "Carla"], [
    { segment: 20, mult: 2 }
  ], 40);
  siegB.dartSet = { name: "Steel 24g", art: "eigen" };
  const niederC = spielMitLog(new Date(2026, 5, 10, 10, 0, 0).toISOString(), ["Anna", "Ben"], [
    { segment: 20, mult: 3 }, { segment: 25, mult: 2 }
  ], 50);
  niederC.dartSet = { name: "Steel 24g", art: "eigen" };
  const verlauf = [niederC, siegA, siegB];
  const a = L.erweiterteStatistik(verlauf, { spieler: "Anna", jetzt: jetzt });
  eq(a.verfuegbar, true);
  eq(a.spiele, 3);
  eq(a.siege, 2);
  // 501 + 40 + 0 Punkte in 9 + 1 + 1 = 11 Darts
  nah(a.average, 541 * 3 / 11, "Average");
  eq(a.darts, 11);
  eq(a.genau180, 2);
  eq(a.ueber140, 3);
  eq(a.checkouts, 2);
  eq(a.checkoutVersuche, 3);
  nah(a.checkoutQuote, 200 / 3, "Checkout-Quote");
  eq(a.beste3Darts, 180);
  eq(a.busts, 1);
  eq(a.aufnahmen, 5);
  nah(a.bustRate, 20, "Bust-Rate");
  nah(a.dartsProLeg, 11 / 3, "Darts pro Leg");
  eq(a.besterLeg.darts, 9);
  nah(a.besterLeg.average, 501 * 3 / 9, "Bester Leg");
  const d12 = a.doppelProZiel.filter(function (d) { return d.label === "D12"; })[0];
  assert.ok(d12, "D12 muss in der Doppel-Quote sein");
  eq(d12.versuche, 1);
  eq(d12.treffer, 1);
  nah(d12.quote, 100);
  const d20 = a.doppelProZiel.filter(function (d) { return d.label === "D20"; })[0];
  assert.ok(d20);
  eq(d20.versuche, 1);
  eq(d20.treffer, 1);
  eq(a.zahlen.length, 21);
  const z20 = a.zahlen.filter(function (z) { return z.zahl === 20; })[0];
  eq(z20.treffer, 9);
  nah(z20.quote, 9 * 100 / 11, "Trefferquote 20");
  eq(a.zahlen.filter(function (z) { return z.zahl === 25; })[0].treffer, 0);
  eq(a.uebersicht.gestern.spiele, 1);
  eq(a.uebersicht.gestern.siege, 1);
  eq(a.uebersicht.woche.spiele, 1, "Montag: gestern (Sonntag) zählt zur Vorwoche");
  eq(a.uebersicht.monat.spiele, 3);
  nah(a.tendenz.letzte5.average, (501 * 3 / 9 + 120 + 0) / 3, "Tendenz letzte 5");
  eq(a.tendenz.letzte5.spiele, 3);
  eq(a.tendenz.letzte20.spiele, 3);
  // Filter
  const gestern = L.erweiterteStatistik(verlauf, { spieler: "Anna", zeitraum: "gestern", jetzt: jetzt });
  eq(gestern.spiele, 1);
  nah(gestern.average, 501 * 3 / 9, "Average gestern");
  assert.ok(gestern.vergleich.delta > 0, "Vergleich gegen eigenen Durchschnitt");
  const vsBen = L.erweiterteStatistik(verlauf, { spieler: "Anna", gegner: "Ben", jetzt: jetzt });
  eq(vsBen.spiele, 2);
  const mitSet = L.erweiterteStatistik(verlauf, { spieler: "Anna", dartSet: "Steel 24g", jetzt: jetzt });
  eq(mitSet.spiele, 2);
  const ohneSet = L.erweiterteStatistik(verlauf, { spieler: "Anna", dartSet: "__ohne", jetzt: jetzt });
  eq(ohneSet.spiele, 1);
  eq(mitSet.proDartSet.length, 2);
  // Fallback ohne Wurf-Log
  const alt = L.klon(siegA);
  delete alt.aufnahmenLog;
  const altAnalyse = L.spielAnalyse(alt);
  eq(altAnalyse.detailliert, false);
  const altStat = L.erweiterteStatistik([alt], { spieler: "Anna", jetzt: jetzt });
  eq(altStat.spiele, 1);
  nah(altStat.average, 501 * 3 / 9, "Fallback-Average");
  eq(altStat.genau180, 2);
  eq(altStat.first9, null);
  eq(altStat.detailliert, false);
});

test("Coach: mindestens 12 Lektionen in 5 Stufen, 5 frei, Rest Pro", function () {
  const l = L.COACH_LEKTIONEN;
  assert.ok(l.length >= 12, "Mindestens 12 Lektionen");
  const stufen = L.COACH_STUFEN.map(function (s) { return s.key; });
  ["grundlagen", "scoring", "doppel", "checkout", "konstanz"].forEach(function (k) { assert.ok(stufen.indexOf(k) >= 0, "Stufe fehlt: " + k); });
  stufen.forEach(function (k) { assert.ok(l.some(function (x) { return x.stufe === k; }), "Lektion in Stufe " + k); });
  const frei = l.filter(function (x) { return !x.pro; });
  const pro = l.filter(function (x) { return x.pro; });
  eq(frei.length, 5, "Genau 5 freie Lektionen");
  assert.ok(pro.length >= 7, "Rest hinter Pro");
  l.forEach(function (x) {
    assert.ok(x.titel && x.text && x.text.length > 80 && x.uebung && x.uebung.typ, "Lektion unvollständig: " + x.id);
    eq(L.coachLektionFrei(x, false), !x.pro, "Frei ohne Pro: " + x.id);
    eq(L.coachLektionFrei(x, true), true, "Frei mit Pro: " + x.id);
  });
  eq(L.coachLektionFrei("g-stand", false), true);
  eq(L.coachLektionFrei("k-501", false), false);
  eq(L.coachLektionFrei("k-501", true), true);
  const d16 = L.coachLektion("d-16");
  eq(d16.uebung.typ, "darts");
  eq(d16.uebung.ziel, 16);
  eq(d16.uebung.mult, 2);
  eq(d16.uebung.darts, 10);
  eq(L.coachUebungAuswerten(d16, 3).bestanden, false);
  eq(L.coachUebungAuswerten(d16, 4).bestanden, true);
  eq(L.coachUebungAuswerten(d16, 4).quote, 40);
  const c = L.coachLektion("c-40-60");
  eq(c.uebung.typ, "checkout");
  eq(c.uebung.scores.length, 7);
  eq(L.coachUebungAuswerten(c, [true, true, true, false, false, false, false]).bestanden, false);
  eq(L.coachUebungAuswerten(c, [true, true, true, true, false, false, false]).bestanden, true);
  const spiel = L.coachLektion("k-301");
  eq(spiel.uebung.typ, "game");
  eq(L.coachUebungAuswerten(spiel, null).bestanden, true);
});

test("Elite-Profil der Spieler: Elo-Start für benannte und Pro-Bots", function () {
  eq(L.eloStart("Milo Mücke"), 760);
  eq(L.eloStart("Luke Littler"), 1880);
  eq(L.eloStart("Unbekannter Spieler"), 1200);
  const e = L.eloBerechnen([{ id: "b1", beendet: "2026-06-01T10:00:00Z", modus: "x01", spieler: [{ name: "Anna" }, { name: "Zara Zen" }], sieger: "Anna" }]);
  eq(e.spieler["Zara Zen"].elo, 1810, "Profi-/Namens-Bot-Elo bleibt fest");
  eq(e.spieler["Zara Zen"].verlauf[0].delta, 0);
  assert.ok(e.spieler.Anna.verlauf[0].delta > 0);
});

/* ---------- Daily Checkout ---------- */

test("Daily Checkout: drei Stufen aus dem Datum, alle lösbar", function () {
  const a = L.dailyAufgaben("2026-12-16");
  const b = L.dailyAufgaben("2026-12-16");
  eq(JSON.stringify(a), JSON.stringify(b), "Gleiches Datum = gleiche Aufgaben");
  eq(Object.keys(a.stufen).length, 3);
  ["leicht", "mittel", "schwer"].forEach(function (k) {
    const s = a.stufen[k];
    assert.ok(s.rest > 0, k + " hat einen Rest");
    assert.ok(s.loesung && s.loesung.length === s.maxDarts, k + " löst in genau " + s.maxDarts + " Darts");
    const p = L.checkoutPruefen(s.rest, s.loesung, s.maxDarts);
    eq(p.geloest, true, k + " ist gültig");
    eq(p.restNach, 0);
    eq(p.letzterDoppel, true);
  });
  eq(a.stufen.leicht.maxDarts, 2);
  eq(a.stufen.mittel.maxDarts, 3);
  eq(a.stufen.schwer.maxDarts, 3);
  assert.notStrictEqual(JSON.stringify(L.dailyAufgaben("2026-12-17").stufen), JSON.stringify(a.stufen), "Anderes Datum = andere Aufgaben");
  // Alle Pool-Werte sind mit Double-Out in der Stufen-Dartzahl lösbar.
  Object.keys(L.DAILY_POOLS).forEach(function (k) {
    const max = L.DAILY_STUFEN.find(function (s) { return s.key === k; }).maxDarts;
    L.DAILY_POOLS[k].forEach(function (rest) {
      const wege = L.checkoutWege(rest, max, true);
      assert.ok(wege.length > 0 && wege[0].length === max, k + " " + rest + " lösbar");
    });
  });
});

test("Daily Checkout: Eingabe prüfen und Route erklären", function () {
  const darts = [{ segment: 20, mult: 3 }, { segment: 20, mult: 1 }, { segment: 20, mult: 2 }];
  const ok = L.checkoutPruefen(120, darts, 3);
  eq(ok.geloest, true);
  eq(ok.summe, 120);
  eq(L.checkoutPruefen(101, [{ segment: 20, mult: 3 }, { segment: 20, mult: 2 }], 3).geloest, false, "Falscher Rest");
  eq(L.checkoutPruefen(40, [{ segment: 20, mult: 1 }, { segment: 20, mult: 1 }], 2).geloest, false, "Letzter Dart kein Doppel");
  eq(L.checkoutPruefen(40, [{ segment: 20, mult: 3 }], 2).geloest, false, "Überworfen");
  eq(L.checkoutPruefen(40, [{ segment: 20, mult: 2 }, { segment: 20, mult: 2 }], 2).geloest, false, "Zu viele Darts");
  eq(L.checkoutPruefen(40, [{ segment: 20, mult: 2 }], 2).geloest, true, "Ein Dart erlaubt");
  const text = L.checkoutRouteErklaerung(120, darts);
  assert.ok(text.indexOf("T20") >= 0 && text.indexOf("Doppel") >= 0 && text.indexOf("Rest 40") >= 0, text);
});

test("Daily Checkout: Serie zählt Tage, Lücke startet neu, Bestwert bleibt", function () {
  let d = {};
  const weg = [{ segment: 20, mult: 2 }];
  d = L.dailyErgebnisSpeichern(d, "2026-12-14", "leicht", weg, true);
  d = L.dailyErgebnisSpeichern(d, "2026-12-15", "leicht", weg, true);
  d = L.dailyErgebnisSpeichern(d, "2026-12-16", "mittel", weg, true);
  const s = L.dailySerie(d, "2026-12-16");
  eq(s.aktuell, 3);
  eq(s.best, 3);
  eq(s.heuteGeloest, true);
  eq(L.dailySerieStufe(d, "leicht", "2026-12-16").aktuell, 2, "Leicht endet am 15.");
  eq(L.dailySerie(d, "2026-12-17").aktuell, 3, "Heute noch offen: Serie läuft weiter");
  eq(L.dailySerie(d, "2026-12-18").aktuell, 0, "Verpasster Tag startet neu");
  eq(L.dailySerie(d, "2026-12-18").best, 3);
  // Nicht gelöst überschreibt einen gelösten Versuch nicht.
  const d2 = L.dailyErgebnisSpeichern(d, "2026-12-16", "mittel", [], false);
  eq(L.dailyTagGeloest(d2, "2026-12-16"), true);
});

/* ---------- Streak, Tagesziel, Wochenliga ---------- */

test("Streak: aktive Tage in Folge, Lücke bricht", function () {
  let a = {};
  a = L.aktivitaetErfassen(a, "Anna", "2026-12-14", { aufnahmen: 3, darts: 9 });
  a = L.aktivitaetErfassen(a, "Anna", "2026-12-15", { aufnahmen: 2, darts: 6 });
  eq(L.streakBerechnen(a, "Anna", "2026-12-15").aktuell, 2);
  eq(L.streakBerechnen(a, "Anna", "2026-12-16").aktuell, 2, "Heute noch offen");
  eq(L.streakBerechnen(a, "Anna", "2026-12-17").aktuell, 0, "Gestern verpasst");
  // Eine Trainingslektion zählt ebenfalls als aktiver Tag.
  const b = L.aktivitaetErfassen({}, "Anna", "2026-12-16", { lektionen: 1 });
  eq(L.streakBerechnen(b, "Anna", "2026-12-16").aktuell, 1);
});

test("Tagesziel: Fortschritt für Darts, Legs, Lektionen und Aufgaben", function () {
  const daten = {
    namen: ["Anna"],
    aktivitaet: L.aktivitaetErfassen({}, "Anna", "2026-12-16", { darts: 30, legs: 1, lektionen: 1, aufgaben: 1 }),
    tagesziel: { spieler: "Anna", art: "darts", ziel: 60 }
  };
  let f = L.tageszielFortschritt(daten, "Anna", "2026-12-16");
  eq(f.wert, 30);
  eq(f.ziel, 60);
  eq(f.prozent, 50);
  eq(f.erfuellt, false);
  daten.tagesziel = { spieler: "Anna", art: "legs", ziel: 1 };
  f = L.tageszielFortschritt(daten, "Anna", "2026-12-16");
  eq(f.erfuellt, true);
  eq(f.prozent, 100);
  daten.tagesziel = { spieler: "Anna", art: "lektionen", ziel: 2 };
  eq(L.tageszielFortschritt(daten, "Anna", "2026-12-16").wert, 1);
  daten.tagesziel = { spieler: "Anna", art: "aufgaben", ziel: 1 };
  eq(L.tageszielFortschritt(daten, "Anna", "2026-12-16").erfuellt, true);
});

test("Wochenliga: Punkte aus Legs, Trainingsdarts, Aufgaben und 180ern", function () {
  const woche = L.isoWoche("2026-12-16");
  eq(woche, "2026-W51");
  let a = {};
  a = L.aktivitaetErfassen(a, "Anna", "2026-12-14", { legs: 2, trainingsDarts: 30, aufgaben: 1, genau180: 1, darts: 100 });
  a = L.aktivitaetErfassen(a, "Anna", "2026-12-20", { legs: 1, trainingsDarts: 10, aufgaben: 0, genau180: 0 });
  a = L.aktivitaetErfassen(a, "Anna", "2026-12-21", { legs: 5, trainingsDarts: 100, aufgaben: 3, genau180: 2 });
  const d = L.wochenligaPunkteDetail(a, "Anna", woche);
  eq(d.legs, 3);
  eq(d.trainingsDarts, 40);
  eq(d.aufgaben, 1);
  eq(d.genau180, 1);
  eq(d.gesamt, 3 * 10 + 40 + 1 * 25 + 1 * 15);
  eq(L.wochenligaPunkte(a, "Anna", "2026-W52"), 5 * 10 + 100 + 3 * 25 + 2 * 15);
});

test("Wochenliga: Tabelle mit Bots ohne Freunde, mit Freunden aus Online-Ligen", function () {
  const woche = L.isoWoche("2026-12-16");
  const daten = {
    namen: ["Anna"],
    aktivitaet: L.aktivitaetErfassen({}, "Anna", "2026-12-16", { legs: 2, trainingsDarts: 60, aufgaben: 1, genau180: 1 }),
    wochenliga: { spieler: "Anna", stufe: "bronze", woche: woche },
    onlineLigen: {}
  };
  let t = L.wochenligaTabelle(daten, { woche: woche });
  eq(t.freunde, false);
  eq(t.rows.length, 6, "Eigene Zeile + 5 Bots");
  eq(t.rows.filter(function (r) { return r.bot; }).length, 5);
  eq(t.eigene.punkte, 2 * 10 + 60 + 25 + 15);
  eq(t.rows[0].platz, 1);
  daten.onlineLigen = { ABC12: { wochenliga: { Ben: { name: "Ben", woche: woche, punkte: 999, stufe: "gold" } } } };
  t = L.wochenligaTabelle(daten, { woche: woche });
  eq(t.freunde, true);
  eq(t.rows.length, 2);
  eq(t.rows[0].name, "Ben");
  eq(t.rows[0].punkte, 999);
  eq(t.eigene.platz, 2);
});

test("Wochenliga: Auf- und Abstieg am Wochenende, neue Woche ohne Doppelabschluss", function () {
  const woche = L.isoWoche("2026-12-16");
  const daten = {
    namen: ["Anna"],
    aktivitaet: L.aktivitaetErfassen({}, "Anna", "2026-12-16", { legs: 3, trainingsDarts: 60, aufgaben: 2, genau180: 1 }),
    tagesziel: { spieler: "Anna", art: "darts", ziel: 60 },
    wochenliga: { spieler: "Anna", stufe: "bronze", woche: woche, abgeschlossen: "", verlauf: [] }
  };
  const sonntag = new Date(2026, 11, 20, 12, 0, 0);
  const r = L.wochenligaAbschluss(daten, sonntag);
  eq(r.aenderung.aufstieg, true);
  eq(r.wochenliga.stufe, "silber");
  eq(r.wochenliga.abgeschlossen, woche);
  eq(r.wochenliga.verlauf.length, 1);
  const montag = new Date(2026, 11, 21, 9, 0, 0);
  const r2 = L.wochenligaAbschluss(daten, montag);
  eq(r2.aenderung, null, "Bereits abgeschlossene Woche nicht doppelt werten");
  eq(r2.wochenliga.woche, L.isoWoche(montag));
  eq(r2.wochenliga.stufe, "silber");
  // Abstieg: Silber mit zu wenig Punkten.
  const daten2 = {
    namen: ["Anna"], aktivitaet: {}, tagesziel: { spieler: "Anna", art: "darts", ziel: 60 },
    wochenliga: { spieler: "Anna", stufe: "silber", woche: woche, abgeschlossen: "", verlauf: [] }
  };
  const r3 = L.wochenligaAbschluss(daten2, sonntag);
  eq(r3.aenderung.abstieg, true);
  eq(r3.wochenliga.stufe, "bronze");
});

/* ---------- Ghost-Leg ---------- */

test("Ghost-Leg: bester Leg wird gespeichert und nur durch schnelleren ersetzt", function () {
  let s = L.neuesSpiel({ modus: "x01", start: 120, doubleOut: true, spieler: ["Anna", "Ben"], legs: 1 });
  s = L.wurf(s, { segment: 20, mult: 3 }).spiel;
  s = L.wurf(s, { segment: 20, mult: 1 }).spiel;
  const r = L.wurf(s, { segment: 20, mult: 2 });
  s = r.spiel;
  eq(r.ereignis, "spiel");
  eq(s.sieger, 0);
  const g = L.ghostAusSpiel(s, 0, 1, "eigen");
  assert.ok(g, "Geist entsteht aus dem gewonnenen Leg");
  eq(g.darts, 3);
  eq(g.dartsListe.length, 3);
  eq(g.dartsListe[0].rest, 60);
  eq(g.dartsListe[1].rest, 40);
  eq(g.dartsListe[2].rest, 0);
  eq(g.key, L.ghostKey("Anna", "x01", "eigen"));
  eq(L.ghostAusSpiel(s, 1, 1, "eigen"), null, "Verlierer bekommt keinen Geist");
  const daten = { ghosts: {} };
  eq(L.ghostSpeichern(daten, g), true);
  eq(L.ghostFuer(daten, "Anna", "x01", "eigen").darts, 3);
  eq(L.ghostFuer(daten, "Anna", "x01", "leih"), null, "Geist gehört zum Dart-Set");
  const langsamer = Object.assign({}, g, { darts: 5, dartsListe: g.dartsListe.slice(0, 5) });
  eq(L.ghostSpeichern(daten, langsamer), false, "Langsamerer Leg ersetzt nicht");
  const schneller = Object.assign({}, g, { darts: 2, dartsListe: g.dartsListe.slice(0, 2) });
  eq(L.ghostSpeichern(daten, schneller), true);
  eq(L.ghostFuer(daten, "Anna", "x01", "eigen").darts, 2);
});

test("Ghost-Leg: Stand nach jedem Dart, Ergebnis und Vergleich pro Aufnahme", function () {
  const ghost = {
    spieler: "Anna", modus: "x01", dartSet: "eigen", start: 100, darts: 3,
    dartsListe: [
      { label: "T20", segment: 20, mult: 3, wert: 60, rest: 40 },
      { label: "S20", segment: 20, mult: 1, wert: 20, rest: 20 },
      { label: "D20", segment: 20, mult: 2, wert: 40, rest: 0 }
    ],
    aufnahmenListe: [
      { darts: [{ label: "T20" }, { label: "S20" }, { label: "D20" }], summe: 120, rest: 0 }
    ]
  };
  const st0 = L.ghostStand(ghost, [], 100);
  eq(st0.ghostRest, 100);
  eq(st0.eigenerRest, 100);
  const st1 = L.ghostStand(ghost, [{ segment: 20, mult: 1 }], 100);
  eq(st1.ghostRest, 40);
  eq(st1.eigenerRest, 80);
  eq(st1.diff, 40);
  const st3 = L.ghostStand(ghost, [{ segment: 20, mult: 3 }, { segment: 20, mult: 1 }, { segment: 20, mult: 2 }], 100);
  eq(st3.ghostRest, 0);
  eq(st3.eigenerRest, 0);
  eq(st3.vorbei, true);
  const gewonnen = L.ghostErgebnis(ghost, [{ segment: 20, mult: 3 }, { segment: 20, mult: 2 }], true);
  eq(gewonnen.status, "geschlagen");
  eq(gewonnen.titel, "Geist geschlagen");
  eq(gewonnen.diff, 1);
  const verloren = L.ghostErgebnis(ghost, [{ segment: 20, mult: 1 }, { segment: 20, mult: 1 }, { segment: 20, mult: 1 }, { segment: 20, mult: 1 }, { segment: 20, mult: 2 }], true);
  eq(verloren.status, "verloren");
  eq(verloren.titel, "Um 2 Darts verloren");
  const gleich = L.ghostErgebnis(ghost, [{ segment: 20, mult: 3 }, { segment: 20, mult: 1 }, { segment: 20, mult: 2 }], true);
  eq(gleich.status, "gleich");
  const vgl = L.ghostVergleichAufnahmen(ghost, [{ segment: 20, mult: 3 }, { segment: 20, mult: 1 }, { segment: 20, mult: 2 }]);
  eq(vgl.length, 1);
  eq(vgl[0].ghostSumme, 120);
  eq(vgl[0].eigeneSumme, 120);
  eq(vgl[0].diff, 0);
  const ghost2 = {
    spieler: "Anna", modus: "x01", dartSet: "eigen", start: 301, darts: 6,
    dartsListe: [],
    aufnahmenListe: [
      { darts: [{ label: "T20" }, { label: "T20" }, { label: "S20" }], summe: 100, rest: 201 },
      { darts: [{ label: "T20" }, { label: "T20" }, { label: "S1" }], summe: 101, rest: 100 }
    ]
  };
  const vgl2 = L.ghostVergleichAufnahmen(ghost2, [
    { segment: 20, mult: 3 }, { daneben: true }, { daneben: true },
    { segment: 20, mult: 3 }, { daneben: true }, { daneben: true }
  ]);
  eq(vgl2.length, 2);
  eq(vgl2[0].eigenerRest, 241, "Eigener Rest läuft kumulativ mit");
  eq(vgl2[1].eigenerRest, 181);
  eq(vgl2[0].diff, 40);
  eq(vgl2[1].diff, 81);
});

/* ---------- Jahresrückblick ---------- */

test("Jahresrückblick: bester Leg, häufigste Zahl, 180er, Doppel, Bot, Streak", function () {
  let s = L.neuesSpiel({ modus: "x01", start: 120, doubleOut: true, spieler: ["Anna", "Milo Mücke"], legs: 1 });
  s = L.wurf(s, { segment: 20, mult: 3 }).spiel;
  s = L.wurf(s, { segment: 20, mult: 1 }).spiel;
  s = L.wurf(s, { segment: 20, mult: 2 });
  const archiv = L.archivEintrag(s.spiel);
  archiv.beendet = "2026-06-15T18:00:00.000Z";
  const a = L.aktivitaetErfassen({}, "Anna", "2026-06-15", { aufnahmen: 1, darts: 3, legs: 1 });
  const r = L.jahresrueckblick([archiv], a, 2026);
  eq(r.jahr, 2026);
  eq(r.spiele, 1);
  eq(r.besterLeg.spieler, "Anna");
  eq(r.besterLeg.darts, 3);
  eq(r.haeufigsteZahl.label, "20");
  eq(r.lieblingsdoppel.label, "D20");
  eq(r.lieblingsBot.bot, "Milo Mücke");
  eq(r.laengsteStreak.name, "Anna");
  eq(r.laengsteStreak.tage, 1);
  eq(r.legs, 1);
  eq(r.average, 120);
  eq(r.besteAufnahme, 120);
  eq(r.trefferquote.prozent, 100);
  eq(r.trefferquote.treffer, 1);
  eq(r.trefferquote.versuche, 1);
  eq(r.trefferquote.art, "doppel");
  eq(r.besterMonat.monat, 5);
  eq(r.besterMonat.name, "Juni");
  eq(r.besterMonat.spiele, 1);
  eq(r.besterMonat.legs, 1);
  assert.ok(L.jahresrueckblickText(r).indexOf("Jahresrückblick 2026") >= 0);
  eq(L.jahresrueckblick([], {}, 2026).leer, true);
});

/* ---------- Zug-Ende-Anzeige (2.3) ---------- */

test("Zug-Ende: dritter Dart liefert Summe, leert die Felder und wechselt den Spieler", function () {
  let spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 501 });
  let r = L.wurf(spiel, { segment: 20, mult: 3 });
  eq(r.ereignis, "weiter");
  eq(r.ergebnis.zugEnde, undefined);
  eq(r.ergebnis.summe, undefined);
  spiel = r.spiel;
  r = L.wurf(spiel, { segment: 20, mult: 1 });
  eq(r.ereignis, "weiter");
  eq(r.ergebnis.zugEnde, undefined);
  spiel = r.spiel;
  r = L.wurf(spiel, { segment: 20, mult: 1 });
  eq(r.ereignis, "weiter");
  eq(r.ergebnis.zugEnde, true);
  eq(r.ergebnis.summe, 100);
  eq(r.ergebnis.geworfen, 100);
  eq(r.spiel.aktiv, 1);
  eq(r.spiel.aufnahme.length, 0);
  eq(r.spiel.aufnahmeStart.punkte, 501);
  eq(r.spiel.letzterZug.spieler, 0);
  eq(r.spiel.letzterZug.summe, 100);
  eq(r.spiel.letzterZug.darts.length, 3);
  const info = L.zugEndeInfo(r.spiel, r.spiel.letzterZug);
  eq(info.art, "normal");
  eq(info.gross, "100");
  eq(info.label, "GEWORFEN");
  eq(info.name, "Anna");
  eq(info.naechsterName, "Ben");
  eq(info.dartsText, "T20 · S20 · S20");
});

test("Zug-Ende: Bust durch Überwerfen nennt Grund und geworfene Summe", function () {
  const spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 40, doubleOut: true });
  const r = L.wurf(spiel, { segment: 20, mult: 3 });
  eq(r.ereignis, "bust");
  eq(r.ergebnis.zugEnde, true);
  eq(r.ergebnis.geworfen, 60);
  eq(r.ergebnis.summe, 0);
  eq(r.ergebnis.bustGrund, "ueberworfen");
  eq(r.ergebnis.bustText, "Überworfen");
  eq(r.spiel.spieler[0].punkte, 40);
  eq(r.spiel.aktiv, 1);
  eq(r.spiel.aufnahme.length, 0);
  const info = L.zugEndeInfo(r.spiel, r.spiel.letzterZug);
  eq(info.art, "bust");
  eq(info.gross, "BUST");
  eq(info.grund, "Überworfen");
  eq(info.klein, "GEWORFEN 60");
  eq(info.summe, 60);
  eq(info.naechsterName, "Ben");
});

test("Zug-Ende: Bust ohne gültiges Double heißt Kein Double", function () {
  let spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 40, doubleOut: true });
  spiel = L.wurf(spiel, { segment: 20, mult: 1 }).spiel;
  const r = L.wurf(spiel, { segment: 20, mult: 1 });
  eq(r.ereignis, "bust");
  eq(r.ergebnis.bustGrund, "kein_double");
  eq(r.ergebnis.bustText, "Kein Double");
  eq(r.ergebnis.geworfen, 40);
  eq(r.spiel.letzterZug.darts.length, 2);
  const info = L.zugEndeInfo(r.spiel, r.spiel.letzterZug);
  eq(info.art, "bust");
  eq(info.grund, "Kein Double");
  eq(info.klein, "GEWORFEN 40");
});

test("Zug-Ende: Catch 40 und 121 erkennen Überwerfen und Kein Double", function () {
  const c = L.neuesSpiel({ modus: "catch40", spieler: ["Anna", "Ben"] });
  const r = L.wurf(c, { segment: 20, mult: 3 });
  eq(r.ereignis, "bust");
  eq(r.ergebnis.bustText, "Überworfen");
  eq(r.ergebnis.geworfen, 60);
  const c2 = L.neuesSpiel({ modus: "training121", spieler: ["Anna", "Ben"] });
  c2.spieler[0].punkte = 20;
  c2.spieler[0].ziel = 20;
  c2.aufnahmeStart = { punkte: 20, eingestiegen: false, ziel: 20 };
  const r2 = L.wurf(c2, { segment: 20, mult: 1 });
  eq(r2.ereignis, "bust");
  eq(r2.ergebnis.bustText, "Kein Double");
  eq(r2.ergebnis.geworfen, 20);
  eq(r2.spiel.letzterZug.bust, true);
});

test("Zug-Ende: Leg-Aus bleibt Leg- und Spiel-Ereignis", function () {
  const spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 40, doubleOut: true });
  const r = L.wurf(spiel, { segment: 20, mult: 2 });
  eq(r.ereignis, "spiel");
  eq(r.spiel.sieger, 0);
  eq(r.ergebnis.zugEnde, undefined);
});

test("Zug-Ende: geworfene Summe auch bei Cricket und Around the Clock", function () {
  const c = L.neuesSpiel({ modus: "cricket", spieler: ["Anna", "Ben"] });
  let r = L.wurf(c, { segment: 20, mult: 3 });
  r = L.wurf(r.spiel, { segment: 20, mult: 1 });
  r = L.wurf(r.spiel, { segment: 19, mult: 1 });
  eq(r.ereignis, "weiter");
  eq(r.ergebnis.zugEnde, true);
  eq(r.ergebnis.geworfen, 99);
  eq(r.spiel.aktiv, 1);
  eq(r.spiel.aufnahme.length, 0);
  eq(L.zugEndeInfo(r.spiel, r.spiel.letzterZug).gross, "99");
  const u = L.neuesSpiel({ modus: "clock", spieler: ["Anna", "Ben"] });
  let ru = L.wurf(u, { segment: 1, mult: 1 });
  ru = L.wurf(ru.spiel, { segment: 2, mult: 2 });
  ru = L.wurf(ru.spiel, { segment: 3, mult: 1 });
  eq(ru.ereignis, "weiter");
  eq(ru.ergebnis.zugEnde, true);
  eq(ru.spiel.letzterZug.summe, 8);
  eq(ru.spiel.aktiv, 1);
});

test("Zug-Ende: alle Modi mit Zugwechsel zeigen nach der Aufnahme die Summe", function () {
  const faelle = [
    { modus: "x01", spieler: ["Anna", "Ben"] },
    { modus: "cricket", spieler: ["Anna", "Ben"] },
    { modus: "clock", spieler: ["Anna", "Ben"] },
    { modus: "killer", spieler: ["Anna", "Ben", "Cem"] },
    { modus: "elimination", spieler: ["Anna", "Ben", "Cem"] },
    { modus: "shanghai", spieler: ["Anna", "Ben"] },
    { modus: "bobs27", spieler: ["Anna", "Ben"] },
    { modus: "catch40", spieler: ["Anna", "Ben"] },
    { modus: "training121", spieler: ["Anna", "Ben"] },
    { modus: "x01-teams", spieler: ["Anna", "Ben", "Cem", "Dora"] }
  ];
  faelle.forEach(function (f) {
    let s = L.neuesSpiel({ modus: f.modus, start: 501, spieler: f.spieler });
    let r = null;
    for (let i = 0; i < 3; i++) { r = L.wurf(s, { segment: 1, mult: 1 }); s = r.spiel; }
    eq(r.ereignis, "weiter", f.modus);
    eq(r.ergebnis.zugEnde, true, f.modus);
    eq(s.aktiv, 1, f.modus);
    eq(s.aufnahme.length, 0, f.modus);
    const info = L.zugEndeInfo(s, s.letzterZug);
    eq(info.art, "normal", f.modus);
    eq(info.gross, "3", f.modus);
  });
});

test("Auto-Weiter: Ring zählt 4 Sekunden herunter und ist danach fertig", function () {
  eq(L.ZUG_ENDE_SEKUNDEN, 4);
  let s = L.zugEndeStand(0);
  eq(s.sekunden, 4);
  eq(s.anteil, 1);
  eq(s.fertig, false);
  s = L.zugEndeStand(999);
  eq(s.sekunden, 4);
  eq(s.fertig, false);
  s = L.zugEndeStand(1000);
  eq(s.sekunden, 3);
  eq(s.fertig, false);
  nah(s.anteil, 0.75);
  s = L.zugEndeStand(2500);
  eq(s.sekunden, 2);
  eq(s.fertig, false);
  s = L.zugEndeStand(3000);
  eq(s.sekunden, 1);
  eq(s.fertig, false);
  s = L.zugEndeStand(3999);
  eq(s.sekunden, 1);
  eq(s.fertig, false);
  s = L.zugEndeStand(4000);
  eq(s.sekunden, 0);
  eq(s.fertig, true);
  eq(s.anteil, 0);
  s = L.zugEndeStand(9999);
  eq(s.fertig, true);
  eq(s.sekunden, 0);
});

test("Auto-Weiter: nach Ablauf sind die Felder leer und Dart 1 ist frei", function () {
  let spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 501 });
  for (let i = 0; i < 3; i++) spiel = L.wurf(spiel, { segment: 20, mult: i === 0 ? 3 : 1 }).spiel;
  eq(L.zugEndeStand(4000).fertig, true);
  eq(spiel.aktiv, 1);
  eq(spiel.aufnahme.length, 0);
  eq(spiel.aufnahmeStart.punkte, spiel.spieler[1].punkte);
  const r = L.wurf(spiel, { segment: 5, mult: 1 });
  eq(r.ereignis, "weiter");
  eq(r.spiel.aufnahme.length, 1);
  eq(r.spiel.spieler[1].punkte, 496);
});

test("Daily-Zug-Ende: gelöst zeigt GELÖST und die geworfene Summe", function () {
  const info = L.zugEndeDaily(64, [{ segment: 20, mult: 3 }, { segment: 2, mult: 2 }], 2);
  eq(info.geloest, true);
  eq(info.titel, "GELÖST");
  eq(info.summe, 64);
  eq(info.dartsText, "T20 · D2");
  eq(info.klein, "GEWORFEN 64");
  assert.ok(info.grund.indexOf("Doppel") >= 0);
});

test("Daily-Zug-Ende: nicht gelöst ohne Doppel", function () {
  const info = L.zugEndeDaily(64, [{ segment: 20, mult: 3 }, { segment: 4, mult: 1 }], 2);
  eq(info.geloest, false);
  eq(info.titel, "NICHT GELÖST");
  eq(info.summe, 64);
  eq(info.grund, "Der letzte Dart muss ein Doppel sein.");
  eq(info.klein, "GEWORFEN 64");
});

test("Daily-Zug-Ende: nicht gelöst bei Überwerfen und bei zu wenig Punkten", function () {
  const ueber = L.zugEndeDaily(40, [{ segment: 20, mult: 3 }], 2);
  eq(ueber.geloest, false);
  eq(ueber.titel, "NICHT GELÖST");
  eq(ueber.summe, 60);
  assert.ok(ueber.grund.indexOf("Überworfen") >= 0);
  const wenig = L.zugEndeDaily(100, [{ segment: 20, mult: 3 }, { segment: 1, mult: 1 }], 2);
  eq(wenig.geloest, false);
  eq(wenig.titel, "NICHT GELÖST");
  eq(wenig.summe, 61);
  assert.ok(wenig.grund.indexOf("übrig") >= 0);
});

/* ---------- Runde 2.4: Rekorde, Bot-Karten, Live-Lobby, Wrapped ---------- */

function x01Schnell(folgen) {
  let s = L.neuesSpiel({ modus: "x01", start: 501, doubleOut: true, spieler: ["Anna", "Milo Mücke"], legs: 1 });
  let letztes = null;
  folgen.forEach(function (d) { letztes = L.wurf(s, d); s = letztes.spiel; });
  return { spiel: s, letztes: letztes };
}
function dreiFehlwuerfe() { return [{ daneben: true }, { daneben: true }, { daneben: true }]; }
function archivMitDatum(spiel, id, datum) {
  const e = L.archivEintrag(spiel);
  e.id = id;
  e.gestartet = datum;
  e.beendet = datum;
  return e;
}

// Spiel A: Anna gewinnt in 11 Darts (180, 180, 100, S9+D16) gegen Milo Mücke.
const spielA = x01Schnell([].concat(
  [{ segment: 20, mult: 3 }, { segment: 20, mult: 3 }, { segment: 20, mult: 3 }], dreiFehlwuerfe(),
  [{ segment: 20, mult: 3 }, { segment: 20, mult: 3 }, { segment: 20, mult: 3 }], dreiFehlwuerfe(),
  [{ segment: 20, mult: 3 }, { segment: 20, mult: 1 }, { segment: 20, mult: 1 }], dreiFehlwuerfe(),
  [{ segment: 9, mult: 1 }, { segment: 16, mult: 2 }]
)).spiel;
// Spiel B: Anna gewinnt in 9 Darts (180, 180, T20+T19+D12 = 141).
const spielB = x01Schnell([].concat(
  [{ segment: 20, mult: 3 }, { segment: 20, mult: 3 }, { segment: 20, mult: 3 }], dreiFehlwuerfe(),
  [{ segment: 20, mult: 3 }, { segment: 20, mult: 3 }, { segment: 20, mult: 3 }], dreiFehlwuerfe(),
  [{ segment: 20, mult: 3 }, { segment: 19, mult: 3 }, { segment: 12, mult: 2 }]
)).spiel;
const archivA = archivMitDatum(spielA, "r-a", "2026-03-01T18:00:00.000Z");
const archivB = archivMitDatum(spielB, "r-b", "2026-06-15T18:00:00.000Z");

test("Rekorde: Leg, Average, 180er, Checkout und Aufnahme aus dem Verlauf", function () {
  eq(spielB.sieger, 0);
  eq(spielB.spieler[0].stats.darts, 9);
  const rek = L.rekordeBerechnen([archivB, archivA]);
  const a = rek.spieler.Anna.eintraege;
  eq(a.besterLeg.wert, 9);
  eq(a.besterLeg.text, "9 Darts");
  eq(a.average.wert, 167);
  eq(a.average.text, "167,0 Ø");
  eq(a.legAverage.wert, 167);
  eq(a.leg180.wert, 2);
  eq(a.checkout.wert, 141);
  eq(a.checkout.text, "141 Punkte");
  eq(a.aufnahme.wert, 2180);
  eq(a.aufnahme.text, "2× 180");
  eq(Object.keys(rek.spieler).indexOf("Milo Mücke"), -1, "Bots bekommen keine Rekorde");
  eq(Object.keys(rek.spieler).indexOf("Bot Mittel"), -1);
});

test("Rekorde: neuer Rekord mit Delta, altem Wert und Verlauf (letzte 10 Werte)", function () {
  const vorher = L.rekordeBerechnen([archivA]);
  eq(vorher.spieler.Anna.eintraege.besterLeg.wert, 11);
  eq(vorher.spieler.Anna.eintraege.besterLeg.deltaText, "Erster Rekord");
  const nachher = L.rekordeBerechnen([archivB, archivA]);
  const neu = L.rekordeNeu(vorher, nachher);
  const legNeu = neu.find(function (x) { return x.art === "besterLeg"; });
  assert.ok(legNeu, "bester Leg ist ein neuer Rekord");
  eq(legNeu.deltaText, "2 Darts besser als vorher");
  eq(legNeu.spieler, "Anna");
  eq(legNeu.wert, 9);
  const legE = nachher.spieler.Anna.eintraege.besterLeg;
  eq(legE.vorher.wert, 11);
  eq(legE.verlauf.length, 2);
  eq(legE.verlauf[0].wert, 11);
  eq(legE.verlauf[1].wert, 9);
  eq(legE.verlauf[1].deltaText, "2 Darts besser als vorher");
  eq(legE.werte.length, 2);
  assert.ok(neu.find(function (x) { return x.art === "average"; }), "Average ist besser");
  assert.ok(neu.find(function (x) { return x.art === "checkout"; }).deltaText.indexOf("100 Punkte mehr") === 0);
  eq(neu.find(function (x) { return x.art === "leg180"; }), undefined, "Gleichstand ist kein neuer Rekord");
  // Ein drittes, langsameres Spiel bringt keinen neuen Rekord.
  let langsam = L.neuesSpiel({ modus: "x01", start: 501, doubleOut: true, spieler: ["Anna", "Ben"], legs: 1 });
  let r = null;
  for (let v = 0; v < 5; v++) {
    for (let k = 0; k < 3; k++) { r = L.wurf(langsam, { segment: 20, mult: k === 0 && v === 0 ? 3 : 1 }); langsam = r.spiel; }
    if (langsam.aktiv === 1) { for (let k = 0; k < 3; k++) { r = L.wurf(langsam, { daneben: true }); langsam = r.spiel; } }
  }
  eq(langsam.sieger, null);
  // Auf 0 werfen mit Einzeln geht nicht (Double-Out) – deshalb abbrechen und nur die Zwischenrekonstruktion prüfen.
  const leer = L.rekordeNeu(nachher, nachher);
  eq(leer.length, 0, "Ohne Verbesserung kein neuer Rekord");
});

test("Rekorde: Doppelquote eines Legs (ab 2 Versuchen) und Laufzeit-Historie", function () {
  const g = JSON.parse(JSON.stringify(archivA));
  g.id = "dq-1";
  g.beendet = "2026-07-01T18:00:00.000Z";
  g.spieler[0].stats.darts = 30;
  g.spieler[0].stats.punkte = 501;
  g.legVerlauf = [{ leg: 1, gewinner: "Anna", spieler: [
    { name: "Anna", darts: 30, punkte: 501, average: 50.1, checkouts: 3, checkoutVersuche: 4 },
    { name: "Milo Mücke", darts: 36, punkte: 300, average: 25, checkouts: 0, checkoutVersuche: 2 }
  ] }];
  g.aufnahmenLog = [];
  const rek = L.rekordeBerechnen([g]);
  const dq = rek.spieler.Anna.eintraege.doppelquote;
  eq(dq.wert, 75);
  eq(dq.text, "75,0 % (3/4)");
  const g2 = JSON.parse(JSON.stringify(g));
  g2.id = "dq-2";
  g2.beendet = "2026-08-01T18:00:00.000Z";
  g2.legVerlauf[0].spieler[0].checkouts = 1;
  g2.legVerlauf[0].spieler[0].checkoutVersuche = 1;
  const kein = L.rekordeNeu(rek, L.rekordeBerechnen([g2, g]));
  eq(kein.find(function (x) { return x.art === "doppelquote"; }), undefined, "1/1 zählt nicht als Doppelquote");
});

test("Rekorde: Bestenliste pro Modus und Teilen-Text", function () {
  const gBen = JSON.parse(JSON.stringify(archivA));
  gBen.id = "r-ben";
  gBen.spieler = [JSON.parse(JSON.stringify(archivA.spieler[1])), JSON.parse(JSON.stringify(archivA.spieler[0]))];
  gBen.spieler[0].name = "Ben";
  gBen.spieler[0].bot = false;
  gBen.spieler[1].name = "Bot Mittel";
  gBen.spieler[1].bot = true;
  gBen.sieger = "Bot Mittel";
  gBen.legVerlauf[0].spieler[0].name = "Ben";
  const bl = L.bestenlisteModus([archivB, archivA, gBen], "x01");
  eq(bl.modusName, "501/301");
  eq(bl.zeilen.length, 2);
  eq(bl.zeilen[0].name, "Anna");
  eq(bl.zeilen[0].platz, 1);
  eq(bl.zeilen[0].wertText, "167,0 Ø");
  eq(bl.zeilen[1].name, "Ben");
  const modi = L.verlaufModi([archivB, archivA]);
  eq(modi[0].modus, "x01");
  eq(modi[0].anzahl, 2);
  const text = L.rekordeText(L.rekordeBerechnen([archivB, archivA]), "Anna");
  assert.ok(text.indexOf("FlightBull Rekorde · Anna") === 0);
  assert.ok(text.indexOf("Bester Leg: 9 Darts · 2 Darts besser als vorher") >= 0);
  eq(L.rekordeText(null, "Niemand"), "");
  eq(Object.keys(L.normalisiereRekorde(undefined).spieler).length, 0);
});

test("Bot-Karten: alle Bots, Rating passend zur Elo, sechs Werte", function () {
  const karten = L.botKarten();
  eq(karten.length, 27);
  const pro = karten.filter(function (k) { return k.art === "pro"; });
  const reihe = karten.filter(function (k) { return k.art === "reihe"; });
  const standard = karten.filter(function (k) { return k.art === "standard"; });
  eq(pro.length, 12);
  eq(reihe.length, 12);
  eq(standard.length, 3);
  eq(pro[0].name, "Luke Littler");
  eq(pro[0].rating, 96);
  eq(pro[pro.length - 1].name, "Nathan Aspinall");
  assert.ok(pro[0].rating >= pro[11].rating, "Rating passt zur Elo-Reihenfolge");
  karten.forEach(function (k) {
    assert.ok(k.rating >= 50 && k.rating <= 99, k.name + " Rating im Bereich");
    eq(k.werte.length, 6, k.name + " hat sechs Werte");
    k.werte.forEach(function (w) { assert.ok(typeof w.label === "string" && w.label.length > 0 && typeof w.text === "string" && w.text.length > 0, k.name); });
    eq(k.stats.avg, L.botKarten().find(function (x) { return x.id === k.id; }).stats.avg);
  });
  const littler = pro[0];
  eq(littler.stats.avg, 101);
  eq(littler.stats.rate180, 0.445);
  eq(littler.stats.checkoutQuote, 43.9);
  eq(littler.spitzname, "The Nuke");
  eq(littler.land, "England");
  eq(littler.position, "PROFI #1");
  eq(standard.map(function (k) { return k.name; }).join(","), "Bot Stark,Bot Mittel,Bot Leicht");
  const ratten = karten.slice().sort(function (a, b) { return a.elo - b.elo; });
  for (let i = 1; i < ratten.length; i++) assert.ok(ratten[i].rating >= ratten[i - 1].rating, "Rating steigt mit Elo");
  eq(L.botKartenName("Bot Mittel 2"), "Bot Mittel");
  eq(L.botKartenName("Luke Littler"), "Luke Littler");
  eq(L.botKartenName("Niemand"), null);
});

test("Bot-Karten: Freischaltung durch Leg-Sieg, alte Daten ohne Karten", function () {
  const leer = L.normalisiereBotKarten(undefined);
  eq(Object.keys(leer.frei).length, 0);
  const r1 = L.botKarteFreischalten(null, "Luke Littler", { datum: "2026-12-16T18:00:00.000Z", modus: "x01" });
  eq(r1.neu, true);
  eq(r1.karte.name, "Luke Littler");
  eq(r1.daten.frei["Luke Littler"].modus, "x01");
  eq(L.botKarteFrei(r1.daten, "Luke Littler"), true);
  eq(L.botKarteFrei(r1.daten, "Luke Humphries"), false);
  const r2 = L.botKarteFreischalten(r1.daten, "Luke Littler", { datum: "2026-12-17T18:00:00.000Z" });
  eq(r2.neu, false, "Doppelt freischalten ändert nichts");
  eq(r2.daten.frei["Luke Littler"].datum, "2026-12-16T18:00:00.000Z");
  const r3 = L.botKarteFreischalten(r1.daten, "Bot Mittel 2", { datum: "2026-12-18T18:00:00.000Z" });
  eq(r3.neu, true);
  eq(!!r3.daten.frei["Bot Mittel"], true, "Bot Mittel 2 schaltet die Karte Bot Mittel frei");
  const r4 = L.botKarteFreischalten(r1.daten, "Niemand", {});
  eq(r4.neu, false);
  eq(r4.karte, null);
});

test("Live-Lobby: 8 Fragen mit je vier eindeutigen Antworten und korrekter Lösung", function () {
  const fragen = L.liveFragen();
  eq(fragen.length, 8);
  const ids = {};
  fragen.forEach(function (f) {
    eq(f.optionen.length, 4, f.id);
    eq(new Set(f.optionen).size, 4, f.id + " Optionen eindeutig");
    assert.ok(f.richtig >= 0 && f.richtig <= 3, f.id + " richtige Antwort im Bereich");
    assert.ok(typeof f.text === "string" && f.text.length > 5, f.id + " Fragetext");
    eq(f.dauer, 15);
    eq(ids[f.id], undefined);
    ids[f.id] = true;
  });
  const f1 = fragen[0];
  eq(f1.typ, "checkout");
  eq(f1.optionen[f1.richtig], "D8");
  eq(64 - 3 * 16, 2 * 8, "64 − T16 = D8");
  const f2 = fragen[1];
  eq(f2.optionen[f2.richtig], "D-Bull");
  const t20 = fragen.find(function (f) { return f.text === "Welche Zahl ist das? T20"; });
  eq(t20.optionen[t20.richtig], String(L.dartWert({ segment: 20, mult: 3 })));
  const d16 = fragen.find(function (f) { return f.text === "Welche Zahl ist das? D16"; });
  eq(d16.optionen[d16.richtig], String(L.dartWert({ segment: 16, mult: 2 })));
  const weg = fragen.find(function (f) { return f.text.indexOf("Rest 100") === 0; });
  eq(weg.optionen[weg.richtig], L.checkout(100, true).map(function (d) { return d.label; }).join(" + "));
  assert.ok(fragen.some(function (f) { return f.typ === "checkout"; }));
  assert.ok(fragen.some(function (f) { return f.typ === "zahl"; }));
});

test("Live-Lobby: Punkte mit Schnelligkeitsbonus und Rangliste", function () {
  eq(L.livePunkte(true, 0, 15000), 150);
  eq(L.livePunkte(true, 7500, 15000), 125);
  eq(L.livePunkte(true, 15000, 15000), 100);
  eq(L.livePunkte(true, 30000, 15000), 100);
  eq(L.livePunkte(false, 0, 15000), 0);
  const rang = L.liveRangliste([
    { name: "Ben", punkte: 200, host: false, weg: false },
    { name: "Anna", punkte: 350, host: true, weg: false },
    { name: "Clara", punkte: 200, host: false, weg: false }
  ]);
  eq(rang.length, 3);
  eq(rang[0].name, "Anna");
  eq(rang[0].platz, 1);
  eq(rang[1].name, "Ben");
  eq(rang[1].platz, 2);
  eq(rang[2].name, "Clara");
  eq(rang[2].platz, 3);
});

test("Wrapped 4.18: Legs, Average, Bestleistung, Modus, Serie, Doppel, Trefferquote, Monat, Motto", function () {
  const a = L.aktivitaetErfassen({}, "Anna", "2026-06-15", { aufnahmen: 2, darts: 9, legs: 1 });
  const daten = [archivB, archivA];
  const r = L.jahresrueckblick(daten, a, 2026);
  eq(r.spiele, 2);
  eq(r.legs, 2);
  eq(r.average, 150.3);
  eq(r.besteAufnahme, 180);
  eq(r.meistgespielterModus.name, "501/301");
  eq(r.meistgespielterModus.spiele, 2);
  eq(r.trefferquote.prozent, 100);
  eq(r.trefferquote.treffer, 2);
  eq(r.trefferquote.versuche, 2);
  eq(r.trefferquote.art, "doppel");
  eq(r.besterMonat.name, "Juni");
  eq(r.besterMonat.spiele, 1);
  eq(r.besterMonat.legs, 1);
  assert.ok(r.motto && r.motto.text.length > 0, "Jahresmotto vorhanden");
  const folien = L.wrappedFolien(r);
  assert.ok(folien.length <= 9 && folien.length >= 1);
  eq(folien.map(function (f) { return f.key; }).join(","), "legs,average,besterLeg,meistgespielterModus,laengsteStreak,lieblingsdoppel,trefferquote,besterMonat,motto");
  eq(folien.length, 9);
  eq(folien[0].wert, "2");
  eq(folien[0].einheit, "Legs");
  eq(folien[0].text, "2 Spiele · 20 Darts · 4 180er");
  eq(L.wrappedFolien(L.jahresrueckblick([Object.assign({}, archivA, { id: "viel", spieler: archivA.spieler.map(function (p, i) { return i === 0 ? Object.assign({}, p, { stats: Object.assign({}, p.stats, { darts: 1200 }) }) : p; }) })], a, 2026))[0].text.indexOf("1.200 Darts") > 0, true, "Tausenderpunkt im deutschen Text");
  eq(folien[1].wert, "150,3");
  eq(folien[1].text, "Beste Aufnahme: 180");
  eq(folien[2].wert, "9");
  eq(folien[2].einheit, "Darts");
  eq(folien[3].wert, "501/301");
  eq(folien[5].wert, "D12");
  eq(folien[6].wert, "100 %");
  eq(folien[6].text, "Doppel: 2 von 2");
  eq(folien[7].wert, "Juni");
  eq(folien[8].key, "motto");
  eq(folien[8].motto, true);
  eq(L.wrappedFolien(L.jahresrueckblick([], {}, 2026)).length, 0);
  const text = L.jahresrueckblickText(r);
  assert.ok(text.indexOf("Meistgespielter Modus: 501/301") >= 0);
  assert.ok(text.indexOf("Trefferquote: 100 %") >= 0);
  assert.ok(text.indexOf("Bester Monat: Juni") >= 0);
  assert.ok(text.indexOf("Jahresmotto: ") >= 0);
  // Englische Folien: eigene Labels, Monatsnamen und Dezimalpunkt.
  const en = L.wrappedFolien(r, "en");
  eq(en.map(function (f) { return f.key; }).join(","), "legs,average,besterLeg,meistgespielterModus,laengsteStreak,lieblingsdoppel,trefferquote,besterMonat,motto");
  eq(en[0].text, "2 games · 20 darts · 4 180s");
  eq(en[1].wert, "150.3");
  eq(en[1].einheit, "3-dart avg");
  eq(en[2].label, "BEST RESULT");
  eq(en[6].label, "HIT RATE");
  eq(en[6].text, "Doubles: 2 of 2");
  eq(en[7].wert, "June");
  eq(en[7].label, "BEST MONTH");
  eq(en[8].label, "YEAR MOTTO");
  const textEn = L.jahresrueckblickText(r, "en");
  assert.ok(textEn.indexOf("FlightBull Wrapped 2026") >= 0);
  assert.ok(textEn.indexOf("Most played mode: 501/301") >= 0);
  assert.ok(textEn.indexOf("Best month: June") >= 0);
  // Weniger Daten → weniger Folien, Motto bleibt am Ende.
  const kurz = L.jahresrueckblick([archivA], {}, 2026);
  const f2 = L.wrappedFolien(kurz);
  assert.ok(f2.length < 9 && f2[f2.length - 1].key === "motto");
});

/* ---------- Runde 2.6: Trainingsplan, persönlicher Checkout, Head-to-Head, Backup, QR ---------- */

test("Checkout persönlich: bevorzugt starke Doppel, sonst Standardweg", function () {
  eq(L.checkout(25, true).map(function (d) { return d.label; }).join(" "), "S19 D3");
  const starkD12 = [{ ziel: 12, label: "D12", treffer: 5, versuche: 5, quote: 100 }];
  const pers = L.checkoutPersoenlich(25, true, starkD12);
  eq(pers.map(function (d) { return d.label; }).join(" "), "S1 D12");
  const info = L.checkoutDoppelInfo(pers, starkD12);
  eq(info.label, "D12");
  eq(info.quote, 100);
  // Ohne Daten bleibt alles beim Standardweg.
  eq(L.checkoutPersoenlich(25, true, []).map(function (d) { return d.label; }).join(" "), "S19 D3");
  eq(L.checkoutPersoenlich(25, true, null).map(function (d) { return d.label; }).join(" "), "S19 D3");
  eq(L.checkoutPersoenlich(169, true, starkD12), null);
  // Bekannt schwaches Doppel (0/9) wird gemieden, unbekanntes gewinnt.
  const schwach3 = [{ ziel: 3, label: "D3", treffer: 0, versuche: 9, quote: 0 }];
  const weg25 = L.checkoutPersoenlich(25, true, schwach3);
  assert.notStrictEqual(weg25[weg25.length - 1].segment, 3, "D3 mit 0/9 meiden");
  eq(L.checkoutDoppelInfo(weg25, schwach3), null);
});

test("Head-to-Head: direkte Bilanz, Average und beste Legs aus 1-gegen-1-Spielen", function () {
  function archiv(id, datum, modus, spieler, sieger, legs) {
    return { id: id, datum: datum, modus: modus, beendet: datum, sieger: sieger, spieler: spieler, legVerlauf: legs || [] };
  }
  const sp1 = archiv("h1", "2026-12-01T18:00:00.000Z", "x01", [
    { name: "Anna", legs: 2, stats: { darts: 60, punkte: 1000 } },
    { name: "Ben", legs: 1, stats: { darts: 40, punkte: 980 } }
  ], "Anna", [{ leg: 1, gewinner: "Anna", spieler: [{ name: "Anna", darts: 18, punkte: 501, average: 83.5 }, { name: "Ben", darts: 21, punkte: 400, average: 57.14 }] }]);
  const sp2 = archiv("h2", "2026-12-05T18:00:00.000Z", "x01", [
    { name: "Anna", legs: 0, stats: { darts: 40, punkte: 600 } },
    { name: "Ben", legs: 2, stats: { darts: 40, punkte: 700 } }
  ], "Ben", [{ leg: 1, gewinner: "Ben", spieler: [{ name: "Anna", darts: 24, punkte: 350, average: 43.75 }, { name: "Ben", darts: 20, punkte: 501, average: 90 }] }]);
  const sp3 = archiv("h3", "2026-12-06T18:00:00.000Z", "x01", [
    { name: "Anna", legs: 1, stats: { darts: 30, punkte: 400 } },
    { name: "Ben", legs: 1, stats: { darts: 30, punkte: 400 } },
    { name: "Clara", legs: 2, stats: { darts: 30, punkte: 500 } }
  ], "Clara");
  const sp4 = archiv("h4", "2026-12-07T18:00:00.000Z", "x01-teams", [
    { name: "Anna", legs: 2, stats: { darts: 30, punkte: 400 }, team: 0 },
    { name: "Ben", legs: 0, stats: { darts: 30, punkte: 400 }, team: 1 }
  ], "Anna");
  const sp5 = archiv("h5", "2026-12-08T18:00:00.000Z", "cricket", [
    { name: "Anna", legs: 1, stats: {} },
    { name: "Ben", legs: 0, stats: {} }
  ], "Anna");
  const h = L.headToHead([sp5, sp3, sp2, sp1, sp4], "Anna", "Ben");
  eq(h.spiele, 3);
  eq(h.siege, 2);
  eq(h.niederlagen, 1);
  eq(h.quote, 66.7);
  eq(h.legs, 3);
  eq(h.legsGegner, 3);
  nah(h.average, 48);
  nah(h.gegnerAverage, 63);
  eq(h.besteLegs.spieler.darts, 18);
  eq(h.besteLegs.spieler.average, 83.5);
  eq(h.besteLegs.gegner.darts, 20);
  eq(h.besteLegs.gegner.average, 90);
  eq(h.letzte.length, 3);
  eq(h.letzte[0].id, "h5");
  eq(h.letzte[0].sieg, true);
  eq(h.letzte[1].id, "h2");
  eq(h.letzte[1].sieg, false);
  const leer = L.headToHead([], "Anna", "Ben");
  eq(leer.spiele, 0);
  eq(leer.siege, 0);
  eq(leer.average, null);
  eq(leer.letzte.length, 0);
  const gegner = L.headToHeadGegner([sp1, sp2, sp3, sp4, sp5], "Anna");
  eq(gegner.length, 1);
  eq(gegner[0].name, "Ben");
  eq(gegner[0].spiele, 3);
  eq(gegner[0].siege, 2);
  eq(gegner[0].niederlagen, 1);
});

test("Trainingsplan: schwache Doppel, Zahlen und Checkout-Quote mit gespeichertem Fortschritt", function () {
  const N = { daneben: true };
  let s = L.neuesSpiel({ modus: "x01", start: 501, doubleOut: true, spieler: [{ name: "Anna" }, { name: "Ben" }], legs: 1, wurfbild: true });
  const seq = [
    { segment: 20, mult: 3 }, { segment: 20, mult: 3 }, { segment: 20, mult: 3 }, N, N, N,
    { segment: 20, mult: 3 }, { segment: 20, mult: 3 }, { segment: 20, mult: 3 }, N, N, N,
    { segment: 20, mult: 3 }, { segment: 19, mult: 3 }, { segment: 8, mult: 1 }, N, N, N,
    N, N, N, N, N, N,
    N, N, N, N, N, N
  ];
  seq.forEach(function (d) { s = L.wurf(s, d).spiel; });
  const archiv = L.archivEintrag(s);
  archiv.id = "plan-1";
  archiv.beendet = "2026-12-16T10:00:00.000Z";
  const plan = L.trainingsplan([archiv], { spieler: "Anna", jetzt: "2026-12-16T10:00:00.000Z" });
  eq(plan.woche, "2026-W51");
  eq(plan.items.map(function (i) { return i.id; }).join(","), "doppel,zahlen,checkout");
  const doppel = plan.items[0];
  assert.ok(doppel.ziele.indexOf("D8") >= 0, "D8 ist ein schwaches Doppel");
  assert.ok(doppel.grund.indexOf("D8") >= 0);
  eq(doppel.modus, "clock-doppel");
  const zahlen = plan.items[1];
  assert.ok(zahlen.titel.indexOf("1") >= 0);
  eq(plan.items[2].modus, "catch40");
  assert.ok(plan.items[2].grund.indexOf("0 von") >= 0);
  // Fortschritt schlägt sich in der Woche nieder und startet in einer neuen Woche bei null.
  let f = L.trainingsplanFortschritt(plan, null);
  eq(f.fertig, 0);
  eq(f.anzahl, 3);
  eq(f.prozent, 0);
  f = L.trainingsplanSetzeErledigt(plan, f, "doppel", true, "2026-12-16T11:00:00.000Z");
  eq(f.woche, "2026-W51");
  eq(f.erledigt.doppel, "2026-12-16T11:00:00.000Z");
  eq(L.trainingsplanFortschritt(plan, f).fertig, 1);
  eq(L.trainingsplanFortschritt(plan, f).prozent, 33);
  f = L.trainingsplanSetzeErledigt(plan, f, "doppel", false);
  eq(L.trainingsplanFortschritt(plan, f).fertig, 0);
  eq(L.trainingsplanFortschritt(plan, { woche: "2026-W01", erledigt: { doppel: "alt" } }).fertig, 0);
  // Abschluss eines passenden Modus markiert automatisch.
  const nachDoppel = L.trainingsplanNachSpiel(plan, { woche: "2026-W51", erledigt: {} }, { modus: "clock", einstellungen: { nurDoppel: true }, sieger: 0 }, "2026-12-16T12:00:00.000Z");
  eq(!!nachDoppel.erledigt.doppel, true);
  eq(nachDoppel.erledigt.zahlen, undefined);
  const nachCatch = L.trainingsplanNachSpiel(plan, nachDoppel, { modus: "catch40", einstellungen: {}, sieger: 0 }, "2026-12-16T12:30:00.000Z");
  eq(!!nachCatch.erledigt.checkout, true);
  const unfertig = L.trainingsplanNachSpiel(plan, {}, { modus: "catch40", einstellungen: {}, sieger: null });
  eq(Object.keys(unfertig.erledigt).length, 0);
  // Ohne Daten: allgemeiner Einstiegsplan.
  const start = L.trainingsplan([], { spieler: "Anna", jetzt: "2026-12-16T10:00:00.000Z" });
  eq(start.datenbasis, 0);
  eq(start.items.length, 3);
  eq(L.normalisiereTrainingsplan(null).woche, "");
});

test("Backup: bauen, prüfen, Fehlerfälle und Unabhängigkeit der Kopie", function () {
  const daten = { version: 1, namen: ["Anna", "Ben"], verlauf: [{ id: "g1" }], einstellungen: { ton: true } };
  const bak = L.backupBauen(daten, "2026-12-16T10:00:00.000Z");
  eq(bak.format, "flightbull-backup");
  eq(bak.app, "FlightBull");
  eq(bak.exportiert, "2026-12-16T10:00:00.000Z");
  eq(bak.daten === daten, false);
  const text = JSON.stringify(bak);
  const r = L.backupPruefen(text);
  eq(r.ok, true);
  eq(r.info.spiele, 1);
  eq(r.info.spieler, 2);
  eq(r.daten.einstellungen.ton, true);
  eq(r.daten === daten, false);
  const roh = L.backupPruefen(JSON.stringify(daten));
  eq(roh.ok, true);
  eq(roh.info.format, "roh");
  eq(L.backupPruefen("kein json").ok, false);
  eq(L.backupPruefen("[]").ok, false);
  eq(L.backupPruefen(JSON.stringify({ format: "anderes", daten: daten })).ok, false);
  const ohne = L.backupPruefen(JSON.stringify({ format: "flightbull-backup", daten: { namen: [] } }));
  eq(ohne.ok, false);
  assert.ok(ohne.fehler.indexOf("Spiele") >= 0);
  const kaputt = L.backupPruefen(JSON.stringify({ format: "flightbull-backup", daten: { namen: "x", verlauf: [] } }));
  eq(kaputt.ok, false);
});

test("QR-Code: SVG für den Zuschauer-Link, verschiedene Versionen, zu lange Texte", function () {
  const link = "http://192.168.1.20:3012/zuschauer";
  const svg = L.qrSvg(link);
  assert.ok(svg.indexOf("<svg ") === 0);
  assert.ok(svg.indexOf('viewBox="0 0 37 37"') > 0, "Version 3 mit 4 Modul Rand");
  assert.ok(svg.indexOf("<path d=\"M") > 0);
  assert.ok(svg.indexOf('fill="#fff"') > 0);
  eq(svg, L.qrSvg(link), "deterministisch");
  assert.ok(L.qrSvg("A", { quiet: 0 }).indexOf('viewBox="0 0 21 21"') > 0, "Version 1 ohne Rand");
  assert.ok(L.qrSvg("x".repeat(120)).indexOf('viewBox="0 0 49 49"') > 0, "Version 6 mit 2 Blöcken");
  eq(L.qrSvg("x".repeat(193)), "");
  assert.ok(L.qrSvg("").indexOf("<svg ") === 0, "leerer Text ergibt gültiges SVG");
});

/* ---------- Automatisches Handicap aus Elo (2.8) ---------- */

test("Elo-Handicap: Vorgabe = runde(Elo-Unterschied / 2), Stärkerer bleibt auf Startwert", function () {
  const leer = [];
  const v = L.eloHandicap(leer, [{ name: "Bot Leicht", bot: true, stufe: 1 }, { name: "Bot Stark", bot: true, stufe: 3 }], 501);
  eq(v.ok, true);
  eq(v.hatVorgabe, true);
  eq(v.eloDiff, 600);
  eq(v.vorgabe, 300);
  eq(v.staerker, "Bot Stark");
  eq(v.schwaecher, "Bot Leicht");
  eq(v.spieler["Bot Leicht"].startRest, 201);
  eq(v.spieler["Bot Stark"].startRest, 501);
  eq(v.spieler["Bot Leicht"].vorgabe, 300);
  eq(v.spieler["Bot Stark"].vorgabe, 0);
  const v301 = L.eloHandicap(leer, [{ name: "Bot Leicht", bot: true }, { name: "Bot Mittel", bot: true }], 301);
  eq(v301.eloDiff, 300);
  eq(v301.vorgabe, 150);
  eq(v301.spieler["Bot Leicht"].startRest, 151);
});

test("Elo-Handicap: ohne Elo-Daten bleibt der Vorschlag leer", function () {
  const v = L.eloHandicap([], [{ name: "Neu A" }, { name: "Neu B" }], 501);
  eq(v.ok, false);
  eq(v.grund, "daten");
  eq(v.hatVorgabe, false);
  eq(v.spieler["Neu A"], undefined);
  eq(v.fehlend.indexOf("Neu A") >= 0, true);
  eq(v.fehlend.indexOf("Neu B") >= 0, true);
  const nurEiner = L.eloHandicap([], [{ name: "Neu A" }, { name: "Bot Mittel", bot: true }], 501);
  eq(nurEiner.ok, false);
  eq(nurEiner.fehlend.join(","), "Neu A");
  const einzeln = L.eloHandicap([], [{ name: "Neu A" }], 501);
  eq(einzeln.ok, false);
});

test("Elo-Handicap: Mensch mit gewertetem Spiel gegen Bot, Differenz und Kappung", function () {
  const verlauf = [
    { id: "g1", modus: "x01", beendet: "2026-01-01T10:00:00Z", elo: true, einstellungen: { start: 501 }, sieger: "Anna",
      spieler: [{ name: "Anna", bot: false, legs: 2, stats: { darts: 30, punkte: 900 } }, { name: "Bot Stark", bot: true, legs: 0, stats: { darts: 30, punkte: 700 } }] }
  ];
  const elo = L.eloBerechnen(verlauf);
  const annaElo = elo.spieler["Anna"].elo;
  const diff = Math.abs(1500 - annaElo);
  const v = L.eloHandicap(verlauf, [{ name: "Anna" }, { name: "Bot Stark", bot: true, stufe: 3 }], 501);
  eq(v.ok, true);
  eq(v.staerker, "Bot Stark");
  eq(v.schwaecher, "Anna");
  eq(v.eloDiff, diff);
  eq(v.vorgabe, Math.round(diff / 2));
  eq(v.spieler["Anna"].startRest, 501 - Math.round(diff / 2));
  eq(v.spieler["Bot Stark"].startRest, 501);
  const knapp = L.eloHandicap([], [{ name: "Bot Leicht", bot: true }, { name: "Bot Stark", bot: true }], 101);
  eq(knapp.ok, true);
  eq(knapp.spieler["Bot Leicht"].startRest, 2);
  eq(knapp.spieler["Bot Leicht"].vorgabe, 99);
  eq(knapp.vorgabe, 99);
});

test("Elo-Handicap: Ergebnis in Historie, Statistik und Head-to-Head, Elo bleibt unverändert", function () {
  const verlauf = [
    { id: "g1", modus: "x01", beendet: "2026-01-01T10:00:00Z", elo: true, einstellungen: { start: 501 }, sieger: "Anna",
      spieler: [{ name: "Anna", bot: false, legs: 2, stats: { darts: 30, punkte: 900 } }, { name: "Bot Stark", bot: true, legs: 0, stats: { darts: 30, punkte: 700 } }] }
  ];
  const vorher = L.eloBerechnen(verlauf);
  const v = L.eloHandicap(verlauf, [{ name: "Anna" }, { name: "Bot Stark", bot: true, stufe: 3 }], 501);
  const meta = {
    quelle: "elo", eloDiff: v.eloDiff, vorgabe: v.vorgabe, staerker: v.staerker, schwaecher: v.schwaecher,
    elo: { Anna: v.spieler["Anna"].elo, "Bot Stark": 1500 },
    startRest: { Anna: v.spieler["Anna"].startRest, "Bot Stark": 501 },
    vorgabeProSpieler: { Anna: v.vorgabe, "Bot Stark": 0 }
  };
  const spiel = L.neuesSpiel({
    modus: "x01", start: 501, spieler: [
      { name: "Anna", handicapStart: v.spieler["Anna"].startRest },
      { name: "Bot Stark", bot: true, stufe: 3 }
    ], handicapAuto: meta
  });
  eq(spiel.einstellungen.handicap, true);
  eq(spiel.einstellungen.elo, false);
  eq(spiel.spieler[0].startPunkte, v.spieler["Anna"].startRest);
  eq(spiel.spieler[1].startPunkte, 501);
  eq(spiel.handicapAuto.quelle, "elo");
  eq(spiel.handicapAuto.vorgabe, v.vorgabe);
  // Ergebnis für das Archiv setzen (Anna gewinnt 2 Legs).
  spiel.sieger = 0;
  spiel.beendet = "2026-01-02T10:00:00Z";
  spiel.spieler[0].legs = 2;
  spiel.spieler[0].stats = { aufnahmen: 10, darts: 30, punkte: 900, beste: 180, genau180: 1, ueber100: 3, checkouts: 2, checkoutVersuche: 4, hoechstesFinish: 40 };
  spiel.spieler[1].stats = { aufnahmen: 10, darts: 30, punkte: 700, beste: 140, genau180: 0, ueber100: 2, checkouts: 0, checkoutVersuche: 2, hoechstesFinish: 0 };
  const archiv = L.archivEintrag(spiel);
  eq(archiv.elo, false);
  eq(archiv.einstellungen.handicap, true);
  eq(archiv.spieler[0].handicapStart, v.spieler["Anna"].startRest);
  eq(archiv.handicapAuto.quelle, "elo");
  eq(archiv.handicapAuto.eloDiff, v.eloDiff);
  eq(archiv.handicapAuto.vorgabe, v.vorgabe);
  eq(archiv.handicapAuto.startRest["Anna"], v.spieler["Anna"].startRest);
  const nachher = L.eloBerechnen(verlauf.concat([archiv]));
  eq(nachher.spieler["Anna"].elo, vorher.spieler["Anna"].elo);
  eq(nachher.spieler["Anna"].spiele, vorher.spieler["Anna"].spiele);
  const stat = L.statistik([archiv]).find(function (x) { return x.name === "Anna"; });
  eq(stat.spiele, 1);
  eq(stat.siege, 1);
  eq(stat.x01.darts, 30);
  const h2h = L.headToHead([archiv], "Anna", "Bot Stark");
  eq(h2h.spiele, 1);
  eq(h2h.siege, 1);
  eq(h2h.niederlagen, 0);
  eq(h2h.legs, 2);
  const rev = L.revancheSpiel(spiel);
  eq(rev.handicapAuto.quelle, "elo");
  eq(rev.handicapAuto.vorgabe, v.vorgabe);
  eq(rev.spieler[0].startPunkte, v.spieler["Anna"].startRest);
  eq(rev.einstellungen.handicap, true);
  eq(rev.einstellungen.elo, false);
});

test("Handicap ohne Automatik und ohne Handicap: Metadaten bleiben sauber", function () {
  const ohne = L.neuesSpiel({ modus: "x01", start: 501, spieler: [{ name: "Anna" }, { name: "Ben" }], handicapAuto: { quelle: "elo", eloDiff: 180, vorgabe: 90 } });
  eq(ohne.einstellungen.handicap, false);
  eq(ohne.handicapAuto, null);
  eq(ohne.einstellungen.elo, true);
  const manuell = L.neuesSpiel({ modus: "x01", start: 501, spieler: [{ name: "Anna", handicapStart: 401 }, { name: "Ben" }] });
  eq(manuell.einstellungen.handicap, true);
  eq(manuell.einstellungen.elo, false);
  eq(manuell.spieler[0].startPunkte, 401);
  eq(manuell.handicapAuto, null);
  const ar = L.archivEintrag(manuell);
  eq(ar.handicapAuto, undefined);
  eq(ar.spieler[0].handicapStart, 401);
  eq(ar.elo, false);
});

test("Elo-Verlauf: aktueller Wert, Höchstwert und Änderung der letzten 10 Spiele", function () {
  const verlauf = [];
  for (let i = 0; i < 12; i++) {
    verlauf.push({
      id: "elo-v-" + i,
      beendet: "2026-01-" + String(i + 1).padStart(2, "0") + "T18:00:00Z",
      modus: "x01",
      elo: true,
      spieler: [{ name: "Anna" }, { name: "Ben" }],
      sieger: i % 3 === 0 ? "Ben" : "Anna"
    });
  }
  // Unrated-Spiel mittendrin darf den Verlauf nicht verändern.
  verlauf.splice(5, 0, { id: "unrated", beendet: "2026-01-05T12:00:00Z", modus: "x01", elo: false, spieler: [{ name: "Anna" }, { name: "Ben" }], sieger: "Anna" });
  const berechnet = L.eloBerechnen(verlauf);
  const eintrag = berechnet.spieler["Anna"];
  const v = L.eloVerlauf(verlauf, "Anna");
  eq(v.ok, true);
  eq(v.anzahl, 12);
  eq(v.punkte.length, 12);
  eq(v.aktuell, eintrag.elo);
  eq(v.bester, eintrag.hoechstes);
  eq(v.aktuell, v.punkte[v.punkte.length - 1].elo);
  eq(v.letzte10, 10);
  const summe10 = eintrag.verlauf.slice(-10).reduce(function (s, x) { return s + x.delta; }, 0);
  eq(v.delta10, summe10);
  eq(v.delta10, eintrag.verlauf[eintrag.verlauf.length - 1].elo - eintrag.verlauf[eintrag.verlauf.length - 11].elo);
  eq(v.punkte[v.punkte.length - 1].datum, "2026-01-12T18:00:00Z");
  const kurz = L.eloVerlauf(verlauf, "Anna", { maxPunkte: 5 });
  eq(kurz.punkte.length, 5);
  eq(kurz.allePunkte, 12);
  eq(kurz.delta10, v.delta10);
  eq(kurz.punkte[4].elo, v.punkte[11].elo);
});

test("Elo-Verlauf bei einem Spiel: Hinweis statt leerem Diagramm", function () {
  const verlauf = [{ id: "nur-eins", beendet: "2026-02-01T10:00:00Z", modus: "x01", elo: true, spieler: [{ name: "Anna" }, { name: "Ben" }], sieger: "Anna" }];
  const eintrag = L.eloBerechnen(verlauf).spieler["Anna"];
  const v = L.eloVerlauf(verlauf, "Anna");
  eq(v.ok, true);
  eq(v.anzahl, 1);
  eq(v.punkte.length, 1);
  eq(v.aktuell, eintrag.elo);
  eq(v.bester, eintrag.hoechstes);
  eq(v.letzte10, 1);
  eq(v.delta10, eintrag.verlauf[0].delta);
  assert.ok(v.hinweis.indexOf("zweiten Spiel") >= 0, "Hinweis für ein Spiel fehlt: " + v.hinweis);
});

test("Elo-Verlauf ohne gewertete Spiele: kein Diagramm, klarer Hinweis", function () {
  const leer = L.eloVerlauf([], "Anna");
  eq(leer.ok, false);
  eq(leer.anzahl, 0);
  eq(leer.punkte.length, 0);
  eq(leer.aktuell, null);
  assert.ok(leer.hinweis.indexOf("Noch kein gewertetes Spiel") >= 0);
  const unrated = [{ id: "u", beendet: "2026-02-02T10:00:00Z", modus: "x01", elo: false, spieler: [{ name: "Anna" }, { name: "Ben" }], sieger: "Anna" }];
  const u = L.eloVerlauf(unrated, "Anna");
  eq(u.ok, false);
  eq(u.anzahl, 0);
  eq(u.delta10, 0);
  // Bots haben eine feste Elo; ihr Verlauf ändert sich nicht.
  const mitBot = [{ id: "b", beendet: "2026-02-03T10:00:00Z", modus: "x01", elo: true, spieler: [{ name: "Anna" }, { name: "Bot Stark" }], sieger: "Anna" }];
  const bot = L.eloVerlauf(mitBot, "Bot Stark");
  eq(bot.ok, true);
  eq(bot.delta10, 0);
  eq(bot.aktuell, L.eloStart("Bot Stark"));
});

/* ---------- Runde 4.14: Trainings-Drills ---------- */

function drillFolge(key, darts) {
  let z = L.drillNeu(key);
  let r = null;
  for (const d of darts) {
    r = L.drillWurf(z, d);
    z = r.zustand;
  }
  return { zustand: z, ereignis: r ? r.ereignis : null };
}

test("Drills: drei eigene Modi mit Regeln und Bestwert-Label", function () {
  eq(L.DRILLS.map(function (d) { return d.key; }).join(","), "aoc,bobs,leiter");
  eq(L.DRILL_ZIEL_ANZAHL, 20);
  eq(L.DOPPEL_LEITER.length, 20);
  eq(L.DOPPEL_LEITER.slice().sort(function (a, b) { return a - b; }).join(","), Array.from({ length: 20 }, function (_, i) { return i + 1; }).join(","));
  eq(L.DOPPEL_LEITER[0], 20);
  eq(L.DOPPEL_LEITER[19], 1);
  eq(L.drillZiele("leiter").join(","), L.DOPPEL_LEITER.join(","));
  eq(L.drillZiele("aoc")[0], 1);
  eq(L.drillZiele("bobs")[19], 20);
  eq(L.drillZielLabel("aoc", 7), "7");
  eq(L.drillZielLabel("bobs", 7), "D7");
  eq(L.drillZielLabel("leiter", 20), "D20");
  eq(L.drillWertText("aoc", 19), "19 Darts");
  eq(L.drillWertText("aoc", 1), "1 Dart");
  eq(L.drillWertText("bobs", 447), "447 Punkte");
  eq(L.drillWertText("leiter", 1), "1 Punkt");
  eq(L.drillInfo("gibtsnicht"), null);
  eq(L.drillNeu("gibtsnicht"), null);
});

test("Around the Clock: 1 bis 20 in Reihenfolge, Summe zählt alle Darts", function () {
  let r = L.drillWurf(L.drillNeu("aoc"), { segment: 5, mult: 1 });
  eq(r.ereignis, "weiter");
  eq(r.zustand.zielIndex, 0);
  eq(r.zustand.summe, 5);
  eq(r.zustand.darts, 1);
  // Doppel auf die Zielzahl zählt auch
  r = L.drillWurf(r.zustand, { segment: 1, mult: 2 });
  eq(r.ereignis, "treffer");
  eq(r.zustand.zielIndex, 1);
  eq(r.zustand.summe, 7);
  const alle = [];
  for (let n = 1; n <= 20; n++) alle.push({ segment: n, mult: 1 });
  const res = drillFolge("aoc", alle);
  eq(res.ereignis, "fertig");
  eq(res.zustand.fertig, true);
  eq(res.zustand.grund, "komplett");
  eq(res.zustand.darts, 20);
  eq(res.zustand.summe, 210);
  eq(res.zustand.zielIndex, 20);
  // Ein Wurf nach Ende ändert nichts mehr
  const nach = L.drillWurf(res.zustand, { segment: 20, mult: 3 });
  eq(nach.ereignis, "fertig");
  eq(nach.zustand.darts, 20);
  eq(nach.zustand.summe, 210);
});

test("Bob's 27: Start bei 27, Treffer +2N, Fehlwurf -N, D1 bis D20", function () {
  let z = L.drillNeu("bobs");
  eq(z.summe, 27);
  eq(z.zielIndex, 0);
  let r = L.drillWurf(z, { segment: 1, mult: 2 });
  eq(r.zustand.summe, 29);
  eq(r.zustand.zielDarts, 1);
  // Einfach auf das Ziel zählt nicht als Doppeltreffer
  r = L.drillWurf(r.zustand, { segment: 1, mult: 1 });
  eq(r.zustand.summe, 28);
  eq(r.zustand.zielDarts, 2);
  // Dreifach auf ein anderes Feld ist ein Fehlwurf
  r = L.drillWurf(r.zustand, { segment: 3, mult: 3 });
  eq(r.zustand.summe, 27);
  eq(r.zustand.zielIndex, 1);
  eq(r.zustand.zielDarts, 0);
  eq(r.ereignis, "weiter");
  // Perfekter Lauf: 3 Doppel je Zielzahl
  const perfekt = [];
  for (let n = 1; n <= 20; n++) for (let k = 0; k < 3; k++) perfekt.push({ segment: n, mult: 2 });
  const p = drillFolge("bobs", perfekt);
  eq(p.ereignis, "fertig");
  eq(p.zustand.fertig, true);
  eq(p.zustand.grund, "komplett");
  eq(p.zustand.darts, 60);
  eq(p.zustand.zielIndex, 20);
  eq(p.zustand.summe, 27 + 2 * 210 * 3);
  // Jeder Fehlwurf kostet den Doppelwert: 3x daneben je Doppel
  const daneben = [];
  for (let n = 1; n <= 20; n++) for (let k = 0; k < 3; k++) daneben.push({ daneben: true });
  const d = drillFolge("bobs", daneben);
  eq(d.zustand.fertig, true);
  eq(d.zustand.summe, 27 - 3 * 210);
  eq(d.zustand.darts, 60);
});

test("Doppel-Leiter: 20 Doppel, Treffer bringt weiter, 3 Fehlwürfe reißen die Leiter", function () {
  let r = L.drillWurf(L.drillNeu("leiter"), { segment: 20, mult: 2 });
  eq(r.ereignis, "treffer");
  eq(r.zustand.summe, 40);
  eq(r.zustand.zielIndex, 1);
  eq(r.zustand.zielDarts, 0);
  // Einfach auf D16 ist kein Treffer
  let z = L.drillWurf(r.zustand, { segment: 16, mult: 1 }).zustand;
  eq(z.zielIndex, 1);
  eq(z.zielDarts, 1);
  z = L.drillWurf(z, { daneben: true }).zustand;
  z = L.drillWurf(z, { daneben: true });
  eq(z.ereignis, "fertig");
  eq(z.zustand.fertig, true);
  eq(z.zustand.grund, "gerissen");
  eq(z.zustand.zielIndex, 1);
  eq(z.zustand.summe, 40);
  // Alle 20 Sprossen schaffen
  const alle = L.DOPPEL_LEITER.map(function (d) { return { segment: d, mult: 2 }; });
  const k = drillFolge("leiter", alle);
  eq(k.ereignis, "fertig");
  eq(k.zustand.fertig, true);
  eq(k.zustand.grund, "komplett");
  eq(k.zustand.zielIndex, 20);
  eq(k.zustand.summe, 420);
  eq(k.zustand.darts, 20);
});

test("Drills: Auswertung, Bestwert und Verlauf speichern nur beendete Läufe", function () {
  const leer = L.normalisiereDrills(null);
  eq(leer.verlauf.length, 0);
  eq(JSON.stringify(leer.beste), "{}");
  // Unbeendeter Lauf wird nicht gespeichert und hat keinen Bestwert
  const offen = drillFolge("aoc", [{ segment: 1, mult: 1 }, { segment: 2, mult: 1 }]);
  const a0 = L.drillAuswerten(offen.zustand, leer);
  eq(a0.fertig, false);
  eq(a0.neuerRekord, false);
  eq(a0.rekordText, "Drill nicht beendet.");
  const s0 = L.drillSpeichern(leer, offen.zustand, { datum: "2026-12-17T10:00:00Z", dauerSek: 60 });
  eq(s0.eintrag, null);
  eq(s0.drills.verlauf.length, 0);
  // Erster beendeter Lauf = "Neuer Rekord"
  const alle = [];
  for (let n = 1; n <= 20; n++) alle.push({ segment: n, mult: 1 });
  const fertig = drillFolge("aoc", alle);
  const s1 = L.drillSpeichern(leer, fertig.zustand, { datum: "2026-12-17T10:00:00Z", dauerSek: 75 });
  eq(s1.ergebnis.fertig, true);
  eq(s1.ergebnis.neuerRekord, true);
  eq(s1.ergebnis.wert, 20);
  eq(s1.ergebnis.wertText, "20 Darts");
  eq(s1.ergebnis.fortschritt, 20);
  eq(s1.ergebnis.gesamt, 20);
  eq(s1.ergebnis.summe, 210);
  eq(s1.ergebnis.rekordText, "Erster Bestwert gespeichert.");
  eq(s1.drills.beste.aoc.wert, 20);
  eq(s1.drills.verlauf.length, 1);
  eq(s1.drills.verlauf[0].dauerSek, 75);
  eq(s1.drills.verlauf[0].neuerRekord, true);
  // Schlechterer zweiter Lauf (mehr Darts) schlägt den Bestwert nicht
  const lahm = [{ segment: 5, mult: 1 }];
  for (let n = 1; n <= 20; n++) lahm.push({ segment: n, mult: 1 });
  const s2 = L.drillSpeichern(s1.drills, drillFolge("aoc", lahm).zustand, { datum: "2026-12-18T10:00:00Z", dauerSek: 90 });
  eq(s2.ergebnis.neuerRekord, false);
  eq(s2.ergebnis.wert, 21);
  eq(s2.ergebnis.rekordText, "Bestwert bleibt 20 Darts.");
  eq(s2.drills.beste.aoc.wert, 20);
  eq(s2.drills.verlauf.length, 2);
  eq(s2.drills.verlauf[0].neuerRekord, false);
  // Besserer Lauf (weniger Darts) wird Rekord
  const fix = L.drillNeu("aoc");
  fix.zielIndex = 20; fix.fertig = true; fix.grund = "komplett"; fix.darts = 17; fix.summe = 60;
  const s3 = L.drillSpeichern(s2.drills, fix, { datum: "2026-12-19T10:00:00Z", dauerSek: 50 });
  eq(s3.ergebnis.neuerRekord, true);
  eq(s3.ergebnis.rekordText, "3 Darts weniger als vorher.");
  eq(s3.drills.beste.aoc.wert, 17);
  eq(L.drillBest(s3.drills, "aoc").wert, 17);
  eq(L.drillBest(s3.drills, "leiter"), null);
  // Höhere Punktzahl ist bei Bob's 27 und Leiter besser
  const b1 = drillFolge("bobs", [{ segment: 1, mult: 2 }].concat(Array.from({ length: 59 }, function () { return { daneben: true }; })));
  eq(b1.zustand.fertig, true);
  const sb1 = L.drillSpeichern(null, b1.zustand, { datum: "2026-12-17T11:00:00Z", dauerSek: 120 });
  eq(sb1.ergebnis.neuerRekord, true);
  // D1: 1 Treffer (+2), dann 2 Fehlwürfe auf D1 und je 3 auf D2 bis D20
  eq(sb1.ergebnis.wert, 27 + 2 - 2 - 3 * 209);
  eq(sb1.ergebnis.wert, -600);
  const b2 = drillFolge("bobs", [{ segment: 1, mult: 2 }, { segment: 1, mult: 2 }, { segment: 1, mult: 2 }].concat(Array.from({ length: 57 }, function () { return { daneben: true }; })));
  const sb2 = L.drillSpeichern(sb1.drills, b2.zustand, { datum: "2026-12-17T12:00:00Z", dauerSek: 0 });
  eq(sb2.ergebnis.neuerRekord, true);
  eq(sb2.ergebnis.wert, 27 + 6 - 3 * 209);
  eq(sb2.ergebnis.wert, -594);
  eq(sb2.ergebnis.rekordText, "+6 Punkte besser als vorher.");
  eq(L.drillBest(sb2.drills, "bobs").wert, -594);
  // Normalisierung wirft Unsinn weg
  const roh = L.normalisiereDrills({ beste: { aoc: { wert: 25, datum: "x", summe: 1, fortschritt: 99 }, quatsch: { wert: 3 } }, verlauf: [{ drill: "nein", datum: "2026-12-17" }, { drill: "bobs", datum: "2026-12-17T10:00:00Z", wert: 33, summe: 33, darts: 3, fortschritt: 1, dauerSek: 50000, neuerRekord: "ja" }, null] });
  eq(Object.keys(roh.beste).join(","), "aoc");
  eq(roh.beste.aoc.fortschritt, 20);
  eq(roh.verlauf.length, 1);
  eq(roh.verlauf[0].dauerSek, 7200);
  eq(roh.verlauf[0].neuerRekord, false);
  const viele = { verlauf: [] };
  for (let i = 0; i < 230; i++) viele.verlauf.push({ drill: "aoc", datum: "2026-12-17T10:00:00Z", wert: 20 });
  eq(L.normalisiereDrills(viele).verlauf.length, 200);
});

/* ---------- Runde 4.14: Formkurve ---------- */

function formVerlauf(anzahlLegs, opt) {
  opt = opt || {};
  const spiele = [];
  // 11 Spiele mit je 1 Leg (oder mehr) für Anna und Ben
  let rest = anzahlLegs;
  let nr = 0;
  while (rest > 0) {
    const legs = [];
    const n = Math.min(rest, opt.legsProSpiel || 1);
    for (let i = 0; i < n; i++) {
      nr += 1;
      const avg = 50 + nr * 3; // 53, 56, 59 ...
      legs.push({ leg: i + 1, spieler: [
        { name: "Anna", average: avg, darts: 30, punkte: avg * 30 / 3 },
        { name: "Ben", average: 60, darts: 27, punkte: 60 * 27 / 3 },
        { name: "Bot Mittel", average: 70, darts: 24, punkte: 70 * 24 / 3 }
      ] });
    }
    spiele.push({ id: "g" + nr, modus: "x01", beendet: new Date(Date.UTC(2026, 10, 1 + nr, 20, 0, 0)).toISOString(), spieler: [{ name: "Anna" }, { name: "Ben" }], legVerlauf: legs });
    rest -= n;
  }
  return spiele;
}

test("Formkurve: rollierender 3-Dart-Schnitt der letzten 10 Legs", function () {
  eq(L.formkurve([], "Anna").ok, false);
  eq(L.formkurve([], "Anna").anzahl, 0);
  const ein = L.formkurve(formVerlauf(1), "Anna");
  eq(ein.anzahl, 1);
  eq(ein.ok, false);
  assert.ok(ein.hinweis.indexOf("ab dem zweiten Leg") >= 0);
  const verlauf = formVerlauf(12);
  const d = L.formkurve(verlauf, "Anna", { maxLegs: 10, fenster: 3 });
  eq(d.ok, true);
  eq(d.anzahl, 10);
  eq(d.alleLegs, 12);
  eq(d.punkte.length, 10);
  eq(d.punkte[0].i, 1);
  eq(d.punkte[0].datum, verlauf[2].beendet);
  eq(d.punkte[9].i, 10);
  eq(d.punkte[9].datum, verlauf[11].beendet);
  // Punkte 3..12 haben Average 59, 62, ..., 86
  const avgs = [];
  for (let i = 1; i <= 12; i++) avgs.push(50 + i * 3);
  // Erster Punkt: rollierend über 3 Legs (Legs 1-3) = (avgs[0]+avgs[1]+avgs[2]) / 3
  nah(d.punkte[0].wert, (avgs[0] + avgs[1] + avgs[2]) / 3);
  eq(d.punkte[0].rollLegs, 3);
  for (let i = 0; i < 10; i++) {
    const legIdx = i + 2; // 0-basiert: Leg 3..12
    const roll = (avgs[legIdx - 2] + avgs[legIdx - 1] + avgs[legIdx]) / 3;
    nah(d.punkte[i].wert, roll, "Punkt " + i);
    eq(d.punkte[i].i, i + 1);
  }
  nah(d.aktuell, (avgs[9] + avgs[10] + avgs[11]) / 3);
  nah(d.bester, Math.max.apply(null, d.punkte.map(function (p) { return p.wert; })));
  nah(d.tiefster, d.punkte[0].wert);
  // Ben hat anderen Average
  const b = L.formkurve(verlauf, "Ben", { maxLegs: 10, fenster: 3 });
  eq(b.anzahl, 10);
  nah(b.aktuell, 60);
  // Weniger als 10 Legs: alle vorhandenen
  const kurz = L.formkurve(formVerlauf(4), "Anna", { maxLegs: 10, fenster: 3 });
  eq(kurz.anzahl, 4);
  eq(kurz.punkte[0].rollLegs, 1);
  eq(kurz.punkte[1].rollLegs, 2);
  eq(kurz.punkte[3].rollLegs, 3);
  // Fenster 1 = reiner Leg-Average
  const f1 = L.formkurve(formVerlauf(4), "Anna", { maxLegs: 10, fenster: 1 });
  nah(f1.punkte[3].wert, 50 + 4 * 3);
});

test("Formkurve: nur X01-Modi und echte Spieler, gewichtet nach Darts", function () {
  const spiele = [
    { id: "c", modus: "cricket", beendet: "2026-12-01T10:00:00Z", spieler: [{ name: "Anna" }], legVerlauf: [{ leg: 1, spieler: [{ name: "Anna", average: 99, darts: 10 }] }] },
    { id: "x1", modus: "x01", beendet: "2026-12-02T10:00:00Z", spieler: [{ name: "Anna" }, { name: "Bot Mittel" }], legVerlauf: [{ leg: 1, spieler: [{ name: "Anna", average: 60, darts: 30 }, { name: "Bot Mittel", average: 80, darts: 20 }] }] },
    { id: "x2", modus: "x01", beendet: "2026-12-03T10:00:00Z", spieler: [{ name: "Anna" }], legVerlauf: [{ leg: 1, spieler: [{ name: "Anna", average: 30, darts: 10 }] }] },
    { id: "e", modus: "elimination", beendet: "2026-12-04T10:00:00Z", spieler: [{ name: "Anna" }], legVerlauf: [{ leg: 1, spieler: [{ name: "Anna", average: 90, darts: 15 }] }] }
  ];
  eq(L.formkurveSpieler(spiele).join(","), "Anna");
  const d = L.formkurve(spiele, "Anna", { maxLegs: 10, fenster: 3 });
  eq(d.anzahl, 3);
  // Gewichtet nach Darts: (60*30 + 30*10 + 90*15) / (30+10+15)
  nah(d.aktuell, (60 * 30 + 30 * 10 + 90 * 15) / 55);
  // Unbekannter Name liefert leere Kurve
  const leer = L.formkurve(spiele, "Niemand");
  eq(leer.anzahl, 0);
  eq(leer.aktuell, null);
  // Reihenfolge egal: Verlauf wird chronologisch sortiert
  const umgekehrt = L.formkurve(spiele.slice().reverse(), "Anna", { maxLegs: 10, fenster: 3 });
  nah(umgekehrt.aktuell, d.aktuell);
});

/* ---------- Runde 4.14: Wochenziele ---------- */

function wochenDaten(opt) {
  opt = opt || {};
  const basis = { verlauf: [], drills: { beste: {}, verlauf: [] } };
  if (opt.legs) basis.verlauf.push({ id: "x", modus: "x01", einstellungen: { start: 501 }, beendet: "2026-12-17T19:00:00Z", spieler: opt.legs });
  if (opt.legs301) basis.verlauf.push({ id: "y", modus: "x01", einstellungen: { start: 301 }, beendet: "2026-12-17T20:00:00Z", spieler: opt.legs301 });
  (opt.drills || []).forEach(function (e) { basis.drills.verlauf.push(e); });
  return basis;
}

test("Wochenziele: drei Ziele, Fortschritt je Woche", function () {
  eq(L.WOCHENZIELE.map(function (z) { return z.key; }).join(","), "legs501,doppeltraining,drills");
  eq(L.WOCHENZIELE[0].ziel, 3);
  eq(L.WOCHENZIELE[1].ziel, 1200);
  eq(L.WOCHENZIELE[2].ziel, 10);
  const daten = wochenDaten({
    legs: [{ name: "Anna", legs: 2 }, { name: "Ben", legs: 1 }],
    legs301: [{ name: "Anna", legs: 5 }],
    drills: [
      { drill: "bobs", datum: "2026-12-17T10:00:00Z", wert: 100, summe: 100, darts: 60, fortschritt: 20, dauerSek: 600 },
      { drill: "leiter", datum: "2026-12-18T10:00:00Z", wert: 40, summe: 40, darts: 4, fortschritt: 1, dauerSek: 300 },
      { drill: "aoc", datum: "2026-12-19T10:00:00Z", wert: 20, summe: 210, darts: 20, fortschritt: 20, dauerSek: 900 },
      { drill: "bobs", datum: "2026-12-10T10:00:00Z", wert: 200, summe: 200, darts: 60, fortschritt: 20, dauerSek: 600 }
    ]
  });
  eq(L.isoWoche(new Date("2026-12-17T12:00:00Z")), "2026-W51");
  eq(L.wochenzielWert(daten, "legs501", "2026-W51"), 3);
  eq(L.wochenzielWert(daten, "legs501", "2026-W50"), 0);
  eq(L.wochenzielWert(daten, "drills", "2026-W51"), 3);
  eq(L.wochenzielWert(daten, "doppeltraining", "2026-W51"), 900);
  eq(L.wochenzielWert(daten, "doppeltraining", "2026-W50"), 600);
  const f = L.wochenzielFortschritt(daten, "legs501", "2026-W51");
  eq(f.erfuellt, true);
  eq(f.prozent, 100);
  eq(f.anzeige, 3);
  eq(f.text, "3 / 3 Legs");
  eq(f.restText, "Ziel erreicht");
  const fd = L.wochenzielFortschritt(daten, "doppeltraining", "2026-W51");
  eq(fd.erfuellt, false);
  eq(fd.anzeige, 15);
  eq(fd.zielAnzeige, 20);
  eq(fd.prozent, 75);
  eq(fd.restText, "Noch 5 Minuten");
  const fr = L.wochenzielFortschritt(daten, "drills", "2026-W51");
  eq(fr.prozent, 30);
  eq(fr.restText, "Noch 7 Drills");
  const leer = L.wochenzielFortschritt({ verlauf: [], drills: null }, "legs501", "2026-W51");
  eq(leer.prozent, 0);
  eq(leer.erfuellt, false);
  eq(leer.restText, "Noch 3 Legs");
});

test("Wochenziele: Ziel wählen, Abschluss erkennen, Serie über Wochen", function () {
  eq(L.wochenDanach("2025-W52"), "2026-W01");
  eq(L.wochenDavor("2026-W01"), "2025-W52");
  eq(L.wochenDanach("2026-W52"), "2026-W53");
  eq(L.wochenDanach("2026-W53"), "2027-W01");
  eq(L.wochenDavor("2027-W01"), "2026-W53");
  const w = L.normalisiereWochenziele(null);
  eq(w.ziel, "legs501");
  const gesetzt = L.wochenzielSetzen(w, "drills", "2026-W51", { jetzt: new Date("2026-12-17T10:00:00Z") });
  eq(gesetzt.ziel, "drills");
  eq(gesetzt.wochen["2026-W51"].ziel, "drills");
  eq(gesetzt.wochen["2026-W51"].erfuellt, false);
  eq(L.wochenzielSetzen(gesetzt, "gibtsnicht", "2026-W51").ziel, "drills");
  // Fortschritt zählt und schließt ab
  const daten = wochenDaten({ legs: [{ name: "Anna", legs: 3 }, { name: "Ben", legs: 0 }] });
  daten.wochenziele = L.wochenzielSetzen(null, "legs501", "2026-W51", { jetzt: new Date("2026-12-17T10:00:00Z") });
  const r1 = L.wochenzielPruefen(daten, { jetzt: "2026-12-17T12:00:00Z" });
  eq(r1.neuErfuellt, true);
  eq(r1.woche, "2026-W51");
  eq(r1.wochenziele.wochen["2026-W51"].erfuellt, true);
  eq(r1.wochenziele.wochen["2026-W51"].wert, 3);
  eq(r1.wochenziele.wochen["2026-W51"].abschluss, "2026-12-17T12:00:00Z");
  eq(r1.serie.aktuell, 1);
  eq(r1.serie.best, 1);
  // Zweiter Aufruf: nicht noch einmal neu erfüllt
  const r2 = L.wochenzielPruefen({ verlauf: daten.verlauf, drills: daten.drills, wochenziele: r1.wochenziele }, { jetzt: "2026-12-17T12:05:00Z" });
  eq(r2.neuErfuellt, false);
  eq(r2.wochenziele.wochen["2026-W51"].erfuellt, true);
  eq(r2.wochenziele.wochen["2026-W51"].abschluss, "2026-12-17T12:00:00Z");
  // Neue Woche ohne Ziel: Eintrag wird angelegt, nicht erfüllt
  const r3 = L.wochenzielPruefen(r1.wochenziele, { jetzt: "2026-12-24T12:00:00Z" });
  eq(r3.woche, "2026-W52");
  eq(r3.wochenziele.wochen["2026-W52"].ziel, "legs501");
  eq(r3.wochenziele.wochen["2026-W52"].erfuellt, false);
  eq(r3.neuErfuellt, false);
  // Serie: W50, W51 erfüllt, W52 aktuell offen → Serie 2 (endet in der Vorwoche)
  const wz = { ziel: "legs501", wochen: {
    "2026-W50": { ziel: "legs501", erfuellt: true, wert: 3, abschluss: "x" },
    "2026-W51": { ziel: "legs501", erfuellt: true, wert: 3, abschluss: "x" },
    "2026-W52": { ziel: "legs501", erfuellt: false, wert: 1, abschluss: "" }
  } };
  const sOffen = L.wochenzielSerie(wz, "2026-W52");
  eq(sOffen.aktuell, 2);
  eq(sOffen.best, 2);
  // Wird diese Woche erfüllt, steigt die Serie auf 3
  wz.wochen["2026-W52"].erfuellt = true;
  const sVoll = L.wochenzielSerie(wz, "2026-W52");
  eq(sVoll.aktuell, 3);
  eq(sVoll.best, 3);
  // Lücke: W48 erfüllt, W49 fehlt, W50+51 erfüllt → Bestwert bleibt 2
  wz.wochen["2026-W48"] = { ziel: "drills", erfuellt: true, wert: 10, abschluss: "x" };
  eq(L.wochenzielSerie(wz, "2026-W52").best, 3);
  const wz2 = { ziel: "drills", wochen: {
    "2026-W48": { ziel: "drills", erfuellt: true, wert: 10, abschluss: "x" },
    "2026-W50": { ziel: "drills", erfuellt: true, wert: 10, abschluss: "x" },
    "2026-W51": { ziel: "drills", erfuellt: false, wert: 0, abschluss: "" },
    "2026-W52": { ziel: "drills", erfuellt: false, wert: 0, abschluss: "" }
  } };
  const sLeer = L.wochenzielSerie(wz2, "2026-W52");
  eq(sLeer.aktuell, 0);
  eq(sLeer.best, 1);
  // Zielwechsel in derselben Woche setzt den Wochen-Eintrag zurück
  const wechsel = L.wochenzielSetzen(wz, "drills", "2026-W52", { jetzt: new Date("2026-12-27T10:00:00Z") });
  eq(wechsel.ziel, "drills");
  eq(wechsel.wochen["2026-W52"].ziel, "drills");
  eq(wechsel.wochen["2026-W52"].erfuellt, false);
  eq(wechsel.wochen["2026-W51"].erfuellt, true);
  // Alte Einträge bleiben beim erneuten Prüfen erhalten
  const r4 = L.wochenzielPruefen({ verlauf: [], drills: null, wochenziele: wz }, { jetzt: "2026-12-27T10:00:00Z" });
  eq(r4.wochenziele.wochen["2026-W50"].erfuellt, true);
  eq(r4.wochenziele.wochen["2026-W51"].erfuellt, true);
  eq(r4.serie.aktuell, 3);
});

/* ---------- Saison-Liga (4.15) ---------- */

function saisonTest(werte) {
  const s = L.saisonErstellen({ name: "Testliga", start: "2027-01-01", ende: "2027-02-28", startwert: 501, doubleOut: true, spieler: ["Anna", "Ben", "Clara", "David"] });
  Object.keys(werte || {}).forEach(function (k) { s.partien[k].ergebnis = werte[k]; });
  return s;
}

test("Saison anlegen: Spielplan als einfache Runde, Grenzen 2 bis 8 Spieler", function () {
  const s4 = L.saisonErstellen({ name: " Winterliga 2027 ", start: "2027-01-10", ende: "2027-03-31", startwert: 501, doubleOut: true, spieler: ["Anna", "Ben", "Clara", "David"] });
  eq(s4.name, "Winterliga 2027");
  eq(s4.startwert, 501);
  eq(s4.doubleOut, true);
  eq(s4.partien.length, 6);
  eq(Math.max.apply(null, s4.partien.map(function (p) { return p.runde; })), 3);
  const paare = s4.partien.map(function (p) { return [p.heim, p.gast].sort().join("|"); });
  eq(new Set(paare).size, 6);
  ["Anna", "Ben", "Clara", "David"].forEach(function (n) {
    s4.spieler.filter(function (x) { return x !== n; }).forEach(function (g) {
      assert.ok(paare.indexOf([n, g].sort().join("|")) >= 0, "Paar fehlt: " + n + " " + g);
    });
  });
  const s8 = L.saisonErstellen({ name: "Acht", start: "2027-01-01", ende: "2027-02-01", startwert: 301, doubleOut: false, spieler: ["A", "B", "C", "D", "E", "F", "G", "H"] });
  eq(s8.partien.length, 28);
  eq(Math.max.apply(null, s8.partien.map(function (p) { return p.runde; })), 7);
  eq(s8.startwert, 301);
  eq(s8.doubleOut, false);
  const s3 = L.saisonErstellen({ name: "Drei", start: "2027-01-01", ende: "2027-02-01", spieler: ["A", "B", "C"] });
  eq(s3.partien.length, 3);
  eq(new Set(s3.partien.map(function (p) { return [p.heim, p.gast].sort().join("|"); })).size, 3);
  eq(L.SAISON_MIN_SPIELER, 2);
  eq(L.SAISON_MAX_SPIELER, 8);
  eq(L.SAISON_PUNKTE_SIEG, 3);
  eq(L.SAISON_PUNKTE_UNENTSCHIEDEN, 1);
  assert.throws(function () { L.saisonErstellen({ name: "", start: "2027-01-01", ende: "2027-02-01", spieler: ["A", "B"] }); }, /Namen/);
  assert.throws(function () { L.saisonErstellen({ name: "X", start: "2027-03-01", ende: "2027-02-01", spieler: ["A", "B"] }); }, /Enddatum/);
  assert.throws(function () { L.saisonErstellen({ name: "X", start: "2027-01-01", ende: "2027-02-01", spieler: ["A"] }); }, /2 Spieler/);
  assert.throws(function () { L.saisonErstellen({ name: "X", start: "2027-01-01", ende: "2027-02-01", spieler: ["A", "B", "C", "D", "E", "F", "G", "H", "I"] }); }, /8 Spieler/);
  // Doppelte Namen werden zusammengefasst, Groß/Klein zählt nicht doppelt
  const sd = L.saisonErstellen({ name: "Doppelt", start: "2027-01-01", ende: "2027-02-01", spieler: ["Anna", "anna", "Ben"] });
  eq(sd.spieler.length, 2);
});

test("Saison-Tabelle: 3 Punkte pro Sieg, 1 pro Unentschieden, Legs, Schnitt", function () {
  const s = saisonTest();
  // Partien: 0 Anna-David, 1 Clara-Ben, 2 Clara-Anna, 3 David-Ben, 4 Anna-Ben, 5 David-Clara
  const sp = s.partien;
  function idx(heim, gast) { return sp.findIndex(function (p) { return p.heim === heim && p.gast === gast; }); }
  let x = L.saisonPartieEintragen(s, sp[idx("Anna", "David")].id, { legsHeim: 3, legsGast: 1, schnittHeim: 60, schnittGast: 45 });
  x = L.saisonPartieEintragen(x, sp[idx("Clara", "Ben")].id, { legsHeim: 2, legsGast: 2 });
  x = L.saisonPartieEintragen(x, sp[idx("Clara", "Anna")].id, { legsHeim: 3, legsGast: 1, schnittHeim: 55, schnittGast: 50 });
  x = L.saisonPartieEintragen(x, sp[idx("David", "Ben")].id, { legsHeim: 3, legsGast: 0, schnittHeim: 40, schnittGast: 30 });
  const tab = L.saisonTabelle(x);
  const byName = {};
  tab.forEach(function (r) { byName[r.name] = r; });
  eq(byName.Anna.punkte, 3);
  eq(byName.Anna.spiele, 2);
  eq(byName.Anna.siege, 1);
  eq(byName.Anna.legsGewonnen, 4);
  eq(byName.Anna.legsVerloren, 4);
  eq(byName.Anna.legDifferenz, 0);
  nah(byName.Anna.schnitt, 55);
  eq(byName.Clara.punkte, 4);
  eq(byName.Clara.spiele, 2);
  eq(byName.Clara.siege, 1);
  eq(byName.Clara.unentschieden, 1);
  eq(byName.Clara.legDifferenz, 2);
  nah(byName.Clara.schnitt, 55);
  eq(byName.David.punkte, 3);
  eq(byName.David.siege, 1);
  eq(byName.David.unentschieden, 0);
  eq(byName.David.legDifferenz, 1);
  eq(byName.Ben.punkte, 1);
  eq(byName.Ben.unentschieden, 1);
  eq(byName.Ben.legDifferenz, -3);
  nah(byName.Ben.schnitt, 30);
  // Sortierung: Punkte, dann Leg-Differenz, dann Schnitt
  eq(tab[0].name, "Clara"); // 4 Punkte, +2, Schnitt 55
  eq(tab[1].name, "David"); // 3 Punkte, +1
  eq(tab[2].name, "Anna");  // 3 Punkte, 0
  eq(tab[3].name, "Ben");   // 1 Punkt, -3
  eq(tab[0].platz, 1);
  eq(tab[3].platz, 4);
  // 1:1-Legs zählt als Unentschieden
  const s2 = saisonTest();
  const y = L.saisonPartieEintragen(s2, s2.partien[0].id, { legsHeim: 1, legsGast: 1 });
  const t2 = L.saisonTabelle(y);
  eq(t2.find(function (r) { return r.name === "Anna"; }).punkte, 1);
  eq(t2.find(function (r) { return r.name === "David"; }).punkte, 1);
  // 0:0 oder 0 Legs in Summe zählt nicht als Ergebnis
  eq(L.saisonPartieEintragen(s2, s2.partien[0].id, { legsHeim: 0, legsGast: 0 }), null);
  // Unverändertes Original (keine Mutation)
  eq(s2.partien[0].ergebnis, null);
});

test("Saison-Tabelle: gleiche Punkte und Leg-Differenz entscheidet der 3-Dart-Schnitt", function () {
  const s = L.saisonErstellen({ name: "Schnitt", start: "2027-01-01", ende: "2027-02-01", spieler: ["A", "B", "C"] });
  const sp = s.partien;
  function id(a, b) { const p = sp.find(function (x) { return (x.heim === a && x.gast === b) || (x.heim === b && x.gast === a); }); return p; }
  const pAB = id("A", "B"), pBC = id("B", "C"), pCA = id("C", "A");
  function eintragen(saison, p, sieger, schnittSieger, schnittVerlierer) {
    const heimGewinnt = p.heim === sieger;
    return L.saisonPartieEintragen(saison, p.id, { legsHeim: heimGewinnt ? 2 : 1, legsGast: heimGewinnt ? 1 : 2, schnittHeim: heimGewinnt ? schnittSieger : schnittVerlierer, schnittGast: heimGewinnt ? schnittVerlierer : schnittSieger });
  }
  let x = eintragen(s, pAB, "A", 55, 60);
  x = eintragen(x, pBC, "B", 60, 50);
  x = eintragen(x, pCA, "C", 50, 55);
  const tab = L.saisonTabelle(x);
  tab.forEach(function (r) { eq(r.punkte, 3); eq(r.legDifferenz, 0); });
  // Schnitt: B = 60 (gegen A), A = 55 (gegen C), C = 50 (gegen B)
  eq(tab[0].name, "B");
  eq(tab[1].name, "A");
  eq(tab[2].name, "C");
  // Ohne Schnitt-Spalte (nur manuelle Legs) bleibt die Reihenfolge stabil
  const s3 = L.saisonErstellen({ name: "Ohne Schnitt", start: "2027-01-01", ende: "2027-02-01", spieler: ["A", "B", "C"] });
  function paar(saison, a, b) { return saison.partien.find(function (x) { return (x.heim === a && x.gast === b) || (x.heim === b && x.gast === a); }); }
  function sieg(saison, a, b, sieger) {
    const p = paar(saison, a, b);
    const hg = p.heim === sieger;
    return L.saisonPartieEintragen(saison, p.id, { legsHeim: hg ? 2 : 1, legsGast: hg ? 1 : 2 });
  }
  let y = sieg(s3, "A", "B", "A");
  y = sieg(y, "B", "C", "B");
  y = sieg(y, "C", "A", "C");
  const t3 = L.saisonTabelle(y);
  t3.forEach(function (r) { eq(r.punkte, 3); eq(r.legDifferenz, 0); eq(r.schnitt, null); });
});

test("Saison: aus gespieltem Leg übernehmen (nur passende 501/301-Spiele ohne Bot)", function () {
  const s = L.saisonErstellen({ name: "Liga", start: "2027-01-01", ende: "2027-02-01", startwert: 501, doubleOut: true, spieler: ["Anna", "Ben", "Clara"] });
  const spiel = {
    id: "g1", modus: "x01", beendet: "2027-01-05T20:00:00.000Z",
    einstellungen: { start: 501, doubleOut: true, doubleIn: false },
    spieler: [
      { name: "Anna", bot: false, legs: 3, stats: { darts: 60, punkte: 1200, genau180: 2, hoechstesFinish: 64 } },
      { name: "Ben", bot: false, legs: 1, stats: { darts: 54, punkte: 900, genau180: 0, hoechstesFinish: 40 } }
    ]
  };
  eq(L.saisonSpielPasst(s, spiel), true);
  const roh = L.saisonErgebnisAusSpiel(s, spiel);
  eq(roh.a, "Anna");
  eq(roh.b, "Ben");
  eq(roh.aWert.legs, 3);
  nah(roh.aWert.schnitt, 60);
  nah(roh.bWert.schnitt, 50);
  eq(roh.aWert.genau180, 2);
  eq(roh.aWert.hoechstesFinish, 64);
  const partie = s.partien.find(function (p) { return (p.heim === "Anna" && p.gast === "Ben") || (p.heim === "Ben" && p.gast === "Anna"); });
  const e = L.saisonErgebnisFuerPartie(s, partie.id, spiel);
  eq(e.quelle, "leg");
  eq(e.spielId, "g1");
  if (partie.heim === "Anna") { eq(e.legsHeim, 3); eq(e.legsGast, 1); nah(e.schnittHeim, 60); nah(e.schnittGast, 50); }
  else { eq(e.legsHeim, 1); eq(e.legsGast, 3); nah(e.schnittHeim, 50); nah(e.schnittGast, 60); }
  const neu = L.saisonPartieEintragen(s, partie.id, e);
  const t = L.saisonTabelle(neu);
  const anna = t.find(function (r) { return r.name === "Anna"; });
  eq(anna.siege, 1);
  eq(anna.punkte, 3);
  eq(anna.genau180, 2);
  eq(anna.hoechstesFinish, 64);
  nah(anna.schnitt, 60);
  // Doppelte Verwendung erkennen (außer der eigenen Partie)
  const benutzt = L.saisonSpielVerwendet(neu, "g1");
  eq(benutzt.id, partie.id);
  eq(L.saisonSpielVerwendet(neu, "g1", partie.id), null);
  // Nicht passende Spiele
  function klonSpiel(aenderung) { const g = JSON.parse(JSON.stringify(spiel)); aenderung(g); return g; }
  eq(L.saisonSpielPasst(s, klonSpiel(function (g) { g.spieler[1].bot = true; })), false);
  eq(L.saisonSpielPasst(s, klonSpiel(function (g) { g.spieler[0].name = "Fremd"; })), false);
  eq(L.saisonSpielPasst(s, klonSpiel(function (g) { g.einstellungen.start = 301; })), false);
  eq(L.saisonSpielPasst(s, klonSpiel(function (g) { g.einstellungen.doubleOut = false; })), false);
  eq(L.saisonSpielPasst(s, klonSpiel(function (g) { g.einstellungen.doubleIn = true; })), false);
  eq(L.saisonSpielPasst(s, klonSpiel(function (g) { g.modus = "cricket"; })), false);
  eq(L.saisonSpielPasst(s, klonSpiel(function (g) { g.spieler.push({ name: "Clara", bot: false, legs: 0, stats: {} }); })), false);
  eq(L.saisonSpielPasst(s, klonSpiel(function (g) { g.spieler[0].handicapStart = 400; })), false);
  eq(L.saisonSpielPasst(s, klonSpiel(function (g) { g.spieler[0].extraDarts = 1; })), false);
  // 301-Saison ohne Double-Out passt zu einem 301-Spiel ohne Double-Out
  const s301 = L.saisonErstellen({ name: "301", start: "2027-01-01", ende: "2027-02-01", startwert: 301, doubleOut: false, spieler: ["Anna", "Ben"] });
  eq(L.saisonSpielPasst(s301, spiel), false);
  const sp301 = klonSpiel(function (g) { g.einstellungen.start = 301; g.einstellungen.doubleOut = false; });
  eq(L.saisonSpielPasst(s301, sp301), true);
  eq(L.saisonErgebnisFuerPartie(s301, "fehlt", sp301), null);
});

test("Saison: Normalisierung, Leeren, Fortschritt und beste Zahlen", function () {
  eq(L.normalisiereSaisons(null).length, 0);
  eq(L.normalisiereSaisons([{}, { name: "X", spieler: ["nur einer"] }, "kaputt"]).length, 0);
  const roh = {
    id: "sa-1", name: "  Kaputte Liga ", start: "2027-01-01", ende: "2027-13-99", startwert: 999, doubleOut: "ja",
    spieler: ["A", "B", "C", "A", ""],
    partien: [
      { id: "sp1", runde: 1, heim: "A", gast: "B", ergebnis: { legsHeim: 3, legsGast: 0, schnittHeim: 70, schnittGast: 0, quelle: "leg", spielId: "g9" } },
      { id: "sp2", runde: 1, heim: "A", gast: "C", ergebnis: { legsHeim: 0, legsGast: 0 } },
      { id: "sp3", runde: 2, heim: "X", gast: "B", ergebnis: null },
      { id: "sp4", runde: 2, heim: "A", gast: "B", ergebnis: { legsHeim: 9, legsGast: 9 } }
    ]
  };
  const n = L.normalisiereSaisons([roh]);
  eq(n.length, 1);
  const s = n[0];
  eq(s.name, "Kaputte Liga");
  eq(s.ende, "");
  eq(s.startwert, 501);
  eq(s.doubleOut, true);
  eq(s.spieler.length, 3);
  eq(s.partien.length, 3);
  const p1 = s.partien.find(function (p) { return p.id === "sp1"; });
  eq(p1.ergebnis.legsHeim, 3);
  eq(p1.ergebnis.schnittHeim, 70);
  eq(p1.ergebnis.schnittGast, null); // 0 ist kein gültiger Schnitt
  eq(p1.ergebnis.quelle, "leg");
  eq(p1.ergebnis.spielId, "g9");
  // Doppeltes Paar (sp4 = A gegen B noch einmal) wird verworfen, fehlendes Paar (B gegen C) ergänzt
  eq(s.partien.some(function (p) { return p.id === "sp4"; }), false);
  eq(s.partien.some(function (p) { return (p.heim === "B" && p.gast === "C") || (p.heim === "C" && p.gast === "B"); }), true);
  eq(L.saisonFortschritt(s).gesamt, 3);
  eq(L.saisonFortschritt(s).gespielt, 1);
  eq(L.saisonFortschritt(s).offen, 2);
  eq(L.saisonFortschritt(s).fertig, false);
  const leer = L.saisonPartieLeeren(s, "sp1");
  eq(leer.partien.find(function (p) { return p.id === "sp1"; }).ergebnis, null);
  eq(s.partien.find(function (p) { return p.id === "sp1"; }).ergebnis.legsHeim, 3);
  eq(L.saisonPartieLeeren(s, "fehlt"), null);
  // Beste Zahlen
  let x = L.saisonErstellen({ name: "Best", start: "2027-01-01", ende: "2027-02-01", spieler: ["Anna", "Ben"] });
  let y = L.saisonPartieEintragen(x, x.partien[0].id, { legsHeim: 3, legsGast: 1, schnittHeim: 61.4, schnittGast: 48.2 });
  x = L.saisonPartieEintragen(y, y.partien[0].id, { legsHeim: 3, legsGast: 1, schnittHeim: 61.4, schnittGast: 48.2, quelle: "leg", spielId: "g7", genau180Heim: 3, hoechstesFinishHeim: 82 });
  const tab = L.saisonTabelle(x);
  const b = L.saisonBeste(x, tab);
  eq(b.meister, x.partien[0].heim);
  eq(b.schnitt.wert, 61.4);
  eq(b.siege.wert, 1);
  eq(b.differenz.wert, 2);
  eq(b.max180.wert, 3);
  eq(b.finish.wert, 82);
  const leerB = L.saisonBeste({ spieler: ["A", "B"], partien: [{ id: "sp1", heim: "A", gast: "B", ergebnis: null }] });
  eq(leerB.meister, "");
  eq(leerB.schnitt, null);
  eq(L.saisonFortschritt({ partien: [{ id: "sp1", ergebnis: { legsHeim: 1, legsGast: 0 } }] }).fertig, true);
});

// ---------- Runde 4.17: K.o.-Turnier ----------
function rng416(seed) {
  let s = seed >>> 0;
  return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
test("4.16 K.o.-Turnier: Regeln, Auslosung 4/8, Best of 1/3/5", function () {
  const bots = L.botReihe().slice(0, 3).map(function (b) { return b.name; });
  // 4er: 2 Halbfinals + Finale
  let p4 = L.pokalErstellen({ name: " Donnerstag ", groesse: 4, bestOf: 1, teilnehmer: ["Anna", "Ben", bots[0], bots[1]], rng: rng416(7) });
  eq(p4.groesse, 4); eq(p4.bestOf, 1); eq(p4.name, "Donnerstag");
  eq(p4.matches.length, 3);
  eq(p4.matches.map(function (m) { return m.id; }).join(","), "p0-0,p0-1,p1-0");
  eq(p4.fertig, false); eq(p4.gespeichert, false); eq(p4.sieger, null);
  const erste4 = p4.matches.filter(function (m) { return m.runde === 0; });
  const namen4 = [];
  erste4.forEach(function (m) { namen4.push(m.a, m.b); });
  eq(namen4.slice().sort().join("|"), ["Anna", "Ben", bots[0], bots[1]].sort().join("|"));
  eq(L.pokalTeilnehmer(p4, bots[0]).bot, true);
  eq(L.pokalTeilnehmer(p4, bots[0]).stufe, 1);
  eq(L.pokalTeilnehmer(p4, "Anna").bot, false);
  eq(L.pokalRundenName(p4, 0), "Halbfinale"); eq(L.pokalRundenName(p4, 1), "Finale");
  // 8er: 4 Viertelfinals + 2 Halbfinals + Finale
  let p8 = L.pokalErstellen({ name: "Abend", groesse: 8, bestOf: 3, teilnehmer: ["Anna", "Ben", "Clara", "David", bots[0], bots[1], bots[2], L.proBots()[1].name], rng: rng416(11) });
  eq(p8.matches.length, 7);
  eq(p8.matches.map(function (m) { return m.id; }).join(","), "p0-0,p0-1,p0-2,p0-3,p1-0,p1-1,p2-0");
  eq(L.pokalRundenName(p8, 0), "Viertelfinale"); eq(L.pokalRundenName(p8, 1), "Halbfinale"); eq(L.pokalRundenName(p8, 2), "Finale");
  eq(p8.matches.filter(function (m) { return m.runde === 0; }).every(function (m) { return m.a && m.b; }), true);
  eq(L.pokalTeilnehmer(p8, L.proBots()[1].name).bot, true);
  eq(L.pokalTeilnehmer(p8, L.proBots()[1].name).stufe, 3);
  // Auslosung ist zufällig (nicht immer gleiche Reihenfolge)
  const folgen = {};
  for (let i = 0; i < 12; i++) {
    const q = L.pokalErstellen({ groesse: 4, bestOf: 1, teilnehmer: ["Anna", "Ben", "Clara", "David"], rng: rng416(i + 1) });
    folgen[q.matches.slice(0, 2).map(function (m) { return m.a + "-" + m.b; }).join(",")] = true;
  }
  eq(Object.keys(folgen).length > 1, true);
  // Fehlerfälle
  assert.throws(function () { L.pokalErstellen({ groesse: 5, bestOf: 1, teilnehmer: ["Anna", "Ben"] }); });
  assert.throws(function () { L.pokalErstellen({ groesse: 4, bestOf: 2, teilnehmer: ["Anna", "Ben", "Clara", "David"] }); });
  assert.throws(function () { L.pokalErstellen({ groesse: 4, bestOf: 1, teilnehmer: ["Anna", "Anna", "Ben", "Clara"] }); });
  assert.throws(function () { L.pokalErstellen({ groesse: 4, bestOf: 1, teilnehmer: ["Anna", "Ben", "Clara"] }); });
  assert.throws(function () { L.pokalErstellen({ groesse: 4, bestOf: 1, teilnehmer: [bots[0], bots[1], bots[2], L.proBots()[0].name] }); });
  assert.throws(function () { L.pokalSpielplan([{ name: "A" }, { name: "B" }], rng416(1)); });
});

test("4.16 K.o.-Turnier: Ergebnisse, Sieger weiter, Validierung", function () {
  const botNamen = L.botReihe().slice(0, 2).map(function (b) { return b.name; });
  let p = L.pokalErstellen({ name: "Cup", groesse: 4, bestOf: 3, teilnehmer: ["Anna", "Ben", botNamen[0], botNamen[1]], rng: rng416(3) });
  let m0 = p.matches[0], m1 = p.matches[1];
  eq(L.pokalMatchBereit(m0), true);
  // Best of 3: 1:0 reicht nicht, 2:0 oder 2:1 schon
  eq(L.pokalErgebnis(p, m0.id, { a: { legs: 1, schnitt: 50 }, b: { legs: 0, schnitt: 40 } }), null);
  eq(L.pokalErgebnis(p, m0.id, { a: { legs: 2, schnitt: 50 }, b: { legs: 2, schnitt: 40 } }), null);
  eq(L.pokalErgebnis(p, m0.id, { a: { legs: 2, schnitt: 50 }, b: { legs: 2, schnitt: 40 } }), null);
  eq(L.pokalErgebnis(p, "fehlt", { a: { legs: 2 }, b: { legs: 0 } }), null);
  let p2 = L.pokalErgebnis(p, m0.id, { a: { legs: 2, schnitt: 61.5, genau180: 2, hoechstesFinish: 64 }, b: { legs: 1, schnitt: 48.25, genau180: 0, hoechstesFinish: 20 }, spielId: "g1" });
  eq(!!p2, true);
  const mm = L.pokalMatch(p2, m0.id);
  eq(mm.sieger, mm.a); eq(mm.legsA, 2); eq(mm.legsB, 1); eq(mm.spielId, "g1");
  eq(mm.ergebnis.quelle, "spiel"); eq(mm.ergebnis.beendet.length > 5, true);
  eq(!!mm.ergebnis.beendet, true);
  // Original unverändert
  eq(L.pokalMatch(p, m0.id).sieger, null);
  // Sieger steht im Finale
  const finale = L.pokalMatch(p2, "p1-0");
  eq(finale.a, mm.sieger); eq(finale.b, null);
  eq(L.pokalMatchBereit(finale), false);
  // zweites Ergebnis für dieselbe Partie wird abgelehnt
  eq(L.pokalErgebnis(p2, m0.id, { a: { legs: 2 }, b: { legs: 0 } }), null);
  // zweites Halbfinale
  let p3 = L.pokalErgebnis(p2, m1.id, { a: { legs: 0, schnitt: 44 }, b: { legs: 2, schnitt: 52.1 } });
  eq(L.pokalMatch(p3, "p1-0").b, L.pokalMatch(p3, m1.id).sieger);
  eq(L.pokalMatchBereit(L.pokalMatch(p3, "p1-0")), true);
  eq(p3.fertig, false);
  eq(L.pokalFortschritt(p3).rundeText, "Finale");
  eq(L.pokalFortschritt(p3).gespielt, 2); eq(L.pokalFortschritt(p3).offen, 1);
  // Finale: Sieger = Turniersieger, beendet gesetzt
  const fin = L.pokalMatch(p3, "p1-0");
  let p4 = L.pokalErgebnis(p3, "p1-0", { a: { legs: 2, schnitt: 71.2, genau180: 4, hoechstesFinish: 120 }, b: { legs: 0, schnitt: 55 } });
  eq(p4.fertig, true); eq(p4.sieger, fin.a); eq(p4.beendet.length > 5, true);
  eq(L.pokalFortschritt(p4).fertig, true); eq(L.pokalFortschritt(p4).offen, 0); eq(L.pokalFortschritt(p4).runde, -1);
  eq(L.pokalErgebnis(p4, "p1-0", { a: { legs: 2 }, b: { legs: 1 } }), null);
  // Best of 1: ein Leg reicht
  let b1 = L.pokalErstellen({ name: "Schnell", groesse: 4, bestOf: 1, teilnehmer: ["Anna", "Ben", "Clara", "David"], rng: rng416(5) });
  eq(L.pokalErgebnis(b1, "p0-0", { a: { legs: 0 }, b: { legs: 0 } }), null);
  const b2 = L.pokalErgebnis(b1, "p0-0", { a: { legs: 0 }, b: { legs: 1 } });
  eq(L.pokalMatch(b2, "p0-0").sieger, L.pokalMatch(b2, "p0-0").b);
  // Best of 5: drei Legs nötig
  let b5 = L.pokalErstellen({ name: "Lang", groesse: 4, bestOf: 5, teilnehmer: ["Anna", "Ben", "Clara", "David"], rng: rng416(6) });
  eq(L.pokalErgebnis(b5, "p0-0", { a: { legs: 2 }, b: { legs: 1 } }), null);
  eq(!!L.pokalErgebnis(b5, "p0-0", { a: { legs: 3 }, b: { legs: 2 } }), true);
  eq(L.pokalErgebnis(b5, "p0-0", { a: { legs: 3 }, b: { legs: 3 } }), null);
});

test("4.16 K.o.-Turnier: Bot-Duell ohne Menschen im Hintergrund", function () {
  const bots = L.botReihe().slice(0, 2).map(function (b) { return b.name; });
  let p = L.pokalErstellen({ name: "Bot-Cup", groesse: 4, bestOf: 1, teilnehmer: ["Anna", bots[0], bots[1], "Ben"], rng: rng416(9) });
  // Paarung so drehen, dass die beiden Bots gegeneinander spielen
  p = L.klon(p);
  const m0 = p.matches[0], m1 = p.matches[1];
  m0.a = bots[0]; m0.b = bots[1]; m1.a = "Anna"; m1.b = "Ben";
  const offen = L.pokalOffeneBots(p);
  eq(offen.join(","), "p0-0");
  const botsMatch = { id: "p0-0", a: bots[0], b: bots[1], sieger: null, ergebnis: null, spielId: null };
  eq(!!L.pokalMatchBereit(botsMatch), true);
  // Mensch-Paarung wird nicht simuliert
  eq(L.pokalBotMatch(p, "p0-1", rng416(1)), null);
  const res = L.pokalBotMatch(p, "p0-0", rng416(77));
  eq(!!res, true);
  const mm = L.pokalMatch(res.pokal, "p0-0");
  eq(mm.sieger === bots[0] || mm.sieger === bots[1], true);
  eq(Math.max(mm.legsA, mm.legsB), 1);
  eq(mm.ergebnis.quelle, "simulation");
  eq(mm.ergebnis.a.schnitt > 0, true);
  eq(mm.ergebnis.a.legs + mm.ergebnis.b.legs, 1);
  eq(L.pokalMatch(res.pokal, "p1-0").a, mm.sieger);
  eq(L.pokalOffeneBots(res.pokal).length, 0);
  eq(L.pokalBotMatch(p, "fehlt", rng416(1)), null);
  // Best of 3 mit zwei Bots: Sieger braucht 2 Legs
  let p3 = L.pokalErstellen({ name: "Bot-Cup 3", groesse: 4, bestOf: 3, teilnehmer: ["Anna", bots[0], bots[1], "Ben"], rng: rng416(2) });
  p3 = L.klon(p3);
  p3.matches[0].a = bots[0]; p3.matches[0].b = bots[1]; p3.matches[1].a = "Anna"; p3.matches[1].b = "Ben";
  const res3 = L.pokalBotMatch(p3, "p0-0", rng416(5));
  const m3 = L.pokalMatch(res3.pokal, "p0-0");
  eq(Math.max(m3.legsA, m3.legsB), 2);
  eq(Math.min(m3.legsA, m3.legsB) < 2, true);
});

test("4.16 K.o.-Turnier: Ergebnis aus gespieltem x01-Spiel, beste Zahlen", function () {
  const bots = L.botReihe().slice(0, 2).map(function (b) { return b.name; });
  let p = L.pokalErstellen({ name: "Spiel-Cup", groesse: 4, bestOf: 1, teilnehmer: ["Anna", bots[0], "Ben", bots[1]], rng: rng416(4) });
  p = L.klon(p);
  p.matches[0].a = "Anna"; p.matches[0].b = bots[0]; p.matches[1].a = "Ben"; p.matches[1].b = bots[1];
  const spiel = L.pokalMatchSpiel(p, "p0-0");
  eq(spiel.modus, "x01"); eq(spiel.einstellungen.start, 501); eq(spiel.einstellungen.doubleOut, true); eq(spiel.einstellungen.doubleIn, false);
  eq(spiel.einstellungen.legs, 1); eq(spiel.spieler[0].name, "Anna"); eq(spiel.spieler[0].bot, false);
  eq(spiel.spieler[1].name, bots[0]); eq(spiel.spieler[1].bot, true);
  eq(L.pokalMatchSpiel(p, "p1-0"), null);
  // Spielergebnis von Hand setzen: Anna gewinnt 1:0 mit 3 Darts, 140 Punkte, 180er, Finish 40
  spiel.sieger = 0;
  spiel.spieler[0].legs = 1;
  spiel.spieler[1].legs = 0;
  spiel.spieler[0].stats = { darts: 3, punkte: 140, genau180: 1, hoechstesFinish: 40 };
  spiel.spieler[1].stats = { darts: 6, punkte: 180, genau180: 0, hoechstesFinish: 0 };
  spiel.beendet = "2026-12-27T20:15:00.000Z";
  // Falsche Paarung / offenes Spiel / falscher Modus
  const fremd = L.klon(spiel); fremd.spieler[0].name = "Clara";
  eq(L.pokalAusSpiel(p, "p0-0", fremd), null);
  eq(L.pokalAusSpiel(p, "p0-0", { modus: "cricket", spieler: spiel.spieler, sieger: 0 }), null);
  const offen = L.klon(spiel); offen.sieger = null;
  eq(L.pokalAusSpiel(p, "p0-0", offen), null);
  const p2 = L.pokalAusSpiel(p, "p0-0", spiel);
  const mm = L.pokalMatch(p2, "p0-0");
  eq(mm.sieger, "Anna"); eq(mm.legsA, 1); eq(mm.legsB, 0);
  eq(mm.ergebnis.a.schnitt, 140); eq(mm.ergebnis.a.genau180, 1); eq(mm.ergebnis.a.hoechstesFinish, 40);
  eq(mm.ergebnis.b.schnitt, 90); eq(mm.ergebnis.b.genau180, 0);
  eq(mm.ergebnis.quelle, "spiel"); eq(mm.ergebnis.spielId, spiel.id || null);
  eq(mm.ergebnis.beendet, "2026-12-27T20:15:00.000Z");
  eq(L.pokalMatch(p2, "p1-0").a, "Anna");
  // beste Zahlen: Schnitt 140 (Anna), 180er Anna, Finish Anna, meiste Legs Anna
  let beste = L.pokalBeste(p2);
  eq(beste.schnitt.name, "Anna"); eq(beste.schnitt.wert, 140);
  eq(beste.max180.name, "Anna"); eq(beste.max180.wert, 1);
  eq(beste.finish.name, "Anna"); eq(beste.finish.wert, 40);
  eq(beste.legs.name, "Anna"); eq(beste.legs.wert, 1);
  // zweite Partie: Ben gewinnt 1:0 mit besserem Schnitt
  let sp2 = L.pokalMatchSpiel(p2, "p0-1");
  sp2.sieger = 0; sp2.spieler[0].legs = 1; sp2.spieler[1].legs = 0;
  sp2.spieler[0].stats = { darts: 9, punkte: 501, genau180: 3, hoechstesFinish: 121 };
  sp2.spieler[1].stats = { darts: 9, punkte: 300, genau180: 1, hoechstesFinish: 60 };
  const p3 = L.pokalAusSpiel(p2, "p0-1", sp2);
  beste = L.pokalBeste(p3);
  eq(beste.schnitt.name, "Ben"); eq(Math.round(beste.schnitt.wert), 167);
  eq(beste.max180.name, "Ben"); eq(beste.max180.wert, 3);
  eq(beste.finish.name, "Ben"); eq(beste.finish.wert, 121);
  eq(beste.legs.wert, 1);
  // leeres Turnier
  const leer = L.pokalBeste({ matches: [] });
  eq(leer.schnitt, null); eq(leer.max180, null); eq(leer.finish, null); eq(leer.legs, null);
  // Spiel merken / Abbrechen
  let q = L.pokalSpielMerken(p, "p0-0", "sp-123");
  eq(L.pokalMatch(q, "p0-0").spielId, "sp-123");
  eq(L.pokalMatch(p, "p0-0").spielId, null);
  const mSpiel = L.pokalMatch(q, "p0-0");
  eq(mSpiel.spielId, "sp-123");
  eq(L.pokalSpielMerken(p2, "p0-0", "x"), null);
});

test("4.16 K.o.-Turnier: Normalisierung, Speichern-Grenze, kompletter Ablauf", function () {
  const bots = L.proBots().slice(0, 2).map(function (b) { return b.name; });
  let p = L.pokalErstellen({ name: "Abend", groesse: 4, bestOf: 1, teilnehmer: ["Anna", bots[0], bots[1], "Ben"], rng: rng416(8) });
  p = L.klon(p);
  p.matches[0].a = bots[0]; p.matches[0].b = bots[1];
  p.matches[1].a = "Anna"; p.matches[1].b = "Ben";
  const r1 = L.pokalBotMatch(p, "p0-0", rng416(10));
  p = L.pokalErgebnis(r1.pokal, "p0-1", { a: { legs: 1, schnitt: 66.6, genau180: 2, hoechstesFinish: 32 }, b: { legs: 0, schnitt: 50.1 } });
  const fin = L.pokalMatch(p, "p1-0");
  p = L.pokalErgebnis(p, "p1-0", { a: { legs: 1, schnitt: 72.5, genau180: 1, hoechstesFinish: 64 }, b: { legs: 0, schnitt: 49.9 } });
  p = L.klon(p); p.gespeichert = true;
  eq(p.fertig, true); eq(!!p.sieger, true);
  // Normalisierung hält Ergebnis, Sieger und gespeichert
  const norm = L.normalisierePokale([p, null, "x", {}, { groesse: 4, teilnehmer: ["A"] }]);
  eq(norm.length, 1);
  const n = norm[0];
  eq(n.id, p.id); eq(n.name, "Abend"); eq(n.gespeichert, true); eq(n.fertig, true); eq(n.sieger, p.sieger);
  eq(n.matches.length, 3);
  n.matches.forEach(function (m, i) {
    eq(m.sieger, p.matches[i].sieger); eq(m.legsA, p.matches[i].legsA); eq(m.legsB, p.matches[i].legsB);
    eq(m.a, p.matches[i].a); eq(m.b, p.matches[i].b);
  });
  eq(n.beendet, p.beendet);
  eq(L.pokalFortschritt(n).offen, 0);
  eq(L.pokalTeilnehmer(n, bots[0]).bot, true);
  // Unfertiges Turnier: Sieger stehen weiter, offene Partie bleibt offen
  let halb = L.klon(p); halb.gespeichert = false; halb.fertig = false; halb.sieger = null; halb.beendet = null;
  halb.matches[2] = { id: "p1-0", runde: 1, position: 0, a: halb.matches[2].a, b: halb.matches[2].b, legsA: 0, legsB: 0, sieger: null, ergebnis: null, spielId: null };
  const normH = L.normalisierePokale([halb])[0];
  eq(normH.fertig, false); eq(normH.sieger, null); eq(normH.gespeichert, false);
  eq(normH.matches[0].sieger, halb.matches[0].sieger);
  eq(L.pokalMatch(normH, "p1-0").a, halb.matches[0].sieger);
  eq(L.pokalMatch(normH, "p1-0").b, halb.matches[1].sieger);
  // Manipulierte Daten: falscher Sieger/Ergebnis wird verworfen
  const kaputt = L.klon(p);
  kaputt.matches[0].sieger = "Ben"; kaputt.matches[0].ergebnis.a = { legs: 99, schnitt: 500 };
  kaputt.matches[0].ergebnis.b = { legs: 0 };
  kaputt.matches[1].ergebnis = "quatsch";
  const normK = L.normalisierePokale([kaputt])[0];
  eq(normK.matches[0].sieger, null); eq(normK.matches[1].sieger, null);
  // Obergrenze 20
  const viele = [];
  for (let i = 0; i < 25; i++) { const x = L.klon(p); x.id = "pk" + i; viele.push(x); }
  const normV = L.normalisierePokale(viele);
  eq(normV.length, L.POKAL_ANZAHL_MAX);
  eq(normV[0].id, "pk5"); eq(normV[19].id, "pk24");
  // Doppelte IDs werden ersetzt
  const doppelt = L.normalisierePokale([p, L.klon(p)]);
  eq(doppelt.length, 2); eq(doppelt[0].id !== doppelt[1].id, true);
});

/* ---------- Runde 4.19: Free/Pro, Avatare, Coach-Auffüllung, Export ---------- */

test("4.19 Free/Pro: nur Luke Littler ist als Pro-Bot frei, die übrigen Profis brauchen Pro", function () {
  eq(L.PRO_FREIER_BOT, "Luke Littler");
  eq(L.proBots().length, 12);
  eq(L.proBots().filter(function (b) { return b.name === L.PRO_FREIER_BOT; }).length, 1);
  eq(L.botGesperrt("Luke Littler", false), false);
  eq(L.botGesperrt("Luke Humphries", false), true);
  eq(L.botGesperrt("Luke Humphries", true), false);
  eq(L.botGesperrt("Milo Mücke", false), false);
  eq(L.botReihe().every(function (b) { return L.botGesperrt(b.name, false) === false; }), true);
});

test("4.19 Avatare: jeder Bot und der Coach hat eine eigene lokale SVG-Datei", function () {
  const fs = require("fs");
  const path = require("path");
  const ordner = path.join(__dirname, "web/avatars");
  const dateien = fs.readdirSync(ordner).filter(function (f) { return f.endsWith(".svg"); });
  L.setzeEigeneBots([{ id: "e1", name: "Mein Bot", avg: 60 }]);
  const namen = L.botReihe().map(function (b) { return b.name; }).concat(L.proBots().map(function (b) { return b.name; })).concat(["Bot Leicht", "Bot Mittel", "Bot Stark", "Mein Bot"]);
  const pfade = namen.map(function (n) { return L.botAvatar(n); });
  pfade.forEach(function (p, i) {
    assert.ok(p.indexOf("avatars/") === 0, "Avatar-Pfad lokal: " + namen[i] + " → " + p);
    const datei = path.join(__dirname, "web", p);
    assert.ok(fs.existsSync(datei), "Avatar-Datei fehlt: " + p);
    const svg = fs.readFileSync(datei, "utf8");
    assert.ok(svg.indexOf("<svg") >= 0 && svg.indexOf("</svg>") > 0, "gültiges SVG: " + p);
    const ohneNs = svg.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "");
    assert.strictEqual(/https?:\/\//.test(ohneNs), false, "keine externen Links: " + p);
    assert.strictEqual(/<script|<image|xlink:href|href=/i.test(svg), false, "kein Script oder eingebettetes Bild: " + p);
  });
  eq(new Set(pfade).size, namen.length, "jeder Bot hat eine eigene Figur");
  eq(L.coachAvatar(), "avatars/coach.svg");
  assert.ok(fs.existsSync(path.join(__dirname, "web", L.coachAvatar())));
  eq(dateien.length, 29);
  eq(L.botAvatar("Bot Mittel 3"), "avatars/bot-mittel.svg");
  eq(L.botAvatar("Unbekannt"), "");
  L.setzeEigeneBots([]);
});

test("4.19 Eigene Bots: bauen, Grenzen, Normalisieren, ohne Pro gesperrt", function () {
  L.setzeEigeneBots([]);
  const r = L.eigeneBotBauen("Mein Trainingsbot", 62.5, []);
  eq(r.ok, true);
  eq(r.bot.avg, 62.5);
  eq(L.eigeneBotBauen("A", 60, []).ok, false);
  eq(L.eigeneBotBauen("Milo Mücke", 60, []).ok, false);
  eq(L.eigeneBotBauen("Zu stark", 121, []).ok, false);
  eq(L.eigeneBotBauen("Zu schwach", 29, []).ok, false);
  eq(L.eigeneBotBauen("Komma", "60,5", []).bot.avg, 60.5);
  eq(L.eigeneBotBauen("Luke Littler", 60, []).ok, false);
  const norm = L.normalisiereEigeneBots([{ name: "Mein Bot", avg: 200 }, { name: "Mein Bot", avg: 40 }, { name: "Zweiter", avg: "x" }, null]);
  eq(norm.length, 2);
  eq(norm[0].avg, 120);
  eq(norm[1].avg, 60);
  L.setzeEigeneBots(norm);
  eq(L.istEigenerBot("Mein Bot"), true);
  eq(L.botInfo("Mein Bot").eigene, true);
  eq(L.botGesperrt("Mein Bot", false), true);
  eq(L.botGesperrt("Mein Bot", true), false);
  eq(L.botAvatar("Mein Bot"), "avatars/eigener-bot.svg");
  assert.ok(L.eigeneBotDaten(90).elo > L.eigeneBotDaten(50).elo, "höherer Average ist stärker");
  L.setzeEigeneBots([]);
  eq(L.istEigenerBot("Mein Bot"), false);
});

test("4.19 Coach: wöchentliche Auffüllung, voll passiert nichts, Pro umgeht das Limit", function () {
  const leer = L.normalisiereCoach(null);
  eq(leer.frei.verbraucht && typeof leer.frei.verbraucht === "object", true);
  eq(L.coachFreiStand(leer).verfuegbar, 5);
  eq(L.coachFreiStand(leer).voll, true);
  const voll = L.coachAuffuellen(leer, "2027-01-01T00:00:00.000Z");
  eq(voll.aufgefuellt, 0);
  eq(voll.geaendert, false);
  eq(L.coachFreiStand(voll.coach).naechste, null);
  // Alle fünf freien Lektionen verbrauchen
  let c = leer;
  L.COACH_FREI_IDS.forEach(function (id) {
    const r = L.coachVerbrauchen(c, id, "2026-12-01T10:00:00.000Z", false);
    eq(r.verbraucht, true, "Verbrauch " + id);
    c = r.coach;
  });
  const stand = L.coachFreiStand(c);
  eq(stand.verfuegbar, 0);
  eq(stand.naechste, "2026-12-08T10:00:00.000Z");
  // Vor Ablauf passiert nichts
  eq(L.coachAuffuellen(c, "2026-12-07T10:00:00.000Z").aufgefuellt, 0);
  // Genau eine Woche später kommt genau eine Lektion zurück
  const r1 = L.coachAuffuellen(c, "2026-12-08T10:00:00.000Z");
  eq(r1.aufgefuellt, 1);
  eq(r1.lektionId, "g-stand");
  eq(r1.coach.frei.letzteAuffuellung, "2026-12-08T10:00:00.000Z");
  const s1 = L.coachFreiStand(r1.coach);
  eq(s1.verfuegbar, 1);
  eq(s1.naechste, "2026-12-15T10:00:00.000Z");
  // Auch nach drei Wochen kommt pro Aufruf nur eine Lektion
  const r2 = L.coachAuffuellen(r1.coach, "2026-12-29T10:00:00.000Z");
  eq(r2.aufgefuellt, 1);
  eq(L.coachFreiStand(r2.coach).verfuegbar, 2);
  // Pro verbraucht keine Lektion
  eq(L.coachVerbrauchen(leer, "g-stand", "2026-12-01T10:00:00.000Z", true).verbraucht, false);
  // Offen/gesperrt: verbrauchte freie gesperrt, Pro öffnet auch Verbrauchtes und Pro-Lektionen
  const l = L.COACH_LEKTIONEN.find(function (x) { return x.id === "g-stand"; });
  const proL = L.COACH_LEKTIONEN.find(function (x) { return x.pro; });
  const c1 = L.coachVerbrauchen(leer, "g-stand", "2026-12-01T10:00:00.000Z", false).coach;
  eq(L.coachLektionOffen(l, false, c1), false);
  eq(L.coachLektionOffen(l, true, c1), true);
  eq(L.coachLektionOffen(l, false, leer), true);
  eq(L.coachLektionOffen(proL, false, leer), false);
  eq(L.coachLektionOffen(proL, true, leer), true);
});

test("4.19 Du gegen Littler, CSV- und PDF-Export", function () {
  const basis = require("./designs/_daten.json").basis;
  const v = L.duGegenLittler(basis.verlauf, "Anna");
  eq(v.gegner, "Luke Littler");
  eq(v.verfuegbar, true);
  eq(v.werte.length, 4);
  eq(v.werte[0].key, "average");
  eq(v.werte[0].littler, 101.04);
  eq(v.werte[1].littler, 43.9);
  eq(v.werte[2].littler, 0.445);
  assert.ok(v.werte[0].du > 0, "eigener Average im Vergleich");
  const leer = L.duGegenLittler(basis.verlauf, "Niemand");
  eq(leer.verfuegbar, false);
  eq(leer.werte[0].du, null);
  const csv = L.exportCsv(basis.verlauf, { spieler: "Anna" });
  eq(csv.charCodeAt(0), 0xFEFF);
  assert.ok(csv.indexOf("Datum;Modus;Spieler;Gegner;Ergebnis;Legs;3-Dart-Average;Checkout-Quote;180er") >= 0);
  assert.ok(csv.indexOf(";Anna;") >= 0);
  eq(csv.indexOf(";Milo Mücke;"), -1);
  eq(csv.split("\r\n").length > 3, true);
  const alle = L.exportCsv(basis.verlauf, {});
  assert.ok(alle.indexOf(";Anna;") >= 0, "ohne Filter ist Anna dabei");
  assert.ok(alle.split("\r\n").length >= csv.split("\r\n").length, "ohne Filter sind mindestens so viele Zeilen dabei");
  eq(alle.indexOf(";Milo Mücke;"), -1, "Bots stehen nicht als Spieler in der CSV");
  const pdf = L.exportPdf(basis.verlauf, { spieler: "Anna" });
  eq(pdf.indexOf("%PDF-1.4"), 0);
  assert.ok(pdf.indexOf("%%EOF") > 0);
  eq(/[^\x00-\x7F]/.test(pdf), false, "PDF ist reines ASCII");
  assert.ok(pdf.indexOf("Anna") >= 0);
  assert.ok(pdf.indexOf("Checkout-Quote") >= 0);
  const m = /startxref\n(\d+)/.exec(pdf);
  eq(pdf.slice(Number(m[1]), Number(m[1]) + 4), "xref");
  const pdf2 = L.exportPdf([], { spieler: "Jörg (Test)\\Weg" });
  eq(/[^\x00-\x7F]/.test(pdf2), false);
  assert.ok(pdf2.indexOf("Joerg \\(Test\\)\\\\Weg") >= 0, "Sonderzeichen escaped");
});

test("4.19 Wrapped Pro: Monats-Chart und Littler-Vergleich nur mit Pro", function () {
  const basis = require("./designs/_daten.json").basis;
  const r = L.jahresrueckblick(basis.verlauf, basis.aktivitaet, 2026);
  eq(Array.isArray(r.monate), true);
  eq(r.monate.length, 12);
  eq(r.monate[10].name, "November");
  const frei = L.wrappedFolien(r, "de");
  eq(frei.every(function (f) { return f.key !== "chart" && f.key !== "vergleich"; }), true);
  assert.ok(frei.length <= 9);
  const opt = { pro: true, vergleich: L.duGegenLittler(basis.verlauf, "Anna") };
  const pro = L.wrappedFolien(r, "de", opt);
  const keys = pro.map(function (f) { return f.key; });
  assert.ok(keys.indexOf("chart") >= 0);
  assert.ok(keys.indexOf("vergleich") >= 0);
  assert.ok(pro.length <= 12);
  const chart = pro.find(function (f) { return f.key === "chart"; });
  assert.ok(chart.chart.length >= 1);
  eq(chart.chart.every(function (m) { return m.spiele > 0 || m.average != null; }), true);
  eq(pro.find(function (f) { return f.key === "vergleich"; }).vergleich.length, 4);
  eq(L.wrappedFolien(r, "en", opt).find(function (f) { return f.key === "vergleich"; }).label, "YOU VS LITTLER");
  eq(L.wrappedFolien(r, "de", { pro: false, vergleich: opt.vergleich }).every(function (f) { return f.key !== "chart" && f.key !== "vergleich"; }), true);
});

/* ---------- Runde 4.21: Weiterspielen nach dem Spielgewinn ---------- */

test("Weiterspielen: nächster Leg mit Startscore, Legs, Statistik und Average über alle Legs", function () {
  let spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 60, doubleOut: true, legs: 2 });
  // Leg 1: Anna checkt mit 2 Darts (60 -> 0), Leg 2 beginnt Ben
  spiel = L.wurf(spiel, { segment: 20, mult: 1 }).spiel;
  spiel = L.wurf(spiel, { segment: 20, mult: 2 }).spiel;
  eq(spiel.leg, 2);
  eq(spiel.sieger, null);
  eq(spiel.aktiv, 1);
  // Leg 2: Ben checkt mit 2 Darts, Leg 3 beginnt Anna
  spiel = L.wurf(spiel, { segment: 20, mult: 1 }).spiel;
  spiel = L.wurf(spiel, { segment: 20, mult: 2 }).spiel;
  eq(spiel.leg, 3);
  eq(spiel.aktiv, 0);
  // Leg 3: Anna gewinnt das Spiel 2:1
  spiel = L.wurf(spiel, { segment: 20, mult: 1 }).spiel;
  spiel = L.wurf(spiel, { segment: 20, mult: 2 }).spiel;
  eq(spiel.sieger, 0);
  eq(spiel.spieler[0].legs, 2);
  eq(spiel.einstellungen.legs, 2);
  eq(spiel.spieler[0].stats.darts, 4);
  eq(spiel.spieler[0].stats.punkte, 120);
  eq(spiel.spieler[0].stats.checkouts, 2);
  const vorher = L.klon(spiel);
  const neu = L.weiterSpielen(spiel);
  // Das Ausgangsspiel bleibt unverändert
  eq(spiel.sieger, 0);
  eq(spiel.leg, 3);
  // Nächster Leg: gleiche Spieler und Einstellungen, Ziel wächst auf 3
  eq(neu.sieger, null);
  eq(neu.beendet, null);
  eq(neu.leg, 4);
  eq(neu.einstellungen.legs, 3);
  eq(neu.legsBasis, 2);
  eq(neu.modus, "x01");
  eq(neu.einstellungen.start, 60);
  eq(neu.einstellungen.doubleOut, true);
  eq(neu.spieler.length, 2);
  eq(neu.spieler[0].name, "Anna");
  eq(neu.spieler[1].name, "Ben");
  // Restscore zurück auf Start, Starter ist der Spieler nach dem Gewinner
  eq(neu.spieler[0].punkte, 60);
  eq(neu.spieler[1].punkte, 60);
  eq(neu.aktiv, 1);
  eq(neu.aufnahmeStart.punkte, 60);
  eq(neu.spieler[0].legs, 2);
  eq(neu.spieler[1].legs, 1);
  eq(neu.hinweis.art, "leg");
  eq(neu.hinweis.gewinner, 0);
  eq(neu.hinweis.leg, 3);
  eq(neu.aufnahme.length, 0);
  // Statistik und Average laufen über alle Legs weiter, Leg-Verlauf bekommt den neuen Leg
  eq(neu.spieler[0].stats.darts, 4);
  eq(neu.spieler[0].stats.punkte, 120);
  eq(neu.spieler[0].stats.checkouts, 2);
  eq(neu.spieler[1].stats.darts, 2);
  eq(neu.spieler[1].stats.punkte, 60);
  eq(neu.legVerlauf.length, 3);
  eq(neu.legVerlauf[2].gewinner, "Anna");
  eq(neu.legVerlauf[2].spieler[0].darts, 2);
  eq(neu.legBasis[0].darts, 4);
  // Leg 4: Ben gleicht aus, Leg 5: Anna gewinnt das Spiel bei Ziel 3
  let s = L.wurf(neu, { segment: 20, mult: 1 }).spiel;
  s = L.wurf(s, { segment: 20, mult: 2 }).spiel;
  eq(s.sieger, null);
  eq(s.leg, 5);
  eq(s.aktiv, 0);
  eq(s.spieler[0].legs, 2);
  eq(s.spieler[1].legs, 2);
  s = L.wurf(s, { segment: 20, mult: 1 }).spiel;
  s = L.wurf(s, { segment: 20, mult: 2 }).spiel;
  eq(s.sieger, 0);
  eq(s.spieler[0].legs, 3);
  eq(s.spieler[1].legs, 2);
  eq(s.spieler[0].stats.darts, 6);
  eq(s.spieler[0].stats.punkte, 180);
  eq(s.spieler[0].stats.checkouts, 3);
  eq(s.spieler[1].stats.darts, 4);
  eq(s.spieler[1].stats.punkte, 120);
  eq(s.legVerlauf.length, 5);
  eq(s.einstellungen.legs, 3);
  eq(s.legsBasis, 2);
  eq(vorher.sieger, 0);
  eq(vorher.leg, 3);
});

test("Weiterspielen: Teams, Handicap und Rückstand behalten Startwerte und Rotation", function () {
  // Teams: 4 Spieler, Team A gewinnt Leg 1, weiter geht es mit Team B
  let team = L.neuesSpiel({ modus: "x01-teams", spieler: ["A1", "B1", "A2", "B2"], start: 40, doubleOut: true, legs: 1 });
  team = L.wurf(team, { segment: 20, mult: 2 }).spiel;
  eq(team.sieger, 0);
  eq(team.spieler[0].legs, 1);
  team = L.weiterSpielen(team);
  eq(team.sieger, null);
  eq(team.leg, 2);
  eq(team.einstellungen.legs, 2);
  eq(team.einstellungen.start, 40);
  eq(team.aktiv, 1);
  [0, 1, 2, 3].forEach(function (i) { eq(team.spieler[i].punkte, 40, "Team-Spieler " + i); });
  eq(team.spieler[0].legs, 1);
  team = L.wurf(team, { segment: 20, mult: 2 }).spiel;
  eq(team.sieger, null);
  eq(team.leg, 3);
  eq(team.aktiv, 2);
  eq(team.spieler[1].legs, 1);
  team = L.wurf(team, { segment: 20, mult: 2 }).spiel;
  eq(team.sieger, 2);
  eq(team.spieler[0].legs, 1);
  eq(team.spieler[2].legs, 1);
  eq(team.legsBasis, 1);
  team = L.weiterSpielen(team);
  eq(team.einstellungen.legs, 3);
  eq(team.legsBasis, 1);
  eq(team.leg, 4);
  eq(team.aktiv, 3);
  eq(team.spieler[0].legs, 1);
  eq(team.spieler[1].legs, 1);
  eq(team.spieler[2].legs, 1);
  // Handicap: Anna startet mit 40 statt 501, nach dem Gewinn steht sie wieder auf 40
  let hc = L.neuesSpiel({ modus: "x01", spieler: [{ name: "Anna", handicapStart: 40 }, { name: "Ben" }], start: 501, doubleOut: true, legs: 1 });
  eq(hc.spieler[0].punkte, 40);
  hc = L.wurf(hc, { segment: 20, mult: 2 }).spiel;
  eq(hc.sieger, 0);
  hc = L.weiterSpielen(hc);
  eq(hc.sieger, null);
  eq(hc.leg, 2);
  eq(hc.einstellungen.legs, 2);
  eq(hc.aktiv, 1);
  eq(hc.spieler[0].punkte, 40);
  eq(hc.spieler[1].punkte, 501);
  eq(hc.spieler[0].handicapStart, 40);
  eq(hc.aufnahmeStart.punkte, 501);
});

test("Weiterspielen: Cricket startet ohne Marks und Punkte in den nächsten Leg", function () {
  let spiel = L.neuesSpiel({ modus: "cricket", spieler: ["Anna", "Ben"], legs: 1 });
  ["15", "16", "17", "18", "19", "20"].forEach(function (k) { spiel.spieler[0].marks[k] = 3; });
  spiel.spieler[0].marks["25"] = 2;
  spiel.spieler[0].punkte = 40;
  spiel = L.wurf(spiel, { segment: 25, mult: 1 }).spiel;
  eq(spiel.sieger, 0);
  eq(spiel.spieler[0].legs, 1);
  const weiter = L.weiterSpielen(spiel);
  eq(weiter.sieger, null);
  eq(weiter.leg, 2);
  eq(weiter.einstellungen.legs, 2);
  eq(weiter.aktiv, 1);
  eq(weiter.spieler[0].legs, 1);
  eq(weiter.spieler[0].punkte, 0);
  eq(weiter.spieler[0].marks["20"], 0);
  eq(weiter.spieler[0].marks["25"], 0);
  eq(weiter.spieler[1].marks["20"], 0);
  eq(weiter.spieler[0].stats.darts, 1);
  eq(weiter.aufnahme.length, 0);
});

test("Weiterspielen: ohne Spielgewinn keine Änderung, Best of 5 wächst auf Ziel 4", function () {
  const frisch = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 501, legs: 3 });
  eq(L.weiterSpielen(frisch), frisch);
  let spiel = L.neuesSpiel({ modus: "x01", spieler: ["Anna", "Ben"], start: 40, doubleOut: true, legs: 3 });
  for (let i = 0; i < 5; i++) {
    spiel = L.wurf(spiel, { segment: 20, mult: 2 }).spiel;
    if (i < 4) eq(spiel.sieger, null, "Leg " + (i + 1));
  }
  eq(spiel.sieger, 0);
  eq(spiel.spieler[0].legs, 3);
  eq(spiel.spieler[1].legs, 2);
  eq(spiel.einstellungen.legs, 3);
  const neu = L.weiterSpielen(spiel);
  eq(neu.einstellungen.legs, 4);
  eq(neu.legsBasis, 3);
  eq(neu.leg, 6);
  eq(neu.aktiv, 1);
  eq(neu.spieler[0].punkte, 40);
  eq(neu.spieler[1].punkte, 40);
  eq(neu.spieler[0].legs, 3);
  eq(neu.spieler[1].legs, 2);
  eq(neu.spieler[0].stats.darts, 3);
  eq(neu.spieler[1].stats.darts, 2);
  // Bei Ziel 4: Ben gewinnt Leg 6, Anna gewinnt Leg 7 und damit das Spiel
  let s = L.wurf(neu, { segment: 20, mult: 2 }).spiel;
  eq(s.sieger, null);
  eq(s.leg, 7);
  eq(s.spieler[1].legs, 3);
  s = L.wurf(s, { segment: 20, mult: 2 }).spiel;
  eq(s.sieger, 0);
  eq(s.spieler[0].legs, 4);
  eq(s.spieler[0].stats.darts, 4);
  eq(s.spieler[0].stats.punkte, 160);
  eq(s.legVerlauf.length, 7);
});

/* ---------- Runde 4.22: Wurf-Analyse ---------- */

/* Baut Pose-Frames (33 Punkte, normiert) aus einem Pixelpfad des rechten Handgelenks.
   Bild 640x480, 25 fps. opt.sicht = Sichtbarkeit der Messpunkte, opt.beugung = 0 gerade, 0.6 stark gebeugt. */
function wurfTestFrames(pfad, opt) {
  const o = opt || {};
  const B = 640, H = 480;
  const vis = o.sicht == null ? 0.95 : o.sicht;
  const beugung = o.beugung || 0;
  const messPunkte = [0, 11, 12, 14, 16];
  const basis = [];
  for (let i = 0; i < 33; i++) basis.push([300, 300]);
  basis[0] = [290, 140];
  basis[11] = [250, 200]; basis[12] = [330, 200];
  basis[23] = [260, 300]; basis[24] = [320, 300];
  basis[25] = [265, 400]; basis[26] = [315, 400];
  basis[27] = [265, 465]; basis[28] = [315, 465];
  basis[13] = [235, 265]; basis[15] = [225, 330];
  return pfad.map(function (p, k) {
    const sx = basis[12][0], sy = basis[12][1];
    const dx = p[0] - sx, dy = p[1] - sy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const b = beugung * len * 0.5;
    const punkte = basis.map(function (q, i) {
      const v = (o.alle || messPunkte.indexOf(i) >= 0) ? vis : 0.95;
      return [q[0] / B, q[1] / H, v];
    });
    punkte[14] = [(sx + dx * 0.5 + nx * b) / B, (sy + dy * 0.5 + ny * b) / H, vis];
    punkte[16] = [p[0] / B, p[1] / H, vis];
    return { t: k * 40, punkte: punkte };
  });
}

/* Sauberer Wurf: Ausholen unten, ein Zug nach oben bis ueber Augenhöhe, Nachschwingen nach vorn. */
const WURF_GUT = [[350, 420], [385, 450], [400, 430], [408, 390], [402, 330], [390, 270], [378, 210], [370, 150], [382, 105], [405, 130], [432, 168], [455, 212], [478, 255], [492, 295]];
/* Schlechter Wurf: Wellen im Pfad, nur bis unter die Schulter, gebeugter Ellbogen, kaum Nachschwingen. */
const WURF_SCHLECHT = [[350, 420], [385, 450], [460, 430], [480, 410], [440, 390], [380, 370], [350, 350], [380, 330], [440, 310], [480, 290], [440, 270], [380, 250], [390, 230], [388, 242], [386, 254]];
const WURF_OPTS = { breite: 640, hoehe: 480 };

test("Wurf-Analyse: sauberer Wurf wird erkannt", function () {
  const r = L.wurfAuswerten(wurfTestFrames(WURF_GUT), WURF_OPTS);
  eq(r.ok, true, "ok");
  eq(r.grund, "");
  eq(r.sicher, true, "sicher");
  eq(r.wurfhand, "rechts");
  assert.ok(r.sichtbarkeit > 0.9, "Sichtbarkeit " + r.sichtbarkeit);
  eq(r.knicke, 0);
  eq(r.gleichmaessig, 1);
  eq(r.releaseHoehe, "ueberAuge");
  assert.ok(r.ellbogen > 170, "Ellbogen " + r.ellbogen);
  assert.ok(r.laengeSb > 3, "Pfadlänge " + r.laengeSb);
  assert.ok(r.umweg < 1.1, "Umweg " + r.umweg);
  assert.ok(r.tempoAnteil >= 0.65, "Tempoanteil " + r.tempoAnteil);
  assert.ok(r.nachschwingen > 0.5, "Nachschwingen " + r.nachschwingen);
  eq(r.releaseT, 320);
  eq(r.dauerMs, 280);
  assert.ok(r.pfad.length >= 8 && r.skelett.length === 33, "Pfad und Skelett");
  assert.ok(r.tipps.length >= 4, "Tipps " + r.tipps.length);
  const gleich = r.tipps.filter(function (x) { return x.bereich === "gleichmaessig"; })[0];
  eq(gleich.gut, true);
  eq(r.tipps.filter(function (x) { return !x.gut; }).length, 0, "keine Warnung beim sauberen Wurf");
});

test("Wurf-Analyse: Zickzack, gebeugter Arm, tiefer Release und fehlendes Nachschwingen geben Tipps", function () {
  const r = L.wurfAuswerten(wurfTestFrames(WURF_SCHLECHT, { beugung: 0.6 }), WURF_OPTS);
  eq(r.ok, true);
  eq(r.sicher, true);
  assert.ok(r.knicke >= 3, "Knicke " + r.knicke);
  assert.ok(r.gleichmaessig < 0.6, "Gleichmäßigkeit " + r.gleichmaessig);
  eq(r.releaseHoehe, "unterSchulter");
  assert.ok(r.ellbogen < 140, "Ellbogen " + r.ellbogen);
  function note(bereich) {
    return r.tipps.filter(function (x) { return x.bereich === bereich && !x.gut; })[0];
  }
  assert.ok(note("gleichmaessig"), "Tipp Gleichmäßigkeit");
  assert.ok(note("handgelenk"), "Tipp Handgelenk");
  assert.ok(note("arm"), "Tipp Armhaltung");
  assert.ok(note("vorne"), "Tipp Nach vorne");
  assert.ok(note("gleichmaessig").de.indexOf("Richtungswechsel") >= 0);
  assert.ok(note("arm").de.indexOf("gebeugt") >= 0);
  assert.ok(note("vorne").de.indexOf("Nach dem Release") >= 0);
  assert.ok(r.tipps.some(function (x) { return x.bereich === "handgelenk" && !x.gut && x.de.indexOf("unter die Schulter") >= 0; }), "Release unter Schulter");
  assert.ok(r.tipps.some(function (x) { return x.bereich === "handgelenk" && !x.gut && x.de.indexOf("wieder langsamer") >= 0; }), "Tempo vor Release");
});

test("Wurf-Analyse: unsichere Sichtbarkeit wird ehrlich gemeldet", function () {
  const r = L.wurfAuswerten(wurfTestFrames(WURF_GUT, { sicht: 0.36 }), WURF_OPTS);
  eq(r.ok, true);
  eq(r.sicher, false);
  assert.ok(r.sichtbarkeit < 0.75, "Sichtbarkeit " + r.sichtbarkeit);
  const hinweis = r.tipps.filter(function (x) { return x.bereich === "hinweis"; })[0];
  assert.ok(hinweis, "Unsicherheits-Hinweis fehlt");
  eq(hinweis.gut, false);
  assert.ok(hinweis.de.indexOf("unsicher") >= 0);
  assert.ok(hinweis.en.indexOf("uncertain") >= 0);
});

test("Wurf-Analyse: zu kurz, keine Pose und keine Bewegung werden unterschieden", function () {
  eq(L.wurfAuswerten([], WURF_OPTS).grund, "zu_kurz");
  eq(L.wurfAuswerten(wurfTestFrames(WURF_GUT).slice(0, 3), WURF_OPTS).grund, "zu_kurz");
  const blind = L.wurfAuswerten(wurfTestFrames(WURF_GUT, { sicht: 0.2, alle: true }), WURF_OPTS);
  eq(blind.ok, false);
  eq(blind.grund, "keine_pose");
  const ruhig = [];
  for (let i = 0; i < 12; i++) ruhig.push([350, 420]);
  const still = L.wurfAuswerten(wurfTestFrames(ruhig), WURF_OPTS);
  eq(still.ok, false);
  eq(still.grund, "keine_bewegung");
});

test("Wurf-Analyse: Vergleich findet Unterschiede und bestätigt gleiche Würfe", function () {
  const gut = L.wurfAuswerten(wurfTestFrames(WURF_GUT), WURF_OPTS);
  const schlecht = L.wurfAuswerten(wurfTestFrames(WURF_SCHLECHT, { beugung: 0.6 }), WURF_OPTS);
  const v = L.wurfVergleichen(schlecht, gut);
  eq(v.ok, true);
  assert.ok(v.tipps.length >= 4, "Vergleichstipps " + v.tipps.length);
  assert.ok(v.abstandSb > 0.5, "Abstand " + v.abstandSb);
  assert.ok(v.tipps.filter(function (x) { return !x.gut; }).length >= 3, "mehrere Unterschiede");
  assert.ok(v.tipps.filter(function (x) { return x.bereich === "gleichmaessig" && !x.gut; }).length === 1, "Richtungswechsel");
  assert.ok(v.tipps.filter(function (x) { return x.bereich === "arm" && !x.gut; }).length === 1, "Armhaltung");
  const lage = v.tipps.filter(function (x) { return x.bereich === "vorne" && x.de.indexOf("tiefer") >= 0; })[0];
  const sb = (gut.schulterBreite + schlecht.schulterBreite) / 2;
  const dy = (gut.releaseBild[1] - schlecht.releaseBild[1]) / sb;
  const erwartet = Math.abs(dy).toFixed(1).replace(".", ",") + " Schulterbreiten tiefer";
  assert.ok(lage, "Release-Lage im Vergleich fehlt");
  assert.ok(dy < -0.2 && lage.de.indexOf(erwartet) >= 0, "Release-Lage im Vergleich: " + erwartet + " in " + lage.de);
  assert.ok(lage.de.indexOf("Achte auf denselben Stand") >= 0, "Stand-Hinweis");
  const gleich = L.wurfVergleichen(gut, gut);
  eq(gleich.ok, true);
  eq(gleich.abstandSb, 0);
  eq(gleich.tipps.filter(function (x) { return !x.gut; }).length, 0, "gleiche Würfe ohne Warnung");
  eq(L.wurfVergleichen(schlecht, null).ok, false);
  eq(L.wurfVergleichen(schlecht, null).tipps.length, 0);
});

test("Wurf-Analyse: bester Wurf ist der gleichmäßigste", function () {
  const wuerfe = [
    { ok: true, gleichmaessig: 0.5 },
    { ok: false, gleichmaessig: 1 },
    { ok: true, gleichmaessig: 0.9 },
    { ok: true, gleichmaessig: 0.7 }
  ];
  eq(L.wurfBester(wuerfe), 2);
  eq(L.wurfBester([]), -1);
  eq(L.wurfBester([{ ok: true, gleichmaessig: 0.25 }, { ok: true, gleichmaessig: 0.75 }]), 1);
});

test("Wurf-Analyse: alle Tipps auf Deutsch und Englisch, ohne erfundene Werte", function () {
  const gut = L.wurfAuswerten(wurfTestFrames(WURF_GUT), WURF_OPTS);
  const schlecht = L.wurfAuswerten(wurfTestFrames(WURF_SCHLECHT, { beugung: 0.6 }), WURF_OPTS);
  const unsicher = L.wurfAuswerten(wurfTestFrames(WURF_GUT, { sicht: 0.36 }), WURF_OPTS);
  const alle = gut.tipps.concat(schlecht.tipps, unsicher.tipps, L.wurfVergleichen(schlecht, gut).tipps);
  assert.ok(alle.length >= 12, "Tippmenge " + alle.length);
  alle.forEach(function (x) {
    assert.ok(x.de && x.de.length > 20, "DE fehlt: " + JSON.stringify(x));
    assert.ok(x.en && x.en.length > 20, "EN fehlt: " + JSON.stringify(x));
    assert.ok(x.de !== x.en, "DE und EN identisch");
    assert.ok(!/(Handgelenk|Schulter|Pfad|Wurf|gleichm|Richtungswechsel|Nachschwing)/.test(x.en), "Deutsch im EN-Tipp: " + x.en);
    assert.ok(!/\b(the|and|your)\b/.test(x.de), "Englisch im DE-Tipp: " + x.de);
    assert.ok(!/—/.test(x.de + x.en), "Gedankenstrich im Tipp");
  });
  assert.ok(gut.tipps.some(function (x) { return x.bereich === "handgelenk" && x.gut && x.de.indexOf("Schulterbreiten pro Sekunde") >= 0; }), "Tempo-Tipp mit Schulterbreiten");
  assert.ok(gut.tipps.some(function (x) { return x.bereich === "vorne" && x.gut && x.de.indexOf("Schulterbreiten") >= 0; }), "Nachschwing-Tipp mit Schulterbreiten");
});

/* ---------- Runde 4.23: Rollende Ziffern (Odometer) ---------- */
test("Runde 4.23: Ziffern-Zerlegung rollt nur geänderte Ziffern in passender Richtung", function () {
  assert.equal(typeof L.rollZerlegen, "function");
  assert.ok(L.ROLL_DAUER_MS >= 300 && L.ROLL_DAUER_MS <= 450, "Roll-Dauer 300-450 ms: " + L.ROLL_DAUER_MS);
  // 501 -> 441: Hunderter und Zehner rollen, Einer bleibt stehen
  let r = L.rollZerlegen(501, 441);
  assert.equal(r.richtung, "runter");
  assert.equal(r.alt, "501");
  assert.equal(r.neu, "441");
  assert.deepEqual(r.ziffern, [
    { alt: "5", neu: "4", rollt: true },
    { alt: "0", neu: "4", rollt: true },
    { alt: "1", neu: "1", rollt: false }
  ]);
  // 180 -> 140: nur die mittlere Ziffer rollt
  r = L.rollZerlegen("180", "140");
  assert.equal(r.richtung, "runter");
  assert.deepEqual(r.ziffern.map(function (z) { return z.rollt; }), [false, true, false]);
  // 40 -> 100: neue führende Ziffer kommt dazu, Richtung hoch
  r = L.rollZerlegen(40, 100);
  assert.equal(r.richtung, "hoch");
  assert.deepEqual(r.ziffern, [
    { alt: null, neu: "1", rollt: true },
    { alt: "4", neu: "0", rollt: true },
    { alt: "0", neu: "0", rollt: false }
  ]);
  // 100 -> 99: Ziffer wird weniger, rechtsbündig; die alte Hunderterstelle rollt weg
  r = L.rollZerlegen(100, 99);
  assert.equal(r.richtung, "runter");
  assert.deepEqual(r.ziffern, [
    { alt: "1", neu: "", rollt: true },
    { alt: "0", neu: "9", rollt: true },
    { alt: "0", neu: "9", rollt: true }
  ]);
  // 40 -> 0: die alte Zehnerstelle rollt weg, der Einer bleibt stehen
  r = L.rollZerlegen(40, 0);
  assert.equal(r.richtung, "runter");
  assert.deepEqual(r.ziffern, [
    { alt: "4", neu: "", rollt: true },
    { alt: "0", neu: "0", rollt: false }
  ]);
  // 0 -> 40: neue Zehnerstelle rollt herein
  r = L.rollZerlegen("0", "40");
  assert.equal(r.richtung, "hoch");
  assert.deepEqual(r.ziffern, [
    { alt: null, neu: "4", rollt: true },
    { alt: "0", neu: "0", rollt: false }
  ]);
  // Gleiche Zahl, keine Zahl oder kaputte Werte: kein Roll
  assert.equal(L.rollZerlegen(180, 180), null);
  assert.equal(L.rollZerlegen("040", "40"), null);
  assert.equal(L.rollZerlegen(40, "✓"), null);
  assert.equal(L.rollZerlegen("✕", 40), null);
  assert.equal(L.rollZerlegen(null, 40), null);
  assert.equal(L.rollZerlegen(40, ""), null);
  // Lange Zahlen: nur die letzte Ziffer rollt
  r = L.rollZerlegen(123456789, 123456780);
  assert.equal(r.richtung, "runter");
  assert.equal(r.ziffern.length, 9);
  assert.deepEqual(r.ziffern.map(function (z) { return z.rollt; }), [false, false, false, false, false, false, false, false, true]);
});

if (fehler) {
  console.error("\n" + fehler + " Test(s) fehlgeschlagen, " + anzahl + " bestanden.");
  process.exit(1);
} else {
  console.log("\nAlle " + anzahl + " Tests bestanden.");
}
