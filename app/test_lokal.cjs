/* Selbsttest der Kamera-Auswertung in der Handy-App (JavaScript).
   Zeichnet ein synthetisches Board und prüft Felder, Kalibrierung und Erkennung. */
"use strict";

const assert = require("assert");
const { Vision, LiveTracker } = require("./web/lokal.js");

const S = 2.4;
const C = 450;

function px(x, y) {
  return [Math.round(C + x * S), Math.round(C - y * S)];
}

function neuesBild(w, h, rgb) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, j = 0; i < w * h; i++, j += 4) {
    data[j] = rgb[0]; data[j + 1] = rgb[1]; data[j + 2] = rgb[2]; data[j + 3] = 255;
  }
  return { width: w, height: h, data: data };
}

function setze(bild, x, y, rgb) {
  if (x < 0 || y < 0 || x >= bild.width || y >= bild.height) return;
  const j = (y * bild.width + x) * 4;
  bild.data[j] = rgb[0]; bild.data[j + 1] = rgb[1]; bild.data[j + 2] = rgb[2]; bild.data[j + 3] = 255;
}

function kreis(bild, cx, cy, r, rgb) {
  const r2 = r * r;
  const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(bild.width - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(bild.height - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      if (dx * dx + dy * dy <= r2) setze(bild, x, y, rgb);
    }
  }
}

function strecke(bild, x1, y1, x2, y2, breite, rgb) {
  const halb = breite / 2;
  const x0 = Math.max(0, Math.floor(Math.min(x1, x2) - halb - 1));
  const xE = Math.min(bild.width - 1, Math.ceil(Math.max(x1, x2) + halb + 1));
  const y0 = Math.max(0, Math.floor(Math.min(y1, y2) - halb - 1));
  const yE = Math.min(bild.height - 1, Math.ceil(Math.max(y1, y2) + halb + 1));
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  for (let y = y0; y <= yE; y++) {
    for (let x = x0; x <= xE; x++) {
      const t = Math.max(0, Math.min(1, ((x + 0.5 - x1) * dx + (y + 0.5 - y1) * dy) / len2));
      const nx = x1 + t * dx, ny = y1 + t * dy;
      if (Math.hypot(x + 0.5 - nx, y + 0.5 - ny) <= halb) setze(bild, x, y, rgb);
    }
  }
}

function dreieck(bild, a, b, c, rgb) {
  const minX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
  const maxX = Math.min(bild.width - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
  const minY = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
  const maxY = Math.min(bild.height - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
  function seite(p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); }
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const p = [x + 0.5, y + 0.5];
      const d1 = seite(a, b, p), d2 = seite(b, c, p), d3 = seite(c, a, p);
      const neg = d1 < 0 || d2 < 0 || d3 < 0;
      const pos = d1 > 0 || d2 > 0 || d3 > 0;
      if (!(neg && pos)) setze(bild, x, y, rgb);
    }
  }
}

function boardBild() {
  const img = neuesBild(900, 900, [18, 18, 18]);
  kreis(img, C, C, 170 * S + 6, [34, 36, 34]);
  kreis(img, C, C, 170 * S, [203, 212, 203]);
  kreis(img, C, C, 162 * S, [168, 176, 168]);
  kreis(img, C, C, 107 * S, [142, 150, 142]);
  kreis(img, C, C, 99 * S, [196, 205, 196]);
  kreis(img, C, C, 16 * S, [150, 164, 150]);
  kreis(img, C, C, 6.35 * S, [92, 102, 92]);
  for (let i = 0; i < 20; i++) {
    const a = (i * 18 + 9) * Math.PI / 180;
    const p1 = px(Math.sin(a) * 16, Math.cos(a) * 16);
    const p2 = px(Math.sin(a) * 170, Math.cos(a) * 170);
    strecke(img, p1[0], p1[1], p2[0], p2[1], 2, [70, 76, 70]);
  }
  return img;
}

function dartZeichnen(img, mx, my) {
  const [x, y] = px(mx, my);
  const dx = x - C, dy = y - C;
  const n = Math.hypot(dx, dy) || 1;
  const ux = dx / n, uy = dy / n;
  const nah = [Math.round(x + ux * 46), Math.round(y + uy * 46)];
  strecke(img, x, y, nah[0], nah[1], 5, [18, 18, 18]);
  const nx = -uy, ny = ux;
  const p1 = [nah[0] + ux * 12, nah[1] + uy * 12];
  const p2 = [nah[0] + nx * 8, nah[1] + ny * 8];
  const p3 = [nah[0] - nx * 8, nah[1] - ny * 8];
  dreieck(img, p1, p2, p3, [18, 18, 18]);
}

function mitDarts(basis, ziele) {
  const img = neuesBild(basis.width, basis.height, [0, 0, 0]);
  img.data.set(basis.data);
  ziele.forEach(function (z) { dartZeichnen(img, z[0], z[1]); });
  return img;
}

function punkte() {
  return [
    px(0, 166),
    px(166, 0),
    px(0, -166),
    px(-166, 0)
  ];
}

let fehler = 0, anzahl = 0;

function test(name, fn) {
  try {
    fn();
    anzahl++;
    console.log("ok   " + name);
  } catch (e) {
    fehler++;
    console.log("FAIL " + name);
    console.log("     " + (e && e.message ? e.message : e));
  }
}

function pruefe(cond, text) {
  if (!cond) throw new Error(text);
}

test("Feldzuordnung", function () {
  pruefe(Vision.feldAusMm(0, 130).label === "S20", "S20 nicht erkannt");
  pruefe(Vision.feldAusMm(0, 130).punkte === 20, "S20 Punkte falsch");
  pruefe(Vision.feldAusMm(0, 103).label === "T20", "T20 nicht erkannt");
  pruefe(Vision.feldAusMm(0, 166).label === "D20", "D20 nicht erkannt");
  pruefe(Vision.feldAusMm(0, 0).label === "D-Bull", "D-Bull nicht erkannt");
  pruefe(Vision.feldAusMm(0, 10).label === "Bull", "Bull nicht erkannt");
  const a = 198 * Math.PI / 180;
  pruefe(Vision.feldAusMm(Math.sin(a) * 103, Math.cos(a) * 103).label === "T19", "T19 nicht erkannt");
  pruefe(Vision.feldAusMm(0, 180).label === "Daneben", "Außerhalb ist kein Daneben");
  const a9 = 9 * Math.PI / 180;
  pruefe(Vision.feldAusMm(Math.sin(a9) * 130, Math.cos(a9) * 130).randabstand < 0.5, "Grenzabstand wird nicht klein");
});

test("Kalibrierung", function () {
  const H = Vision.kalibrieren(punkte());
  [[50, 50], [-40, 70], [0, 166], [120, -30]].forEach(function (z) {
    const [x, y] = px(z[0], z[1]);
    const mm = Vision.bildZuMm(H, x, y);
    pruefe(Math.abs(mm[0] - z[0]) < 0.8, "x falsch: " + mm[0].toFixed(2) + " statt " + z[0]);
    pruefe(Math.abs(mm[1] - z[1]) < 0.8, "y falsch: " + mm[1].toFixed(2) + " statt " + z[1]);
  });
});

test("Kalibrierung erkennt falsche Punkte", function () {
  const p = punkte();
  [p.slice(0, 3), [p[0], p[2], p[1], p[3]], [[0, 0], [1, 0], [1, 1], [0, 1]]].forEach(function (liste) {
    let geworfen = false;
    try { Vision.kalibrieren(liste); } catch (e) { geworfen = true; }
    pruefe(geworfen, "Fehler wurde nicht erkannt");
  });
});

const basis = boardBild();
const H = Vision.kalibrieren(punkte());
const a19 = 198 * Math.PI / 180;
const ziele = [[0, 130], [Math.sin(a19) * 103, Math.cos(a19) * 103], [166, 0]];

test("Drei Darts werden erkannt", function () {
  const bild = mitDarts(basis, ziele);
  const ergebnis = Vision.erkennenKern(bild, basis, H);
  pruefe(!ergebnis.fehler, "Fehler: " + ergebnis.fehler);
  const labels = ergebnis.treffer.map(function (t) { return t.label; }).sort();
  pruefe(JSON.stringify(labels) === JSON.stringify(["D6", "S20", "T19"]), "Erkannt: " + JSON.stringify(labels));
  pruefe(ergebnis.sicher === true, "Erkennung sollte sicher sein: " + ergebnis.hinweis);
  pruefe(ergebnis.aenderung < 0.1, "Zu viel Änderung: " + ergebnis.aenderung);
});

test("Leeres Board liefert keine Treffer", function () {
  const ergebnis = Vision.erkennenKern(basis, basis, H);
  pruefe(ergebnis.treffer.length === 0, "Leeres Board liefert Treffer: " + JSON.stringify(ergebnis.treffer));
  pruefe(ergebnis.sicher === false, "Leeres Board darf nicht sicher sein");
});

test("Helligkeit wird ausgeglichen", function () {
  const bild = mitDarts(basis, ziele);
  const heller = neuesBild(basis.width, basis.height, [0, 0, 0]);
  for (let i = 0; i < basis.data.length; i++) heller.data[i] = Math.min(255, basis.data[i] + 20);
  const ergebnis = Vision.erkennenKern(bild, heller, H);
  pruefe(ergebnis.treffer.length === 3, "Mit hellerer Referenz nicht erkannt: " + JSON.stringify(ergebnis.treffer));
});

test("Skalierte Auflösung mit HfuerGroesse", function () {
  const H2 = Vision.HfuerGroesse(H, [900, 900], 450, 450);
  const r = 166 * S * 0.5, m = C * 0.5;
  const klein = Vision.kalibrieren([[m, m - r], [m + r, m], [m, m + r], [m - r, m]]);
  const mm = Vision.bildZuMm(H2, m, m - 130 * S * 0.5);
  pruefe(Math.abs(mm[1] - 130) < 1.5, "Skalierung falsch: " + mm[1].toFixed(1));
  pruefe(klein.length === 3, "Kalibrierung skaliert fehlgeschlagen");
});


function liveFrame(treffer) {
  return { treffer: treffer || [], sicher: false, hinweis: "", warnung: "", aenderung: 0.01, bildgroesse: [640, 480] };
}

function liveTreffer(label, segment, mult, punkte, x, y, sicher) {
  return { segment: segment, mult: mult, punkte: punkte, label: label, sicher: sicher !== false, bildpunkt: [x, y] };
}

test("Live: neuer Dart wird nach Stabilisierung einmal erkannt", function () {
  const tracker = new LiveTracker({ stabilMs: 900, wegMs: 1200 });
  const leer = Vision.erkennenKern(basis, basis, H);
  const mitS20 = Vision.erkennenKern(mitDarts(basis, [[0, 130]]), basis, H);
  pruefe(tracker.update(leer, 0).neu.length === 0, "Leeres Board darf nichts melden");
  pruefe(tracker.update(mitS20, 300).neu.length === 0, "Vor der Stabilisierung zu früh gemeldet");
  pruefe(tracker.update(mitS20, 700).neu.length === 0, "Vor der Stabilisierung zu früh gemeldet");
  const r = tracker.update(mitS20, 1200);
  pruefe(r.neu.length === 1, "Neuer Dart wurde nicht gemeldet");
  pruefe(r.neu[0].label === "S20", "Falsches Feld: " + r.neu[0].label);
  pruefe(r.neu[0].sicher === true, "Sicherer Dart wurde als unsicher markiert");
  pruefe(tracker.update(mitS20, 1600).neu.length === 0, "Dart wurde doppelt gemeldet");
  pruefe(tracker.update(mitS20, 2000).neu.length === 0, "Dart wurde doppelt gemeldet");
  pruefe(tracker.bekannt.length === 1, "Bekannt-Liste stimmt nicht");
});

test("Live: entfernter Dart setzt still zurück", function () {
  const tracker = new LiveTracker({ stabilMs: 900, wegMs: 1200 });
  const leer = Vision.erkennenKern(basis, basis, H);
  const mitS20 = Vision.erkennenKern(mitDarts(basis, [[0, 130]]), basis, H);
  const mitT19 = Vision.erkennenKern(mitDarts(basis, [[Math.sin(a19) * 103, Math.cos(a19) * 103]]), basis, H);
  tracker.update(leer, 0);
  tracker.update(mitS20, 300);
  pruefe(tracker.update(mitS20, 1200).neu.length === 1, "S20 nicht gemeldet");
  pruefe(tracker.update(leer, 1600).weg.length === 0, "Zu früh zurückgesetzt");
  pruefe(tracker.update(leer, 2400).weg.length === 0, "Vor Ablauf der Weg-Toleranz zurückgesetzt");
  const weg = tracker.update(leer, 2900);
  pruefe(weg.weg.length === 1 && weg.weg[0].label === "S20", "Entfernter Dart wurde nicht still zurückgesetzt");
  pruefe(tracker.bekannt.length === 0, "Bekannt-Liste nach Entfernen nicht leer");
  tracker.update(mitT19, 3200);
  pruefe(tracker.update(mitT19, 3600).neu.length === 0, "T19 zu früh gemeldet");
  const r = tracker.update(mitT19, 4200);
  pruefe(r.neu.length === 1 && r.neu[0].label === "T19", "Neuer Dart nach Entfernen nicht gemeldet");
});

test("Live: Wackeln und Hand im Bild lösen keinen Treffer aus", function () {
  const tracker = new LiveTracker({ stabilMs: 900, wegMs: 1200 });
  tracker.update(liveFrame([]), 0);
  let gemeldet = 0;
  [[300, 300, 300], [500, 340, 320], [700, 380, 340], [900, 420, 360], [1100, 460, 380]].forEach(function (z) {
    const r = tracker.update(liveFrame([liveTreffer("S5", 5, 1, 5, z[1], z[2], false)]), z[0]);
    gemeldet += r.neu.length;
  });
  gemeldet += tracker.update(liveFrame([]), 1300).neu.length;
  pruefe(gemeldet === 0, "Bewegte Hand wurde als Treffer gemeldet");
  tracker.update(liveFrame([liveTreffer("S20", 20, 1, 20, 300, 200, true)]), 1600);
  tracker.update(liveFrame([]), 1800);
  pruefe(tracker.update(liveFrame([]), 2300).neu.length === 0, "Kurzer Fehltreffer wurde gemeldet");
});

test("Live: unsicherer oder flackernder Treffer wird zum Prüfen markiert", function () {
  const tracker = new LiveTracker({ stabilMs: 900, wegMs: 1200 });
  tracker.update(liveFrame([]), 0);
  tracker.update(liveFrame([liveTreffer("S20", 20, 1, 20, 300, 200, false)]), 300);
  const r = tracker.update(liveFrame([liveTreffer("S20", 20, 1, 20, 300, 200, false)]), 1200);
  pruefe(r.neu.length === 1, "Unsicherer Dart wurde nicht gemeldet");
  pruefe(r.neu[0].sicher === false, "Unsicherer Dart wurde als sicher markiert");
  pruefe(/prüfen/i.test(r.hinweis), "Hinweis zum Prüfen fehlt: " + r.hinweis);

  const tracker2 = new LiveTracker({ stabilMs: 900, wegMs: 1200 });
  tracker2.update(liveFrame([]), 0);
  tracker2.update(liveFrame([liveTreffer("S20", 20, 1, 20, 300, 200, true)]), 300);
  tracker2.update(liveFrame([liveTreffer("T20", 20, 3, 60, 300, 200, true)]), 600);
  tracker2.update(liveFrame([liveTreffer("T20", 20, 3, 60, 300, 200, true)]), 900);
  const r2 = tracker2.update(liveFrame([liveTreffer("T20", 20, 3, 60, 300, 200, true)]), 1500);
  pruefe(r2.neu.length === 1, "Flackernder Dart wurde nicht gemeldet");
  pruefe(r2.neu[0].sicher === false, "Flackernder Dart wurde als sicher markiert");
  pruefe(/nicht stabil/i.test(r2.hinweis), "Hinweis auf instabile Feldzuordnung fehlt: " + r2.hinweis);
});

test("Live: mehrere Darts nacheinander, höchstens drei", function () {
  const tracker = new LiveTracker({ stabilMs: 900, wegMs: 1200 });
  const z1 = [0, 130];
  const z2 = [Math.sin(a19) * 103, Math.cos(a19) * 103];
  const z3 = [166, 0];
  const f1 = Vision.erkennenKern(mitDarts(basis, [z1]), basis, H);
  const f2 = Vision.erkennenKern(mitDarts(basis, [z1, z2]), basis, H);
  const f3 = Vision.erkennenKern(mitDarts(basis, [z1, z2, z3]), basis, H);
  tracker.update(Vision.erkennenKern(basis, basis, H), 0);
  const labels = [];
  tracker.update(f1, 300);
  let r = tracker.update(f1, 1200);
  pruefe(r.neu.length === 1, "Erster Dart fehlt");
  labels.push(r.neu[0].label);
  tracker.update(f2, 1500);
  r = tracker.update(f2, 2400);
  pruefe(r.neu.length === 1, "Zweiter Dart fehlt");
  labels.push(r.neu[0].label);
  tracker.update(f3, 2700);
  r = tracker.update(f3, 3600);
  pruefe(r.neu.length === 1, "Dritter Dart fehlt");
  labels.push(r.neu[0].label);
  pruefe(JSON.stringify(labels) === JSON.stringify(["S20", "T19", "D6"]), "Reihenfolge/Felder falsch: " + JSON.stringify(labels));
  const vier = liveFrame([
    liveTreffer("S20", 20, 1, 20, 300, 200, true),
    liveTreffer("T19", 19, 3, 57, 350, 200, true),
    liveTreffer("D6", 6, 2, 12, 400, 200, true),
    liveTreffer("D-Bull", 25, 2, 50, 450, 200, true)
  ]);
  tracker.update(vier, 3900);
  pruefe(tracker.update(vier, 5000).neu.length === 0, "Vierter Dart wurde gemeldet");
  pruefe(tracker.bekannt.length === 3, "Mehr als drei Darts bekannt");
});

test("Live: Bestand beim Start wird nicht eingetragen", function () {
  const tracker = new LiveTracker({ stabilMs: 900, wegMs: 1200 });
  const z1 = [0, 130];
  const z2 = [Math.sin(a19) * 103, Math.cos(a19) * 103];
  const z3 = [166, 0];
  const z4 = [Math.sin(54 * Math.PI / 180) * 130, Math.cos(54 * Math.PI / 180) * 130];
  const f3 = Vision.erkennenKern(mitDarts(basis, [z1, z2, z3]), basis, H);
  const f2 = Vision.erkennenKern(mitDarts(basis, [z1, z2]), basis, H);
  const fNeu = Vision.erkennenKern(mitDarts(basis, [z1, z2, z4]), basis, H);
  pruefe(tracker.update(f3, 0).neu.length === 0, "Bestand beim Start wurde gemeldet");
  pruefe(tracker.update(f3, 500).neu.length === 0, "Bestand beim Start wurde gemeldet");
  pruefe(tracker.update(f3, 1500).neu.length === 0, "Bestand beim Start wurde gemeldet");
  pruefe(tracker.bekannt.length === 3, "Bestand nicht übernommen");
  tracker.update(f2, 1800);
  pruefe(tracker.update(f2, 3100).weg.length === 1, "Entfernter Bestands-Dart wurde nicht zurückgesetzt");
  tracker.update(fNeu, 3400);
  const r = tracker.update(fNeu, 4300);
  pruefe(r.neu.length === 1 && r.neu[0].label === "S4", "Neuer Dart nach Bestand nicht gemeldet: " + JSON.stringify(r.neu));
});

async function liveApiTest() {
  const speicher = new Map();
  global.localStorage = {
    getItem: function (k) { return speicher.has(k) ? speicher.get(k) : null; },
    setItem: function (k, v) { speicher.set(k, String(v)); },
    removeItem: function (k) { speicher.delete(k); }
  };
  const H = Vision.kalibrieren(punkte());
  speicher.set("dart-abend-kamera-kalibrierung-v1", JSON.stringify({ H: H, aufloesung: [900, 900], zeit: "2026-12-17T10:00:00Z" }));
  speicher.set("dart-abend-kamera-referenz-v1", JSON.stringify({ bild: "data:image/jpeg;base64,AAAA", zeit: "2026-12-17T10:01:00Z", aufloesung: [900, 900] }));
  require("./web/lokal.js").starte();
  const r = await fetch("api/kamera/live");
  const daten = await r.json();
  pruefe(r.ok && daten.ok === true, "Live-Endpunkt nicht ok");
  pruefe(Array.isArray(daten.H) && daten.H.length === 3, "H fehlt");
  pruefe(daten.kalibrierung === "2026-12-17T10:00:00Z", "Kalibrierzeit fehlt");
  pruefe(daten.referenz && daten.referenz.bild === "data:image/jpeg;base64,AAAA", "Referenzbild fehlt");
  pruefe(daten.referenz.aufloesung && daten.referenz.aufloesung[0] === 900, "Referenzauflösung fehlt");
  speicher.delete("dart-abend-kamera-referenz-v1");
  const r2 = await fetch("api/kamera/live");
  const d2 = await r2.json();
  pruefe(r2.status === 400 && /Referenz/.test(d2.fehler || ""), "Fehlende Referenz nicht gemeldet");
}


function neuerSpeicher() {
  const speicher = new Map();
  global.localStorage = {
    getItem: function (k) { return speicher.has(k) ? speicher.get(k) : null; },
    setItem: function (k, v) { speicher.set(k, String(v)); },
    removeItem: function (k) { speicher.delete(k); }
  };
  return speicher;
}

async function kameraProGeraetTest() {
  const speicher = neuerSpeicher();
  const H = Vision.kalibrieren(punkte());
  speicher.set("dart-abend-kamera-kalibrierung-v1", JSON.stringify({ H: H, aufloesung: [900, 900], zeit: "alt-kalib" }));
  speicher.set("dart-abend-kamera-referenz-v1", JSON.stringify({ bild: "data:image/jpeg;base64,ALT", zeit: "alt-ref", aufloesung: [900, 900] }));
  require("./web/lokal.js").starte();

  const rAlt = await fetch("api/kamera/live?geraet=cam-usb");
  const dAlt = await rAlt.json();
  pruefe(rAlt.ok && dAlt.ok === true, "Alte Einrichtung nicht für erste Kamera geladen");
  pruefe(dAlt.referenz && dAlt.referenz.bild === "data:image/jpeg;base64,ALT", "Alte Referenz nicht übernommen");
  const v2 = JSON.parse(speicher.get("dart-abend-kamera-kalibrierung-v2:cam-usb") || "null");
  pruefe(v2 && v2.geraet && v2.geraet.id === "cam-usb", "Kamera-Kennung nicht in v2-Kalibrierung gespeichert");
  const v2Ref = JSON.parse(speicher.get("dart-abend-kamera-referenz-v2:cam-usb") || "null");
  pruefe(v2Ref && v2Ref.geraet && v2Ref.geraet.id === "cam-usb", "Kamera-Kennung nicht in v2-Referenz gespeichert");

  speicher.set("dart-abend-kamera-kalibrierung-v2:cam-laptop", JSON.stringify({
    H: H, aufloesung: [1280, 720], zeit: "lap-kalib", geraet: { id: "cam-laptop", name: "Laptop-Webcam" }
  }));
  speicher.set("dart-abend-kamera-referenz-v2:cam-laptop", JSON.stringify({
    bild: "data:image/jpeg;base64,LAP", zeit: "lap-ref", aufloesung: [1280, 720], geraet: { id: "cam-laptop", name: "Laptop-Webcam" }
  }));
  speicher.set("dart-abend-kamera-geraete-v1", JSON.stringify(["cam-usb", "cam-laptop"]));

  const rLap = await fetch("api/kamera/live?geraet=cam-laptop");
  const dLap = await rLap.json();
  pruefe(rLap.ok && dLap.referenz && dLap.referenz.bild === "data:image/jpeg;base64,LAP", "Laptop-Kamera liefert falsche Referenz");
  pruefe(dLap.kalibrierung === "lap-kalib" && dLap.aufloesung[0] === 1280, "Laptop-Kalibrierung nicht getrennt geladen");
  const rUsb = await fetch("api/kamera/live?geraet=cam-usb");
  const dUsb = await rUsb.json();
  pruefe(rUsb.ok && dUsb.referenz && dUsb.referenz.bild === "data:image/jpeg;base64,ALT", "USB-Kamera wurde von Laptop-Daten überschrieben");

  const rDritt = await fetch("api/kamera/live?geraet=cam-dritt");
  const dDritt = await rDritt.json();
  pruefe(rDritt.status === 400 && /eingerichtet/i.test(dDritt.fehler || ""), "Dritte Kamera bekam fremde Kalibrierung");

  const rStatus = await fetch("api/kamera/status?geraet=cam-laptop");
  const dStatus = await rStatus.json();
  pruefe(rStatus.ok && dStatus.kalibriert === true && dStatus.referenz === "lap-ref", "Kamera-Status pro Gerät falsch");
}

async function kameraResetProGeraetTest() {
  const speicher = neuerSpeicher();
  const H = Vision.kalibrieren(punkte());
  const eintrag = function (id, name, ref) {
    speicher.set("dart-abend-kamera-kalibrierung-v2:" + id, JSON.stringify({
      H: H, aufloesung: [900, 900], zeit: id + "-kalib", geraet: { id: id, name: name }
    }));
    speicher.set("dart-abend-kamera-referenz-v2:" + id, JSON.stringify({
      bild: "data:image/jpeg;base64," + ref, zeit: id + "-ref", aufloesung: [900, 900], geraet: { id: id, name: name }
    }));
  };
  eintrag("cam-a", "Kamera A", "AAA");
  eintrag("cam-b", "Kamera B", "BBB");
  speicher.set("dart-abend-kamera-geraete-v1", JSON.stringify(["cam-a", "cam-b"]));
  speicher.set("dart-abend-kamera-kalibrierung-v1", JSON.stringify({
    H: H, aufloesung: [900, 900], zeit: "cam-a-kalib", geraet: { id: "cam-a", name: "Kamera A" }
  }));
  speicher.set("dart-abend-kamera-referenz-v1", JSON.stringify({
    bild: "data:image/jpeg;base64,AAA", zeit: "cam-a-ref", aufloesung: [900, 900], geraet: { id: "cam-a", name: "Kamera A" }
  }));
  require("./web/lokal.js").starte();

  const r = await fetch("api/kamera/zuruecksetzen", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ geraet: { id: "cam-a", name: "Kamera A" } })
  });
  const d = await r.json();
  pruefe(r.ok && d.ok === true, "Zurücksetzen der Kamera fehlgeschlagen");
  pruefe(!speicher.has("dart-abend-kamera-kalibrierung-v2:cam-a"), "Kalibrierung der gewählten Kamera nicht gelöscht");
  pruefe(speicher.has("dart-abend-kamera-kalibrierung-v2:cam-b"), "Kalibrierung der anderen Kamera wurde mitgelöscht");
  pruefe(speicher.has("dart-abend-kamera-referenz-v2:cam-b"), "Referenz der anderen Kamera wurde mitgelöscht");
  pruefe(JSON.parse(speicher.get("dart-abend-kamera-geraete-v1") || "[]").indexOf("cam-a") < 0, "Gelöschte Kamera noch in der Liste");
  const rA = await fetch("api/kamera/live?geraet=cam-a");
  const rB = await fetch("api/kamera/live?geraet=cam-b");
  const dB = await rB.json();
  pruefe(rA.status === 400, "Gelöschte Kamera liefert noch Daten");
  pruefe(rB.ok && dB.referenz && dB.referenz.bild === "data:image/jpeg;base64,BBB", "Andere Kamera nicht mehr nutzbar");

  const rAlle = await fetch("api/kamera/zuruecksetzen", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  pruefe(rAlle.ok, "Vollständiges Zurücksetzen fehlgeschlagen");
  pruefe(!speicher.has("dart-abend-kamera-kalibrierung-v2:cam-b"), "Vollständiges Zurücksetzen ließ v2-Daten stehen");
  pruefe(!speicher.has("dart-abend-kamera-kalibrierung-v1"), "Vollständiges Zurücksetzen ließ alte Kalibrierung stehen");
}

(async function () {
  try {
    await liveApiTest();
    anzahl++;
    console.log("ok   Live: lokaler Endpunkt liefert Kalibrierung und Referenz");
  } catch (e) {
    fehler++;
    console.log("FAIL Live: lokaler Endpunkt liefert Kalibrierung und Referenz");
    console.log("     " + (e && e.message ? e.message : e));
  }
  try {
    await kameraProGeraetTest();
    anzahl++;
    console.log("ok   Live: Einrichtung pro Kamera gespeichert und getrennt geladen");
  } catch (e) {
    fehler++;
    console.log("FAIL Live: Einrichtung pro Kamera gespeichert und getrennt geladen");
    console.log("     " + (e && e.message ? e.message : e));
  }
  try {
    await kameraResetProGeraetTest();
    anzahl++;
    console.log("ok   Live: Zurücksetzen löscht nur die gewählte Kamera");
  } catch (e) {
    fehler++;
    console.log("FAIL Live: Zurücksetzen löscht nur die gewählte Kamera");
    console.log("     " + (e && e.message ? e.message : e));
  }
  if (fehler) {
    console.log("\n" + fehler + " Test(s) fehlgeschlagen, " + anzahl + " bestanden.");
    process.exit(1);
  }
  console.log("\nAlle " + anzahl + " Tests bestanden.");
})();
