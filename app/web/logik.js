/* FlightBull – reine Spiellogik.
   Läuft im Browser (window.Logik) und in Node für die Tests. */
(function (root, factory) {
  const Logik = factory();
  if (typeof module === "object" && module.exports) module.exports = Logik;
  else root.Logik = Logik;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SEGMENTE = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  const CRICKET_ZAHLEN = [20, 19, 18, 17, 16, 15, 25];
  const UHR_ZIELE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25];
  const KILLER_ZAHLEN = [20, 19, 18, 17, 16, 15, 14, 13];
  const KILLER_LEBEN = 5;
  const TRAINING121_START = 121;
  const TRAINING121_DARTS = 9;
  const TRAINING121_VERSUCHE = 10;
  const BOBS_START = 27;
  const CATCH_VON = 61;
  const CATCH_BIS = 100;
  const SHANGHAI_RUNDEN = 20;
  const FESTE_MODI = ["shanghai", "bobs27", "catch40", "training121"];
  const WURFBILD_MODI = ["x01", "clock", "bobs27", "catch40", "shanghai", "training121"];
  const HANDICAP_MAX_EXTRA = 2;
  const ZUG_ENDE_SEKUNDEN = 4;

  function istFesterModus(modus) {
    return FESTE_MODI.indexOf(modus) >= 0;
  }

  function leererWurfbild() {
    return { gesamt: 0, daneben: 0, seg: {} };
  }

  function dartsProAufnahme(spiel, p) {
    if (!spiel || spiel.modus !== "x01" || !p) return 3;
    const extra = Math.max(0, Math.min(HANDICAP_MAX_EXTRA, Math.floor(Number(p.extraDarts) || 0)));
    return 3 + extra;
  }

  const MODUS_NAME = {
    x01: "501/301",
    cricket: "Cricket",
    clock: "Around the Clock",
    killer: "Killer",
    elimination: "Elimination",
    shanghai: "Shanghai",
    bobs27: "Bob's 27",
    catch40: "Catch 40",
    "x01-teams": "X01 Teams",
    training121: "121"
  };

  function modusName(spiel) {
    if (!spiel) return "";
    const e = spiel.einstellungen || {};
    if (spiel.modus === "clock" && e.nurDoppel) return "Doppel-Training";
    if (spiel.modus === "cricket" && e.variante === "cutthroat") return "Cricket · Cut Throat";
    return MODUS_NAME[spiel.modus] || spiel.modus || "";
  }

  function istTeamModus(spiel) {
    return !!spiel && spiel.modus === "x01-teams";
  }

  function teamPunkte(spiel, team, wert) {
    spiel.spieler.forEach(function (p, i) { if (i % 2 === team) p.punkte = wert; });
  }

  function teamEingestiegen(spiel, team, an) {
    spiel.spieler.forEach(function (p, i) { if (i % 2 === team) p.eingestiegen = !!an; });
  }

  function teamLegs(spiel, team) {
    return spiel.spieler.reduce(function (summe, p, i) {
      return summe + (i % 2 === team ? p.legs || 0 : 0);
    }, 0);
  }

  function alleFertig(spiel) {
    return spiel.spieler.every(function (p) { return !!p.fertig; });
  }

  function besterIndex(spiel, feld) {
    let best = 0;
    spiel.spieler.forEach(function (p, i) {
      if ((p[feld] || 0) > (spiel.spieler[best][feld] || 0)) best = i;
    });
    return best;
  }

  function spielerRaus(spiel, p) {
    if (spiel.modus === "killer") return p.leben <= 0;
    if (istFesterModus(spiel.modus)) return !!p.fertig;
    return false;
  }

  /* ---------- Bots ---------- */

  const BOT_STUFEN = {
    1: { name: "Leicht", sigma: 28, doppel: 1, checkout: 1, elo: 900 },
    2: { name: "Mittel", sigma: 17, doppel: 1, checkout: 1, elo: 1200 },
    3: { name: "Stark", sigma: 9, doppel: 1, checkout: 1, elo: 1500 }
  };

  /* Benannte Bot-Reihe: eigene Namen, Profile und klar steigende Stärke.
     sigma = Streuung in mm (kleiner = genauer), doppel = Doppel-Trefferfaktor,
     checkout = Checkout-Qualität (wirkt auf Finishes). Elo bleibt fest. */
  const BOT_REIHE = [
    { name: "Milo Mücke", elo: 760, stufe: 1, sigma: 40, doppel: 0.45, checkout: 0.55, profil: "Frisch am Board. Wirft gern auf die 20, landet aber oft daneben." },
    { name: "Toni Tüftler", elo: 850, stufe: 1, sigma: 33, doppel: 0.55, checkout: 0.65, profil: "Probiert jeden Checkout-Weg aus – auch wenn der Umweg länger ist." },
    { name: "Lena Locker", elo: 950, stufe: 1, sigma: 26, doppel: 0.68, checkout: 0.78, profil: "Nimmt jeden Wurf mit Humor. Trifft öfter, sobald sie warmgelaufen ist." },
    { name: "Ben Bumerang", elo: 1050, stufe: 2, sigma: 21.5, doppel: 0.8, checkout: 0.86, profil: "Wirft schnell und findet meistens zurück ins Feld. Solider Freizeitgegner." },
    { name: "Nora Nervenstark", elo: 1150, stufe: 2, sigma: 18, doppel: 0.95, checkout: 0.95, profil: "Bleibt unter Druck ruhig. Ihre Doppel sitzen öfter als ihr Punktspiel." },
    { name: "Paul Präzise", elo: 1250, stufe: 2, sigma: 14.5, doppel: 1.0, checkout: 1.0, profil: "Sauberer Wurf, klare Linie. Kaum Streuung, aber wenig Risiko." },
    { name: "Sven Scharf", elo: 1350, stufe: 3, sigma: 12.5, doppel: 1.1, checkout: 1.05, profil: "Zielt auf die Triples und bestraft kleine Fehler sofort." },
    { name: "Mara Meisterhand", elo: 1450, stufe: 3, sigma: 10.5, doppel: 1.18, checkout: 1.1, profil: "Erfahrene Vereinspielerin. Scoret konstant und checkt zuverlässig." },
    { name: "Kai Kontrolliert", elo: 1540, stufe: 3, sigma: 9.6, doppel: 1.22, checkout: 1.12, profil: "Spielt jedes Leg ruhig herunter und lässt sich nicht aus der Fassung bringen." },
    { name: "Ida Eisern", elo: 1630, stufe: 3, sigma: 9.0, doppel: 1.26, checkout: 1.15, profil: "Harte Finishes, kühler Kopf. Doppel sind ihre Spezialität." },
    { name: "Oskar Ohnefehler", elo: 1720, stufe: 3, sigma: 8.6, doppel: 1.3, checkout: 1.17, profil: "Kaum Busts, kaum Streuung. Gegen ihn muss man selbst fehlerfrei spielen." },
    { name: "Zara Zen", elo: 1810, stufe: 3, sigma: 7.9, doppel: 1.34, checkout: 1.18, profil: "Die stärkste Hausmarke: präzise auf die 20, eiskalt auf die Doppel." }
  ];

  /* Pro-Bots nach öffentlichen Saisonwerten (OcheData 2025/2026, Sporting News 2025).
     avg = 3-Dart-Average, checkoutQuote in %, rate180 = 180er pro Leg.
     Werte sind Näherungen; naeherung markiert geschätzte Einzelwerte. */
  const PRO_BOTS = [
    { name: "Luke Littler", elo: 1880, sigma: 6.9, doppel: 1.45, checkout: 1.12, avg: 101.04, checkoutQuote: 43.9, rate180: 0.445, quelle: "OcheData 2025/2026", naeherung: false, naeherungHinweis: "", profil: "Junger Weltklassespieler: höchster Average, viele 180er, eiskalter Checkout." },
    { name: "Luke Humphries", elo: 1825, sigma: 7.2, doppel: 1.42, checkout: 1.1, avg: 98.78, checkoutQuote: 41.3, rate180: 0.337, quelle: "OcheData 2025", naeherung: false, naeherungHinweis: "", profil: "Weltmeister 2024: konstant hoher Score und starke Finishes." },
    { name: "Gian van Veen", elo: 1818, sigma: 7.3, doppel: 1.46, checkout: 1.14, avg: 98.54, checkoutQuote: 46.5, rate180: 0.30, quelle: "OcheData 2025", naeherung: true, naeherungHinweis: "180-Rate geschätzt", profil: "Niederländisches Ausnahmetalent mit sehr hoher Checkout-Quote." },
    { name: "Gerwyn Price", elo: 1812, sigma: 7.3, doppel: 1.4, checkout: 1.1, avg: 98.43, checkoutQuote: 41.7, rate180: 0.318, quelle: "OcheData 2025", naeherung: false, naeherungHinweis: "", profil: "Der „Iceman“: wuchtiger Score und routinierte Doppel." },
    { name: "Stephen Bunting", elo: 1808, sigma: 7.35, doppel: 1.38, checkout: 1.08, avg: 98.39, checkoutQuote: 40.0, rate180: 0.28, quelle: "OcheData 2025", naeherung: true, naeherungHinweis: "Checkout-Quote und 180-Rate geschätzt", profil: "„The Bullet“: schneller Rhythmus und starkes Punktspiel." },
    { name: "Josh Rock", elo: 1804, sigma: 7.35, doppel: 1.38, checkout: 1.08, avg: 98.36, checkoutQuote: 40.3, rate180: 0.29, quelle: "OcheData 2025", naeherung: true, naeherungHinweis: "180-Rate geschätzt", profil: "„Rocky“: jung, aggressiv, viele 180er." },
    { name: "Chris Dobey", elo: 1788, sigma: 7.5, doppel: 1.33, checkout: 1.05, avg: 97.87, checkoutQuote: 35.0, rate180: 0.30, quelle: "OcheData 2025/2026", naeherung: true, naeherungHinweis: "180-Rate geschätzt; Average 2026, Checkout-Quote 2025", profil: "„Hollywood“: konstantes Punktspiel und ruhige Finishes." },
    { name: "Gary Anderson", elo: 1782, sigma: 7.55, doppel: 1.33, checkout: 1.05, avg: 97.63, checkoutQuote: 40.4, rate180: 0.25, quelle: "OcheData 2026", naeherung: true, naeherungHinweis: "180-Rate geschätzt; Average 2026", profil: "„The Flying Scotsman“: erfahrener Champion mit sauberem Wurf." },
    { name: "Michael van Gerwen", elo: 1768, sigma: 7.65, doppel: 1.38, checkout: 1.1, avg: 97.08, checkoutQuote: 42.3, rate180: 0.286, quelle: "OcheData 2025", naeherung: false, naeherungHinweis: "", profil: "Niederländische Legende: hohes Tempo und gefürchtete Checkouts." },
    { name: "Rob Cross", elo: 1748, sigma: 7.8, doppel: 1.31, checkout: 1.05, avg: 96.22, checkoutQuote: 40.7, rate180: 0.220, quelle: "OcheData 2025", naeherung: false, naeherungHinweis: "", profil: "„Voltage“: ehemaliger Weltmeister mit starker Konstanz." },
    { name: "Damon Heta", elo: 1735, sigma: 7.95, doppel: 1.34, checkout: 1.08, avg: 95.8, checkoutQuote: 43.6, rate180: 0.222, quelle: "OcheData 2025", naeherung: true, naeherungHinweis: "Average geschätzt", profil: "„The Heat“: publikumsnah und stark auf die Doppel." },
    { name: "Nathan Aspinall", elo: 1728, sigma: 8.0, doppel: 1.3, checkout: 1.05, avg: 95.81, checkoutQuote: 38.5, rate180: 0.371, quelle: "OcheData 2025", naeherung: false, naeherungHinweis: "", profil: "„The Asp“: kämpferisch, viele 180er, unangenehmer Gegner." }
  ];

  const PRO_BOT_HINWEIS = "Werte beruhen auf öffentlichen Statistiken (OcheData 2025/2026, Sporting News) und sind Näherungen.";

  /* Genau ein Profi-Bot bleibt als Gratis-Test spielbar, alle anderen brauchen Pro. */
  const PRO_FREIER_BOT = "Luke Littler";
  const EIGENE_BOTS_MAX = 20;
  const EIGENE_BOT_AVG_MIN = 30;
  const EIGENE_BOT_AVG_MAX = 120;
  let EIGENE_BOTS = [];

  const BOT_AVATARE = {
    "Milo Mücke": "milo-meucke",
    "Toni Tüftler": "toni-tueftler",
    "Lena Locker": "lena-locker",
    "Ben Bumerang": "ben-bumerang",
    "Nora Nervenstark": "nora-nervenstark",
    "Paul Präzise": "paul-praezise",
    "Sven Scharf": "sven-scharf",
    "Mara Meisterhand": "mara-meisterhand",
    "Kai Kontrolliert": "kai-kontrolliert",
    "Ida Eisern": "ida-eisern",
    "Oskar Ohnefehler": "oskar-ohnefehler",
    "Zara Zen": "zara-zen",
    "Luke Littler": "luke-littler",
    "Luke Humphries": "luke-humphries",
    "Gian van Veen": "gian-van-veen",
    "Gerwyn Price": "gerwyn-price",
    "Stephen Bunting": "stephen-bunting",
    "Josh Rock": "josh-rock",
    "Chris Dobey": "chris-dobey",
    "Gary Anderson": "gary-anderson",
    "Michael van Gerwen": "michael-van-gerwen",
    "Rob Cross": "rob-cross",
    "Damon Heta": "damon-heta",
    "Nathan Aspinall": "nathan-aspinall"
  };

  function botAvatar(name) {
    const roh = String(name || "").trim();
    const m = /^Bot (Leicht|Mittel|Stark)(?: \d+)?$/.exec(roh);
    if (m) return "avatars/bot-" + m[1].toLowerCase() + ".svg";
    if (BOT_AVATARE[roh]) return "avatars/" + BOT_AVATARE[roh] + ".svg";
    if (eigeneBotInfo(roh)) return "avatars/eigener-bot.svg";
    return "";
  }

  function coachAvatar() {
    return "avatars/coach.svg";
  }

  function eigeneBotDaten(avg) {
    const a = Math.max(EIGENE_BOT_AVG_MIN, Math.min(EIGENE_BOT_AVG_MAX, Number(avg) || 60));
    const elo = Math.max(600, Math.min(2100, Math.round(760 + (a - 45) * 20)));
    const sigma = Math.max(6.5, Math.min(45, 45 * Math.exp(-(a - 35) / 28)));
    const doppel = Math.max(0.4, Math.min(1.45, 0.45 + (a - 40) * 0.015));
    const checkout = Math.max(0.5, Math.min(1.3, 0.55 + (a - 40) * 0.012));
    return {
      avg: Math.round(a * 10) / 10,
      elo: elo,
      sigma: Math.round(sigma * 100) / 100,
      doppel: Math.round(doppel * 100) / 100,
      checkout: Math.round(checkout * 100) / 100,
      rate180: Math.round(Math.max(0.01, (a - 35) * 0.0065) * 1000) / 1000,
      checkoutQuote: Math.round((20 + doppel * 16) * 10) / 10
    };
  }

  function normalisiereEigeneBots(liste) {
    const gesehen = {};
    return (Array.isArray(liste) ? liste : []).filter(function (b) {
      return b && typeof b === "object" && typeof b.name === "string" && b.name.trim();
    }).map(function (b, i) {
      const name = b.name.trim().slice(0, 18);
      const schluessel = name.toLowerCase();
      if (gesehen[schluessel] || !name) return null;
      gesehen[schluessel] = true;
      const avg = Number(b.avg);
      return {
        id: typeof b.id === "string" && b.id ? b.id : "eigener-" + i,
        name: name,
        avg: Math.round(Math.max(EIGENE_BOT_AVG_MIN, Math.min(EIGENE_BOT_AVG_MAX, isFinite(avg) ? avg : 60)) * 10) / 10,
        erstellt: typeof b.erstellt === "string" ? b.erstellt : new Date().toISOString()
      };
    }).filter(Boolean).slice(0, EIGENE_BOTS_MAX);
  }

  function setzeEigeneBots(liste) {
    EIGENE_BOTS = normalisiereEigeneBots(liste);
    return EIGENE_BOTS;
  }

  function eigeneBots() {
    return EIGENE_BOTS.slice();
  }

  function eigeneBotBauen(name, avg, vorhandene, opt) {
    opt = opt || {};
    const roh = String(name || "").trim().replace(/\s+/g, " ");
    if (roh.length < 2 || roh.length > 18) return { ok: false, fehler: "Der Name muss 2 bis 18 Zeichen lang sein." };
    if (/^Bot (Leicht|Mittel|Stark)/i.test(roh)) return { ok: false, fehler: "Dieser Name gehört zu den Trainings-Bots." };
    const alle = (Array.isArray(vorhandene) ? vorhandene : []).map(function (n) { return String(n || "").trim().toLowerCase(); });
    ['Milo Mücke', 'Toni Tüftler', 'Lena Locker', 'Ben Bumerang', 'Nora Nervenstark', 'Paul Präzise', 'Sven Scharf', 'Mara Meisterhand', 'Kai Kontrolliert', 'Ida Eisern', 'Oskar Ohnefehler', 'Zara Zen', 'Bot Leicht', 'Bot Mittel', 'Bot Stark'].concat(PRO_BOTS.map(function (b) { return b.name; })).forEach(function (n) { alle.push(n.toLowerCase()); });
    if (alle.indexOf(roh.toLowerCase()) >= 0) return { ok: false, fehler: "Dieser Name ist schon vergeben." };
    const zahl = Number(String(avg == null ? "" : avg).replace(",", "."));
    if (!isFinite(zahl) || zahl < EIGENE_BOT_AVG_MIN || zahl > EIGENE_BOT_AVG_MAX) return { ok: false, fehler: "Der Average muss zwischen " + EIGENE_BOT_AVG_MIN + " und " + EIGENE_BOT_AVG_MAX + " liegen." };
    if (EIGENE_BOTS.length >= EIGENE_BOTS_MAX) return { ok: false, fehler: "Höchstens " + EIGENE_BOTS_MAX + " eigene Bots." };
    const d = eigeneBotDaten(zahl);
    return {
      ok: true,
      bot: { id: typeof opt.id === "string" && opt.id ? opt.id : "eigener-" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), name: roh, avg: d.avg, erstellt: new Date().toISOString() }
    };
  }

  function eigeneBotInfo(name) {
    const roh = String(name || "").trim();
    for (let i = 0; i < EIGENE_BOTS.length; i++) {
      if (EIGENE_BOTS[i].name === roh) {
        const d = eigeneBotDaten(EIGENE_BOTS[i].avg);
        return {
          name: roh, stufe: 3, stufeName: "Eigener Bot", eigene: true, pro: false,
          avg: d.avg, elo: d.elo, sigma: d.sigma, doppel: d.doppel, checkout: d.checkout,
          rate180: d.rate180, checkoutQuote: d.checkoutQuote,
          profil: "Eigener Trainings-Bot mit Average " + d.avg + ".", quelle: "Eigener Bot"
        };
      }
    }
    return null;
  }

  function istEigenerBot(name) {
    return !!eigeneBotInfo(name);
  }

  function botGesperrt(name, proAktiv) {
    if (proAktiv) return false;
    const info = botInfo(name);
    if (!info) return false;
    if (info.eigene) return true;
    return !!info.pro && info.name !== PRO_FREIER_BOT;
  }

  function botReihe() {
    return BOT_REIHE.map(function (b) { return Object.assign({ pro: false, bot: true, stufeName: BOT_STUFEN[b.stufe].name }, b); });
  }

  function proBots() {
    return PRO_BOTS.map(function (b) { return Object.assign({ pro: true, bot: true, stufe: 3, stufeName: "Profi" }, b); });
  }

  function botInfo(name) {
    const roh = String(name || "").trim();
    const m = /^Bot (Leicht|Mittel|Stark)(?: \d+)?$/.exec(roh);
    if (m) {
      const stufe = m[1] === "Leicht" ? 1 : m[1] === "Stark" ? 3 : 2;
      const s = BOT_STUFEN[stufe];
      return { name: roh, stufe: stufe, stufeName: m[1], elo: s.elo, sigma: s.sigma, doppel: s.doppel, checkout: s.checkout, pro: false, profil: "", quelle: "" };
    }
    const alle = BOT_REIHE.concat(PRO_BOTS);
    for (let i = 0; i < alle.length; i++) {
      if (alle[i].name === roh) {
        const b = alle[i];
        const pro = !!(b.avg || b.checkoutQuote || b.rate180);
        return Object.assign({ stufe: pro ? 3 : 2 }, b, { bot: true, pro: pro, stufeName: pro ? "Profi" : BOT_STUFEN[b.stufe].name });
      }
    }
    const eigen = eigeneBotInfo(roh);
    if (eigen) return eigen;
    return null;
  }

  function istBotName(name) {
    return !!botInfo(name);
  }

  function botName(stufe, vorhandene) {
    const nr = BOT_STUFEN[Number(stufe)] ? Number(stufe) : 2;
    const basis = "Bot " + BOT_STUFEN[nr].name;
    const namen = (vorhandene || []).map(function (n) { return typeof n === "string" ? n : (n && n.name) || ""; });
    if (namen.indexOf(basis) < 0) return basis;
    for (let i = 2; i < 100; i++) {
      if (namen.indexOf(basis + " " + i) < 0) return basis + " " + i;
    }
    return basis + " " + Date.now();
  }

  /* Würde ein Dart an dieser Stelle (Millimeter, Mitte = 0,0, y nach oben) landen? */
  function feldAusWurf(x, y) {
    const r = Math.hypot(x, y);
    if (r > 170) return { daneben: true };
    const winkel = ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
    const idx = Math.floor((winkel + 9) / 18) % 20;
    const seg = SEGMENTE[idx];
    if (r <= 6.35) return { segment: 25, mult: 2 };
    if (r <= 15.9) return { segment: 25, mult: 1 };
    if (r > 162) return { segment: seg, mult: 2 };
    if (r >= 99 && r <= 107) return { segment: seg, mult: 3 };
    return { segment: seg, mult: 1 };
  }

  function botZiel(spiel, p) {
    if (spiel.modus === "x01" || spiel.modus === "elimination" || spiel.modus === "x01-teams") {
      if (spiel.einstellungen.doubleIn && !p.eingestiegen) return { segment: 20, mult: 2 };
      const weg = checkout(p.punkte, spiel.einstellungen.doubleOut);
      if (weg) return { segment: weg[0].segment, mult: weg[0].mult };
      return { segment: 20, mult: 3 };
    }
    if (spiel.modus === "shanghai") {
      const ziel = p.ziel || 1;
      if (!p.shS) return { segment: ziel, mult: 1 };
      if (!p.shD) return { segment: ziel, mult: 2 };
      return { segment: ziel, mult: 3 };
    }
    if (spiel.modus === "bobs27") {
      if (p.ziel <= 19) return { segment: p.ziel + 1, mult: 2 };
      return { segment: 25, mult: 2 };
    }
    if (spiel.modus === "catch40" || spiel.modus === "training121") {
      const weg = checkout(p.punkte, true);
      if (weg) return { segment: weg[0].segment, mult: weg[0].mult };
      return { segment: 20, mult: 3 };
    }
    if (spiel.modus === "cricket") {
      for (let i = 0; i < CRICKET_ZAHLEN.length; i++) {
        const n = CRICKET_ZAHLEN[i];
        if ((p.marks[String(n)] || 0) < 3) return { segment: n, mult: n === 25 ? 2 : 3 };
      }
      for (let i = 0; i < CRICKET_ZAHLEN.length; i++) {
        const n = CRICKET_ZAHLEN[i];
        const offen = spiel.spieler.some(function (q, j) {
          return j !== spiel.aktiv && (q.marks[String(n)] || 0) < 3;
        });
        if (offen) return { segment: n, mult: n === 25 ? 2 : 3 };
      }
      return { segment: 20, mult: 3 };
    }
    if (spiel.modus === "clock") {
      const ziel = UHR_ZIELE[p.ziel];
      if (ziel == null) return { segment: 20, mult: 1 };
      const doppel = !!spiel.einstellungen.nurDoppel;
      if (ziel === 25) return { segment: 25, mult: doppel ? 2 : 1 };
      return { segment: ziel, mult: doppel ? 2 : 1 };
    }
    if (spiel.modus === "killer") {
      if (!p.killer) return { segment: p.zahl, mult: 1 };
      let opfer = null;
      spiel.spieler.forEach(function (q, i) {
        if (i === spiel.aktiv || q.leben <= 0) return;
        if (!opfer || q.leben < opfer.leben) opfer = q;
      });
      if (opfer) return { segment: opfer.zahl, mult: 3 };
      return { segment: p.zahl, mult: 1 };
    }
    return { segment: 20, mult: 1 };
  }

  function zufallGauss(rng) {
    let u = 0;
    let v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /** Ein Dart eines Bots. rng ist optional (für Tests). */
  function botWurf(spiel, rng) {
    const zufall = typeof rng === "function" ? rng : Math.random;
    const p = spiel.spieler[spiel.aktiv];
    if (!p) return { daneben: true };
    const info = botInfo(p.name);
    const stufe = BOT_STUFEN[p.stufe] ? p.stufe : (info && BOT_STUFEN[info.stufe] ? info.stufe : 2);
    const basis = BOT_STUFEN[stufe];
    const sigma = info && typeof info.sigma === "number" ? info.sigma : basis.sigma;
    const doppelF = info && typeof info.doppel === "number" ? info.doppel : 1;
    const checkoutF = info && typeof info.checkout === "number" ? info.checkout : 1;
    const ziel = botZiel(spiel, p);
    let r = 0;
    let winkel = 0;
    if (ziel.segment === 25) {
      r = 0;
      winkel = zufall() * 360;
    } else {
      const idx = SEGMENTE.indexOf(ziel.segment);
      winkel = (idx < 0 ? 0 : idx) * 18;
      r = ziel.mult === 3 ? 103 : ziel.mult === 2 ? 166 : 130;
    }
    const a = (winkel * Math.PI) / 180;
    const sigmaEff = ziel.mult === 2 ? sigma / Math.max(0.25, doppelF * checkoutF) : sigma;
    const x = Math.sin(a) * r + zufallGauss(zufall) * sigmaEff;
    const y = Math.cos(a) * r + zufallGauss(zufall) * sigmaEff;
    return feldAusWurf(x, y);
  }

  /* ---------- Elo wie im Schach ---------- */

  const ELO_START = 1200;
  const ELO_K = 32;
  const ELO_K_NEU = 40;
  const ELO_NEU_SPIELE = 10;

  function eloStart(name) {
    const info = botInfo(name);
    if (info) {
      if (typeof info.elo === "number") return info.elo;
      return info.stufe === 1 ? 900 : info.stufe === 3 ? 1500 : 1200;
    }
    return ELO_START;
  }

  function eloErwartung(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  function eloK(spiele) {
    return spiele < ELO_NEU_SPIELE ? ELO_K_NEU : ELO_K;
  }

  /* Elo-Ligen (Ränge): Jede Liga beginnt ab einer festen Elo-Zahl. */
  const ELOLIGEN = [
    { key: "bronze", name: "Bronze", ab: 0 },
    { key: "silber", name: "Silber", ab: 1050 },
    { key: "gold", name: "Gold", ab: 1150 },
    { key: "platin", name: "Platin", ab: 1300 },
    { key: "diamant", name: "Diamant", ab: 1450 },
    { key: "legende", name: "Legende", ab: 1600 }
  ];

  function eloLiga(elo) {
    const wert = Math.round(Number(elo) || 0);
    let index = 0;
    for (let i = 0; i < ELOLIGEN.length; i++) {
      if (wert >= ELOLIGEN[i].ab) index = i;
    }
    const liga = ELOLIGEN[index];
    const naechste = ELOLIGEN[index + 1] || null;
    return {
      key: liga.key,
      name: liga.name,
      ab: liga.ab,
      index: index,
      anzahl: ELOLIGEN.length,
      naechste: naechste ? { key: naechste.key, name: naechste.name, ab: naechste.ab } : null,
      bis: naechste ? Math.max(0, naechste.ab - wert) : 0,
      fortschritt: naechste ? Math.max(0, Math.min(1, (wert - liga.ab) / (naechste.ab - liga.ab))) : 1
    };
  }

  function eloLigen() {
    return ELOLIGEN.map(function (l, i) {
      return {
        key: l.key,
        name: l.name,
        ab: l.ab,
        bis: i + 1 < ELOLIGEN.length ? ELOLIGEN[i + 1].ab - 1 : null
      };
    });
  }

  /**
   * Rechnet alle Elo-Zahlen aus dem Verlauf neu. So bleibt Elo immer
   * passend, auch wenn ein Spiel gelöscht wird. Mehrspieler: Der Sieger
   * gewinnt gegen jeden anderen, die übrigen Spieler trennen sich unentschieden.
   * Bots haben je nach Stärke eine feste Elo und ändern sie nie.
   */
  function eloBerechnen(verlauf) {
    const spieler = {};
    function eintrag(name) {
      if (!spieler[name]) {
        const start = eloStart(name);
        spieler[name] = {
          name: name,
          elo: start,
          start: start,
          hoechstes: start,
          spiele: 0,
          siege: 0,
          bot: istBotName(name),
          verlauf: []
        };
      }
      return spieler[name];
    }
    const spiele = (verlauf || [])
      .map(function (g, i) { return { g: g, i: i }; })
      .sort(function (a, b) {
        const ta = String((a.g && a.g.beendet) || "");
        const tb = String((b.g && b.g.beendet) || "");
        if (ta !== tb) return ta < tb ? -1 : 1;
        return b.i - a.i;
      });
    spiele.forEach(function (eintragG) {
      const g = eintragG.g;
      if (!g) return;
      // Unrated-Spiele (Elo aus, z. B. gegen Freunde) und Team-Spiele bleiben im
      // Verlauf, zählen aber nicht für Rangliste, Ligen und Spielzahlen.
      if (g.elo === false || g.modus === "x01-teams") return;
      const namen = [];
      (g.spieler || []).forEach(function (p) {
        if (p && p.name && namen.indexOf(p.name) < 0) namen.push(p.name);
      });
      namen.forEach(function (n) { eintrag(n); });
      if (namen.length < 2) {
        namen.forEach(function (n) {
          const e = spieler[n];
          e.spiele += 1;
          if (g.sieger === n) e.siege += 1;
        });
        return;
      }
      const vorher = {};
      const k = {};
      const delta = {};
      namen.forEach(function (n) {
        vorher[n] = spieler[n].elo;
        k[n] = eloK(spieler[n].spiele);
        delta[n] = 0;
      });
      for (let i = 0; i < namen.length; i++) {
        for (let j = i + 1; j < namen.length; j++) {
          const a = namen[i];
          const b = namen[j];
          let sa = 0.5;
          if (g.sieger === a) sa = 1;
          else if (g.sieger === b) sa = 0;
          const ea = eloErwartung(vorher[a], vorher[b]);
          // Bots behalten ihre feste Elo (Leicht 900, Mittel 1200, Stark 1500).
          if (!spieler[a].bot) delta[a] += k[a] * (sa - ea);
          if (!spieler[b].bot) delta[b] += k[b] * ((1 - sa) - (1 - ea));
        }
      }
      namen.forEach(function (n) {
        const e = spieler[n];
        e.spiele += 1;
        if (g.sieger === n) e.siege += 1;
        const neu = e.bot ? e.start : Math.round(vorher[n] + delta[n]);
        e.elo = neu;
        if (neu > e.hoechstes) e.hoechstes = neu;
        e.verlauf.push({
          spielId: g.id || null,
          datum: g.beendet || g.gestartet || null,
          modus: g.modus || null,
          delta: neu - vorher[n],
          elo: neu,
          gegner: namen.filter(function (x) { return x !== n; })
        });
      });
    });
    const liste = Object.keys(spieler).map(function (k) { return spieler[k]; }).sort(function (a, b) {
      if (b.elo !== a.elo) return b.elo - a.elo;
      if (b.siege !== a.siege) return b.siege - a.siege;
      if (b.spiele !== a.spiele) return b.spiele - a.spiele;
      return a.name.localeCompare(b.name, "de");
    });
    return { spieler: spieler, liste: liste, start: ELO_START };
  }

  /**
   * Automatische Handicap-Vorgabe aus Elo.
   * Vorgabe = runde(Elountererschied / 2); der schwächere Spieler bekommt die
   * Vorgabe als niedrigeren Startrest (z. B. 501 - 90 = 411). Ohne Elo-Daten
   * (Spieler ohne gewertete Spiele, die keine Bots sind) bleibt der Vorschlag leer.
   */
  function eloHandicap(verlauf, spielerListe, startWert) {
    const start = Math.max(2, Math.floor(Number(startWert) || 501));
    const liste = Array.isArray(spielerListe) ? spielerListe : [];
    const basis = { ok: false, grund: "spieler", start: start, spieler: {}, fehlend: [], eloDiff: 0, vorgabe: 0, hatVorgabe: false, staerker: null, schwaecher: null };
    if (liste.length < 2) return basis;
    const berechnet = eloBerechnen(verlauf);
    const daten = {};
    const fehlend = [];
    for (let i = 0; i < liste.length; i++) {
      const p = liste[i];
      const name = String(typeof p === "string" ? p : (p && p.name) || "").trim();
      if (!name) return basis;
      const bot = !!(p && typeof p === "object" && (p.bot || p.stufe)) || istBotName(name);
      const eintrag = berechnet.spieler[name];
      let elo = null;
      if (eintrag && eintrag.spiele > 0) elo = eintrag.elo;
      else if (bot) elo = eloStart(name);
      if (elo == null || !Number.isFinite(Number(elo))) {
        if (fehlend.indexOf(name) < 0) fehlend.push(name);
        continue;
      }
      daten[name] = { name: name, elo: Math.round(Number(elo)), bot: bot, spiele: eintrag ? eintrag.spiele : 0 };
    }
    if (fehlend.length || Object.keys(daten).length !== liste.length) {
      return Object.assign({}, basis, { grund: "daten", fehlend: fehlend });
    }
    const namen = Object.keys(daten);
    let maxElo = -Infinity;
    let minElo = Infinity;
    let staerker = namen[0];
    let schwaecher = namen[0];
    namen.forEach(function (n) {
      if (daten[n].elo > maxElo) { maxElo = daten[n].elo; staerker = n; }
      if (daten[n].elo < minElo) { minElo = daten[n].elo; schwaecher = n; }
    });
    let hatVorgabe = false;
    namen.forEach(function (n) {
      const d = daten[n];
      const diff = Math.max(0, maxElo - d.elo);
      const wunsch = Math.round(diff / 2);
      let startRest = start;
      let vorgabe = 0;
      if (wunsch > 0) {
        startRest = Math.max(2, start - wunsch);
        vorgabe = start - startRest;
        if (vorgabe > 0) hatVorgabe = true;
      }
      d.eloDiff = diff;
      d.vorgabe = vorgabe;
      d.startRest = startRest;
    });
    return {
      ok: true,
      grund: hatVorgabe ? "vorgabe" : "gleichstand",
      start: start,
      spieler: daten,
      fehlend: [],
      eloDiff: maxElo - minElo,
      vorgabe: daten[schwaecher].vorgabe,
      hatVorgabe: hatVorgabe,
      staerker: staerker,
      schwaecher: schwaecher
    };
  }

  /**
   * Elo-Verlauf eines Spielers für das Diagramm in der Statistik.
   * Liefert die gewerteten Spiele in zeitlicher Reihenfolge, den aktuellen
   * Wert, den Höchstwert und die Veränderung der letzten 10 Spiele.
   * Unrated- und Team-Spiele zählen nicht mit (wie in eloBerechnen).
   */
  function eloVerlauf(verlauf, name, opt) {
    const n = String(name == null ? "" : name);
    const berechnet = eloBerechnen(verlauf);
    const eintrag = berechnet.spieler[n] || null;
    const maxPunkte = opt && Number(opt.maxPunkte) > 0 ? Math.floor(Number(opt.maxPunkte)) : 0;
    const alle = eintrag ? eintrag.verlauf.map(function (v) {
      return {
        spielId: v.spielId || null,
        datum: v.datum || null,
        modus: v.modus || null,
        elo: Number(v.elo),
        delta: Number(v.delta) || 0,
        gegner: Array.isArray(v.gegner) ? v.gegner.slice() : []
      };
    }) : [];
    const punkte = maxPunkte && alle.length > maxPunkte ? alle.slice(alle.length - maxPunkte) : alle;
    const letzte10 = alle.slice(Math.max(0, alle.length - 10));
    const delta10 = letzte10.reduce(function (s, p) { return s + p.delta; }, 0);
    let hinweis = "";
    if (!eintrag || !alle.length) hinweis = "Noch kein gewertetes Spiel – der Elo-Verlauf startet mit dem ersten Spiel.";
    else if (alle.length === 1) hinweis = "Erst ein gewertetes Spiel – der Elo-Verlauf erscheint ab dem zweiten Spiel.";
    return {
      ok: !!(eintrag && alle.length),
      name: n,
      anzahl: alle.length,
      punkte: punkte,
      allePunkte: alle.length,
      start: eintrag ? eintrag.start : eloStart(n),
      aktuell: eintrag ? eintrag.elo : null,
      bester: eintrag ? eintrag.hoechstes : null,
      delta10: delta10,
      letzte10: letzte10.length,
      hinweis: hinweis
    };
  }

  function klon(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function jetzt() {
    return new Date().toISOString();
  }

  function neueId(prefix) {
    return (prefix || "id") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function leererStats() {
    return {
      aufnahmen: 0,
      darts: 0,
      punkte: 0,
      beste: 0,
      genau180: 0,
      ueber100: 0,
      checkouts: 0,
      checkoutVersuche: 0,
      hoechstesFinish: 0
    };
  }

  function leereMarks() {
    const m = {};
    CRICKET_ZAHLEN.forEach(function (n) { m[String(n)] = 0; });
    return m;
  }

  function dartLabel(d) {
    if (!d || d.daneben) return "Daneben";
    if (d.segment === 25) return d.mult === 2 ? "D-Bull" : "Bull";
    return (d.mult === 3 ? "T" : d.mult === 2 ? "D" : "S") + d.segment;
  }

  function dartWert(d) {
    if (!d || d.daneben) return 0;
    return d.segment * d.mult;
  }

  function istDoppel(d) {
    return !!d && !d.daneben && d.mult === 2;
  }

  /* ---------- Checkout ---------- */

  const FINISH_DOPPEL = [20, 16, 8, 12, 10, 18, 14, 6, 4, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1, 25];
  const START_REIHENFOLGE = [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 25];

  function optionen() {
    const list = [];
    START_REIHENFOLGE.forEach(function (s) {
      [3, 2, 1].forEach(function (m) {
        if (s === 25 && m === 3) return;
        list.push({ segment: s, mult: m, score: s * m, label: dartLabel({ segment: s, mult: m }) });
      });
    });
    return list;
  }

  const OPTIONEN = optionen();

  function startRang(d) {
    const i = START_REIHENFOLGE.indexOf(d.segment);
    const mRang = d.mult === 3 ? 0 : d.mult === 2 ? 2 : 4;
    return i * 10 + mRang;
  }

  function doppelRang(seg) {
    const i = FINISH_DOPPEL.indexOf(seg);
    return i < 0 ? 99 : i;
  }

  function sortiereRouten(routen) {
    routen.sort(function (a, b) {
      if (a.length !== b.length) return a.length - b.length;
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        const ra = startRang(a[i]);
        const rb = startRang(b[i]);
        if (ra !== rb) return ra - rb;
      }
      const da = doppelRang(a[a.length - 1].segment);
      const db = doppelRang(b[b.length - 1].segment);
      return da - db;
    });
    return routen;
  }

  const CHECKOUT_WEGE_CACHE = {};

  function checkoutDart(o) {
    return { label: o.label, score: o.score, segment: o.segment, mult: o.mult };
  }

  /**
   * Alle Finish-Wege mit höchstens maxDarts (1 bis 3) Darts, beste zuerst.
   * @returns {Array<Array<{label:string, score:number, segment:number, mult:number}>>}
   */
  function checkoutWege(rest, maxDarts, doubleOut) {
    const max = Math.max(1, Math.min(3, Math.floor(Number(maxDarts) || 3)));
    const key = rest + "|" + max + "|" + !!doubleOut;
    if (Object.prototype.hasOwnProperty.call(CHECKOUT_WEGE_CACHE, key)) return CHECKOUT_WEGE_CACHE[key];
    if (!Number.isFinite(rest) || rest <= 0 || (doubleOut && rest > 170) || (!doubleOut && rest > 180)) {
      CHECKOUT_WEGE_CACHE[key] = [];
      return [];
    }
    const routen = [];

    // Ein Dart
    OPTIONEN.forEach(function (o) {
      if (o.score !== rest) return;
      if (doubleOut && o.mult !== 2) return;
      routen.push([checkoutDart(o)]);
    });

    // Zwei Darts
    if (max >= 2 && rest > 1) {
      OPTIONEN.forEach(function (a) {
        const rueck = rest - a.score;
        if (rueck <= 0) return;
        OPTIONEN.forEach(function (b) {
          if (b.score !== rueck) return;
          if (doubleOut && b.mult !== 2) return;
          routen.push([checkoutDart(a), checkoutDart(b)]);
        });
      });
    }

    // Drei Darts
    if (max >= 3 && rest > 2) {
      OPTIONEN.forEach(function (a) {
        const r1 = rest - a.score;
        if (r1 <= 1) return;
        OPTIONEN.forEach(function (b) {
          const r2 = r1 - b.score;
          if (r2 <= 0) return;
          OPTIONEN.forEach(function (c) {
            if (c.score !== r2) return;
            if (doubleOut && c.mult !== 2) return;
            routen.push([checkoutDart(a), checkoutDart(b), checkoutDart(c)]);
          });
        });
      });
    }

    sortiereRouten(routen);
    CHECKOUT_WEGE_CACHE[key] = routen;
    return routen;
  }

  /**
   * Findet einen Finish-Weg mit höchstens 3 Darts.
   * @returns {Array<{label:string, score:number, segment:number, mult:number}>|null}
   */
  function checkout(rest, doubleOut) {
    const routen = checkoutWege(rest, 3, doubleOut);
    return routen.length ? routen[0] : null;
  }

  /* ---------- Spiel ---------- */

  /* Startwerte der festen Trainingsmodi – beim neuen Spiel und beim Leg-Neustart. */
  function festeWerte(p, modus) {
    if (modus === "shanghai") {
      p.punkte = 0;
      p.ziel = 1;
      p.shS = false;
      p.shD = false;
      p.shT = false;
      p.fertig = false;
    } else if (modus === "bobs27") {
      p.punkte = BOBS_START;
      p.ziel = 0;
      p.bobTreffer = false;
      p.fertig = false;
    } else if (modus === "catch40") {
      p.punkte = CATCH_VON;
      p.ziel = CATCH_VON;
      p.catchDarts = 0;
      p.catchBesuche = 0;
      p.gesamt = 0;
      p.fertig = false;
    } else if (modus === "training121") {
      p.punkte = TRAINING121_START;
      p.ziel = TRAINING121_START;
      p.hoechstes = 0;
      p.dartsImZiel = 0;
      p.versuche = 0;
      p.fertig = false;
    }
  }

  function neuesSpiel(o) {
    o = o || {};
    const modus = o.modus || "x01";
    const start = Number(o.start) || 501;
    const wurfbildAn = WURFBILD_MODI.indexOf(modus) >= 0 && !!o.wurfbild;
    const spieler = (o.spieler || []).slice(0, 8).map(function (eintrag, index) {
      const roh = typeof eintrag === "string" ? { name: eintrag } : (eintrag || {});
      const name = String(roh.name || ("Spieler " + (index + 1))).trim().slice(0, 24) || ("Spieler " + (index + 1));
      const info = botInfo(name);
      const bot = roh.bot != null ? !!roh.bot : !!info;
      const stufe = bot ? (BOT_STUFEN[Number(roh.stufe)] ? Number(roh.stufe) : (info ? info.stufe : 2)) : 0;
      const p = {
        name: name,
        bot: bot,
        stufe: stufe,
        punkte: modus === "x01" || modus === "elimination" || modus === "x01-teams" ? start : 0,
        legs: 0,
        marks: leereMarks(),
        ziel: 0,
        eingestiegen: false,
        leben: modus === "killer" ? KILLER_LEBEN : undefined,
        killer: modus === "killer" ? false : undefined,
        zahl: modus === "killer" ? KILLER_ZAHLEN[index] : undefined,
        stats: leererStats()
      };
      if (modus === "x01") {
        const hs = Number(roh.handicapStart);
        const hcStart = Number.isFinite(hs) && Math.floor(hs) === hs && hs >= 2 && hs < start ? hs : null;
        const hx = Number(roh.extraDarts);
        const extra = Number.isFinite(hx) ? Math.max(0, Math.min(HANDICAP_MAX_EXTRA, Math.floor(hx))) : 0;
        p.startPunkte = hcStart != null ? hcStart : start;
        p.punkte = p.startPunkte;
        p.handicapStart = hcStart != null ? hcStart : undefined;
        p.extraDarts = extra;
        p.handicap = hcStart != null || extra > 0 ? true : undefined;
      } else if (modus === "elimination" || modus === "x01-teams") {
        p.startPunkte = start;
      }
      if (wurfbildAn) p.wurfbild = leererWurfbild();
      if (modus === "x01-teams") p.team = index % 2;
      festeWerte(p, modus);
      return p;
    });
    if (spieler.length < 2) throw new Error("Mindestens zwei Spieler nötig.");
    if (modus === "x01-teams" && spieler.length !== 4 && spieler.length !== 6) {
      throw new Error("X01 Teams braucht 4 oder 6 Spieler (zwei Teams zu zweit oder zu dritt).");
    }
    if (modus === "elimination" && spieler.length < 3) {
      throw new Error("Elimination braucht 3 bis 8 Spieler.");
    }
    const hatHandicap = modus === "x01" && spieler.some(function (p) { return !!p.handicap; });
    const handicapAuto = hatHandicap && o.handicapAuto && typeof o.handicapAuto === "object" ? klon(o.handicapAuto) : null;
    const spiel = {
      id: neueId("sp"),
      modus: modus,
      erstellt: jetzt(),
      beendet: null,
      einstellungen: {
        start: start,
        doubleOut: o.doubleOut !== false,
        doubleIn: !!o.doubleIn,
        legs: istFesterModus(modus) ? 1 : Math.max(1, Number(o.legs) || 1),
        nurDoppel: modus === "clock" && !!o.nurDoppel,
        variante: modus === "cricket" && o.variante === "cutthroat" ? "cutthroat" : "standard",
        verfehlt: o.verfehlt === "bleiben" ? "bleiben" : "zurueck",
        handicap: hatHandicap,
        wurfbild: wurfbildAn,
        elo: modus === "x01-teams" || hatHandicap ? false : o.elo !== false
      },
      spieler: spieler,
      aktiv: 0,
      leg: 1,
      aufnahme: [],
      letzteAufnahme: null,
      aufnahmeStart: null,
      hinweis: null,
      sieger: null,
      legVerlauf: [],
      legBasis: spieler.map(function () { return { darts: 0, punkte: 0, aufnahmen: 0, checkouts: 0, checkoutVersuche: 0 }; }),
      legStartZeit: Date.now(),
      aufnahmenLog: [],
      handicapAuto: handicapAuto,
      turnier: o.turnier || null
    };
    spiel.aufnahmeStart = startWerte(spiel);
    return spiel;
  }

  function startWerte(spiel) {
    const p = spiel.spieler[spiel.aktiv];
    return {
      punkte: p.punkte,
      eingestiegen: !!p.eingestiegen,
      ziel: p.ziel
    };
  }

  function turnStatistik(spiel, summe, sieg, bust) {
    const p = spiel.spieler[spiel.aktiv];
    const start = spiel.aufnahmeStart || {};
    p.stats.aufnahmen += 1;
    p.stats.darts += spiel.aufnahme.length;
    if (spiel.modus === "x01" || spiel.modus === "elimination") {
      p.stats.punkte += bust ? 0 : summe;
      if (!bust && summe > p.stats.beste) p.stats.beste = summe;
      if (!bust && summe === 180) p.stats.genau180 += 1;
      if (!bust && summe >= 100) p.stats.ueber100 += 1;
      if (spiel.einstellungen.doubleOut && start.punkte <= 170 && checkout(start.punkte, true)) {
        p.stats.checkoutVersuche += 1;
        if (sieg) {
          p.stats.checkouts += 1;
          if (start.punkte > p.stats.hoechstesFinish) p.stats.hoechstesFinish = start.punkte;
        }
      }
    } else if (spiel.modus === "cricket") {
      const zuwachs = Math.max(0, p.punkte - (start.punkte || 0));
      p.stats.punkte += zuwachs;
      if (zuwachs > p.stats.beste) p.stats.beste = zuwachs;
    } else if (spiel.modus === "clock") {
      const zuwachs = Math.max(0, p.ziel - (start.ziel || 0));
      p.stats.punkte += zuwachs;
      if (zuwachs > p.stats.beste) p.stats.beste = zuwachs;
    } else if (spiel.modus === "killer") {
      const zuwachs = Math.max(0, p.punkte - (start.punkte || 0));
      p.stats.punkte += zuwachs;
      if (zuwachs > p.stats.beste) p.stats.beste = zuwachs;
    }
  }

  function turnBeenden(spiel, opt) {
    opt = opt || {};
    const p = spiel.spieler[spiel.aktiv];
    const start = spiel.aufnahmeStart || {};
    let summe = 0;
    if (spiel.modus === "x01" || spiel.modus === "elimination" || spiel.modus === "x01-teams") {
      summe = Math.max(0, (start.punkte || 0) - p.punkte);
    }
    turnStatistik(spiel, summe, !!opt.sieg, !!opt.bust);
    if (!Array.isArray(spiel.aufnahmenLog)) spiel.aufnahmenLog = [];
    spiel.aufnahmenLog.push({ leg: spiel.leg || 1, spieler: spiel.aktiv, darts: spiel.aufnahme.slice() });
    spiel.letzteAufnahme = { spieler: spiel.aktiv, darts: spiel.aufnahme.slice() };
    spiel.aufnahme = [];
    spiel.aufnahmeStart = null;
    return summe;
  }

  function zumNaechsten(spiel) {
    const n = spielerAnzahl(spiel);
    for (let k = 0; k < n; k++) {
      spiel.aktiv = (spiel.aktiv + 1) % n;
      if (!spielerRaus(spiel, spiel.spieler[spiel.aktiv])) break;
    }
    spiel.aufnahmeStart = startWerte(spiel);
  }

  function spielerAnzahl(spiel) {
    return spiel.spieler.length;
  }

  function legZuruecksetzen(spiel) {
    spiel.spieler.forEach(function (p) {
      if (spiel.modus === "x01" || spiel.modus === "elimination" || spiel.modus === "x01-teams") {
        p.punkte = spiel.modus === "x01" && typeof p.startPunkte === "number" ? p.startPunkte : (p.startPunkte || spiel.einstellungen.start);
        p.eingestiegen = false;
      } else if (spiel.modus === "cricket") {
        p.punkte = 0;
        p.marks = leereMarks();
      } else if (spiel.modus === "clock") {
        p.ziel = 0;
      } else if (spiel.modus === "killer") {
        p.punkte = 0;
        p.leben = KILLER_LEBEN;
        p.killer = false;
      } else if (istFesterModus(spiel.modus)) {
        festeWerte(p, spiel.modus);
      }
    });
    spiel.aufnahme = [];
    spiel.letzteAufnahme = null;
    spiel.aufnahmeStart = null;
    spiel.letzterZug = null;
  }

  function legAbschluss(spiel, gewinner, ergebnis) {
    const startPunkte = spiel.aufnahmeStart ? spiel.aufnahmeStart.punkte : null;
    if (spiel.modus === "x01") spiel.spieler[gewinner].punkte = 0;
    if (spiel.aufnahme.length) turnBeenden(spiel, { sieg: true });
    spiel.spieler[gewinner].legs += 1;
    ergebnis.legGewinner = gewinner;
    ergebnis.checkout = startPunkte;
    ergebnis.legs = spiel.spieler.map(function (p) { return p.legs; });
    const legDauer = Math.max(0, Math.round((Date.now() - (spiel.legStartZeit || Date.now())) / 1000));
    const legBasis = Array.isArray(spiel.legBasis) ? spiel.legBasis : [];
    if (!Array.isArray(spiel.legVerlauf)) spiel.legVerlauf = [];
    spiel.legVerlauf.push({
      leg: spiel.leg,
      dauer: legDauer,
      gewinner: spiel.modus === "x01-teams"
        ? "Team " + String.fromCharCode(65 + (gewinner % 2))
        : (spiel.spieler[gewinner] ? spiel.spieler[gewinner].name : ""),
      spieler: spiel.spieler.map(function (p, i) {
        const b = legBasis[i] || {};
        const darts = Math.max(0, (p.stats.darts || 0) - (b.darts || 0));
        const punkte = Math.max(0, (p.stats.punkte || 0) - (b.punkte || 0));
        const aufnahmen = Math.max(0, (p.stats.aufnahmen || 0) - (b.aufnahmen || 0));
        const checkouts = Math.max(0, (p.stats.checkouts || 0) - (b.checkouts || 0));
        const checkoutVersuche = Math.max(0, (p.stats.checkoutVersuche || 0) - (b.checkoutVersuche || 0));
        return {
          name: p.name,
          darts: darts,
          aufnahmen: aufnahmen,
          punkte: punkte,
          average: darts > 0 ? (punkte * 3) / darts : 0,
          checkouts: checkouts,
          checkoutVersuche: checkoutVersuche,
          checkoutQuote: checkoutVersuche > 0 ? checkouts / checkoutVersuche : null
        };
      })
    });
    ergebnis.legDauer = legDauer;
    spiel.legStartZeit = Date.now();
    spiel.legBasis = spiel.spieler.map(function (p) {
      return { darts: p.stats.darts || 0, punkte: p.stats.punkte || 0, aufnahmen: p.stats.aufnahmen || 0, checkouts: p.stats.checkouts || 0, checkoutVersuche: p.stats.checkoutVersuche || 0 };
    });
    const gewinnerLegs = spiel.modus === "x01-teams" ? teamLegs(spiel, gewinner % 2) : spiel.spieler[gewinner].legs;
    if (gewinnerLegs >= spiel.einstellungen.legs) {
      spiel.sieger = gewinner;
      spiel.beendet = jetzt();
      spiel.hinweis = null;
      ergebnis.ereignis = "spiel";
      return;
    }
    naechstesLeg(spiel, gewinner);
    ergebnis.ereignis = "leg";
  }

  function naechstesLeg(spiel, gewinner) {
    spiel.leg += 1;
    const alt = spiel.aktiv;
    legZuruecksetzen(spiel);
    spiel.aktiv = spiel.modus === "x01-teams"
      ? (spiel.leg - 1) % spielerAnzahl(spiel)
      : (gewinner + 1) % spielerAnzahl(spiel);
    spiel.aufnahmeStart = startWerte(spiel);
    spiel.hinweis = {
      art: "leg",
      gewinner: gewinner,
      vorherigerSpieler: alt,
      leg: spiel.leg - 1,
      legs: spiel.spieler.map(function (p) { return p.legs; })
    };
  }

  /**
   * Nach einem Spielgewinn weiterspielen: Der nächste Leg beginnt mit denselben Spielern
   * und Einstellungen. Die Punkte stehen wieder auf dem Startwert, Legs, Statistik und
   * Average laufen über alle Legs weiter. Das Legziel wächst um eins, damit der nächste
   * Spielgewinn wieder ein Spiel beendet. Die ursprüngliche Spielform bleibt in legsBasis.
   */
  function weiterSpielen(spielAlt) {
    if (!spielAlt || spielAlt.sieger == null) return spielAlt;
    const spiel = klon(spielAlt);
    const gewinner = spiel.sieger;
    const zielAlt = Math.max(1, Number(spiel.einstellungen && spiel.einstellungen.legs) || 1);
    const gewinnerLegs = spiel.modus === "x01-teams"
      ? teamLegs(spiel, gewinner % 2)
      : (spiel.spieler[gewinner] ? spiel.spieler[gewinner].legs : 0);
    if (!spiel.legsBasis) spiel.legsBasis = zielAlt;
    spiel.einstellungen.legs = Math.max(zielAlt, gewinnerLegs) + 1;
    spiel.sieger = null;
    spiel.beendet = null;
    naechstesLeg(spiel, gewinner);
    return spiel;
  }

  /**
   * Ein Dart. Gibt ein neues Spiel und ein Ereignis zurück.
   * ereignis: "weiter" | "bust" | "leg" | "spiel"
   */
  function wurf(spielAlt, d) {
    const spiel = klon(spielAlt);
    if (spiel.sieger !== null && spiel.sieger !== undefined) {
      return { spiel: spiel, ereignis: "fertig" };
    }
    if (!spiel.aufnahmeStart) spiel.aufnahmeStart = startWerte(spiel);
    const p = spiel.spieler[spiel.aktiv];
    const dart = d && d.daneben
      ? { segment: 0, mult: 0, daneben: true }
      : { segment: Number(d.segment) || 0, mult: Number(d.mult) || 1, daneben: false };
    const treffer = dartWert(dart);
    const doppel = istDoppel(dart);
    spiel.aufnahme.push(dart);
    if (spiel.einstellungen && spiel.einstellungen.wurfbild && WURFBILD_MODI.indexOf(spiel.modus) >= 0) {
      if (!p.wurfbild || typeof p.wurfbild !== "object") p.wurfbild = leererWurfbild();
      p.wurfbild.gesamt = (p.wurfbild.gesamt || 0) + 1;
      if (dart.daneben) p.wurfbild.daneben = (p.wurfbild.daneben || 0) + 1;
      else {
        if (!p.wurfbild.seg || typeof p.wurfbild.seg !== "object") p.wurfbild.seg = {};
        const key = String(dart.segment);
        const ziel = p.wurfbild.seg[key] || (p.wurfbild.seg[key] = { 1: 0, 2: 0, 3: 0 });
        ziel[dart.mult] = (ziel[dart.mult] || 0) + 1;
      }
    }
    const ergebnis = { ereignis: "weiter" };
    let bust = false;
    let bustGrund = "";
    let legEnde = false;
    let legGewinner = spiel.aktiv;

    if (spiel.modus === "x01" || spiel.modus === "elimination" || spiel.modus === "x01-teams") {
      const team = spiel.aktiv % 2;
      if (spiel.modus === "elimination" && !dart.daneben && treffer > 0) {
        spiel.spieler.forEach(function (q, i) {
          if (i !== spiel.aktiv && q.punkte === treffer) {
            q.punkte = q.startPunkte || spiel.einstellungen.start;
            q.eingestiegen = false;
            ergebnis.reset = (ergebnis.reset || []).concat([i]);
          }
        });
      }
      if (spiel.einstellungen.doubleIn && !p.eingestiegen && !doppel) {
        // Vor dem ersten Doppel zählt nichts.
      } else {
        if (spiel.einstellungen.doubleIn && !p.eingestiegen) {
          p.eingestiegen = true;
          if (spiel.modus === "x01-teams") teamEingestiegen(spiel, team, true);
        }
        const rest = p.punkte;
        const neu = rest - treffer;
        if (neu < 0 || (spiel.einstellungen.doubleOut && neu === 1)) {
          bust = true;
          bustGrund = "ueberworfen";
        } else if (neu === 0) {
          if (!spiel.einstellungen.doubleOut || doppel) {
            if (spiel.modus === "x01-teams") teamPunkte(spiel, team, 0);
            else p.punkte = 0;
            legEnde = true;
          } else {
            bust = true;
            bustGrund = "kein_double";
          }
        } else {
          if (spiel.modus === "x01-teams") teamPunkte(spiel, team, neu);
          else p.punkte = neu;
        }
      }
      if (bust) {
        const startP = spiel.aufnahmeStart.punkte;
        const startE = spiel.aufnahmeStart.eingestiegen;
        if (spiel.modus === "x01-teams") {
          teamPunkte(spiel, team, startP);
          teamEingestiegen(spiel, team, startE);
        } else {
          p.punkte = startP;
          p.eingestiegen = startE;
        }
      }
    } else if (spiel.modus === "cricket") {
      if (!dart.daneben) {
        const zahl = dart.segment === 25 ? 25 : dart.segment;
        if (CRICKET_ZAHLEN.indexOf(zahl) >= 0) {
          const key = String(zahl);
          const cut = spiel.einstellungen.variante === "cutthroat";
          const offen = 3 - (p.marks[key] || 0);
          const schliessen = Math.min(offen, dart.mult);
          p.marks[key] = (p.marks[key] || 0) + schliessen;
          const ueberzaehlig = dart.mult - schliessen;
          if (ueberzaehlig > 0) {
            if (cut) {
              // Cut Throat: Punkte werden als Strafpunkte auf offene Gegner verteilt.
              spiel.spieler.forEach(function (q, i) {
                if (i !== spiel.aktiv && (q.marks[key] || 0) < 3) q.punkte += ueberzaehlig * zahl;
              });
            } else {
              const gegnerOffen = spiel.spieler.some(function (q, i) {
                return i !== spiel.aktiv && (q.marks[key] || 0) < 3;
              });
              if (gegnerOffen) p.punkte += ueberzaehlig * zahl;
            }
          }
          const alle = CRICKET_ZAHLEN.every(function (n) {
            return (p.marks[String(n)] || 0) >= 3;
          });
          if (cut) {
            if (alle) {
              legEnde = true;
              // Cut Throat: Wer alle Felder zu hat, beendet das Spiel – die wenigsten Punkte gewinnen.
              let best = 0;
              for (let i = 1; i < spiel.spieler.length; i++) {
                const qi = spiel.spieler[i].punkte;
                const qb = spiel.spieler[best].punkte;
                if (qi < qb || (qi === qb && i === spiel.aktiv && best !== spiel.aktiv)) best = i;
              }
              legGewinner = best;
            }
          } else {
            const hoechsteAndere = spiel.spieler.reduce(function (max, q, i) {
              return i === spiel.aktiv ? max : Math.max(max, q.punkte);
            }, 0);
            if (alle && p.punkte >= hoechsteAndere) legEnde = true;
          }
        }
      }
    } else if (spiel.modus === "clock") {
      const ziel = UHR_ZIELE[p.ziel];
      const nurDoppel = !!spiel.einstellungen.nurDoppel;
      if (!dart.daneben && ziel && dart.segment === ziel && (!nurDoppel || dart.mult === 2)) {
        p.ziel += 1;
        if (p.ziel >= UHR_ZIELE.length) legEnde = true;
      }
    } else if (spiel.modus === "killer") {
      if (!dart.daneben) {
        if (!p.killer && dart.segment === p.zahl) {
          p.killer = true;
          ergebnis.killer = spiel.aktiv;
        } else if (p.killer) {
          const opfer = spiel.spieler.findIndex(function (q, i) {
            return i !== spiel.aktiv && q.leben > 0 && q.zahl === dart.segment;
          });
          if (opfer >= 0) {
            const schaden = Math.min(spiel.spieler[opfer].leben, dart.mult === 3 ? 3 : dart.mult === 2 ? 2 : 1);
            spiel.spieler[opfer].leben -= schaden;
            p.punkte += schaden;
            ergebnis.schaden = { opfer: opfer, schaden: schaden, leben: spiel.spieler[opfer].leben };
          }
        }
      }
      const lebendig = spiel.spieler.filter(function (q) { return q.leben > 0; });
      if (lebendig.length <= 1) {
        legEnde = true;
        legGewinner = spiel.spieler.indexOf(lebendig[0] || p);
      }
    } else if (spiel.modus === "shanghai") {
      if (!dart.daneben && dart.segment === p.ziel) {
        p.punkte += dart.segment * dart.mult;
        if (dart.mult === 3) p.shT = true;
        else if (dart.mult === 2) p.shD = true;
        else if (dart.mult === 1) p.shS = true;
        if (p.shS && p.shD && p.shT) {
          legEnde = true;
          legGewinner = spiel.aktiv;
          ergebnis.shanghai = true;
        }
      }
    } else if (spiel.modus === "bobs27") {
      if (!dart.daneben) {
        if (p.ziel <= 19) {
          if (dart.segment === p.ziel + 1 && dart.mult === 2) {
            p.punkte += 2 * (p.ziel + 1);
            p.bobTreffer = true;
          }
        } else if (dart.segment === 25) {
          p.punkte += dart.mult === 2 ? 50 : 25;
          p.bobTreffer = true;
        }
      }
    } else if (spiel.modus === "catch40") {
      p.catchDarts = (p.catchDarts || 0) + 1;
      const neu = p.punkte - treffer;
      if (treffer > 0 && (neu < 0 || neu === 1)) {
        bust = true;
        bustGrund = "ueberworfen";
        p.punkte = spiel.aufnahmeStart.punkte;
      } else if (treffer > 0 && neu === 0) {
        if (!doppel) {
          bust = true;
          bustGrund = "kein_double";
          p.punkte = spiel.aufnahmeStart.punkte;
        } else {
          const darts = p.catchDarts;
          let punkte = 1;
          if (darts <= 2) punkte = 3;
          else if (darts === 3) punkte = p.ziel === 99 ? 3 : 2;
          p.gesamt = (p.gesamt || 0) + punkte;
          p.catchDarts = 0;
          p.catchBesuche = 0;
          ergebnis.checkout = true;
          ergebnis.aufnahmeBeenden = true;
          if (p.ziel >= CATCH_BIS) {
            p.fertig = true;
            p.punkte = 0;
            if (alleFertig(spiel)) {
              legEnde = true;
              legGewinner = besterIndex(spiel, "gesamt");
            }
          } else {
            p.ziel += 1;
            p.punkte = p.ziel;
          }
        }
      } else {
        p.punkte = neu;
      }
    } else if (spiel.modus === "training121") {
      p.dartsImZiel = (p.dartsImZiel || 0) + 1;
      const neu = p.punkte - treffer;
      if (treffer > 0 && (neu < 0 || neu === 1)) {
        bust = true;
        bustGrund = "ueberworfen";
        p.punkte = spiel.aufnahmeStart.punkte;
      } else if (treffer > 0 && neu === 0) {
        if (!doppel) {
          bust = true;
          bustGrund = "kein_double";
          p.punkte = spiel.aufnahmeStart.punkte;
        } else {
          p.hoechstes = Math.max(p.hoechstes || 0, p.ziel);
          p.versuche = (p.versuche || 0) + 1;
          p.dartsImZiel = 0;
          ergebnis.checkout = true;
          ergebnis.aufnahmeBeenden = true;
          if (p.versuche >= TRAINING121_VERSUCHE) {
            p.fertig = true;
            p.punkte = 0;
            if (alleFertig(spiel)) {
              legEnde = true;
              legGewinner = besterIndex(spiel, "hoechstes");
            }
          } else {
            p.ziel += 1;
            p.punkte = p.ziel;
          }
        }
      } else {
        p.punkte = neu;
      }
    }

    if (bust) {
      const dartsInVisit = spiel.aufnahme.length;
      const werfer = spiel.aktiv;
      const legNr = spiel.leg || 1;
      const zugDarts = spiel.aufnahme.slice();
      const geworfen = zugDarts.reduce(function (a, x) { return a + dartWert(x); }, 0);
      turnBeenden(spiel, { bust: true });
      const vu = aufnahmeEnde(spiel, ergebnis, true, dartsInVisit);
      if (vu && vu.legEnde) {
        legAbschluss(spiel, vu.legGewinner, ergebnis);
        return { spiel: spiel, ereignis: ergebnis.ereignis, ergebnis: ergebnis };
      }
      zumNaechsten(spiel);
      ergebnis.ereignis = "bust";
      ergebnis.summe = 0;
      ergebnis.zugEnde = true;
      ergebnis.geworfen = geworfen;
      ergebnis.bustGrund = bustGrund || "ueberworfen";
      ergebnis.bustText = ergebnis.bustGrund === "kein_double" ? "Kein Double" : "Überworfen";
      spiel.letzterZug = { leg: legNr, spieler: werfer, darts: zugDarts, summe: geworfen, bust: true, grund: ergebnis.bustText };
      return { spiel: spiel, ereignis: ergebnis.ereignis, ergebnis: ergebnis };
    }

    if (legEnde) {
      legAbschluss(spiel, legGewinner, ergebnis);
      return { spiel: spiel, ereignis: ergebnis.ereignis, ergebnis: ergebnis };
    }

    if (spiel.aufnahme.length >= dartsProAufnahme(spiel, p) || ergebnis.aufnahmeBeenden) {
      const werfer = spiel.aktiv;
      const legNr = spiel.leg || 1;
      const zugDarts = spiel.aufnahme.slice();
      const geworfen = zugDarts.reduce(function (a, x) { return a + dartWert(x); }, 0);
      const summe = turnBeenden(spiel);
      const vu = aufnahmeEnde(spiel, ergebnis);
      if (vu && vu.legEnde) {
        legAbschluss(spiel, vu.legGewinner, ergebnis);
        return { spiel: spiel, ereignis: ergebnis.ereignis, ergebnis: ergebnis };
      }
      zumNaechsten(spiel);
      ergebnis.summe = summe;
      ergebnis.zugEnde = true;
      ergebnis.geworfen = geworfen;
      spiel.letzterZug = { leg: legNr, spieler: werfer, darts: zugDarts, summe: geworfen, bust: false, grund: "" };
    }
    return { spiel: spiel, ereignis: ergebnis.ereignis, ergebnis: ergebnis };
  }

  /* Ende einer Aufnahme für die festen Trainingsmodi (Ziel wechselt, Fehlwurf zählt). */
  function aufnahmeEnde(spiel, ergebnis, warBust, dartsInVisit) {
    const p = spiel.spieler[spiel.aktiv];
    if (spiel.modus === "shanghai") {
      p.shS = false;
      p.shD = false;
      p.shT = false;
      if (p.ziel >= SHANGHAI_RUNDEN) p.fertig = true;
      else p.ziel += 1;
      if (p.fertig && alleFertig(spiel)) return { legEnde: true, legGewinner: besterIndex(spiel, "punkte") };
    } else if (spiel.modus === "bobs27") {
      if (!p.bobTreffer) p.punkte -= p.ziel <= 19 ? 2 * (p.ziel + 1) : 25;
      p.bobTreffer = false;
      if (p.ziel >= 20) p.fertig = true;
      else p.ziel += 1;
      if (p.fertig && alleFertig(spiel)) return { legEnde: true, legGewinner: besterIndex(spiel, "punkte") };
    } else if (spiel.modus === "catch40") {
      if (!ergebnis.checkout) {
        // Bei einem Überwerfen verfallen die restlichen Darts der Aufnahme und zählen mit.
        if (warBust) p.catchDarts = 3;
        p.catchBesuche = (p.catchBesuche || 0) + 1;
        if (p.catchBesuche >= 2) {
          p.catchDarts = 0;
          p.catchBesuche = 0;
          if (p.ziel >= CATCH_BIS) {
            p.fertig = true;
            p.punkte = 0;
          } else {
            p.ziel += 1;
            p.punkte = p.ziel;
          }
        } else if (warBust) {
          // Zweite Aufnahme nach Überwerfen: wieder von vorn auf das Ziel.
          p.punkte = p.ziel;
        }
        if (p.fertig && alleFertig(spiel)) return { legEnde: true, legGewinner: besterIndex(spiel, "gesamt") };
      }
    } else if (spiel.modus === "training121") {
      if (!ergebnis.checkout) {
        // Auch verworfene Darts einer Bust-Aufnahme zählen zu den 9 Darts.
        if (warBust) p.dartsImZiel = (p.dartsImZiel || 0) + Math.max(0, 3 - (dartsInVisit || 0));
        if ((p.dartsImZiel || 0) >= TRAINING121_DARTS) {
          p.versuche = (p.versuche || 0) + 1;
          p.dartsImZiel = 0;
          if (spiel.einstellungen.verfehlt !== "bleiben") {
            p.ziel = Math.max(TRAINING121_START, p.ziel - 1);
          }
          if (p.versuche >= TRAINING121_VERSUCHE) {
            p.fertig = true;
            p.punkte = 0;
          } else {
            p.punkte = p.ziel;
          }
          if (p.fertig && alleFertig(spiel)) return { legEnde: true, legGewinner: besterIndex(spiel, "hoechstes") };
        }
      }
    }
    return null;
  }

  function wurfSerie(spiel, darts) {
    let s = spiel;
    let letztes = { ereignis: "weiter" };
    for (let i = 0; i < darts.length; i++) {
      const r = wurf(s, darts[i]);
      s = r.spiel;
      letztes = r;
      if (r.ereignis === "leg" || r.ereignis === "spiel") break;
    }
    return { spiel: s, ereignis: letztes.ereignis, ergebnis: letztes.ergebnis || null };
  }

  /* ---------- Wurfbild, Rückgängig, Korrektur und Revanche ---------- */

  function wurfbildAuswerten(verlauf, name) {
    const seg = {};
    function leeresSeg() { return { 1: 0, 2: 0, 3: 0 }; }
    for (let n = 1; n <= 20; n++) seg[String(n)] = leeresSeg();
    seg["25"] = leeresSeg();
    let gesamt = 0;
    let daneben = 0;
    let spiele = 0;
    (verlauf || []).forEach(function (g) {
      if (!g || !Array.isArray(g.spieler)) return;
      let dabei = false;
      g.spieler.forEach(function (p) {
        if (!p || (name && p.name !== name)) return;
        const b = p.wurfbild;
        if (!b || typeof b !== "object") return;
        const bGesamt = Math.max(0, Number(b.gesamt) || 0);
        if (!bGesamt) return;
        dabei = true;
        gesamt += bGesamt;
        daneben += Math.min(bGesamt, Math.max(0, Number(b.daneben) || 0));
        Object.keys(b.seg || {}).forEach(function (k) {
          if (!seg[k]) seg[k] = leeresSeg();
          const q = b.seg[k] || {};
          [1, 2, 3].forEach(function (m) {
            seg[k][m] += Math.max(0, Number(q[m]) || 0);
          });
        });
      });
      if (dabei) spiele += 1;
    });
    const treffer = Math.max(0, gesamt - daneben);
    const ringe = { 1: 0, 2: 0, 3: 0 };
    const segmente = [];
    for (let n = 1; n <= 20; n++) segmente.push(n);
    segmente.push(25);
    const liste = segmente.map(function (n) {
      const q = seg[String(n)];
      const anzahl = q[1] + q[2] + q[3];
      ringe[1] += q[1];
      ringe[2] += q[2];
      ringe[3] += q[3];
      return {
        segment: n,
        anzahl: anzahl,
        single: q[1],
        doppel: q[2],
        triple: q[3],
        anteil: gesamt > 0 ? anzahl / gesamt : 0,
        quote: gesamt > 0 ? anzahl / gesamt : 0
      };
    });
    return {
      name: name || "",
      gesamt: gesamt,
      daneben: daneben,
      treffer: treffer,
      quote: gesamt > 0 ? treffer / gesamt : 0,
      ringe: ringe,
      segmente: liste,
      spiele: spiele
    };
  }

  function wurfbildSpieler(verlauf) {
    const namen = [];
    (verlauf || []).forEach(function (g) {
      (g && Array.isArray(g.spieler) ? g.spieler : []).forEach(function (p) {
        if (!p || !p.wurfbild || !(Number(p.wurfbild.gesamt) > 0)) return;
        if (namen.indexOf(p.name) < 0) namen.push(p.name);
      });
    });
    return namen;
  }

  // Nimmt den letzten Spielstand zurück, der nicht gerade einen Bot am Zug hatte.
  // So führt ein Tipp auch nach einem Bust (und nach Bot-Würfen) dorthin zurück.
  function undoZiel(stapel) {
    if (!Array.isArray(stapel) || !stapel.length) return null;
    let ziel = null;
    while (stapel.length) {
      const vor = stapel.pop();
      if (!vor || !Array.isArray(vor.spieler)) continue;
      ziel = vor;
      const p = vor.spieler[vor.aktiv];
      if (!p || !p.bot) break;
    }
    return ziel;
  }

  function spielerFuerNeues(spiel) {
    return spiel.spieler.map(function (p) {
      const roh = { name: p.name, bot: !!p.bot, stufe: p.stufe || 0 };
      if (spiel.modus === "x01") {
        if (p.handicapStart != null) roh.handicapStart = p.handicapStart;
        if (p.extraDarts) roh.extraDarts = p.extraDarts;
      }
      return roh;
    });
  }

  function neuesAusEinstellungen(spiel) {
    const e = spiel.einstellungen || {};
    return neuesSpiel({
      modus: spiel.modus,
      nurDoppel: !!e.nurDoppel,
      variante: e.variante,
      verfehlt: e.verfehlt,
      spieler: spielerFuerNeues(spiel),
      start: e.start,
      doubleOut: e.doubleOut !== false,
      doubleIn: !!e.doubleIn,
      legs: e.legs,
      elo: e.elo !== false,
      wurfbild: !!e.wurfbild,
      handicapAuto: spiel.handicapAuto || null
    });
  }

  function revancheSpiel(spiel) {
    if (!spiel) throw new Error("Kein Spiel vorhanden.");
    return neuesAusEinstellungen(spiel);
  }

  /**
   * Ersetzt eine bereits abgeschlossene Aufnahme und spielt das Spiel neu ab.
   * Die laufende Teil-Aufnahme bleibt erhalten. Gibt das neue Spiel zurück.
   */
  function korrigiereAufnahme(spiel, index, neueDarts) {
    if (!spiel || !Array.isArray(spiel.aufnahmenLog) || !spiel.aufnahmenLog.length) {
      throw new Error("Für dieses Spiel sind keine Aufnahmen gespeichert.");
    }
    if (!Number.isInteger(index) || index < 0 || index >= spiel.aufnahmenLog.length) {
      throw new Error("Diese Aufnahme gibt es nicht.");
    }
    if (!Array.isArray(neueDarts) || !neueDarts.length) {
      throw new Error("Mindestens einen Dart eingeben.");
    }
    const log = spiel.aufnahmenLog.map(function (x, i) {
      return { leg: x.leg, spieler: x.spieler, darts: i === index ? neueDarts.slice() : (x.darts || []).slice() };
    });
    const aktuell = Array.isArray(spiel.aufnahme) ? spiel.aufnahme.slice() : [];
    const s = neuesAusEinstellungen(spiel);
    s.id = spiel.id;
    s.erstellt = spiel.erstellt;
    s.turnier = spiel.turnier || null;
    let z = s;
    function spieleAufnahme(werfer, darts) {
      if (z.sieger != null || !z.spieler[werfer]) return;
      z.aktiv = werfer;
      z.aufnahme = [];
      z.aufnahmeStart = startWerte(z);
      for (let k = 0; k < darts.length; k++) {
        if (z.sieger != null) break;
        const r = wurf(z, darts[k]);
        z = r.spiel;
      }
      // Eine Aufnahme endet nach genug Darts, Bust oder Checkout. Fehlende Darts auffüllen,
      // falls die Korrektur kürzer als das Aufnahme-Limit ist.
      let schutz = 0;
      while (z.sieger == null && z.aktiv === werfer && z.aufnahme.length > 0 && schutz < 8) {
        schutz += 1;
        const r = wurf(z, { daneben: true });
        z = r.spiel;
      }
    }
    for (let i = 0; i < log.length; i++) {
      if (z.sieger != null) break;
      spieleAufnahme(log[i].spieler, log[i].darts);
    }
    if (z.sieger == null) {
      z.aktiv = spiel.aktiv;
      z.aufnahme = [];
      z.aufnahmeStart = startWerte(z);
      for (let k = 0; k < aktuell.length; k++) {
        if (z.sieger != null) break;
        const r = wurf(z, aktuell[k]);
        z = r.spiel;
      }
    }
    // Bereits gespielte Leg-Dauern aus dem alten Verlauf übernehmen.
    const altLegs = Array.isArray(spiel.legVerlauf) ? spiel.legVerlauf : [];
    (z.legVerlauf || []).forEach(function (lv) {
      const alt = altLegs.find(function (x) { return x.leg === lv.leg; });
      if (alt && typeof alt.dauer === "number") lv.dauer = alt.dauer;
    });
    return z;
  }

  /* ---------- Verlauf und Statistik ---------- */

  function archivEintrag(spiel) {
    return {
      id: spiel.id,
      modus: spiel.modus,
      gestartet: spiel.erstellt,
      beendet: spiel.beendet || jetzt(),
      einstellungen: klon(spiel.einstellungen),
      handicapAuto: spiel.handicapAuto && typeof spiel.handicapAuto === "object" ? klon(spiel.handicapAuto) : undefined,
      elo: spiel.modus === "x01-teams" ? false : !(spiel.einstellungen && spiel.einstellungen.elo === false),
      team: spiel.modus === "x01-teams" ? true : undefined,
      spieler: spiel.spieler.map(function (p) {
        return {
          name: p.name,
          bot: !!p.bot,
          stufe: p.stufe || 0,
          legs: p.legs,
          stats: klon(p.stats),
          punkte: typeof p.punkte === "number" ? p.punkte : undefined,
          team: spiel.modus === "x01-teams" ? p.team : undefined,
          hoechstes: spiel.modus === "training121" ? (p.hoechstes || 0) : undefined,
          gesamt: spiel.modus === "catch40" ? (p.gesamt || 0) : undefined,
          marks: spiel.modus === "cricket" ? klon(p.marks) : undefined,
          leben: spiel.modus === "killer" ? p.leben : undefined,
          zahl: spiel.modus === "killer" ? p.zahl : undefined,
          killer: spiel.modus === "killer" ? !!p.killer : undefined,
          handicapStart: spiel.modus === "x01" && p.handicapStart != null ? p.handicapStart : undefined,
          extraDarts: spiel.modus === "x01" && p.extraDarts ? p.extraDarts : undefined,
          wurfbild: p.wurfbild && typeof p.wurfbild === "object" ? klon(p.wurfbild) : undefined
        };
      }),
      legVerlauf: Array.isArray(spiel.legVerlauf) && spiel.legVerlauf.length ? klon(spiel.legVerlauf) : undefined,
      sieger: spiel.sieger !== null && spiel.spieler[spiel.sieger] ? spiel.spieler[spiel.sieger].name : null,
      legs: spiel.spieler.map(function (p) { return p.legs; }),
      turnier: spiel.turnier ? { id: spiel.turnier.id, name: spiel.turnier.name, matchId: spiel.turnier.matchId } : null,
      dartSet: spiel.dartSet && spiel.dartSet.name ? klon(spiel.dartSet) : undefined,
      aufnahmenLog: Array.isArray(spiel.aufnahmenLog) && spiel.aufnahmenLog.length ? klon(spiel.aufnahmenLog) : undefined
    };
  }

  function statistik(verlauf) {
    const map = {};
    function eintrag(name) {
      if (!map[name]) {
        map[name] = {
          name: name,
          spiele: 0,
          siege: 0,
          legs: 0,
          modi: { x01: 0, cricket: 0, clock: 0, killer: 0 },
          x01: { darts: 0, punkte: 0, aufnahmen: 0, beste: 0, genau180: 0, ueber100: 0, checkouts: 0, checkoutVersuche: 0, hoechstesFinish: 0 }
        };
      }
      return map[name];
    }
    (verlauf || []).forEach(function (g) {
      // Team-Spiele haben einen geteilten Punktestand und sind niemandes persönliche Statistik.
      if (g.modus === "x01-teams") return;
      (g.spieler || []).forEach(function (p) {
        const s = eintrag(p.name);
        s.spiele += 1;
        s.legs += p.legs || 0;
        if (g.sieger === p.name) s.siege += 1;
        s.modi[g.modus] = (s.modi[g.modus] || 0) + 1;
        if (g.modus === "x01" || g.modus === "elimination") {
          const st = p.stats || {};
          s.x01.darts += st.darts || 0;
          s.x01.punkte += st.punkte || 0;
          s.x01.aufnahmen += st.aufnahmen || 0;
          s.x01.beste = Math.max(s.x01.beste, st.beste || 0);
          s.x01.genau180 += st.genau180 || 0;
          s.x01.ueber100 += st.ueber100 || 0;
          s.x01.checkouts += st.checkouts || 0;
          s.x01.checkoutVersuche += st.checkoutVersuche || 0;
          s.x01.hoechstesFinish = Math.max(s.x01.hoechstesFinish, st.hoechstesFinish || 0);
        }
      });
    });
    return Object.keys(map).map(function (k) {
      const s = map[k];
      s.schnitt = s.x01.darts > 0 ? (s.x01.punkte * 3) / s.x01.darts : 0;
      return s;
    }).sort(function (a, b) {
      if (b.siege !== a.siege) return b.siege - a.siege;
      if (b.schnitt !== a.schnitt) return b.schnitt - a.schnitt;
      return a.name.localeCompare(b.name, "de");
    });
  }

  /* ---------- Turnier ---------- */

  function naechsteZweierpotenz(n) {
    let p = 2;
    while (p < n) p *= 2;
    return p;
  }

  function seedReihenfolge(size) {
    if (size <= 1) return [1];
    const vor = seedReihenfolge(size / 2);
    const out = [];
    vor.forEach(function (s) {
      out.push(s);
      out.push(size + 1 - s);
    });
    return out;
  }

  function koMatches(spieler) {
    const size = naechsteZweierpotenz(spieler.length);
    const seeds = seedReihenfolge(size);
    const runden = Math.log2(size);
    const matches = [];
    for (let r = 0; r < runden; r++) {
      for (let pos = 0; pos < size / Math.pow(2, r + 1); pos++) {
        matches.push({
          id: "m" + r + "-" + pos,
          runde: r,
          position: pos,
          a: null,
          b: null,
          legsA: 0,
          legsB: 0,
          sieger: null,
          spielId: null
        });
      }
    }
    for (let pos = 0; pos < size / 2; pos++) {
      const a = spieler[seeds[pos * 2] - 1] || null;
      const b = spieler[seeds[pos * 2 + 1] - 1] || null;
      const m = matches.find(function (x) { return x.runde === 0 && x.position === pos; });
      m.a = a;
      m.b = b;
      if (a && !b) { m.sieger = a; m.freilos = true; }
      if (b && !a) { m.sieger = b; m.freilos = true; }
    }
    return matches;
  }

  function koWeiter(turnier) {
    const runden = Math.max.apply(null, turnier.matches.map(function (m) { return m.runde; })) + 1;
    for (let r = 0; r < runden; r++) {
      const ms = turnier.matches.filter(function (m) { return m.runde === r; })
        .sort(function (a, b) { return a.position - b.position; });
      ms.forEach(function (m) {
        if (!m.sieger) return;
        if (r === runden - 1) {
          turnier.sieger = m.sieger;
          turnier.fertig = true;
          return;
        }
        const ziel = turnier.matches.find(function (x) {
          return x.runde === r + 1 && x.position === Math.floor(m.position / 2);
        });
        if (!ziel) return;
        if (m.position % 2 === 0) {
          if (!ziel.a) ziel.a = m.sieger;
        } else if (!ziel.b) {
          ziel.b = m.sieger;
        }
      });
    }
  }

  /* Doppel-K.O.: Gewinnerrunde, Verliererrunde, großes Finale und ggf. Entscheidungsspiel. */
  function doppelkoMatches(spieler) {
    const size = naechsteZweierpotenz(spieler.length);
    const runden = Math.log2(size);
    const wb = koMatches(spieler).map(function (m) {
      m.bereich = "wb";
      if (m.sieger) m.entschieden = true;
      return m;
    });
    const matches = wb.slice();
    function quelle(bereich, runde, position, art) {
      return { bereich: bereich, runde: runde, position: position, art: art };
    }
    function lbMatch(runde, position, qa, qb) {
      const m = {
        id: "l" + runde + "-" + position,
        runde: runde,
        position: position,
        bereich: "lb",
        a: null, b: null, legsA: 0, legsB: 0, sieger: null, spielId: null,
        freilos: false, entschieden: false, quelleA: qa, quelleB: qb
      };
      matches.push(m);
      return m;
    }
    if (runden >= 2) {
      for (let j = 0; j < size / 4; j++) {
        lbMatch(0, j, quelle("wb", 0, 2 * j, "verlierer"), quelle("wb", 0, 2 * j + 1, "verlierer"));
      }
      if (runden === 2) {
        lbMatch(1, 0, quelle("lb", 0, 0, "sieger"), quelle("wb", 1, 0, "verlierer"));
      } else {
        for (let j = 0; j < size / 4; j++) {
          lbMatch(1, j, quelle("lb", 0, j, "sieger"), quelle("wb", 1, size / 4 - 1 - j, "verlierer"));
        }
        lbMatch(2, 0, quelle("lb", 1, 0, "sieger"), quelle("lb", 1, 1, "sieger"));
        lbMatch(3, 0, quelle("lb", 2, 0, "sieger"), quelle("wb", 2, 0, "verlierer"));
      }
    }
    const letzteLbRunde = runden === 2 ? 1 : 3;
    matches.push({
      id: "f-0", runde: 0, position: 0, bereich: "final",
      a: null, b: null, legsA: 0, legsB: 0, sieger: null, spielId: null,
      freilos: false, entschieden: false,
      quelleA: runden === 1 ? quelle("wb", 0, 0, "sieger") : quelle("wb", runden - 1, 0, "sieger"),
      quelleB: runden === 1 ? quelle("wb", 0, 0, "verlierer") : quelle("lb", letzteLbRunde, 0, "sieger")
    });
    return matches;
  }

  function quelleWert(turnier, quelle) {
    const m = turnier.matches.find(function (x) {
      return x.bereich === quelle.bereich && x.runde === quelle.runde && x.position === quelle.position;
    });
    if (!m) return { fertig: true, name: null };
    const fertig = m.entschieden || !!m.sieger;
    if (!fertig) return { fertig: false, name: null };
    if (quelle.art === "sieger") return { fertig: true, name: m.sieger || null };
    if (!m.a || !m.b || !m.sieger) return { fertig: true, name: null };
    return { fertig: true, name: m.sieger === m.a ? m.b : m.a };
  }

  function doppelkoWeiter(turnier) {
    const wbMs = turnier.matches.filter(function (m) { return m.bereich === "wb"; });
    const wbRunden = Math.max.apply(null, wbMs.map(function (m) { return m.runde; })) + 1;
    for (let r = 0; r < wbRunden - 1; r++) {
      const ms = wbMs.filter(function (m) { return m.runde === r; }).sort(function (a, b) { return a.position - b.position; });
      ms.forEach(function (m) {
        if (!m.sieger) return;
        const ziel = wbMs.find(function (x) { return x.runde === r + 1 && x.position === Math.floor(m.position / 2); });
        if (!ziel) return;
        if (m.position % 2 === 0) { if (!ziel.a) ziel.a = m.sieger; }
        else if (!ziel.b) ziel.b = m.sieger;
      });
    }
    let geaendert = true;
    let schutz = 0;
    while (geaendert && schutz++ < 80) {
      geaendert = false;
      turnier.matches.forEach(function (m) {
        if (m.bereich === "wb" || m.entschieden || !m.quelleA || !m.quelleB) return;
        const wa = m.a ? { fertig: true, name: m.a } : quelleWert(turnier, m.quelleA);
        const wb = m.b ? { fertig: true, name: m.b } : quelleWert(turnier, m.quelleB);
        if (!m.a && wa.fertig && wa.name) { m.a = wa.name; geaendert = true; }
        if (!m.b && wb.fertig && wb.name) { m.b = wb.name; geaendert = true; }
        const aF = !!m.a || wa.fertig;
        const bF = !!m.b || wb.fertig;
        if (!aF || !bF || (m.a && m.b)) return;
        m.entschieden = true;
        if (m.a || m.b) {
          m.sieger = m.a || m.b;
          m.freilos = true;
        }
        geaendert = true;
      });
    }
    const wbFinale = wbMs.find(function (m) { return m.runde === wbRunden - 1; });
    const wbSieger = wbFinale ? wbFinale.sieger : null;
    const finale = turnier.matches.find(function (m) { return m.bereich === "final"; });
    if (finale && finale.entschieden && finale.sieger) {
      if (finale.sieger === wbSieger) {
        turnier.sieger = wbSieger;
        turnier.fertig = true;
      } else {
        let reset = turnier.matches.find(function (m) { return m.bereich === "reset"; });
        if (!reset) {
          reset = {
            id: "f-1", runde: 1, position: 0, bereich: "reset",
            a: finale.a, b: finale.b, legsA: 0, legsB: 0, sieger: null, spielId: null,
            freilos: false, entschieden: false, quelleA: null, quelleB: null
          };
          turnier.matches.push(reset);
        } else if (reset.entschieden && reset.sieger) {
          turnier.sieger = reset.sieger;
          turnier.fertig = true;
        }
      }
    }
  }

  function turnierErstellen(o) {
    o = o || {};
    const spieler = (o.spieler || []).slice(0, 8);
    if (spieler.length < 2) throw new Error("Mindestens zwei Spieler nötig.");
    const format = o.format === "liga" ? "liga" : o.format === "doppelko" ? "doppelko" : "ko";
    const t = {
      id: neueId("tu"),
      name: o.name || "Dart-Turnier",
      format: format,
      bestOf: Math.max(1, Number(o.bestOf) || 1),
      elo: o.elo !== false,
      erstellt: jetzt(),
      spieler: spieler,
      matches: [],
      sieger: null,
      fertig: false
    };
    if (format === "liga") {
      let n = 0;
      for (let i = 0; i < spieler.length; i++) {
        for (let j = i + 1; j < spieler.length; j++) {
          t.matches.push({
            id: "l" + n++,
            runde: 0,
            position: t.matches.length,
            a: spieler[i],
            b: spieler[j],
            legsA: 0,
            legsB: 0,
            sieger: null,
            spielId: null
          });
        }
      }
    } else if (format === "doppelko") {
      t.matches = doppelkoMatches(spieler);
      doppelkoWeiter(t);
    } else {
      t.matches = koMatches(spieler);
      koWeiter(t);
    }
    return t;
  }

  function turnierStarten(turnier, matchId, spielId) {
    const t = klon(turnier);
    const m = t.matches.find(function (x) { return x.id === matchId; });
    if (!m || m.sieger) return t;
    m.spielId = spielId || "laeuft";
    return t;
  }

  function turnierAbbrechen(turnier, matchId) {
    const t = klon(turnier);
    const m = t.matches.find(function (x) { return x.id === matchId; });
    if (m) m.spielId = null;
    return t;
  }

  function turnierErgebnis(turnier, matchId, o) {
    o = o || {};
    const t = klon(turnier);
    const m = t.matches.find(function (x) { return x.id === matchId; });
    if (!m || m.sieger) return t;
    m.sieger = o.siegerName || null;
    m.legsA = Number(o.legsA) || 0;
    m.legsB = Number(o.legsB) || 0;
    m.spielId = null;
    if (m.sieger) m.entschieden = true;
    if (t.format === "ko") {
      koWeiter(t);
    } else if (t.format === "doppelko") {
      t.fertig = false;
      t.sieger = null;
      doppelkoWeiter(t);
    } else {
      t.fertig = t.matches.every(function (x) { return !!x.sieger; });
      if (t.fertig) {
        const tab = ligaTabelle(t);
        t.sieger = tab.length ? tab[0].name : null;
      }
    }
    return t;
  }

  function ligaTabelle(turnier) {
    const rows = {};
    turnier.spieler.forEach(function (name) {
      rows[name] = { name: name, spiele: 0, siege: 0, legsFuer: 0, legsGegen: 0, diff: 0, punkte: 0 };
    });
    turnier.matches.forEach(function (m) {
      if (!m.sieger) return;
      const a = rows[m.a];
      const b = rows[m.b];
      if (!a || !b) return;
      a.spiele += 1;
      b.spiele += 1;
      a.legsFuer += m.legsA;
      a.legsGegen += m.legsB;
      b.legsFuer += m.legsB;
      b.legsGegen += m.legsA;
      if (m.sieger === m.a) {
        a.siege += 1;
        a.punkte += 2;
      } else {
        b.siege += 1;
        b.punkte += 2;
      }
    });
    Object.keys(rows).forEach(function (k) {
      rows[k].diff = rows[k].legsFuer - rows[k].legsGegen;
    });
    return Object.keys(rows).map(function (k) { return rows[k]; }).sort(function (a, b) {
      if (b.punkte !== a.punkte) return b.punkte - a.punkte;
      if (b.diff !== a.diff) return b.diff - a.diff;
      if (b.legsFuer !== a.legsFuer) return b.legsFuer - a.legsFuer;
      return a.name.localeCompare(b.name, "de");
    });
  }


  /* ---------- Sprach-Eingabe ---------- */

  const DE_EINER = { null: 0, ein: 1, eins: 1, zwei: 2, drei: 3, vier: 4, fuenf: 5, "fünf": 5, sechs: 6, sieben: 7, acht: 8, neun: 9 };
  const DE_ZEHNER = {
    zehn: 10, elf: 11, zwoelf: 12, "zwölf": 12, dreizehn: 13, vierzehn: 14, fuenfzehn: 15, "fünfzehn": 15,
    sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19, zwanzig: 20, dreissig: 30, "dreißig": 30,
    vierzig: 40, fuenfzig: 50, "fünfzig": 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90
  };
  const EN_EINER = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const EN_ZEHNER = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

  function deBasis(w) {
    if (!w) return null;
    if (Object.prototype.hasOwnProperty.call(DE_EINER, w)) return DE_EINER[w];
    if (Object.prototype.hasOwnProperty.call(DE_ZEHNER, w)) return DE_ZEHNER[w];
    const m = /^(.+)und(.+)$/.exec(w);
    if (m && Object.prototype.hasOwnProperty.call(DE_EINER, m[1]) && DE_EINER[m[1]] > 0 && Object.prototype.hasOwnProperty.call(DE_ZEHNER, m[2]) && DE_ZEHNER[m[2]] >= 20) {
      return DE_ZEHNER[m[2]] + DE_EINER[m[1]];
    }
    return null;
  }

  function deZahl(w) {
    if (!w) return null;
    if (w.indexOf("tausend") >= 0) {
      const teile = w.split("tausend");
      if (teile.length !== 2) return null;
      const links = teile[0] === "" || teile[0] === "ein" || teile[0] === "eins" ? 1 : deZahl(teile[0]);
      const rechts = teile[1] === "" ? 0 : deZahl(teile[1]);
      if (links == null || links < 1 || links > 9 || rechts == null || rechts >= 1000) return null;
      return links * 1000 + rechts;
    }
    if (w.indexOf("hundert") >= 0) {
      const teile = w.split("hundert");
      if (teile.length !== 2) return null;
      const links = teile[0] === "" || teile[0] === "ein" || teile[0] === "eins" ? 1 : deBasis(teile[0]);
      const rechts = teile[1] === "" ? 0 : deBasis(teile[1]);
      if (links == null || links < 1 || links > 9 || rechts == null || rechts >= 100) return null;
      return links * 100 + rechts;
    }
    return deBasis(w);
  }

  function parseZahl(text) {
    const roh = String(text == null ? "" : text).toLowerCase().trim();
    if (!roh) return null;
    const sauber = roh.replace(/[.,!?;:]/g, " ").replace(/-/g, " ").replace(/\s+/g, " ").trim();
    if (!sauber) return null;
    if (/^\d{1,3}$/.test(sauber)) {
      const n = parseInt(sauber, 10);
      return isFinite(n) ? n : null;
    }
    const en = sauber.split(" ").filter(Boolean);
    let enGueltig = en.length > 0, enWert = 0, enAktuell = 0, enZahl = false;
    for (let i = 0; i < en.length && enGueltig; i++) {
      const w = en[i];
      if (w === "and") continue;
      if (w === "hundred") { enAktuell = (enAktuell || 1) * 100; enZahl = true; }
      else if (w === "thousand") { enWert += (enAktuell || 1) * 1000; enAktuell = 0; enZahl = true; }
      else if (Object.prototype.hasOwnProperty.call(EN_EINER, w)) { enAktuell += EN_EINER[w]; enZahl = true; }
      else if (Object.prototype.hasOwnProperty.call(EN_ZEHNER, w)) { enAktuell += EN_ZEHNER[w]; enZahl = true; }
      else enGueltig = false;
    }
    if (enGueltig && enZahl) return enWert + enAktuell;
    const de = sauber.replace(/ /g, "");
    const n = deZahl(de);
    return n == null ? null : n;
  }

  function parseSprachBefehl(text) {
    const original = String(text == null ? "" : text).trim();
    const t = original.toLowerCase().replace(/[.,!?;:"'-]/g, " ").replace(/\s+/g, " ").trim();
    if (!t) return { typ: "unbekannt", text: original, eingabe: original };
    function ergebnis(o) {
      o.text = original;
      o.eingabe = original;
      o.normalisiert = t;
      return o;
    }
    if (/(^|\s)(bust|busted|überworfen|ueberworfen|uberworfen|too many|zu viel|zuviel)(\s|$)/.test(t)) return ergebnis({ typ: "bust" });
    if (/(^|\s)(kein(en|e)?\s*(score|punkte?|wurf|treffer)|no\s+score|nichts|nix|zero|null|leer)(\s|$)/.test(t) || t === "0") {
      return ergebnis({ typ: "keinScore" });
    }
    if (/\b(fehlwurf|fehlwuerfe|fehlwürfe|fehlschuss|daneben|vorbei|miss|missed|off\s*board|offboard)\b/.test(t)) {
      return ergebnis({ typ: "miss" });
    }
    function dart(segment, mult) {
      if (!Number.isInteger(segment) || !Number.isInteger(mult)) return null;
      if (segment >= 1 && segment <= 20 && mult >= 1 && mult <= 3) return ergebnis({ typ: "dart", dart: { segment: segment, mult: mult } });
      if (segment === 25 && (mult === 1 || mult === 2)) return ergebnis({ typ: "dart", dart: { segment: 25, mult: mult } });
      return null;
    }
    const kompakt = t.replace(/\s+/g, "");
    let mk = /^([tds])(\d{1,2})$/.exec(kompakt);
    if (mk) {
      const mult = mk[1] === "t" ? 3 : mk[1] === "d" ? 2 : 1;
      const r = dart(parseInt(mk[2], 10), mult);
      if (r) return r;
    }
    if (/^(bull|bullen|bulls|singlebull)$/.test(kompakt)) return dart(25, 1);
    if (/^(bullseye|doublebull|doppelbull|dbull)$/.test(kompakt)) return dart(25, 2);
    let mult = 0;
    let rest = t;
    const regeln = [
      [/\b(triple|treble|dreifach|dreier|tripel)\b/, 3],
      [/\b(double|doppel|doppelt)\b/, 2],
      [/\b(single|einfach)\b/, 1]
    ];
    for (let i = 0; i < regeln.length; i++) {
      if (regeln[i][0].test(rest)) {
        mult = regeln[i][1];
        rest = rest.replace(regeln[i][0], " ").replace(/\s+/g, " ").trim();
        break;
      }
    }
    if (mult) {
      rest = rest.replace(/\b(auf|die|der|den|das|the|a|on|number|zahl|feld)\b/g, " ").replace(/\s+/g, " ").trim();
      if (/^(bull|bullen|bulls|bullseye)$/.test(rest.replace(/\s+/g, ""))) return dart(25, mult === 1 ? 1 : 2);
      const seg = parseZahl(rest);
      if (seg != null) {
        const r = dart(seg, mult);
        if (r) return r;
      }
      return ergebnis({ typ: "unbekannt", grund: "dart" });
    }
    const zahl = parseZahl(t);
    if (zahl != null && zahl >= 0 && zahl <= 180) return ergebnis({ typ: "score", wert: zahl });
    return ergebnis({ typ: "unbekannt" });
  }

  function dartFuerWert(v) {
    if (v === 0) return { daneben: true };
    if (v <= 20) return { segment: v, mult: 1 };
    if (v === 25) return { segment: 25, mult: 1 };
    if (v === 50) return { segment: 25, mult: 2 };
    if (v <= 40 && v % 2 === 0) return { segment: v / 2, mult: 2 };
    if (v <= 60 && v % 3 === 0) return { segment: v / 3, mult: 3 };
    return null;
  }

  function doppelDartFuerWert(v) {
    if (v === 50) return { segment: 25, mult: 2 };
    if (v >= 2 && v <= 40 && v % 2 === 0) return { segment: v / 2, mult: 2 };
    return null;
  }

  function wertMoeglich(v) {
    return v === 0 || dartFuerWert(v) !== null;
  }

  function scoreFolgeBesser(a, b) {
    if (!b) return true;
    let za = 0, zb = 0, ea = 0, eb = 0;
    const bevorzugt = [40, 50, 60];
    for (let i = 0; i < a.length; i++) {
      const va = a[i].wert, vb = b[i].wert;
      if (va === 0) za++; else if (va > 20 && bevorzugt.indexOf(va) < 0) ea++;
      if (vb === 0) zb++; else if (vb > 20 && bevorzugt.indexOf(vb) < 0) eb++;
    }
    if (za !== zb) return za < zb;
    if (ea !== eb) return ea < eb;
    const sa = a.map(function (x) { return x.wert; }).sort(function (x, y) { return y - x; });
    const sb = b.map(function (x) { return x.wert; }).sort(function (x, y) { return y - x; });
    for (let i = 0; i < sa.length; i++) {
      if (sa[i] !== sb[i]) return sa[i] > sb[i];
    }
    return false;
  }

  function scoreZuDarts(wert, anzahl, rest, doubleOut) {
    const ziel = Math.floor(Number(wert));
    const plaetze = Math.floor(Number(anzahl));
    if (!isFinite(ziel) || !isFinite(plaetze) || ziel < 0 || plaetze < 1 || plaetze > 6) return null;
    if (ziel > 60 * plaetze) return null;
    const restZahl = rest == null ? null : Math.floor(Number(rest));
    const letzterDouble = !!doubleOut && restZahl != null && ziel === restZahl;
    if (letzterDouble && ziel < 2) return null;
    const werte = [];
    for (let v = 0; v <= 60; v++) if (wertMoeglich(v)) werte.push(v);
    const memo = {};
    function suche(r, platz) {
      if (platz === 0) return r === 0 ? [] : null;
      if (r < 0 || r > 60 * platz) return null;
      if (platz === 1) {
        if (letzterDouble) {
          const dd = doppelDartFuerWert(r);
          return dd ? [{ wert: r, dart: dd }] : null;
        }
        return wertMoeglich(r) ? [{ wert: r, dart: dartFuerWert(r) }] : null;
      }
      const key = platz + ":" + r;
      if (Object.prototype.hasOwnProperty.call(memo, key)) return memo[key];
      let best = null;
      for (let i = 0; i < werte.length; i++) {
        const v = werte[i];
        if (v > r) continue;
        const tail = suche(r - v, platz - 1);
        if (!tail) continue;
        const kandidat = [{ wert: v, dart: v === 0 ? { daneben: true } : dartFuerWert(v) }].concat(tail);
        if (scoreFolgeBesser(kandidat, best)) best = kandidat;
      }
      memo[key] = best;
      return best;
    }
    const folge = suche(ziel, plaetze);
    if (!folge) return null;
    return folge.map(function (x) { return x.dart; });
  }

  function bustAusloesen(spielAlt) {
    const spiel = klon(spielAlt);
    if (!spiel || spiel.sieger != null) return { spiel: spiel, ereignis: "fertig" };
    const p = spiel.spieler[spiel.aktiv];
    if (!p) return { spiel: spiel, ereignis: "leer" };
    const start = spiel.aufnahmeStart || startWerte(spiel);
    if (spiel.modus === "x01" || spiel.modus === "elimination") {
      p.punkte = start.punkte;
      p.eingestiegen = !!start.eingestiegen;
    } else if (spiel.modus === "x01-teams") {
      teamPunkte(spiel, spiel.aktiv % 2, start.punkte);
      teamEingestiegen(spiel, spiel.aktiv % 2, !!start.eingestiegen);
    } else if (spiel.modus === "catch40" || spiel.modus === "training121") {
      p.punkte = start.punkte;
    }
    const dartsInVisit = spiel.aufnahme.length;
    const werfer = spiel.aktiv;
    const legNr = spiel.leg || 1;
    const zugDarts = spiel.aufnahme.slice();
    const geworfen = zugDarts.reduce(function (a, x) { return a + dartWert(x); }, 0);
    turnBeenden(spiel, { bust: true });
    const ergebnis = { ereignis: "bust", summe: 0, bust: true, geworfen: geworfen, bustGrund: "ueberworfen", bustText: "Überworfen" };
    const vu = aufnahmeEnde(spiel, ergebnis, true, dartsInVisit);
    if (vu && vu.legEnde) {
      legAbschluss(spiel, vu.legGewinner, ergebnis);
      return { spiel: spiel, ereignis: ergebnis.ereignis, ergebnis: ergebnis };
    }
    zumNaechsten(spiel);
    ergebnis.zugEnde = true;
    spiel.letzterZug = { leg: legNr, spieler: werfer, darts: zugDarts, summe: geworfen, bust: true, grund: "Überworfen" };
    return { spiel: spiel, ereignis: "bust", ergebnis: ergebnis };
  }

  /* ---------- Zug-Ende-Anzeige (2.3) ---------- */

  /**
   * Reiner Countdown für die Zug-Ende-Anzeige: 4 Sekunden, dann geht es von selbst weiter.
   * sekunden zählt 4, 3, 2, 1 – bei restMs 0 ist der Zug vorbei (fertig).
   */
  function zugEndeStand(verstrichenMs, dauerSekunden) {
    const dauer = Math.max(1, Number(dauerSekunden) || ZUG_ENDE_SEKUNDEN) * 1000;
    const v = Math.max(0, Number(verstrichenMs) || 0);
    const rest = Math.max(0, dauer - v);
    return {
      fertig: rest <= 0,
      restMs: rest,
      sekunden: Math.ceil(rest / 1000),
      anteil: Math.max(0, Math.min(1, rest / dauer)),
      dauerMs: dauer
    };
  }

  /**
   * Anzeige-Daten für das Zug-Ende aus dem letzten Zug eines Spiels.
   * art "normal": großer Wert = Summe, Label GEWORFEN.
   * art "bust": großer Text BUST, Grund (Überworfen / Kein Double), geworfene Summe klein.
   */
  function zugEndeInfo(spiel, zug) {
    if (!spiel || !zug || typeof zug !== "object") return null;
    const darts = Array.isArray(zug.darts) ? zug.darts.map(function (d) {
      return { segment: d && d.segment ? Number(d.segment) : 0, mult: d && d.mult ? Number(d.mult) : 1, daneben: !!(d && d.daneben) };
    }) : [];
    const summe = typeof zug.summe === "number" && isFinite(zug.summe)
      ? zug.summe
      : darts.reduce(function (a, d) { return a + dartWert(d); }, 0);
    const bust = !!zug.bust;
    const werfer = spiel.spieler && spiel.spieler[zug.spieler] ? spiel.spieler[zug.spieler] : null;
    const naechster = spiel.spieler && spiel.spieler[spiel.aktiv] ? spiel.spieler[spiel.aktiv] : null;
    const dartsText = darts.map(function (d) { return dartLabel(d); }).join(" · ");
    const grund = bust ? (zug.grund || "Überworfen") : "";
    return {
      art: bust ? "bust" : "normal",
      spieler: zug.spieler,
      name: werfer ? werfer.name : "",
      summe: summe,
      gross: bust ? "BUST" : String(summe),
      label: bust ? "" : "GEWORFEN",
      grund: grund,
      klein: bust ? "GEWORFEN " + summe : "",
      bust: bust,
      darts: darts,
      dartsText: dartsText,
      naechster: spiel.aktiv,
      naechsterName: naechster ? naechster.name : "",
      leg: zug.leg || spiel.leg || 1
    };
  }

  /**
   * Zug-Ende-Anzeige für Daily Checkout: gelöst / nicht gelöst plus Grund und geworfene Summe.
   */
  function zugEndeDaily(rest, darts, maxDarts) {
    const pruefung = checkoutPruefen(rest, darts, maxDarts);
    const liste = Array.isArray(darts) ? darts.filter(function (d) { return d && typeof d === "object"; }).slice(0, 3) : [];
    return {
      geloest: pruefung.geloest,
      titel: pruefung.geloest ? "GELÖST" : "NICHT GELÖST",
      grund: pruefung.grund,
      summe: pruefung.summe,
      rest: Number(rest),
      restNach: pruefung.restNach,
      maxDarts: pruefung.maxDarts,
      darts: liste,
      dartsText: liste.map(function (d) { return dartLabel(d); }).join(" · "),
      klein: "GEWORFEN " + pruefung.summe
    };
  }

  /* ---------- Online-Liga ---------- */

  function onlineLigaTabelle(liga) {
    const quelle = liga && typeof liga === "object" ? liga : {};
    const punkteSieg = Number(quelle.punkteSieg) === 3 ? 3 : 2;
    const rows = {};
    function zeile(name) {
      if (!rows[name]) rows[name] = { name: name, spiele: 0, siege: 0, legsFuer: 0, legsGegen: 0, diff: 0, punkte: 0 };
      return rows[name];
    }
    (Array.isArray(quelle.spiele) ? quelle.spiele : []).forEach(function (g) {
      if (!g || !Array.isArray(g.spieler) || g.spieler.length < 2 || !g.sieger) return;
      const legs = Array.isArray(g.legs) ? g.legs : [];
      if (g.team || g.spieler.length === 2) {
        const a = zeile(g.spieler[0]), b = zeile(g.spieler[1]);
        const la = Number(legs[0]) || 0, lb = Number(legs[1]) || 0;
        a.spiele += 1; b.spiele += 1;
        a.legsFuer += la; a.legsGegen += lb;
        b.legsFuer += lb; b.legsGegen += la;
        if (g.sieger === a.name) { a.siege += 1; a.punkte += punkteSieg; }
        else if (g.sieger === b.name) { b.siege += 1; b.punkte += punkteSieg; }
        return;
      }
      g.spieler.forEach(function (name, i) {
        const r = zeile(name);
        r.spiele += 1;
        let eigene = Number(legs[i]) || 0;
        let andere = 0;
        for (let j = 0; j < g.spieler.length; j++) if (j !== i) andere += Number(legs[j]) || 0;
        r.legsFuer += eigene;
        r.legsGegen += andere;
        if (g.sieger === name) { r.siege += 1; r.punkte += punkteSieg; }
      });
    });
    Object.keys(rows).forEach(function (k) { rows[k].diff = rows[k].legsFuer - rows[k].legsGegen; });
    return Object.keys(rows).map(function (k) { return rows[k]; }).sort(function (a, b) {
      if (b.punkte !== a.punkte) return b.punkte - a.punkte;
      if (b.diff !== a.diff) return b.diff - a.diff;
      if (b.legsFuer !== a.legsFuer) return b.legsFuer - a.legsFuer;
      return a.name.localeCompare(b.name, "de");
    });
  }

  /* ---------- Team-Generator ---------- */

  function teamsMischen(spieler, modus, eloMap, rng) {
    const namen = (Array.isArray(spieler) ? spieler : []).filter(function (n) { return typeof n === "string" && n.trim(); }).map(function (n) { return n.trim(); });
    if (namen.length < 2) throw new Error("Mindestens zwei Spieler nötig.");
    if (namen.length > 12) throw new Error("Höchstens zwölf Spieler pro Team-Mix.");
    const zufall = typeof rng === "function" ? rng : Math.random;
    const eloVon = function (name) {
      const w = eloMap && eloMap[name] != null ? Number(eloMap[name]) : NaN;
      return isFinite(w) ? w : eloStart(name);
    };
    const a = [], b = [];
    let sa = 0, sb = 0;
    if (modus === "staerke") {
      const sortiert = namen.slice().sort(function (x, y) {
        return eloVon(y) - eloVon(x) || x.localeCompare(y, "de");
      });
      sortiert.forEach(function (name) {
        const wert = eloVon(name);
        let nachA;
        if (a.length === b.length) {
          if (sa !== sb) nachA = sa < sb;
          else nachA = true;
        } else {
          nachA = a.length < b.length;
        }
        if (nachA) { a.push(name); sa += wert; } else { b.push(name); sb += wert; }
      });
    } else {
      const gemischt = namen.slice();
      for (let i = gemischt.length - 1; i > 0; i--) {
        const j = Math.max(0, Math.min(i, Math.floor(zufall() * (i + 1))));
        const tmp = gemischt[i]; gemischt[i] = gemischt[j]; gemischt[j] = tmp;
      }
      gemischt.forEach(function (name, i) {
        const wert = eloVon(name);
        if (i % 2 === 0) { a.push(name); sa += wert; } else { b.push(name); sb += wert; }
      });
    }
    return {
      modus: modus === "staerke" ? "staerke" : "zufall",
      teamA: { name: "Team A", spieler: a, summe: Math.round(sa), durchschnitt: a.length ? Math.round(sa / a.length) : 0 },
      teamB: { name: "Team B", spieler: b, summe: Math.round(sb), durchschnitt: b.length ? Math.round(sb / b.length) : 0 },
      differenz: Math.abs(Math.round(sa - sb))
    };
  }

  /* ---------- Turnier-Code ---------- */

  function b64urlAusText(text) {
    if (typeof Buffer !== "undefined") {
      return Buffer.from(String(text), "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    const bytes = new TextEncoder().encode(String(text));
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function textAusB64url(code) {
    let b64 = String(code || "").replace(/-/g, "+").replace(/_/g, "/").replace(/\s+/g, "");
    if (!b64) return null;
    while (b64.length % 4) b64 += "=";
    try {
      if (typeof Buffer !== "undefined") return Buffer.from(b64, "base64").toString("utf8");
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder().decode(bytes);
    } catch (e) {
      return null;
    }
  }

  function turnierCode(turnier) {
    if (!turnier || !Array.isArray(turnier.matches) || !Array.isArray(turnier.spieler) || turnier.spieler.length < 2) return "";
    const kurz = {
      v: 1,
      i: turnier.id || "",
      n: turnier.name || "Turnier",
      f: turnier.format === "liga" ? "liga" : turnier.format === "doppelko" ? "doppelko" : "ko",
      b: Math.max(1, Number(turnier.bestOf) || 1),
      e: turnier.elo !== false,
      s: turnier.spieler.slice(0, 8),
      r: turnier.erstellt || null,
      x: !!turnier.fertig,
      g: turnier.sieger || null,
      m: turnier.matches.map(function (m) {
        return [m.id, m.runde || 0, m.position || 0, m.bereich || "haupt", m.a || null, m.b || null,
          Number(m.legsA) || 0, Number(m.legsB) || 0, m.sieger || null, m.freilos ? 1 : 0, m.entschieden ? 1 : 0,
          m.quelleA || null, m.quelleB || null];
      })
    };
    return "FB1." + b64urlAusText(JSON.stringify(kurz));
  }

  function turnierAusCode(code) {
    let roh = String(code == null ? "" : code).trim();
    if (roh.indexOf("turnier=") >= 0) {
      try {
        const u = new URL(roh);
        roh = u.searchParams.get("turnier") || roh;
      } catch (e) {
        const m = /[?&]turnier=([^&#\s]+)/.exec(roh);
        if (m) { try { roh = decodeURIComponent(m[1]); } catch (e2) {} }
      }
    }
    if (roh.indexOf("FB1.") === 0) roh = roh.slice(4);
    if (!roh || roh.length > 30000) return null;
    const json = textAusB64url(roh);
    if (!json) return null;
    let k;
    try { k = JSON.parse(json); } catch (e) { return null; }
    if (!k || k.v !== 1 || !Array.isArray(k.m) || !Array.isArray(k.s) || k.s.length < 2 || k.s.length > 8) return null;
    const format = k.f === "liga" ? "liga" : k.f === "doppelko" ? "doppelko" : k.f === "ko" ? "ko" : null;
    if (!format) return null;
    const spieler = k.s.filter(function (n) { return typeof n === "string" && n.trim(); }).map(function (n) { return n.slice(0, 40); });
    if (spieler.length < 2) return null;
    function quelle(q) {
      if (!q || typeof q !== "object") return null;
      const art = q.art === "verlierer" ? "verlierer" : "sieger";
      if (["wb", "lb", "final", "reset"].indexOf(q.bereich) < 0) return null;
      return { bereich: q.bereich, runde: Math.max(0, Math.floor(Number(q.runde) || 0)), position: Math.max(0, Math.floor(Number(q.position) || 0)), art: art };
    }
    const matches = [];
    for (let i = 0; i < k.m.length && i < 80; i++) {
      const m = k.m[i];
      if (!Array.isArray(m) || typeof m[0] !== "string") return null;
      const eintrag = {
        id: m[0].slice(0, 40),
        runde: Math.max(0, Math.floor(Number(m[1]) || 0)),
        position: Math.max(0, Math.floor(Number(m[2]) || 0)),
        bereich: ["haupt", "wb", "lb", "final", "reset"].indexOf(m[3]) >= 0 ? m[3] : "haupt",
        a: typeof m[4] === "string" ? m[4].slice(0, 40) : null,
        b: typeof m[5] === "string" ? m[5].slice(0, 40) : null,
        legsA: Math.max(0, Math.floor(Number(m[6]) || 0)),
        legsB: Math.max(0, Math.floor(Number(m[7]) || 0)),
        sieger: typeof m[8] === "string" ? m[8].slice(0, 40) : null,
        spielId: null,
        freilos: !!m[9],
        entschieden: !!m[10]
      };
      if (format === "doppelko") {
        eintrag.quelleA = quelle(m[11]);
        eintrag.quelleB = quelle(m[12]);
      }
      matches.push(eintrag);
    }
    if (!matches.length) return null;
    return {
      id: typeof k.i === "string" && k.i ? k.i.slice(0, 40) : neueId("tu"),
      name: typeof k.n === "string" && k.n.trim() ? k.n.trim().slice(0, 60) : "Turnier",
      format: format,
      bestOf: Math.max(1, Math.floor(Number(k.b) || 1)),
      elo: k.e !== false,
      erstellt: typeof k.r === "string" ? k.r : jetzt(),
      spieler: spieler,
      matches: matches,
      sieger: typeof k.g === "string" ? k.g.slice(0, 40) : null,
      fertig: !!k.x
    };
  }

  /* ---------- Aufwärm-Timer ---------- */

  function aufwaermRoutine() {
    return [
      { id: "zwanzig", titel: "20 Darts auf die 20", text: "Wirf 20 Darts nur auf die 20. Zähle jeden Treffer auf das Feld 20 (Single, Doppel, Triple).", darts: 20, zeit: 90 },
      { id: "doppel", titel: "Doppel-Training", text: "20 Darts auf Doppel: D1 bis D20 der Reihe nach, danach freie Doppel. Jedes Doppel zählt.", darts: 20, zeit: 120 },
      { id: "bull", titel: "Bull-Training", text: "10 Darts auf Bull oder D-Bull. Einfach Bull und Doppel-Bull zählen als Treffer.", darts: 10, zeit: 60 }
    ];
  }

  function aufwaermNeueSitzung() {
    const routine = aufwaermRoutine();
    return {
      uebungen: routine,
      index: 0,
      wurf: 0,
      treffer: 0,
      rest: routine[0].zeit,
      ergebnisse: [],
      fertig: false,
      start: Date.now()
    };
  }

  function aufwaermKlon(z) {
    return {
      uebungen: z.uebungen.map(function (u) { return { id: u.id, titel: u.titel, text: u.text, darts: u.darts, zeit: u.zeit }; }),
      index: z.index,
      wurf: z.wurf,
      treffer: z.treffer,
      rest: z.rest,
      ergebnisse: z.ergebnisse.map(function (e) { return { id: e.id, titel: e.titel, treffer: e.treffer, darts: e.darts, quote: e.quote, abgebrochen: !!e.abgebrochen, zeitAus: !!e.zeitAus }; }),
      fertig: z.fertig,
      start: z.start || Date.now()
    };
  }

  function aufwaermUebungAbschliessen(z, abgebrochen, zeitAus) {
    const u = z.uebungen[z.index];
    const darts = z.wurf;
    z.ergebnisse.push({
      id: u.id, titel: u.titel, treffer: z.treffer, darts: darts,
      quote: darts > 0 ? z.treffer / darts : 0, abgebrochen: !!abgebrochen, zeitAus: !!zeitAus
    });
    z.index += 1;
    z.wurf = 0;
    z.treffer = 0;
    if (z.index >= z.uebungen.length) {
      z.index = z.uebungen.length - 1;
      z.fertig = true;
      z.rest = 0;
    } else {
      z.rest = z.uebungen[z.index].zeit;
    }
  }

  function aufwaermWurf(zustand, getroffen) {
    const z = aufwaermKlon(zustand);
    if (z.fertig) return z;
    const u = z.uebungen[z.index];
    z.wurf += 1;
    if (getroffen) z.treffer += 1;
    if (z.wurf >= u.darts) aufwaermUebungAbschliessen(z, false, false);
    return z;
  }

  function aufwaermSekunde(zustand) {
    const z = aufwaermKlon(zustand);
    if (z.fertig) return z;
    if (z.rest > 0) z.rest -= 1;
    if (z.rest <= 0) aufwaermUebungAbschliessen(z, false, true);
    return z;
  }

  function aufwaermBeenden(zustand) {
    const z = aufwaermKlon(zustand);
    if (z.fertig) return z;
    aufwaermUebungAbschliessen(z, true, false);
    while (!z.fertig) {
      z.ergebnisse.push({ id: z.uebungen[z.index].id, titel: z.uebungen[z.index].titel, treffer: 0, darts: 0, quote: 0, abgebrochen: true, zeitAus: false });
      z.index += 1;
      if (z.index >= z.uebungen.length) {
        z.index = z.uebungen.length - 1;
        z.fertig = true;
        z.rest = 0;
      }
    }
    return z;
  }

  function aufwaermBericht(zustand) {
    const z = zustand || {};
    const ergebnisse = Array.isArray(z.ergebnisse) ? z.ergebnisse : [];
    let darts = 0, treffer = 0;
    ergebnisse.forEach(function (e) { darts += e.darts || 0; treffer += e.treffer || 0; });
    const quote = darts > 0 ? treffer / darts : 0;
    const dauer = Math.max(0, Math.round((Date.now() - (z.start || Date.now())) / 1000));
    let note = "Weiter üben – jeder Wurf zählt.";
    if (darts > 0 && quote >= 0.6) note = "Stark! Dein Arm ist warm.";
    else if (darts > 0 && quote >= 0.4) note = "Guter Aufwärm-Start – bleib dran.";
    return { darts: darts, treffer: treffer, quote: quote, dauer: dauer, uebungen: ergebnisse, note: note };
  }

  /* ---------- Dart-Sets und Abzeichen ---------- */

  function dartSetStatistik(verlauf) {
    const map = {};
    (verlauf || []).forEach(function (g) {
      const ds = g && g.dartSet;
      if (!ds || typeof ds !== "object" || !ds.name) return;
      const name = String(ds.name);
      if (!map[name]) {
        map[name] = { name: name, art: ds.art === "leih" ? "leih" : "eigen", spiele: 0, legs: 0, darts: 0, punkte: 0, genau180: 0, checkouts: 0, hoechstesFinish: 0, spieler: {} };
      }
      const s = map[name];
      s.spiele += 1;
      (g.spieler || []).forEach(function (p) {
        if (!p || p.bot) return;
        s.legs += p.legs || 0;
        if (g.modus !== "x01" && g.modus !== "elimination") return;
        const st = p.stats || {};
        s.darts += st.darts || 0;
        s.punkte += st.punkte || 0;
        s.genau180 += st.genau180 || 0;
        s.checkouts += st.checkouts || 0;
        s.hoechstesFinish = Math.max(s.hoechstesFinish, st.hoechstesFinish || 0);
        if (!s.spieler[p.name]) s.spieler[p.name] = { name: p.name, spiele: 0, darts: 0, punkte: 0, genau180: 0, checkouts: 0 };
        const ps = s.spieler[p.name];
        ps.spiele += 1;
        ps.darts += st.darts || 0;
        ps.punkte += st.punkte || 0;
        ps.genau180 += st.genau180 || 0;
        ps.checkouts += st.checkouts || 0;
      });
    });
    return Object.keys(map).map(function (k) {
      const s = map[k];
      s.schnitt = s.darts > 0 ? (s.punkte * 3) / s.darts : 0;
      s.spielerListe = Object.keys(s.spieler).map(function (n) {
        const p = s.spieler[n];
        p.schnitt = p.darts > 0 ? (p.punkte * 3) / p.darts : 0;
        return p;
      }).sort(function (a, b) { return b.schnitt - a.schnitt || a.name.localeCompare(b.name, "de"); });
      delete s.spieler;
      return s;
    }).sort(function (a, b) { return a.name.localeCompare(b.name, "de"); });
  }

  /* ---------- Kamera-Scorer (Auto-Scoring) ---------- */

  // Normalisiert die Adresse des Scorer-Dienstes (z. B. "192.168.1.20:8765" -> "http://192.168.1.20:8765").
  function scorerUrlNormalisieren(eingabe) {
    let s = String(eingabe == null ? "" : eingabe).trim();
    if (!s) return "";
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = "http://" + s;
    try {
      const u = new URL(s);
      if (u.protocol !== "http:" && u.protocol !== "https:") return "";
      if (!u.hostname) return "";
      const pfad = u.pathname.replace(/\/+$/, "");
      return (u.origin + pfad).slice(0, 200);
    } catch (e) {
      return "";
    }
  }

  // Prüft die Statusantwort des Scorer-Dienstes und liefert die Felder für die App.
  function scorerStatusPruefen(obj) {
    if (!obj || typeof obj !== "object" || obj.ok !== true || obj.dienst !== "flightbull-scorer") return null;
    return {
      version: String(obj.version || ""),
      simuliert: obj.simuliert === true,
      kalibriert: obj.kalibriert === true,
      referenz: obj.referenz === true,
      kameras: Number(obj.kameras) > 0 ? Number(obj.kameras) : 3,
      anzahlWuerfe: Number(obj.anzahl_wuerfe) > 0 ? Number(obj.anzahl_wuerfe) : 0,
      letzterWurf: obj.letzter_wurf && typeof obj.letzter_wurf === "object" ? obj.letzter_wurf : null
    };
  }

  // Wandelt einen Scorer-Wurf (Single/Double/Triple/Bull/Miss) in einen App-Dart um.
  // Gibt null zurück, wenn der Wurf ungültig oder nicht erkannt ist.
  function scorerWurfDart(wurf) {
    if (!wurf || typeof wurf !== "object" || wurf.erkannt === false) return null;
    const seg = String(wurf.segment || "");
    if (seg === "Miss") return { daneben: true };
    const nr = Number(wurf.nummer);
    if (!isFinite(nr)) return null;
    if (seg === "Bull") {
      if (nr !== 25) return null;
      const innen = wurf.ring === "innen" || wurf.ring === "double" || Number(wurf.punkte) === 50;
      return { segment: 25, mult: innen ? 2 : 1 };
    }
    if (!Number.isInteger(nr) || nr < 1 || nr > 20) return null;
    const mult = seg === "Single" ? 1 : seg === "Double" ? 2 : seg === "Triple" ? 3 : 0;
    if (!mult) return null;
    return { segment: nr, mult: mult };
  }

  function scorerWurfText(wurf) {
    if (!wurf || typeof wurf !== "object") return "";
    const seg = String(wurf.segment || "");
    if (seg === "Miss") return "MISS";
    if (seg === "Bull") {
      const innen = wurf.ring === "innen" || wurf.ring === "double" || Number(wurf.punkte) === 50;
      return innen ? "BULL 50" : "BULL 25";
    }
    const nr = Number(wurf.nummer);
    if (!isFinite(nr)) return "";
    const mult = seg === "Triple" ? 3 : seg === "Double" ? 2 : 1;
    const wert = Number(wurf.punkte) || nr * mult;
    const name = seg === "Triple" ? "TRIPLE" : seg === "Double" ? "DOPPEL" : "SINGLE";
    return name + " " + nr + " · " + wert;
  }

  const ABZEICHEN = [
    { id: "erster180", titel: "Erster 180er", text: "Eine Aufnahme mit 180 Punkten geworfen." },
    { id: "dreiLegs", titel: "Drei Legs in Folge", text: "Drei Legs hintereinander in einem Spiel gewonnen." },
    { id: "besterAverage", titel: "Bester Average", text: "Neuer persönlicher Bestwert im Schnitt (mindestens 9 Darts)." },
    { id: "saubererCheckout", titel: "Sauberer Checkout", text: "Ein Leg mit Double-Out ab 60 Punkten gecheckt." }
  ];

  function abzeichenInfo(id) {
    const a = ABZEICHEN.find(function (x) { return x.id === id; });
    return a ? { id: a.id, titel: a.titel, text: a.text } : null;
  }

  function abzeichenNeu(verlauf, neuerEintrag, bisherige) {
    if (!neuerEintrag || !Array.isArray(neuerEintrag.spieler)) return [];
    const vorhanden = {};
    (bisherige || []).forEach(function (b) {
      if (b && b.id) vorhanden[(b.spieler || "") + "|" + b.id] = true;
    });
    const neu = [];
    const datum = neuerEintrag.beendet || "";
    function add(p, id) {
      const key = p.name + "|" + id;
      if (vorhanden[key]) return;
      const info = abzeichenInfo(id);
      if (!info) return;
      vorhanden[key] = true;
      neu.push({ spieler: p.name, id: id, titel: info.titel, text: info.text, datum: datum, spielId: neuerEintrag.id || null });
    }
    if (neuerEintrag.modus === "x01-teams") return neu;
    (neuerEintrag.spieler || []).forEach(function (p) {
      if (!p || p.bot || istBotName(p.name)) return;
      const st = p.stats || {};
      if ((st.genau180 || 0) > 0) add(p, "erster180");
      let maxFolge = 0;
      const hatLegVerlauf = Array.isArray(neuerEintrag.legVerlauf) && neuerEintrag.legVerlauf.length > 0;
      if (hatLegVerlauf) {
        let letzter = null, folge = 0;
        neuerEintrag.legVerlauf.forEach(function (lv) {
          if (lv && lv.gewinner === p.name) {
            folge = lv.gewinner === letzter ? folge + 1 : 1;
            letzter = lv.gewinner;
            if (folge > maxFolge) maxFolge = folge;
          } else {
            letzter = lv ? lv.gewinner : null;
            folge = 0;
          }
        });
      }
      if (hatLegVerlauf ? maxFolge >= 3 : (p.legs || 0) >= 3) add(p, "dreiLegs");
      if (neuerEintrag.modus === "x01" || neuerEintrag.modus === "elimination") {
        const darts = st.darts || 0, punkte = st.punkte || 0;
        if (darts >= 9) {
          const avg = (punkte * 3) / darts;
          let vorher = 0, hatte = false;
          (verlauf || []).forEach(function (g) {
            if (!g || g.modus === "x01-teams") return;
            if (g.modus !== "x01" && g.modus !== "elimination") return;
            (g.spieler || []).forEach(function (q) {
              if (q && q.name === p.name && !q.bot && q.stats && (q.stats.darts || 0) >= 9) {
                const a = ((q.stats.punkte || 0) * 3) / q.stats.darts;
                if (!hatte || a > vorher) { vorher = a; hatte = true; }
              }
            });
          });
          if (!hatte || avg > vorher + 0.005) add(p, "besterAverage");
        }
        if ((st.checkouts || 0) > 0 && (st.hoechstesFinish || 0) >= 60) add(p, "saubererCheckout");
      }
    });
    return neu;
  }

  /* ---------- Replay ---------- */

  /** Baut aus einem Archiv-Eintrag alle Würfe als Frames und Aufnahmen nach. */
  function spielReplay(eintrag) {
    const leer = { ok: false, hinweis: "", frames: [], aufnahmen: [], legAnzahl: 0, darts: 0 };
    if (!eintrag || typeof eintrag !== "object") return Object.assign({}, leer, { hinweis: "Kein Spiel vorhanden." });
    const log = Array.isArray(eintrag.aufnahmenLog) ? eintrag.aufnahmenLog : null;
    if (!log || !log.length) {
      return Object.assign({}, leer, { hinweis: "Für dieses Spiel wurden keine Würfe gespeichert. Replay gibt es für Spiele ab Version 2.0." });
    }
    const e = eintrag.einstellungen || {};
    let spiel;
    try {
      spiel = neuesSpiel({
        modus: eintrag.modus || "x01",
        spieler: (eintrag.spieler || []).map(function (p) {
          return { name: p.name, bot: !!p.bot, stufe: p.stufe, handicapStart: p.handicapStart, extraDarts: p.extraDarts };
        }),
        start: e.start,
        doubleOut: e.doubleOut !== false,
        doubleIn: !!e.doubleIn,
        legs: e.legs,
        nurDoppel: !!e.nurDoppel,
        variante: e.variante,
        verfehlt: e.verfehlt,
        elo: false
      });
    } catch (err) {
      return Object.assign({}, leer, { hinweis: "Spiel konnte nicht rekonstruiert werden: " + (err && err.message ? err.message : "Fehler") });
    }
    if (eintrag.id) spiel.id = eintrag.id;
    const modus = spiel.modus;
    const istX01 = modus === "x01" || modus === "elimination" || modus === "x01-teams";
    const frames = [];
    const aufnahmen = [];
    const laufend = {};
    spiel.spieler.forEach(function (p) { laufend[p.name] = { darts: 0, punkte: 0 }; });
    let frameNr = 0;
    let turnNr = 0;
    for (let t = 0; t < log.length; t++) {
      const lt = log[t] || {};
      const darts = Array.isArray(lt.darts) ? lt.darts : [];
      if (!darts.length || spiel.sieger != null) continue;
      const aktiv = spiel.aktiv;
      const pStart = spiel.spieler[aktiv];
      if (!pStart) continue;
      const leg = spiel.leg || 1;
      const name = pStart.name;
      const restStart = typeof pStart.punkte === "number" ? pStart.punkte : null;
      let turnDarts = 0;
      let turnPunkte = 0;
      let turnBust = false;
      let turnGewinner = null;
      let letzterRestNach = restStart;
      let frameStart = frames.length;
      const turnDartPunkte = [];
      const turnLabels = [];
      for (let d = 0; d < darts.length; d++) {
        if (spiel.sieger != null || spiel.aktiv !== aktiv) break;
        const dart = darts[d] && !darts[d].daneben
          ? { segment: Number(darts[d].segment) || 0, mult: Number(darts[d].mult) || 1, daneben: false }
          : { daneben: true };
        const pVor = spiel.spieler[aktiv];
        const restVor = typeof pVor.punkte === "number" ? pVor.punkte : null;
        const zielVor = pVor.ziel;
        const r = wurf(spiel, dart);
        spiel = r.spiel;
        const ev = r.ereignis || "weiter";
        const bust = ev === "bust";
        const legEnde = ev === "leg" || ev === "spiel";
        const pNach = spiel.spieler[aktiv];
        let restNach = pNach && typeof pNach.punkte === "number" ? pNach.punkte : null;
        // Nach einem Leg-Ende setzt die Logik die Punkte für das nächste Leg zurück.
        // Für das Replay ist der Rest nach dem Checkout 0.
        if (istX01 && legEnde) restNach = 0;
        let punkteDart = 0;
        if (istX01) {
          if (!bust && restVor != null && restNach != null) punkteDart = Math.max(0, restVor - restNach);
          if (bust) { turnPunkte = 0; turnBust = true; }
          else turnPunkte += punkteDart;
        } else {
          turnPunkte += dartWert(dart);
        }
        turnDartPunkte.push(bust || !istX01 ? 0 : punkteDart);
        turnDarts += 1;
        turnLabels.push(dartLabel(dart));
        letzterRestNach = restNach;
        if (legEnde) {
          if (r.ergebnis && r.ergebnis.legGewinner != null) turnGewinner = r.ergebnis.legGewinner;
          else if (ev === "spiel" && spiel.sieger != null) turnGewinner = spiel.sieger;
        }
        const lfd = laufend[name] || (laufend[name] = { darts: 0, punkte: 0 });
        const liveDarts = lfd.darts + turnDarts;
        const livePunkte = lfd.punkte + (turnBust ? 0 : turnPunkte);
        const average = istX01 && liveDarts > 0 ? (livePunkte * 3) / liveDarts : null;
        frames.push({
          nr: frameNr++,
          turn: turnNr,
          leg: leg,
          dartImTurn: turnDarts,
          spieler: aktiv,
          spielerName: name,
          bot: !!pVor.bot,
          dart: { segment: dart.segment || 0, mult: dart.mult || 0, daneben: !!dart.daneben },
          label: dartLabel(dart),
          wert: dartWert(dart),
          restVorher: restVor,
          restNachher: restNach,
          turnSumme: istX01 ? (turnBust ? 0 : turnPunkte) : turnPunkte,
          average: average == null ? null : Math.round(average * 100) / 100,
          legs: spiel.spieler.map(function (q) { return q.legs; }),
          ziel: zielVor,
          ereignis: ev,
          bust: bust,
          checkout: legEnde,
          legGewinner: legEnde ? turnGewinner : null,
          sieger: spiel.sieger
        });
      }
      if (turnDarts > 0) {
        const frameEnd = frames.length - 1;
        const lfd = laufend[name] || (laufend[name] = { darts: 0, punkte: 0 });
        const gueltig = istX01 ? (turnBust ? 0 : turnPunkte) : 0;
        lfd.darts += turnDarts;
        lfd.punkte += gueltig;
        const avgNach = istX01 && lfd.darts > 0 ? Math.round((lfd.punkte * 3 / lfd.darts) * 100) / 100 : null;
        aufnahmen.push({
          index: turnNr,
          turn: turnNr,
          leg: leg,
          spieler: aktiv,
          spielerName: name,
          bot: !!pStart.bot,
          darts: darts.map(function (d) {
            return d && !d.daneben ? { segment: Number(d.segment) || 0, mult: Number(d.mult) || 1, daneben: false } : { daneben: true };
          }),
          labels: turnLabels.slice(),
          dartsAnzahl: turnDarts,
          punkteDarts: turnDartPunkte.slice(),
          summe: istX01 ? (turnBust ? 0 : turnPunkte) : turnPunkte,
          averageNachher: avgNach,
          restVorher: restStart,
          restNachher: letzterRestNach,
          bust: turnBust,
          legGewinner: turnGewinner,
          frameStart: frameStart,
          frameEnd: frameEnd
        });
        turnNr += 1;
      }
    }
    const legAnzahl = Math.max(1, spiel.leg || 1);
    return {
      ok: true,
      hinweis: "",
      modus: modus,
      frames: frames,
      aufnahmen: aufnahmen,
      legAnzahl: legAnzahl,
      darts: frames.length,
      sieger: spiel.sieger,
      spieler: spiel.spieler.map(function (p) { return { name: p.name, bot: !!p.bot, legs: p.legs }; })
    };
  }

  /** Wertet ein einzelnes Spiel pro Spieler aus (mit Replay, wenn Würfe gespeichert sind). */
  function spielAnalyse(g) {
    const modus = g && g.modus ? g.modus : "x01";
    const istX01 = modus === "x01" || modus === "elimination";
    const hatLog = !!(g && Array.isArray(g.aufnahmenLog) && g.aufnahmenLog.length);
    const replay = hatLog ? spielReplay(g) : null;
    const detailliert = !!(replay && replay.ok);
    const spieler = {};
    function basis(p) {
      const st = (p && p.stats) || {};
      const darts = st.darts || 0;
      const punkte = st.punkte || 0;
      const cv = st.checkoutVersuche || 0;
      const co = st.checkouts || 0;
      return {
        name: p.name,
        bot: !!p.bot,
        legsGewonnen: p.legs || 0,
        darts: istX01 ? darts : 0,
        punkte: istX01 ? punkte : 0,
        average: istX01 && darts > 0 ? (punkte * 3) / darts : null,
        first9: null,
        first9Punkte: 0,
        first9Darts: 0,
        checkouts: istX01 ? co : 0,
        checkoutVersuche: istX01 ? cv : 0,
        checkoutQuote: istX01 && cv > 0 ? (co / cv) * 100 : null,
        genau180: istX01 ? (st.genau180 || 0) : 0,
        ueber140: null,
        beste3: istX01 ? (st.beste || 0) : 0,
        busts: null,
        aufnahmen: null,
        bustRate: null,
        dartsProLeg: null,
        legsMitDarts: 0,
        besterLeg: null,
        doppelProZiel: [],
        zahlen: []
      };
    }
    (g && g.spieler || []).forEach(function (p) { spieler[p.name] = basis(p); });
    // Beste Legs aus dem Leg-Verlauf (Fallback, falls kein Wurf-Log da ist).
    (g && g.legVerlauf || []).forEach(function (lv) {
      (lv.spieler || []).forEach(function (x) {
        const s = spieler[x.name];
        if (!s || !istX01 || !(x.darts > 0)) return;
        const avg = x.average != null ? x.average : (x.punkte * 3) / x.darts;
        if (!s.besterLeg || avg > s.besterLeg.average) s.besterLeg = { leg: lv.leg, darts: x.darts, punkte: x.punkte || 0, average: Math.round(avg * 100) / 100 };
      });
    });
    if (detailliert) {
      const gt = {};
      (g.spieler || []).forEach(function (p) {
        gt[p.name] = {
          darts: 0, punkte: 0, aufnahmen: 0, busts: 0, genau180: 0, ueber140: 0, beste3: 0,
          checkouts: 0, checkoutVersuche: 0,
          first9Darts: 0, first9Punkte: 0, first9LegDarts: {},
          legDarts: {}, doppel: {}, zahlen: {}
        };
      });
      replay.aufnahmen.forEach(function (a) {
        const s = gt[a.spielerName];
        if (!s) return;
        const x01 = modus === "x01" || modus === "elimination";
        s.aufnahmen += 1;
        s.darts += a.dartsAnzahl;
        if (a.bust) s.busts += 1;
        const legD = s.legDarts[a.leg] || (s.legDarts[a.leg] = { darts: 0, punkte: 0 });
        legD.darts += a.dartsAnzahl;
        const gueltig = a.bust ? 0 : (typeof a.summe === "number" ? a.summe : 0);
        if (x01) {
          s.punkte += gueltig;
          legD.punkte += gueltig;
          if (!a.bust) {
            if (gueltig > s.beste3) s.beste3 = gueltig;
            if (gueltig === 180) s.genau180 += 1;
            if (gueltig >= 140) s.ueber140 += 1;
          }
          if (g.einstellungen && g.einstellungen.doubleOut !== false && a.restVorher != null && a.restVorher <= 170 && a.restVorher > 1 && checkout(a.restVorher, true)) {
            s.checkoutVersuche += 1;
            if (a.legGewinner != null && a.legGewinner === a.spieler) s.checkouts += 1;
          }
        }
        // First 9 Darts je Leg
        const vorher = s.first9LegDarts[a.leg] || 0;
        const erste = Math.max(0, Math.min(a.dartsAnzahl, 9 - vorher));
        if (erste > 0) {
          s.first9LegDarts[a.leg] = vorher + erste;
          s.first9Darts += erste;
          let fp = 0;
          if (!a.bust) {
            for (let i = 0; i < erste; i++) fp += (a.punkteDarts && a.punkteDarts[i]) || 0;
          }
          s.first9Punkte += fp;
        }
        // Treffer pro Zahl (jeder Dart, der die Zahl trifft – Single, Doppel oder Triple)
        (a.darts || []).forEach(function (d) {
          if (!d || d.daneben) return;
          if (d.segment >= 1 && d.segment <= 20) s.zahlen[String(d.segment)] = (s.zahlen[String(d.segment)] || 0) + 1;
          else if (d.segment === 25) s.zahlen["25"] = (s.zahlen["25"] || 0) + 1;
        });
      });
      // Doppel-Quote pro Ziel-Doppel aus den Frames (Rest vor jedem Dart).
      if (modus === "x01" || modus === "elimination") {
        const doubleOut = !g.einstellungen || g.einstellungen.doubleOut !== false;
        if (doubleOut) {
          replay.frames.forEach(function (f) {
            const s = gt[f.spielerName];
            if (!s) return;
            const rest = f.restVorher;
            if (rest == null || rest < 2 || rest > 50 || rest % 2 !== 0) return;
            const ziel = rest / 2;
            if (!((ziel >= 1 && ziel <= 20) || ziel === 25)) return;
            const ds = s.doppel[String(ziel)] || (s.doppel[String(ziel)] = { ziel: ziel, versuche: 0, treffer: 0 });
            ds.versuche += 1;
            if (!f.bust && !f.dart.daneben && f.dart.mult === 2 && f.dart.segment === ziel) ds.treffer += 1;
          });
        }
      }
      (g.spieler || []).forEach(function (p) {
        const s = spieler[p.name];
        const q = gt[p.name];
        if (!s || !q) return;
        if (istX01) {
          s.darts = q.darts;
          s.punkte = q.punkte;
          s.average = q.darts > 0 ? (q.punkte * 3) / q.darts : null;
          s.first9 = q.first9Darts > 0 ? (q.first9Punkte * 3) / q.first9Darts : null;
          s.first9Punkte = q.first9Punkte;
          s.first9Darts = q.first9Darts;
          s.checkouts = q.checkouts;
          s.checkoutVersuche = q.checkoutVersuche;
          s.checkoutQuote = q.checkoutVersuche > 0 ? (q.checkouts / q.checkoutVersuche) * 100 : null;
          s.genau180 = q.genau180;
          s.ueber140 = q.ueber140;
          s.beste3 = q.beste3;
          s.busts = q.busts;
          s.aufnahmen = q.aufnahmen;
          s.bustRate = q.aufnahmen > 0 ? (q.busts / q.aufnahmen) * 100 : null;
          const legs = Object.keys(q.legDarts).map(function (k) {
            const l = q.legDarts[k];
            return { leg: Number(k), darts: l.darts, punkte: l.punkte, average: l.darts > 0 ? (l.punkte * 3) / l.darts : 0 };
          }).filter(function (l) { return l.darts > 0; });
          s.legsMitDarts = legs.length;
          s.dartsProLeg = legs.length > 0 ? q.darts / legs.length : null;
          s.besterLeg = legs.reduce(function (best, l) {
            if (!best || l.average > best.average) return { leg: l.leg, darts: l.darts, punkte: l.punkte, average: Math.round(l.average * 100) / 100 };
            return best;
          }, null);
          s.doppelProZiel = Object.keys(q.doppel).map(function (k) {
            const d = q.doppel[k];
            return { ziel: d.ziel, label: d.ziel === 25 ? "D-Bull" : "D" + d.ziel, versuche: d.versuche, treffer: d.treffer, quote: d.versuche > 0 ? (d.treffer / d.versuche) * 100 : null };
          }).filter(function (d) { return d.versuche > 0; });
        } else {
          s.darts = q.darts;
          s.aufnahmen = q.aufnahmen;
          s.busts = q.busts;
          s.bustRate = q.aufnahmen > 0 ? (q.busts / q.aufnahmen) * 100 : null;
        }
        s.zahlen = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25].map(function (n) {
          const tr = q.zahlen[String(n)] || 0;
          return { zahl: n, label: n === 25 ? "Bull" : String(n), treffer: tr, darts: q.darts, quote: q.darts > 0 ? (tr / q.darts) * 100 : null };
        });
      });
    }
    return { ok: !!(g && g.spieler), detailliert: detailliert, replay: replay || null, spieler: spieler, modus: modus };
  }

  /* ---------- Erweiterte Statistik ---------- */

  function tagStartMs(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }

  function tagDatum(d) {
    const x = d instanceof Date ? d : new Date(d == null ? Date.now() : d);
    const j = x.getFullYear();
    const m = String(x.getMonth() + 1).padStart(2, "0");
    const t = String(x.getDate()).padStart(2, "0");
    return j + "-" + m + "-" + t;
  }

  function zeitraumGrenzen(jetztWert) {
    const now = jetztWert ? new Date(jetztWert) : new Date();
    const nowMs = now.getTime();
    const heute = tagStartMs(now);
    const gestern = heute - 24 * 60 * 60 * 1000;
    const wt = (now.getDay() + 6) % 7; // Montag = 0
    const woche = heute - wt * 24 * 60 * 60 * 1000;
    const monat = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    return { gestern: [gestern, heute], woche: [woche, nowMs + 1], monat: [monat, nowMs + 1], gesamt: null, jetztMs: nowMs };
  }

  function imZeitraum(ms, zeitraum, grenzen) {
    if (!zeitraum || zeitraum === "gesamt") return true;
    if (ms == null || !Number.isFinite(ms)) return false;
    const g = grenzen[zeitraum];
    if (!g) return true;
    return ms >= g[0] && ms < g[1];
  }

  function erweiterteStatistik(verlauf, opt) {
    opt = opt || {};
    const spielerWahl = opt.spieler || "";
    const filter = {
      spieler: spielerWahl,
      dartSet: opt.dartSet || "",
      modus: opt.modus || "",
      zeitraum: opt.zeitraum || "gesamt",
      gegner: opt.gegner || ""
    };
    const grenzen = zeitraumGrenzen(opt.jetzt || null);
    const alle = Array.isArray(verlauf) ? verlauf : [];
    const analysen = alle.map(function (g) {
      return { g: g, a: spielAnalyse(g), ms: Date.parse(g.beendet || g.gestartet || "") || null };
    });
    function passtSpieler(g, name) {
      return (g.spieler || []).some(function (p) { return p.name === name; });
    }
    function passtGegner(g, name, gegner) {
      if (!gegner) return true;
      return (g.spieler || []).some(function (p) { return p.name === gegner && p.name !== name; });
    }
    function passtDartSet(g, ds) {
      if (!ds) return true;
      if (ds === "__ohne") return !(g.dartSet && g.dartSet.name);
      return !!(g.dartSet && g.dartSet.name === ds);
    }
    function passtModus(g, m) {
      return !m || g.modus === m;
    }
    function passtBasis(e, name) {
      const g = e.g;
      if (!g || g.modus === "x01-teams") return false;
      if (name && !passtSpieler(g, name)) return false;
      if (!passtModus(g, filter.modus)) return false;
      if (!passtGegner(g, name, filter.gegner)) return false;
      if (!passtDartSet(g, filter.dartSet)) return false;
      return true;
    }
    function leerAgg() {
      return {
        spiele: 0, siege: 0, legs: 0, darts: 0, punkte: 0,
        first9Punkte: 0, first9Darts: 0, checkouts: 0, checkoutVersuche: 0,
        genau180: 0, ueber140: 0, beste3: 0, busts: 0, aufnahmen: 0,
        legsMitDarts: 0, legsSumme: 0, doppel: {}, zahlen: {}, bestLeg: null,
        detailliert: false
      };
    }
    function addAgg(agg, eintrag, name) {
      const g = eintrag.g;
      const a = eintrag.a;
      if (!g || g.modus === "x01-teams" || !name) return;
      const pa = a.spieler[name];
      if (!pa) return;
      const x01 = g.modus === "x01" || g.modus === "elimination";
      agg.spiele += 1;
      if (g.sieger === name) agg.siege += 1;
      agg.legs += pa.legsGewonnen || 0;
      if (a.detailliert) agg.detailliert = true;
      if (!x01) return;
      agg.darts += pa.darts || 0;
      agg.punkte += pa.punkte || 0;
      if (pa.first9Darts > 0) { agg.first9Darts += pa.first9Darts; agg.first9Punkte += pa.first9Punkte || 0; }
      agg.checkouts += pa.checkouts || 0;
      agg.checkoutVersuche += pa.checkoutVersuche || 0;
      agg.genau180 += pa.genau180 || 0;
      if (pa.ueber140 != null) agg.ueber140 += pa.ueber140;
      agg.beste3 = Math.max(agg.beste3, pa.beste3 || 0);
      if (pa.busts != null) agg.busts += pa.busts;
      if (pa.aufnahmen != null) agg.aufnahmen += pa.aufnahmen;
      if (pa.legsMitDarts > 0) {
        agg.legsMitDarts += pa.legsMitDarts;
        agg.legsSumme += (pa.dartsProLeg || 0) * pa.legsMitDarts;
      }
      if (pa.besterLeg && (!agg.bestLeg || pa.besterLeg.average > agg.bestLeg.average)) agg.bestLeg = pa.besterLeg;
      (pa.doppelProZiel || []).forEach(function (d) {
        const z = agg.doppel[String(d.ziel)] || (agg.doppel[String(d.ziel)] = { ziel: d.ziel, label: d.label, versuche: 0, treffer: 0 });
        z.versuche += d.versuche; z.treffer += d.treffer;
      });
      (pa.zahlen || []).forEach(function (z) {
        const q = agg.zahlen[String(z.zahl)] || (agg.zahlen[String(z.zahl)] = { zahl: z.zahl, label: z.label, treffer: 0, darts: 0 });
        q.treffer += z.treffer; q.darts += z.darts || 0;
      });
    }
    function aggregate(liste, name) {
      const agg = leerAgg();
      liste.forEach(function (eintrag) {
        if (name) addAgg(agg, eintrag, name);
        else (eintrag.g.spieler || []).forEach(function (p) { addAgg(agg, eintrag, p.name); });
      });
      return agg;
    }
    function ausAgg(agg) {
      const avg = agg.darts > 0 ? (agg.punkte * 3) / agg.darts : null;
      const coQuote = agg.checkoutVersuche > 0 ? (agg.checkouts / agg.checkoutVersuche) * 100 : null;
      const first9 = agg.first9Darts > 0 ? (agg.first9Punkte * 3) / agg.first9Darts : null;
      const doppelListe = Object.keys(agg.doppel).map(function (k) {
        const d = agg.doppel[k];
        return { ziel: d.ziel, label: d.label, versuche: d.versuche, treffer: d.treffer, quote: d.versuche > 0 ? (d.treffer / d.versuche) * 100 : null };
      }).sort(function (a, b) { return b.versuche - a.versuche || a.ziel - b.ziel; });
      const zahlenListe = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25].map(function (n) {
        const z = agg.zahlen[String(n)] || { zahl: n, label: n === 25 ? "Bull" : String(n), treffer: 0, darts: 0 };
        return { zahl: n, label: z.label, treffer: z.treffer, darts: z.darts, quote: z.darts > 0 ? (z.treffer / z.darts) * 100 : null };
      });
      return {
        spiele: agg.spiele, siege: agg.siege, legs: agg.legs, darts: agg.darts, punkte: agg.punkte,
        average: avg, first9: first9,
        checkouts: agg.checkouts, checkoutVersuche: agg.checkoutVersuche, checkoutQuote: coQuote,
        genau180: agg.genau180, ueber140: agg.ueber140,
        beste3Darts: agg.beste3,
        besterLeg: agg.bestLeg ? { leg: agg.bestLeg.leg, darts: agg.bestLeg.darts, punkte: agg.bestLeg.punkte, average: agg.bestLeg.average } : null,
        dartsProLeg: agg.legsMitDarts > 0 ? agg.legsSumme / agg.legsMitDarts : null,
        busts: agg.aufnahmen > 0 ? agg.busts : null,
        aufnahmen: agg.aufnahmen || null,
        bustRate: agg.aufnahmen > 0 ? (agg.busts / agg.aufnahmen) * 100 : null,
        doppelProZiel: doppelListe,
        zahlen: zahlenListe,
        detailliert: agg.detailliert
      };
    }
    const basis = analysen.filter(function (e) { return passtBasis(e, spielerWahl); });
    const basisZeitraum = basis.filter(function (e) { return imZeitraum(e.ms, filter.zeitraum, grenzen); });
    const eigene = analysen.filter(function (e) {
      const g = e.g;
      return g && g.modus !== "x01-teams" && (!spielerWahl || passtSpieler(g, spielerWahl));
    });
    const eigenAus = ausAgg(aggregate(eigene, spielerWahl));
    const gesamt = ausAgg(aggregate(basisZeitraum, spielerWahl));
    const basisAus = ausAgg(aggregate(basis, spielerWahl));
    function avgFuer(e, name) {
      if (!e.g || (e.g.modus !== "x01" && e.g.modus !== "elimination")) return null;
      const pa = name ? e.a.spieler[name] : null;
      if (name) return pa && pa.average != null ? pa.average : null;
      const werte = (e.g.spieler || []).map(function (p) { return e.a.spieler[p.name] && e.a.spieler[p.name].average; }).filter(function (v) { return v != null; });
      if (!werte.length) return null;
      return werte.reduce(function (s, v) { return s + v; }, 0) / werte.length;
    }
    function tendenzAus(name, eigeneAvg) {
      const liste = analysen.filter(function (e) {
        if (!e.g || (e.g.modus !== "x01" && e.g.modus !== "elimination")) return false;
        return name ? passtBasis(e, name) : true;
      }).slice().sort(function (a, b) { return (a.ms || 0) - (b.ms || 0); });
      function letzte(n) {
        const arr = [];
        for (let i = liste.length - 1; i >= 0 && arr.length < n; i--) {
          const v = avgFuer(liste[i], name);
          if (v != null) arr.push(v);
        }
        if (!arr.length) return { spiele: 0, average: null, delta: null };
        const avg = arr.reduce(function (s, v) { return s + v; }, 0) / arr.length;
        return { spiele: arr.length, average: avg, delta: eigeneAvg != null ? avg - eigeneAvg : null };
      }
      return { letzte5: letzte(5), letzte20: letzte(20), eigenerAverage: eigeneAvg };
    }
    function uebersichtFenster(key) {
      const agg = aggregate(analysen.filter(function (e) {
        return passtBasis(e, spielerWahl) && imZeitraum(e.ms, key, grenzen);
      }), spielerWahl);
      const a = ausAgg(agg);
      return { spiele: a.spiele, siege: a.siege, average: a.average, checkoutQuote: a.checkoutQuote, darts: a.darts, genau180: a.genau180 };
    }
    const uebersicht = { gestern: uebersichtFenster("gestern"), woche: uebersichtFenster("woche"), monat: uebersichtFenster("monat") };
    // Pro Dart-Set (ohne Dart-Set- und Zeitraum-Filter, mit Spieler/Modus/Gegner).
    const dsGruppen = {};
    analysen.forEach(function (e) {
      const g = e.g;
      if (!g || g.modus === "x01-teams") return;
      if (spielerWahl && !passtSpieler(g, spielerWahl)) return;
      if (!passtModus(g, filter.modus) || !passtGegner(g, spielerWahl, filter.gegner)) return;
      const key = g.dartSet && g.dartSet.name ? g.dartSet.name : "__ohne";
      if (!dsGruppen[key]) dsGruppen[key] = { name: key === "__ohne" ? "Ohne Dart-Set" : g.dartSet.name, art: g.dartSet && g.dartSet.art ? g.dartSet.art : "", agg: leerAgg() };
      if (spielerWahl) addAgg(dsGruppen[key].agg, e, spielerWahl);
      else (g.spieler || []).forEach(function (p) { addAgg(dsGruppen[key].agg, e, p.name); });
    });
    const proDartSet = Object.keys(dsGruppen).map(function (k) {
      const x = dsGruppen[k];
      const a = ausAgg(x.agg);
      return { name: x.name, art: x.art, spiele: a.spiele, darts: a.darts, average: a.average, first9: a.first9, checkoutQuote: a.checkoutQuote, genau180: a.genau180, ueber140: a.ueber140 };
    }).filter(function (x) { return x.spiele > 0; });
    // Spieleliste für die Filteransicht.
    const spieleListe = basisZeitraum.slice().sort(function (a, b) { return (b.ms || 0) - (a.ms || 0); }).map(function (e) {
      const g = e.g;
      const name = spielerWahl || ((g.spieler || []).find(function (p) { return !p.bot; }) || g.spieler[0] || {}).name;
      const pa = name && e.a.spieler[name] ? e.a.spieler[name] : null;
      return {
        id: g.id,
        datum: g.beendet || g.gestartet || null,
        modus: g.modus,
        modusName: modusName(g),
        gegner: (g.spieler || []).filter(function (p) { return p.name !== name; }).map(function (p) { return p.name; }),
        sieger: g.sieger || null,
        sieg: spielerWahl ? g.sieger === spielerWahl : null,
        average: pa ? pa.average : null,
        darts: pa ? pa.darts : 0,
        checkouts: pa ? pa.checkouts : 0,
        checkoutVersuche: pa ? pa.checkoutVersuche : 0,
        legs: pa ? pa.legsGewonnen : 0
      };
    });
    const vergleichDelta = gesamt.average != null && eigenAus.average != null ? gesamt.average - eigenAus.average : null;
    return {
      spieler: spielerWahl,
      filter: filter,
      verfuegbar: gesamt.spiele > 0,
      spiele: gesamt.spiele,
      siege: gesamt.siege,
      legs: gesamt.legs,
      darts: gesamt.darts,
      punkte: gesamt.punkte,
      average: gesamt.average,
      first9: gesamt.first9,
      checkoutQuote: gesamt.checkoutQuote,
      checkouts: gesamt.checkouts,
      checkoutVersuche: gesamt.checkoutVersuche,
      genau180: gesamt.genau180,
      ueber140: gesamt.ueber140,
      beste3Darts: gesamt.beste3Darts,
      besterLeg: gesamt.besterLeg,
      dartsProLeg: gesamt.dartsProLeg,
      busts: gesamt.busts,
      aufnahmen: gesamt.aufnahmen,
      bustRate: gesamt.bustRate,
      doppelProZiel: gesamt.doppelProZiel,
      zahlen: gesamt.zahlen,
      detailliert: gesamt.detailliert,
      tendenz: tendenzAus(spielerWahl, eigenAus.average),
      vergleich: {
        eigenerAverage: eigenAus.average,
        delta: vergleichDelta,
        prozent: vergleichDelta != null && eigenAus.average ? (vergleichDelta / eigenAus.average) * 100 : null
      },
      uebersicht: uebersicht,
      proDartSet: proDartSet,
      spieleListe: spieleListe,
      basis: basisAus
    };
  }

  /* ---------- Coach ---------- */

  const COACH_STUFEN = [
    { key: "grundlagen", name: "Grundlagen", text: "Stand, Griff und ein ruhiger Wurfablauf." },
    { key: "scoring", name: "Punkte", text: "Mehr Punkte pro Aufnahme mit klaren Zielen." },
    { key: "doppel", name: "Doppel", text: "Finishes sicher treffen – auch unter Druck." },
    { key: "checkout", name: "Checkout", text: "Wege von 40 bis 170 planen und umsetzen." },
    { key: "konstanz", name: "Konstanz", text: "Über ein ganzes Leg oder Match stabil bleiben." }
  ];

  const COACH_LEKTIONEN = [
    {
      id: "g-stand", stufe: "grundlagen", titel: "Stand und Wurf", dauer: "3 Min", pro: false,
      text: "Stell dich seitlich zur Scheibe, die Schulter zeigt zur 20. Der vordere Fuß steht nah an der Abwurflinie, der hintere gibt Halt. Wirf aus dem Unterarm, nicht aus der Schulter: Der Oberarm bleibt ruhig, der Ellbogen führt den Dart nach vorn. Zähle beim Wurf ruhig bis zwei, bevor du loslässt.",
      tipp: "Lieber ein langsamer, sauberer Wurf als ein schneller, der die Scheibe verfehlt.",
      uebung: { typ: "darts", ziel: 20, mult: 0, darts: 9, zielTreffer: 3, beschreibung: "9 Darts auf die 20 – mindestens 3 Treffer." }
    },
    {
      id: "g-20", stufe: "grundlagen", titel: "Die 20 als Anker", dauer: "4 Min", pro: false,
      text: "Die 20 ist das größte Single-Feld und der beste Anker für Einsteiger. Fixiere nicht die Zahl, sondern die schmale Fläche zwischen den Trennfäden. Atme vor dem Wurf aus und halte den Dart nur leicht zwischen Daumen und Zeigefinger. Ein Treffer auf der 20 ist ein guter Wurf – auch ohne Triple.",
      tipp: "Wenn drei Darts in Folge nicht sitzen, mach eine Pause und richte dich neu aus, statt schneller zu werfen.",
      uebung: { typ: "darts", ziel: 20, mult: 0, darts: 12, zielTreffer: 5, beschreibung: "12 Darts auf die 20 – mindestens 5 Treffer." }
    },
    {
      id: "g-griff", stufe: "grundlagen", titel: "Bull als Zielübung", dauer: "5 Min", pro: true,
      text: "Der Bull ist klein, aber ein ehrliches Feedback für deinen Wurf. Wer den Bull trifft, hat den Dart genau in der Wurflinie beschleunigt. Ziel nicht auf den roten Punkt, sondern auf die Mitte des grünen Außenbulls. Ein fester Stand und ein gleichmäßiger Rhythmus sind wichtiger als Kraft.",
      tipp: "Wechsle nach jedem Dart kurz den Blick zurück auf den Bull, bevor du den nächsten Dart nimmst.",
      uebung: { typ: "darts", ziel: 25, mult: 0, darts: 9, zielTreffer: 2, beschreibung: "9 Darts auf den Bull – mindestens 2 Treffer." }
    },
    {
      id: "s-streuung", stufe: "scoring", titel: "Streuung auf der 20", dauer: "6 Min", pro: false,
      text: "Beim Punktspiel geht es nicht darum, jeden Dart ins Triple zu zwingen, sondern die Streuung klein zu halten. Wirf 30 Darts ruhig auf die 20 und zähle jeden Treffer auf der 20 – egal ob Single, Doppel oder Triple. Die Quote zeigt dir, wie stabil dein Wurf wirklich ist.",
      tipp: "Notiere die Treffer in Dreierblöcken. So erkennst du, ab wann dein Arm müde wird.",
      uebung: { typ: "darts", ziel: 20, mult: 0, darts: 30, zielTreffer: 15, beschreibung: "Streuung auf der 20: 30 Darts, mindestens 15 Treffer auf der 20." }
    },
    {
      id: "s-19", stufe: "scoring", titel: "Die 19 als Ausweg", dauer: "5 Min", pro: true,
      text: "Die 19 liegt direkt neben der 20 und ist ein guter Wechsel, wenn die 20 blockiert ist. Wechsle bewusst das Ziel, wenn ein Dart knapp neben der 20 landet. So bleibt dein Rhythmus erhalten. Zähle jeden Dart, der die 19 trifft – auch einfache Treffer.",
      tipp: "Bleib nicht stur auf der 20, wenn zwei Darts hintereinander daneben liegen. Ein Wechsel auf die 19 bricht die Serie.",
      uebung: { typ: "darts", ziel: 19, mult: 0, darts: 15, zielTreffer: 8, beschreibung: "15 Darts auf die 19 – mindestens 8 Treffer." }
    },
    {
      id: "s-t20", stufe: "scoring", titel: "Triple 20 unter Druck", dauer: "6 Min", pro: true,
      text: "Das Triple 20 ist nur 8 Millimeter breit. Fixiere die Mitte des Rings und wirf durch den Dart hindurch, statt ihn zu stoppen. Ziel dieser Übung sind fünf Treffer im Triple 20 aus 15 Darts. Jeder Treffer zählt 60 Punkte – ein guter Rhythmus bringt mehr als ein einzelner Glückstreffer.",
      tipp: "Bei einem Fehlwurf nicht verkrampfen. Nimm den nächsten Dart mit derselben Bewegung wie den ersten.",
      uebung: { typ: "darts", ziel: 20, mult: 3, darts: 15, zielTreffer: 5, beschreibung: "Triple 20 unter Druck: 15 Darts, mindestens 5 Treffer im Triple 20." }
    },
    {
      id: "d-16", stufe: "doppel", titel: "Doppel 16 in 10 Darts", dauer: "5 Min", pro: false,
      text: "Doppel 16 ist das beliebteste Finish im Darts, weil 32, 64 und 80 leichte Wege dorthin haben. Der Trick: Nicht auf den Draht zielen, sondern auf die Mitte des schmalen Doppelfelds. Wirf zehn Darts ruhig auf die D16 und zähle die Treffer. Jeder Treffer beendet ein Leg – trainiere also den Abschluss, nicht nur den Wurf.",
      tipp: "Wenn du ein Doppel triffst, merke dir das Gefühl von Griff und Tempo für den nächsten Wurf.",
      uebung: { typ: "darts", ziel: 16, mult: 2, darts: 10, zielTreffer: 4, beschreibung: "Doppel 16 in 10 Darts – mindestens 4 Treffer." }
    },
    {
      id: "d-mix", stufe: "doppel", titel: "Doppel-Roulette", dauer: "6 Min", pro: true,
      text: "Kaum ein Leg endet immer auf demselben Doppel. Das Doppel-Roulette bringt Abwechslung in dein Finish: 32, 36, 40, 24 und 16. Versuche jede Zahl in höchstens zwei Darts zu checken. Bei 40 beginnst du klassisch mit D20, bei 36 mit D18, bei 32 mit D16.",
      tipp: "Prüfe vor jedem Wurf kurz, welches Doppel du wirklich brauchst, statt aus Gewohnheit auf die 20 zu werfen.",
      uebung: { typ: "checkout", scores: [32, 36, 40, 24, 16], maxDarts: 2, bestehen: 3, beschreibung: "Fünf Doppel-Finishes, je 2 Darts – mindestens 3 schaffen." }
    },
    {
      id: "d-bull", stufe: "doppel", titel: "Bull-Finish 50", dauer: "5 Min", pro: true,
      text: "Die 50 ist das höchste direkte Doppel-Finish und verlangt volle Konzentration. Der innere Bull ist rot und zählt als Doppel 25. Fünf Versuche, je ein Dart: Ziel ist es, mindestens zweimal zu treffen. Achte darauf, den Dart genau durch die Mitte zu beschleunigen, ohne die Hand abzukippen.",
      tipp: "Starte mit dem Dart in der Wurflinie und schau auf den roten Punkt, nicht auf den grünen Ring.",
      uebung: { typ: "checkout", scores: [50, 50, 50, 50, 50], maxDarts: 1, bestehen: 2, beschreibung: "Fünf Versuche auf D-Bull (50) mit je 1 Dart – mindestens 2 Treffer." }
    },
    {
      id: "c-40-60", stufe: "checkout", titel: "Checkout 40 bis 60", dauer: "7 Min", pro: false,
      text: "Zwischen 40 und 60 gibt es fast immer einen direkten Weg: 40 = D20, 48 = 16 + D16, 50 = D-Bull, 52 = 20 + D16, 56 = T16 + D4, 60 = 20 + D20. Übe sieben Finishes mit je drei Darts. Denk vor dem ersten Dart an den ganzen Weg, nicht nur an den ersten Wurf.",
      tipp: "Bei 48 und 52 ist die 16 dein Freund: Erst Single 16 oder 20, dann D16 oder D8 als Abschluss.",
      uebung: { typ: "checkout", scores: [40, 44, 48, 50, 52, 56, 60], maxDarts: 3, bestehen: 4, beschreibung: "Checkout 40 bis 60: 7 Finishes mit je 3 Darts – mindestens 4 schaffen." }
    },
    {
      id: "c-61-100", stufe: "checkout", titel: "Checkout 61 bis 100", dauer: "8 Min", pro: true,
      text: "Ab 61 brauchst du zwei oder drei Darts. Plane den Weg rückwärts vom Doppel: Welche Zahl bringt mich in ein gutes Doppel? 70 = T20 + D5, 76 = T20 + D8, 80 = T20 + D10, 85 = T15 + D20, 90 = T18 + D18, 96 = T20 + D18, 100 = T20 + D20. Neun Finishes, je drei Darts – mindestens fünf schaffen.",
      tipp: "Ein Bust ist schlimmer als ein knapper Fehlwurf. Bei 61–70 lieber zuerst ein sicheres Triple wählen, das ein Doppel übrig lässt.",
      uebung: { typ: "checkout", scores: [61, 64, 70, 76, 80, 85, 90, 96, 100], maxDarts: 3, bestehen: 5, beschreibung: "Checkout 61 bis 100: 9 Finishes mit je 3 Darts – mindestens 5 schaffen." }
    },
    {
      id: "c-gross", stufe: "checkout", titel: "Große Finishes", dauer: "9 Min", pro: true,
      text: "Große Finishes verlangen drei präzise Darts. 121 = T20 + T11 + D14, 130 = T20 + T20 + D5, 141 = T20 + T19 + D12, 150 = T20 + T18 + D18, 158 = T20 + T20 + D19, 164 = T20 + T18 + D-Bull, 167 = T20 + T19 + D-Bull, 170 = T20 + T20 + D-Bull. Acht Finishes mit je drei Darts – mindestens drei schaffen.",
      tipp: "Übe zuerst 121, 130 und 141. Die großen Bull-Finishes kommen erst, wenn die ersten beiden Darts sicher sitzen.",
      uebung: { typ: "checkout", scores: [121, 130, 141, 150, 158, 164, 167, 170], maxDarts: 3, bestehen: 3, beschreibung: "Große Finishes: 8 Checkouts mit je 3 Darts – mindestens 3 schaffen." }
    },
    {
      id: "k-aufwaermen", stufe: "konstanz", titel: "Ruhiger Aufwärmblock", dauer: "6 Min", pro: true,
      text: "Konstanz beginnt vor dem ersten Leg. Wirf 20 Darts auf die 20, ohne dich hetzen zu lassen. Ziel sind mindestens 12 Treffer. Atme zwischen den Aufnahmen einmal tief durch und halte dein Tempo gleich. Wer sich aufwärmt, startet jedes Match mit demselben Rhythmus.",
      tipp: "Zähle die Treffer laut oder schreibe sie mit. So bleibst du beim Wurf und nicht bei der Zahl hängen.",
      uebung: { typ: "darts", ziel: 20, mult: 0, darts: 20, zielTreffer: 12, beschreibung: "Aufwärmblock: 20 Darts auf die 20 – mindestens 12 Treffer." }
    },
    {
      id: "k-301", stufe: "konstanz", titel: "Matchpraxis 301", dauer: "8 Min", pro: true,
      text: "Ein kurzes Leg 301 mit Double-Out bringt Matchdruck ins Training. Gegen Ida Eisern (Elo 1630) zählt jeder Checkout. Plane jedes Finish früh und bleib auch nach einem Bust ruhig. Starte das Spiel direkt aus der Übung – dein Ergebnis wird im Verlauf gespeichert.",
      tipp: "Bei 301 beginnt das Finish oft schon nach der ersten Aufnahme. Denk ab 170 an den Weg zum Doppel.",
      uebung: { typ: "game", preset: { modus: "x01", start: 301, doubleOut: true, legs: 1, bot: "Ida Eisern" }, beschreibung: "Starte ein Leg 301 mit Double-Out gegen Ida Eisern." }
    },
    {
      id: "k-501", stufe: "konstanz", titel: "Matchpraxis 501", dauer: "12 Min", pro: true,
      text: "Das volle Match gegen Oskar Ohnefehler (Elo 1720) über Best of 3. Hier zählt nicht der einzelne spektakuläre Wurf, sondern die Serie sauberer Aufnahmen. Bleib bei deinem Rhythmus, auch wenn der Gegner verkürzt. Starte das Spiel direkt aus der Übung.",
      tipp: "Nach einem verlorenen Leg kurz durchatmen und den Anwurf im nächsten Leg als Neustart sehen.",
      uebung: { typ: "game", preset: { modus: "x01", start: 501, doubleOut: true, legs: 3, bot: "Oskar Ohnefehler" }, beschreibung: "Best of 3 auf 501 gegen Oskar Ohnefehler." }
    }
  ];

  function coachLektion(id) {
    for (let i = 0; i < COACH_LEKTIONEN.length; i++) if (COACH_LEKTIONEN[i].id === id) return COACH_LEKTIONEN[i];
    return null;
  }

  function coachLektionFrei(lektion, proAktiv) {
    const l = typeof lektion === "string" ? coachLektion(lektion) : lektion;
    if (!l) return false;
    return !l.pro || !!proAktiv;
  }

  /* ---------- Coach: wöchentlicher Vorrat der 5 freien Lektionen ---------- */

  const COACH_FREI_ANZAHL = 5;
  const COACH_FREI_TAGE = 7;
  const COACH_FREI_IDS = COACH_LEKTIONEN.filter(function (l) { return !l.pro; }).map(function (l) { return l.id; });

  function coachIsoOderNull(v) {
    return typeof v === "string" && !isNaN(Date.parse(v)) ? new Date(v).toISOString() : null;
  }

  function normalisiereCoach(coach) {
    const roh = coach && typeof coach === "object" ? coach : {};
    const erledigt = roh.erledigt && typeof roh.erledigt === "object" && !Array.isArray(roh.erledigt) ? roh.erledigt : {};
    const f = roh.frei && typeof roh.frei === "object" ? roh.frei : {};
    const verbraucht = {};
    Object.keys(f.verbraucht || {}).forEach(function (id) {
      if (COACH_FREI_IDS.indexOf(id) < 0) return;
      const iso = coachIsoOderNull(f.verbraucht[id]);
      if (iso) verbraucht[id] = iso;
    });
    return {
      erledigt: erledigt,
      frei: {
        verbraucht: verbraucht,
        letzteAuffuellung: coachIsoOderNull(f.letzteAuffuellung),
        naechsteAuffuellung: coachIsoOderNull(f.naechsteAuffuellung)
      }
    };
  }

  function coachFreiStand(coach) {
    const c = normalisiereCoach(coach);
    const anzahl = COACH_FREI_IDS.filter(function (id) { return !!c.frei.verbraucht[id]; }).length;
    return {
      verfuegbar: Math.max(0, COACH_FREI_ANZAHL - anzahl),
      verbraucht: anzahl,
      voll: anzahl === 0,
      naechste: c.frei.naechsteAuffuellung,
      letzteAuffuellung: c.frei.letzteAuffuellung
    };
  }

  /** Füllt höchstens eine verbrauchte freie Lektion auf, wenn die Woche um ist. */
  function coachAuffuellen(coach, jetztWert) {
    const jetzt = new Date(jetztWert == null ? Date.now() : jetztWert);
    const c = normalisiereCoach(coach);
    const offen = COACH_FREI_IDS.filter(function (id) { return !!c.frei.verbraucht[id]; });
    if (!offen.length) {
      c.frei.naechsteAuffuellung = null;
      return { coach: c, aufgefuellt: 0, lektionId: null, geaendert: false };
    }
    if (!c.frei.naechsteAuffuellung) {
      c.frei.naechsteAuffuellung = new Date(jetzt.getTime() + COACH_FREI_TAGE * 86400000).toISOString();
      return { coach: c, aufgefuellt: 0, lektionId: null, geaendert: true };
    }
    if (jetzt.getTime() < Date.parse(c.frei.naechsteAuffuellung)) {
      return { coach: c, aufgefuellt: 0, lektionId: null, geaendert: false };
    }
    offen.sort(function (a, b) {
      return (Date.parse(c.frei.verbraucht[a]) - Date.parse(c.frei.verbraucht[b])) || (COACH_FREI_IDS.indexOf(a) - COACH_FREI_IDS.indexOf(b));
    });
    const id = offen[0];
    delete c.frei.verbraucht[id];
    c.frei.letzteAuffuellung = jetzt.toISOString();
    c.frei.naechsteAuffuellung = offen.length > 1 ? new Date(jetzt.getTime() + COACH_FREI_TAGE * 86400000).toISOString() : null;
    return { coach: c, aufgefuellt: 1, lektionId: id, geaendert: true };
  }

  /** Verbraucht eine freie Lektion nach dem Abschluss (Pro umgeht das Limit). */
  function coachVerbrauchen(coach, lektionId, jetztWert, proAktiv) {
    const jetzt = new Date(jetztWert == null ? Date.now() : jetztWert);
    const c = normalisiereCoach(coach);
    if (proAktiv || COACH_FREI_IDS.indexOf(lektionId) < 0 || c.frei.verbraucht[lektionId]) return { coach: c, verbraucht: false };
    c.frei.verbraucht[lektionId] = jetzt.toISOString();
    if (!c.frei.naechsteAuffuellung) c.frei.naechsteAuffuellung = new Date(jetzt.getTime() + COACH_FREI_TAGE * 86400000).toISOString();
    return { coach: c, verbraucht: true };
  }

  function coachLektionOffen(lektion, proAktiv, coach, jetztWert) {
    const l = typeof lektion === "string" ? coachLektion(lektion) : lektion;
    if (!l) return false;
    if (proAktiv) return true;
    if (l.pro) return false;
    const stand = normalisiereCoach(coach);
    return !stand.frei.verbraucht[l.id];
  }

  function coachUebungAuswerten(lektion, eingabe) {
    const l = typeof lektion === "string" ? coachLektion(lektion) : lektion;
    if (!l || !l.uebung) return { typ: "unbekannt", bestanden: false, anzahl: 0, geschafft: 0, quote: 0 };
    const u = l.uebung;
    if (u.typ === "darts") {
      let treffer = 0;
      if (Array.isArray(eingabe)) treffer = eingabe.filter(Boolean).length;
      else if (eingabe && typeof eingabe === "object" && Array.isArray(eingabe.treffer)) treffer = eingabe.treffer.filter(Boolean).length;
      else if (typeof eingabe === "number") treffer = Math.max(0, Math.min(u.darts, Math.floor(eingabe)));
      treffer = Math.max(0, Math.min(u.darts, treffer));
      return {
        typ: "darts", anzahl: u.darts, treffer: treffer, geschafft: treffer,
        quote: u.darts > 0 ? (treffer * 100) / u.darts : 0,
        zielTreffer: u.zielTreffer, bestanden: treffer >= u.zielTreffer
      };
    }
    if (u.typ === "checkout") {
      const liste = Array.isArray(eingabe) ? eingabe : (eingabe && Array.isArray(eingabe.ergebnisse) ? eingabe.ergebnisse : []);
      const geschafft = liste.filter(Boolean).length;
      const anzahl = u.scores.length;
      return {
        typ: "checkout", anzahl: anzahl, geschafft: geschafft,
        quote: anzahl > 0 ? (geschafft * 100) / anzahl : 0,
        bestehen: u.bestehen, bestanden: geschafft >= u.bestehen
      };
    }
    if (u.typ === "game") return { typ: "game", anzahl: 1, geschafft: 1, treffer: 1, quote: 100, bestanden: true };
    return { typ: u.typ || "unbekannt", bestanden: false, anzahl: 0, geschafft: 0, quote: 0 };
  }

  /* ---------- Daily Checkout ---------- */

  const DAILY_STUFEN = [
    { key: "leicht", name: "Leicht", maxDarts: 2, text: "2 Darts · ruhiger Rest" },
    { key: "mittel", name: "Mittel", maxDarts: 3, text: "3 Darts · mittlerer Rest" },
    { key: "schwer", name: "Schwer", maxDarts: 3, text: "3 Darts · hoher Rest" }
  ];

  // Aus dem Datum wird je Stufe ein Rest gewählt. Alle Werte sind mit
  // Double-Out in genau der angegebenen Dartzahl lösbar (per Test geprüft).
  const DAILY_POOLS = {
    leicht: [41, 42, 43, 44, 45, 46, 47, 48, 49, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 100],
    mittel: [99, 102, 103, 105, 106, 108, 109, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120],
    schwer: [121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 160, 161, 164, 167, 170]
  };

  function parseDatum(d) {
    if (d instanceof Date) return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    if (typeof d === "string") {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
      if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    }
    const x = new Date(d == null ? Date.now() : d);
    return new Date(x.getFullYear(), x.getMonth(), x.getDate());
  }

  function addTage(d, n) {
    const x = parseDatum(d);
    return new Date(x.getFullYear(), x.getMonth(), x.getDate() + n);
  }

  function datumHash(text) {
    let h = 2166136261;
    const s = String(text == null ? "" : text);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function isoWoche(datum) {
    const d = parseDatum(datum);
    const u = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const tag = u.getUTCDay() || 7;
    u.setUTCDate(u.getUTCDate() + 4 - tag);
    const jahr = u.getUTCFullYear();
    const jahresStart = new Date(Date.UTC(jahr, 0, 1));
    const woche = Math.ceil((((u - jahresStart) / 86400000) + 1) / 7);
    return jahr + "-W" + String(woche).padStart(2, "0");
  }

  function normalisiereDaily(d) {
    const roh = d && typeof d === "object" ? d : {};
    const ergebnisse = {};
    if (roh.ergebnisse && typeof roh.ergebnisse === "object" && !Array.isArray(roh.ergebnisse)) {
      Object.keys(roh.ergebnisse).forEach(function (datum) {
        const tag = roh.ergebnisse[datum];
        if (!tag || typeof tag !== "object") return;
        const ziel = {};
        DAILY_STUFEN.forEach(function (st) {
          const e = tag[st.key];
          if (!e || typeof e !== "object") return;
          ziel[st.key] = {
            geloest: e.geloest === true,
            darts: Array.isArray(e.darts) ? e.darts.slice(0, 3) : [],
            datum: typeof e.datum === "string" ? e.datum : datum
          };
        });
        if (Object.keys(ziel).length) ergebnisse[datum] = ziel;
      });
    }
    return { ergebnisse: ergebnisse, serieBest: Math.max(0, Math.floor(Number(roh.serieBest) || 0)) };
  }

  function dailyAufgaben(datum) {
    const d = typeof datum === "string" && /^\d{4}-\d{2}-\d{2}$/.test(datum) ? datum : tagDatum(datum == null ? new Date() : datum);
    const stufen = {};
    DAILY_STUFEN.forEach(function (st) {
      const pool = DAILY_POOLS[st.key];
      const rest = pool[datumHash(d + "|" + st.key) % pool.length];
      const wege = checkoutWege(rest, st.maxDarts, true);
      stufen[st.key] = {
        key: st.key, name: st.name, rest: rest, maxDarts: st.maxDarts,
        text: st.text, datum: d, loesung: wege[0] || null, anzahlWege: wege.length
      };
    });
    return { datum: d, stufen: stufen };
  }

  function checkoutPruefen(rest, darts, maxDarts) {
    const liste = Array.isArray(darts) ? darts.filter(function (d) { return d && typeof d === "object"; }) : [];
    const max = Math.max(1, Math.min(3, Math.floor(Number(maxDarts) || 3)));
    const restWert = Number(rest);
    const summe = liste.reduce(function (a, d) { return a + dartWert(d); }, 0);
    let lauf = restWert;
    let zuViel = false;
    let vorzeitig = false;
    for (let i = 0; i < liste.length; i++) {
      lauf -= dartWert(liste[i]);
      if (lauf < 0) zuViel = true;
      if (lauf === 0 && i < liste.length - 1) vorzeitig = true;
    }
    const letzter = liste[liste.length - 1];
    const letzterDoppel = istDoppel(letzter);
    let geloest = false;
    let grund = "";
    if (!liste.length) grund = "Noch keine Darts eingegeben.";
    else if (liste.length > max) grund = "Zu viele Darts – höchstens " + max + ".";
    else if (zuViel) grund = "Überworfen – die Summe ist größer als der Rest.";
    else if (vorzeitig) grund = "Der Rest war schon vor dem letzten Dart null.";
    else if (summe < restWert) grund = "Noch " + (restWert - summe) + " Punkte übrig.";
    else if (summe === restWert && !letzterDoppel) grund = "Der letzte Dart muss ein Doppel sein.";
    else if (summe === restWert && letzterDoppel) { geloest = true; grund = "Checkout geschafft – der letzte Dart ist ein Doppel."; }
    else grund = "Passt nicht zum Rest.";
    return {
      geloest: geloest, summe: summe, restNach: restWert - summe, darts: liste.length,
      maxDarts: max, letzterDoppel: letzterDoppel, grund: grund, route: liste
    };
  }

  function checkoutRouteText(route) {
    if (!Array.isArray(route) || !route.length) return "Keine Route";
    return route.map(function (d) { return d.label || dartLabel(d); }).join(" · ");
  }

  function checkoutRouteErklaerung(rest, route) {
    if (!Array.isArray(route) || !route.length) return "Für diesen Rest gibt es keinen Checkout in höchstens drei Darts.";
    let lauf = Number(rest);
    const teile = [];
    route.forEach(function (d) {
      const wert = d.score != null ? d.score : dartWert(d);
      lauf -= wert;
      teile.push((d.label || dartLabel(d)) + " (" + wert + ")" + (lauf > 0 ? " → Rest " + lauf : " → 0"));
    });
    const letzter = route[route.length - 1];
    const doppel = istDoppel(letzter);
    return rest + " → " + teile.join(" → ") + ". " + (doppel
      ? "Der letzte Dart ist ein Doppel (" + (letzter.label || dartLabel(letzter)) + ") – damit ist der Checkout gültig."
      : "Der letzte Dart ist kein Doppel – so gilt der Checkout nicht.");
  }

  function dailyTagGeloest(daily, datum) {
    const d = normalisiereDaily(daily);
    const tag = d.ergebnisse[datum];
    if (!tag) return false;
    return DAILY_STUFEN.some(function (st) { return !!(tag[st.key] && tag[st.key].geloest); });
  }

  function dailyTagGeloestStufe(daily, datum, stufe) {
    const d = normalisiereDaily(daily);
    const tag = d.ergebnisse[datum];
    return !!(tag && tag[stufe] && tag[stufe].geloest);
  }

  function dailySerieBerechnen(daily, heute, stufe) {
    const d = normalisiereDaily(daily);
    const heuteD = typeof heute === "string" ? heute : tagDatum(heute == null ? new Date() : heute);
    function geloest(datum) {
      return stufe ? dailyTagGeloestStufe(d, datum, stufe) : dailyTagGeloest(d, datum);
    }
    let cursor = parseDatum(heuteD);
    if (!geloest(heuteD)) cursor = addTage(cursor, -1);
    let aktuell = 0;
    let schutz = 0;
    while (geloest(tagDatum(cursor)) && schutz < 5000) {
      aktuell += 1;
      cursor = addTage(cursor, -1);
      schutz += 1;
    }
    const tage = Object.keys(d.ergebnisse).filter(geloest).sort();
    let best = 0;
    let lauf = 0;
    let prev = null;
    tage.forEach(function (dt) {
      const cur = parseDatum(dt);
      if (prev && Math.round((cur - prev) / 86400000) === 1) lauf += 1;
      else lauf = 1;
      if (lauf > best) best = lauf;
      prev = cur;
    });
    return {
      aktuell: aktuell,
      best: Math.max(best, aktuell, stufe ? 0 : d.serieBest),
      heuteGeloest: geloest(heuteD),
      gesamt: tage.length
    };
  }

  function dailySerie(daily, heute) {
    return dailySerieBerechnen(daily, heute, null);
  }

  function dailySerieStufe(daily, stufe, heute) {
    return dailySerieBerechnen(daily, heute, stufe);
  }

  function dailyErgebnisSpeichern(daily, datum, stufe, darts, geloest) {
    const d = normalisiereDaily(daily);
    const tagDatumWert = typeof datum === "string" ? datum : tagDatum(datum == null ? new Date() : datum);
    if (!d.ergebnisse[tagDatumWert]) d.ergebnisse[tagDatumWert] = {};
    const neu = {
      geloest: !!geloest,
      darts: Array.isArray(darts) ? darts.slice(0, 3) : [],
      datum: tagDatumWert
    };
    const alt = d.ergebnisse[tagDatumWert][stufe];
    let behalten = false;
    if (alt && alt.geloest && !neu.geloest) behalten = true;
    else if (alt && alt.geloest && neu.geloest && Array.isArray(alt.darts) && alt.darts.length <= neu.darts.length) behalten = true;
    if (!behalten) d.ergebnisse[tagDatumWert][stufe] = neu;
    d.serieBest = Math.max(d.serieBest, dailySerie(d, tagDatumWert).aktuell);
    return d;
  }

  /* ---------- Aktivität, Streak, Tagesziel, Wochenliga ---------- */

  function leererTag() {
    return { darts: 0, aufnahmen: 0, legs: 0, genau180: 0, trainingsDarts: 0, lektionen: 0, aufgaben: 0, spiele: 0 };
  }

  function normalisiereAktivitaet(a) {
    const roh = a && typeof a === "object" && !Array.isArray(a) ? a : {};
    const out = {};
    Object.keys(roh).forEach(function (name) {
      const n = String(name || "").trim();
      if (!n) return;
      const quelle = roh[name] && typeof roh[name] === "object" ? roh[name] : {};
      const tage = {};
      const rohTage = quelle.tage && typeof quelle.tage === "object" ? quelle.tage : {};
      Object.keys(rohTage).forEach(function (datum) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(datum)) return;
        const t = rohTage[datum] && typeof rohTage[datum] === "object" ? rohTage[datum] : {};
        const ziel = leererTag();
        Object.keys(ziel).forEach(function (k) { ziel[k] = Math.max(0, Math.floor(Number(t[k]) || 0)); });
        tage[datum] = ziel;
      });
      out[n] = { tage: tage };
    });
    return out;
  }

  function aktivitaetErfassen(aktivitaet, name, datum, werte) {
    const a = normalisiereAktivitaet(aktivitaet);
    const n = String(name || "").trim();
    if (!n) return a;
    const tag = typeof datum === "string" ? datum : tagDatum(datum == null ? new Date() : datum);
    if (!a[n]) a[n] = { tage: {} };
    if (!a[n].tage[tag]) a[n].tage[tag] = leererTag();
    const t = a[n].tage[tag];
    Object.keys(werte || {}).forEach(function (k) {
      if (typeof t[k] === "number") t[k] += Math.max(0, Math.floor(Number(werte[k]) || 0));
    });
    return a;
  }

  function aktivitaetAusArchiv(aktivitaet, archiv) {
    let a = normalisiereAktivitaet(aktivitaet);
    if (!archiv || typeof archiv !== "object" || archiv.modus === "x01-teams") return a;
    const datum = tagDatum(new Date(archiv.beendet || archiv.gestartet || Date.now()));
    const training = ["training121", "clock", "bobs27", "catch40", "shanghai"].indexOf(archiv.modus) >= 0;
    (archiv.spieler || []).forEach(function (p) {
      if (!p || p.bot || istBotName(p.name)) return;
      const st = p.stats || {};
      a = aktivitaetErfassen(a, p.name, datum, {
        darts: st.darts || 0,
        aufnahmen: st.aufnahmen || 0,
        legs: p.legs || 0,
        genau180: st.genau180 || 0,
        spiele: 1,
        trainingsDarts: training ? (st.darts || 0) : 0
      });
    });
    return a;
  }

  function tagAktiv(tag) {
    return !!(tag && ((Number(tag.aufnahmen) || 0) > 0 || (Number(tag.lektionen) || 0) > 0));
  }

  function streakBerechnen(aktivitaet, name, heute) {
    const a = normalisiereAktivitaet(aktivitaet);
    const tage = (a[name] && a[name].tage) || {};
    const heuteD = typeof heute === "string" ? heute : tagDatum(heute == null ? new Date() : heute);
    function aktiv(datum) { return tagAktiv(tage[datum]); }
    let cursor = parseDatum(heuteD);
    if (!aktiv(heuteD)) cursor = addTage(cursor, -1);
    let aktuell = 0;
    let schutz = 0;
    while (aktiv(tagDatum(cursor)) && schutz < 5000) {
      aktuell += 1;
      cursor = addTage(cursor, -1);
      schutz += 1;
    }
    const aktiveTage = Object.keys(tage).filter(function (d) { return tagAktiv(tage[d]); }).sort();
    let best = 0;
    let lauf = 0;
    let prev = null;
    aktiveTage.forEach(function (d) {
      const cur = parseDatum(d);
      if (prev) {
        const diff = Math.round((cur - prev) / 86400000);
        if (diff === 1) lauf += 1;
        else lauf = 1;
      } else lauf = 1;
      if (lauf > best) best = lauf;
      prev = cur;
    });
    return {
      aktuell: aktuell,
      best: Math.max(best, aktuell),
      heuteAktiv: tagAktiv(tage[heuteD]),
      letzterTag: aktiveTage.length ? aktiveTage[aktiveTage.length - 1] : null
    };
  }

  const TAGESZIEL_ARTEN = [
    { key: "darts", name: "Darts", einheit: "Darts" },
    { key: "legs", name: "Legs", einheit: "Legs" },
    { key: "lektionen", name: "Lektionen", einheit: "Lektionen" },
    { key: "aufgaben", name: "Aufgaben", einheit: "Aufgaben" }
  ];

  function normalisiereTagesziel(t) {
    const roh = t && typeof t === "object" ? t : {};
    const art = TAGESZIEL_ARTEN.some(function (x) { return x.key === roh.art; }) ? roh.art : "darts";
    const ziel = Math.max(1, Math.min(999, Math.floor(Number(roh.ziel) || 60)));
    return { spieler: typeof roh.spieler === "string" ? roh.spieler.trim().slice(0, 24) : "", art: art, ziel: ziel };
  }

  function tageszielFortschritt(daten, name, datum) {
    const d = daten && typeof daten === "object" ? daten : {};
    const ziel = normalisiereTagesziel(d.tagesziel);
    const namen = Array.isArray(d.namen) ? d.namen : [];
    const zielSpieler = ziel.spieler && (!namen.length || namen.indexOf(ziel.spieler) >= 0) ? ziel.spieler : "";
    const spieler = String(name || zielSpieler || namen[0] || ziel.spieler || "Du");
    const tag = typeof datum === "string" ? datum : tagDatum(datum == null ? new Date() : datum);
    const a = normalisiereAktivitaet(d.aktivitaet);
    const t = (a[spieler] && a[spieler].tage[tag]) || leererTag();
    const info = TAGESZIEL_ARTEN.find(function (x) { return x.key === ziel.art; }) || TAGESZIEL_ARTEN[0];
    const wert = Number(t[ziel.art]) || 0;
    return {
      spieler: spieler, art: ziel.art, artName: info.name, einheit: info.einheit,
      ziel: ziel.ziel, wert: wert, prozent: Math.min(100, Math.round((wert / ziel.ziel) * 100)),
      erfuellt: wert >= ziel.ziel, text: wert + " / " + ziel.ziel + " " + info.einheit
    };
  }

  const WOCHENLIGA_STUFEN = [
    { key: "bronze", name: "Bronze", aufstieg: 150, abstieg: null },
    { key: "silber", name: "Silber", aufstieg: 300, abstieg: 50 },
    { key: "gold", name: "Gold", aufstieg: 500, abstieg: 120 },
    { key: "platin", name: "Platin", aufstieg: 750, abstieg: 250 },
    { key: "elite", name: "Elite", aufstieg: null, abstieg: 400 }
  ];

  function normalisiereWochenliga(wl) {
    const roh = wl && typeof wl === "object" ? wl : {};
    const stufe = WOCHENLIGA_STUFEN.some(function (s) { return s.key === roh.stufe; }) ? roh.stufe : "bronze";
    return {
      spieler: typeof roh.spieler === "string" ? roh.spieler.trim().slice(0, 24) : "",
      stufe: stufe,
      woche: typeof roh.woche === "string" ? roh.woche : "",
      abgeschlossen: typeof roh.abgeschlossen === "string" ? roh.abgeschlossen : "",
      verlauf: Array.isArray(roh.verlauf) ? roh.verlauf.filter(function (x) { return x && typeof x === "object"; }).slice(-52) : [],
      letzteAenderung: roh.letzteAenderung && typeof roh.letzteAenderung === "object" ? roh.letzteAenderung : null
    };
  }

  function wochenligaSpieler(daten) {
    const d = daten && typeof daten === "object" ? daten : {};
    const wl = normalisiereWochenliga(d.wochenliga);
    const tz = normalisiereTagesziel(d.tagesziel);
    const namen = Array.isArray(d.namen) ? d.namen : [];
    const kandidat = wl.spieler || tz.spieler;
    if (kandidat && (!namen.length || namen.indexOf(kandidat) >= 0)) return String(kandidat);
    if (namen.length) return String(namen[0]);
    return String(kandidat || "Du");
  }

  function wochenligaPunkteDetail(aktivitaet, name, woche) {
    const a = normalisiereAktivitaet(aktivitaet);
    const tage = (a[name] && a[name].tage) || {};
    const detail = { gesamt: 0, legs: 0, trainingsDarts: 0, aufgaben: 0, genau180: 0, tage: 0 };
    Object.keys(tage).forEach(function (datum) {
      if (isoWoche(parseDatum(datum)) !== woche) return;
      const t = tage[datum];
      detail.tage += 1;
      detail.legs += t.legs || 0;
      detail.trainingsDarts += t.trainingsDarts || 0;
      detail.aufgaben += t.aufgaben || 0;
      detail.genau180 += t.genau180 || 0;
    });
    detail.gesamt = detail.legs * 10 + detail.trainingsDarts + detail.aufgaben * 25 + detail.genau180 * 15;
    return detail;
  }

  function wochenligaPunkte(aktivitaet, name, woche) {
    return wochenligaPunkteDetail(aktivitaet, name, woche).gesamt;
  }

  function wochenligaAbschluss(daten, jetztWert) {
    const d = daten && typeof daten === "object" ? daten : {};
    const now = jetztWert ? new Date(jetztWert) : new Date();
    const cw = isoWoche(now);
    const wl = normalisiereWochenliga(d.wochenliga);
    d.wochenliga = wl;
    const name = wochenligaSpieler(d);
    wl.spieler = name;
    let aenderung = null;
    function abschliessen(woche) {
      const detail = wochenligaPunkteDetail(d.aktivitaet, name, woche);
      const idx = WOCHENLIGA_STUFEN.findIndex(function (s) { return s.key === wl.stufe; });
      const info = WOCHENLIGA_STUFEN[idx];
      let neu = info.key;
      let aufstieg = false;
      let abstieg = false;
      if (info.aufstieg != null && detail.gesamt >= info.aufstieg && idx < WOCHENLIGA_STUFEN.length - 1) {
        neu = WOCHENLIGA_STUFEN[idx + 1].key;
        aufstieg = true;
      } else if (info.abstieg != null && detail.gesamt < info.abstieg && idx > 0) {
        neu = WOCHENLIGA_STUFEN[idx - 1].key;
        abstieg = true;
      }
      const eintrag = {
        woche: woche, punkte: detail.gesamt, stufeAlt: info.key, stufeNeu: neu,
        aufstieg: aufstieg, abstieg: abstieg, datum: tagDatum(now)
      };
      wl.stufe = neu;
      wl.abgeschlossen = woche;
      wl.verlauf.push(eintrag);
      if (wl.verlauf.length > 52) wl.verlauf = wl.verlauf.slice(-52);
      wl.letzteAenderung = eintrag;
      return eintrag;
    }
    if (!wl.woche) {
      wl.woche = cw;
    } else if (wl.woche !== cw) {
      if (wl.abgeschlossen !== wl.woche) aenderung = abschliessen(wl.woche);
      wl.woche = cw;
      wl.abgeschlossen = "";
    }
    if (wl.woche === cw && now.getDay() === 0 && wl.abgeschlossen !== cw) {
      aenderung = abschliessen(cw);
    }
    let hinweis = "";
    if (aenderung) {
      const alt = WOCHENLIGA_STUFEN.find(function (s) { return s.key === aenderung.stufeAlt; });
      const neu = WOCHENLIGA_STUFEN.find(function (s) { return s.key === aenderung.stufeNeu; });
      if (aenderung.aufstieg) hinweis = "Wochenliga: Aufstieg in " + neu.name + "!";
      else if (aenderung.abstieg) hinweis = "Wochenliga: Abstieg in " + neu.name + ".";
      else hinweis = "Wochenliga: Stufe " + alt.name + " gehalten.";
    }
    return { wochenliga: wl, aenderung: aenderung, hinweis: hinweis };
  }

  function wochenligaFreunde(daten, woche) {
    const d = daten && typeof daten === "object" ? daten : {};
    const out = {};
    function nimm(e) {
      if (!e || typeof e !== "object") return;
      const name = String(e.name || "").trim();
      if (!name || e.woche !== woche) return;
      out[name] = { name: name, punkte: Math.max(0, Math.floor(Number(e.punkte) || 0)), stufe: String(e.stufe || "bronze"), quelle: "online" };
    }
    const ligen = d.onlineLigen && typeof d.onlineLigen === "object" ? d.onlineLigen : {};
    Object.keys(ligen).forEach(function (code) {
      const wl = ligen[code] && ligen[code].wochenliga;
      if (Array.isArray(wl)) wl.forEach(nimm);
      else if (wl && typeof wl === "object") Object.keys(wl).forEach(function (k) { nimm(wl[k]); });
    });
    const eigene = d.wochenliga && d.wochenliga.freunde;
    if (Array.isArray(eigene)) eigene.forEach(nimm);
    else if (eigene && typeof eigene === "object") Object.keys(eigene).forEach(function (k) { nimm(eigene[k]); });
    return Object.keys(out).map(function (k) { return out[k]; });
  }

  function wochenligaTabelle(daten, opt) {
    opt = opt || {};
    const d = daten && typeof daten === "object" ? daten : {};
    const now = opt.jetzt ? new Date(opt.jetzt) : new Date();
    const woche = opt.woche || isoWoche(now);
    const name = wochenligaSpieler(d);
    const wl = normalisiereWochenliga(d.wochenliga);
    const idx = Math.max(0, WOCHENLIGA_STUFEN.findIndex(function (s) { return s.key === wl.stufe; }));
    const info = WOCHENLIGA_STUFEN[idx];
    const eigenePunkte = wochenligaPunkte(d.aktivitaet, name, woche);
    const rows = [{ name: name, punkte: eigenePunkte, stufe: wl.stufe, ich: true }];
    const freunde = wochenligaFreunde(d, woche).filter(function (f) { return f.name !== name; });
    if (freunde.length) {
      freunde.forEach(function (f) { rows.push({ name: f.name, punkte: f.punkte, stufe: f.stufe, freund: true }); });
    } else {
      const reihe = L_BOT_REIHE_FUER_LIGA(idx);
      const basis = [60, 180, 320, 480, 650][idx] || 60;
      const spanne = [120, 160, 200, 240, 280][idx] || 120;
      reihe.forEach(function (b) {
        rows.push({
          name: b.name, punkte: basis + (datumHash(woche + "|" + b.name) % spanne),
          stufe: wl.stufe, bot: true
        });
      });
    }
    rows.sort(function (a, b) {
      if (b.punkte !== a.punkte) return b.punkte - a.punkte;
      if (a.ich !== b.ich) return a.ich ? -1 : 1;
      return a.name.localeCompare(b.name, "de");
    });
    rows.forEach(function (r, i) { r.platz = i + 1; });
    const eigene = rows.find(function (r) { return r.ich; });
    return {
      woche: woche, stufe: wl.stufe, stufeName: info.name, rows: rows, eigene: eigene,
      freunde: freunde.length > 0, aufstieg: info.aufstieg, abstieg: info.abstieg,
      aufstiegsZone: info.aufstieg, abstiegsZone: info.abstieg
    };
  }

  function L_BOT_REIHE_FUER_LIGA(idx) {
    if (idx <= 0) return BOT_REIHE.slice(0, 5);
    if (idx === 1) return BOT_REIHE.slice(2, 7);
    if (idx === 2) return BOT_REIHE.slice(5, 10);
    if (idx === 3) return BOT_REIHE.slice(7, 12);
    return PRO_BOTS.slice(0, 5);
  }

  /* ---------- Ghost-Leg ---------- */

  function normalisiereGhosts(g) {
    const roh = g && typeof g === "object" && !Array.isArray(g) ? g : {};
    const out = {};
    Object.keys(roh).forEach(function (k) {
      const e = roh[k];
      if (!e || typeof e !== "object" || !e.spieler || !e.modus || !Array.isArray(e.dartsListe)) return;
      out[k] = e;
    });
    return out;
  }

  function ghostKey(spieler, modus, dartSet) {
    return String(spieler || "") + "|" + String(modus || "") + "|" + String(dartSet || "");
  }

  function ghostAusSpiel(spiel, spielerIdx, legNr, dartSet) {
    if (!spiel || !Array.isArray(spiel.aufnahmenLog) || !Array.isArray(spiel.legVerlauf)) return null;
    const p = spiel.spieler && spiel.spieler[spielerIdx];
    if (!p || p.bot || istBotName(p.name)) return null;
    if (spiel.modus === "x01-teams") return null;
    const lv = spiel.legVerlauf.find(function (x) { return Number(x.leg) === Number(legNr); });
    if (!lv || lv.gewinner !== p.name) return null;
    const log = spiel.aufnahmenLog.filter(function (x) {
      return x && Number(x.leg) === Number(legNr) && x.spieler === spielerIdx && Array.isArray(x.darts) && x.darts.length;
    });
    if (!log.length) return null;
    const e = spiel.einstellungen || {};
    const istX01 = spiel.modus === "x01" || spiel.modus === "elimination";
    const start = istX01 ? (Number(p.startPunkte || p.handicapStart || e.start) || 501) : 0;
    let rest = start;
    let punkte = 0;
    const darts = [];
    const aufnahmen = [];
    log.forEach(function (a) {
      let summe = 0;
      const visit = [];
      a.darts.forEach(function (d) {
        const wert = dartWert(d);
        summe += wert;
        punkte += wert;
        if (istX01) rest = Math.max(0, rest - wert);
        const eintrag = {
          segment: d.segment, mult: d.mult, daneben: !!d.daneben,
          label: dartLabel(d), wert: wert
        };
        if (istX01) eintrag.rest = rest;
        else eintrag.punkte = punkte;
        darts.push(eintrag);
        visit.push(eintrag);
      });
      aufnahmen.push({ darts: visit, summe: summe, rest: istX01 ? rest : undefined, punkte: punkte });
    });
    const lvSpieler = (lv.spieler || []).find(function (x) { return x.name === p.name; }) || {};
    return {
      key: ghostKey(p.name, spiel.modus, dartSet || ""),
      spieler: p.name, modus: spiel.modus, dartSet: dartSet || "",
      start: start, doubleOut: e.doubleOut !== false,
      darts: darts.length, aufnahmen: aufnahmen.length,
      dartsListe: darts, aufnahmenListe: aufnahmen,
      datum: spiel.beendet || jetzt(),
      durchschnitt: Number(lvSpieler.average) || 0,
      punkte: Number(lvSpieler.punkte) || 0
    };
  }

  function ghostBesser(neu, alt) {
    if (!neu) return false;
    if (!alt) return true;
    if (neu.darts !== alt.darts) return neu.darts < alt.darts;
    if ((neu.durchschnitt || 0) !== (alt.durchschnitt || 0)) return (neu.durchschnitt || 0) > (alt.durchschnitt || 0);
    return false;
  }

  function ghostSpeichern(daten, kandidat) {
    if (!daten || typeof daten !== "object" || !kandidat || !kandidat.key) return false;
    if (!daten.ghosts || typeof daten.ghosts !== "object") daten.ghosts = {};
    if (!ghostBesser(kandidat, daten.ghosts[kandidat.key])) return false;
    daten.ghosts[kandidat.key] = kandidat;
    return true;
  }

  function ghostsAktualisieren(daten) {
    if (!daten || typeof daten !== "object") return {};
    daten.ghosts = normalisiereGhosts(daten.ghosts);
    (Array.isArray(daten.verlauf) ? daten.verlauf : []).forEach(function (g) {
      if (!g || !Array.isArray(g.aufnahmenLog) || !Array.isArray(g.legVerlauf)) return;
      const dartSet = g.dartSet && g.dartSet.id ? g.dartSet.id : "";
      g.legVerlauf.forEach(function (lv) {
        (g.spieler || []).forEach(function (p, i) {
          if (!p || p.bot) return;
          const k = ghostAusSpiel(g, i, lv.leg, dartSet);
          if (k) ghostSpeichern(daten, k);
        });
      });
    });
    return daten.ghosts;
  }

  function ghostFuer(daten, spieler, modus, dartSet) {
    const g = normalisiereGhosts(daten && daten.ghosts);
    return g[ghostKey(spieler, modus, dartSet)] || null;
  }

  function ghostStand(ghost, darts, startRest) {
    if (!ghost) return null;
    const liste = Array.isArray(darts) ? darts : [];
    const idx = liste.length;
    const gListe = Array.isArray(ghost.dartsListe) ? ghost.dartsListe : [];
    const gDart = idx > 0 && idx <= gListe.length ? gListe[idx - 1] : null;
    let ghostRest = null;
    if (gDart && gDart.rest != null) ghostRest = gDart.rest;
    else if (idx === 0) ghostRest = ghost.start;
    else if (gListe.length) {
      const letzter = gListe[Math.min(idx, gListe.length) - 1];
      if (letzter && letzter.rest != null) ghostRest = letzter.rest;
    }
    const summe = liste.reduce(function (a, d) { return a + dartWert(d); }, 0);
    const eigenerRest = startRest != null ? Math.max(0, Number(startRest) - summe) : null;
    const diff = eigenerRest != null && ghostRest != null ? eigenerRest - ghostRest : null;
    return {
      darts: idx, ghostDarts: ghost.darts, ghostRest: ghostRest, eigenerRest: eigenerRest,
      diff: diff, ghostDart: gDart, vorbei: idx >= ghost.darts
    };
  }

  function ghostErgebnis(ghost, eigeneDarts, gewonnen) {
    const eigene = Array.isArray(eigeneDarts) ? eigeneDarts.length : 0;
    const ghostDarts = ghost ? ghost.darts : 0;
    const diff = eigene - ghostDarts;
    if (gewonnen && diff < 0) {
      return { status: "geschlagen", titel: "Geist geschlagen", diff: -diff, eigeneDarts: eigene, ghostDarts: ghostDarts, gewonnen: true };
    }
    if (diff > 0) {
      return { status: "verloren", titel: "Um " + diff + " Darts verloren", diff: diff, eigeneDarts: eigene, ghostDarts: ghostDarts, gewonnen: !!gewonnen };
    }
    if (diff === 0) {
      return { status: "gleich", titel: "Gleichstand mit dem Geist", diff: 0, eigeneDarts: eigene, ghostDarts: ghostDarts, gewonnen: !!gewonnen };
    }
    return { status: "nicht", titel: "Leg verloren – Geist nicht geschlagen", diff: diff, eigeneDarts: eigene, ghostDarts: ghostDarts, gewonnen: false };
  }

  function ghostVergleichAufnahmen(ghost, eigeneDarts) {
    if (!ghost) return [];
    const liste = Array.isArray(eigeneDarts) ? eigeneDarts : [];
    const gAufnahmen = Array.isArray(ghost.aufnahmenListe) ? ghost.aufnahmenListe : [];
    const out = [];
    let pos = 0;
    const start = Number(ghost.start) || 0;
    let eigenerLauf = start;
    const anzahl = Math.max(gAufnahmen.length, Math.ceil(liste.length / 3));
    for (let i = 0; i < anzahl; i++) {
      const gA = gAufnahmen[i] || null;
      const groesse = gA && gA.darts && gA.darts.length ? gA.darts.length : 3;
      const eigene = liste.slice(pos, pos + groesse);
      pos += groesse;
      const eigeneSumme = eigene.reduce(function (a, d) { return a + dartWert(d); }, 0);
      const gSumme = gA ? gA.summe : null;
      const gRest = gA && gA.rest != null ? gA.rest : null;
      if (start > 0) eigenerLauf = Math.max(0, eigenerLauf - eigeneSumme);
      const eRest = start > 0 && eigene.length ? eigenerLauf : null;
      out.push({
        nr: i + 1,
        ghostDarts: gA ? gA.darts.map(function (d) { return d.label; }).join(" · ") : "–",
        ghostSumme: gSumme, ghostRest: gRest,
        eigeneDarts: eigene.map(function (d) { return dartLabel(d); }).join(" · ") || "–",
        eigeneSumme: eigeneSumme, eigenerRest: eRest,
        diff: gRest != null && eRest != null ? eRest - gRest : null
      });
    }
    return out;
  }

  function ghostDartsAusLog(spiel, spielerIdx, legNr) {
    if (!spiel || !Array.isArray(spiel.aufnahmenLog)) return [];
    let darts = [];
    spiel.aufnahmenLog.forEach(function (x) {
      if (x && Number(x.leg) === Number(legNr) && x.spieler === spielerIdx && Array.isArray(x.darts)) darts = darts.concat(x.darts);
    });
    return darts;
  }

  /* ---------- Rekorde (2.4) ---------- */

  const REKORD_ARTEN = [
    { key: "besterLeg", titel: "Bester Leg", einheit: "Darts", hinweis: "Wenigste Darts für ein gewonnenes Leg (X01, Elimination).", kleiner: true },
    { key: "average", titel: "Bester 3-Dart-Average", einheit: "Ø", hinweis: "Bester Schnitt in einem Spiel (X01, Elimination).", kleiner: false },
    { key: "legAverage", titel: "Bester Average eines Legs", einheit: "Ø", hinweis: "Bester Schnitt in einem einzelnen Leg.", kleiner: false },
    { key: "leg180", titel: "Meiste 180er in einem Leg", einheit: "180er", hinweis: "Die meisten 180er in einem Leg.", kleiner: false },
    { key: "doppelquote", titel: "Beste Doppelquote eines Legs", einheit: "%", hinweis: "Beste Checkout-Quote in einem Leg (ab 2 Versuchen).", kleiner: false },
    { key: "checkout", titel: "Längster Checkout", einheit: "Punkte", hinweis: "Höchstes Finish in einem Spiel.", kleiner: false },
    { key: "aufnahme", titel: "Meistgespielte Aufnahme", einheit: "", hinweis: "Die am häufigsten getroffene Aufnahme-Summe.", kleiner: false }
  ];

  function zahlDe(wert, stellen) {
    const n = Number(wert);
    if (!isFinite(n)) return "";
    return Number(n).toFixed(stellen || 0).replace(".", ",");
  }

  function rekordArt(key) {
    for (let i = 0; i < REKORD_ARTEN.length; i++) if (REKORD_ARTEN[i].key === key) return REKORD_ARTEN[i];
    return null;
  }

  function rekordText(art, wert) {
    if (!art) return String(wert);
    if (art.key === "besterLeg") return Math.round(wert) + " Darts";
    if (art.key === "average" || art.key === "legAverage") return zahlDe(wert, 1) + " Ø";
    if (art.key === "leg180") return Math.round(wert) + " 180er";
    if (art.key === "doppelquote") return zahlDe(wert, 1) + " %";
    if (art.key === "checkout") return Math.round(wert) + " Punkte";
    if (art.key === "aufnahme") return Math.floor(wert / 1000) + "× " + (wert % 1000);
    return String(wert);
  }

  function rekordDeltaText(art, alt, neu) {
    if (!art) return "Besser als vorher";
    if (alt == null || !isFinite(alt)) return "Erster Rekord";
    const diff = art.kleiner ? alt - neu : neu - alt;
    if (art.key === "besterLeg") {
      const d = Math.round(diff);
      return d + (d === 1 ? " Dart" : " Darts") + " besser als vorher";
    }
    if (art.key === "average" || art.key === "legAverage") return zahlDe(diff, 1) + " besser als vorher";
    if (art.key === "leg180") return Math.round(diff) + " 180er mehr als vorher";
    if (art.key === "doppelquote") return zahlDe(diff, 1) + " %-Punkte besser als vorher";
    if (art.key === "checkout") {
      const d = Math.round(diff);
      return d + (d === 1 ? " Punkt" : " Punkte") + " mehr als vorher";
    }
    if (art.key === "aufnahme") {
      const cd = Math.floor(neu / 1000) - Math.floor(alt / 1000);
      return cd > 0 ? cd + "× öfter als vorher" : "höhere Summe als vorher";
    }
    return "Besser als vorher";
  }

  function rekordSumme(darts) {
    let s = 0;
    (Array.isArray(darts) ? darts : []).forEach(function (d) { s += dartWert(d); });
    return s;
  }

  /** Berechnet alle persönlichen Rekorde (nur Menschen, X01 und Elimination) aus dem Verlauf. */
  function rekordeBerechnen(verlauf) {
    const spiele = (Array.isArray(verlauf) ? verlauf : []).filter(function (g) {
      return g && typeof g === "object" && Array.isArray(g.spieler);
    }).map(function (g, i) {
      const t = new Date(g.beendet || g.gestartet || 0).getTime();
      return { g: g, i: i, t: isNaN(t) ? 0 : t };
    }).sort(function (a, b) {
      if (a.t !== b.t) return a.t - b.t;
      return b.i - a.i;
    });
    const ergebnis = {};
    function spielerEintrag(name) {
      if (!ergebnis[name]) ergebnis[name] = { spiele: 0, eintraege: {} };
      return ergebnis[name];
    }
    function kandidat(eintrag, art, wert, text, g, datumIso) {
      if (wert == null || !isFinite(wert)) return;
      const alt = eintrag.eintraege[art.key];
      const messwert = { wert: wert, text: text || rekordText(art, wert), datum: datumIso, spielId: g.id || null };
      const werte = (alt && Array.isArray(alt.werte) ? alt.werte.slice(-9) : []).concat([messwert]);
      const besser = !alt || (art.kleiner ? wert < alt.wert : wert > alt.wert);
      if (besser) {
        const deltaText = rekordDeltaText(art, alt ? alt.wert : null, wert);
        const verlaufAlt = alt && Array.isArray(alt.verlauf) ? alt.verlauf.slice(-9) : [];
        eintrag.eintraege[art.key] = {
          art: art.key, wert: wert, text: messwert.text, datum: datumIso, spielId: g.id || null,
          modus: g.modus || "", deltaText: deltaText,
          verlauf: verlaufAlt.concat([{ wert: wert, text: messwert.text, datum: datumIso, spielId: g.id || null, deltaText: deltaText }]),
          werte: werte,
          vorher: alt ? { wert: alt.wert, text: alt.text } : null
        };
      } else {
        alt.werte = werte;
      }
    }
    spiele.forEach(function (x) {
      const g = x.g;
      if (g.modus !== "x01" && g.modus !== "elimination") return;
      const datumIso = g.beendet || g.gestartet || null;
      const log = Array.isArray(g.aufnahmenLog) ? g.aufnahmenLog : [];
      (g.spieler || []).forEach(function (p, idx) {
        if (!p || !p.name || p.bot || istBotName(p.name)) return;
        const e = spielerEintrag(p.name);
        e.spiele += 1;
        const st = p.stats || {};
        if (st.darts > 0) {
          kandidat(e, REKORD_ARTEN[1], Math.round((st.punkte * 3 / st.darts) * 100) / 100, null, g, datumIso);
        }
        if (st.hoechstesFinish > 0) {
          kandidat(e, REKORD_ARTEN[5], st.hoechstesFinish, null, g, datumIso);
        }
        (g.legVerlauf || []).forEach(function (lv) {
          if (!lv || !Array.isArray(lv.spieler)) return;
          const le = lv.spieler.find(function (q) { return q && q.name === p.name; });
          if (le) {
            if (le.darts > 0) {
              const legAvg = le.average != null ? Number(le.average) : (le.punkte * 3 / le.darts);
              if (isFinite(legAvg) && legAvg > 0) kandidat(e, REKORD_ARTEN[2], Math.round(legAvg * 100) / 100, null, g, datumIso);
            }
            if (lv.gewinner === p.name && le.darts > 0) kandidat(e, REKORD_ARTEN[0], le.darts, null, g, datumIso);
            if (le.checkoutVersuche >= 2 && le.checkouts >= 1) {
              const quote = Math.round((le.checkouts / le.checkoutVersuche) * 1000) / 10;
              kandidat(e, REKORD_ARTEN[4], quote, zahlDe(quote, 1) + " % (" + le.checkouts + "/" + le.checkoutVersuche + ")", g, datumIso);
            }
          }
          let n180 = 0;
          log.forEach(function (a) {
            if (!a || Number(a.leg) !== Number(lv.leg) || a.spieler !== idx || !Array.isArray(a.darts)) return;
            if (rekordSumme(a.darts) === 180) n180 += 1;
          });
          if (n180 > 0) kandidat(e, REKORD_ARTEN[3], n180, null, g, datumIso);
        });
        const haut = {};
        log.forEach(function (a) {
          if (!a || a.spieler !== idx || !Array.isArray(a.darts)) return;
          const s = rekordSumme(a.darts);
          if (s > 0) haut[s] = (haut[s] || 0) + 1;
        });
        let topSum = 0, topCount = 0;
        Object.keys(haut).forEach(function (k) {
          const c = haut[k], s = Number(k);
          if (c > topCount || (c === topCount && s > topSum)) { topCount = c; topSum = s; }
        });
        if (topCount > 0) kandidat(e, REKORD_ARTEN[6], topCount * 1000 + topSum, topCount + "× " + topSum, g, datumIso);
      });
    });
    return { version: 1, spieler: ergebnis };
  }

  function normalisiereRekorde(r) {
    const roh = r && typeof r === "object" && r.spieler && typeof r.spieler === "object" ? r.spieler : {};
    const out = { version: 1, spieler: {} };
    Object.keys(roh).forEach(function (name) {
      const s = roh[name];
      if (!s || typeof s !== "object" || !s.eintraege || typeof s.eintraege !== "object") return;
      const eintraege = {};
      REKORD_ARTEN.forEach(function (art) {
        const e = s.eintraege[art.key];
        if (!e || typeof e !== "object" || !isFinite(Number(e.wert))) return;
        const wert = Number(e.wert);
        eintraege[art.key] = {
          art: art.key, wert: wert, text: String(e.text || rekordText(art, wert)),
          datum: typeof e.datum === "string" ? e.datum : null, spielId: e.spielId || null,
          modus: typeof e.modus === "string" ? e.modus : "", deltaText: String(e.deltaText || "Erster Rekord"),
          verlauf: Array.isArray(e.verlauf) ? e.verlauf.slice(-10) : [],
          werte: Array.isArray(e.werte) ? e.werte.slice(-10) : [],
          vorher: e.vorher && typeof e.vorher === "object" ? { wert: Number(e.vorher.wert), text: String(e.vorher.text || "") } : null
        };
      });
      out.spieler[name] = { spiele: Number(s.spiele) || 0, eintraege: eintraege };
    });
    return out;
  }

  /** Liste aller Rekorde, die nach einem Spiel neu oder besser sind. */
  function rekordeNeu(vorher, nachher) {
    const alt = normalisiereRekorde(vorher);
    const neuR = normalisiereRekorde(nachher);
    const liste = [];
    Object.keys(neuR.spieler).forEach(function (name) {
      const a = alt.spieler[name] ? alt.spieler[name].eintraege : {};
      REKORD_ARTEN.forEach(function (art) {
        const n = neuR.spieler[name].eintraege[art.key];
        if (!n) return;
        const v = a[art.key];
        if (!v || (art.kleiner ? n.wert < v.wert : n.wert > v.wert)) {
          liste.push({
            spieler: name, art: art.key, titel: art.titel, einheit: art.einheit, wert: n.wert, text: n.text,
            deltaText: v ? rekordDeltaText(art, v.wert, n.wert) : "Erster Rekord", datum: n.datum, modus: n.modus, spielId: n.spielId
          });
        }
      });
    });
    return liste;
  }

  function rekordeText(rek, spieler) {
    const r = normalisiereRekorde(rek);
    const s = r.spieler[spieler];
    if (!s) return "";
    const zeilen = ["FlightBull Rekorde · " + spieler, ""];
    REKORD_ARTEN.forEach(function (art) {
      const e = s.eintraege[art.key];
      if (!e) return;
      zeilen.push(art.titel + ": " + e.text + " · " + e.deltaText + (e.datum ? " (" + String(e.datum).slice(0, 10) + ")" : ""));
    });
    return zeilen.join("\n");
  }

  /** Bestenliste pro Modus: X01/Elimination nach bestem Schnitt, sonst nach Siegen. */
  function bestenlisteModus(verlauf, modus) {
    const map = {};
    const istX01 = modus === "x01" || modus === "elimination";
    (Array.isArray(verlauf) ? verlauf : []).forEach(function (g) {
      if (!g || g.modus !== modus || g.team || g.modus === "x01-teams") return;
      (g.spieler || []).forEach(function (p) {
        if (!p || !p.name || p.bot || istBotName(p.name)) return;
        const e = map[p.name] || (map[p.name] = { name: p.name, spiele: 0, siege: 0, wert: 0, wertText: "", quote: 0 });
        e.spiele += 1;
        if (g.sieger === p.name) e.siege += 1;
        if (istX01) {
          const st = p.stats || {};
          if (st.darts > 0) {
            const avg = st.punkte * 3 / st.darts;
            if (avg > e.wert) { e.wert = avg; e.wertText = zahlDe(avg, 1) + " Ø"; }
          }
        }
      });
    });
    const zeilen = Object.keys(map).map(function (k) {
      const e = map[k];
      if (!istX01) { e.wert = e.siege; e.wertText = e.siege + (e.siege === 1 ? " Sieg" : " Siege"); }
      e.quote = e.spiele > 0 ? e.siege / e.spiele : 0;
      return e;
    });
    zeilen.sort(function (a, b) {
      if (b.wert !== a.wert) return b.wert - a.wert;
      if (b.siege !== a.siege) return b.siege - a.siege;
      if (b.spiele !== a.spiele) return b.spiele - a.spiele;
      return a.name.localeCompare(b.name, "de");
    });
    zeilen.forEach(function (e, i) { e.platz = i + 1; });
    return { modus: modus, modusName: MODUS_NAME[modus] || modus, wertLabel: istX01 ? "Bester Schnitt" : "Siege", zeilen: zeilen };
  }

  function verlaufModi(verlauf) {
    const map = {};
    (Array.isArray(verlauf) ? verlauf : []).forEach(function (g) {
      if (!g || g.team || !g.modus || g.modus === "x01-teams") return;
      map[g.modus] = (map[g.modus] || 0) + 1;
    });
    return Object.keys(map).map(function (k) { return { modus: k, name: MODUS_NAME[k] || k, anzahl: map[k] }; })
      .sort(function (a, b) { return b.anzahl - a.anzahl || a.name.localeCompare(b.name, "de"); });
  }

  /* ---------- Bot-Karten (2.4) ---------- */

  const BOT_PRO_META = {
    "Luke Littler": { spitzname: "The Nuke", land: "England" },
    "Luke Humphries": { spitzname: "Cool Hand", land: "England" },
    "Gian van Veen": { spitzname: "", land: "Niederlande" },
    "Gerwyn Price": { spitzname: "The Iceman", land: "Wales" },
    "Stephen Bunting": { spitzname: "The Bullet", land: "England" },
    "Josh Rock": { spitzname: "Rocky", land: "Nordirland" },
    "Chris Dobey": { spitzname: "Hollywood", land: "England" },
    "Gary Anderson": { spitzname: "The Flying Scotsman", land: "Schottland" },
    "Michael van Gerwen": { spitzname: "Mighty Mike", land: "Niederlande" },
    "Rob Cross": { spitzname: "Voltage", land: "England" },
    "Damon Heta": { spitzname: "The Heat", land: "Australien" },
    "Nathan Aspinall": { spitzname: "The Asp", land: "England" }
  };

  /** Rating 50–99, passt zu den festen Elo-Werten (760 → 62, 1880 → 96). */
  function botRatingAusElo(elo) {
    const e = Number(elo) || 1200;
    return Math.max(50, Math.min(99, Math.round(62 + (e - 760) * 34 / 1120)));
  }

  function botZahl(v, min, max, stellen) {
    const n = Number(v);
    const f = Math.pow(10, stellen || 0);
    return Math.max(min, Math.min(max, Math.round((isFinite(n) ? n : min) * f) / f));
  }

  function botKarteDaten(info, extra) {
    const elo = Number(info.elo) || 1200;
    const sigma = Number(info.sigma) || 17;
    const doppel = Number(info.doppel) || 1;
    const pro = !!(info.avg || info.checkoutQuote || info.rate180);
    let avg, rate180, checkoutQuote;
    if (pro) {
      avg = botZahl(info.avg, 30, 130, 1);
      rate180 = botZahl(info.rate180, 0, 2, 3);
      checkoutQuote = botZahl(info.checkoutQuote, 5, 90, 1);
    } else {
      avg = botZahl(42 + (elo - 760) * 0.043, 30, 130, 1);
      rate180 = botZahl(Math.max(0.03, (avg - 42) * 0.0072), 0, 2, 3);
      checkoutQuote = botZahl(22 + doppel * 16, 10, 80, 0);
    }
    const highestTurn = Math.max(40, Math.min(180, Math.round(avg * 1.8 / 10) * 10));
    const doppelQuote = botZahl(26 + doppel * 28, 15, 99, 0);
    const konstanz = botZahl(100 - sigma * 1.85, 25, 99, 0);
    return {
      id: info.name, name: info.name, elo: elo, rating: botRatingAusElo(elo),
      art: extra.art, artName: extra.artName, position: extra.position,
      spitzname: extra.spitzname || "", land: extra.land || "", profil: info.profil || "", quelle: info.quelle || "",
      naeherung: !!info.naeherung, naeherungHinweis: info.naeherungHinweis || "", stufeName: extra.stufeName || "",
      stats: { avg: avg, rate180: rate180, checkoutQuote: checkoutQuote, highestTurn: highestTurn, doppelQuote: doppelQuote, konstanz: konstanz },
      werte: [
        { key: "avg", label: "Average", text: zahlDe(avg, 1) },
        { key: "rate180", label: "180-Rate", text: zahlDe(rate180, 3) + " / Leg" },
        { key: "checkoutQuote", label: "Checkout-Quote", text: zahlDe(checkoutQuote, pro ? 1 : 0) + " %" },
        { key: "highestTurn", label: "Highest Turn", text: String(highestTurn) },
        { key: "doppelQuote", label: "Doppel-Quote", text: String(doppelQuote) + " %" },
        { key: "konstanz", label: "Konstanz", text: String(konstanz) }
      ]
    };
  }

  /** Alle Spielerkarten: 12 Pro-Bots, 12 Hausmarken, 3 Trainings-Bots. */
  function botKarten() {
    const out = [];
    PRO_BOTS.forEach(function (b, i) {
      const meta = BOT_PRO_META[b.name] || {};
      out.push(botKarteDaten(b, { art: "pro", artName: "Profi-Bot", position: "PROFI #" + (i + 1), spitzname: meta.spitzname || "", land: meta.land || "", stufeName: "Profi" }));
    });
    BOT_REIHE.slice().sort(function (a, b) { return b.elo - a.elo; }).forEach(function (b) {
      out.push(botKarteDaten(b, { art: "reihe", artName: "Hausmarke", position: "HAUSMARKE", land: "FlightBull-Reihe", stufeName: BOT_STUFEN[b.stufe].name }));
    });
    [3, 2, 1].forEach(function (st) {
      const s = BOT_STUFEN[st];
      out.push(botKarteDaten({ name: "Bot " + s.name, elo: s.elo, sigma: s.sigma, doppel: s.doppel, checkout: s.checkout, profil: "Trainings-Bot für alle Tage: " + s.name + "e Stärke." }, { art: "standard", artName: "Trainings-Bot", position: "TRAININGS-BOT", land: "Hausbot", stufeName: s.name }));
    });
    return out;
  }

  /** Kanonischer Kartenname: "Bot Mittel 2" → "Bot Mittel". */
  function botKartenName(name) {
    const roh = String(name || "").trim();
    const m = /^Bot (Leicht|Mittel|Stark)(?: \d+)?$/.exec(roh);
    if (m) return "Bot " + m[1];
    const info = botInfo(roh);
    return info ? info.name : null;
  }

  function normalisiereBotKarten(b) {
    const roh = b && typeof b === "object" && b.frei && typeof b.frei === "object" ? b.frei : {};
    const frei = {};
    Object.keys(roh).forEach(function (name) {
      const id = botKartenName(name);
      if (!id) return;
      const e = roh[name] || {};
      if (frei[id]) return;
      frei[id] = { datum: typeof e.datum === "string" ? e.datum : null, modus: typeof e.modus === "string" ? e.modus : "" };
    });
    return { version: 1, frei: frei };
  }

  function botKarteFrei(b, name) {
    const id = botKartenName(name);
    if (!id) return false;
    return !!normalisiereBotKarten(b).frei[id];
  }

  /** Schaltet die Karte eines Bots frei (Sieg in einem Leg gegen ihn). */
  function botKarteFreischalten(b, name, opt) {
    opt = opt || {};
    const nb = normalisiereBotKarten(b);
    const id = botKartenName(name);
    if (!id) return { daten: nb, neu: false, karte: null };
    const karte = botKarten().find(function (k) { return k.id === id; }) || null;
    if (nb.frei[id]) return { daten: nb, neu: false, karte: karte };
    nb.frei[id] = {
      datum: typeof opt.datum === "string" ? opt.datum : new Date().toISOString(),
      modus: typeof opt.modus === "string" ? opt.modus : ""
    };
    return { daten: nb, neu: true, karte: karte };
  }

  /* ---------- Live-Lobby (2.4): Quizfragen, Punkte, Rangliste ---------- */

  const LIVE_FRAGE_SEKUNDEN = 15;
  const LIVE_FRAGEN = [
    { id: "f1", typ: "checkout", text: "Du hast 64 Rest. T16 sitzt. Welches Doppel brauchst du?", optionen: ["D8", "D16", "D4", "D-Bull"], richtig: 0 },
    { id: "f2", typ: "checkout", text: "Rest 50: Welcher einzelne Dart ist der Checkout?", optionen: ["Bull (Single)", "D20", "T20", "D-Bull"], richtig: 3 },
    { id: "f3", typ: "zahl", text: "Welche Zahl ist das? T20", optionen: ["40", "60", "30", "100"], richtig: 1 },
    { id: "f4", typ: "checkout", text: "Rest 40: Welches Double checkt genau?", optionen: ["D10", "D40", "D20", "T20"], richtig: 2 },
    { id: "f5", typ: "zahl", text: "Welche Zahl ist das? D16", optionen: ["16", "32", "48", "8"], richtig: 1 },
    { id: "f6", typ: "checkout", text: "Rest 100: Welcher Checkout-Weg stimmt?", optionen: ["T20 + D10", "T19 + D20", "T20 + D20", "T20 + D-Bull"], richtig: 2 },
    { id: "f7", typ: "zahl", text: "Welche Zahl ist das? T19", optionen: ["38", "57", "76", "19"], richtig: 1 },
    { id: "f8", typ: "zahl", text: "Wie viel Punkte zählt der Innenbull (D-Bull)?", optionen: ["25", "50", "75", "100"], richtig: 1 }
  ];

  function liveFragen() {
    return LIVE_FRAGEN.map(function (f) {
      return { id: f.id, typ: f.typ, text: f.text, optionen: f.optionen.slice(), richtig: f.richtig, dauer: LIVE_FRAGE_SEKUNDEN };
    });
  }

  /** Punkte: 100 für richtig, dazu bis zu 50 Schnelligkeitsbonus. */
  function livePunkte(richtig, zeitMs, dauerMs) {
    if (!richtig) return 0;
    const dauer = Math.max(1000, Number(dauerMs) || LIVE_FRAGE_SEKUNDEN * 1000);
    const anteil = Math.max(0, Math.min(1, 1 - Math.max(0, Number(zeitMs) || 0) / dauer));
    return 100 + Math.round(50 * anteil);
  }

  function liveRangliste(spieler) {
    const liste = (Array.isArray(spieler) ? spieler : []).filter(function (p) { return p && typeof p.name === "string"; }).map(function (p, i) {
      return { name: p.name, punkte: Number(p.punkte) || 0, host: !!p.host, weg: !!p.weg, index: i };
    });
    liste.sort(function (a, b) { return b.punkte - a.punkte || a.name.localeCompare(b.name, "de") || a.index - b.index; });
    liste.forEach(function (p, i) { p.platz = i + 1; });
    return liste;
  }

  /* ---------- Jahresrückblick ---------- */

  const WRAPPED_TEXTE = {
    de: {
      labels: {
        legs: "LEGS", average: "AVERAGE", besterLeg: "BESTLEISTUNG", modus: "MEISTGESPIELTER MODUS",
        streak: "LÄNGSTE SERIE", doppel: "LIEBLINGS-DOPPEL", quote: "TREFFERQUOTE", monat: "BESTER MONAT", motto: "JAHRESMOTTO",
        chart: "DEIN JAHR IN MONATEN", vergleich: "DU GEGEN LITTLER"
      },
      einheiten: { legs: "Legs", average: "Ø 3 Darts", besterLeg: "Darts", streak: "Tage" },
      monate: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
      zahl: function (x, n) { return zahlDe(x, n); },
      zahlGanz: function (n) { return Number(n).toLocaleString("de-DE"); },
      spiele: function (n) { return n + (n === 1 ? " Spiel" : " Spiele"); },
      legsText: function (n) { return n + (n === 1 ? " Leg" : " Legs"); },
      tage: function (n) { return n + (n === 1 ? " Tag" : " Tage"); },
      besteAufnahme: function (n) { return "Beste Aufnahme: " + n; },
      getroffen: function (n) { return "getroffen"; },
      doppelText: function (t, v) { return "Doppel: " + t + " von " + v; },
      checkoutText: function (t, v) { return "Checkouts: " + t + " von " + v; },
      streakText: function (name, n) { return name + " · " + n + (n === 1 ? " Tag" : " Tage") + " in Folge"; },
      motto: {
        bullen: { text: "Die 20 gehört dir.", sub: function (r) { return r.genau180 + " 180er in " + r.spiele + (r.spiele === 1 ? " Spiel." : " Spielen."); } },
        konstant: { text: "Konstanz schlägt Glück.", sub: function (r, z) { return "Bester Leg mit Ø " + z(r.besterLeg.average, 1) + "."; } },
        streak: { text: "Dranbleiben ist dein Trick.", sub: function (r) { return r.laengsteStreak.tage + (r.laengsteStreak.tage === 1 ? " Tag" : " Tage") + " in Folge am Board."; } },
        abend: { text: "Jeder Abend ein Leg.", sub: function (r) { return r.spiele + " Spiele in " + r.jahr + "."; } },
        wohnzimmer: { text: "Das Board ist dein zweites Wohnzimmer.", sub: function (r) { return r.spiele + " Spiele in " + r.jahr + "."; } }
      }
    },
    en: {
      labels: {
        legs: "LEGS", average: "AVERAGE", besterLeg: "BEST RESULT", modus: "MOST PLAYED MODE",
        streak: "LONGEST STREAK", doppel: "FAVORITE DOUBLE", quote: "HIT RATE", monat: "BEST MONTH", motto: "YEAR MOTTO",
        chart: "YOUR YEAR BY MONTH", vergleich: "YOU VS LITTLER"
      },
      einheiten: { legs: "legs", average: "3-dart avg", besterLeg: "darts", streak: "days" },
      monate: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
      zahl: function (x, n) { return zahlDe(x, n).replace(",", "."); },
      zahlGanz: function (n) { return Number(n).toLocaleString("en-US"); },
      spiele: function (n) { return n + (n === 1 ? " game" : " games"); },
      legsText: function (n) { return n + (n === 1 ? " leg" : " legs"); },
      tage: function (n) { return n + (n === 1 ? " day" : " days"); },
      besteAufnahme: function (n) { return "Best turn: " + n; },
      getroffen: function (n) { return "hit"; },
      doppelText: function (t, v) { return "Doubles: " + t + " of " + v; },
      checkoutText: function (t, v) { return "Checkouts: " + t + " of " + v; },
      streakText: function (name, n) { return name + " · " + n + (n === 1 ? " day" : " days") + " in a row"; },
      motto: {
        bullen: { text: "The 20 is yours.", sub: function (r) { return r.genau180 + " 180s in " + r.spiele + (r.spiele === 1 ? " game." : " games."); } },
        konstant: { text: "Consistency beats luck.", sub: function (r, z) { return "Best leg at " + z(r.besterLeg.average, 1) + " avg."; } },
        streak: { text: "Showing up is your trick.", sub: function (r) { return r.laengsteStreak.tage + (r.laengsteStreak.tage === 1 ? " day" : " days") + " in a row at the board."; } },
        abend: { text: "One leg every evening.", sub: function (r) { return r.spiele + " games in " + r.jahr + "."; } },
        wohnzimmer: { text: "The board is your second living room.", sub: function (r) { return r.spiele + " games in " + r.jahr + "."; } }
      }
    }
  };

  function wrappedSprache(sprache) {
    return sprache === "en" ? "en" : "de";
  }

  function jahresMotto(r, sprache) {
    if (!r || !r.spiele) return null;
    const S = WRAPPED_TEXTE[wrappedSprache(sprache)];
    const T = S.motto;
    const legs = r.legs || 0, h = r.genau180 || 0;
    let m = T.wohnzimmer;
    if (h >= 12 || (legs >= 4 && h / legs >= 0.6)) m = T.bullen;
    else if (r.besterLeg && r.besterLeg.average >= 65) m = T.konstant;
    else if (r.laengsteStreak && r.laengsteStreak.tage >= 5) m = T.streak;
    else if (r.spiele >= 15) m = T.abend;
    return { text: m.text, sub: m.sub(r, S.zahl) };
  }

  /** Bis zu 9 große Folien für den Jahresrückblick, mit Pro bis zu 12 inklusive Charts und Littler-Vergleich. */
  function wrappedFolien(r, sprache, opt) {
    if (!r || r.leer) return [];
    const sp = wrappedSprache(sprache);
    const T = WRAPPED_TEXTE[sp];
    const istPro = !!(opt && opt.pro);
    const basis = [];
    const folien = basis;
    if (r.legs > 0) folien.push({
      key: "legs", label: T.labels.legs, wert: String(r.legs), einheit: T.einheiten.legs,
      text: T.spiele(r.spiele) + " · " + T.zahlGanz(r.darts) + (sp === "en" ? " darts · " : " Darts · ") + T.zahlGanz(r.genau180) + (sp === "en" ? " 180s" : " 180er")
    });
    if (r.average != null) folien.push({
      key: "average", label: T.labels.average, wert: T.zahl(r.average, 1), einheit: T.einheiten.average,
      text: r.besteAufnahme > 0 ? T.besteAufnahme(r.besteAufnahme) : T.spiele(r.spiele)
    });
    if (r.besterLeg) folien.push({
      key: "besterLeg", label: T.labels.besterLeg, wert: String(r.besterLeg.darts), einheit: T.einheiten.besterLeg,
      text: (r.besterLeg.spieler || "") + " · Ø " + T.zahl(r.besterLeg.average || 0, 1) + " · " + (MODUS_NAME[r.besterLeg.modus] || r.besterLeg.modus || "")
    });
    if (r.meistgespielterModus) folien.push({
      key: "meistgespielterModus", label: T.labels.modus, wert: r.meistgespielterModus.name, einheit: "",
      text: T.spiele(r.meistgespielterModus.spiele)
    });
    if (r.laengsteStreak) folien.push({
      key: "laengsteStreak", label: T.labels.streak, wert: String(r.laengsteStreak.tage), einheit: T.einheiten.streak,
      text: T.streakText(r.laengsteStreak.name, r.laengsteStreak.tage)
    });
    if (r.lieblingsdoppel) folien.push({
      key: "lieblingsdoppel", label: T.labels.doppel, wert: r.lieblingsdoppel.label, einheit: "",
      text: sp === "en" ? T.getroffen(r.lieblingsdoppel.anzahl) + " " + r.lieblingsdoppel.anzahl + "×" : r.lieblingsdoppel.anzahl + "× " + T.getroffen(r.lieblingsdoppel.anzahl)
    });
    if (r.trefferquote) folien.push({
      key: "trefferquote", label: T.labels.quote, wert: r.trefferquote.prozent + " %", einheit: "",
      text: r.trefferquote.art === "doppel" ? T.doppelText(r.trefferquote.treffer, r.trefferquote.versuche) : T.checkoutText(r.trefferquote.treffer, r.trefferquote.versuche)
    });
    if (r.besterMonat) folien.push({
      key: "besterMonat", label: T.labels.monat, wert: T.monate[r.besterMonat.monat] || r.besterMonat.name, einheit: "",
      text: T.spiele(r.besterMonat.spiele) + " · " + T.legsText(r.besterMonat.legs)
    });
    if (istPro) {
      const proFolien = [];
      const monate = (r.monate || []).filter(function (m) { return m && (m.spiele > 0 || m.average != null); });
      if (monate.length) {
        proFolien.push({
          key: "chart", label: T.labels.chart, wert: "", einheit: "", chart: monate,
          text: sp === "en" ? "Monthly average and games across " + r.jahr : "Monats-Average und Spiele über " + r.jahr
        });
      }
      const v = opt && opt.vergleich;
      if (v && v.verfuegbar) {
        proFolien.push({ key: "vergleich", label: T.labels.vergleich, wert: "", einheit: "", vergleich: v.werte, text: v.hinweis || "" });
      }
      proFolien.forEach(function (f) { basis.push(f); });
    }
    const motto = jahresMotto(r, sp);
    if (motto) basis.push({ key: "motto", label: T.labels.motto, wert: motto.text, einheit: "", text: motto.sub || "", motto: true });
    return basis.slice(0, istPro ? 12 : 9);
  }

  function jahresrueckblick(verlauf, aktivitaet, jahr) {
    const j = Number(jahr) || new Date().getFullYear();
    const spiele = (Array.isArray(verlauf) ? verlauf : []).filter(function (g) {
      if (!g || typeof g !== "object") return false;
      const d = new Date(g.beendet || g.gestartet || 0);
      return !isNaN(d.getTime()) && d.getFullYear() === j;
    });
    let darts = 0, legs = 0, genau180 = 0, aufnahmen = 0;
    let x01Darts = 0, x01Punkte = 0, besteAufnahme = 0;
    let doppelVersuche = 0, doppelTreffer = 0, checkoutVersuche = 0, checkouts = 0;
    const zahlCount = {};
    const doppelCount = {};
    const botCount = {};
    const spieler180 = {};
    const modusCount = {};
    const monatWerte = {};
    let besterLeg = null;
    spiele.forEach(function (g) {
      const namen = (g.spieler || []).map(function (p) { return p && p.name; }).filter(Boolean);
      const bots = namen.filter(function (n) { return istBotName(n) || (g.spieler || []).some(function (p) { return p && p.name === n && p.bot; }); });
      const menschen = namen.filter(function (n) { return bots.indexOf(n) < 0; });
      if (bots.length && menschen.length) bots.forEach(function (b) { botCount[b] = (botCount[b] || 0) + 1; });
      if (g.modus) modusCount[g.modus] = (modusCount[g.modus] || 0) + 1;
      const istX01 = g.modus === "x01" || g.modus === "elimination";
      const legListe = Array.isArray(g.legVerlauf) ? g.legVerlauf : [];
      const legsImSpiel = legListe.length > 0 ? legListe.length : Math.max(0, ...(g.spieler || []).map(function (p) { return (p && p.legs) || 0; }));
      legs += legsImSpiel;
      const dEnde = new Date(g.beendet || g.gestartet || 0);
      if (!isNaN(dEnde.getTime())) {
        const m = dEnde.getMonth();
        const mw = monatWerte[m] || (monatWerte[m] = { monat: m, spiele: 0, legs: 0, darts: 0, punkte: 0 });
        mw.spiele += 1; mw.legs += legsImSpiel;
      }
      (g.spieler || []).forEach(function (p) {
        if (!p || p.bot || istBotName(p.name)) return;
        const st = p.stats || {};
        darts += st.darts || 0;
        aufnahmen += st.aufnahmen || 0;
        genau180 += st.genau180 || 0;
        spieler180[p.name] = (spieler180[p.name] || 0) + (st.genau180 || 0);
        if (istX01) {
          x01Darts += st.darts || 0;
          x01Punkte += st.punkte || 0;
          besteAufnahme = Math.max(besteAufnahme, st.beste || 0);
          checkoutVersuche += st.checkoutVersuche || 0;
          checkouts += st.checkouts || 0;
          if (!isNaN(dEnde.getTime())) {
            const mw = monatWerte[dEnde.getMonth()];
            if (mw) { mw.darts += st.darts || 0; mw.punkte += st.punkte || 0; }
          }
        }
      });
      const analyse = spielAnalyse(g);
      (g.spieler || []).forEach(function (p) {
        if (!p || p.bot || istBotName(p.name)) return;
        const a = analyse && analyse.spieler ? analyse.spieler[p.name] : null;
        if (!a || !Array.isArray(a.doppelProZiel)) return;
        a.doppelProZiel.forEach(function (d) {
          doppelVersuche += d.versuche || 0;
          doppelTreffer += d.treffer || 0;
        });
      });
      legListe.forEach(function (lv) {
        (lv.spieler || []).forEach(function (sp) {
          if (!sp || !sp.name || istBotName(sp.name) || !(sp.darts > 0)) return;
          const avg = Number(sp.average) || 0;
          if (!besterLeg || avg > besterLeg.average || (avg === besterLeg.average && sp.darts < besterLeg.darts)) {
            besterLeg = { spieler: sp.name, modus: g.modus, darts: sp.darts, average: avg, datum: g.beendet || g.gestartet || null };
          }
        });
      });
      (g.aufnahmenLog || []).forEach(function (a) {
        (a && Array.isArray(a.darts) ? a.darts : []).forEach(function (d) {
          if (!d || d.daneben) return;
          const seg = Number(d.segment) || 0;
          if (seg >= 1 && seg <= 20 || seg === 25) zahlCount[String(seg)] = (zahlCount[String(seg)] || 0) + 1;
          if (Number(d.mult) === 2) {
            const key = seg === 25 ? "D-Bull" : "D" + seg;
            doppelCount[key] = (doppelCount[key] || 0) + 1;
          }
        });
      });
    });
    function top(obj) {
      let bestKey = null, bestWert = 0;
      Object.keys(obj).forEach(function (k) { if (obj[k] > bestWert) { bestWert = obj[k]; bestKey = k; } });
      return bestKey == null ? null : { key: bestKey, wert: bestWert };
    }
    const zahlTop = top(zahlCount);
    const doppelTop = top(doppelCount);
    const botTop = top(botCount);
    const a180Top = top(spieler180);
    const modusTop = top(modusCount);
    const a = normalisiereAktivitaet(aktivitaet);
    let laengste = null;
    Object.keys(a).forEach(function (name) {
      const s = streakBerechnen(a, name, j + "-12-31");
      if (!laengste || s.best > laengste.tage) laengste = { name: name, tage: s.best };
    });
    let monatTop = null;
    Object.keys(monatWerte).forEach(function (k) {
      const mw = monatWerte[k];
      const avg = mw.darts > 0 ? (mw.punkte * 3) / mw.darts : -1;
      const alt = monatTop ? (monatTop.darts > 0 ? (monatTop.punkte * 3) / monatTop.darts : -1) : -2;
      if (!monatTop || mw.legs > monatTop.legs || (mw.legs === monatTop.legs && (mw.spiele > monatTop.spiele || (mw.spiele === monatTop.spiele && (avg > alt || (avg === alt && mw.monat < monatTop.monat)))))) {
        monatTop = mw;
      }
    });
    const average = x01Darts > 0 ? Math.round((x01Punkte * 3 / x01Darts) * 10) / 10 : null;
    const quoteVersuche = doppelVersuche > 0 ? doppelVersuche : checkoutVersuche;
    const quoteTreffer = doppelVersuche > 0 ? doppelTreffer : checkouts;
    const trefferquote = quoteVersuche > 0
      ? { prozent: Math.round(quoteTreffer / quoteVersuche * 100), treffer: quoteTreffer, versuche: quoteVersuche, art: doppelVersuche > 0 ? "doppel" : "checkout" }
      : null;
    const besterMonat = monatTop
      ? { monat: monatTop.monat, name: WRAPPED_TEXTE.de.monate[monatTop.monat], spiele: monatTop.spiele, legs: monatTop.legs }
      : null;
    const monate = [];
    for (let mi = 0; mi < 12; mi++) {
      const mw = monatWerte[mi];
      monate.push({
        monat: mi, name: WRAPPED_TEXTE.de.monate[mi],
        spiele: mw ? mw.spiele : 0, legs: mw ? mw.legs : 0, darts: mw ? mw.darts : 0,
        average: mw && mw.darts > 0 ? Math.round((mw.punkte * 3 / mw.darts) * 10) / 10 : null
      });
    }
    const r = {
      jahr: j, spiele: spiele.length, darts: darts, legs: legs, genau180: genau180, aufnahmen: aufnahmen,
      average: average, besteAufnahme: besteAufnahme,
      monate: monate,
      trefferquote: trefferquote,
      besterMonat: besterMonat,
      besterLeg: besterLeg,
      haeufigsteZahl: zahlTop ? { zahl: Number(zahlTop.key), label: Number(zahlTop.key) === 25 ? "Bull" : zahlTop.key, anzahl: zahlTop.wert } : null,
      meiste180: a180Top ? { name: a180Top.key, anzahl: a180Top.wert } : null,
      lieblingsdoppel: doppelTop ? { label: doppelTop.key, anzahl: doppelTop.wert } : null,
      lieblingsBot: botTop ? { bot: botTop.key, spiele: botTop.wert } : null,
      laengsteStreak: laengste && laengste.tage > 0 ? laengste : null,
      meistgespielterModus: modusTop ? { modus: modusTop.key, name: MODUS_NAME[modusTop.key] || modusTop.key, spiele: modusTop.wert } : null,
      motto: null,
      leer: spiele.length === 0
    };
    r.motto = r.spiele > 0 ? jahresMotto(r, "de") : null;
    return r;
  }

  function jahresrueckblickText(r, sprache) {
    if (!r) return "";
    const sp = wrappedSprache(sprache);
    const T = WRAPPED_TEXTE[sp];
    const zeilen = [sp === "en" ? "FlightBull Wrapped " + r.jahr : "FlightBull Jahresrückblick " + r.jahr, ""];
    zeilen.push(sp === "en"
      ? r.spiele + " games · " + r.darts + " darts · " + r.legs + " legs · " + r.genau180 + " 180s"
      : r.spiele + " Spiele · " + r.darts + " Darts · " + r.legs + " Legs · " + r.genau180 + " 180er");
    if (r.average != null) zeilen.push((sp === "en" ? "Average: " : "Average: Ø ") + T.zahl(r.average, 1));
    if (r.besterLeg) zeilen.push((sp === "en" ? "Best leg: " : "Bester Leg: ") + r.besterLeg.spieler + " · " + r.besterLeg.darts + (sp === "en" ? " darts · avg " : " Darts · Ø ") + T.zahl(r.besterLeg.average, 1));
    if (r.haeufigsteZahl) zeilen.push((sp === "en" ? "Most hit number: " : "Häufigste Zahl: ") + r.haeufigsteZahl.label + " (" + r.haeufigsteZahl.anzahl + "×)");
    if (r.meiste180) zeilen.push((sp === "en" ? "Most 180s: " : "Meiste 180er: ") + r.meiste180.name + " (" + r.meiste180.anzahl + ")");
    if (r.lieblingsdoppel) zeilen.push((sp === "en" ? "Favorite double: " : "Lieblingsdoppel: ") + r.lieblingsdoppel.label + " (" + r.lieblingsdoppel.anzahl + "×)");
    if (r.lieblingsBot) zeilen.push((sp === "en" ? "Most games against: " : "Meiste Spiele gegen: ") + r.lieblingsBot.bot + " (" + r.lieblingsBot.spiele + ")");
    if (r.laengsteStreak) zeilen.push((sp === "en" ? "Longest streak: " : "Längste Streak: ") + r.laengsteStreak.name + " · " + T.tage(r.laengsteStreak.tage));
    if (r.meistgespielterModus) zeilen.push((sp === "en" ? "Most played mode: " : "Meistgespielter Modus: ") + r.meistgespielterModus.name + " (" + T.spiele(r.meistgespielterModus.spiele) + ")");
    if (r.trefferquote) zeilen.push((sp === "en" ? "Hit rate: " : "Trefferquote: ") + r.trefferquote.prozent + " % (" + (r.trefferquote.art === "doppel" ? T.doppelText(r.trefferquote.treffer, r.trefferquote.versuche) : T.checkoutText(r.trefferquote.treffer, r.trefferquote.versuche)) + ")");
    if (r.besterMonat) zeilen.push((sp === "en" ? "Best month: " : "Bester Monat: ") + T.monate[r.besterMonat.monat] + " (" + T.spiele(r.besterMonat.spiele) + ")");
    const motto = jahresMotto(r, sp);
    if (motto) zeilen.push((sp === "en" ? "Year motto: " : "Jahresmotto: ") + motto.text);
    return zeilen.join("\n");
  }

  /* ---------- Runde 2.6: Trainingsplan, persönlicher Checkout, Head-to-Head, Backup, QR ---------- */

  function fbZahlText(wert, stellen) {
    const x = Number(wert);
    if (!Number.isFinite(x)) return "–";
    return x.toFixed(stellen == null ? 1 : stellen).replace(".", ",");
  }

  function trainingsplan(verlauf, opt) {
    opt = opt || {};
    const spieler = opt.spieler || "";
    const stats = erweiterteStatistik(verlauf, { spieler: spieler });
    const items = [];
    const doppel = (stats.doppelProZiel || []).filter(function (d) { return d.versuche >= 1 && d.quote != null; })
      .slice().sort(function (a, b) { return a.quote - b.quote || b.versuche - a.versuche || a.ziel - b.ziel; });
    if (doppel.length && doppel[0].quote < 50) {
      const schwach = doppel.slice(0, 3);
      const versuche = schwach.reduce(function (s, d) { return s + d.versuche; }, 0);
      const treffer = schwach.reduce(function (s, d) { return s + d.treffer; }, 0);
      const quote = versuche > 0 ? (treffer / versuche) * 100 : 0;
      const labels = schwach.map(function (d) { return d.label; });
      items.push({
        id: "doppel", art: "doppel", label: "DOPPEL",
        titel: "Schwache Doppel: " + labels.join(" · "),
        grund: labels.join(", ") + " treffen bei dir am seltensten – zusammen " + treffer + " von " + versuche + " (" + fbZahlText(quote) + " %).",
        uebung: "Doppel-Training: D1 bis D20 der Reihe nach, am Ende D-Bull. Nur Doppel zählen – nimm dir besonders " + labels.slice(0, 2).join(" und ") + " vor.",
        modus: "clock-doppel", modusName: "Doppel-Training",
        ziele: labels,
        werte: { treffer: treffer, versuche: versuche, quote: quote }
      });
    }
    const zahlen = stats.detailliert
      ? (stats.zahlen || []).filter(function (z) { return z.darts > 0 && z.zahl >= 1 && z.zahl <= 25; })
        .slice().sort(function (a, b) { return a.quote - b.quote || b.darts - a.darts || a.zahl - b.zahl; })
      : [];
    if (zahlen.length && zahlen[0].darts >= 10) {
      const schwach = zahlen.slice(0, 2);
      const namen = schwach.map(function (z) { return z.label; });
      const teile = schwach.map(function (z) { return z.label + " (" + z.treffer + " Treffer in " + z.darts + " Würfen)"; });
      items.push({
        id: "zahlen", art: "zahlen", label: "ZAHLEN",
        titel: "Schwache Zahlen: " + namen.join(" und "),
        grund: teile.join(", ") + " – diese Zahlen triffst du am seltensten.",
        uebung: "Around the Clock: 1 bis 20 der Reihe nach, am Ende Bull. Triff jede Zahl – oder wirf 20 Darts gezielt auf die " + schwach[0].label + ".",
        modus: "clock", modusName: "Around the Clock",
        ziele: namen,
        werte: { zahl: schwach[0].zahl, quote: schwach[0].quote }
      });
    }
    if (stats.checkoutVersuche >= 3 && stats.checkoutQuote != null && stats.checkoutQuote < 20) {
      items.push({
        id: "checkout", art: "checkout", label: "CHECKOUT",
        titel: "Checkout-Quote: " + fbZahlText(stats.checkoutQuote) + " %",
        grund: "Du hast " + stats.checkouts + " von " + stats.checkoutVersuche + " Finishes getroffen. Unter 20 % kostet das Legs.",
        uebung: "Catch 40: Checkouts 61 bis 100 mit Double-Out und höchstens 6 Darts. Erst das Ziel sauber stellen, dann das Doppel konzentriert treffen.",
        modus: "catch40", modusName: "Catch 40",
        ziele: ["D16", "D20"],
        werte: { checkouts: stats.checkouts, versuche: stats.checkoutVersuche, quote: stats.checkoutQuote }
      });
    }
    if (stats.spiele >= 2 && stats.average != null && stats.average < 60) {
      items.push({
        id: "average", art: "average", label: "PUNKTE",
        titel: "3-Dart-Average: " + fbZahlText(stats.average),
        grund: "Dein Schnitt liegt bei " + fbZahlText(stats.average) + " aus " + stats.spiele + " Spielen. Mehr Konstanz bringt dich bei jedem Finish näher an die Doppel.",
        uebung: "121: 10 Versuche mit je 9 Darts auf ein Doppel. Jedes Mal stehen bleiben, wenn du nicht checkst – so trainierst du Druck und Punktspiel.",
        modus: "training121", modusName: "121",
        ziele: [],
        werte: { average: stats.average, spiele: stats.spiele }
      });
    }
    if (!items.length) {
      [
        { id: "doppel", art: "doppel", label: "DOPPEL", titel: "Doppel-Training", grund: "Noch keine Doppel-Daten. D1 bis D20 der Reihe nach – so entsteht deine persönliche Doppel-Quote.", uebung: "Doppel-Training: D1 bis D20 der Reihe nach, am Ende D-Bull. Nur Doppel zählen.", modus: "clock-doppel", modusName: "Doppel-Training", ziele: [], werte: {} },
        { id: "zahlen", art: "zahlen", label: "ZAHLEN", titel: "Around the Clock", grund: "Noch keine Wurf-Daten. Trainiere alle Zahlen von 1 bis 20 und den Bull.", uebung: "Around the Clock: 1 bis 20 der Reihe nach, am Ende Bull.", modus: "clock", modusName: "Around the Clock", ziele: [], werte: {} },
        { id: "checkout", art: "checkout", label: "CHECKOUT", titel: "Catch 40", grund: "Noch keine Checkout-Daten. Trainiere Finishes von 61 bis 100.", uebung: "Catch 40: Checkouts 61 bis 100 mit Double-Out und höchstens 6 Darts.", modus: "catch40", modusName: "Catch 40", ziele: [], werte: {} }
      ].forEach(function (it) { items.push(it); });
    }
    return {
      woche: isoWoche(opt.jetzt ? new Date(opt.jetzt) : new Date()),
      spieler: spieler, datenbasis: stats.spiele, items: items, anzahl: items.length
    };
  }

  function normalisiereTrainingsplan(t) {
    const roh = t && typeof t === "object" && !Array.isArray(t) ? t : {};
    const erledigt = {};
    if (roh.erledigt && typeof roh.erledigt === "object" && !Array.isArray(roh.erledigt)) {
      Object.keys(roh.erledigt).forEach(function (k) {
        if (typeof roh.erledigt[k] === "string") erledigt[k] = roh.erledigt[k];
        else if (roh.erledigt[k] === true) erledigt[k] = "";
      });
    }
    return { woche: typeof roh.woche === "string" ? roh.woche : "", erledigt: erledigt };
  }

  function trainingsplanFortschritt(plan, fortschrittRoh) {
    const f = normalisiereTrainingsplan(fortschrittRoh);
    const aktuell = !!plan && f.woche === plan.woche;
    const erledigt = {};
    ((plan && plan.items) || []).forEach(function (it) {
      if (aktuell && f.erledigt[it.id]) erledigt[it.id] = f.erledigt[it.id];
    });
    const anzahl = ((plan && plan.items) || []).length;
    const fertig = Object.keys(erledigt).length;
    return { woche: plan ? plan.woche : "", erledigt: erledigt, anzahl: anzahl, fertig: fertig, prozent: anzahl ? Math.round((fertig / anzahl) * 100) : 0 };
  }

  function trainingsplanSetzeErledigt(plan, fortschrittRoh, id, an, datumText) {
    if (!plan) return normalisiereTrainingsplan(fortschrittRoh);
    const f = normalisiereTrainingsplan(fortschrittRoh);
    const erledigt = f.woche === plan.woche ? f.erledigt : {};
    if (!(plan.items || []).some(function (it) { return it.id === id; })) return { woche: plan.woche, erledigt: erledigt };
    if (an) erledigt[id] = datumText || new Date().toISOString();
    else delete erledigt[id];
    return { woche: plan.woche, erledigt: erledigt };
  }

  function trainingsplanModusPasst(item, spiel) {
    if (!item || !spiel || spiel.sieger == null) return false;
    const e = spiel.einstellungen || {};
    if (item.modus === "clock-doppel") return spiel.modus === "clock" && !!e.nurDoppel;
    if (item.modus === "clock") return spiel.modus === "clock" && !e.nurDoppel;
    return spiel.modus === item.modus;
  }

  function trainingsplanNachSpiel(plan, fortschrittRoh, spiel, datumText) {
    if (!plan) return normalisiereTrainingsplan(fortschrittRoh);
    let f = normalisiereTrainingsplan(fortschrittRoh);
    if (f.woche !== plan.woche) f = { woche: plan.woche, erledigt: {} };
    (plan.items || []).forEach(function (it) {
      if (!f.erledigt[it.id] && trainingsplanModusPasst(it, spiel)) f.erledigt[it.id] = datumText || new Date().toISOString();
    });
    return f;
  }

  /* Checkout-Vorschlag nach persönlichen Doppel-Quoten (leicht geglättet, damit 1 Treffer nicht alles kippt). */
  function checkoutPersoenlich(rest, doubleOut, doppelStats, maxDarts) {
    const routen = checkoutWege(rest, maxDarts == null ? 3 : maxDarts, doubleOut);
    if (!routen.length) return null;
    if (!Array.isArray(doppelStats) || !doppelStats.length) return routen[0];
    const karte = {};
    doppelStats.forEach(function (d) {
      if (!d || d.ziel == null || !(d.versuche > 0)) return;
      karte[String(d.ziel)] = { treffer: Number(d.treffer) || 0, versuche: Number(d.versuche) || 0 };
    });
    if (!Object.keys(karte).length) return routen[0];
    const PRIOR_GEWICHT = 3, PRIOR_QUOTE = 0.25;
    function quoteFuer(ziel) {
      const d = karte[String(ziel)];
      if (!d) return PRIOR_QUOTE;
      return (d.treffer + PRIOR_QUOTE * PRIOR_GEWICHT) / (d.versuche + PRIOR_GEWICHT);
    }
    const kopie = routen.slice();
    kopie.sort(function (a, b) {
      if (a.length !== b.length) return a.length - b.length;
      const za = a[a.length - 1].segment, zb = b[b.length - 1].segment;
      const qa = quoteFuer(za), qb = quoteFuer(zb);
      if (Math.abs(qa - qb) > 1e-9) return qb - qa;
      const ha = karte[String(za)] ? 1 : 0, hb = karte[String(zb)] ? 1 : 0;
      if (ha !== hb) return hb - ha;
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        const ra = startRang(a[i]), rb = startRang(b[i]);
        if (ra !== rb) return ra - rb;
      }
      return doppelRang(za) - doppelRang(zb);
    });
    return kopie[0];
  }

  function checkoutDoppelInfo(weg, doppelStats) {
    if (!weg || !weg.length || !Array.isArray(doppelStats)) return null;
    const ziel = weg[weg.length - 1].segment;
    const d = doppelStats.find(function (x) { return x && Number(x.ziel) === Number(ziel) && x.versuche > 0; });
    if (!d) return null;
    return {
      ziel: ziel, label: weg[weg.length - 1].label, treffer: d.treffer, versuche: d.versuche,
      quote: d.quote != null ? d.quote : (d.treffer / d.versuche) * 100
    };
  }

  /* Head-to-Head: direkte Bilanz aus 1-gegen-1-Spielen. */
  function headToHead(verlauf, spieler, gegner) {
    const a = String(spieler || ""), b = String(gegner || "");
    const ergebnis = {
      spieler: a, gegner: b, spiele: 0, siege: 0, niederlagen: 0, quote: null,
      legs: 0, legsGegner: 0, average: null, gegnerAverage: null, darts: 0, dartsGegner: 0,
      besteLegs: { spieler: null, gegner: null }, letzte: [], modi: []
    };
    if (!a || !b || a === b) return ergebnis;
    const liste = Array.isArray(verlauf) ? verlauf : [];
    const agg = { spiele: 0, siege: 0, niederlagen: 0, legs: 0, legsGegner: 0, punkte: 0, punkteG: 0, darts: 0, dartsG: 0 };
    const beste = { spieler: null, gegner: null };
    const letzte = [];
    const modiMap = {};
    function legUpdate(wen, leg) {
      if (!leg || !(leg.darts > 0)) return;
      const avg = leg.average != null && Number.isFinite(Number(leg.average)) ? Number(leg.average) : (Number(leg.punkte || 0) * 3) / leg.darts;
      const eintrag = { leg: leg.leg != null ? leg.leg : null, darts: leg.darts, punkte: leg.punkte || 0, average: Math.round(avg * 100) / 100, datum: leg.datum || null };
      if (!beste[wen] || eintrag.average > beste[wen].average) beste[wen] = eintrag;
    }
    liste.forEach(function (g) {
      if (!g || g.modus === "x01-teams") return;
      const namen = (g.spieler || []).map(function (p) { return p && p.name; }).filter(Boolean);
      if (namen.length !== 2 || namen.indexOf(a) < 0 || namen.indexOf(b) < 0) return;
      agg.spiele += 1;
      const sieg = g.sieger === a;
      if (sieg) agg.siege += 1;
      else if (g.sieger === b) agg.niederlagen += 1;
      const modus = g.modus || "x01";
      modiMap[modus] = (modiMap[modus] || 0) + 1;
      const pa = (g.spieler || []).find(function (p) { return p && p.name === a; }) || {};
      const pb = (g.spieler || []).find(function (p) { return p && p.name === b; }) || {};
      const la = Number(pa.legs) || 0, lb = Number(pb.legs) || 0;
      agg.legs += la; agg.legsGegner += lb;
      const istX01 = g.modus === "x01" || g.modus === "elimination";
      if (istX01) {
        const sa = pa.stats || {}, sb = pb.stats || {};
        agg.darts += Number(sa.darts) || 0; agg.punkte += Number(sa.punkte) || 0;
        agg.dartsG += Number(sb.darts) || 0; agg.punkteG += Number(sb.punkte) || 0;
        (g.legVerlauf || []).forEach(function (lv) {
          (lv.spieler || []).forEach(function (x) {
            if (!x) return;
            if (x.name === a) legUpdate("spieler", { leg: lv.leg, datum: g.beendet || null, darts: x.darts, punkte: x.punkte, average: x.average });
            else if (x.name === b) legUpdate("gegner", { leg: lv.leg, datum: g.beendet || null, darts: x.darts, punkte: x.punkte, average: x.average });
          });
        });
      }
      letzte.push({
        id: g.id, datum: g.beendet || g.gestartet || null, modus: modus, modusName: modusName(g),
        sieg: sieg, sieger: g.sieger || null, legs: [la, lb]
      });
    });
    if (agg.spiele > 0) {
      ergebnis.spiele = agg.spiele;
      ergebnis.siege = agg.siege;
      ergebnis.niederlagen = agg.niederlagen;
      ergebnis.quote = Math.round((agg.siege / agg.spiele) * 1000) / 10;
      ergebnis.legs = agg.legs; ergebnis.legsGegner = agg.legsGegner;
      ergebnis.darts = agg.darts; ergebnis.dartsGegner = agg.dartsG;
      ergebnis.average = agg.darts > 0 ? (agg.punkte * 3) / agg.darts : null;
      ergebnis.gegnerAverage = agg.dartsG > 0 ? (agg.punkteG * 3) / agg.dartsG : null;
      ergebnis.besteLegs = beste;
      ergebnis.letzte = letzte.slice().sort(function (x, y) { return (Date.parse(y.datum) || 0) - (Date.parse(x.datum) || 0); }).slice(0, 5);
      ergebnis.modi = Object.keys(modiMap).map(function (m) { return { modus: m, name: MODUS_NAME[m] || m, spiele: modiMap[m] }; })
        .sort(function (x, y) { return y.spiele - x.spiele || x.modus.localeCompare(y.modus); });
    }
    return ergebnis;
  }

  function headToHeadGegner(verlauf, spieler) {
    const a = String(spieler || "");
    const map = {};
    (Array.isArray(verlauf) ? verlauf : []).forEach(function (g) {
      if (!g || g.modus === "x01-teams") return;
      const namen = (g.spieler || []).map(function (p) { return p && p.name; }).filter(Boolean);
      if (namen.length !== 2 || namen.indexOf(a) < 0) return;
      const b = namen[0] === a ? namen[1] : namen[0];
      if (!b || b === a) return;
      if (!map[b]) {
        const gp = (g.spieler || []).find(function (p) { return p && p.name === b; });
        map[b] = { name: b, spiele: 0, siege: 0, niederlagen: 0, bot: !!(gp && gp.bot) || istBotName(b) };
      }
      map[b].spiele += 1;
      if (g.sieger === a) map[b].siege += 1;
      else if (g.sieger === b) map[b].niederlagen += 1;
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (x, y) {
      if (x.bot !== y.bot) return x.bot ? 1 : -1;
      return y.spiele - x.spiele || x.name.localeCompare(y.name, "de");
    });
  }

  /* ---------- Pro-Vergleich: Du gegen Luke Littler ---------- */

  function duGegenLittler(verlauf, spieler, opt) {
    const littler = PRO_BOTS.find(function (b) { return b.name === PRO_FREIER_BOT; }) || PRO_BOTS[0];
    const name = String(spieler || "");
    const st = erweiterteStatistik(verlauf, { spieler: name, jetzt: opt && opt.jetzt });
    const verfuegbar = !!(name && st && st.verfuegbar && st.spiele > 0);
    let legsGesamt = 0;
    if (verfuegbar) {
      (Array.isArray(verlauf) ? verlauf : []).forEach(function (g) {
        if (!g || (g.modus !== "x01" && g.modus !== "elimination")) return;
        if (!(g.spieler || []).some(function (p) { return p && p.name === name; })) return;
        const ll = Array.isArray(g.legVerlauf) ? g.legVerlauf.length : 0;
        legsGesamt += ll || Math.max(0, ...(g.spieler || []).map(function (p) { return (p && p.legs) || 0; }));
      });
    }
    function runde(v, n) {
      if (v == null || !isFinite(Number(v))) return null;
      const f = Math.pow(10, n);
      return Math.round(Number(v) * f) / f;
    }
    const duAvg = verfuegbar ? st.average : null;
    const duCheckout = verfuegbar ? st.checkoutQuote : null;
    const du180 = verfuegbar && legsGesamt > 0 ? st.genau180 / legsGesamt : null;
    const duBeste = verfuegbar ? st.beste3Darts : null;
    return {
      spieler: name, gegner: littler.name, quelle: littler.quelle || "", hinweis: PRO_BOT_HINWEIS,
      verfuegbar: verfuegbar, spiele: verfuegbar ? st.spiele : 0,
      werte: [
        { key: "average", label: "3-Dart-Average", du: runde(duAvg, 1), littler: littler.avg, einheit: "", besser: duAvg != null ? duAvg >= littler.avg : null },
        { key: "checkout", label: "Checkout-Quote", du: runde(duCheckout, 1), littler: littler.checkoutQuote, einheit: "%", besser: duCheckout != null ? duCheckout >= littler.checkoutQuote : null },
        { key: "rate180", label: "180er pro Leg", du: runde(du180, 3), littler: littler.rate180, einheit: "", besser: du180 != null ? du180 >= littler.rate180 : null },
        { key: "beste", label: "Beste Aufnahme", du: duBeste || null, littler: 180, einheit: "", besser: duBeste != null ? duBeste >= 180 : null }
      ]
    };
  }

  /* ---------- Export als CSV und PDF (ohne Abhängigkeiten) ---------- */

  function pdfAscii(text) {
    const karte = { "ä": "ae", "ö": "oe", "ü": "ue", "Ä": "Ae", "Ö": "Oe", "Ü": "Ue", "ß": "ss", "–": "-", "—": "-", "·": "-", "→": "->", "≈": "~", "…": "...", "„": '"', "“": '"', "”": '"', "’": "'", "‘": "'", "€": "EUR" };
    return String(text == null ? "" : text).replace(/[äöüÄÖÜß–—·→≈…„“”’‘€]/g, function (c) { return karte[c]; }).replace(/[^\x20-\x7E\n]/g, "?");
  }

  function pdfEscape(text) {
    return pdfAscii(text).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  }

  function exportCsv(verlauf, opt) {
    opt = opt || {};
    const spielerFilter = opt.spieler || "";
    function feld(v) {
      const s = String(v == null ? "" : v);
      return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }
    function zahl(v, n) {
      return v == null || !isFinite(Number(v)) ? "" : Number(v).toFixed(n).replace(".", ",");
    }
    const zeilen = [["Datum", "Modus", "Spieler", "Gegner", "Ergebnis", "Legs", "3-Dart-Average", "Checkout-Quote", "180er"].join(";")];
    (Array.isArray(verlauf) ? verlauf : []).slice().sort(function (a, b) {
      return (Date.parse((b && (b.beendet || b.gestartet)) || 0) || 0) - (Date.parse((a && (a.beendet || a.gestartet)) || 0) || 0);
    }).forEach(function (g) {
      if (!g || !Array.isArray(g.spieler)) return;
      const datum = String(g.beendet || g.gestartet || "").slice(0, 10);
      const modus = modusName(g);
      (g.spieler || []).forEach(function (p) {
        if (!p || p.bot || istBotName(p.name)) return;
        if (spielerFilter && p.name !== spielerFilter) return;
        const st = p.stats || {};
        const darts = Number(st.darts) || 0;
        const x01 = g.modus === "x01" || g.modus === "elimination";
        const avg = x01 && darts > 0 ? ((Number(st.punkte) || 0) * 3) / darts : null;
        const cv = Number(st.checkoutVersuche) || 0;
        const quote = x01 && cv > 0 ? ((Number(st.checkouts) || 0) / cv) * 100 : null;
        const gegner = (g.spieler || []).filter(function (q) { return q && q.name !== p.name; }).map(function (q) { return q.name; }).join(" + ");
        const ergebnis = g.sieger === p.name ? "Sieg" : (g.sieger ? "Niederlage" : "");
        zeilen.push([datum, modus, p.name, gegner, ergebnis, p.legs || 0, zahl(avg, 1), zahl(quote, 1), Number(st.genau180) || 0].map(feld).join(";"));
      });
    });
    return "\ufeff" + zeilen.join("\r\n") + "\r\n";
  }

  function exportPdf(verlauf, opt) {
    opt = opt || {};
    const spieler = String(opt.spieler || "");
    const st = erweiterteStatistik(verlauf, { spieler: spieler });
    const inhalt = [];
    let y = 786;
    function zeile(text, groesse, fett, abstand) {
      if (y < 46) return;
      inhalt.push("BT /" + (fett ? "F2" : "F1") + " " + groesse + " Tf 48 " + y + " Td (" + pdfEscape(text) + ") Tj ET");
      y -= abstand || (groesse + 7);
    }
    const titel = spieler || "Alle Spieler";
    const datumText = opt.datum || new Date().toISOString().slice(0, 10);
    zeile("FlightBull Statistik", 24, true, 34);
    zeile(titel + " - " + datumText, 12, false, 24);
    if (st.verfuegbar) {
      zeile("Spiele: " + st.spiele + "   Siege: " + st.siege + "   Legs gewonnen: " + st.legs, 11, false, 18);
      zeile("3-Dart-Average: " + (st.average == null ? "-" : fbZahlText(st.average, 1)) + "   First 9: " + (st.first9 == null ? "-" : fbZahlText(st.first9, 1)) + "   Beste Aufnahme: " + (st.beste3Darts || 0), 11, false, 18);
      zeile("Checkout-Quote: " + (st.checkoutQuote == null ? "-" : fbZahlText(st.checkoutQuote, 1) + " %") + "   Checkouts: " + st.checkouts + "/" + st.checkoutVersuche + "   180er: " + st.genau180, 11, false, 18);
      if (st.besterLeg) zeile("Bester Leg: " + st.besterLeg.darts + " Darts, Average " + fbZahlText(st.besterLeg.average, 1) + " (Leg " + st.besterLeg.leg + ")", 11, false, 18);
      y -= 12;
      zeile("Letzte Spiele", 13, true, 20);
      zeile("Datum        Modus                 Gegner                     Ergebnis     Avg", 9.5, true, 16);
      (st.spieleListe || []).slice(0, 18).forEach(function (g) {
        const d = String(g.datum || "").slice(0, 10);
        const mod = String(g.modusName || g.modus || "").slice(0, 20);
        const geg = String((g.gegner || []).join(", ") || "-").slice(0, 25);
        const erg = g.sieg == null ? "-" : (g.sieg ? "Sieg" : "Niederlage");
        const avg = g.average == null ? "-" : fbZahlText(g.average, 1);
        zeile(d.padEnd(12) + mod.padEnd(22) + geg.padEnd(27) + erg.padEnd(12) + avg, 9.5, false, 15);
      });
    } else {
      zeile("Noch keine Spiele im Verlauf.", 12, false, 20);
    }
    y = 40;
    zeile("FlightBull - lokale Daten, kein Konto, keine Cloud.", 9, false, 14);
    const stream = inhalt.join("\n");
    const objekte = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
      "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream"
    ];
    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    objekte.forEach(function (o, i) {
      offsets.push(pdf.length);
      pdf += (i + 1) + " 0 obj\n" + o + "\nendobj\n";
    });
    const xref = pdf.length;
    pdf += "xref\n0 " + (objekte.length + 1) + "\n0000000000 65535 f \n";
    for (let i = 1; i <= objekte.length; i++) pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
    pdf += "trailer\n<< /Size " + (objekte.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
    return pdf;
  }

  /* Backup: komplette Spieldaten als Datei/JSON. */
  const BACKUP_FORMAT = "flightbull-backup";

  function backupBauen(daten, jetztWert) {
    const d = jetztWert ? new Date(jetztWert) : new Date();
    return { format: BACKUP_FORMAT, version: 1, app: "FlightBull", exportiert: d.toISOString(), daten: klon(daten || {}) };
  }

  function backupPruefen(obj) {
    let roh = obj;
    if (typeof roh === "string") {
      try { roh = JSON.parse(roh); } catch (e) { return { ok: false, fehler: "Der Text ist kein gültiges JSON." }; }
    }
    if (!roh || typeof roh !== "object" || Array.isArray(roh)) return { ok: false, fehler: "Die Datei ist kein FlightBull-Backup." };
    let daten = null, format = "roh", exportiert = null;
    if (roh.format === BACKUP_FORMAT) {
      format = BACKUP_FORMAT;
      exportiert = typeof roh.exportiert === "string" ? roh.exportiert : null;
      daten = roh.daten;
    } else if (roh.format && typeof roh.format === "string") {
      return { ok: false, fehler: "Unbekanntes Backup-Format: " + String(roh.format).slice(0, 30) };
    } else {
      daten = roh;
    }
    if (!daten || typeof daten !== "object" || Array.isArray(daten)) return { ok: false, fehler: "Im Backup fehlen die Spieldaten." };
    if (!Array.isArray(daten.verlauf) || !Array.isArray(daten.namen)) return { ok: false, fehler: "Im Backup fehlen Spieler oder Spiele." };
    return {
      ok: true, daten: klon(daten),
      info: {
        format: format, exportiert: exportiert, spiele: daten.verlauf.length, spieler: daten.namen.length
      }
    };
  }

  /* QR-Code: Byte-Modus, Fehlerkorrektur L, Versionen 1–8 (bis 192 Byte) – ohne externe Bibliothek. */
  const QR_KAPAZITAET_L = [17, 32, 53, 78, 106, 134, 154, 192];
  const QR_DATEN_L = [19, 34, 55, 80, 108, 136, 156, 194];
  const QR_EC_L = [7, 10, 15, 20, 26, 36, 40, 48];
  const QR_BLOECKE_L = [1, 1, 1, 1, 1, 2, 2, 2];
  const QR_ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42]];

  function qrGfMult(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xff;
  }

  function qrRsDivisor(degree) {
    const result = [];
    for (let i = 0; i < degree - 1; i++) result.push(0);
    result.push(1);
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < result.length; j++) {
        result[j] = qrGfMult(result[j], root);
        if (j + 1 < result.length) result[j] ^= result[j + 1];
      }
      root = qrGfMult(root, 0x02);
    }
    return result;
  }

  function qrRsRest(data, divisor) {
    const result = divisor.map(function () { return 0; });
    data.forEach(function (b) {
      const factor = b ^ result.shift();
      result.push(0);
      divisor.forEach(function (coef, i) { result[i] ^= qrGfMult(coef, factor); });
    });
    return result;
  }

  function qrBytes(text) {
    const s = String(text == null ? "" : text);
    const out = [];
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        const c2 = s.charCodeAt(i + 1);
        if (c2 >= 0xdc00 && c2 <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00); i++; }
      }
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }

  function qrCodewoerter(bytes, version) {
    if (bytes.length > QR_KAPAZITAET_L[version - 1]) return null;
    const kap = QR_DATEN_L[version - 1];
    const bits = [];
    function push(val, len) { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    push(4, 4);
    push(bytes.length, 8);
    bytes.forEach(function (b) { push(b, 8); });
    const datenBits = kap * 8;
    for (let i = 0; i < 4 && bits.length < datenBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      data.push(v);
    }
    let pad = 0xec;
    while (data.length < kap) { data.push(pad); pad ^= 0xec ^ 0x11; }
    const blocks = QR_BLOECKE_L[version - 1];
    const ecProBlock = QR_EC_L[version - 1] / blocks;
    const datenProBlock = kap / blocks;
    const datenBloecke = [], ecBloecke = [];
    const divisor = qrRsDivisor(ecProBlock);
    for (let b = 0; b < blocks; b++) {
      const teil = data.slice(b * datenProBlock, (b + 1) * datenProBlock);
      datenBloecke.push(teil);
      ecBloecke.push(qrRsRest(teil, divisor));
    }
    const out = [];
    for (let i = 0; i < datenProBlock; i++) for (let b = 0; b < blocks; b++) out.push(datenBloecke[b][i]);
    for (let i = 0; i < ecProBlock; i++) for (let b = 0; b < blocks; b++) out.push(ecBloecke[b][i]);
    return out;
  }

  function qrMatrix(text) {
    const bytes = qrBytes(text);
    let version = 0;
    for (let v = 1; v <= 8; v++) {
      if (bytes.length <= QR_KAPAZITAET_L[v - 1]) { version = v; break; }
    }
    if (!version) return null;
    const daten = qrCodewoerter(bytes, version);
    const size = version * 4 + 17;
    const module = [], funk = [];
    for (let y = 0; y < size; y++) {
      module.push(new Array(size).fill(false));
      funk.push(new Array(size).fill(false));
    }
    function setFunk(x, y, dunkel) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      module[y][x] = !!dunkel;
      funk[y][x] = true;
    }
    function finder(cx, cy) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx, y = cy + dy;
          if (x < 0 || y < 0 || x >= size || y >= size) continue;
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          setFunk(x, y, d !== 2 && d !== 4);
        }
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    for (let i = 0; i < size; i++) {
      if (!funk[6][i]) setFunk(i, 6, i % 2 === 0);
      if (!funk[i][6]) setFunk(6, i, i % 2 === 0);
    }
    const zentren = QR_ALIGN[version - 1];
    for (let i = 0; i < zentren.length; i++) {
      for (let j = 0; j < zentren.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === zentren.length - 1) || (i === zentren.length - 1 && j === 0)) continue;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const d = Math.max(Math.abs(dx), Math.abs(dy));
            setFunk(zentren[i] + dx, zentren[j] + dy, d !== 1);
          }
        }
      }
    }
    for (let i = 0; i < 9; i++) {
      if (i !== 6) { setFunk(8, i, false); setFunk(i, 8, false); }
    }
    for (let i = 0; i < 8; i++) setFunk(size - 1 - i, 8, false);
    for (let i = 0; i < 8; i++) setFunk(8, size - 1 - i, false);
    setFunk(8, size - 8, true);
    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const bits = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (bits >>> i) & 1;
        const a = size - 11 + (i % 3), b = Math.floor(i / 3);
        setFunk(a, b, bit);
        setFunk(b, a, bit);
      }
    }
    const gesamtBits = daten.length * 8;
    let bitIdx = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const aufwaerts = ((right + 1) & 2) === 0;
          const y = aufwaerts ? size - 1 - vert : vert;
          if (!funk[y][x] && bitIdx < gesamtBits) {
            module[y][x] = ((daten[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx++;
          }
        }
      }
    }
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!funk[y][x] && (x + y) % 2 === 0) module[y][x] = !module[y][x];
      }
    }
    const fdata = (1 << 3) | 0;
    let frem = fdata;
    for (let i = 0; i < 10; i++) frem = (frem << 1) ^ ((frem >>> 9) * 0x537);
    const fbits = ((fdata << 10) | (frem & 0x3ff)) ^ 0x5412;
    function setFormatBit(x, y, i) { module[y][x] = ((fbits >>> i) & 1) === 1; }
    for (let i = 0; i <= 5; i++) setFormatBit(8, i, i);
    setFormatBit(8, 7, 6);
    setFormatBit(8, 8, 7);
    setFormatBit(7, 8, 8);
    for (let i = 9; i < 15; i++) setFormatBit(14 - i, 8, i);
    for (let i = 0; i < 8; i++) setFormatBit(size - 1 - i, 8, i);
    for (let i = 8; i < 15; i++) setFormatBit(8, size - 15 + i, i);
    module[size - 8][8] = true;
    return { version: version, size: size, module: module };
  }

  function qrSvg(text, opt) {
    opt = opt || {};
    const q = qrMatrix(text);
    if (!q) return "";
    const rand = Math.max(0, Math.min(8, opt.quiet == null ? 4 : Number(opt.quiet) || 0));
    const n = q.size + rand * 2;
    const teile = [];
    for (let y = 0; y < q.size; y++) {
      for (let x = 0; x < q.size; x++) {
        if (q.module[y][x]) teile.push("M" + (x + rand) + " " + (y + rand) + "h1v1h-1z");
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + " " + n + '" class="fb-qr" role="img" aria-label="QR-Code" shape-rendering="crispEdges"><rect width="' + n + '" height="' + n + '" fill="#fff"/><path d="' + teile.join("") + '" fill="#08090a"/></svg>';
  }

  /* ---------- Runde 4.14: Trainings-Drills, Formkurve, Wochenziele ---------- */

  const DRILLS = [
    {
      key: "aoc", name: "Around the Clock", kurz: "1–20 der Reihe nach",
      beschreibung: "Triff die Zahlen 1 bis 20 in Reihenfolge. Jede Zahl muss einmal getroffen werden – mit Einfach, Doppel oder Dreifach.",
      regel: "20 Zahlen der Reihe nach. Jeder Wurf zählt für die Summe, der Bestwert sind die wenigsten Darts.",
      bestLabel: "Wenigste Darts", einheit: "Darts", richtung: "min"
    },
    {
      key: "bobs", name: "Bob's 27", kurz: "3 Darts auf jedes Doppel",
      beschreibung: "Start bei 27 Punkten. Drei Darts auf jedes Doppel von D1 bis D20. Treffer bringen den doppelten Doppelwert, jeder Fehlwurf kostet den Doppelwert.",
      regel: "D1 bis D20 mit je 3 Darts. Der Bestwert ist die höchste Punktzahl am Ende.",
      bestLabel: "Höchste Punktzahl", einheit: "Punkte", richtung: "max"
    },
    {
      key: "leiter", name: "Doppel-Leiter", kurz: "Doppel von leicht nach schwer",
      beschreibung: "Zwanzig Doppel mit steigendem Schwierigkeitsgrad: erst die geraden Doppel, dann die ungeraden – von D20 bis D1. Drei Darts pro Sprosse, mindestens ein Treffer – sonst endet die Leiter.",
      regel: "Alle 20 Sprossen schaffen. Jeder Treffer zählt doppelt, der Bestwert ist die höchste Summe.",
      bestLabel: "Höchste Summe", einheit: "Punkte", richtung: "max"
    }
  ];
  const DOPPEL_LEITER = [20, 16, 12, 8, 10, 18, 14, 6, 4, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1];
  const DRILL_ZIEL_ANZAHL = 20;

  function drillInfo(key) {
    return DRILLS.find(function (d) { return d.key === key; }) || null;
  }

  function drillZiele(key) {
    if (key === "leiter") return DOPPEL_LEITER.slice();
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  }

  function drillZielLabel(key, ziel) {
    if (ziel == null) return "";
    if (key === "leiter" || key === "bobs") return "D" + ziel;
    return String(ziel);
  }

  function drillWertText(key, wert) {
    const v = Math.round(Number(wert) || 0);
    if (key === "aoc") return v + (v === 1 ? " Dart" : " Darts");
    return v + " " + (Math.abs(v) === 1 ? "Punkt" : "Punkte");
  }

  function drillNeu(key) {
    const info = drillInfo(key);
    if (!info) return null;
    return {
      drill: info.key,
      zielIndex: 0,
      summe: info.key === "bobs" ? 27 : 0,
      darts: 0,
      zielDarts: 0,
      treffer: 0,
      fertig: false,
      grund: "",
      letzteDarts: []
    };
  }

  function drillWurf(zustandAlt, dart) {
    const info = zustandAlt ? drillInfo(zustandAlt.drill) : null;
    if (!info) return { zustand: zustandAlt, ereignis: "ungueltig" };
    const z = klon(zustandAlt);
    if (!Array.isArray(z.letzteDarts)) z.letzteDarts = [];
    if (z.fertig) return { zustand: z, ereignis: "fertig" };
    const d = dart && typeof dart === "object" ? dart : { daneben: true };
    const daneben = !!d.daneben;
    const segment = daneben ? 0 : (Number(d.segment) || 0);
    const mult = daneben ? 0 : (Number(d.mult) || 1);
    const wert = daneben ? 0 : segment * mult;
    const istDoppel = !daneben && mult === 2;
    const ziele = drillZiele(z.drill);
    const ziel = ziele[Math.min(z.zielIndex, DRILL_ZIEL_ANZAHL - 1)];
    z.darts += 1;
    z.zielDarts += 1;
    z.letzteDarts.push(daneben ? { segment: 0, mult: 0, daneben: true } : { segment: segment, mult: mult, daneben: false });
    if (z.letzteDarts.length > 3) z.letzteDarts.shift();
    let ereignis = "weiter";
    if (z.drill === "aoc") {
      z.summe += wert;
      if (!daneben && segment === ziel) {
        z.treffer += 1;
        z.zielIndex += 1;
        z.zielDarts = 0;
        ereignis = "treffer";
        if (z.zielIndex >= DRILL_ZIEL_ANZAHL) { z.fertig = true; z.grund = "komplett"; ereignis = "fertig"; }
      }
    } else if (z.drill === "bobs") {
      if (istDoppel && segment === ziel) { z.summe += 2 * ziel; z.treffer += 1; }
      else { z.summe -= ziel; }
      if (z.zielDarts >= 3) {
        z.zielIndex += 1;
        z.zielDarts = 0;
        if (z.zielIndex >= DRILL_ZIEL_ANZAHL) { z.fertig = true; z.grund = "komplett"; ereignis = "fertig"; }
      }
    } else if (z.drill === "leiter") {
      if (istDoppel && segment === ziel) {
        z.summe += 2 * ziel;
        z.treffer += 1;
        z.zielIndex += 1;
        z.zielDarts = 0;
        ereignis = "treffer";
        if (z.zielIndex >= DRILL_ZIEL_ANZAHL) { z.fertig = true; z.grund = "komplett"; ereignis = "fertig"; }
      } else if (z.zielDarts >= 3) {
        z.fertig = true;
        z.grund = "gerissen";
        ereignis = "fertig";
      }
    }
    return { zustand: z, ereignis: ereignis };
  }

  function normalisiereDrills(d) {
    const roh = d && typeof d === "object" && !Array.isArray(d) ? d : {};
    const beste = {};
    if (roh.beste && typeof roh.beste === "object" && !Array.isArray(roh.beste)) {
      DRILLS.forEach(function (info) {
        const b = roh.beste[info.key];
        if (!b || typeof b !== "object") return;
        const wert = Number(b.wert);
        if (!isFinite(wert)) return;
        beste[info.key] = {
          wert: Math.round(wert),
          datum: typeof b.datum === "string" ? b.datum : "",
          summe: Math.round(Number(b.summe) || 0),
          fortschritt: Math.max(0, Math.min(DRILL_ZIEL_ANZAHL, Math.floor(Number(b.fortschritt) || 0)))
        };
      });
    }
    const verlauf = Array.isArray(roh.verlauf) ? roh.verlauf.filter(function (e) {
      return e && typeof e === "object" && drillInfo(e.drill) && typeof e.datum === "string";
    }).slice(0, 200).map(function (e) {
      return {
        drill: e.drill,
        datum: e.datum,
        wert: Math.round(Number(e.wert) || 0),
        summe: Math.round(Number(e.summe) || 0),
        darts: Math.max(0, Math.floor(Number(e.darts) || 0)),
        fortschritt: Math.max(0, Math.min(DRILL_ZIEL_ANZAHL, Math.floor(Number(e.fortschritt) || 0))),
        dauerSek: Math.max(0, Math.min(7200, Math.floor(Number(e.dauerSek) || 0))),
        neuerRekord: e.neuerRekord === true,
        grund: typeof e.grund === "string" ? e.grund : ""
      };
    }) : [];
    return { beste: beste, verlauf: verlauf };
  }

  function drillBest(drillsRoh, key) {
    const info = drillInfo(key);
    if (!info) return null;
    const drills = normalisiereDrills(drillsRoh);
    return drills.beste[info.key] || null;
  }

  function drillAuswerten(zustand, drillsRoh) {
    const info = zustand ? drillInfo(zustand.drill) : null;
    if (!info) return null;
    const drills = normalisiereDrills(drillsRoh);
    const alt = drills.beste[info.key] || null;
    const fortschritt = Math.max(0, Math.min(DRILL_ZIEL_ANZAHL, Math.floor(Number(zustand.zielIndex) || 0)));
    const wert = info.key === "aoc" ? (Number(zustand.darts) || 0) : Math.round(Number(zustand.summe) || 0);
    const komplett = !!zustand.fertig;
    const neuerRekord = komplett && (!alt || (info.richtung === "max" ? wert > alt.wert : wert < alt.wert));
    let rekordText = "";
    if (!komplett) rekordText = "Drill nicht beendet.";
    else if (!alt) rekordText = "Erster Bestwert gespeichert.";
    else if (neuerRekord) {
      if (info.richtung === "max") rekordText = "+" + (wert - alt.wert) + " " + (wert - alt.wert === 1 ? "Punkt" : "Punkte") + " besser als vorher.";
      else rekordText = (alt.wert - wert) + (alt.wert - wert === 1 ? " Dart" : " Darts") + " weniger als vorher.";
    } else {
      rekordText = "Bestwert bleibt " + drillWertText(info.key, alt.wert) + ".";
    }
    return {
      drill: info.key, name: info.name, fertig: komplett,
      wert: wert, einheit: info.einheit, bestLabel: info.bestLabel,
      summe: Math.round(Number(zustand.summe) || 0), darts: Math.max(0, Math.floor(Number(zustand.darts) || 0)),
      fortschritt: fortschritt, gesamt: DRILL_ZIEL_ANZAHL,
      treffer: Math.max(0, Math.floor(Number(zustand.treffer) || 0)),
      grund: typeof zustand.grund === "string" ? zustand.grund : "",
      neuerRekord: neuerRekord, alterWert: alt ? alt.wert : null,
      altText: alt ? drillWertText(info.key, alt.wert) : "",
      wertText: drillWertText(info.key, wert),
      bestText: alt ? drillWertText(info.key, alt.wert) : "–",
      rekordText: rekordText
    };
  }

  function drillSpeichern(drillsRoh, zustand, opt) {
    opt = opt || {};
    const ergebnis = drillAuswerten(zustand, drillsRoh);
    if (!ergebnis || !ergebnis.fertig) {
      return { drills: normalisiereDrills(drillsRoh), ergebnis: ergebnis, eintrag: null };
    }
    const drills = normalisiereDrills(drillsRoh);
    const datum = typeof opt.datum === "string" ? opt.datum : jetzt();
    const dauerSek = Math.max(0, Math.min(7200, Math.floor(Number(opt.dauerSek) || 0)));
    const eintrag = {
      drill: ergebnis.drill, datum: datum, wert: ergebnis.wert, summe: ergebnis.summe,
      darts: ergebnis.darts, fortschritt: ergebnis.fortschritt, dauerSek: dauerSek,
      neuerRekord: ergebnis.neuerRekord, grund: ergebnis.grund
    };
    if (ergebnis.neuerRekord) {
      drills.beste[ergebnis.drill] = { wert: ergebnis.wert, datum: datum, summe: ergebnis.summe, fortschritt: ergebnis.fortschritt };
    }
    drills.verlauf.unshift(eintrag);
    if (drills.verlauf.length > 200) drills.verlauf.length = 200;
    return { drills: drills, ergebnis: ergebnis, eintrag: eintrag };
  }

  /* ---------- Formkurve: rollierender 3-Dart-Schnitt der letzten Legs ---------- */

  function formkurveSpieler(verlauf) {
    const namen = [];
    (Array.isArray(verlauf) ? verlauf : []).forEach(function (g) {
      if (!g || !Array.isArray(g.legVerlauf)) return;
      if (g.modus !== "x01" && g.modus !== "elimination" && g.modus !== "x01-teams") return;
      g.legVerlauf.forEach(function (lv) {
        ((lv && lv.spieler) || []).forEach(function (x) {
          if (x && x.name && !istBotName(x.name) && namen.indexOf(x.name) < 0 && Number(x.average) > 0 && Number(x.darts) > 0) namen.push(x.name);
        });
      });
    });
    return namen;
  }

  function formkurve(verlauf, name, opt) {
    opt = opt || {};
    const maxLegs = Math.max(2, Math.min(20, Math.floor(Number(opt.maxLegs) || 10)));
    const fenster = Math.max(1, Math.min(10, Math.floor(Number(opt.fenster) || 3)));
    const liste = Array.isArray(verlauf) ? verlauf : [];
    const spiele = liste.slice().sort(function (a, b) {
      const ta = new Date((a && (a.beendet || a.gestartet)) || 0).getTime() || 0;
      const tb = new Date((b && (b.beendet || b.gestartet)) || 0).getTime() || 0;
      return ta - tb;
    });
    const legs = [];
    spiele.forEach(function (g) {
      if (!g || !Array.isArray(g.legVerlauf)) return;
      if (g.modus !== "x01" && g.modus !== "elimination" && g.modus !== "x01-teams") return;
      g.legVerlauf.forEach(function (lv) {
        if (!lv || !Array.isArray(lv.spieler)) return;
        const e = lv.spieler.find(function (x) { return x && x.name === name; });
        if (!e) return;
        const avg = Number(e.average);
        const darts = Number(e.darts) || 0;
        if (!isFinite(avg) || avg <= 0 || darts <= 0) return;
        legs.push({
          leg: Number(lv.leg) || (legs.length + 1),
          datum: g.beendet || g.gestartet || "",
          modus: g.modus || "",
          spielId: g.id || "",
          average: avg, darts: darts, punkte: (avg * darts) / 3
        });
      });
    });
    const roll = legs.map(function (_, i) {
      const von = Math.max(0, i - fenster + 1);
      let summeP = 0, summeD = 0;
      for (let j = von; j <= i; j++) { summeP += legs[j].punkte; summeD += legs[j].darts; }
      return {
        leg: legs[i].leg, datum: legs[i].datum, modus: legs[i].modus, spielId: legs[i].spielId,
        wert: summeD > 0 ? (summeP * 3) / summeD : 0,
        average: legs[i].average, darts: legs[i].darts, rollLegs: i - von + 1, index: i + 1
      };
    });
    const punkte = roll.slice(-maxLegs).map(function (p, i, arr) {
      return Object.assign({}, p, { i: i + 1, anzahl: arr.length });
    });
    const werte = punkte.map(function (p) { return p.wert; });
    return {
      ok: punkte.length >= 2,
      anzahl: punkte.length,
      alleLegs: roll.length,
      maxLegs: maxLegs,
      fenster: fenster,
      punkte: punkte,
      aktuell: punkte.length ? punkte[punkte.length - 1].wert : null,
      bester: punkte.length ? Math.max.apply(null, werte) : null,
      tiefster: punkte.length ? Math.min.apply(null, werte) : null,
      hinweis: punkte.length === 0
        ? "Noch keine Legs mit Average. Spiele eine 501-Partie – dann erscheint hier deine Formkurve."
        : punkte.length === 1
          ? "Erst ein Leg – die Formkurve erscheint ab dem zweiten Leg."
          : ""
    };
  }

  /* ---------- Wochenziele ---------- */

  const WOCHENZIELE = [
    { key: "legs501", name: "3 Legs 501", kurz: "3 Legs 501", beschreibung: "Spiele diese Woche 3 Legs im Modus 501.", ziel: 3, einheit: "Legs", einheitKurz: "Legs" },
    { key: "doppeltraining", name: "20 Minuten Doppeltraining", kurz: "20 Min Doppeltraining", beschreibung: "Trainiere diese Woche 20 Minuten an den Doppeln – in Bob's 27 und in der Doppel-Leiter.", ziel: 1200, einheit: "Minuten", einheitKurz: "Min" },
    { key: "drills", name: "10 Drills", kurz: "10 Drills", beschreibung: "Beende diese Woche 10 Trainings-Drills – egal welcher.", ziel: 10, einheit: "Drills", einheitKurz: "Drills" }
  ];

  function wochenzielInfo(key) {
    return WOCHENZIELE.find(function (x) { return x.key === key; }) || null;
  }

  function normalisiereWochenziele(w) {
    const roh = w && typeof w === "object" && !Array.isArray(w) ? w : {};
    const ziel = WOCHENZIELE.some(function (x) { return x.key === roh.ziel; }) ? roh.ziel : "legs501";
    const wochen = {};
    const rw = roh.wochen && typeof roh.wochen === "object" && !Array.isArray(roh.wochen) ? roh.wochen : {};
    Object.keys(rw).forEach(function (k) {
      if (!/^\d{4}-W\d{2}$/.test(k)) return;
      const e = rw[k] && typeof rw[k] === "object" ? rw[k] : {};
      if (!WOCHENZIELE.some(function (x) { return x.key === e.ziel; })) return;
      wochen[k] = {
        ziel: e.ziel,
        erfuellt: e.erfuellt === true,
        wert: Math.max(0, Math.floor(Number(e.wert) || 0)),
        abschluss: typeof e.abschluss === "string" ? e.abschluss : ""
      };
    });
    return { ziel: ziel, wochen: wochen };
  }

  function wochenMontag(woche) {
    const m = /^(\d{4})-W(\d{2})$/.exec(String(woche || ""));
    if (!m) return null;
    const jahr = Number(m[1]), kw = Math.max(1, Number(m[2]));
    const jan4 = new Date(jahr, 0, 4);
    const tag = jan4.getDay() || 7;
    return new Date(jahr, 0, 4 - (tag - 1) + (kw - 1) * 7);
  }

  function wochenDavor(woche) {
    const mo = wochenMontag(woche);
    if (!mo) return "";
    return isoWoche(new Date(mo.getFullYear(), mo.getMonth(), mo.getDate() - 7));
  }

  function wochenDanach(woche) {
    const mo = wochenMontag(woche);
    if (!mo) return "";
    return isoWoche(new Date(mo.getFullYear(), mo.getMonth(), mo.getDate() + 7));
  }

  function wochenzielWert(daten, zielKey, woche) {
    const d = daten && typeof daten === "object" ? daten : {};
    const w = typeof woche === "string" && /^\d{4}-W\d{2}$/.test(woche) ? woche : isoWoche(new Date());
    if (zielKey === "legs501") {
      let legs = 0;
      (Array.isArray(d.verlauf) ? d.verlauf : []).forEach(function (g) {
        if (!g || g.modus !== "x01") return;
        const e = g.einstellungen || {};
        if (Number(e.start) !== 501) return;
        const ende = g.beendet || g.gestartet;
        if (!ende) return;
        if (isoWoche(ende) !== w) return;
        (Array.isArray(g.spieler) ? g.spieler : []).forEach(function (p) {
          legs += Math.max(0, Math.floor(Number(p && p.legs) || 0));
        });
      });
      return legs;
    }
    const drills = normalisiereDrills(d.drills);
    const diese = drills.verlauf.filter(function (e) { return isoWoche(e.datum) === w; });
    if (zielKey === "drills") return diese.length;
    if (zielKey === "doppeltraining") {
      return diese.reduce(function (s, e) { return s + (e.drill === "bobs" || e.drill === "leiter" ? e.dauerSek : 0); }, 0);
    }
    return 0;
  }

  function wochenzielFortschritt(daten, zielKey, woche) {
    const info = wochenzielInfo(zielKey) || WOCHENZIELE[0];
    const w = typeof woche === "string" && /^\d{4}-W\d{2}$/.test(woche) ? woche : isoWoche(new Date());
    const wert = wochenzielWert(daten, info.key, w);
    const prozent = Math.min(100, Math.round((wert / info.ziel) * 100));
    const istMin = info.key === "doppeltraining";
    const anzeige = istMin ? Math.floor(wert / 60) : wert;
    const zielAnzeige = istMin ? Math.round(info.ziel / 60) : info.ziel;
    const rest = Math.max(0, info.ziel - wert);
    const restText = rest <= 0
      ? "Ziel erreicht"
      : istMin
        ? "Noch " + Math.ceil(rest / 60) + (Math.ceil(rest / 60) === 1 ? " Minute" : " Minuten")
        : "Noch " + rest + " " + info.einheit;
    return {
      key: info.key, name: info.name, woche: w, wert: wert, ziel: info.ziel, prozent: prozent,
      erfuellt: wert >= info.ziel, anzeige: anzeige, zielAnzeige: zielAnzeige, einheit: info.einheitKurz,
      text: anzeige + " / " + zielAnzeige + " " + info.einheitKurz,
      rest: rest, restText: restText
    };
  }

  function wochenzielSerie(wochenzieleRoh, woche) {
    const wz = normalisiereWochenziele(wochenzieleRoh);
    const w = typeof woche === "string" && /^\d{4}-W\d{2}$/.test(woche) ? woche : isoWoche(new Date());
    function erfuellt(wk) { return !!(wk && wz.wochen[wk] && wz.wochen[wk].erfuellt); }
    let aktuell = 0;
    let cursor = w;
    if (!erfuellt(cursor)) cursor = wochenDavor(w);
    while (erfuellt(cursor) && aktuell < 5000) {
      aktuell += 1;
      cursor = wochenDavor(cursor);
    }
    const geschafft = Object.keys(wz.wochen).filter(function (k) { return wz.wochen[k].erfuellt; }).sort();
    let best = 0;
    let lauf = 0;
    let prev = null;
    geschafft.forEach(function (k) {
      if (prev && wochenDanach(prev) === k) lauf += 1;
      else lauf = 1;
      if (lauf > best) best = lauf;
      prev = k;
    });
    return { aktuell: aktuell, best: Math.max(best, aktuell) };
  }

  function wochenzielSetzen(wochenzieleRoh, zielKey, woche, opt) {
    opt = opt || {};
    const wz = normalisiereWochenziele(wochenzieleRoh);
    const info = wochenzielInfo(zielKey);
    if (!info) return wz;
    const w = typeof woche === "string" && /^\d{4}-W\d{2}$/.test(woche) ? woche : isoWoche(opt.jetzt || new Date());
    wz.ziel = info.key;
    const alt = wz.wochen[w];
    if (!alt || alt.ziel !== info.key) {
      wz.wochen[w] = { ziel: info.key, erfuellt: false, wert: 0, abschluss: "" };
    }
    return wz;
  }

  function wochenzielPruefen(daten, opt) {
    opt = opt || {};
    const d = daten && typeof daten === "object" ? daten : {};
    const jetztWert = opt.jetzt == null ? new Date() : opt.jetzt;
    const w = isoWoche(jetztWert);
    const wz = normalisiereWochenziele(d.wochenziele);
    const gewaehlt = wochenzielInfo(wz.ziel) ? wz.ziel : WOCHENZIELE[0].key;
    const alt = wz.wochen[w];
    if (!alt || alt.ziel !== gewaehlt) {
      wz.wochen[w] = { ziel: gewaehlt, erfuellt: false, wert: 0, abschluss: "" };
    }
    const f = wochenzielFortschritt(Object.assign({}, d, { wochenziele: wz }), gewaehlt, w);
    let neuErfuellt = false;
    if (f.erfuellt && !wz.wochen[w].erfuellt) {
      wz.wochen[w].erfuellt = true;
      wz.wochen[w].wert = f.ziel;
      wz.wochen[w].abschluss = typeof jetztWert === "string" ? jetztWert : jetztWert.toISOString();
      neuErfuellt = true;
    } else if (!f.erfuellt) {
      wz.wochen[w].wert = Math.min(f.ziel, f.wert);
    }
    const serie = wochenzielSerie(wz, w);
    return { wochenziele: wz, fortschritt: f, neuErfuellt: neuErfuellt, serie: serie, woche: w, ziel: gewaehlt };
  }

  /* ---------- Saison-Liga (lokal, für Freunde) ---------- */

  const SAISON_MIN_SPIELER = 2;
  const SAISON_MAX_SPIELER = 8;
  const SAISON_PUNKTE_SIEG = 3;
  const SAISON_PUNKTE_UNENTSCHIEDEN = 1;
  const SAISON_ANZAHL_MAX = 20;

  function saisonDatumGueltig(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const p = s.split("-").map(Number);
    const d = new Date(p[0], p[1] - 1, p[2]);
    return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2];
  }

  function saisonNameSauber(n) {
    return String(n == null ? "" : n).trim().replace(/\s+/g, " ").slice(0, 40);
  }

  function saisonSpielerSauber(liste) {
    const out = [];
    (Array.isArray(liste) ? liste : []).forEach(function (n) {
      const name = String(n == null ? "" : n).trim().replace(/\s+/g, " ").slice(0, 18);
      if (!name) return;
      if (out.some(function (x) { return x.toLowerCase() === name.toLowerCase(); })) return;
      out.push(name);
    });
    return out;
  }

  // Einfache Runde (jeder gegen jeden, jeder einmal): Spieltage nach dem Kreisverfahren.
  function saisonSpielplan(spieler) {
    const namen = Array.isArray(spieler) ? spieler.slice() : [];
    if (namen.length < SAISON_MIN_SPIELER) return [];
    const liste = namen.slice(0, SAISON_MAX_SPIELER);
    if (liste.length % 2 === 1) liste.push(null);
    const m = liste.length;
    const partien = [];
    let nr = 0;
    for (let r = 0; r < m - 1; r++) {
      for (let i = 0; i < m / 2; i++) {
        const a = liste[i];
        const b = liste[m - 1 - i];
        if (a == null || b == null) continue;
        nr += 1;
        const heimZuerst = (r + i) % 2 === 0;
        partien.push({
          id: "sp" + nr,
          runde: r + 1,
          heim: heimZuerst ? a : b,
          gast: heimZuerst ? b : a,
          ergebnis: null
        });
      }
      const rest = liste.slice(1);
      rest.unshift(rest.pop());
      for (let k = 0; k < rest.length; k++) liste[k + 1] = rest[k];
    }
    return partien;
  }

  function saisonErstellen(o) {
    o = o || {};
    const name = saisonNameSauber(o.name);
    if (!name) throw new Error("Bitte einen Namen für die Saison eingeben.");
    const start = String(o.start || "").trim();
    const ende = String(o.ende || "").trim();
    if (!saisonDatumGueltig(start) || !saisonDatumGueltig(ende)) throw new Error("Bitte Start- und Enddatum angeben.");
    if (ende < start) throw new Error("Das Enddatum darf nicht vor dem Startdatum liegen.");
    const spieler = saisonSpielerSauber(o.spieler);
    if (spieler.length < SAISON_MIN_SPIELER) throw new Error("Eine Saison braucht mindestens 2 Spieler.");
    if (spieler.length > SAISON_MAX_SPIELER) throw new Error("Eine Saison hat höchstens 8 Spieler.");
    return {
      id: neueId("sa"),
      name: name,
      start: start,
      ende: ende,
      startwert: Number(o.startwert) === 301 ? 301 : 501,
      doubleOut: o.doubleOut !== false,
      spieler: spieler,
      partien: saisonSpielplan(spieler),
      erstellt: jetzt()
    };
  }

  function saisonSchnittWert(v) {
    if (v == null || v === "") return null;
    const n = Number(v);
    if (!isFinite(n) || n <= 0 || n > 180) return null;
    return Math.round(n * 100) / 100;
  }

  function saisonZahlWert(v, max) {
    const n = Math.floor(Number(v));
    if (!isFinite(n) || n < 0) return 0;
    return Math.min(max, n);
  }

  function saisonErgebnisSauber(e) {
    if (!e || typeof e !== "object") return null;
    const legsHeim = saisonZahlWert(e.legsHeim, 30);
    const legsGast = saisonZahlWert(e.legsGast, 30);
    if (legsHeim + legsGast === 0) return null;
    return {
      legsHeim: legsHeim,
      legsGast: legsGast,
      schnittHeim: saisonSchnittWert(e.schnittHeim),
      schnittGast: saisonSchnittWert(e.schnittGast),
      genau180Heim: saisonZahlWert(e.genau180Heim, 99),
      genau180Gast: saisonZahlWert(e.genau180Gast, 99),
      hoechstesFinishHeim: saisonZahlWert(e.hoechstesFinishHeim, 180),
      hoechstesFinishGast: saisonZahlWert(e.hoechstesFinishGast, 180),
      quelle: e.quelle === "leg" ? "leg" : "manuell",
      spielId: typeof e.spielId === "string" && e.spielId ? e.spielId : null,
      beendet: typeof e.beendet === "string" && e.beendet ? e.beendet : jetzt()
    };
  }

  function normalisiereSaisons(roh) {
    if (!Array.isArray(roh)) return [];
    const gesehen = {};
    const out = [];
    roh.forEach(function (s) {
      if (!s || typeof s !== "object") return;
      const name = saisonNameSauber(s.name);
      const spieler = saisonSpielerSauber(s.spieler).slice(0, SAISON_MAX_SPIELER);
      if (!name || spieler.length < SAISON_MIN_SPIELER) return;
      let id = typeof s.id === "string" && s.id ? s.id : neueId("sa");
      if (gesehen[id]) id = id + "_" + out.length;
      gesehen[id] = true;
      let partien = [];
      if (Array.isArray(s.partien)) {
        s.partien.forEach(function (p, idx) {
          if (!p || typeof p !== "object") return;
          const heim = String(p.heim == null ? "" : p.heim);
          const gast = String(p.gast == null ? "" : p.gast);
          if (heim === gast || spieler.indexOf(heim) < 0 || spieler.indexOf(gast) < 0) return;
          if (partien.some(function (x) { return x.heim === heim && x.gast === gast; })) return;
          partien.push({
            id: typeof p.id === "string" && p.id ? p.id : ("sp" + (idx + 1)),
            runde: Math.max(1, Math.floor(Number(p.runde) || 1)),
            heim: heim,
            gast: gast,
            ergebnis: saisonErgebnisSauber(p.ergebnis)
          });
        });
      }
      saisonSpielplan(spieler).forEach(function (std) {
        if (!partien.some(function (x) { return (x.heim === std.heim && x.gast === std.gast) || (x.heim === std.gast && x.gast === std.heim); })) {
          partien.push(std);
        }
      });
      const ids = {};
      partien.forEach(function (p, i) {
        if (ids[p.id]) p.id = p.id + "_" + i;
        ids[p.id] = true;
      });
      out.push({
        id: id,
        name: name,
        start: saisonDatumGueltig(s.start) ? s.start : "",
        ende: saisonDatumGueltig(s.ende) ? s.ende : "",
        startwert: Number(s.startwert) === 301 ? 301 : 501,
        doubleOut: s.doubleOut !== false,
        spieler: spieler,
        partien: partien,
        erstellt: typeof s.erstellt === "string" && s.erstellt ? s.erstellt : jetzt()
      });
    });
    return out.slice(-SAISON_ANZAHL_MAX);
  }

  function saisonSpielPasst(saison, spiel) {
    if (!saison || !spiel || spiel.modus !== "x01") return false;
    const sp = Array.isArray(spiel.spieler) ? spiel.spieler : [];
    if (sp.length !== 2) return false;
    const namen = Array.isArray(saison.spieler) ? saison.spieler : [];
    if (sp[0].name === sp[1].name) return false;
    if (!sp.every(function (p) { return p && !p.bot && namen.indexOf(p.name) >= 0; })) return false;
    const e = spiel.einstellungen || {};
    const start = Number(e.start) === 301 ? 301 : 501;
    if (start !== (Number(saison.startwert) === 301 ? 301 : 501)) return false;
    if ((e.doubleOut !== false) !== (saison.doubleOut !== false)) return false;
    if (e.doubleIn === true) return false;
    if (sp.some(function (p) { return p.extraDarts || (p.handicapStart != null && p.handicapStart !== start); })) return false;
    return true;
  }

  function saisonErgebnisAusSpiel(saison, spiel) {
    if (!saisonSpielPasst(saison, spiel)) return null;
    const a = spiel.spieler[0], b = spiel.spieler[1];
    function wert(p) {
      const st = p.stats || {};
      const darts = Number(st.darts) || 0;
      const punkte = Number(st.punkte) || 0;
      return {
        legs: saisonZahlWert(p.legs, 30),
        schnitt: darts > 0 ? Math.round((punkte * 3 / darts) * 100) / 100 : null,
        genau180: saisonZahlWert(st.genau180, 99),
        hoechstesFinish: saisonZahlWert(st.hoechstesFinish, 180)
      };
    }
    return {
      a: a.name,
      b: b.name,
      aWert: wert(a),
      bWert: wert(b),
      spielId: typeof spiel.id === "string" && spiel.id ? spiel.id : null,
      beendet: typeof spiel.beendet === "string" && spiel.beendet ? spiel.beendet : jetzt()
    };
  }

  function saisonErgebnisFuerPartie(saison, partieId, spiel) {
    if (!saison || typeof saison !== "object") return null;
    const partie = (Array.isArray(saison.partien) ? saison.partien : []).find(function (p) { return p && p.id === partieId; });
    if (!partie) return null;
    const roh = saisonErgebnisAusSpiel(saison, spiel);
    if (!roh) return null;
    const heimIstA = roh.a === partie.heim && roh.b === partie.gast;
    const gastIstA = roh.a === partie.gast && roh.b === partie.heim;
    if (!heimIstA && !gastIstA) return null;
    const h = heimIstA ? roh.aWert : roh.bWert;
    const g = heimIstA ? roh.bWert : roh.aWert;
    return saisonErgebnisSauber({
      legsHeim: h.legs,
      legsGast: g.legs,
      schnittHeim: h.schnitt,
      schnittGast: g.schnitt,
      genau180Heim: h.genau180,
      genau180Gast: g.genau180,
      hoechstesFinishHeim: h.hoechstesFinish,
      hoechstesFinishGast: g.hoechstesFinish,
      quelle: "leg",
      spielId: roh.spielId,
      beendet: roh.beendet
    });
  }

  function saisonSpielVerwendet(saison, spielId, ausserPartieId) {
    if (!saison || !spielId) return null;
    const p = (Array.isArray(saison.partien) ? saison.partien : []).find(function (x) {
      return x && x.id !== ausserPartieId && x.ergebnis && x.ergebnis.spielId === spielId;
    });
    return p || null;
  }

  function saisonPartieEintragen(saison, partieId, e) {
    if (!saison || typeof saison !== "object") return null;
    const kopie = klon(saison);
    const partie = (Array.isArray(kopie.partien) ? kopie.partien : []).find(function (p) { return p && p.id === partieId; });
    if (!partie) return null;
    const clean = saisonErgebnisSauber(e);
    if (!clean) return null;
    partie.ergebnis = clean;
    return kopie;
  }

  function saisonPartieLeeren(saison, partieId) {
    if (!saison || typeof saison !== "object") return null;
    const kopie = klon(saison);
    const partie = (Array.isArray(kopie.partien) ? kopie.partien : []).find(function (p) { return p && p.id === partieId; });
    if (!partie) return null;
    partie.ergebnis = null;
    return kopie;
  }

  function saisonFortschritt(saison) {
    const partien = Array.isArray(saison && saison.partien) ? saison.partien : [];
    const gespielt = partien.filter(function (p) { return p && p.ergebnis; }).length;
    return { gesamt: partien.length, gespielt: gespielt, offen: partien.length - gespielt, fertig: partien.length > 0 && gespielt === partien.length };
  }

  // Tabelle: 3 Punkte pro Sieg, 1 pro Unentschieden. Schnitt = Mittel der eingetragenen 3-Dart-Schnitte.
  function saisonTabelle(saison) {
    const s = saison || {};
    const spieler = Array.isArray(s.spieler) ? s.spieler : [];
    const rows = {};
    spieler.forEach(function (name) {
      rows[name] = {
        name: name, platz: 0, spiele: 0, siege: 0, unentschieden: 0, niederlagen: 0,
        legsGewonnen: 0, legsVerloren: 0, legDifferenz: 0, punkte: 0,
        schnitt: null, schnittSumme: 0, schnittAnzahl: 0, genau180: 0, hoechstesFinish: 0
      };
    });
    (Array.isArray(s.partien) ? s.partien : []).forEach(function (p) {
      const e = p && p.ergebnis;
      if (!e) return;
      const h = rows[p.heim], g = rows[p.gast];
      if (!h || !g) return;
      h.spiele += 1;
      g.spiele += 1;
      h.legsGewonnen += e.legsHeim;
      h.legsVerloren += e.legsGast;
      g.legsGewonnen += e.legsGast;
      g.legsVerloren += e.legsHeim;
      if (e.legsHeim > e.legsGast) {
        h.siege += 1;
        h.punkte += SAISON_PUNKTE_SIEG;
        g.niederlagen += 1;
      } else if (e.legsHeim < e.legsGast) {
        g.siege += 1;
        g.punkte += SAISON_PUNKTE_SIEG;
        h.niederlagen += 1;
      } else {
        h.unentschieden += 1;
        g.unentschieden += 1;
        h.punkte += SAISON_PUNKTE_UNENTSCHIEDEN;
        g.punkte += SAISON_PUNKTE_UNENTSCHIEDEN;
      }
      if (e.schnittHeim != null && isFinite(e.schnittHeim)) { h.schnittSumme += e.schnittHeim; h.schnittAnzahl += 1; }
      if (e.schnittGast != null && isFinite(e.schnittGast)) { g.schnittSumme += e.schnittGast; g.schnittAnzahl += 1; }
      h.genau180 += e.genau180Heim || 0;
      g.genau180 += e.genau180Gast || 0;
      h.hoechstesFinish = Math.max(h.hoechstesFinish, e.hoechstesFinishHeim || 0);
      g.hoechstesFinish = Math.max(g.hoechstesFinish, e.hoechstesFinishGast || 0);
    });
    const liste = spieler.map(function (name) {
      const r = rows[name];
      r.legDifferenz = r.legsGewonnen - r.legsVerloren;
      r.schnitt = r.schnittAnzahl > 0 ? Math.round((r.schnittSumme / r.schnittAnzahl) * 100) / 100 : null;
      return r;
    });
    liste.sort(function (a, b) {
      if (b.punkte !== a.punkte) return b.punkte - a.punkte;
      if (b.legDifferenz !== a.legDifferenz) return b.legDifferenz - a.legDifferenz;
      const sa = a.schnitt == null ? -1 : a.schnitt;
      const sb = b.schnitt == null ? -1 : b.schnitt;
      if (sb !== sa) return sb - sa;
      if (b.legsGewonnen !== a.legsGewonnen) return b.legsGewonnen - a.legsGewonnen;
      return a.name.localeCompare(b.name, "de");
    });
    liste.forEach(function (r, i) { r.platz = i + 1; });
    return liste;
  }

  function saisonBeste(saison, tabelle) {
    const rows = Array.isArray(tabelle) ? tabelle : saisonTabelle(saison);
    const mitSpielen = rows.filter(function (r) { return r.spiele > 0; });
    const beste = { meister: mitSpielen.length ? mitSpielen[0].name : "", schnitt: null, siege: null, differenz: null, max180: null, finish: null };
    mitSpielen.forEach(function (r) {
      if (r.schnitt != null && (!beste.schnitt || r.schnitt > beste.schnitt.wert)) beste.schnitt = { name: r.name, wert: r.schnitt };
      if (!beste.siege || r.siege > beste.siege.wert) beste.siege = { name: r.name, wert: r.siege };
      if (!beste.differenz || r.legDifferenz > beste.differenz.wert) beste.differenz = { name: r.name, wert: r.legDifferenz };
    });
    rows.forEach(function (r) {
      if (r.genau180 > 0 && (!beste.max180 || r.genau180 > beste.max180.wert)) beste.max180 = { name: r.name, wert: r.genau180 };
      if (r.hoechstesFinish > 0 && (!beste.finish || r.hoechstesFinish > beste.finish.wert)) beste.finish = { name: r.name, wert: r.hoechstesFinish };
    });
    return beste;
  }

  /* ---------- Runde 4.17: K.o.-Turnier für Freunde ---------- */

  const POKAL_GROESSEN = [4, 8];
  const POKAL_BEST_OF = [1, 3, 5];
  const POKAL_ANZAHL_MAX = 20;

  function pokalNameSauber(v) {
    return String(v == null ? "" : v).trim().replace(/\s+/g, " ").slice(0, 40);
  }

  function pokalTeilnehmerSauber(liste) {
    const out = [];
    (Array.isArray(liste) ? liste : []).forEach(function (roh) {
      const e = typeof roh === "string" ? { name: roh } : (roh || {});
      const name = String(e.name || "").trim().replace(/\s+/g, " ").slice(0, 24);
      if (!name || out.some(function (x) { return x.name === name; })) return;
      const info = botInfo(name);
      const bot = e.bot != null ? !!e.bot : !!info;
      if (bot) out.push({ name: name, bot: true, stufe: info ? info.stufe : 2 });
      else out.push({ name: name, bot: false, stufe: 0 });
    });
    return out;
  }

  function pokalRunden(anzahl) {
    return Number(anzahl) === 8 ? ["Viertelfinale", "Halbfinale", "Finale"] : ["Halbfinale", "Finale"];
  }

  function pokalRundenName(pokal, runde) {
    const namen = pokalRunden(pokal && Number(pokal.groesse) === 8 ? 8 : 4);
    return namen[runde] || ("Runde " + (Number(runde) + 1));
  }

  function pokalMischen(liste, rng) {
    const zufall = typeof rng === "function" ? rng : Math.random;
    const a = liste.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const r = Number(zufall());
      const j = Math.min(i, Math.max(0, Math.floor((isFinite(r) ? r : 0) * (i + 1))));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pokalSpielplan(teilnehmer, rng) {
    const liste = Array.isArray(teilnehmer) ? teilnehmer.filter(function (t) { return t && t.name; }) : [];
    const n = liste.length;
    if (n !== 4 && n !== 8) throw new Error("Ein K.o.-Turnier geht mit 4 oder 8 Teilnehmern.");
    const reihenfolge = pokalMischen(liste, rng);
    const runden = Math.log2(n);
    const matches = [];
    for (let r = 0; r < runden; r++) {
      const anzahl = n / Math.pow(2, r + 1);
      for (let pos = 0; pos < anzahl; pos++) {
        matches.push({ id: "p" + r + "-" + pos, runde: r, position: pos, a: null, b: null, legsA: 0, legsB: 0, sieger: null, ergebnis: null, spielId: null });
      }
    }
    for (let pos = 0; pos < n / 2; pos++) {
      const m = matches.find(function (x) { return x.runde === 0 && x.position === pos; });
      m.a = reihenfolge[pos * 2].name;
      m.b = reihenfolge[pos * 2 + 1].name;
    }
    return matches;
  }

  function pokalWeiter(pokal) {
    const ms = Array.isArray(pokal.matches) ? pokal.matches : [];
    if (!ms.length) return pokal;
    const runden = Math.max.apply(null, ms.map(function (m) { return m.runde; })) + 1;
    for (let r = 0; r < runden; r++) {
      const reihe = ms.filter(function (m) { return m.runde === r; }).sort(function (a, b) { return a.position - b.position; });
      reihe.forEach(function (m) {
        if (!m.sieger) return;
        if (r === runden - 1) { pokal.sieger = m.sieger; pokal.fertig = true; return; }
        const ziel = ms.find(function (x) { return x.runde === r + 1 && x.position === Math.floor(m.position / 2); });
        if (!ziel) return;
        if (m.position % 2 === 0) { if (!ziel.a) ziel.a = m.sieger; }
        else if (!ziel.b) ziel.b = m.sieger;
      });
    }
    if (!pokal.sieger) { pokal.sieger = null; pokal.fertig = false; }
    return pokal;
  }

  function pokalErstellen(o) {
    o = o || {};
    const groesse = Number(o.groesse) === 8 ? 8 : (Number(o.groesse) === 4 ? 4 : 0);
    if (!groesse) throw new Error("Ein K.o.-Turnier geht mit 4 oder 8 Teilnehmern.");
    const bestOf = [1, 3, 5].indexOf(Number(o.bestOf)) >= 0 ? Number(o.bestOf) : 0;
    if (!bestOf) throw new Error("Bitte Best of 1, 3 oder 5 Legs wählen.");
    const teilnehmer = pokalTeilnehmerSauber(o.teilnehmer);
    if (teilnehmer.length !== groesse) throw new Error("Bitte genau " + groesse + " Teilnehmer auswählen (jeder nur einmal).");
    if (!teilnehmer.some(function (t) { return !t.bot; })) throw new Error("Mindestens ein Mensch muss mitspielen.");
    const name = pokalNameSauber(o.name) || "K.o.-Turnier";
    return {
      id: neueId("pk"),
      name: name,
      groesse: groesse,
      bestOf: bestOf,
      startwert: 501,
      doubleOut: true,
      teilnehmer: teilnehmer,
      matches: pokalSpielplan(teilnehmer, o.rng),
      sieger: null,
      fertig: false,
      gespeichert: false,
      erstellt: jetzt(),
      beendet: null
    };
  }

  function pokalTeilnehmer(pokal, name) {
    return (pokal && Array.isArray(pokal.teilnehmer) ? pokal.teilnehmer : []).find(function (t) { return t && t.name === name; }) || null;
  }

  function pokalMatch(pokal, id) {
    return (pokal && Array.isArray(pokal.matches) ? pokal.matches : []).find(function (m) { return m && m.id === id; }) || null;
  }

  function pokalMatchBereit(m) {
    return !!(m && m.a && m.b && !m.sieger && !m.ergebnis);
  }

  function pokalWertSauber(w) {
    if (!w || typeof w !== "object") return null;
    let schnitt = null;
    if (w.schnitt != null && w.schnitt !== "") {
      const n = Number(w.schnitt);
      if (isFinite(n) && n >= 0 && n <= 180) schnitt = Math.round(n * 100) / 100;
    }
    return {
      legs: saisonZahlWert(w.legs, 30),
      schnitt: schnitt,
      genau180: saisonZahlWert(w.genau180, 99),
      hoechstesFinish: saisonZahlWert(w.hoechstesFinish, 180)
    };
  }

  function pokalWertAusSpieler(p) {
    const st = (p && p.stats) || {};
    const darts = Math.max(0, Math.floor(Number(st.darts) || 0));
    const punkte = Math.max(0, Number(st.punkte) || 0);
    return {
      legs: saisonZahlWert(p && p.legs, 30),
      schnitt: darts > 0 ? Math.round((punkte * 3 / darts) * 100) / 100 : null,
      genau180: saisonZahlWert(st.genau180, 99),
      hoechstesFinish: saisonZahlWert(st.hoechstesFinish, 180)
    };
  }

  function pokalErgebnis(pokal, matchId, o) {
    if (!pokal || typeof pokal !== "object" || !Array.isArray(pokal.matches)) return null;
    const m = pokalMatch(pokal, matchId);
    if (!pokalMatchBereit(m)) return null;
    o = o || {};
    const a = pokalWertSauber(o.a), b = pokalWertSauber(o.b);
    if (!a || !b) return null;
    const ziel = Math.ceil(Number(pokal.bestOf || 1) / 2);
    const hoch = Math.max(a.legs, b.legs), tief = Math.min(a.legs, b.legs);
    if (hoch < ziel || tief >= ziel || hoch === tief || hoch > 30) return null;
    const kopie = klon(pokal);
    const mm = pokalMatch(kopie, matchId);
    mm.legsA = a.legs; mm.legsB = b.legs;
    mm.sieger = a.legs > b.legs ? mm.a : mm.b;
    mm.ergebnis = {
      a: a, b: b,
      spielId: typeof o.spielId === "string" && o.spielId ? o.spielId : null,
      quelle: o.quelle === "simulation" ? "simulation" : "spiel",
      beendet: typeof o.beendet === "string" && o.beendet ? o.beendet : jetzt()
    };
    mm.spielId = mm.ergebnis.spielId;
    pokalWeiter(kopie);
    if (kopie.fertig && !kopie.beendet) kopie.beendet = mm.ergebnis.beendet;
    return kopie;
  }

  function pokalAusSpiel(pokal, matchId, spiel, quelle) {
    if (!pokal || !spiel || spiel.modus !== "x01" || spiel.sieger == null) return null;
    const m = pokalMatch(pokal, matchId);
    if (!pokalMatchBereit(m)) return null;
    const sp = Array.isArray(spiel.spieler) ? spiel.spieler : [];
    if (sp.length !== 2) return null;
    const n0 = sp[0] && sp[0].name, n1 = sp[1] && sp[1].name;
    const aIst0 = n0 === m.a && n1 === m.b;
    const aIst1 = n0 === m.b && n1 === m.a;
    if (!aIst0 && !aIst1) return null;
    const wA = pokalWertAusSpieler(sp[aIst0 ? 0 : 1]);
    const wB = pokalWertAusSpieler(sp[aIst0 ? 1 : 0]);
    return pokalErgebnis(pokal, matchId, { a: wA, b: wB, spielId: spiel.id || null, quelle: quelle === "simulation" ? "simulation" : "spiel", beendet: spiel.beendet || jetzt() });
  }

  function pokalMatchSpiel(pokal, matchId) {
    if (!pokal) return null;
    const m = pokalMatch(pokal, matchId);
    if (!pokalMatchBereit(m)) return null;
    const ta = pokalTeilnehmer(pokal, m.a), tb = pokalTeilnehmer(pokal, m.b);
    if (!ta || !tb) return null;
    return neuesSpiel({
      modus: "x01",
      spieler: [
        { name: ta.name, bot: ta.bot, stufe: ta.bot ? (ta.stufe || 2) : 0 },
        { name: tb.name, bot: tb.bot, stufe: tb.bot ? (tb.stufe || 2) : 0 }
      ],
      start: Number(pokal.startwert) === 301 ? 301 : 501,
      doubleOut: pokal.doubleOut !== false,
      doubleIn: false,
      legs: Math.ceil(Number(pokal.bestOf || 1) / 2),
      elo: true,
      wurfbild: false
    });
  }

  function pokalBotMatch(pokal, matchId, rng) {
    const m = pokalMatch(pokal, matchId);
    if (!pokalMatchBereit(m)) return null;
    const ta = pokalTeilnehmer(pokal, m.a), tb = pokalTeilnehmer(pokal, m.b);
    if (!ta || !tb || !ta.bot || !tb.bot) return null;
    let spiel = pokalMatchSpiel(pokal, matchId);
    if (!spiel) return null;
    const zufall = typeof rng === "function" ? rng : Math.random;
    let schutz = 0;
    while (spiel.sieger == null && schutz < 60000) {
      const r = wurf(spiel, botWurf(spiel, zufall));
      spiel = r.spiel;
      schutz += 1;
    }
    if (spiel.sieger == null) return null;
    const neu = pokalAusSpiel(pokal, matchId, spiel, "simulation");
    if (!neu) return null;
    return { pokal: neu, spiel: spiel };
  }

  function pokalSpielMerken(pokal, matchId, spielId) {
    if (!pokal || typeof pokal !== "object") return null;
    const kopie = klon(pokal);
    const m = pokalMatch(kopie, matchId);
    if (!m || m.sieger) return null;
    m.spielId = typeof spielId === "string" && spielId ? spielId : null;
    return kopie;
  }

  function pokalOffeneBots(pokal) {
    return (pokal && Array.isArray(pokal.matches) ? pokal.matches : []).filter(function (m) {
      if (!pokalMatchBereit(m)) return false;
      const ta = pokalTeilnehmer(pokal, m.a), tb = pokalTeilnehmer(pokal, m.b);
      return !!(ta && tb && ta.bot && tb.bot);
    }).map(function (m) { return m.id; });
  }

  function pokalFortschritt(pokal) {
    const ms = pokal && Array.isArray(pokal.matches) ? pokal.matches : [];
    const gesamt = ms.length;
    const gespielt = ms.filter(function (m) { return !!(m && m.sieger); }).length;
    let runde = -1;
    if (!(pokal && pokal.fertig)) {
      for (let r = 0; r < 4; r++) {
        if (ms.some(function (m) { return m.runde === r && !m.sieger; })) { runde = r; break; }
      }
    }
    return {
      gesamt: gesamt,
      gespielt: gespielt,
      offen: gesamt - gespielt,
      fertig: !!(pokal && pokal.fertig),
      runde: runde,
      rundeText: runde >= 0 ? pokalRundenName(pokal, runde) : "",
      sieger: pokal && pokal.sieger ? pokal.sieger : null
    };
  }

  function pokalBeste(pokal) {
    const werte = [];
    (pokal && Array.isArray(pokal.matches) ? pokal.matches : []).forEach(function (m) {
      if (!m || !m.ergebnis) return;
      [["a", m.a], ["b", m.b]].forEach(function (s) {
        const w = m.ergebnis[s[0]];
        if (w) werte.push({ name: s[1], wert: w });
      });
    });
    function bester(feld, positiv) {
      let b = null;
      werte.forEach(function (x) {
        const v = x.wert[feld];
        if (v == null || !isFinite(v)) return;
        if (positiv && !(v > 0)) return;
        if (!b || v > b.wert) b = { name: x.name, wert: v };
      });
      return b;
    }
    return {
      schnitt: bester("schnitt", true),
      max180: bester("genau180", true),
      finish: bester("hoechstesFinish", true),
      legs: bester("legs", false)
    };
  }

  function normalisierePokale(liste) {
    const out = [];
    const ids = {};
    (Array.isArray(liste) ? liste : []).forEach(function (roh) {
      if (!roh || typeof roh !== "object") return;
      const groesse = Number(roh.groesse) === 8 ? 8 : (Number(roh.groesse) === 4 ? 4 : 0);
      if (!groesse) return;
      const bestOf = [1, 3, 5].indexOf(Number(roh.bestOf)) >= 0 ? Number(roh.bestOf) : 1;
      const teilnehmer = pokalTeilnehmerSauber(roh.teilnehmer).slice(0, groesse);
      if (teilnehmer.length !== groesse) return;
      const namen = teilnehmer.map(function (t) { return t.name; });
      const runden = Math.log2(groesse);
      const rohMatches = Array.isArray(roh.matches) ? roh.matches : [];
      const matches = [];
      for (let r = 0; r < runden; r++) {
        const anzahl = groesse / Math.pow(2, r + 1);
        for (let pos = 0; pos < anzahl; pos++) {
          const id = "p" + r + "-" + pos;
          const alt = rohMatches.find(function (x) { return x && x.id === id; }) || {};
          matches.push({ id: id, runde: r, position: pos, a: null, b: null, legsA: 0, legsB: 0, sieger: null, ergebnis: null, spielId: null, _alt: alt });
        }
      }
      // Erste Runde: gespeicherte Paarung übernehmen, sonst freie Namen der Reihe nach auffüllen.
      const benutzt = {};
      const erste = matches.filter(function (m) { return m.runde === 0; });
      erste.forEach(function (m) {
        const alt = m._alt;
        ["a", "b"].forEach(function (seite) {
          const n = alt && typeof alt[seite] === "string" ? alt[seite] : "";
          if (n && namen.indexOf(n) >= 0 && !benutzt[n] && !(m.a === n || m.b === n)) { m[seite] = n; benutzt[n] = true; }
        });
      });
      erste.forEach(function (m) {
        ["a", "b"].forEach(function (seite) {
          if (m[seite]) return;
          const frei = namen.find(function (n) { return !benutzt[n]; });
          if (frei) { m[seite] = frei; benutzt[frei] = true; }
        });
      });
      const zwischen = { groesse: groesse, bestOf: bestOf, matches: matches };
      matches.forEach(function (m) {
        const alt = m._alt;
        if (!alt || !alt.sieger || !alt.ergebnis) return;
        const e = alt.ergebnis;
        const a = pokalWertSauber(e.a), b = pokalWertSauber(e.b);
        if (!a || !b) return;
        const ziel = Math.ceil(bestOf / 2);
        const hoch = Math.max(a.legs, b.legs), tief = Math.min(a.legs, b.legs);
        if (hoch < ziel || tief >= ziel || hoch === tief) return;
        if ((a.legs > b.legs ? m.a : m.b) !== alt.sieger) return;
        if (alt.sieger !== m.a && alt.sieger !== m.b) return;
        m.legsA = a.legs; m.legsB = b.legs;
        m.sieger = alt.sieger;
        m.ergebnis = {
          a: a, b: b,
          spielId: typeof e.spielId === "string" && e.spielId ? e.spielId : null,
          quelle: e.quelle === "simulation" ? "simulation" : "spiel",
          beendet: typeof e.beendet === "string" && e.beendet ? e.beendet : null
        };
        m.spielId = m.ergebnis.spielId;
        const weiterZiel = matches.find(function (x) { return x.runde === m.runde + 1 && x.position === Math.floor(m.position / 2); });
        if (weiterZiel) {
          if (m.position % 2 === 0) weiterZiel.a = alt.sieger; else weiterZiel.b = alt.sieger;
        }
      });
      matches.forEach(function (m) { delete m._alt; });
      const kopie = {
        id: typeof roh.id === "string" && roh.id && !ids[roh.id] ? roh.id : neueId("pk"),
        name: pokalNameSauber(roh.name) || "K.o.-Turnier",
        groesse: groesse,
        bestOf: bestOf,
        startwert: 501,
        doubleOut: true,
        teilnehmer: teilnehmer,
        matches: matches,
        sieger: null,
        fertig: false,
        gespeichert: roh.gespeichert === true,
        erstellt: typeof roh.erstellt === "string" && roh.erstellt ? roh.erstellt : jetzt(),
        beendet: null
      };
      pokalWeiter(kopie);
      const finale = matches[matches.length - 1];
      if (kopie.fertig && finale && finale.ergebnis) kopie.beendet = finale.ergebnis.beendet || null;
      ids[kopie.id] = true;
      out.push(kopie);
    });
    return out.slice(-POKAL_ANZAHL_MAX);
  }

  /* ---------- Runde 4.22: Wurf-Analyse aus Pose-Punkten (MediaPipe Pose, 33 Punkte) ----------
     Alle Werte kommen nur aus den erkannten 2D-Körperpunkten: Handgelenk, Ellbogen,
     Schultern, Nase. Es gibt keine Schätzung von Dartflug, Tempo in km/h oder
     Board-Treffern. Der Release ist als höchster Punkt des Handgelenks in der
     Aufnahme definiert; das steht auch in der Oberfläche. */

  const WURF_SICHT_MIN = 0.35;
  const WURF_GELENKE = [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
  const WURF_KNOCHEN = [
    [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
    [23, 25], [25, 27], [27, 29], [29, 31], [27, 31], [24, 26], [26, 28], [28, 30], [30, 32], [28, 32],
    [11, 7], [12, 8], [7, 0], [8, 0], [0, 2], [0, 5]
  ];
  const WURF_IDX = { nase: 0, schulterLinks: 11, schulterRechts: 12, ellbogenLinks: 13, ellbogenRechts: 14, handgelenkLinks: 15, handgelenkRechts: 16 };

  function wurfSichtVon(p) {
    if (!Array.isArray(p) || p.length < 3) return 1;
    const s = Number(p[2]);
    return isFinite(s) ? Math.max(0, Math.min(1, s)) : 0;
  }

  function wurfPunktPx(p, breite, hoehe, schwelle) {
    if (!Array.isArray(p) || p.length < 2) return null;
    const x = Number(p[0]), y = Number(p[1]);
    if (!isFinite(x) || !isFinite(y)) return null;
    if (wurfSichtVon(p) < (schwelle == null ? WURF_SICHT_MIN : schwelle)) return null;
    return [x * breite, y * hoehe];
  }

  function wurfWinkel(a, b, c) {
    const v1 = [a[0] - b[0], a[1] - b[1]];
    const v2 = [c[0] - b[0], c[1] - b[1]];
    const l1 = Math.hypot(v1[0], v1[1]), l2 = Math.hypot(v2[0], v2[1]);
    if (l1 < 1e-6 || l2 < 1e-6) return null;
    const cos = Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (l1 * l2)));
    return Math.acos(cos) * 180 / Math.PI;
  }

  function wurfMedian(arr) {
    if (!arr.length) return 0;
    const s = arr.slice().sort(function (a, b) { return a - b; });
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function wurfFmt(x, n, sprache) {
    const s = Number(x).toFixed(n);
    return sprache === "de" ? s.replace(".", ",") : s;
  }

  function wurfTipp(bereich, gut, de, en) {
    return { bereich: bereich, gut: !!gut, de: de, en: en };
  }

  function wurfTippsBauen(f, ellbogenFehlt, nachFehlt) {
    const tipps = [];
    function de(x, n) { return wurfFmt(x, n, "de"); }
    function en(x, n) { return wurfFmt(x, n, "en"); }
    if (!f.sicher) {
      tipps.push(wurfTipp("hinweis", false,
        "Die Pose wurde nur unsicher erkannt (Sichtbarkeit ca. " + de(f.sichtbarkeit, 2) + " von 1). Stell dich ganz ins Bild, sorge für Licht und wirf noch einmal.",
        "Pose recognition was uncertain (visibility about " + en(f.sichtbarkeit, 2) + " of 1). Stand fully in frame, add light and throw again."));
    }
    if (f.knicke === 0) {
      tipps.push(wurfTipp("gleichmaessig", true,
        "Der Handpfad war gleichmäßig: keine scharfen Richtungswechsel bis zum Release.",
        "Your hand path was smooth: no sharp changes of direction up to release."));
    } else {
      const umwegDe = f.umweg >= 1.2 ? " und einen Umweg (Pfad ca. " + de(f.umweg, 1) + "-mal so lang wie die direkte Strecke)" : "";
      const umwegEn = f.umweg >= 1.2 ? " and a detour (path about " + en(f.umweg, 1) + " times the direct distance)" : "";
      tipps.push(wurfTipp("gleichmaessig", false,
        "Im Handpfad gab es " + f.knicke + (f.knicke === 1 ? " scharfen Richtungswechsel" : " scharfe Richtungswechsel") + umwegDe + ". Führ die Hand in einem gleichmäßigen Zug.",
        "The hand path had " + f.knicke + " sharp change" + (f.knicke === 1 ? "" : "s") + " of direction" + umwegEn + ". Move your hand in one smooth motion."));
    }
    if (f.tempoAnteil != null) {
      if (f.tempoAnteil < 0.65) {
        const proz = Math.round(f.tempoAnteil * 100);
        tipps.push(wurfTipp("handgelenk", false,
          "Das Handgelenk wurde vor dem Release wieder langsamer (ca. " + proz + " % der Höchstgeschwindigkeit). Beschleunige bis zum Release durch.",
          "The wrist slowed down again before release (about " + proz + " % of top speed). Keep accelerating through release."));
      } else if (f.tempoMax > 0.05) {
        tipps.push(wurfTipp("handgelenk", true,
          "Das Handgelenk blieb bis zum Release schnell (ca. " + de(f.tempoRelease, 1) + " Schulterbreiten pro Sekunde). Gut durchgezogen.",
          "The wrist stayed fast up to release (about " + en(f.tempoRelease, 1) + " shoulder widths per second). Good acceleration through the throw."));
      }
    }
    if (f.releaseHoehe === "unterSchulter") {
      tipps.push(wurfTipp("handgelenk", false,
        "Das Handgelenk kam beim Release nur bis unter die Schulter. Führ es höher Richtung Auge.",
        "At release the wrist only reached below shoulder height. Bring it higher towards eye level."));
    } else if (f.releaseHoehe === "zwischen") {
      tipps.push(wurfTipp("handgelenk", true,
        "Das Handgelenk war beim Release zwischen Schulter und Augen, eine ruhige Höhe.",
        "At release the wrist was between shoulder and eye level, a calm height."));
    } else if (f.releaseHoehe === "ueberAuge") {
      tipps.push(wurfTipp("handgelenk", true,
        "Das Handgelenk war beim Release über Augenhöhe.",
        "At release the wrist was above eye level."));
    }
    if (ellbogenFehlt) {
      tipps.push(wurfTipp("hinweis", false,
        "Der Ellbogen war beim Release nicht sicher sichtbar, deshalb gibt es keinen Tipp zur Armhaltung.",
        "The elbow was not clearly visible at release, so there is no tip about arm position."));
    } else if (f.ellbogen < 140) {
      tipps.push(wurfTipp("arm", false,
        "Der Ellbogen blieb beim Release gebeugt (ca. " + de(f.ellbogen, 0) + "°). Streck den Arm zum Release weiter aus.",
        "The elbow stayed bent at release (about " + en(f.ellbogen, 0) + "°). Extend your arm more towards release."));
    } else if (f.ellbogen <= 160) {
      tipps.push(wurfTipp("arm", true,
        "Der Arm war beim Release fast gestreckt (ca. " + de(f.ellbogen, 0) + "°).",
        "At release the arm was almost straight (about " + en(f.ellbogen, 0) + "°)."));
    } else {
      tipps.push(wurfTipp("arm", true,
        "Der Arm war beim Release gut gestreckt (ca. " + de(f.ellbogen, 0) + "°).",
        "At release the arm was well extended (about " + en(f.ellbogen, 0) + "°)."));
    }
    if (nachFehlt) {
      tipps.push(wurfTipp("hinweis", false,
        "Das Nachschwingen nach dem Release war nicht messbar (Hand aus dem Bild oder Aufnahme zu früh beendet).",
        "Follow-through after release could not be measured (hand out of frame or recording ended too early)."));
    } else if (f.nachschwingenAnteil < 0.15 || f.nachschwingen < 0.15) {
      tipps.push(wurfTipp("vorne", false,
        "Nach dem Release bewegte sich die Hand kaum weiter. Lass sie zum Ziel hin nachschwingen.",
        "After release the hand barely kept moving. Let it follow through towards the target."));
    } else {
      tipps.push(wurfTipp("vorne", true,
        "Die Hand schwang nach dem Release noch ca. " + de(f.nachschwingen, 1) + " Schulterbreiten weiter. Gut nachgezogen.",
        "After release the hand kept moving for about " + en(f.nachschwingen, 1) + " shoulder widths. Good follow-through."));
    }
    return tipps;
  }

  function wurfAuswerten(frames, optionen) {
    const opt = optionen || {};
    const breite = Number(opt.breite) > 0 ? Number(opt.breite) : 640;
    const hoehe = Number(opt.hoehe) > 0 ? Number(opt.hoehe) : 480;
    function leer(grund) {
      return { ok: false, grund: grund, sicher: false, tipps: [], wurfhand: "", sichtbarkeit: 0, bild: { breite: breite, hoehe: hoehe } };
    }
    const roh = [];
    if (Array.isArray(frames)) {
      frames.forEach(function (f) {
        if (!f || !isFinite(Number(f.t))) return;
        roh.push({ t: Number(f.t), punkte: Array.isArray(f.punkte) ? f.punkte : [] });
      });
    }
    roh.sort(function (a, b) { return a.t - b.t; });
    if (roh.length < 4) return leer("zu_kurz");

    function armStrecke(idx) {
      let len = 0, n = 0, prev = null;
      roh.forEach(function (f) {
        const p = wurfPunktPx(f.punkte[idx], breite, hoehe);
        if (!p) { prev = null; return; }
        n++;
        if (prev) len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
        prev = p;
      });
      return { len: len, n: n };
    }
    const links = armStrecke(WURF_IDX.handgelenkLinks);
    const rechts = armStrecke(WURF_IDX.handgelenkRechts);
    const linksOk = links.n >= 4, rechtsOk = rechts.n >= 4;
    if (!linksOk && !rechtsOk) return leer("keine_pose");
    const seite = (rechtsOk && (!linksOk || rechts.len >= links.len)) ? "rechts" : "links";
    const idxHand = seite === "rechts" ? WURF_IDX.handgelenkRechts : WURF_IDX.handgelenkLinks;
    const idxEllb = seite === "rechts" ? WURF_IDX.ellbogenRechts : WURF_IDX.ellbogenLinks;
    const idxSchulter = seite === "rechts" ? WURF_IDX.schulterRechts : WURF_IDX.schulterLinks;

    const schulterBreiten = [];
    roh.forEach(function (f) {
      const a = wurfPunktPx(f.punkte[WURF_IDX.schulterLinks], breite, hoehe);
      const b = wurfPunktPx(f.punkte[WURF_IDX.schulterRechts], breite, hoehe);
      if (a && b) {
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (d > 1) schulterBreiten.push(d);
      }
    });
    const sbRoh = wurfMedian(schulterBreiten);
    const sb = sbRoh > 1 ? sbRoh : Math.min(breite, hoehe) * 0.3;
    const schulterAnteil = roh.length ? schulterBreiten.length / roh.length : 0;

    const proben = [];
    roh.forEach(function (f, i) {
      const p = wurfPunktPx(f.punkte[idxHand], breite, hoehe);
      if (p) proben.push({ i: i, t: f.t, x: p[0], y: p[1] });
    });
    const segmente = [];
    let laufend = [];
    proben.forEach(function (p) {
      /* 450 ms: erlaubt auch schwache Bildraten (ca. 2-3 fps), trennt aber echte Lücken. */
      if (laufend.length && p.t - laufend[laufend.length - 1].t > 450) {
        segmente.push(laufend);
        laufend = [];
      }
      laufend.push(p);
    });
    if (laufend.length) segmente.push(laufend);
    let seg = null, segWert = -1;
    segmente.forEach(function (s) {
      if (s.length < 4) return;
      let ymin = Infinity, ymax = -Infinity, len = 0;
      for (let k = 0; k < s.length; k++) {
        if (s[k].y < ymin) ymin = s[k].y;
        if (s[k].y > ymax) ymax = s[k].y;
        if (k) len += Math.hypot(s[k].x - s[k - 1].x, s[k].y - s[k - 1].y);
      }
      const wert = (ymax - ymin) + len * 0.25;
      if (wert > segWert) { segWert = wert; seg = s; }
    });
    if (!seg || seg.length < 4) return leer("keine_pose");

    const glatt = seg.map(function (p, k) {
      const a = seg[Math.max(0, k - 1)], b = seg[Math.min(seg.length - 1, k + 1)];
      return { i: p.i, t: p.t, x: (a.x + 2 * p.x + b.x) / 4, y: (a.y + 2 * p.y + b.y) / 4 };
    });
    let r = 0;
    for (let k = 1; k < glatt.length; k++) if (glatt[k].y < glatt[r].y) r = k;
    let s = 0;
    for (let k = 1; k <= r; k++) if (glatt[k].y > glatt[s].y) s = k;
    const hub = glatt[s].y - glatt[r].y;
    if (r - s < 1 || hub < 0.3 * sb) return leer("keine_bewegung");

    const vorPunkte = glatt.slice(s, r + 1);
    let lenPx = 0;
    for (let k = 1; k < vorPunkte.length; k++) lenPx += Math.hypot(vorPunkte[k].x - vorPunkte[k - 1].x, vorPunkte[k].y - vorPunkte[k - 1].y);
    const chordPx = Math.hypot(glatt[r].x - glatt[s].x, glatt[r].y - glatt[s].y);
    const laengeSb = lenPx / sb;
    const umweg = chordPx > 1 ? lenPx / chordPx : 1;
    let knicke = 0;
    for (let k = 1; k < vorPunkte.length - 1; k++) {
      const a = vorPunkte[k - 1], b = vorPunkte[k], c = vorPunkte[k + 1];
      const v1 = [b.x - a.x, b.y - a.y], v2 = [c.x - b.x, c.y - b.y];
      const l1 = Math.hypot(v1[0], v1[1]), l2 = Math.hypot(v2[0], v2[1]);
      if (l1 < 0.05 * sb || l2 < 0.05 * sb) continue;
      const w = Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (l1 * l2)))) * 180 / Math.PI;
      if (w >= 55) knicke++;
    }
    const gleichmaessig = Math.max(0, Math.min(1, 1 - knicke * 0.25 - Math.max(0, umweg - 1.08) * 0.6));

    function winkelBei(zielIdx, fensterMs) {
      const t0 = glatt[zielIdx].t;
      let best = null, bestAbw = Infinity;
      roh.forEach(function (f) {
        const d = Math.abs(f.t - t0);
        if (d > fensterMs || d >= bestAbw) return;
        const sch = wurfPunktPx(f.punkte[idxSchulter], breite, hoehe);
        const ell = wurfPunktPx(f.punkte[idxEllb], breite, hoehe);
        const han = wurfPunktPx(f.punkte[idxHand], breite, hoehe);
        if (!sch || !ell || !han) return;
        const w = wurfWinkel(sch, ell, han);
        if (w == null) return;
        best = w;
        bestAbw = d;
      });
      return best;
    }
    const ellbogen = winkelBei(r, 160);
    const ellbogenStart = winkelBei(s, 160);

    const fr = roh[glatt[r].i];
    const nase = wurfPunktPx(fr.punkte[WURF_IDX.nase], breite, hoehe);
    const schL = wurfPunktPx(fr.punkte[WURF_IDX.schulterLinks], breite, hoehe);
    const schR = wurfPunktPx(fr.punkte[WURF_IDX.schulterRechts], breite, hoehe);
    let lage = "unklar";
    if (schL && schR) {
      const schMitteY = (schL[1] + schR[1]) / 2;
      if (nase) lage = glatt[r].y < nase[1] ? "ueberAuge" : (glatt[r].y <= schMitteY ? "zwischen" : "unterSchulter");
      else lage = glatt[r].y <= schMitteY ? "zwischen" : "unterSchulter";
    }

    let tempoMax = 0;
    for (let k = 1; k < vorPunkte.length; k++) {
      const dt = (vorPunkte[k].t - vorPunkte[k - 1].t) / 1000;
      if (dt <= 0.004) continue;
      const v = Math.hypot(vorPunkte[k].x - vorPunkte[k - 1].x, vorPunkte[k].y - vorPunkte[k - 1].y) / sb / dt;
      if (v > tempoMax) tempoMax = v;
    }
    const letzteTempi = [];
    for (let k = Math.max(1, vorPunkte.length - 2); k < vorPunkte.length; k++) {
      const dt = (vorPunkte[k].t - vorPunkte[k - 1].t) / 1000;
      if (dt <= 0.004) continue;
      letzteTempi.push(Math.hypot(vorPunkte[k].x - vorPunkte[k - 1].x, vorPunkte[k].y - vorPunkte[k - 1].y) / sb / dt);
    }
    const tempoRelease = letzteTempi.length ? letzteTempi.reduce(function (a, b) { return a + b; }, 0) / letzteTempi.length : 0;
    const tempoAnteil = tempoMax > 0.05 ? tempoRelease / tempoMax : null;

    let nachPx = 0, nachTiefePx = 0, nachAnzahl = 0, nachT = 0;
    for (let k = r + 1; k < glatt.length; k++) {
      if (glatt[k].t - glatt[r].t > 650) break;
      nachAnzahl++;
      nachT = glatt[k].t - glatt[r].t;
      const d = Math.hypot(glatt[k].x - glatt[r].x, glatt[k].y - glatt[r].y);
      if (d > nachTiefePx) nachTiefePx = d;
      nachPx += Math.hypot(glatt[k].x - glatt[k - 1].x, glatt[k].y - glatt[k - 1].y);
    }
    const nachMessen = nachAnzahl >= 2;
    const nachschwingen = nachMessen ? nachTiefePx / sb : null;
    const nachschwingenAnteil = nachMessen && lenPx > 0 ? nachTiefePx / lenPx : null;

    let sichtSumme = 0, sichtN = 0;
    [fr.punkte[0], fr.punkte[11], fr.punkte[12], fr.punkte[idxEllb], fr.punkte[idxHand]].forEach(function (p) {
      if (Array.isArray(p) && p.length >= 3 && isFinite(Number(p[2]))) {
        sichtSumme += wurfSichtVon(p);
        sichtN++;
      }
    });
    const sichtRelease = sichtN ? sichtSumme / sichtN : 0;
    const sichtAnteil = roh.length ? proben.length / roh.length : 0;
    const sichtbarkeit = Math.max(0, Math.min(1, 0.5 * sichtRelease + 0.25 * sichtAnteil + 0.25 * schulterAnteil));
    const sicher = sichtbarkeit >= 0.55 && sichtRelease >= 0.4 && sichtAnteil >= 0.5;

    const pfadRoh = vorPunkte.map(function (p) { return [p.x / breite, p.y / hoehe]; });
    let pfad = pfadRoh;
    if (pfadRoh.length > 60) {
      pfad = [];
      for (let k = 0; k < 60; k++) pfad.push(pfadRoh[Math.round(k * (pfadRoh.length - 1) / 59)]);
    }
    const skelett = fr.punkte.map(function (p) {
      if (!Array.isArray(p)) return [0, 0, 0];
      return [Number(p[0]) || 0, Number(p[1]) || 0, p.length >= 3 && isFinite(Number(p[2])) ? wurfSichtVon(p) : 1];
    });

    const ergebnis = {
      ok: true,
      grund: "",
      sicher: sicher,
      sichtbarkeit: Math.round(sichtbarkeit * 1000) / 1000,
      sichtRelease: Math.round(sichtRelease * 1000) / 1000,
      sichtAnteil: Math.round(sichtAnteil * 1000) / 1000,
      wurfhand: seite,
      bild: { breite: breite, hoehe: hoehe },
      pfad: pfad,
      startPunkt: [glatt[s].x / breite, glatt[s].y / hoehe],
      releasePunkt: [glatt[r].x / breite, glatt[r].y / hoehe],
      releaseBild: [Math.round(glatt[r].x * 10) / 10, Math.round(glatt[r].y * 10) / 10],
      schulterBreite: Math.round(sb * 10) / 10,
      skelett: skelett,
      releaseT: Math.round(glatt[r].t),
      dauerMs: Math.round(glatt[r].t - glatt[s].t),
      laengeSb: Math.round(laengeSb * 100) / 100,
      umweg: Math.round(umweg * 100) / 100,
      knicke: knicke,
      gleichmaessig: Math.round(gleichmaessig * 1000) / 1000,
      ellbogen: ellbogen == null ? null : Math.round(ellbogen * 10) / 10,
      ellbogenStart: ellbogenStart == null ? null : Math.round(ellbogenStart * 10) / 10,
      releaseHoehe: lage,
      tempoMax: Math.round(tempoMax * 100) / 100,
      tempoRelease: Math.round(tempoRelease * 100) / 100,
      tempoAnteil: tempoAnteil == null ? null : Math.round(tempoAnteil * 1000) / 1000,
      nachschwingen: nachschwingen == null ? null : Math.round(nachschwingen * 100) / 100,
      nachschwingenAnteil: nachschwingenAnteil == null ? null : Math.round(nachschwingenAnteil * 1000) / 1000,
      nachschwingenMs: Math.round(nachT)
    };
    ergebnis.tipps = wurfTippsBauen(ergebnis, ellbogen == null, nachschwingen == null);
    return ergebnis;
  }

  function wurfVergleichen(aktuell, referenz) {
    if (!aktuell || !referenz || !aktuell.ok || !referenz.ok) return { ok: false, tipps: [], abstandSb: null };
    const tipps = [];
    function de(x, n) { return wurfFmt(x, n, "de"); }
    function en(x, n) { return wurfFmt(x, n, "en"); }
    const dK = aktuell.knicke - referenz.knicke;
    if (dK < 0) {
      tipps.push(wurfTipp("gleichmaessig", true,
        "Der aktuelle Pfad hatte weniger scharfe Richtungswechsel als der Vergleich (" + aktuell.knicke + " statt " + referenz.knicke + ").",
        "The current path had fewer sharp changes of direction than the comparison (" + aktuell.knicke + " instead of " + referenz.knicke + ")."));
    } else if (dK > 0) {
      tipps.push(wurfTipp("gleichmaessig", false,
        "Der aktuelle Pfad hatte mehr scharfe Richtungswechsel als der Vergleich (" + aktuell.knicke + " statt " + referenz.knicke + "). Führ die Hand ruhiger.",
        "The current path had more sharp changes of direction than the comparison (" + aktuell.knicke + " instead of " + referenz.knicke + "). Keep the hand calmer."));
    } else {
      tipps.push(wurfTipp("gleichmaessig", true,
        "Beide Pfade hatten gleich viele scharfe Richtungswechsel (" + aktuell.knicke + ").",
        "Both paths had the same number of sharp changes of direction (" + aktuell.knicke + ")."));
    }
    const verh = referenz.laengeSb > 0 ? aktuell.laengeSb / referenz.laengeSb : 1;
    if (verh >= 0.8 && verh <= 1.25) {
      tipps.push(wurfTipp("handgelenk", true,
        "Die Pfadlängen waren ähnlich (ca. " + de(aktuell.laengeSb, 1) + " und " + de(referenz.laengeSb, 1) + " Schulterbreiten).",
        "The path lengths were similar (about " + en(aktuell.laengeSb, 1) + " and " + en(referenz.laengeSb, 1) + " shoulder widths)."));
    } else {
      tipps.push(wurfTipp("handgelenk", false,
        "Der aktuelle Pfad war ca. " + de(verh, 1) + "-mal so lang wie der Vergleich (" + de(aktuell.laengeSb, 1) + " statt " + de(referenz.laengeSb, 1) + " Schulterbreiten).",
        "The current path was about " + en(verh, 1) + " times as long as the comparison (" + en(aktuell.laengeSb, 1) + " instead of " + en(referenz.laengeSb, 1) + " shoulder widths)."));
    }
    if (aktuell.ellbogen != null && referenz.ellbogen != null) {
      const dE = aktuell.ellbogen - referenz.ellbogen;
      if (dE >= 8) {
        tipps.push(wurfTipp("arm", true,
          "Der Arm war beim Release gerader als im Vergleich (ca. " + de(aktuell.ellbogen, 0) + "° statt " + de(referenz.ellbogen, 0) + "°).",
          "At release the arm was straighter than in the comparison (about " + en(aktuell.ellbogen, 0) + "° instead of " + en(referenz.ellbogen, 0) + "°)."));
      } else if (dE <= -8) {
        tipps.push(wurfTipp("arm", false,
          "Der Arm war beim Release gebeugter als im Vergleich (ca. " + de(aktuell.ellbogen, 0) + "° statt " + de(referenz.ellbogen, 0) + "°).",
          "At release the arm was more bent than in the comparison (about " + en(aktuell.ellbogen, 0) + "° instead of " + en(referenz.ellbogen, 0) + "°)."));
      } else {
        tipps.push(wurfTipp("arm", true,
          "Der Ellbogenwinkel war ähnlich (ca. " + de(aktuell.ellbogen, 0) + "° und " + de(referenz.ellbogen, 0) + "°).",
          "The elbow angle was similar (about " + en(aktuell.ellbogen, 0) + "° and " + en(referenz.ellbogen, 0) + "°)."));
      }
    }
    const sbMittel = (aktuell.schulterBreite + referenz.schulterBreite) / 2 || 1;
    const abstandPx = Math.hypot(aktuell.releaseBild[0] - referenz.releaseBild[0], aktuell.releaseBild[1] - referenz.releaseBild[1]);
    const abstandSb = abstandPx / sbMittel;
    const dySb = (referenz.releaseBild[1] - aktuell.releaseBild[1]) / sbMittel;
    let lageDe = "", lageEn = "";
    if (Math.abs(dySb) >= 0.2) {
      lageDe = " Das Handgelenk war beim Release ca. " + de(Math.abs(dySb), 1) + " Schulterbreiten " + (dySb > 0 ? "höher" : "tiefer") + " als im Vergleich.";
      lageEn = " At release the wrist was about " + en(Math.abs(dySb), 1) + " shoulder widths " + (dySb > 0 ? "higher" : "lower") + " than in the comparison.";
    }
    if (abstandSb <= 0.5) {
      tipps.push(wurfTipp("vorne", true,
        "Die Release-Punkte lagen nah beieinander (ca. " + de(abstandSb, 1) + " Schulterbreiten auseinander)." + lageDe,
        "The release points were close together (about " + en(abstandSb, 1) + " shoulder widths apart)." + lageEn));
    } else {
      tipps.push(wurfTipp("vorne", false,
        "Der Release-Punkt lag ca. " + de(abstandSb, 1) + " Schulterbreiten neben dem Vergleich. Achte auf denselben Stand." + lageDe,
        "The release point was about " + en(abstandSb, 1) + " shoulder widths away from the comparison. Keep the same stance." + lageEn));
    }
    if (aktuell.nachschwingen != null && referenz.nachschwingen != null) {
      const dN = aktuell.nachschwingen - referenz.nachschwingen;
      if (dN >= 0.15) {
        tipps.push(wurfTipp("vorne", true,
          "Das Nachschwingen war stärker als im Vergleich (ca. " + de(aktuell.nachschwingen, 1) + " statt " + de(referenz.nachschwingen, 1) + " Schulterbreiten).",
          "The follow-through was stronger than in the comparison (about " + en(aktuell.nachschwingen, 1) + " instead of " + en(referenz.nachschwingen, 1) + " shoulder widths)."));
      } else if (dN <= -0.15) {
        tipps.push(wurfTipp("vorne", false,
          "Das Nachschwingen war schwächer als im Vergleich (ca. " + de(aktuell.nachschwingen, 1) + " statt " + de(referenz.nachschwingen, 1) + " Schulterbreiten).",
          "The follow-through was weaker than in the comparison (about " + en(aktuell.nachschwingen, 1) + " instead of " + en(referenz.nachschwingen, 1) + " shoulder widths)."));
      }
    }
    return { ok: true, tipps: tipps, abstandSb: Math.round(abstandSb * 100) / 100 };
  }

  function wurfBester(wuerfe) {
    if (!Array.isArray(wuerfe)) return -1;
    let best = -1, bestW = -1;
    wuerfe.forEach(function (w, i) {
      if (!w || !w.ok) return;
      const wert = Number(w.gleichmaessig) || 0;
      if (wert > bestW) { bestW = wert; best = i; }
    });
    return best;
  }

  /* ---------- Runde 4.23: Rollende Ziffern (Odometer) ----------
     Zerlegt eine Zahl in ihre Ziffern und sagt je Stelle, ob sie sich ändert und
     in welche Richtung gerollt wird: weniger Punkte = "runter", mehr = "hoch".
     Rechtsbündig ausgerichtet, damit die Einerstelle an derselben Stelle bleibt.
     Nur Ziffern, die sich wirklich ändern, bekommen rollt = true. */

  const ROLL_DAUER_MS = 380;

  function rollZerlegen(alt, neu) {
    const a = typeof alt === "number" ? String(alt) : String(alt == null ? "" : alt).trim();
    const b = typeof neu === "number" ? String(neu) : String(neu == null ? "" : neu).trim();
    if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return null;
    if (a === b) return null;
    const zahlA = Number(a), zahlB = Number(b);
    if (!isFinite(zahlA) || !isFinite(zahlB) || zahlA === zahlB) return null;
    const richtung = zahlB < zahlA ? "runter" : "hoch";
    const ziffern = [];
    const laenge = Math.max(a.length, b.length);
    for (let i = 0; i < laenge; i++) {
      const ja = i - (laenge - a.length);
      const jb = i - (laenge - b.length);
      const altZ = ja >= 0 ? a[ja] : null;
      const neuZ = jb >= 0 ? b[jb] : "";
      ziffern.push({ alt: altZ, neu: neuZ, rollt: altZ !== neuZ });
    }
    return { richtung: richtung, alt: a, neu: b, ziffern: ziffern };
  }

  return {
    SEGMENTE: SEGMENTE,
    CRICKET_ZAHLEN: CRICKET_ZAHLEN,
    UHR_ZIELE: UHR_ZIELE,
    KILLER_ZAHLEN: KILLER_ZAHLEN,
    KILLER_LEBEN: KILLER_LEBEN,
    WURFBILD_MODI: WURFBILD_MODI,
    HANDICAP_MAX_EXTRA: HANDICAP_MAX_EXTRA,
    MODUS_NAME: MODUS_NAME,
    modusName: modusName,
    istFesterModus: istFesterModus,
    BOT_STUFEN: BOT_STUFEN,
    BOT_REIHE: BOT_REIHE,
    PRO_BOTS: PRO_BOTS,
    PRO_BOT_HINWEIS: PRO_BOT_HINWEIS,
    PRO_FREIER_BOT: PRO_FREIER_BOT,
    EIGENE_BOTS_MAX: EIGENE_BOTS_MAX,
    EIGENE_BOT_AVG_MIN: EIGENE_BOT_AVG_MIN,
    EIGENE_BOT_AVG_MAX: EIGENE_BOT_AVG_MAX,
    botAvatar: botAvatar,
    coachAvatar: coachAvatar,
    eigeneBotDaten: eigeneBotDaten,
    normalisiereEigeneBots: normalisiereEigeneBots,
    setzeEigeneBots: setzeEigeneBots,
    eigeneBots: eigeneBots,
    eigeneBotBauen: eigeneBotBauen,
    eigeneBotInfo: eigeneBotInfo,
    istEigenerBot: istEigenerBot,
    botGesperrt: botGesperrt,
    botReihe: botReihe,
    proBots: proBots,
    botInfo: botInfo,
    istBotName: istBotName,
    botName: botName,
    botWurf: botWurf,
    feldAusWurf: feldAusWurf,
    ELO_START: ELO_START,
    eloStart: eloStart,
    eloErwartung: eloErwartung,
    eloBerechnen: eloBerechnen,
    eloHandicap: eloHandicap,
    eloVerlauf: eloVerlauf,
    eloLiga: eloLiga,
    eloLigen: eloLigen,
    klon: klon,
    dartLabel: dartLabel,
    dartWert: dartWert,
    istDoppel: istDoppel,
    checkout: checkout,
    checkoutWege: checkoutWege,
    checkoutPersoenlich: checkoutPersoenlich,
    checkoutDoppelInfo: checkoutDoppelInfo,
    trainingsplan: trainingsplan,
    normalisiereTrainingsplan: normalisiereTrainingsplan,
    trainingsplanFortschritt: trainingsplanFortschritt,
    trainingsplanSetzeErledigt: trainingsplanSetzeErledigt,
    trainingsplanNachSpiel: trainingsplanNachSpiel,
    headToHead: headToHead,
    headToHeadGegner: headToHeadGegner,
    BACKUP_FORMAT: BACKUP_FORMAT,
    backupBauen: backupBauen,
    backupPruefen: backupPruefen,
    qrSvg: qrSvg,
    neuesSpiel: neuesSpiel,
    dartsProAufnahme: dartsProAufnahme,
    leererWurfbild: leererWurfbild,
    wurfbildAuswerten: wurfbildAuswerten,
    wurfbildSpieler: wurfbildSpieler,
    undoZiel: undoZiel,
    korrigiereAufnahme: korrigiereAufnahme,
    revancheSpiel: revancheSpiel,
    weiterSpielen: weiterSpielen,
    wurf: wurf,
    wurfSerie: wurfSerie,
    archivEintrag: archivEintrag,
    statistik: statistik,
    spielReplay: spielReplay,
    spielAnalyse: spielAnalyse,
    erweiterteStatistik: erweiterteStatistik,
    COACH_STUFEN: COACH_STUFEN,
    COACH_LEKTIONEN: COACH_LEKTIONEN,
    coachLektion: coachLektion,
    coachLektionFrei: coachLektionFrei,
    COACH_FREI_ANZAHL: COACH_FREI_ANZAHL,
    COACH_FREI_TAGE: COACH_FREI_TAGE,
    COACH_FREI_IDS: COACH_FREI_IDS,
    normalisiereCoach: normalisiereCoach,
    coachFreiStand: coachFreiStand,
    coachAuffuellen: coachAuffuellen,
    coachVerbrauchen: coachVerbrauchen,
    coachLektionOffen: coachLektionOffen,
    duGegenLittler: duGegenLittler,
    exportCsv: exportCsv,
    exportPdf: exportPdf,
    coachUebungAuswerten: coachUebungAuswerten,
    DAILY_STUFEN: DAILY_STUFEN,
    DAILY_POOLS: DAILY_POOLS,
    parseDatum: parseDatum,
    addTage: addTage,
    isoWoche: isoWoche,
    normalisiereDaily: normalisiereDaily,
    dailyAufgaben: dailyAufgaben,
    checkoutPruefen: checkoutPruefen,
    checkoutRouteText: checkoutRouteText,
    checkoutRouteErklaerung: checkoutRouteErklaerung,
    dailyTagGeloest: dailyTagGeloest,
    dailySerie: dailySerie,
    dailySerieStufe: dailySerieStufe,
    dailyErgebnisSpeichern: dailyErgebnisSpeichern,
    leererTag: leererTag,
    normalisiereAktivitaet: normalisiereAktivitaet,
    aktivitaetErfassen: aktivitaetErfassen,
    aktivitaetAusArchiv: aktivitaetAusArchiv,
    tagAktiv: tagAktiv,
    streakBerechnen: streakBerechnen,
    TAGESZIEL_ARTEN: TAGESZIEL_ARTEN,
    normalisiereTagesziel: normalisiereTagesziel,
    tageszielFortschritt: tageszielFortschritt,
    WOCHENLIGA_STUFEN: WOCHENLIGA_STUFEN,
    normalisiereWochenliga: normalisiereWochenliga,
    wochenligaSpieler: wochenligaSpieler,
    wochenligaPunkteDetail: wochenligaPunkteDetail,
    wochenligaPunkte: wochenligaPunkte,
    wochenligaAbschluss: wochenligaAbschluss,
    wochenligaFreunde: wochenligaFreunde,
    wochenligaTabelle: wochenligaTabelle,
    normalisiereGhosts: normalisiereGhosts,
    ghostKey: ghostKey,
    ghostAusSpiel: ghostAusSpiel,
    ghostBesser: ghostBesser,
    ghostSpeichern: ghostSpeichern,
    ghostsAktualisieren: ghostsAktualisieren,
    ghostFuer: ghostFuer,
    ghostStand: ghostStand,
    ghostErgebnis: ghostErgebnis,
    ghostVergleichAufnahmen: ghostVergleichAufnahmen,
    ghostDartsAusLog: ghostDartsAusLog,
    REKORD_ARTEN: REKORD_ARTEN,
    rekordArt: rekordArt,
    rekordText: rekordText,
    rekordeBerechnen: rekordeBerechnen,
    normalisiereRekorde: normalisiereRekorde,
    rekordeNeu: rekordeNeu,
    rekordeText: rekordeText,
    bestenlisteModus: bestenlisteModus,
    verlaufModi: verlaufModi,
    botKarten: botKarten,
    botKartenName: botKartenName,
    botRatingAusElo: botRatingAusElo,
    normalisiereBotKarten: normalisiereBotKarten,
    botKarteFrei: botKarteFrei,
    botKarteFreischalten: botKarteFreischalten,
    LIVE_FRAGE_SEKUNDEN: LIVE_FRAGE_SEKUNDEN,
    liveFragen: liveFragen,
    livePunkte: livePunkte,
    liveRangliste: liveRangliste,
    jahresrueckblick: jahresrueckblick,
    jahresrueckblickText: jahresrueckblickText,
    jahresMotto: jahresMotto,
    wrappedFolien: wrappedFolien,
    tagDatum: tagDatum,
    turnierErstellen: turnierErstellen,
    turnierStarten: turnierStarten,
    turnierAbbrechen: turnierAbbrechen,
    turnierErgebnis: turnierErgebnis,
    ligaTabelle: ligaTabelle,
    parseZahl: parseZahl,
    parseSprachBefehl: parseSprachBefehl,
    scoreZuDarts: scoreZuDarts,
    bustAusloesen: bustAusloesen,
    ZUG_ENDE_SEKUNDEN: ZUG_ENDE_SEKUNDEN,
    zugEndeStand: zugEndeStand,
    zugEndeInfo: zugEndeInfo,
    zugEndeDaily: zugEndeDaily,
    onlineLigaTabelle: onlineLigaTabelle,
    teamsMischen: teamsMischen,
    turnierCode: turnierCode,
    turnierAusCode: turnierAusCode,
    aufwaermRoutine: aufwaermRoutine,
    aufwaermNeueSitzung: aufwaermNeueSitzung,
    aufwaermWurf: aufwaermWurf,
    aufwaermSekunde: aufwaermSekunde,
    aufwaermBeenden: aufwaermBeenden,
    aufwaermBericht: aufwaermBericht,
    dartSetStatistik: dartSetStatistik,
    ABZEICHEN: ABZEICHEN,
    abzeichenInfo: abzeichenInfo,
    abzeichenNeu: abzeichenNeu,
    scorerUrlNormalisieren: scorerUrlNormalisieren,
    scorerStatusPruefen: scorerStatusPruefen,
    scorerWurfDart: scorerWurfDart,
    scorerWurfText: scorerWurfText,
    DRILLS: DRILLS,
    DOPPEL_LEITER: DOPPEL_LEITER,
    DRILL_ZIEL_ANZAHL: DRILL_ZIEL_ANZAHL,
    drillInfo: drillInfo,
    drillZiele: drillZiele,
    drillZielLabel: drillZielLabel,
    drillWertText: drillWertText,
    drillNeu: drillNeu,
    drillWurf: drillWurf,
    drillAuswerten: drillAuswerten,
    drillSpeichern: drillSpeichern,
    drillBest: drillBest,
    normalisiereDrills: normalisiereDrills,
    formkurve: formkurve,
    formkurveSpieler: formkurveSpieler,
    WOCHENZIELE: WOCHENZIELE,
    wochenzielInfo: wochenzielInfo,
    normalisiereWochenziele: normalisiereWochenziele,
    wochenzielWert: wochenzielWert,
    wochenzielFortschritt: wochenzielFortschritt,
    wochenzielSerie: wochenzielSerie,
    wochenzielSetzen: wochenzielSetzen,
    wochenzielPruefen: wochenzielPruefen,
    wochenDavor: wochenDavor,
    wochenDanach: wochenDanach,
    SAISON_MIN_SPIELER: SAISON_MIN_SPIELER,
    SAISON_MAX_SPIELER: SAISON_MAX_SPIELER,
    SAISON_PUNKTE_SIEG: SAISON_PUNKTE_SIEG,
    SAISON_PUNKTE_UNENTSCHIEDEN: SAISON_PUNKTE_UNENTSCHIEDEN,
    SAISON_ANZAHL_MAX: SAISON_ANZAHL_MAX,
    saisonDatumGueltig: saisonDatumGueltig,
    saisonSpielplan: saisonSpielplan,
    saisonErstellen: saisonErstellen,
    normalisiereSaisons: normalisiereSaisons,
    saisonSpielPasst: saisonSpielPasst,
    saisonErgebnisAusSpiel: saisonErgebnisAusSpiel,
    saisonErgebnisFuerPartie: saisonErgebnisFuerPartie,
    saisonSpielVerwendet: saisonSpielVerwendet,
    saisonPartieEintragen: saisonPartieEintragen,
    saisonPartieLeeren: saisonPartieLeeren,
    saisonFortschritt: saisonFortschritt,
    saisonTabelle: saisonTabelle,
    saisonBeste: saisonBeste,
    POKAL_GROESSEN: POKAL_GROESSEN,
    POKAL_BEST_OF: POKAL_BEST_OF,
    POKAL_ANZAHL_MAX: POKAL_ANZAHL_MAX,
    pokalErstellen: pokalErstellen,
    pokalSpielplan: pokalSpielplan,
    normalisierePokale: normalisierePokale,
    pokalErgebnis: pokalErgebnis,
    pokalAusSpiel: pokalAusSpiel,
    pokalMatchSpiel: pokalMatchSpiel,
    pokalBotMatch: pokalBotMatch,
    pokalSpielMerken: pokalSpielMerken,
    pokalOffeneBots: pokalOffeneBots,
    pokalFortschritt: pokalFortschritt,
    pokalBeste: pokalBeste,
    pokalRundenName: pokalRundenName,
    pokalTeilnehmer: pokalTeilnehmer,
    pokalMatch: pokalMatch,
    pokalMatchBereit: pokalMatchBereit,
    ROLL_DAUER_MS: ROLL_DAUER_MS,
    rollZerlegen: rollZerlegen,
    WURF_KNOCHEN: WURF_KNOCHEN,
    WURF_GELENKE: WURF_GELENKE,
    wurfAuswerten: wurfAuswerten,
    wurfVergleichen: wurfVergleichen,
    wurfBester: wurfBester
  };
});
