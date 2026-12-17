/* FlightBull – lokale Handy-App.
   Die Speicher-Schlüssel (dart-abend-…) bleiben, damit alte Spielstände erhalten bleiben.
   Läuft in der Android-App (WebView) und in Node für die Tests.
   Ersetzt dort den Python-Server: Spieldaten liegen im Speicher des
   Handys, die Kamera-Auswertung läuft direkt im Browser (Canvas).
   Die Regeln entsprechen vision.py. */
(function (root, factory) {
  const api = factory(root);
  root.DartLokal = api;
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof document !== "undefined" && typeof location !== "undefined") {
    let starten = false;
    try {
      const p = new URLSearchParams(location.search);
      starten = p.get("lokal") === "1" || p.get("apk") === "1";
    } catch (e) {}
    if (starten) api.starte();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  const VERSION = "4.11";

  /* ---------- Board-Maße und Feldzuordnung ---------- */

  const INNENBULL = 6.35;
  const AUSSENBULL = 15.9;
  const TRIPLE_INNEN = 99.0;
  const TRIPLE_AUSSEN = 107.0;
  const DOPPEL_INNEN = 162.0;
  const DOPPEL_AUSSEN = 170.0;
  const RING_MITTE = (DOPPEL_INNEN + DOPPEL_AUSSEN) / 2.0; // 166 mm
  const SEGMENTE = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  const RINGE = [INNENBULL, AUSSENBULL, TRIPLE_INNEN, TRIPLE_AUSSEN, DOPPEL_INNEN, DOPPEL_AUSSEN];

  function feldAusMm(x, y, toleranz) {
    if (toleranz == null) toleranz = 1.0;
    const r = Math.hypot(x, y);
    const winkel = ((Math.atan2(x, y) * 180) / Math.PI + 360.0) % 360.0;
    const idx = Math.floor((winkel + 9.0) / 18.0) % 20;
    const segment = SEGMENTE[idx];
    let ringAbstand = Infinity;
    for (let i = 0; i < RINGE.length; i++) ringAbstand = Math.min(ringAbstand, Math.abs(r - RINGE[i]));
    const bisGrenze = ((winkel - 9.0) % 18.0 + 18.0) % 18.0;
    const sektorAbstandGrad = Math.min(bisGrenze, 18.0 - bisGrenze);
    const sektorAbstand = r > AUSSENBULL ? (sektorAbstandGrad * Math.PI / 180) * r : 99.0;
    const randabstand = Math.min(ringAbstand, sektorAbstand);

    if (r <= INNENBULL) return feld(25, 2, 50, "D-Bull", r, randabstand);
    if (r <= AUSSENBULL) return feld(25, 1, 25, "Bull", r, randabstand);
    if (r <= TRIPLE_INNEN) return feld(segment, 1, segment, "S" + segment, r, randabstand);
    if (r <= TRIPLE_AUSSEN) return feld(segment, 3, segment * 3, "T" + segment, r, randabstand);
    if (r <= DOPPEL_INNEN) return feld(segment, 1, segment, "S" + segment, r, randabstand);
    if (r <= DOPPEL_AUSSEN + toleranz) return feld(segment, 2, segment * 2, "D" + segment, r, randabstand);
    return {
      segment: 0,
      mult: 0,
      punkte: 0,
      label: "Daneben",
      radius: r,
      randabstand: -Math.abs(r - DOPPEL_AUSSEN),
      aussen: true
    };
  }

  function feld(segment, mult, punkte, label, radius, randabstand) {
    return {
      segment: segment,
      mult: mult,
      punkte: punkte,
      label: label,
      radius: radius,
      randabstand: randabstand,
      aussen: false
    };
  }

  /* ---------- Lineare Algebra ---------- */

  function loeseLinear(A, b) {
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let pivot = i;
      for (let r = i + 1; r < n; r++) {
        if (Math.abs(A[r][i]) > Math.abs(A[pivot][i])) pivot = r;
      }
      if (Math.abs(A[pivot][i]) < 1e-12) return null;
      if (pivot !== i) {
        const tmp = A[i]; A[i] = A[pivot]; A[pivot] = tmp;
        const tb = b[i]; b[i] = b[pivot]; b[pivot] = tb;
      }
      const div = A[i][i];
      for (let c = i; c < n; c++) A[i][c] /= div;
      b[i] /= div;
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const f = A[r][i];
        if (!f) continue;
        for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
        b[r] -= f * b[i];
      }
    }
    return b;
  }

  function invertiere3(H) {
    const a = H[0][0], b = H[0][1], c = H[0][2];
    const d = H[1][0], e = H[1][1], f = H[1][2];
    const g = H[2][0], h = H[2][1], i = H[2][2];
    const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
    if (!det || !isFinite(det)) return null;
    const inv = [
      [(e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det],
      [(f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det],
      [(d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det]
    ];
    return inv;
  }

  /* ---------- Kalibrierung: Bild -> Board (mm) ---------- */

  function flaeche(punkte) {
    let s = 0;
    for (let i = 0; i < punkte.length; i++) {
      const p = punkte[i];
      const q = punkte[(i + 1) % punkte.length];
      s += p[0] * q[1] - q[0] * p[1];
    }
    return Math.abs(s) / 2;
  }

  function istKonvex(punkte) {
    let pos = false, neg = false;
    const n = punkte.length;
    for (let i = 0; i < n; i++) {
      const a = punkte[i], b = punkte[(i + 1) % n], c = punkte[(i + 2) % n];
      const kreuz = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (kreuz > 1e-9) pos = true;
      else if (kreuz < -1e-9) neg = true;
      if (pos && neg) return false;
    }
    return true;
  }

  function kalibrieren(punkte, minAbstand) {
    if (minAbstand == null) minAbstand = 40.0;
    if (!Array.isArray(punkte) || punkte.length !== 4 ||
        !punkte.every(function (p) { return Array.isArray(p) && p.length === 2 && isFinite(p[0]) && isFinite(p[1]); })) {
      throw new Error("Es werden genau vier gültige Punkte gebraucht.");
    }
    const pts = punkte.map(function (p) { return [Number(p[0]), Number(p[1])]; });
    if (flaeche(pts) < 1000) throw new Error("Die vier Punkte liegen zu nah beieinander.");
    if (!istKonvex(pts)) throw new Error("Die vier Punkte bilden kein Viereck.");

    let mx = 0, my = 0;
    pts.forEach(function (p) { mx += p[0]; my += p[1]; });
    mx /= 4; my /= 4;
    const erwartet = [-90.0, 0.0, 90.0, 180.0];
    for (let i = 0; i < 4; i++) {
      const ist = Math.atan2(pts[i][1] - my, pts[i][0] - mx) * 180 / Math.PI;
      const diff = Math.abs(((ist - erwartet[i] + 180.0) % 360.0 + 360.0) % 360.0 - 180.0);
      if (diff > 50.0) {
        throw new Error("Bitte in dieser Reihenfolge tippen: Doppelfeld 20 (oben), 6 (rechts), 3 (unten), 11 (links).");
      }
    }

    const ziel = [
      [0.0, RING_MITTE],
      [RING_MITTE, 0.0],
      [0.0, -RING_MITTE],
      [-RING_MITTE, 0.0]
    ];
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const x = pts[i][0], y = pts[i][1], X = ziel[i][0], Y = ziel[i][1];
      A.push([x, y, 1, 0, 0, 0, -X * x, -X * y]);
      b.push(X);
      A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y]);
      b.push(Y);
    }
    const h = loeseLinear(A, b);
    if (!h || !h.every(isFinite)) throw new Error("Die vier Punkte passen nicht. Bitte noch einmal tippen.");
    const H = [
      [h[0], h[1], h[2]],
      [h[3], h[4], h[5]],
      [h[6], h[7], 1.0]
    ];
    const abstand = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
    if (abstand < minAbstand) {
      throw new Error("Die Kamera sieht das Board zu klein. Bitte näher heran oder höher auflösen.");
    }
    return H;
  }

  function bildZuMm(H, x, y) {
    const qx = H[0][0] * x + H[0][1] * y + H[0][2];
    const qy = H[1][0] * x + H[1][1] * y + H[1][2];
    const qw = H[2][0] * x + H[2][1] * y + H[2][2];
    if (Math.abs(qw) < 1e-9) return [0.0, 0.0];
    return [qx / qw, qy / qw];
  }

  function punkteImBild(H, radius, anzahl) {
    if (radius == null) radius = DOPPEL_AUSSEN;
    if (anzahl == null) anzahl = 96;
    const inv = invertiere3(H);
    if (!inv) return [];
    const out = [];
    for (let i = 0; i < anzahl; i++) {
      const a = 2.0 * Math.PI * i / anzahl;
      const x = Math.sin(a) * radius;
      const y = Math.cos(a) * radius;
      const qx = inv[0][0] * x + inv[0][1] * y + inv[0][2];
      const qy = inv[1][0] * x + inv[1][1] * y + inv[1][2];
      const qw = inv[2][0] * x + inv[2][1] * y + inv[2][2];
      if (Math.abs(qw) < 1e-9) continue;
      out.push([qx / qw, qy / qw]);
    }
    return out;
  }

  /* H gilt für die Kalibrier-Auflösung. Bei anderer Bildgröße umrechnen. */
  function HfuerGroesse(H, kalibGroesse, breite, hoehe) {
    if (!kalibGroesse || !kalibGroesse[0] || !kalibGroesse[1]) return H;
    if (kalibGroesse[0] === breite && kalibGroesse[1] === hoehe) return H;
    const sx = kalibGroesse[0] / breite, sy = kalibGroesse[1] / hoehe;
    return [
      [H[0][0] * sx, H[0][1] * sy, H[0][2]],
      [H[1][0] * sx, H[1][1] * sy, H[1][2]],
      [H[2][0] * sx, H[2][1] * sy, H[2][2]]
    ];
  }

  /* ---------- Bildverarbeitung (ohne DOM) ---------- */

  function zuGrau(bild) {
    const d = bild.data, n = bild.width * bild.height;
    const g = new Float32Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      g[i] = 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2];
    }
    return g;
  }

  function mittelUndStreuung(g) {
    const n = g.length;
    let summe = 0;
    for (let i = 0; i < n; i++) summe += g[i];
    const m = summe / n;
    let s = 0;
    for (let i = 0; i < n; i++) { const v = g[i] - m; s += v * v; }
    return [m, Math.sqrt(s / n)];
  }

  /* Referenz auf Zielgröße bringen (bilinear, wie ein Bild-Resize). */
  function grauSkalieren(g, bw, bh, zw, zh) {
    if (bw === zw && bh === zh) return g;
    const out = new Float32Array(zw * zh);
    const sx = bw / zw, sy = bh / zh;
    for (let y = 0; y < zh; y++) {
      const fy = Math.max(0, Math.min(bh - 1, (y + 0.5) * sy - 0.5));
      const y0 = Math.floor(fy), y1 = Math.min(bh - 1, y0 + 1), wy = fy - y0;
      for (let x = 0; x < zw; x++) {
        const fx = Math.max(0, Math.min(bw - 1, (x + 0.5) * sx - 0.5));
        const x0 = Math.floor(fx), x1 = Math.min(bw - 1, x0 + 1), wx = fx - x0;
        const a = g[y0 * bw + x0] * (1 - wx) + g[y0 * bw + x1] * wx;
        const b = g[y1 * bw + x0] * (1 - wx) + g[y1 * bw + x1] * wx;
        out[y * zw + x] = a * (1 - wy) + b * wy;
      }
    }
    return out;
  }

  function gauß5(g, w, h) {
    // 5x5-Gauß, trennbar: [1,4,6,4,1]/16, Rand gespiegelt (BORDER_REFLECT_101).
    function spiegel(i, n) {
      if (n <= 1) return 0;
      while (i < 0 || i >= n) {
        if (i < 0) i = -i;
        if (i >= n) i = 2 * n - 2 - i;
      }
      return i;
    }
    const roh = [1, 4, 6, 4, 1];
    const tmp = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let k = -2; k <= 2; k++) s += g[row + spiegel(x + k, w)] * roh[k + 2];
        tmp[row + x] = Math.round(s / 16);
      }
    }
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let k = -2; k <= 2; k++) s += tmp[spiegel(y + k, h) * w + x] * roh[k + 2];
        out[y * w + x] = Math.round(s / 16);
      }
    }
    return out;
  }

  /* Polygon (Board) als Maske rasterisieren. */
  function boardMaske(H, w, h, radius) {
    if (radius == null) radius = 172.0;
    const poly = punkteImBild(H, radius, 96);
    const maske = new Uint8Array(w * h);
    if (poly.length < 3) return { maske: maske, flaeche: 0 };
    let minY = Infinity, maxY = -Infinity;
    poly.forEach(function (p) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); });
    let yStart = Math.max(0, Math.floor(minY));
    let yEnd = Math.min(h - 1, Math.ceil(maxY));
    let flaeche = 0;
    for (let y = yStart; y <= yEnd; y++) {
      const sy = y + 0.5;
      const xs = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) {
          xs.push(a[0] + (sy - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
      }
      xs.sort(function (a, b) { return a - b; });
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const xa = Math.max(0, Math.ceil(xs[k] - 0.5));
        const xb = Math.min(w - 1, Math.floor(xs[k + 1] - 0.5));
        for (let x = xa; x <= xb; x++) {
          if (!maske[y * w + x]) { maske[y * w + x] = 1; flaeche++; }
        }
      }
    }
    return { maske: maske, flaeche: flaeche };
  }

  /* Binäre Morphologie mit quadratischem Kernel (radius = 1 für 3x3, 3 für 7x7). */
  function morph(maske, w, h, radius, istDilatation) {
    const tmp = new Uint8Array(w * h);
    const out = new Uint8Array(w * h);
    const startWert = istDilatation ? 0 : 1;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        let v = startWert;
        const x0 = Math.max(0, x - radius), x1 = Math.min(w - 1, x + radius);
        for (let xx = x0; xx <= x1; xx++) {
          const t = maske[row + xx];
          if (istDilatation) { if (t) { v = 1; break; } }
          else if (!t) { v = 0; break; }
        }
        tmp[row + x] = v;
      }
    }
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - radius), y1 = Math.min(h - 1, y + radius);
      for (let x = 0; x < w; x++) {
        let v = startWert;
        for (let yy = y0; yy <= y1; yy++) {
          const t = tmp[yy * w + x];
          if (istDilatation) { if (t) { v = 1; break; } }
          else if (!t) { v = 0; break; }
        }
        out[y * w + x] = v;
      }
    }
    return out;
  }

  /* ---------- Darterkennung ---------- */

  function erkennenKern(bild, referenz, H, optionen) {
    const opt = { schwelle: 28, max_treffer: 3, rand_sicher: 2.0 };
    if (optionen) Object.keys(optionen).forEach(function (k) { opt[k] = optionen[k]; });
    const leer = { treffer: [], sicher: false, hinweis: "", aenderung: 0.0 };
    function fehler(text) { return Object.assign({}, leer, { fehler: text }); }

    if (!bild) return fehler("Kein Kamerabild. Ist die Kamera verbunden?");
    if (!referenz) return fehler("Noch keine Referenz vom leeren Board gespeichert.");
    if (!H) return fehler("Das Board ist noch nicht eingerichtet.");

    const breite = bild.width, hoehe = bild.height;
    if (!breite || !hoehe) return fehler("Das Bild ist leer.");

    const grauRoh = zuGrau(bild);
    const grau = new Float32Array(grauRoh.length);
    for (let i = 0; i < grau.length; i++) grau[i] = Math.round(grauRoh[i]);
    const refGrauRoh = zuGrau(referenz);
    const refGrau = grauSkalieren(refGrauRoh, referenz.width, referenz.height, breite, hoehe);

    const ms1 = mittelUndStreuung(grauRoh);
    const ms2 = mittelUndStreuung(refGrau);
    const m1 = ms1[0], s1 = ms1[1] + 1e-6;
    const m2 = ms2[0], s2 = ms2[1] + 1e-6;
    const refg = new Float32Array(grau.length);
    for (let i = 0; i < refGrau.length; i++) {
      let v = (refGrau[i] - m2) * (s1 / s2) + m1;
      if (v < 0) v = 0; else if (v > 255) v = 255;
      refg[i] = Math.floor(v);
    }

    const diff = new Float32Array(grau.length);
    for (let i = 0; i < grau.length; i++) diff[i] = Math.abs(grau[i] - refg[i]);
    const weich = gauß5(diff, breite, hoehe);

    const bm = boardMaske(H, breite, hoehe);
    const board = bm.maske;
    const boardFlaeche = bm.flaeche;
    if (boardFlaeche < 5000) return fehler("Das Board ist im Bild zu klein. Bitte die Einrichtung wiederholen.");

    const roh = new Uint8Array(breite * hoehe);
    const maske = new Uint8Array(breite * hoehe);
    let geaendert = 0;
    for (let i = 0; i < roh.length; i++) {
      if (weich[i] > opt.schwelle) {
        roh[i] = 1;
        if (board[i]) { maske[i] = 1; geaendert++; }
      }
    }
    const aenderung = geaendert / boardFlaeche;

    // Open 3x3, dann Close 7x7.
    const geoeffnet = morph(morph(maske, breite, hoehe, 1, false), breite, hoehe, 1, true);
    const geschlossen = morph(morph(geoeffnet, breite, hoehe, 3, true), breite, hoehe, 3, false);

    const minFlaeche = Math.max(24, Math.floor(boardFlaeche * 0.000015));
    const maxFlaeche = Math.max(1200, Math.floor(boardFlaeche * 0.03));
    const gesehen = new Uint8Array(breite * hoehe);
    const kandidaten = [];
    const stack = new Int32Array(breite * hoehe);

    for (let start = 0; start < geschlossen.length; start++) {
      if (!geschlossen[start] || gesehen[start]) continue;
      let sp = 0;
      stack[sp++] = start;
      gesehen[start] = 1;
      const pix = [];
      let x0 = breite, x1 = -1, y0 = hoehe, y1 = -1;
      while (sp > 0) {
        const idx = stack[--sp];
        pix.push(idx);
        const px = idx % breite, py = (idx - px) / breite;
        if (px < x0) x0 = px;
        if (px > x1) x1 = px;
        if (py < y0) y0 = py;
        if (py > y1) y1 = py;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = py + dy;
          if (ny < 0 || ny >= hoehe) continue;
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = px + dx;
            if (nx < 0 || nx >= breite) continue;
            const ni = ny * breite + nx;
            if (geschlossen[ni] && !gesehen[ni]) {
              gesehen[ni] = 1;
              stack[sp++] = ni;
            }
          }
        }
      }
      const flaecheK = pix.length;
      if (flaecheK < minFlaeche || flaecheK > maxFlaeche) continue;
      if (flaecheK < 6) continue;
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1;

      // Dünnste Stelle der Komponente in Board-Koordinaten = Dartspitze.
      const radien = new Float64Array(flaecheK);
      let k = 0;
      for (let i = 0; i < flaecheK; i++) {
        const idx = pix[i];
        const px = idx % breite, py = (idx - px) / breite;
        const mm = bildZuMm(H, px, py);
        radien[i] = Math.hypot(mm[0], mm[1]);
        if (radien[i] < radien[k]) k = i;
      }
      let sumX = 0, sumY = 0, anzahl = 0;
      for (let i = 0; i < flaecheK; i++) {
        if (Math.abs(radien[i] - radien[k]) < 1.6) {
          const idx = pix[i];
          sumX += idx % breite;
          sumY += (idx - idx % breite) / breite;
          anzahl++;
        }
      }
      if (!anzahl) continue;
      const tipX = sumX / anzahl, tipY = sumY / anzahl;
      const mmTip = bildZuMm(H, tipX, tipY);
      const f = feldAusMm(mmTip[0], mmTip[1], 2.0);
      if (f.radius > 174.0) continue;
      const lang = Math.max(bw, bh) / Math.max(1.0, Math.min(bw, bh));
      const sicher = !f.aussen && f.randabstand >= opt.rand_sicher &&
        flaecheK >= minFlaeche * 1.4 && flaecheK <= maxFlaeche * 0.55;
      kandidaten.push({
        segment: f.segment,
        mult: f.mult,
        punkte: f.punkte,
        label: f.label,
        radius: Math.round(f.radius * 10) / 10,
        randabstand: Math.round(f.randabstand * 10) / 10,
        flaeche: flaecheK,
        laenge: Math.round(lang * 100) / 100,
        bildpunkt: [Math.round(tipX * 10) / 10, Math.round(tipY * 10) / 10],
        sicher: !!sicher,
        _r: f.radius,
        _x: tipX,
        _y: tipY
      });
    }

    // Doppelte Treffer (Schatten, getrennte Teile) zusammenfassen.
    kandidaten.sort(function (a, b) { return b.flaeche - a.flaeche; });
    let treffer = [];
    kandidaten.forEach(function (t) {
      if (treffer.some(function (u) {
        return Math.abs(t._r - u._r) < 7.0 && Math.hypot(t._x - u._x, t._y - u._y) < 14.0;
      })) return;
      treffer.push(t);
    });
    if (treffer.length > opt.max_treffer) {
      treffer = treffer.slice(0, opt.max_treffer);
      treffer.forEach(function (t) { t.sicher = false; });
    }

    let warnung = "";
    if (aenderung > 0.24) warnung = "Das Board hat sich zu stark verändert. Licht prüfen und Referenz neu aufnehmen.";
    if (Math.abs(m1 - m2) > 24) warnung = warnung || "Die Helligkeit ist deutlich anders als bei der Referenz.";

    const sicherGesamt = !warnung && treffer.length === 3 && treffer.every(function (t) { return t.sicher; });

    let hinweis = warnung;
    if (!treffer.length) hinweis = hinweis || "Keine Darts erkannt. Sind die Darts im Bild?";
    else if (treffer.length < 3) hinweis = hinweis || "Es wurden nur " + treffer.length + " von 3 Darts erkannt. Bitte prüfen.";
    else if (!sicherGesamt && !warnung) hinweis = hinweis || "Ein Treffer liegt nah an einer Feldgrenze. Bitte prüfen.";

    const oeffentlich = treffer.map(function (t) {
      return {
        segment: t.segment, mult: t.mult, punkte: t.punkte, label: t.label,
        radius: t.radius, randabstand: t.randabstand, flaeche: t.flaeche,
        laenge: t.laenge, bildpunkt: t.bildpunkt.slice(), sicher: t.sicher
      };
    });

    return {
      treffer: oeffentlich,
      sicher: !!sicherGesamt,
      hinweis: hinweis,
      warnung: warnung,
      aenderung: Math.round(aenderung * 10000) / 10000,
      bildgroesse: [breite, hoehe]
    };
  }

  /* ---------- Live-Erkennung: ruhige neue Darts einmal melden ---------- */

  function LiveTracker(optionen) {
    const opt = optionen || {};
    this.stabilMs = Math.max(0, Number(opt.stabilMs) || 900);
    this.wegMs = Math.max(0, Number(opt.wegMs) || 1200);
    this.toleranzAnteil = Number(opt.toleranzAnteil) || 0.035;
    this.maxDarts = Math.max(1, Number(opt.maxDarts) || 3);
    this.kandidatAusMs = Math.max(0, Number(opt.kandidatAusMs) || 360);
    this.initialisiert = false;
    this.bekannt = [];
    this.kandidaten = [];
  }

  LiveTracker.prototype.reset = function () {
    this.initialisiert = false;
    this.bekannt = [];
    this.kandidaten = [];
  };

  LiveTracker.prototype.kandidatLoeschen = function () {
    this.kandidaten = [];
  };

  LiveTracker.prototype._toleranz = function (groesse) {
    const w = groesse && groesse[0] ? groesse[0] : 640;
    const h = groesse && groesse[1] ? groesse[1] : 480;
    return Math.max(8, Math.min(w, h) * this.toleranzAnteil);
  };

  LiveTracker.prototype._punkt = function (t) {
    if (!t || !Array.isArray(t.bildpunkt) || t.bildpunkt.length < 2) return null;
    const x = Number(t.bildpunkt[0]), y = Number(t.bildpunkt[1]);
    if (!isFinite(x) || !isFinite(y)) return null;
    return [x, y];
  };

  LiveTracker.prototype._eintrag = function (t, punkt, quelle, now) {
    return {
      segment: t.segment, mult: t.mult, punkte: t.punkte, label: t.label,
      punkt: punkt.slice(), sicher: !!t.sicher, quelle: quelle,
      seit: now, letzteSicht: now, seitWeg: null, labelWechsel: false
    };
  };

  LiveTracker.prototype.update = function (ergebnis, jetzt) {
    const now = typeof jetzt === "number" ? jetzt : Date.now();
    const aus = { neu: [], weg: [], kandidat: null, hinweis: "", fehler: "", bekannt: this.bekannt.length };
    if (!ergebnis) { aus.fehler = "Keine Auswertung."; return aus; }
    if (ergebnis.fehler) {
      this.kandidaten = [];
      aus.fehler = ergebnis.fehler;
      aus.bekannt = this.bekannt.length;
      return aus;
    }
    const treffer = Array.isArray(ergebnis.treffer) ? ergebnis.treffer : [];
    const groesse = Array.isArray(ergebnis.bildgroesse) ? ergebnis.bildgroesse : [640, 480];
    const tol = this._toleranz(groesse);
    const warnung = ergebnis.warnung || (ergebnis.aenderung > 0.24 ? "Das Board hat sich zu stark verändert. Licht prüfen und Referenz neu aufnehmen." : "");
    const sichtbar = treffer.map(function (t) {
      const p = this._punkt(t);
      return p ? { t: t, p: p } : null;
    }, this).filter(Boolean);

    if (!this.initialisiert) {
      // Was beim Start schon im Board steckt, gilt als Bestand und wird nicht eingetragen.
      this.bekannt = sichtbar.slice(0, this.maxDarts).map(function (s) {
        return this._eintrag(s.t, s.p, "start", now);
      }, this);
      this.initialisiert = true;
      aus.bekannt = this.bekannt.length;
      return aus;
    }

    const bekanntFrei = this.bekannt.map(function () { return true; });
    const uebrig = [];
    sichtbar.forEach(function (s) {
      let best = -1, bestD = Infinity;
      for (let i = 0; i < this.bekannt.length; i++) {
        if (!bekanntFrei[i]) continue;
        const b = this.bekannt[i];
        const d = Math.hypot(b.punkt[0] - s.p[0], b.punkt[1] - s.p[1]);
        if (d <= tol && d < bestD) { best = i; bestD = d; }
      }
      if (best >= 0) {
        bekanntFrei[best] = false;
        this.bekannt[best].seitWeg = null;
        this.bekannt[best].letzteSicht = now;
      } else {
        uebrig.push(s);
      }
    }, this);

    // Entfernte Darts: erst nach der Toleranzzeit still zurücksetzen.
    const bleiben = [];
    this.bekannt.forEach(function (b, i) {
      if (bekanntFrei[i]) {
        if (b.seitWeg == null) b.seitWeg = now;
        if (now - b.seitWeg >= this.wegMs) {
          aus.weg.push({ segment: b.segment, mult: b.mult, label: b.label, punkt: b.punkt.slice() });
          return;
        }
      }
      bleiben.push(b);
    }, this);
    this.bekannt = bleiben;

    // Kandidaten für neue Darts: Position und Label müssen ruhig bleiben.
    const kandidatenAlt = this.kandidaten;
    const kandidatenNeu = [];
    kandidatenAlt.forEach(function (k) { k.gesehen = false; });
    uebrig.forEach(function (s) {
      let best = -1, bestD = Infinity;
      for (let i = 0; i < kandidatenAlt.length; i++) {
        const k = kandidatenAlt[i];
        if (k.verbraucht) continue;
        const d = Math.hypot(k.punkt[0] - s.p[0], k.punkt[1] - s.p[1]);
        if (d <= tol && d < bestD) { best = i; bestD = d; }
      }
      if (best >= 0) {
        const k = kandidatenAlt[best];
        k.gesehen = true;
        const labelGleich = k.label === s.t.label && k.segment === s.t.segment && k.mult === s.t.mult;
        if (!labelGleich) {
          k.seit = now;
          k.labelWechsel = true;
        }
        k.segment = s.t.segment;
        k.mult = s.t.mult;
        k.label = s.t.label;
        k.punkte = s.t.punkte;
        k.punkt = s.p.slice();
        k.letzteSicht = now;
        k.sicher = !!s.t.sicher && !warnung && !k.labelWechsel;
        k.treffer = s.t;
        kandidatenNeu.push(k);
      } else {
        kandidatenNeu.push({
          segment: s.t.segment, mult: s.t.mult, label: s.t.label, punkte: s.t.punkte,
          punkt: s.p.slice(), seit: now, letzteSicht: now,
          sicher: !!s.t.sicher && !warnung, labelWechsel: false, treffer: s.t, verbraucht: false, gesehen: true
        });
      }
    }, this);
    // Alte Kandidaten, die kurz nicht gesehen wurden, noch bis kandidatAusMs halten.
    kandidatenAlt.forEach(function (k) {
      if (k.gesehen) return;
      if (now - k.letzteSicht <= this.kandidatAusMs) kandidatenNeu.push(k);
    }, this);
    this.kandidaten = kandidatenNeu;

    // Nur ein neuer Dart pro Auswertung; der am längsten stabile zuerst.
    let emitIdx = -1;
    if (this.bekannt.length < this.maxDarts) {
      let bestSeit = Infinity;
      this.kandidaten.forEach(function (k, i) {
        if (k.verbraucht || !k.gesehen) return;
        if (k.letzteSicht !== now) return;
        if (now - k.seit < this.stabilMs) return;
        if (k.seit < bestSeit) { bestSeit = k.seit; emitIdx = i; }
      }, this);
    }
    if (emitIdx >= 0) {
      const k = this.kandidaten[emitIdx];
      k.verbraucht = true;
      const eintrag = this._eintrag(k.treffer, k.punkt, "live", now);
      eintrag.sicher = !!k.sicher;
      eintrag.labelWechsel = !!k.labelWechsel;
      eintrag.seit = k.seit;
      this.bekannt.push(eintrag);
      aus.neu.push({
        segment: eintrag.segment, mult: eintrag.mult, punkte: eintrag.punkte,
        label: eintrag.label, punkt: eintrag.punkt.slice(), sicher: eintrag.sicher,
        labelWechsel: eintrag.labelWechsel, bildpunkt: eintrag.punkt.slice()
      });
      if (!eintrag.sicher) {
        aus.hinweis = eintrag.labelWechsel
          ? "Die Feldzuordnung war nicht stabil. Bitte prüfen."
          : (warnung || "Ein Treffer liegt nah an einer Feldgrenze. Bitte prüfen.");
      }
    }

    // Kandidaten für die Anzeige (Fortschritt) aufräumen.
    this.kandidaten = this.kandidaten.filter(function (k) { return !k.verbraucht && now - k.letzteSicht <= this.kandidatAusMs; }, this);
    let fortschritt = 0, kLabel = "";
    if (this.bekannt.length < this.maxDarts) {
      this.kandidaten.forEach(function (k) {
        if (k.verbraucht) return;
        const f = Math.max(0, Math.min(1, (now - k.seit) / Math.max(1, this.stabilMs)));
        if (f > fortschritt) { fortschritt = f; kLabel = k.label; }
      }, this);
    }
    if (fortschritt > 0) aus.kandidat = { label: kLabel, fortschritt: Math.round(fortschritt * 100) / 100 };
    aus.bekannt = this.bekannt.length;
    return aus;
  };

  /* ---------- Zeichnen (nur im Browser) ---------- */

  function zeichneBild(img, H, treffer, breite, hoehe) {
    const c = document.createElement("canvas");
    c.width = breite;
    c.height = hoehe;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, breite, hoehe);
    const poly = punkteImBild(H, DOPPEL_AUSSEN, 96);
    if (poly.length >= 3) {
      ctx.beginPath();
      poly.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.closePath();
      ctx.strokeStyle = "#78c850";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const skala = Math.max(1, Math.max(breite, hoehe) / 900);
    treffer.forEach(function (t, i) {
      const x = t.bildpunkt[0], y = t.bildpunkt[1];
      ctx.beginPath();
      ctx.arc(x, y, 7 * skala, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffd700";
      ctx.lineWidth = 2;
      ctx.stroke();
      const text = (i + 1) + " " + t.label;
      ctx.font = "bold " + Math.round(17 * skala) + "px system-ui, sans-serif";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,.8)";
      const tx = Math.min(breite - 4 - ctx.measureText(text).width, Math.max(4, x + 10 * skala));
      const ty = Math.max(18 * skala, y - 10 * skala);
      ctx.strokeText(text, tx, ty);
      ctx.fillStyle = "#ffd700";
      ctx.fillText(text, tx, ty);
    });
    return c.toDataURL("image/jpeg", 0.78);
  }

  function bildLaden(dataUrl) {
    return new Promise(function (resolve, reject) {
      if (typeof dataUrl !== "string" || !/^data:image\//.test(dataUrl)) {
        reject(new Error("Das Bild konnte nicht gelesen werden."));
        return;
      }
      const img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("Das Bild konnte nicht gelesen werden.")); };
      img.src = dataUrl;
    });
  }

  function imageData(img) {
    const w = img.naturalWidth || img.width || 0;
    const h = img.naturalHeight || img.height || 0;
    if (!w || !h) throw new Error("Das Bild ist leer.");
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    return ctx.getImageData(0, 0, w, h);
  }

  /* ---------- Lokaler Server-Ersatz (Android-App) ---------- */

  const KEY_DATEN = "dart-abend-v1";
  const KEY_KALIB = "dart-abend-kamera-kalibrierung-v1";
  const KEY_REFERENZ = "dart-abend-kamera-referenz-v1";
  const KEY_GERAETE = "dart-abend-kamera-geraete-v1";
  const KEY_KALIB_V2 = "dart-abend-kamera-kalibrierung-v2:";
  const KEY_REFERENZ_V2 = "dart-abend-kamera-referenz-v2:";

  function standardDaten() {
    return {
      version: 1,
      namen: [],
      einstellungen: { kamera: { art: "handy", index: 0, url: "" } },
      laufendesSpiel: null,
      verlauf: [],
      turnier: null
    };
  }

  function leseJson(key) {
    try {
      const roh = localStorage.getItem(key);
      return roh ? JSON.parse(roh) : null;
    } catch (e) {
      return null;
    }
  }

  function schreibeJson(key, wert) {
    localStorage.setItem(key, JSON.stringify(wert));
  }

  function antwort(obj, status) {
    const code = status || 200;
    return Promise.resolve({
      ok: code >= 200 && code < 300,
      status: code,
      json: function () { return Promise.resolve(obj); },
      text: function () { return Promise.resolve(JSON.stringify(obj)); }
    });
  }

  function fehlerAntwort(text, status) {
    return antwort({ fehler: text }, status || 400);
  }

  function geraetId(geraet) {
    const roh = typeof geraet === "string" ? geraet : (geraet && typeof geraet === "object" ? geraet.id : "");
    return String(roh == null ? "" : roh).trim().slice(0, 200);
  }

  function geraetName(geraet) {
    const roh = geraet && typeof geraet === "object" ? geraet.name : "";
    return String(roh == null ? "" : roh).trim().slice(0, 120);
  }

  function geraetInfo(geraet) {
    const id = geraetId(geraet);
    if (!id) return null;
    return { id: id, name: geraetName(geraet) };
  }

  function geraeteListe() {
    const liste = leseJson(KEY_GERAETE);
    if (!Array.isArray(liste)) return [];
    return liste.filter(function (x, i, a) { return typeof x === "string" && x && a.indexOf(x) === i; });
  }

  function geraetMerken(id) {
    if (!id) return;
    const liste = geraeteListe();
    if (liste.indexOf(id) >= 0) return;
    liste.push(id);
    try { schreibeJson(KEY_GERAETE, liste); } catch (e) {}
  }

  function kalibrierungAltLaden() {
    const k = leseJson(KEY_KALIB);
    if (!k || !Array.isArray(k.H) || k.H.length !== 3) return null;
    return k;
  }

  function referenzAltLaden() {
    const r = leseJson(KEY_REFERENZ);
    if (!r || typeof r.bild !== "string" || !r.bild) return null;
    return r;
  }

  function kalibrierungLaden(geraet) {
    const id = geraetId(geraet);
    if (!id) return kalibrierungAltLaden();
    const k = leseJson(KEY_KALIB_V2 + encodeURIComponent(id));
    if (k && Array.isArray(k.H) && k.H.length === 3) return k;
    if (geraeteListe().length === 0) return kalibrierungAltLaden();
    return null;
  }

  function referenzLaden(geraet) {
    const id = geraetId(geraet);
    if (!id) return referenzAltLaden();
    const r = leseJson(KEY_REFERENZ_V2 + encodeURIComponent(id));
    if (r && typeof r.bild === "string" && r.bild) return r;
    if (geraeteListe().length === 0) return referenzAltLaden();
    return null;
  }

  function geraetAltUebernehmen(geraet) {
    const info = geraetInfo(geraet);
    if (!info || geraeteListe().length > 0) return;
    const kal = kalibrierungAltLaden();
    if (!kal) return;
    try {
      const kalNeu = Object.assign({}, kal, { geraet: info });
      schreibeJson(KEY_KALIB_V2 + encodeURIComponent(info.id), kalNeu);
      const ref = referenzAltLaden();
      if (ref) {
        schreibeJson(KEY_REFERENZ_V2 + encodeURIComponent(info.id), Object.assign({}, ref, { geraet: info }));
      }
      geraetMerken(info.id);
      schreibeJson(KEY_KALIB, kalNeu);
    } catch (e) {}
  }

  function kameraStatus(geraet) {
    const info = geraetInfo(geraet);
    if (info) geraetAltUebernehmen(info);
    const kal = kalibrierungLaden(info || undefined);
    const ref = referenzLaden(info || undefined);
    const aus = {
      verfuegbar: true,
      laeuft: false,
      fehler: "",
      art: "handy",
      index: 0,
      kalibriert: !!kal,
      referenz: ref ? ref.zeit : null,
      aufloesung: kal && kal.aufloesung ? { breite: kal.aufloesung[0], hoehe: kal.aufloesung[1] } : null
    };
    if (info) aus.geraet = info;
    return aus;
  }

  async function lokaleApi(pfad, init) {
    const methode = String((init && init.method) || "GET").toUpperCase();
    const roh = init && init.body != null ? String(init.body) : "";
    let payload = {};
    if (roh) {
      try { payload = JSON.parse(roh); } catch (e) { payload = null; }
    }
    const pfadText = String(pfad || "");
    const fragePos = pfadText.indexOf("?");
    const basis = fragePos >= 0 ? pfadText.slice(0, fragePos) : pfadText;
    const query = {};
    if (fragePos >= 0) {
      try {
        new URLSearchParams(pfadText.slice(fragePos + 1)).forEach(function (v, k) { query[k] = v; });
      } catch (e) {}
    }

    if (basis === "api/state") {
      if (methode === "GET") return antwort(leseJson(KEY_DATEN) || standardDaten());
      if (!payload || typeof payload !== "object" || !("version" in payload)) {
        return fehlerAntwort("Die Spieldaten sind ungültig.");
      }
      try {
        schreibeJson(KEY_DATEN, payload);
      } catch (e) {
        return fehlerAntwort("Speichern auf dem Handy hat nicht geklappt. Der Speicher ist voll.", 500);
      }
      return antwort({ ok: true });
    }

    if (basis === "api/info") {
      return antwort({
        pfad: "Nur auf diesem Handy",
        datei: "Handy-Speicher",
        version: VERSION,
        warnung: "",
        sicherungen: 0,
        kamera: kameraStatus(),
        handy_url: ""
      });
    }

    if (basis === "api/kamera/live") {
      const gi = geraetInfo({ id: query.geraet || "", name: query.name || "" });
      if (gi) geraetAltUebernehmen(gi);
      const kal = kalibrierungLaden(gi || undefined);
      if (!kal) return fehlerAntwort("Das Board ist noch nicht eingerichtet.");
      const ref = referenzLaden(gi || undefined);
      if (!ref) return fehlerAntwort("Es gibt noch keine Referenz vom leeren Board.");
      const aus = {
        ok: true,
        H: kal.H,
        aufloesung: kal.aufloesung || null,
        kalibrierung: kal.zeit || "",
        referenz: { bild: ref.bild, zeit: ref.zeit || "", aufloesung: ref.aufloesung || null }
      };
      if (gi) aus.geraet = kal.geraet || gi;
      return antwort(aus);
    }

    if (basis === "api/kamera/status") {
      return antwort(kameraStatus(query.geraet ? { id: query.geraet, name: query.name || "" } : undefined));
    }
    if (basis === "api/kamera/stoppen") return antwort({ ok: true, kamera: kameraStatus() });
    if (basis === "api/kamera/quelle") return antwort({ ok: true, kamera: kameraStatus() });
    if (basis === "api/kamera/suchen") {
      return antwort({ ok: false, fehler: "Auf dem Handy wird direkt die Handy-Kamera benutzt.", kamera: kameraStatus() });
    }

    if (basis === "api/kamera/einrichten") {
      if (!payload || typeof payload !== "object") return fehlerAntwort("Die Anfrage ist ungültig.");
      let H;
      try {
        H = kalibrieren(payload.punkte);
      } catch (e) {
        return fehlerAntwort(e.message || "Die Kalibrierung hat nicht geklappt.");
      }
      if (!payload.bild) return fehlerAntwort("Kein Kamerabild. Bitte ein Foto vom Board machen.");
      let bild;
      try {
        const img = await bildLaden(payload.bild);
        bild = imageData(img);
      } catch (e) {
        return fehlerAntwort(e.message || "Das Bild konnte nicht gelesen werden.");
      }
      const gi = geraetInfo(payload.geraet);
      const info = {
        H: H,
        punkte: payload.punkte,
        zeit: new Date().toISOString(),
        aufloesung: [bild.width, bild.height]
      };
      if (gi) info.geraet = gi;
      try {
        if (gi) {
          schreibeJson(KEY_KALIB_V2 + encodeURIComponent(gi.id), info);
          geraetMerken(gi.id);
          localStorage.removeItem(KEY_REFERENZ_V2 + encodeURIComponent(gi.id));
        }
        schreibeJson(KEY_KALIB, info);
        localStorage.removeItem(KEY_REFERENZ);
      } catch (e) {
        return fehlerAntwort("Die Kalibrierung konnte nicht gespeichert werden. Der Speicher ist voll.", 500);
      }
      return antwort({ ok: true, kamera: kameraStatus(gi || undefined), geraet: gi });
    }

    if (basis === "api/kamera/referenz") {
      const gi = geraetInfo(payload && payload.geraet);
      if (gi) geraetAltUebernehmen(gi);
      const kal = kalibrierungLaden(gi || undefined);
      if (!kal) return fehlerAntwort("Bitte zuerst das Board einrichten (vier Punkte tippen).");
      if (!payload || !payload.bild) return fehlerAntwort("Kein Kamerabild. Bitte ein Foto vom leeren Board machen.");
      let bild;
      try {
        const img = await bildLaden(payload.bild);
        bild = imageData(img);
      } catch (e) {
        return fehlerAntwort(e.message || "Das Bild konnte nicht gelesen werden.");
      }
      const daten = { bild: payload.bild, zeit: new Date().toISOString(), aufloesung: [bild.width, bild.height] };
      if (gi) daten.geraet = gi;
      try {
        if (gi) {
          schreibeJson(KEY_REFERENZ_V2 + encodeURIComponent(gi.id), daten);
          geraetMerken(gi.id);
          schreibeJson(KEY_KALIB, kal);
        }
        schreibeJson(KEY_REFERENZ, daten);
      } catch (e) {
        return fehlerAntwort("Die Referenz konnte nicht gespeichert werden. Der Speicher ist voll. Bitte Kamera zurücksetzen.", 500);
      }
      return antwort({ ok: true, kamera: kameraStatus(gi || undefined), geraet: gi });
    }

    if (basis === "api/kamera/zuruecksetzen") {
      const gi = geraetInfo(payload && payload.geraet) || geraetInfo({ id: query.geraet || "", name: query.name || "" });
      try {
        if (gi) {
          localStorage.removeItem(KEY_KALIB_V2 + encodeURIComponent(gi.id));
          localStorage.removeItem(KEY_REFERENZ_V2 + encodeURIComponent(gi.id));
          const rest = geraeteListe().filter(function (x) { return x !== gi.id; });
          if (rest.length) schreibeJson(KEY_GERAETE, rest);
          else localStorage.removeItem(KEY_GERAETE);
          const altKal = leseJson(KEY_KALIB);
          const altId = altKal && altKal.geraet ? geraetId(altKal.geraet) : "";
          if (!altId || altId === gi.id || rest.length === 0) {
            localStorage.removeItem(KEY_KALIB);
            localStorage.removeItem(KEY_REFERENZ);
          }
        } else {
          geraeteListe().forEach(function (id) {
            localStorage.removeItem(KEY_KALIB_V2 + encodeURIComponent(id));
            localStorage.removeItem(KEY_REFERENZ_V2 + encodeURIComponent(id));
          });
          localStorage.removeItem(KEY_GERAETE);
          localStorage.removeItem(KEY_KALIB);
          localStorage.removeItem(KEY_REFERENZ);
        }
      } catch (e) {}
      return antwort({ ok: true, kamera: kameraStatus(gi || undefined), geraet: gi });
    }

    if (basis === "api/kamera/pruefen") {
      const gi = geraetInfo(payload && payload.geraet);
      const kal = kalibrierungLaden(gi || undefined);
      if (!kal) return fehlerAntwort("Das Board ist noch nicht eingerichtet.");
      const ref = referenzLaden(gi || undefined);
      if (!ref) return fehlerAntwort("Es gibt noch keine Referenz vom leeren Board.");
      if (!payload || !payload.bild) return fehlerAntwort("Kein Kamerabild. Bitte ein Foto vom Board machen.");
      let scanImg, scanData, refData;
      try {
        scanImg = await bildLaden(payload.bild);
        scanData = imageData(scanImg);
        const refImg = await bildLaden(ref.bild);
        refData = imageData(refImg);
      } catch (e) {
        return fehlerAntwort(e.message || "Das Bild konnte nicht gelesen werden.");
      }
      try {
        const H = HfuerGroesse(kal.H, kal.aufloesung, scanData.width, scanData.height);
        const ergebnis = erkennenKern(scanData, refData, H);
        if (ergebnis.fehler) return fehlerAntwort(ergebnis.fehler);
        const overlay = zeichneBild(scanImg, H, ergebnis.treffer, scanData.width, scanData.height);
        return antwort({
          treffer: ergebnis.treffer,
          sicher: ergebnis.sicher,
          hinweis: ergebnis.hinweis,
          aenderung: ergebnis.aenderung,
          bildgroesse: ergebnis.bildgroesse,
          bild_url: overlay
        });
      } catch (e) {
        return fehlerAntwort("Die Erkennung ist fehlgeschlagen.");
      }
    }

    return fehlerAntwort("Nicht gefunden.", 404);
  }

  function starte() {
    if (root.DART_LOKAL) return;
    root.DART_LOKAL = true;
    try {
      if (root.document && root.document.documentElement && typeof root.location !== "undefined") {
        const p = new URLSearchParams(root.location.search);
        if (p.get("apk") === "1") root.document.documentElement.setAttribute("data-apk", "1");
      }
    } catch (e) {}
    const echterFetch = root.fetch ? root.fetch.bind(root) : null;
    root.fetch = function (input, init) {
      let url = "";
      if (typeof input === "string") url = input;
      else if (input && typeof input.url === "string") url = input.url;
      else if (input && typeof input.href === "string") url = input.href;
      let pfad = url.split("#")[0];
      if (pfad.indexOf("/") === 0) pfad = pfad.slice(1);
      if (pfad.indexOf("?") === 0) pfad = "api/placeholder" + pfad;
      if (pfad.indexOf("api/") === 0) {
        let versprechen;
        try {
          versprechen = lokaleApi(pfad, init || {});
        } catch (e) {
          versprechen = Promise.resolve(fehlerAntwort("Die App hat einen Fehler gemeldet.", 500));
        }
        return versprechen.catch(function () {
          return fehlerAntwort("Die App hat einen Fehler gemeldet.", 500);
        });
      }
      if (echterFetch) return echterFetch(input, init);
      return Promise.reject(new Error("Netzwerk nicht verfügbar."));
    };
  }

  return {
    Vision: {
      feldAusMm: feldAusMm,
      kalibrieren: kalibrieren,
      bildZuMm: bildZuMm,
      punkteImBild: punkteImBild,
      HfuerGroesse: HfuerGroesse,
      erkennenKern: erkennenKern,
      bildLaden: bildLaden,
      imageData: imageData
    },
    LiveTracker: LiveTracker,
    starte: starte
  };
});
