/* Selbsttest der Kamera-Auswertung in der Handy-App (JavaScript).
   Zeichnet ein synthetisches Board und prüft Felder, Kalibrierung und Erkennung. */
"use strict";

const assert = require("assert");
const { Vision } = require("./web/lokal.js");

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

if (fehler) {
  console.log("\n" + fehler + " Test(s) fehlgeschlagen, " + anzahl + " bestanden.");
  process.exit(1);
}
console.log("\nAlle " + anzahl + " Tests bestanden.");
