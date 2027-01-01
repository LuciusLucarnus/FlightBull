/* FlightBull – Oberfläche und Bedienung. */
(function () {
  "use strict";

  const L = window.Logik;
  const VISION = window.DartLokal && window.DartLokal.Vision ? window.DartLokal.Vision : null;
  const LiveTracker = window.DartLokal && window.DartLokal.LiveTracker ? window.DartLokal.LiveTracker : null;
  const KEY = "dart-abend-v1";
  const KEY_LAUFEND = "dart-abend-laufend-v1";
  const APP_NAME = "FlightBull";
  const VERSION = "4.18";
  const SPIEL_MODI = ["x01", "cricket", "clock", "killer", "elimination", "shanghai", "bobs27", "catch40", "training121", "x01-teams"];

  /* ---------- Design: ein einziges Design (FlightBull, Schwarz/Weiß/Rot) ---------- */
  const THEMEN = {
    flightbull: { name: "FlightBull", bg: "#08090a", karte: "#101113", akzent: "#e63e4a", gold: "#f4f5f7", text: "#f4f5f7" }
  };
  const LAYOUTS = { technik: "Technik" };
  const DESIGN_IDS = ["flightbull"];
  const DESIGN_STANDARD = "flightbull";
  const ALTE_DESIGN_IDS = ["wald-zeilen", "wald-kacheln", "lagune-zeilen", "lagune-kacheln", "mitternacht-zeilen", "mitternacht-kacheln", "sand-zeilen", "sand-kacheln"];
  const ONLINE_SESSION_KEY = "dart-abend-online-v1";
  const ONLINE_SERVER_KEY = "dart-abend-online-server";
  // Zentrale Stelle für den Online-Server: hier die echte Adresse eintragen (z. B. "https://flightbull.example"), dann ist Online wieder nutzbar.
  const ONLINE_SERVER_ADRESSE = "";
  const ONLINE_LAUFEND_KEY = "dart-abend-online-laufend-v1";
  const KEY_KAMERA_WAHL = "dart-abend-kamera-wahl-v1";
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.from((root || document).querySelectorAll(sel)); };

  // In der Android-App läuft alles direkt auf dem Handy.
  const LOKAL = !!window.DART_LOKAL;

  // Handy-Browser erkennen: Dort nutzt die App direkt die Kamera des Handys.
  const HANDY = (function () {
    try {
      if (LOKAL) return true;
      if (new URLSearchParams(location.search).get("handy") === "1") return true;
    } catch (e) {}
    const ua = navigator.userAgent || "";
    if (/Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(ua)) return true;
    return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  })();

  // Nach einem Neuladen oben starten, damit der Weiterspielen-Hinweis sichtbar ist.
  try { if (typeof history !== "undefined" && "scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  const S = {
    daten: null,
    tab: "spiel",
    tabVerlauf: [],
    letztesBild: null,
    startAnsicht: "home",
    kategorie: null,
    designOverride: null,
    botStufe: 2,
    botTimer: null,
    modus: "x01",
    start: 501,
    doubleOut: true,
    doubleIn: false,
    legs: 1,
    clockNurDoppel: false,
    cricketVariante: "standard",
    verfehlt121: "zurueck",
    auswahl: [],
    tuAuswahl: [],
    tuFormat: "ko",
    tuBestOf: 3,
    tuName: "",
    tuEingabe: "",
    eingabeName: "",
    kameraUrl: "",
    mult: 1,
    handicap: {},
    hcAuto: true,
    ergebnisKarte: null,
    fortsetzen: null,
    eloSpieler: "",
    formSpieler: "",
    drills: { ansicht: "liste", drill: null, zustand: null, startZeit: 0, ergebnis: null, mult: 1, stapel: [] },
    saison: { ansicht: "liste", detailId: null, form: null, partieId: null },
    korrektur: null,
    grossAnzeige: false,
    mehrOffen: false,
    zugende: null,
    zugTimer: null,
    heatSpieler: null,
    legMatch: null,
    undo: [],
    api: true,
    status: "Lokal gespeichert",
    statusZustand: "",
    info: null,
    kamera: null,
    kalib: null,
    scan: null,
    liveKamera: null,
    liveToken: 0,
    liveStartLaeuft: false,
    kameraSuche: false,
    kameraOffen: false,
    modalSchliessbar: true,
    modalFokusVorher: null,
    modalHistoryAktiv: false,
    modalBackIgnorieren: false,
    bestaetigen: null,
    toastAktion: null,
    timer: null,
    startWarnung: "",
    scanToken: 0,
    eloAktiv: true,
    tuElo: true,
    online: null,
    onlineServer: "",
    dartSetWahl: null,
    setEingabe: "",
    setArt: "eigen",
    aufwaerm: null,
    aufwaermAktiv: false,
    sprache: {
      unterstuetzt: !!(typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition)),
      aktiv: false,
      mikroAnfrage: false,
      mikroAnfrageId: 0,
      erkannt: "",
      feedback: "",
      fehler: false,
      lang: "de-DE",
      vorher: null
    },
    miniAktiv: false,
    teamAuswahl: null,
    teamModus: "zufall",
    teamErgebnis: null,
    tuCodeEingabe: "",
    turnierTeilen: null,
    pokal: { ansicht: "liste", detailId: null, form: null, frageOffen: false },
    scorerModus: false,
    scorer: {
      status: "getrennt",
      text: "Nicht verbunden",
      info: null,
      messwerte: null,
      vorschauUrl: "",
      letzter: null,
      hinweis: "",
      meldung: "",
      meldungArt: "",
      busy: false,
      verbunden: false
    },
    scorerStream: null,
    scorerLetzteId: null,
    coach: { ansicht: "liste", lektionId: null, uebung: null, ergebnis: null },
    daily: { ansicht: "liste", stufe: "leicht", darts: [], mult: 1, ergebnis: null },
    geistWahl: "",
    wrapped: null,
    proSeite: false,
    proFokus: "",
    exportInfo: null,
    rekordSpieler: "",
    rekordModus: "",
    neueRekorde: null,
    botFilter: "alle",
    botKatalogOffen: false,
    live: null,
    verlaufFilter: { spieler: "", modus: "", ergebnis: "" },
    replay: null,
    replayTimer: null,
    statFilter: { spieler: "", dartSet: "", modus: "", zeitraum: "gesamt", gegner: "" },
    h2hGegner: "",
    backupImport: null
  };

  let aufwaermTimer = null;

  /* ---------- Speichern ---------- */

  function setStatus(text, zustand) {
    S.status = text || "";
    S.statusZustand = zustand || "";
    const el = $("#speicher");
    if (el) {
      el.textContent = S.status;
      el.dataset.zustand = S.statusZustand;
    }
  }

  async function laden() {
    try {
      const r = await fetch("api/state", { cache: "no-store" });
      if (!r.ok) throw new Error("kein Server");
      const obj = await r.json();
      S.api = true;
      return obj;
    } catch (e) {
      S.api = false;
      try {
        return JSON.parse(localStorage.getItem(KEY) || "null");
      } catch (e2) {
        return null;
      }
    }
  }

  // Notfallkopie des laufenden Spiels: wird bei jeder Änderung sofort synchron
  // in localStorage geschrieben. Geht beim Neuladen/Schließen ein verzögerter
  // Server-POST verloren, stellt die App den neueren Stand daraus wieder her.
  function laufendNotfallLaden() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY_LAUFEND) || "null");
      if (o && typeof o === "object" && o.spiel && typeof o.spiel === "object") return o;
    } catch (e) {}
    return null;
  }

  function laufendNotfallLoeschen() {
    try { localStorage.removeItem(KEY_LAUFEND); } catch (e) {}
  }

  function laufendNotfallAnwenden(obj) {
    const daten = obj && typeof obj === "object" ? obj : {};
    const n = laufendNotfallLaden();
    if (!n) return daten;
    if (!n.spiel || n.spiel.sieger != null || !spielGueltig(n.spiel)) {
      laufendNotfallLoeschen();
      return daten;
    }
    const schonFertig = Array.isArray(daten.verlauf) && daten.verlauf.some(function (g) { return g && g.id === n.spiel.id; });
    if (schonFertig) {
      laufendNotfallLoeschen();
      return daten;
    }
    const laufend = daten.laufendesSpiel;
    let uebernehmen = false;
    if (!laufend) uebernehmen = true;
    else if (laufend.sieger == null && laufend.id && laufend.id === n.spiel.id) {
      uebernehmen = (Number(n.spiel.standZeit) || 0) > (Number(laufend.standZeit) || 0);
    }
    if (uebernehmen) daten.laufendesSpiel = n.spiel;
    return daten;
  }

  function laufendNotfallSchreiben() {
    if (!S.daten) return;
    const spiel = S.daten.laufendesSpiel;
    if (spiel && spiel.sieger == null) {
      try {
        spiel.standZeit = Date.now();
        localStorage.setItem(KEY_LAUFEND, JSON.stringify({ spiel: spiel, zeit: spiel.standZeit }));
      } catch (e) {}
    } else {
      laufendNotfallLoeschen();
    }
  }

  function speichernSofortSync() {
    if (!S.daten) return;
    laufendNotfallSchreiben();
    clearTimeout(S.timer);
    S.timer = null;
    const text = JSON.stringify(S.daten);
    try { localStorage.setItem(KEY, text); } catch (e) {}
    if (S.api) {
      try {
        fetch("api/state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: text,
          keepalive: true
        }).catch(function () {});
      } catch (e) {}
      setStatus("Lokal gespeichert");
    } else {
      setStatus("Im Browser gespeichert");
    }
  }

  function speichern() {
    if (!S.daten) return;
    laufendNotfallSchreiben();
    if (!S.api) {
      clearTimeout(S.timer);
      S.timer = null;
      try {
        localStorage.setItem(KEY, JSON.stringify(S.daten));
        setStatus("Im Browser gespeichert");
      } catch (e) {
        setStatus("Nicht gespeichert", "fehler");
      }
      return;
    }
    clearTimeout(S.timer);
    setStatus("Speichert …");
    S.timer = setTimeout(speichernJetzt, 400);
  }

  async function speichernJetzt() {
    if (!S.daten) return;
    clearTimeout(S.timer);
    S.timer = null;
    laufendNotfallSchreiben();
    const text = JSON.stringify(S.daten);
    if (!S.api) {
      try {
        localStorage.setItem(KEY, text);
        setStatus("Im Browser gespeichert");
      } catch (e) {
        setStatus("Nicht gespeichert", "fehler");
      }
      return;
    }
    try {
      const r = await fetch("api/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: text
      });
      if (!r.ok) throw new Error("Speichern fehlgeschlagen");
      try { localStorage.setItem(KEY, text); } catch (e) {}
      setStatus("Lokal gespeichert");
    } catch (e) {
      S.api = false;
      try {
        localStorage.setItem(KEY, text);
        setStatus("Nur im Browser gespeichert", "fehler");
      } catch (e2) {
        setStatus("Nicht gespeichert", "fehler");
      }
    }
  }

  // Wird von der Android-App beim Wechsel in den Hintergrund aufgerufen.
  window.__dartSofortSpeichern = function () {
    if (S.daten) {
      speichernSofortSync();
      return Promise.resolve();
    }
    return Promise.resolve();
  };

  function normalisiere(d) {
    const daten = d && typeof d === "object" ? d : {};
    daten.version = 1;
    daten.namen = Array.isArray(daten.namen)
      ? daten.namen.filter(function (n) { return typeof n === "string" && n.trim(); }).slice(0, 40)
      : [];
    daten.einstellungen = daten.einstellungen && typeof daten.einstellungen === "object" ? daten.einstellungen : {};
    const k = daten.einstellungen.kamera || {};
    daten.einstellungen.kamera = {
      art: k.art === "handy" ? "handy" : k.art === "usb" ? "usb" : "webcam",
      index: Number(k.index) || 0,
      url: String(k.url || "")
    };
    const sc = daten.einstellungen.scorer && typeof daten.einstellungen.scorer === "object" ? daten.einstellungen.scorer : {};
    daten.einstellungen.scorer = {
      url: L.scorerUrlNormalisieren(sc.url) || "http://127.0.0.1:8765"
    };
    const sp = daten.einstellungen.spiel && typeof daten.einstellungen.spiel === "object" ? daten.einstellungen.spiel : {};
    daten.einstellungen.spiel = {
      board: sp.board !== false,
      bilder: sp.bilder !== false,
      kamera: sp.kamera !== false,
      caller: sp.caller === true
    };
    // Standard für neue Spiele: Elo zählt, lässt sich aber bei jedem Spiel ausschalten.
    daten.einstellungen.elo = daten.einstellungen.elo !== false;
    // Optionales Wurfbild-Tracking: standardmäßig aus, jederzeit in den Einstellungen änderbar.
    daten.einstellungen.wurfbild = daten.einstellungen.wurfbild === true;
    // Optionaler Ton für 180 und bestes Leg: standardmäßig aus.
    daten.einstellungen.ton = daten.einstellungen.ton === true;
    daten.verlauf = Array.isArray(daten.verlauf)
      ? daten.verlauf.filter(function (g) { return g && Array.isArray(g.spieler); }).slice(0, 200)
      : [];
    daten.turnier = daten.turnier && typeof daten.turnier === "object" ? daten.turnier : null;
    daten.laufendesSpiel = daten.laufendesSpiel && typeof daten.laufendesSpiel === "object" ? daten.laufendesSpiel : null;
    if (Array.isArray(daten.dartSets)) {
      const gesehen = {};
      daten.dartSets = daten.dartSets.filter(function (x) {
        return x && typeof x === "object" && typeof x.name === "string" && x.name.trim();
      }).map(function (x, i) {
        let id = typeof x.id === "string" && x.id ? x.id : "set-" + i;
        if (gesehen[id]) id = id + "-" + i;
        gesehen[id] = true;
        return { id: id, name: x.name.trim().slice(0, 28), art: x.art === "leih" ? "leih" : "eigen" };
      }).slice(0, 20);
    } else {
      daten.dartSets = [{ id: "eigen", name: "Meine Darts", art: "eigen" }];
    }
    daten.abzeichen = Array.isArray(daten.abzeichen)
      ? daten.abzeichen.filter(function (b) { return b && typeof b.id === "string" && typeof b.spieler === "string"; }).slice(0, 300)
      : [];
    daten.onlineLigen = daten.onlineLigen && typeof daten.onlineLigen === "object" && !Array.isArray(daten.onlineLigen) ? daten.onlineLigen : {};
    daten.aufwaermBerichte = Array.isArray(daten.aufwaermBerichte) ? daten.aufwaermBerichte.slice(0, 10) : [];
    const proRoh = daten.pro && typeof daten.pro === "object" ? daten.pro : {};
    daten.pro = { aktiv: proRoh.aktiv === true, seit: typeof proRoh.seit === "string" ? proRoh.seit : null };
    daten.coach = L.normalisiereCoach(daten.coach);
    daten.eigeneBots = L.setzeEigeneBots(daten.eigeneBots);
    daten.trainingsplan = L.normalisiereTrainingsplan(daten.trainingsplan);
    delete daten.wetten;
    daten.daily = L.normalisiereDaily(daten.daily);
    daten.aktivitaet = L.normalisiereAktivitaet(daten.aktivitaet);
    daten.tagesziel = L.normalisiereTagesziel(daten.tagesziel);
    daten.wochenliga = L.normalisiereWochenliga(daten.wochenliga);
    daten.drills = L.normalisiereDrills(daten.drills);
    daten.saisons = L.normalisiereSaisons(daten.saisons);
    daten.pokale = L.normalisierePokale(daten.pokale);
    daten.wochenziele = L.normalisiereWochenziele(daten.wochenziele);
    daten.ghosts = L.normalisiereGhosts(daten.ghosts);
    delete daten.streakFreeze;
    daten.botKarten = L.normalisiereBotKarten(daten.botKarten);
    daten.rekorde = L.rekordeBerechnen(daten.verlauf);
    daten.einstellungen.design = designGueltig(daten.einstellungen.design) || DESIGN_STANDARD;
    return daten;
  }

  // Alte gespeicherte Design-IDs werden auf das neue Design abgebildet (kein Datenverlust).
  function designGueltig(id) {
    if (typeof id !== "string") return null;
    if (id === "flightbull") return "flightbull";
    if (ALTE_DESIGN_IDS.indexOf(id) >= 0) return "flightbull";
    return null;
  }

  function aktuellesDesign() {
    return designGueltig(S.designOverride) || (S.daten && designGueltig(S.daten.einstellungen.design)) || DESIGN_STANDARD;
  }

  function designName(id) {
    return THEMEN[designGueltig(id) || DESIGN_STANDARD].name;
  }

  function designAnwenden() {
    document.body.dataset.theme = "flightbull";
    document.body.dataset.layout = "technik";
    document.title = APP_NAME;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", "#08090a");
  }

  function spielGueltig(spiel) {
    if (!spiel || SPIEL_MODI.indexOf(spiel.modus) < 0) return false;
    if (!Array.isArray(spiel.spieler) || spiel.spieler.length < 2 || spiel.spieler.length > 8) return false;
    if (spiel.modus === "x01-teams" && spiel.spieler.length !== 4 && spiel.spieler.length !== 6) return false;
    if (spiel.modus === "elimination" && spiel.spieler.length < 3) return false;
    if (!Number.isInteger(spiel.aktiv) || spiel.aktiv < 0 || spiel.aktiv >= spiel.spieler.length) return false;
    if (!spiel.einstellungen || typeof spiel.einstellungen !== "object") return false;
    if (!Array.isArray(spiel.aufnahme) || spiel.aufnahme.length > 5) return false;
    return spiel.spieler.every(function (p) {
      if (!p || typeof p.name !== "string" || typeof p.punkte !== "number" || !isFinite(p.punkte)) return false;
      if (typeof p.legs !== "number" || !isFinite(p.legs)) return false;
      if (!p.stats || typeof p.stats !== "object") return false;
      if (p.extraDarts != null && (!Number.isInteger(p.extraDarts) || p.extraDarts < 0 || p.extraDarts > 2)) return false;
      const felder = ["aufnahmen", "darts", "punkte", "beste", "genau180", "ueber100", "checkouts", "checkoutVersuche", "hoechstesFinish"];
      if (!felder.every(function (k) { return typeof p.stats[k] === "number" && isFinite(p.stats[k]); })) return false;
      if (spiel.modus === "cricket" && (!p.marks || typeof p.marks !== "object")) return false;
      if ((spiel.modus === "clock" || L.istFesterModus(spiel.modus)) && (typeof p.ziel !== "number" || !isFinite(p.ziel))) return false;
      if (spiel.modus === "killer") {
        if (typeof p.leben !== "number" || !isFinite(p.leben)) return false;
        if (typeof p.zahl !== "number" || !isFinite(p.zahl)) return false;
      }
      return true;
    });
  }

  function turnierGueltig(t) {
    return !!t && Array.isArray(t.matches) && Array.isArray(t.spieler) && t.spieler.length >= 2;
  }

  /* ---------- Kleine Helfer ---------- */

  function datum(iso, mitZeit) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const opt = { day: "2-digit", month: "2-digit", year: "numeric" };
    if (mitZeit) { opt.hour = "2-digit"; opt.minute = "2-digit"; }
    return d.toLocaleString("de-DE", opt);
  }

  function legsText(legs) {
    return legs > 1 ? "Best of " + (legs * 2 - 1) : "Ein Leg";
  }

  function fokussiere(sel) {
    requestAnimationFrame(function () {
      const el = $(sel);
      if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {} }
    });
  }

  /* ---------- 4.1: kurze Haptik, Ansichtswechsel, Zahlen-Tick, Tabellen ---------- */
  let fbAnsichtTimer = null;
  const fbWertSnap = { schluessel: "" };
  const spSpielSnap = { schluessel: "", aktiv: -1, vorher: null };
  const SP_STAPEL_X = 8;
  const SP_STAPEL_Y = 5;

  // Weiche, kritisch gedämpfte Feder (Apple-Prinzip: damping 1.0, response ~0.4 s) als Keyframes.
  function spFederZustand(von, nach, s) {
    return {
      x: von.x + (nach.x - von.x) * s,
      y: von.y + (nach.y - von.y) * s,
      sx: von.sx + (nach.sx - von.sx) * s,
      sy: von.sy + (nach.sy - von.sy) * s
    };
  }

  function spFeder(el, von, nach, opt) {
    if (!el || typeof el.animate !== "function") return;
    opt = opt || {};
    const dauer = opt.dauer || 560;
    const response = opt.response || 0.4;
    const w = (2 * Math.PI) / response;
    const schritte = 24;
    const frames = [];
    for (let i = 0; i <= schritte; i++) {
      const anteil = i / schritte;
      const t = (dauer / 1000) * anteil;
      const s = 1 - (1 + w * t) * Math.exp(-w * t);
      const z = spFederZustand(von, nach, s);
      const frame = {
        offset: anteil,
        transform: "translate(" + z.x.toFixed(2) + "px," + z.y.toFixed(2) + "px) scale(" + z.sx.toFixed(4) + "," + z.sy.toFixed(4) + ")"
      };
      if (typeof opt.opacity === "function") frame.opacity = String(Math.max(0, Math.min(1, opt.opacity(s))));
      frames.push(frame);
    }
    try {
      const anim = el.animate(frames, { duration: dauer, delay: opt.verzoegerung || 0, easing: "linear", fill: "both" });
      if (anim && anim.finished && anim.finished.then) {
        anim.finished.then(function () { try { anim.cancel(); } catch (e) {} }, function () {});
      }
    } catch (e) {}
  }

  function spMasse(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }

  // Zieht die neue aktive Karte aus dem Stapel nach vorne links; die alte Karte wandert zurück.
  function spZonenZug(zone, aktiv, neu, wechsel, altDaten) {
    const aktivEl = zone.querySelector(".spieler-chip.aktiv");
    const stapel = zone.querySelector(".spieler-stapel");
    if (!aktivEl || !stapel) return;
    const oberste = stapel.querySelector(".spieler-chip");
    const ziel = spMasse(aktivEl);
    const stapelM = oberste ? spMasse(oberste) : null;
    if (!ziel.w) return;
    const altRects = (altDaten && altDaten.rects) || {};
    const altAktiv = altDaten && altDaten.aktiv != null ? String(altDaten.aktiv) : null;
    // Nach der Zug-Ende-Anzeige stand die neue Karte schon im alten DOM: dann frisch aus dem Stapel ziehen.
    const schonAktiv = altAktiv === String(aktiv);

    // 1. Die neue aktive Karte kommt aus dem Stapel (FLIP von der alten Stapelposition).
    const quelle = schonAktiv ? stapelM : (altRects[String(aktiv)] || stapelM);
    if (quelle) {
      const von = { x: quelle.x - ziel.x, y: quelle.y - ziel.y, sx: quelle.w / ziel.w, sy: quelle.h / ziel.h };
      spFeder(aktivEl, von, { x: 0, y: 0, sx: 1, sy: 1 }, {
        dauer: neu ? 600 : 560,
        verzoegerung: neu ? 80 : 0,
        response: 0.42,
        opacity: function (s) { return 0.55 + 0.45 * Math.min(1, s * 2.2); }
      });
    }

    // 2. Stapelkarten gleiten an ihre neuen Plätze; neue Karten kommen von rechts dazu.
    const stapelKarten = Array.prototype.slice.call(stapel.querySelectorAll(".spieler-chip[data-spieler]"));
    stapelKarten.forEach(function (karte, i) {
      const tiefe = Number(karte.dataset.tiefe) || 0;
      const basis = { x: -SP_STAPEL_X * tiefe, y: SP_STAPEL_Y * tiefe, sx: 1, sy: 1 };
      const neuM = spMasse(karte);
      const layout = { x: neuM.x - basis.x, y: neuM.y - basis.y };
      const alt = altRects[String(karte.dataset.spieler)];
      if (schonAktiv) {
        // Stapel stand schon an seinem Platz, nur die aktive Karte wurde gerade gezogen.
      } else if (alt) {
        spFeder(karte, { x: alt.x - layout.x, y: alt.y - layout.y, sx: alt.w / neuM.w, sy: alt.h / neuM.h }, basis, { dauer: 480, response: 0.34 });
      } else if (neu || wechsel) {
        spFeder(karte, { x: basis.x + 20, y: basis.y - 2, sx: 0.9, sy: 0.9 }, basis, {
          dauer: 460, response: 0.34, verzoegerung: 30 + i * 40,
          opacity: function (s) { return Math.min(1, s * 1.8); }
        });
      }
    });

    // 3. Die alte aktive Karte fliegt als Geist zurück in den Stapel, wenn sie dort nicht mehr sichtbar ist.
    if (!schonAktiv && altAktiv != null && altDaten.html && !zone.querySelector('.spieler-stapel .spieler-chip[data-spieler="' + altAktiv + '"]')) {
      const r = altRects[altAktiv];
      const zielStapel = stapelM ? { x: stapelM.x - 16, y: stapelM.y + 10, w: stapelM.w, h: stapelM.h } : null;
      if (r && zielStapel) {
        const huelle = document.createElement("div");
        huelle.innerHTML = altDaten.html;
        const geist = huelle.firstElementChild;
        if (geist) {
          geist.classList.add("sp-flug");
          const zug = geist.querySelector(".chip-zug");
          if (zug) zug.remove();
          geist.style.cssText = "position:fixed;left:" + r.x + "px;top:" + r.y + "px;width:" + r.w + "px;height:" + r.h + "px;margin:0;z-index:70;pointer-events:none;transform-origin:0 0;";
          zone.appendChild(geist);
          spFeder(geist, { x: 0, y: 0, sx: 1, sy: 1 }, { x: zielStapel.x - r.x, y: zielStapel.y - r.y, sx: zielStapel.w / r.w, sy: zielStapel.h / r.h }, {
            dauer: 520, response: 0.4,
            opacity: function (s) { return 1 - Math.max(0, (s - 0.55) / 0.45); }
          });
          setTimeout(function () { try { geist.remove(); } catch (e) {} }, 720);
        }
      }
    }

    // 4. Der Pfeil deutet den Weg einmal kurz an.
    const pfeil = zone.querySelector(".sp-pfeil");
    if (pfeil && typeof pfeil.animate === "function") {
      try {
        pfeil.animate([
          { opacity: 0.2, transform: "translate(3px,-2px)" },
          { opacity: 0.9, transform: "none" }
        ], { duration: 380, easing: "cubic-bezier(.22,1,.36,1)" });
      } catch (e) {}
    }
  }

  function spSpielAnimieren(wurzel, laufend, altDaten) {
    const kompakt = wurzel && laufend ? wurzel.querySelector(".spiel.sp-kompakt") : null;
    if (!kompakt) { spSpielSnap.schluessel = ""; spSpielSnap.aktiv = -1; spSpielSnap.vorher = null; return; }
    // Während der Zug-Ende-Anzeige nichts animieren und den Stand nicht einfrieren:
    // beim Schließen wird die Karte dann sichtbar aus dem Stapel gezogen.
    if (S.zugende) return;
    const zone = kompakt.querySelector(".spieler-zone");
    const team = kompakt.querySelector(".team-leiste");
    const schluessel = String(laufend.id || "") + "|" + String(laufend.leg || 1);
    const aktiv = Number(laufend.aktiv) || 0;
    const neu = schluessel !== spSpielSnap.schluessel;
    let wechsel = !neu && aktiv !== spSpielSnap.aktiv;
    const ruhig = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (zone) {
      let alt = altDaten;
      if (spSpielSnap.aktiv === -1 && spSpielSnap.vorher) {
        // Die Zug-Ende-Anzeige ist zu: mit den Massen von vor dem Zug nachholen,
        // damit die alte Karte zurueckwandert und die neue aus dem Stapel kommt.
        const v = spSpielSnap.vorher;
        spSpielSnap.vorher = null;
        if (!neu && v.schluessel === schluessel && v.aktiv !== aktiv) { alt = v; wechsel = true; }
      } else if (wechsel && spSpielSnap.aktiv >= 0 && altDaten && altDaten.rects) {
        // Fuer den Fall, dass gleich die Zug-Ende-Anzeige kommt: Stand vor dem Zug merken.
        spSpielSnap.vorher = { schluessel: schluessel, aktiv: spSpielSnap.aktiv, html: altDaten.html || "", rects: altDaten.rects };
      } else if (spSpielSnap.aktiv !== -1) {
        spSpielSnap.vorher = null;
      }
      if (!ruhig && (neu || wechsel)) spZonenZug(zone, aktiv, neu, wechsel, alt);
      spSpielSnap.schluessel = schluessel;
      spSpielSnap.aktiv = aktiv;
      return;
    }
    spSpielSnap.vorher = null;
    if (team) {
      if (!ruhig && neu) {
        team.classList.add("sp-ein");
        Array.prototype.forEach.call(team.querySelectorAll(".team-karte"), function (c, i) { c.style.setProperty("--sp-i", String(i)); });
      } else if (!ruhig && wechsel) {
        team.classList.add("sp-wechsel");
        team.style.setProperty("--sp-von", aktiv > spSpielSnap.aktiv ? "-18px" : "18px");
      }
    }
    spSpielSnap.schluessel = schluessel;
    spSpielSnap.aktiv = aktiv;
  }

  function androidBruecke() {
    try { return window.FlightBullAndroid || null; } catch (e) { return null; }
  }

  function haptik(ms) {
    const dauer = Number(ms) || 0;
    if (dauer <= 0) return;
    const b = androidBruecke();
    if (b && typeof b.vibrieren === "function") {
      try {
        if (b.vibrieren(Math.round(dauer))) return;
      } catch (e) {}
    }
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(dauer);
    } catch (e) {}
  }

  function fbAnsichtRein() {
    const el = $("#inhalt");
    if (!el) return;
    el.classList.remove("fb-view-in");
    void el.offsetWidth;
    el.classList.add("fb-view-in");
    clearTimeout(fbAnsichtTimer);
    fbAnsichtTimer = setTimeout(function () { el.classList.remove("fb-view-in"); }, 300);
  }

  function fbTabellenAnpassen(wurzel) {
    const basis = wurzel || document;
    const tabellen = basis.querySelectorAll(".stat-rahmen table");
    for (let i = 0; i < tabellen.length; i++) {
      const tab = tabellen[i];
      if (tab.classList.contains("fb-breit")) continue;
      const kopf = Array.prototype.map.call(tab.querySelectorAll("thead th"), function (th) {
        return String(th.textContent || "").trim();
      });
      if (kopf.length < 6) continue;
      tab.classList.add("fb-breit");
      const rahmen = tab.closest ? tab.closest(".stat-rahmen") : null;
      if (rahmen) rahmen.classList.add("fb-breit-rahmen");
      const zeilen = tab.querySelectorAll("tbody tr");
      for (let r = 0; r < zeilen.length; r++) {
        const zellen = zeilen[r].children;
        for (let c = 0; c < zellen.length; c++) {
          if (kopf[c]) zellen[c].setAttribute("data-label", kopf[c]);
        }
      }
    }
  }

  function toast(text, aktionText, aktion) {
    const el = $("#toast");
    if (!el) return;
    el.innerHTML = "<span>" + esc(text) + "</span>" +
      (aktionText ? '<button type="button" data-aktion="toast-aktion">' + esc(aktionText) + "</button>" : "");
    el.hidden = false;
    S.toastAktion = aktion || null;
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () {
      el.hidden = true;
      S.toastAktion = null;
    }, 5600);
  }

  function modalFokusElemente() {
    const karte = document.querySelector("#modal .modal-karte");
    if (!karte) return [];
    return Array.prototype.slice.call(karte.querySelectorAll('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')).filter(function (el) {
      return !el.hidden && el.offsetWidth > 0 && el.offsetHeight > 0;
    });
  }

  function modalTabFalle(e) {
    const el = $("#modal");
    if (!el || el.hidden) return false;
    const liste = modalFokusElemente();
    if (!liste.length) { e.preventDefault(); return true; }
    const aktiv = document.activeElement;
    const idx = liste.indexOf(aktiv);
    if (e.shiftKey) {
      if (idx <= 0) { e.preventDefault(); liste[liste.length - 1].focus(); }
    } else if (idx < 0 || idx === liste.length - 1) {
      e.preventDefault(); liste[0].focus();
    }
    return true;
  }

  function modal(html, schliessbar, breit) {
    if (S.liveKamera) liveKameraStoppen(true);
    const el = $("#modal");
    const warOffen = !el.hidden;
    const altSchalter = fbSchalterZustand(el);
    const altFokusSchalter = fbFokusSchalter(document.activeElement, el);
    const kopf = schliessbar !== false
      ? '<button type="button" class="modal-griff" data-aktion="modal-zu" aria-label="Dialog schließen"><span></span></button>' +
        '<button type="button" class="modal-x" data-aktion="modal-zu" aria-label="Dialog schließen">×</button>'
      : "";
    el.innerHTML = '<div class="modal-bg" data-aktion="modal-zu"></div><div class="modal-karte ' +
      (breit ? "breit" : "") + '" role="dialog" aria-modal="true">' + html + kopf + "</div>";
    el.hidden = false;
    Array.prototype.forEach.call(el.querySelectorAll('.modal-karte button[data-aktion="modal-zu"].gold'), function (b) {
      b.classList.remove("gold");
      b.classList.add("leise");
    });
    const karte = el.querySelector(".modal-karte");
    if (karte) {
      const titel = karte.querySelector("h2");
      karte.setAttribute("aria-label", titel && titel.textContent.trim() ? titel.textContent.trim() : "Dialog");
      if (!karte.hasAttribute("tabindex")) karte.setAttribute("tabindex", "-1");
    }
    fbTabellenAnpassen(el);
    fbSchalterAnimieren(el, altSchalter, altFokusSchalter);
    S.modalSchliessbar = schliessbar !== false;
    if (!warOffen) {
      S.modalFokusVorher = document.activeElement && document.activeElement.focus ? document.activeElement : null;
      try {
        if (history.state && history.state.fbModal) history.replaceState(null, "");
        history.pushState({ fbModal: true }, "");
        S.modalHistoryAktiv = true;
      } catch (e) { S.modalHistoryAktiv = false; }
    }
    wakeLockAktualisieren();
    setTimeout(function () {
      if (el.hidden) return;
      // Nach einem Schalter-Umschalten bleibt der Fokus auf genau diesem Schalter.
      if (!(altFokusSchalter && el.contains(document.activeElement))) {
        const liste = modalFokusElemente().filter(function (b) { return !b.classList.contains("modal-x") && !b.classList.contains("modal-griff"); });
        const f = liste[0] || karte;
        if (f) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }
      }
      if (karte) karte.scrollTop = 0;
    }, 40);
  }

  function schliesseModal(vonHistory) {
    if (S.liveKamera) liveKameraStoppen(true);
    const el = $("#modal");
    const hatteHistory = !!(S.modalHistoryAktiv && !vonHistory);
    const fokus = S.modalFokusVorher;
    S.modalHistoryAktiv = false;
    S.modalFokusVorher = null;
    if (el) {
      el.hidden = true;
      el.innerHTML = "";
    }
    S.modalSchliessbar = true;
    S.bestaetigen = null;
    S.korrektur = null;
    S.letztesBild = null;
    if (S.ergebnisKarte) {
      if (S.ergebnisKarte.url) { try { URL.revokeObjectURL(S.ergebnisKarte.url); } catch (e) {} }
      S.ergebnisKarte = null;
    }
    S.scanToken += 1;
    if (S.kameraOffen) {
      S.kameraOffen = false;
      kameraStop();
    }
    if (S.daten) planeBot();
    wakeLockAktualisieren();
    if (hatteHistory) {
      try {
        if (history.state && history.state.fbModal) {
          S.modalBackIgnorieren = true;
          history.back();
        }
      } catch (e) {}
    }
    if (fokus && document.contains(fokus)) {
      setTimeout(function () {
        const m = $("#modal");
        if (m && !m.hidden) return;
        try { fokus.focus({ preventScroll: true }); } catch (e) { try { fokus.focus(); } catch (e2) {} }
      }, 0);
    }
  }

  function frage(text, jaText, fn) {
    S.bestaetigen = fn;
    modal(
      "<h2>" + esc(text) + "</h2>" +
      '<div class="knopfreihe"><button type="button" class="knopf leise" data-aktion="modal-zu">Abbrechen</button>' +
      '<button type="button" class="knopf rot" data-aktion="bestaetigen">' + esc(jaText) + "</button></div>",
      true
    );
  }

  /* ---------- Online-Räume (Beta) ---------- */

  const ONLINE_MODI = [
    { id: "x01", titel: "X01", sub: "501 · Double-Out · Ein Leg" },
    { id: "cricket", titel: "Cricket", sub: "Standard oder Cut Throat" },
    { id: "clock", titel: "Around the Clock", sub: "Jeder Ring zählt oder nur Doppel" },
    { id: "training121", titel: "121", sub: "9 Darts, 10 Versuche · Zurückfallen oder Bleiben" },
    { id: "bobs27", titel: "Bob's 27", sub: "D1 bis D20, dann Bull" },
    { id: "catch40", titel: "Catch 40", sub: "Checkouts 61 bis 100 · 6 Darts" },
    { id: "shanghai", titel: "Shanghai", sub: "20 Runden, ein Ziel pro Runde" },
    { id: "killer", titel: "Killer", sub: "2 bis 8 Spieler · 5 Leben" },
    { id: "elimination", titel: "Elimination", sub: "501 für 3 bis 8 Spieler" },
    { id: "x01-teams", titel: "X01 Teams", sub: "301/501 in zwei Teams · 4 oder 6 Spieler · ohne Elo" }
  ];

  function onlineAktiv() {
    return !!(S.online && S.online.ansicht === "spiel" && S.online.raum && S.online.raum.spiel);
  }

  // Pausiert, wenn die eigene Verbindung weg ist, ein Wurf vorgemerkt ist oder ein Spieler offline ist.
  function onlinePausiert() {
    const o = S.online;
    if (!o || !onlineAktiv()) return false;
    if (!o.verbunden || o.ausstehend) return true;
    return !!(o.raum && o.raum.pause && o.raum.pause.aktiv);
  }

  function onlinePauseHtml() {
    const o = S.online;
    if (!o || !onlineAktiv()) return "";
    const eigeneStoerung = !o.verbunden || !!o.ausstehend;
    const raumP = o.raum && o.raum.pause;
    const offline = raumP && Array.isArray(raumP.spieler) ? raumP.spieler : [];
    if (!eigeneStoerung && !(raumP && raumP.aktiv)) return "";
    let text;
    if (eigeneStoerung) {
      text = o.ausstehend
        ? "Verbindung unterbrochen – dein Wurf ist vorgemerkt und wird automatisch gesendet, sobald du wieder verbunden bist."
        : "Verbindung unterbrochen – das Spiel ist pausiert. Wir verbinden uns automatisch neu, der Spielstand bleibt erhalten.";
    } else {
      const namen = offline.length ? offline.join(" & ") : "Ein Spieler";
      text = namen + (offline.length > 1 ? " sind" : " ist") + " offline. Das Spiel pausiert und geht automatisch weiter, sobald die Verbindung zurück ist.";
    }
    return '<div class="fb-online-pause" role="status" aria-live="polite"><span class="fb-pause-punkt" aria-hidden="true"></span>' +
      '<div><span class="fb-label">Pause · Online</span><strong>' + esc(text) + '</strong>' +
      '<small>Spielstand bleibt erhalten · Wiederverbindung läuft automatisch</small></div></div>';
  }

  /* ---------- Optionaler Ton (180 und bestes Leg) ---------- */

  let fbAudioCtx = null;

  function tonSpielen(art) {
    if (!S.daten || !S.daten.einstellungen || S.daten.einstellungen.ton !== true) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!fbAudioCtx) fbAudioCtx = new AC();
      if (fbAudioCtx.state === "suspended") fbAudioCtx.resume();
      const jetzt = fbAudioCtx.currentTime;
      const toene = art === "bestesLeg"
        ? [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.38]]
        : [[880, 0], [1108.73, 0.11], [1318.51, 0.22]];
      const dauer = art === "bestesLeg" ? 0.22 : 0.18;
      toene.forEach(function (t) {
        const o = fbAudioCtx.createOscillator();
        const g = fbAudioCtx.createGain();
        o.type = "triangle";
        o.frequency.value = t[0];
        g.gain.setValueAtTime(0.0001, jetzt + t[1]);
        g.gain.exponentialRampToValueAtTime(0.18, jetzt + t[1] + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, jetzt + t[1] + dauer);
        o.connect(g);
        g.connect(fbAudioCtx.destination);
        o.start(jetzt + t[1]);
        o.stop(jetzt + t[1] + dauer + 0.05);
      });
    } catch (e) {}
  }

  // Ton bei einer 180: neuer 180er in den Stats des werfenden Menschen (kein Bust, keine Bots).
  function tonPruefenWurf(spielVorher, r) {
    if (!S.daten || !S.daten.einstellungen || S.daten.einstellungen.ton !== true) return;
    if (!r || !r.spiel || !spielVorher) return;
    const spiel = r.spiel;
    if (spiel.modus !== "x01" && spiel.modus !== "elimination" && spiel.modus !== "x01-teams") return;
    const logVorher = Array.isArray(spielVorher.aufnahmenLog) ? spielVorher.aufnahmenLog.length : 0;
    const log = Array.isArray(spiel.aufnahmenLog) ? spiel.aufnahmenLog : [];
    if (log.length <= logVorher) return;
    const werfer = log[log.length - 1] && typeof log[log.length - 1].spieler === "number" ? log[log.length - 1].spieler : -1;
    const pVorher = spielVorher.spieler && spielVorher.spieler[werfer];
    const pNeu = spiel.spieler && spiel.spieler[werfer];
    if (!pVorher || !pNeu || pNeu.bot || L.istBotName(pNeu.name)) return;
    const vor = (pVorher.stats && pVorher.stats.genau180) || 0;
    const nach = (pNeu.stats && pNeu.stats.genau180) || 0;
    if (nach > vor) tonSpielen("180");
  }

  function aktivesSpiel() {
    if (onlineAktiv()) return S.online.raum.spiel;
    return S.daten ? S.daten.laufendesSpiel : null;
  }

  function leererOnline() {
    return {
      ansicht: "start",
      serverUrl: S.onlineServer || "",
      serverBearbeiten: false,
      serverStatus: "",
      serverMeldung: "",
      nameEingabe: "",
      codeEingabe: "",
      modus: "x01",
      cricketVariante: "standard",
      clockNurDoppel: false,
      verfehlt121: "zurueck",
      elo: false,
      code: "",
      token: "",
      name: "",
      host: false,
      ich: -1,
      raum: null,
      version: 0,
      fehler: "",
      busy: false,
      verbunden: true,
      timer: null,
      abrufLaeuft: false,
      gespeichert: false,
      siegGezeigtFuer: null,
      legGezeigt: 1,
      ausstehend: null,
      kopiert: false,
      liveCode: "",
      liveFehler: "",
      liveBusy: false
    };
  }

  function onlineStandardBasis() {
    try {
      if (location.protocol === "http:" || location.protocol === "https:") return location.origin;
    } catch (e) {}
    return "";
  }

  function onlineBasis() {
    return String(ONLINE_SERVER_ADRESSE || "").trim().replace(/\/+$/, "");
  }

  function onlineBereit() {
    return !!onlineBasis();
  }

  function onlineServerLaden() {
    try { S.onlineServer = String(localStorage.getItem(ONLINE_SERVER_KEY) || "").trim(); } catch (e) { S.onlineServer = ""; }
  }

  function onlineServerSpeichern(url) {
    S.onlineServer = url || "";
    try {
      if (S.onlineServer) localStorage.setItem(ONLINE_SERVER_KEY, S.onlineServer);
      else localStorage.removeItem(ONLINE_SERVER_KEY);
    } catch (e) {}
  }

  function onlineSessionSpeichern() {
    const o = S.online;
    if (!o || !o.code || !o.token) return;
    try { localStorage.setItem(ONLINE_SESSION_KEY, JSON.stringify({ code: o.code, token: o.token, name: o.name })); } catch (e) {}
  }

  function onlineSessionLoeschen() {
    try { localStorage.removeItem(ONLINE_SESSION_KEY); } catch (e) {}
  }

  function onlineLaufendLaden() {
    try {
      const o = JSON.parse(localStorage.getItem(ONLINE_LAUFEND_KEY) || "null");
      if (!o || typeof o !== "object" || !o.code || !o.token || !o.spiel || typeof o.spiel !== "object") return null;
      if (o.spiel.sieger != null || !spielGueltig(o.spiel)) return null;
      return o;
    } catch (e) {
      return null;
    }
  }

  function onlineLaufendLoeschen() {
    try { localStorage.removeItem(ONLINE_LAUFEND_KEY); } catch (e) {}
  }

  function onlineLaufendMerken(o, spiel) {
    if (!o || !o.code || !o.token) return;
    if (!spiel || spiel.sieger != null || !spielGueltig(spiel)) {
      onlineLaufendLoeschen();
      return;
    }
    try {
      localStorage.setItem(ONLINE_LAUFEND_KEY, JSON.stringify({
        code: o.code,
        token: o.token,
        name: o.name || "",
        serverUrl: onlineBasis(),
        spiel: L.klon(spiel),
        gespeichertAm: Date.now()
      }));
    } catch (e) {}
  }

  async function onlineApi(pfad, body, methode) {
    const basis = onlineBasis();
    if (!basis) {
      const f = new Error("Server noch nicht online.");
      f.keinServer = true;
      throw f;
    }
    const url = basis + "/api/online/" + pfad;
    const opt = { cache: "no-store", method: methode || (body ? "POST" : "GET") };
    if (body) {
      opt.headers = { "Content-Type": "application/json" };
      opt.body = JSON.stringify(body);
    }
    let timer = null;
    if (typeof AbortController !== "undefined") {
      const ctrl = new AbortController();
      opt.signal = ctrl.signal;
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 9000);
    }
    try {
      const r = await fetch(url, opt);
      let daten = {};
      try { daten = await r.json(); } catch (e) { daten = {}; }
      return { ok: r.ok && daten.ok !== false, status: r.status, daten: daten, fehler: daten.fehler || "" };
    } catch (e) {
      const f = new Error(e && e.name === "AbortError" ? "Der Online-Server antwortet nicht." : "Keine Verbindung zum Online-Server.");
      f.netz = true;
      throw f;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function onlineServerText(o) {
    if (!onlineBereit()) return "Server noch nicht online.";
    if (o.serverStatus === "laedt") return "Prüfe Verbindung …";
    if (o.serverStatus === "ok") return "Online-Server erreichbar.";
    if (o.serverStatus === "fehler") return o.serverMeldung || "Online-Server nicht erreichbar.";
    return "Noch nicht geprüft.";
  }

  function onlineStatusAktualisieren() {
    const o = S.online;
    const el = $("#onlineStatus");
    if (o && el) {
      el.className = "online-status " + (o.verbunden ? "an" : "aus");
      el.innerHTML = '<span class="online-punkt"></span>' + (o.verbunden ? "Verbunden" : "Verbindung unterbrochen – versuche es weiter …");
    }
    const sel = $("#onlineServerStatus");
    if (o && sel) {
      sel.className = "online-server-status " + (o.serverStatus || "");
      sel.textContent = onlineServerText(o);
    }
    wakeLockAktualisieren();
  }

  async function onlinePruefen() {
    const o = S.online;
    if (!o) return;
    if (!onlineBereit()) {
      o.serverStatus = "";
      o.serverMeldung = "";
      return;
    }
    o.serverStatus = "laedt";
    render();
    try {
      const a = await onlineApi("status", null, "GET");
      if (S.online !== o) return;
      if (!a.ok) throw new Error(a.fehler || "Server meldet einen Fehler.");
      o.serverStatus = "ok";
      o.serverMeldung = "Online-Server erreichbar.";
      o.verbunden = true;
    } catch (e) {
      if (S.online !== o) return;
      o.serverStatus = "fehler";
      o.serverMeldung = e.message || "Online-Server nicht erreichbar.";
    }
    if (S.online === o) render();
  }

  function onlineSeiteOeffnen() {
    if (S.fortsetzen) { toast("Bitte zuerst das gespeicherte Spiel weiterspielen oder verwerfen."); return; }
    onlinePollStopp();
    if (S.live) liveBeendenLokal();
    S.online = leererOnline();
    S.tab = "spiel";
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
    onlinePruefen();
  }

  function onlineBeendenLokal() {
    const o = S.online;
    if (o && o.timer) clearInterval(o.timer);
    if (S.live) liveBeendenLokal();
    versteckeZugende();
    S.online = null;
    S.grossAnzeige = false;
    onlineSessionLoeschen();
    onlineLaufendLoeschen();
  }

  async function onlineVerlassen(danach) {
    const o = S.online;
    if (!o) { if (danach) danach(); return; }
    const code = o.code;
    const token = o.token;
    const basis = onlineBasis();
    onlineBeendenLokal();
    render();
    if (code && token && basis) {
      try {
        await fetch(basis + "/api/online/raum/" + encodeURIComponent(code) + "/aktion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: token, typ: "verlassen" }),
          keepalive: true
        });
      } catch (e) {}
    }
    if (danach) danach();
  }

  async function onlineErstellen() {
    const o = S.online;
    if (!o || o.busy) return;
    const name = String(o.nameEingabe || "").trim();
    o.fehler = "";
    if (!name) { o.fehler = "Bitte deinen Namen eingeben."; render(); return; }
    if (!onlineBereit()) return;
    o.busy = true;
    render();
    const modus = o.modus;
    const raumDaten = { name: name, modus: modus, elo: modus === "x01-teams" ? false : !!o.elo };
    if (modus === "cricket") raumDaten.variante = o.cricketVariante === "cutthroat" ? "cutthroat" : "standard";
    else if (modus === "clock") raumDaten.nurDoppel = !!o.clockNurDoppel;
    else if (modus === "training121") raumDaten.verfehlt = o.verfehlt121 === "bleiben" ? "bleiben" : "zurueck";
    try {
      const a = await onlineApi("raum", raumDaten);
      if (S.online !== o) return;
      o.busy = false;
      if (!a.ok) { o.fehler = a.fehler || "Der Raum konnte nicht erstellt werden."; render(); return; }
      o.code = a.daten.code;
      o.token = a.daten.token;
      o.name = name;
      o.raum = a.daten.raum;
      o.version = a.daten.raum.version;
      o.ich = a.daten.raum.ich;
      o.host = true;
      o.ansicht = "lobby";
      o.verbunden = true;
      o.serverStatus = "ok";
      onlineSessionSpeichern();
      onlinePollStart();
      onlineLigaLokalSpeichern(a.daten.raum);
      onlineWochenligaSenden();
      render();
    } catch (e) {
      if (S.online !== o) return;
      o.busy = false;
      o.fehler = e.message || "Der Raum konnte nicht erstellt werden.";
      if (e.netz) { o.serverStatus = "fehler"; o.serverMeldung = o.fehler; }
      render();
    }
  }

  async function onlineBeitreten() {
    const o = S.online;
    if (!o || o.busy) return;
    const name = String(o.nameEingabe || "").trim();
    const code = String(o.codeEingabe || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    o.fehler = "";
    if (!code) { o.fehler = "Bitte den Raumcode eingeben."; render(); return; }
    if (!name) { o.fehler = "Bitte deinen Namen eingeben."; render(); return; }
    if (!onlineBereit()) return;
    o.busy = true;
    o.codeEingabe = code;
    render();
    try {
      const a = await onlineApi("raum/" + encodeURIComponent(code) + "/beitreten", { name: name });
      if (S.online !== o) return;
      o.busy = false;
      if (!a.ok) { o.fehler = a.fehler || "Der Beitritt hat nicht geklappt."; render(); return; }
      o.code = a.daten.raum.code;
      o.token = a.daten.token;
      o.name = name;
      o.raum = a.daten.raum;
      o.version = a.daten.raum.version;
      o.ich = a.daten.raum.ich;
      o.host = false;
      o.ansicht = "lobby";
      o.verbunden = true;
      o.serverStatus = "ok";
      onlineSessionSpeichern();
      onlinePollStart();
      onlineLigaLokalSpeichern(a.daten.raum);
      onlineWochenligaSenden();
      render();
    } catch (e) {
      if (S.online !== o) return;
      o.busy = false;
      o.fehler = e.message || "Der Beitritt hat nicht geklappt.";
      if (e.netz) { o.serverStatus = "fehler"; o.serverMeldung = o.fehler; }
      render();
    }
  }

  function onlineModusText(raum) {
    const m = raum && raum.modus;
    if (m === "x01") return "X01 · 501 · Double-Out";
    if (m === "cricket") return raum.variante === "cutthroat" ? "Cricket · Cut Throat" : "Cricket · Standard";
    if (m === "clock") return raum.nurDoppel ? "Doppel-Training" : "Around the Clock";
    if (m === "training121") return raum.verfehlt === "bleiben" ? "121 · Bleiben" : "121 · Zurückfallen";
    return L.MODUS_NAME[m] || "X01";
  }

  function onlineSpielHinweis(raum, anzahl) {
    if (!raum) return "";
    if (raum.modus === "elimination" && anzahl < 3) return "Elimination braucht 3 bis 8 Spieler.";
    if (raum.modus === "x01-teams" && anzahl !== 4 && anzahl !== 6) return "X01 Teams braucht 4 oder 6 Spieler (zwei Teams zu zweit oder zu dritt).";
    return "";
  }

  function onlineSpielBauen(o) {
    const raum = o.raum;
    if (!raum) throw new Error("Der Raum fehlt.");
    const leute = raum.spieler.filter(function (s) { return !s.weg; });
    if (leute.length < 2) throw new Error("Mindestens zwei Spieler müssen im Raum sein.");
    const modus = raum.modus;
    const hcMap = raum.handicap && typeof raum.handicap === "object" ? raum.handicap : {};
    const spieler = leute.map(function (s) {
      const roh = { name: s.name };
      if (modus === "x01") {
        const h = hcMap[s.name];
        if (h && typeof h === "object") {
          const start = Number(h.start);
          if (Number.isFinite(start) && Math.floor(start) === start && start >= 2 && start < 501) roh.handicapStart = start;
          const extra = Number(h.extraDarts);
          if (Number.isFinite(extra) && extra > 0) roh.extraDarts = Math.min(2, Math.floor(extra));
        }
      }
      return roh;
    });
    const hcAktiv = modus === "x01" && spieler.some(function (p) { return p.handicapStart != null || p.extraDarts > 0; });
    return L.neuesSpiel({
      modus: modus,
      nurDoppel: modus === "clock" && !!raum.nurDoppel,
      variante: modus === "cricket" && raum.variante === "cutthroat" ? "cutthroat" : "standard",
      verfehlt: modus === "training121" && raum.verfehlt === "bleiben" ? "bleiben" : "zurueck",
      spieler: spieler,
      start: 501,
      doubleOut: true,
      doubleIn: false,
      legs: 1,
      elo: modus === "x01-teams" || hcAktiv ? false : raum.elo !== false,
      wurfbild: wurfbildErlaubt(modus) && !!(S.daten && S.daten.einstellungen && S.daten.einstellungen.wurfbild)
    });
  }

  async function onlineRevanche() {
    const o = S.online;
    if (!o || !o.raum || !o.raum.spiel) return;
    if (!o.host) { toast("Nur der Gastgeber kann eine Revanche starten."); return; }
    if (o.busy) return;
    if (o.raum.spiel.sieger == null) return;
    if (!o.gespeichert) onlineErgebnisSpeichern();
    schliesseModal();
    S.grossAnzeige = false;
    await onlineSpielStarten();
  }

  async function onlineHandicapSetzen(name, feld, wert) {
    const o = S.online;
    if (!o || !o.raum) return;
    if (!o.raum.host) { toast("Nur der Gastgeber stellt das Handicap ein."); render(); return; }
    if (o.busy) return;
    if (o.raum.modus !== "x01" || o.raum.spiel) {
      if (o.raum.modus !== "x01") toast("Handicap gibt es nur bei X01.");
      render();
      return;
    }
    const hc = {};
    const alt = o.raum.handicap && typeof o.raum.handicap === "object" ? o.raum.handicap : {};
    Object.keys(alt).forEach(function (n) {
      if (!alt[n]) return;
      hc[n] = { start: alt[n].start != null ? Number(alt[n].start) : null, extraDarts: Number(alt[n].extraDarts) || 0 };
    });
    const eintrag = hc[name] || { start: null, extraDarts: 0 };
    if (feld === "start") eintrag.start = wert ? Number(wert) : null;
    else eintrag.extraDarts = Math.max(0, Math.min(2, Number(wert) || 0));
    if (eintrag.start != null && (eintrag.start < 2 || eintrag.start >= 501)) eintrag.start = null;
    if (eintrag.start == null && !eintrag.extraDarts) delete hc[name];
    else hc[name] = eintrag;
    o.busy = true;
    o.fehler = "";
    render();
    try {
      const a = await onlineApi("raum/" + encodeURIComponent(o.code) + "/aktion", { token: o.token, typ: "handicap", handicap: hc });
      if (S.online !== o) return;
      o.busy = false;
      if (!a.ok) {
        if (a.daten && a.daten.raum) onlineRaumUebernehmen(a.daten.raum, true);
        else render();
        toast(a.fehler || "Handicap konnte nicht gespeichert werden.");
        return;
      }
      onlineRaumUebernehmen(a.daten.raum, true);
    } catch (e) {
      if (S.online !== o) return;
      o.busy = false;
      render();
      toast(e.message || "Handicap konnte nicht gespeichert werden.");
    }
  }

  async function onlineSpielStarten() {
    if (S.fortsetzen) { toast("Bitte zuerst das gespeicherte Spiel weiterspielen oder verwerfen."); return; }
    const o = S.online;
    if (!o || o.busy || !o.raum) return;
    if (!o.raum.host) { toast("Nur der Gastgeber kann das Spiel starten."); return; }
    if (o.raum.spiel && o.raum.spiel.sieger == null) return;
    let spiel;
    try { spiel = onlineSpielBauen(o); } catch (e) { toast(e.message); return; }
    o.busy = true;
    o.fehler = "";
    render();
    try {
      const a = await onlineApi("raum/" + encodeURIComponent(o.code) + "/aktion", { token: o.token, typ: "start", spiel: spiel });
      if (S.online !== o) return;
      o.busy = false;
      if (!a.ok) {
        if (a.daten && a.daten.raum) onlineRaumUebernehmen(a.daten.raum, true);
        else render();
        toast(a.fehler || "Das Spiel konnte nicht gestartet werden.");
        return;
      }
      onlineRaumUebernehmen(a.daten.raum, true);
      try { window.scrollTo(0, 0); } catch (e) {}
    } catch (e) {
      if (S.online !== o) return;
      o.busy = false;
      render();
      toast(e.message || "Das Spiel konnte nicht gestartet werden.");
    }
  }

  function onlineSiegZeigen(spiel) {
    const o = S.online;
    if (!o || !spiel || spiel.sieger == null) return;
    if (o.siegGezeigtFuer === spiel.id) return;
    o.siegGezeigtFuer = spiel.id;
    S.grossAnzeige = false;
    const modalEl = $("#modal");
    if (modalEl && !modalEl.hidden) return;
    zeigeSieg();
  }

  function onlineLegHinweis(spiel) {
    const p = spiel.spieler[spiel.aktiv];
    modal(
      '<p class="ueber">Leg beendet</p><h2>Leg ' + spiel.leg + " beginnt</h2>" +
      '<p class="hinweis">' + esc(p ? p.name : "Nächster Spieler") + " ist am Zug.</p>" +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="modal-zu">Weiter</button></div>',
      true
    );
  }

  function onlineRaumUebernehmen(raum, eigenesUpdate) {
    const o = S.online;
    if (!o || !raum) return;
    const alt = o.raum;
    const altesSpiel = alt && alt.spiel ? alt.spiel : null;
    const versionGleich = !!alt && raum.version === alt.version;
    const pauseAlt = !!(alt && alt.pause && alt.pause.aktiv);
    const pauseNeu = !!(raum.pause && raum.pause.aktiv);
    const pauseWechsel = pauseAlt !== pauseNeu ||
      JSON.stringify((alt && alt.pause && alt.pause.spieler) || []) !== JSON.stringify((raum.pause && raum.pause.spieler) || []);
    o.raum = raum;
    o.version = raum.version;
    if (typeof raum.ich === "number") o.ich = raum.ich;
    o.host = !!raum.host;
    o.verbunden = true;
    if (raum.spiel && raum.spiel.sieger == null) onlineLaufendMerken(o, raum.spiel);
    else onlineLaufendLoeschen();
    if (S.daten && (raum.liga || raum.wochenliga)) onlineLigaLokalSpeichern(raum);
    if (S.daten) onlineWochenligaSenden();
    if (raum.spiel) {
      const neuesSpiel = raum.spiel;
      const anderesSpiel = !altesSpiel || altesSpiel.id !== neuesSpiel.id;
      if (o.ansicht !== "spiel" || anderesSpiel) {
        o.ansicht = "spiel";
        o.gespeichert = false;
        o.siegGezeigtFuer = null;
        o.legGezeigt = neuesSpiel.leg || 1;
        S.mult = 1;
        const modalEl = $("#modal");
        if (modalEl && !modalEl.hidden) schliesseModal();
        render();
        if (neuesSpiel.sieger != null) onlineSiegZeigen(neuesSpiel);
        return;
      }
      if (!eigenesUpdate && !versionGleich) {
        const neuerLeg = (neuesSpiel.leg || 1) > o.legGezeigt;
        if (!neuesSpiel.sieger) callerNachAufnahme(altesSpiel, neuesSpiel);
        if (neuesSpiel.leg > o.legGezeigt) o.legGezeigt = neuesSpiel.leg;
        render();
        if (neuerLeg && neuesSpiel.sieger == null) onlineLegHinweis(neuesSpiel);
        if (neuesSpiel.sieger != null && o.siegGezeigtFuer !== neuesSpiel.id) onlineSiegZeigen(neuesSpiel);
        const modalEl2 = $("#modal");
        if (!neuerLeg && neuesSpiel.sieger == null && altesSpiel && altesSpiel.aktiv !== neuesSpiel.aktiv && (!modalEl2 || modalEl2.hidden)) {
          zugendeSpielAnzeigen(neuesSpiel);
        }
        return;
      }
      if (!versionGleich || pauseWechsel) render();
      else onlineStatusAktualisieren();
      return;
    }
    if (o.ansicht !== "lobby") o.ansicht = "lobby";
    if (!versionGleich || eigenesUpdate) render();
    else onlineStatusAktualisieren();
  }

  function onlineFolgeEreignisse(r, vorher) {
    const o = S.online;
    if (!o || !o.raum || !o.raum.spiel) return;
    const s = o.raum.spiel;
    if ((s.leg || 1) > o.legGezeigt) o.legGezeigt = s.leg;
    callerNachAufnahme(vorher, s);
    if (zugendeFuerErgebnis(r)) { /* Zug-Ende-Anzeige */ }
    else if (r.ereignis === "bust") toast("Überworfen – der Punktestand bleibt.");
    else if (r.ereignis === "leg") zeigeLeg(r);
    else if (r.ereignis === "spiel") onlineSiegZeigen(s);
  }

  async function onlineStandSenden(spiel, r, vorher) {
    const o = S.online;
    if (!o || !o.raum) return;
    const alt = o.raum.spiel;
    const basis = o.version;
    o.raum.spiel = spiel;
    if (spiel && spiel.sieger == null) onlineLaufendMerken(o, spiel);
    else onlineLaufendLoeschen();
    o.ausstehend = null;
    o.busy = true;
    o.verbunden = true;
    render();
    let antwort = null;
    try {
      antwort = await onlineApi("raum/" + encodeURIComponent(o.code) + "/aktion", { token: o.token, typ: "stand", version: basis, spiel: spiel });
    } catch (e) {
      if (S.online !== o) return;
      o.busy = false;
      o.verbunden = false;
      // Wurf nicht verwerfen: vormerken und das Spiel pausieren. Der Wurf geht nach der Wiederverbindung raus.
      o.ausstehend = { spiel: spiel, r: r, vorher: vorher, basis: basis };
      onlineStatusAktualisieren();
      render();
      toast("Verbindung unterbrochen – das Spiel ist pausiert. Dein Wurf ist vorgemerkt.");
      return;
    }
    if (S.online !== o) return;
    o.busy = false;
    if (!antwort.ok) {
      if (antwort.daten && antwort.daten.raum) {
        onlineRaumUebernehmen(antwort.daten.raum, false);
      } else {
        o.raum.spiel = alt;
        render();
      }
      if (S.online === o) toast(antwort.fehler || "Der Wurf kam nicht an.");
      return;
    }
    onlineFolgeEreignisse(r, vorher);
    onlineRaumUebernehmen(antwort.daten.raum, true);
  }

  // Vorgemerkten Wurf nachholen, sobald der Server wieder erreichbar ist.
  async function onlineAusstehendSenden() {
    const o = S.online;
    const aus = o && o.ausstehend;
    if (!aus) return;
    o.busy = true;
    let antwort = null;
    try {
      antwort = await onlineApi("raum/" + encodeURIComponent(o.code) + "/aktion", { token: o.token, typ: "stand", version: aus.basis, spiel: aus.spiel });
    } catch (e) {
      if (S.online !== o) return;
      o.busy = false;
      o.verbunden = false;
      onlineStatusAktualisieren();
      render();
      return;
    }
    if (S.online !== o) return;
    o.busy = false;
    o.ausstehend = null;
    if (!antwort.ok) {
      if (antwort.daten && antwort.daten.raum) onlineRaumUebernehmen(antwort.daten.raum, false);
      else render();
      if (S.online === o) toast(antwort.fehler || "Der Wurf konnte nicht nachgesendet werden.");
      return;
    }
    o.verbunden = true;
    onlineFolgeEreignisse(aus.r, aus.vorher);
    onlineRaumUebernehmen(antwort.daten.raum, true);
    if (S.online === o) toast("Wiederverbunden – dein Wurf wurde gesendet.");
  }

  async function onlineAbrufen() {
    const o = S.online;
    if (!o || o.ansicht === "start" || o.busy || o.abrufLaeuft || !o.code) return;
    o.abrufLaeuft = true;
    try {
      const a = await onlineApi("raum/" + encodeURIComponent(o.code) + "?token=" + encodeURIComponent(o.token), null, "GET");
      if (S.online !== o) return;
      o.abrufLaeuft = false;
      if (!a.ok) {
        if (a.status === 404 || a.status === 403) {
          onlineRaumWeg(o, a.fehler || "Der Online-Raum wurde geschlossen.");
          return;
        }
        throw new Error(a.fehler || "Serverfehler");
      }
      if (o.ausstehend) {
        await onlineAusstehendSenden();
        return;
      }
      const warGetrennt = !o.verbunden;
      o.verbunden = true;
      onlineRaumUebernehmen(a.daten.raum, false);
      if (warGetrennt && onlineAktiv() && S.online === o) toast("Wieder verbunden – das Spiel geht weiter.");
    } catch (e) {
      if (S.online !== o) return;
      o.abrufLaeuft = false;
      const warVerbunden = o.verbunden;
      o.verbunden = false;
      onlineStatusAktualisieren();
      if (warVerbunden && onlineAktiv()) render();
    }
  }

  function onlinePollStart() {
    const o = S.online;
    if (!o) return;
    if (o.timer) clearInterval(o.timer);
    o.timer = setInterval(onlineAbrufen, 1100);
  }

  function onlinePollStopp() {
    const o = S.online;
    if (o && o.timer) clearInterval(o.timer);
    if (o) o.timer = null;
  }

  async function onlineWiederherstellen() {
    if (!onlineBereit()) return;
    if (S.online || !S.daten) return;
    if (S.fortsetzen && S.fortsetzen.quelle !== "online-weg") return;
    if (!S.fortsetzen && S.daten.laufendesSpiel) return;
    let s = null;
    try { s = JSON.parse(localStorage.getItem(ONLINE_SESSION_KEY) || "null"); } catch (e) { s = null; }
    let snap = onlineLaufendLaden();
    if (snap && s && snap.code && s.code && snap.code !== s.code) {
      onlineLaufendLoeschen();
      snap = null;
    }
    const code = (s && s.code) || (snap && snap.code) || "";
    const token = (s && s.token) || (snap && snap.token) || "";
    const name = (s && s.name) || (snap && snap.name) || "";
    if (!code || !token) return;
    if (!onlineBasis() && snap && snap.serverUrl) {
      try { onlineServerSpeichern(snap.serverUrl); } catch (e) {}
    }
    if (!onlineBasis()) return;
    const o = leererOnline();
    o.code = code;
    o.token = token;
    o.name = name;
    o.ansicht = "lobby";
    try {
      const a = await onlineApi("raum/" + encodeURIComponent(code) + "?token=" + encodeURIComponent(token), null, "GET");
      if (S.online) return;
      if (!a.ok) {
        const weg = a.status === 404 || a.status === 403;
        if (weg) onlineSessionLoeschen();
        if (snap) {
          onlineFortsetzenWeg(snap, code, weg
            ? "Der Online-Raum " + code + " existiert nicht mehr. Du kannst das Spiel lokal weiterspielen oder verwerfen."
            : "Der Online-Raum " + code + " ist gerade nicht erreichbar. Du kannst es erneut versuchen oder lokal weiterspielen/verwerfen.", !weg);
        }
        return;
      }
      const raum = a.daten && a.daten.raum;
      if (!raum) return;
      if (raum.spiel && raum.spiel.sieger == null) {
        o.raum = raum;
        o.version = raum.version;
        o.ich = typeof raum.ich === "number" ? raum.ich : -1;
        o.host = !!raum.host;
        o.verbunden = true;
        o.serverStatus = "ok";
        onlineLaufendMerken(o, raum.spiel);
        S.fortsetzen = {
          quelle: "online", spiel: raum.spiel, code: code, token: token, name: name,
          serverUrl: onlineBasis(), raum: raum, o: o
        };
        render();
        return;
      }
      if (snap) onlineLaufendLoeschen();
      if (!S.daten || S.daten.laufendesSpiel) return;
      S.online = o;
      S.fortsetzen = null;
      S.tab = "spiel";
      onlineRaumUebernehmen(raum, true);
      onlinePollStart();
      render();
    } catch (e) {
      if (S.online) return;
      if (snap) {
        onlineFortsetzenWeg(snap, code,
          "Der Online-Raum " + code + " ist gerade nicht erreichbar. Du kannst es erneut versuchen oder lokal weiterspielen/verwerfen.", true);
      }
    }
  }

  function onlineErgebnisSpeichern() {
    const o = S.online;
    const spiel = o && o.raum ? o.raum.spiel : null;
    if (!spiel || spiel.sieger == null) return;
    S.grossAnzeige = false;
    let neueAbz = [];
    if (!S.daten.verlauf.some(function (g) { return g.id === spiel.id; })) {
      neueAbz = archivHinzufuegen(spiel);
      speichern();
    }
    o.gespeichert = true;
    render();
    toast((spiel.einstellungen && spiel.einstellungen.elo === false
      ? "Ergebnis im Verlauf gespeichert (ohne Elo)."
      : "Ergebnis im Verlauf gespeichert.") + (neueAbz.length ? " Neues Abzeichen: " + neueAbz.map(function (b) { return b.titel; }).join(", ") + "." : ""));
    rekordFeierZeigen();
  }

  async function onlineKopieren() {
    const o = S.online;
    if (!o || !o.code) return;
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(o.code);
        ok = true;
      }
    } catch (e) { ok = false; }
    o.kopiert = ok;
    if (S.online === o) render();
    toast(ok ? "Raumcode kopiert: " + o.code : "Raumcode: " + o.code);
  }

  function onlineServerUebernehmen() {
    const o = S.online;
    if (!o) return;
    const el = $("#onlineServer");
    let url = el ? String(el.value || "").trim() : "";
    url = url.replace(/\/+$/, "");
    if (url && !/^https?:\/\/[^\s/]+/i.test(url)) {
      o.serverStatus = "fehler";
      o.serverMeldung = "Bitte eine Adresse mit http:// oder https:// eintragen.";
      render();
      return;
    }
    onlineServerSpeichern(url);
    o.serverUrl = url;
    o.serverBearbeiten = false;
    o.serverStatus = "";
    o.serverMeldung = "";
    render();
    onlinePruefen();
  }

  function onlineServerKarteHtml(o) {
    if (onlineBereit()) return "";
    return '<div class="karte online-offline-karte" role="status">' +
      '<span class="fb-label">ONLINE</span>' +
      '<h2>Server noch nicht online</h2>' +
      '<p class="hinweis">Online-Spiele kommen, sobald der Server läuft. Offline kannst du normal weiterspielen.</p>' +
    "</div>";
  }

  function onlineFussHtml() {
    return '<p class="online-status an" id="onlineStatus" role="status" aria-live="polite"><span class="online-punkt"></span>Verbunden</p>';
  }

  function onlineHtml() {
    const o = S.online;
    if (!o) return startHtml();
    if (o.ansicht === "lobby") return onlineLobbyHtml();
    if (o.ansicht === "spiel") return onlineSpielHtml();
    return onlineStartHtml();
  }

  function onlineVarianteHtml(o) {
    const gesperrt = onlineBereit() ? "" : " disabled";
    function zeile(label, aktion, optionen, aktiv) {
      return '<div class="optionen-zeile online-elo-zeile"><span class="label">' + label + '</span><div class="segmente">' +
        optionen.map(function (opt) {
          const an = opt.wert === aktiv;
          return '<button type="button" class="seg ' + (an ? "aktiv" : "") + '" data-aktion="' + aktion + '" data-wert="' + opt.wert + '"' + gesperrt + '>' + opt.text + "</button>";
        }).join("") + "</div></div>";
    }
    if (o.modus === "cricket") {
      return zeile("Variante", "online-cricket-variante", [
        { wert: "standard", text: "Standard" },
        { wert: "cutthroat", text: "Cut Throat" }
      ], o.cricketVariante === "cutthroat" ? "cutthroat" : "standard");
    }
    if (o.modus === "clock") {
      return zeile("Variante", "online-clock-variante", [
        { wert: "ring", text: "Jeder Ring zählt" },
        { wert: "doppel", text: "Nur Doppel" }
      ], o.clockNurDoppel ? "doppel" : "ring");
    }
    if (o.modus === "training121") {
      return zeile("Bei Fehlwurf", "online-verfehlt", [
        { wert: "zurueck", text: "Zurückfallen" },
        { wert: "bleiben", text: "Bleiben" }
      ], o.verfehlt121 === "bleiben" ? "bleiben" : "zurueck");
    }
    return "";
  }

  function onlineStartHtml() {
    const o = S.online;
    const name = o ? o.nameEingabe : "";
    const code = o ? o.codeEingabe : "";
    const modus = o ? o.modus : "x01";
    const bereit = onlineBereit();
    const gesperrt = bereit ? "" : " disabled";
    return '<section class="start start-online' + (bereit ? "" : " online-gesperrt") + '">' +
      '<div class="setup-kopf">' +
        '<button type="button" class="zurueck" data-aktion="online-zurueck" aria-label="Zurück zur Übersicht">' + ICONS.zurueck + '</button>' +
        '<div class="setup-titel"><p class="ueber">Online · Beta</p><div class="titel-zeile"><h1>Mit Freunden online</h1></div>' +
          '<p class="unter">Ein Gerät erstellt einen Raum, die anderen treten mit dem Raumcode bei. Jeder trägt seine eigenen Würfe auf dem eigenen Gerät ein.</p></div>' +
      '</div>' +
      (o.fehler ? '<div class="warnung online-fehler" role="alert">' + esc(o.fehler) + "</div>" : "") +
      onlineServerKarteHtml(o) +
      '<div class="karte online-name-karte"><div class="feld"><label for="onlineName">Dein Name</label>' +
        '<input class="eingabe" id="onlineName" maxlength="18" autocomplete="off" placeholder="z. B. Anna" value="' + esc(name) + '"' + gesperrt + '></div></div>' +
      '<div class="online-grid">' +
        '<div class="karte online-karte">' +
          '<h2>Raum erstellen</h2>' +
          '<p class="hinweis">Du bist Gastgeber und wählst das Spiel. Freunde treten danach bei.</p>' +
          '<div class="online-modi">' + ONLINE_MODI.map(function (m) {
            const an = modus === m.id;
            return '<button type="button" class="online-modus ' + (an ? "aktiv" : "") + '" data-aktion="online-modus" data-wert="' + m.id + '" aria-pressed="' + an + '"' + gesperrt + '>' +
              '<strong>' + m.titel + '</strong><small>' + m.sub + "</small></button>";
          }).join("") + "</div>" +
          onlineVarianteHtml(o) +
          (modus === "x01-teams"
            ? '<div class="optionen-zeile online-elo-zeile"><span class="label">Elo zählen</span><span class="legende-klein">Team-Spiel: immer ohne Elo, zählt nicht in Spielerstatistik und Rangliste.</span></div>'
            : '<div class="optionen-zeile online-elo-zeile"><span class="label">Elo zählen <small class="legende-klein">(Rangliste und Ligen)</small></span>' +
              schalterHtml(!!o.elo, "online-elo", { label: "Elo zählen", gesperrt: gesperrt }) + '</div>') +
          '<p class="hinweis">' + (modus === "x01-teams" || !o.elo ? "Ohne Elo: Das Ergebnis kommt in deinen Verlauf, aber nicht in die Rangliste." : "Mit Elo: Dein Ergebnis verändert nach dem Speichern deine Rangliste.") +
            (modus === "x01" ? ' <span class="legende-klein">Handicap für einzelne Spieler stellst du nach dem Erstellen im Wartebereich ein – das Spiel ist dann ohne Elo.</span>' : "") + "</p>" +
          '<button type="button" class="knopf gold gross" data-aktion="online-erstellen" ' + ((o.busy || !bereit) ? "disabled" : "") + '>Raum erstellen</button>' +
        "</div>" +
        '<div class="karte online-karte">' +
          '<h2>Raum beitreten</h2>' +
          '<p class="hinweis">Gib den Code ein, den der Gastgeber dir zeigt.</p>' +
          '<div class="feld"><label for="onlineCode">Raumcode</label>' +
            '<input class="eingabe online-code-eingabe" id="onlineCode" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="z. B. K7M2Q" value="' + esc(code) + '"' + gesperrt + '></div>' +
          '<button type="button" class="knopf gold gross" data-aktion="online-beitreten" ' + ((o.busy || !bereit) ? "disabled" : "") + '>Beitreten</button>' +
          '<p class="hinweis">Der Raumcode gilt, solange der Raum auf dem Server offen ist (mindestens bis zum Neustart des Servers).</p>' +
        "</div>" +
      "</div>" +
      '<div class="karte online-live-karte"><span class="fb-label">LIVE-LOBBY · QUIZ FÜR DIE GRUPPE</span><h2>Kahoot-Modus am Board</h2>' +
        '<p class="hinweis">Ein Gerät wird zum großen Host-Bildschirm (Laptop oder TV), alle anderen treten mit dem Code am Handy bei. Checkout-Fragen und „Welche Zahl ist das?“ mit Countdown und Rangliste nach jeder Runde.</p>' +
        (o.liveFehler ? '<div class="warnung online-fehler" role="alert">' + esc(o.liveFehler) + '</div>' : "") +
        '<div class="online-live-aktionen">' +
          '<button type="button" class="knopf gold gross" data-aktion="live-erstellen" ' + ((o.liveBusy || !bereit) ? "disabled" : "") + '>Live-Lobby als Host starten</button>' +
          '<div class="zeile"><input class="eingabe online-code-eingabe" id="liveCode" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Lobby-Code" aria-label="Lobby-Code" value="' + esc(o.liveCode || "") + '"' + gesperrt + '>' +
          '<button type="button" class="knopf" data-aktion="live-beitreten" ' + ((o.liveBusy || !bereit) ? "disabled" : "") + '>Beitreten</button></div>' +
        '</div>' +
        '<p class="legende-klein">Der Name oben wird verwendet. Der Host zeigt den Code – die Spieler geben ihn hier ein.</p></div>' +
      onlineLigenLokalHtml() +
    "</section>";
  }

  function leererLive() {
    return { ansicht: "start", code: "", token: "", name: "", raum: null, version: 0, ich: -1, host: false, busy: false, fehler: "", timer: null, tickTimer: null, abrufLaeuft: false, restBis: 0, letzteFrageId: null, antwort: null, autoAufgeloest: false };
  }

  async function liveErstellen() {
    const o = S.online;
    if (!o || o.liveBusy) return;
    const name = String(o.nameEingabe || "").trim();
    o.liveFehler = "";
    if (!name) { o.liveFehler = "Bitte deinen Namen eingeben."; render(); return; }
    if (!onlineBereit()) return;
    o.liveBusy = true;
    render();
    try {
      const a = await onlineApi("live", { name: name });
      if (S.online !== o) return;
      o.liveBusy = false;
      if (!a.ok) { o.liveFehler = a.fehler || "Die Lobby konnte nicht erstellt werden."; render(); return; }
      S.live = leererLive();
      S.live.ansicht = "host";
      S.live.code = a.daten.code;
      S.live.token = a.daten.token;
      S.live.name = name;
      S.live.host = true;
      liveUebernehmen(a.daten.lobby);
      livePollStart();
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
    } catch (e) {
      if (S.online !== o) return;
      o.liveBusy = false;
      o.liveFehler = e.message || "Keine Verbindung zum Online-Server.";
      render();
    }
  }

  async function liveBeitreten() {
    const o = S.online;
    if (!o || o.liveBusy) return;
    const name = String(o.nameEingabe || "").trim();
    const code = String(o.liveCode || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    o.liveFehler = "";
    if (!code) { o.liveFehler = "Bitte den Lobby-Code eingeben."; render(); return; }
    if (!name) { o.liveFehler = "Bitte deinen Namen eingeben."; render(); return; }
    if (!onlineBereit()) return;
    o.liveBusy = true;
    o.liveCode = code;
    render();
    try {
      const a = await onlineApi("live/" + encodeURIComponent(code) + "/beitreten", { name: name });
      if (S.online !== o) return;
      o.liveBusy = false;
      if (!a.ok) { o.liveFehler = a.fehler || "Der Beitritt hat nicht geklappt."; render(); return; }
      S.live = leererLive();
      S.live.ansicht = "spieler";
      S.live.code = a.daten.lobby.code;
      S.live.token = a.daten.token;
      S.live.name = name;
      S.live.host = false;
      liveUebernehmen(a.daten.lobby);
      livePollStart();
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
    } catch (e) {
      if (S.online !== o) return;
      o.liveBusy = false;
      o.liveFehler = e.message || "Keine Verbindung zum Online-Server.";
      render();
    }
  }

  function liveUebernehmen(raum) {
    const l = S.live;
    if (!l || !raum) return;
    l.raum = raum;
    l.version = raum.version;
    if (typeof raum.ich === "number") l.ich = raum.ich;
    l.host = !!raum.host;
    if (raum.frage) {
      const fid = raum.frage.id + ":" + raum.runde;
      if (fid !== l.letzteFrageId) {
        l.letzteFrageId = fid;
        l.antwort = null;
        l.autoAufgeloest = false;
      }
    }
    l.restBis = raum.phase === "frage" ? Date.now() + Math.max(0, Number(raum.restMs) || 0) : 0;
  }

  async function liveAbrufen() {
    const l = S.live;
    if (!l || !l.code || l.abrufLaeuft) return;
    l.abrufLaeuft = true;
    try {
      const a = await onlineApi("live/" + encodeURIComponent(l.code) + "?token=" + encodeURIComponent(l.token), null, "GET");
      if (S.live !== l) return;
      l.abrufLaeuft = false;
      if (!a.ok) {
        if ((a.daten && a.daten.geschlossen) || a.status === 404 || a.status === 403 || a.status === 410) {
          liveBeendenLokal();
          toast(a.fehler || "Die Lobby wurde geschlossen.");
          render();
          return;
        }
        throw new Error(a.fehler || "Serverfehler");
      }
      const alt = l.version;
      liveUebernehmen(a.daten.lobby);
      if (l.version !== alt) render();
      else liveTick();
    } catch (e) {
      if (S.live !== l) return;
      l.abrufLaeuft = false;
    }
  }

  function livePollStart() {
    const l = S.live;
    if (!l) return;
    if (l.timer) clearInterval(l.timer);
    if (l.tickTimer) clearInterval(l.tickTimer);
    l.timer = setInterval(liveAbrufen, 700);
    l.tickTimer = setInterval(liveTick, 100);
  }

  function liveBeendenLokal() {
    const l = S.live;
    if (l) {
      if (l.timer) clearInterval(l.timer);
      if (l.tickTimer) clearInterval(l.tickTimer);
    }
    S.live = null;
    document.body.classList.remove("live-aktiv");
  }

  async function liveVerlassen() {
    const l = S.live;
    if (!l) return;
    const code = l.code, token = l.token, basis = onlineBasis(), host = l.host;
    liveBeendenLokal();
    render();
    if (code && token && basis) {
      try {
        await fetch(basis + "/api/online/live/" + encodeURIComponent(code) + "/aktion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: token, typ: host ? "schliessen" : "verlassen" }), keepalive: true });
      } catch (e) {}
    }
  }

  async function liveAktion(typ, extra) {
    const l = S.live;
    if (!l || l.busy) return;
    l.busy = true;
    try {
      const body = Object.assign({ token: l.token, typ: typ }, extra || {});
      const a = await onlineApi("live/" + encodeURIComponent(l.code) + "/aktion", body);
      if (S.live !== l) return;
      l.busy = false;
      if (!a.ok) {
        if (a.daten && a.daten.geschlossen) { liveBeendenLokal(); toast(a.fehler || "Die Lobby wurde geschlossen."); render(); return; }
        toast(a.fehler || "Das hat nicht geklappt."); return;
      }
      if (a.daten && a.daten.lobby) {
        liveUebernehmen(a.daten.lobby);
        render();
      }
    } catch (e) {
      if (S.live !== l) return;
      l.busy = false;
      toast(e.message || "Keine Verbindung zum Online-Server.");
    }
  }

  function liveFrageStarten() {
    const l = S.live;
    if (!l || !l.raum || !l.host) return;
    const fragen = L.liveFragen();
    const runde = (l.raum.phase === "ende" ? 0 : (l.raum.runde || 0)) + 1;
    const frage = fragen[(runde - 1) % fragen.length];
    liveAktion("start", { frage: frage, gesamt: fragen.length, runde: runde });
  }

  function liveAufloesen() { liveAktion("aufloesen"); }
  function liveWeiter() { liveAktion("weiter"); }
  function liveNochmal() { liveAktion("nochmal"); }
  function liveEnde() { liveAktion("ende"); }

  function liveAntwort(idx) {
    const l = S.live;
    if (!l || !l.raum || l.raum.phase !== "frage" || l.antwort != null) return;
    l.antwort = idx;
    render();
    liveAktion("antwort", { wahl: idx });
  }

  function liveTick() {
    const l = S.live;
    if (!l || !l.raum) return;
    const el = document.getElementById("liveZeit");
    const ring = document.getElementById("liveRing");
    const frage = l.raum.frage;
    if (l.raum.phase === "frage" && frage) {
      const rest = Math.max(0, l.restBis - Date.now());
      const sek = Math.ceil(rest / 1000);
      if (el) el.textContent = String(sek);
      if (ring) {
        const anteil = Math.max(0, Math.min(1, rest / ((Number(frage.dauer) || 15) * 1000)));
        const umfang = 2 * Math.PI * 26;
        ring.style.strokeDasharray = umfang.toFixed(2);
        ring.style.strokeDashoffset = (umfang * (1 - anteil)).toFixed(2);
      }
      if (rest <= 0 && l.host && !l.autoAufgeloest) {
        l.autoAufgeloest = true;
        liveAufloesen();
      }
    }
  }

  function liveRanglisteHtml(raum, opt) {
    const rang = raum.rangliste || [];
    const zeilen = rang.map(function (p) {
      const sp = (raum.spieler || []).find(function (s) { return s.name === p.name; }) || {};
      const plus = opt && opt.zeigePlus && raum.phase === "aufloesung" && sp.letztePunkte ? ' <span class="live-plus">+' + sp.letztePunkte + '</span>' : "";
      return '<li class="live-rang-zeile' + (p.platz === 1 ? " erster" : "") + '"><span class="live-rang-nr">' + p.platz + '</span><span class="live-rang-name">' + esc(p.name) + (sp.host ? ' <span class="host-tag">Host</span>' : "") + plus + '</span><b>' + p.punkte + '</b></li>';
    }).join("");
    return '<ol class="live-rangliste">' + zeilen + '</ol>';
  }

  function liveOptionenHtml(raum, opt) {
    const frage = raum.frage;
    if (!frage) return "";
    const aufloesung = raum.phase === "aufloesung";
    const buchstaben = ["A", "B", "C", "D"];
    const spieler = raum.spieler || [];
    return '<div class="live-optionen">' + frage.optionen.map(function (text, i) {
      const richtig = aufloesung && frage.richtig === i;
      const anzahl = aufloesung ? spieler.filter(function (s) { return s.wahl === i; }).length : 0;
      const eigene = opt && opt.eigeneWahl === i;
      const klasse = "live-option" + (richtig ? " richtig" : "") + (aufloesung && !richtig ? " falsch" : "") + (eigene ? " eigene" : "");
      if (opt && opt.klickbar) {
        return '<button type="button" class="' + klasse + '" data-aktion="live-antwort" data-wert="' + i + '"' + (opt.gesperrt ? " disabled" : "") + '><span class="live-opt-buchstabe">' + buchstaben[i] + '</span><span class="live-opt-text">' + esc(text) + '</span></button>';
      }
      return '<div class="' + klasse + '"><span class="live-opt-buchstabe">' + buchstaben[i] + '</span><span class="live-opt-text">' + esc(text) + '</span>' + (aufloesung ? '<span class="live-opt-anzahl">' + anzahl + '</span>' : "") + '</div>';
    }).join("") + '</div>';
  }

  function liveTimerHtml(raum) {
    return '<div class="live-timer" aria-label="Zeit"><span class="live-ring"><svg viewBox="0 0 60 60" aria-hidden="true"><circle class="live-ring-spur" cx="30" cy="30" r="26"></circle><circle class="live-ring-lauf" id="liveRing" cx="30" cy="30" r="26"></circle></svg><b id="liveZeit">' + Math.max(0, Math.ceil((Number(raum.restMs) || 0) / 1000)) + '</b></span></div>';
  }

  function liveHostHtml() {
    const l = S.live;
    const raum = l.raum;
    const phase = raum.phase;
    const frage = raum.frage;
    const leute = raum.spieler || [];
    const hostName = (leute.find(function (s) { return s.host; }) || {}).name || l.name;
    let inhalt = "";
    if (phase === "lobby") {
      const naechste = (raum.runde || 0) + 1;
      inhalt = '<div class="live-host-lobby">' +
        '<div class="live-code-box"><span class="fb-label">LOBBY-CODE · BEITRETEN MIT DEM HANDY</span><div class="live-code" aria-label="Lobby-Code ' + esc(raum.code) + '">' + esc(raum.code) + '</div>' +
        '<p class="live-code-hinweis">FlightBull öffnen → <b>Online spielen</b> → <b>Live-Lobby</b> → Code eingeben und Namen eintragen.</p>' +
        '<button type="button" class="knopf leise klein" data-aktion="live-kopieren">Code kopieren</button></div>' +
        '<div class="live-host-spieler"><h2>Beigetreten (' + leute.length + ')</h2><div class="live-spieler-chips">' + leute.map(function (s) { return '<span class="live-chip' + (s.host ? " host" : "") + '">' + esc(s.name) + (s.host ? ' <small>Host</small>' : "") + '</span>'; }).join("") + '</div>' +
        (leute.length < 2 ? '<p class="hinweis">Warte auf Mitspieler – sie treten mit dem Code oben bei.</p>' : '<p class="hinweis">Alle da? Dann starte die erste Frage. Insgesamt ' + raum.gesamt + ' Fragen, je ' + L.LIVE_FRAGE_SEKUNDEN + ' Sekunden.</p>') + '</div>' +
        '<div class="live-host-aktionen"><button type="button" class="knopf gold gross" data-aktion="live-start">' + (naechste === 1 ? "Erste Frage starten" : "Frage " + naechste + " starten") + '</button>' +
        (raum.runde > 0 ? '<button type="button" class="knopf leise" data-aktion="live-ende">Quiz beenden</button>' : "") +
        '<button type="button" class="knopf leise" data-aktion="live-verlassen">Lobby schließen</button></div></div>';
    } else if (phase === "frage" || phase === "aufloesung") {
      const aufloesung = phase === "aufloesung";
      const geantwortet = leute.filter(function (s) { return s.hat; }).length;
      const gaeste = leute.filter(function (s) { return !s.host; }).length;
      inhalt = '<div class="live-frage-kopf"><span class="fb-label">FRAGE ' + raum.runde + ' / ' + raum.gesamt + '</span>' + (aufloesung ? '<span class="live-status">AUFLÖSUNG</span>' : liveTimerHtml(raum)) + '</div>' +
        '<h2 class="live-frage-text">' + esc(frage.text) + '</h2>' +
        liveOptionenHtml(raum, null) +
        (aufloesung
          ? '<div class="live-aufloesung"><div class="live-rang-box"><h3>Rangliste nach Runde ' + raum.runde + '</h3>' + liveRanglisteHtml(raum, { zeigePlus: true }) + '</div>' +
            '<div class="live-host-aktionen">' + (raum.runde >= raum.gesamt ? '<button type="button" class="knopf gold gross" data-aktion="live-ende">Ergebnis anzeigen</button>' : '<button type="button" class="knopf gold gross" data-aktion="live-start">Nächste Frage</button>') + '</div></div>'
          : '<div class="live-antworten"><span class="live-antworten-zahl">' + geantwortet + ' / ' + gaeste + '</span><span>Antworten eingegangen</span><button type="button" class="knopf" data-aktion="live-aufloesen">Jetzt auflösen</button></div>') +
        '<div class="live-host-fuss"><span>Code <b>' + esc(raum.code) + '</b> · Host: ' + esc(hostName) + '</span><button type="button" class="knopf leise klein" data-aktion="live-verlassen">Lobby schließen</button></div>';
    } else {
      const rang = raum.rangliste || [];
      const sieger = rang[0];
      inhalt = '<div class="live-ende"><span class="fb-label">QUIZ BEENDET</span>' +
        (sieger ? '<h2 class="live-sieger">' + esc(sieger.name) + ' gewinnt!</h2><p class="live-sieger-punkte">' + sieger.punkte + ' Punkte</p>' : "") +
        '<div class="live-rang-box"><h3>Endstand</h3>' + liveRanglisteHtml(raum, null) + '</div>' +
        '<div class="live-host-aktionen"><button type="button" class="knopf gold gross" data-aktion="live-nochmal">Nochmal spielen</button><button type="button" class="knopf leise" data-aktion="live-verlassen">Lobby schließen</button></div></div>';
    }
    return '<section class="live live-host">' +
      '<div class="live-kopf"><div><span class="fb-label">LIVE-LOBBY · HOST-BILDSCHIRM</span><h1>FlightBull Live</h1></div>' +
      '<div class="live-kopf-rechts"><span class="live-code-klein">CODE <b>' + esc(raum.code) + '</b></span>' +
      '<button type="button" class="knopf leise klein" data-aktion="live-vollbild">Vollbild</button></div></div>' +
      inhalt + '</section>';
  }

  function liveSpielerHtml() {
    const l = S.live;
    const raum = l.raum;
    const phase = raum.phase;
    const frage = raum.frage;
    const leute = raum.spieler || [];
    const ich = leute.find(function (s) { return s.name === l.name; }) || null;
    const rang = raum.rangliste || [];
    const meinPlatz = rang.find(function (p) { return p.name === l.name; });
    let inhalt = "";
    if (phase === "lobby") {
      inhalt = '<div class="live-spieler-warten"><span class="live-puls" aria-hidden="true"></span><h2>Du bist dabei!</h2>' +
        '<p class="hinweis">Warte auf den Host – er startet die nächste Frage. Schau auf den großen Bildschirm.</p>' +
        '<div class="live-spieler-stand"><span>Lobby <b>' + esc(raum.code) + '</b></span><span>Spieler <b>' + leute.length + '</b></span>' + (meinPlatz ? '<span>Punkte <b>' + meinPlatz.punkte + '</b></span>' : "") + '</div></div>';
    } else if (phase === "frage") {
      const gewaehlt = l.antwort != null ? l.antwort : (ich && ich.hat ? -2 : null);
      inhalt = '<div class="live-frage-kopf"><span class="fb-label">FRAGE ' + raum.runde + ' / ' + raum.gesamt + '</span>' + liveTimerHtml(raum) + '</div>' +
        '<h2 class="live-frage-text">' + esc(frage.text) + '</h2>' +
        liveOptionenHtml(raum, { klickbar: true, gesperrt: gewaehlt != null, eigeneWahl: gewaehlt != null && gewaehlt >= 0 ? gewaehlt : null }) +
        (gewaehlt != null ? '<p class="live-gewaehlt">Antwort abgegeben – warte auf die Auflösung …</p>' : '<p class="live-tipp">Tippe die richtige Antwort an. Schneller = mehr Punkte.</p>');
    } else if (phase === "aufloesung") {
      const wahl = ich ? ich.wahl : null;
      const richtig = wahl === frage.richtig;
      const punkte = ich ? (ich.letztePunkte || 0) : 0;
      inhalt = '<div class="live-ergebnis ' + (richtig ? "gut" : "schlecht") + '"><span class="fb-label">AUFLÖSUNG · FRAGE ' + raum.runde + '</span>' +
        '<h2>' + (wahl == null ? "Keine Antwort" : richtig ? "Richtig!" : "Leider falsch") + '</h2>' +
        '<p class="live-ergebnis-punkte">' + (punkte > 0 ? "+" + punkte + " Punkte" : "+0 Punkte") + '</p>' +
        '<p class="hinweis">Richtige Antwort: <b>' + esc(frage.optionen[frage.richtig]) + '</b></p></div>' +
        '<h3 class="live-frage-text live-frage-klein">' + esc(frage.text) + '</h3>' +
        liveOptionenHtml(raum, { eigeneWahl: wahl }) +
        '<div class="live-rang-box"><h3>Rangliste</h3>' + liveRanglisteHtml(raum, { zeigePlus: true }) + '</div>' +
        '<p class="live-tipp">Warte auf den Host – gleich kommt die nächste Frage.</p>';
    } else {
      const sieger = rang[0];
      inhalt = '<div class="live-ende"><span class="fb-label">QUIZ BEENDET</span>' +
        '<h2 class="live-sieger">' + (meinPlatz && meinPlatz.platz === 1 ? "Du gewinnst!" : esc(sieger ? sieger.name + " gewinnt!" : "Fertig!")) + '</h2>' +
        (meinPlatz ? '<p class="live-sieger-punkte">Platz ' + meinPlatz.platz + ' · ' + meinPlatz.punkte + ' Punkte</p>' : "") +
        '<div class="live-rang-box"><h3>Endstand</h3>' + liveRanglisteHtml(raum, null) + '</div>' +
        '<p class="live-tipp">Warte auf den Host – er kann nochmal starten.</p></div>';
    }
    return '<section class="live live-spieler">' +
      '<div class="live-kopf"><div><span class="fb-label">LIVE-LOBBY · ' + esc(l.name) + '</span><h1>FlightBull Live</h1></div>' +
      '<div class="live-kopf-rechts"><span class="live-code-klein">CODE <b>' + esc(raum.code) + '</b></span>' +
      '<button type="button" class="knopf leise klein" data-aktion="live-verlassen">Verlassen</button></div></div>' +
      inhalt + '</section>';
  }

  function liveHtml() {
    const l = S.live;
    if (!l || !l.raum) return onlineStartHtml();
    return l.host ? liveHostHtml() : liveSpielerHtml();
  }

  function onlineLobbyHtml() {
    const o = S.online;
    const raum = o && o.raum;
    if (!raum) return onlineStartHtml();
    const leute = raum.spieler.filter(function (s) { return !s.weg; });
    const hinweis = onlineSpielHinweis(raum, leute.length);
    const ichName = raum.spieler[o.ich] && !raum.spieler[o.ich].weg ? raum.spieler[o.ich].name : o.name;
    const hc = raum.handicap && typeof raum.handicap === "object" ? raum.handicap : {};
    const hcLeute = leute.filter(function (s) { return hc[s.name]; });
    const hcAktiv = hcLeute.length > 0;
    function hcKurz(name) {
      const h = hc[name];
      if (!h) return "";
      const teile = [];
      if (h.start != null) teile.push("Start " + h.start);
      if (Number(h.extraDarts) > 0) teile.push((3 + Number(h.extraDarts)) + " Darts");
      return teile.length ? '<span class="hc-tag">Handicap: ' + esc(teile.join(" · ")) + "</span>" : "";
    }
    let hcHtml = "";
    if (raum.modus === "x01") {
      if (o.host) {
        const startWerte = [401, 351, 301, 251, 201, 151, 101];
        hcHtml = '<div class="hc-box online-hc"><div class="hc-kopf"><strong>Handicap</strong><span class="legende-klein">Startrest senken oder zusätzliche Darts geben – z. B. 501 gegen 401. Handicap-Spiele sind immer ohne Elo.</span></div>' +
          leute.map(function (s) {
            const h = hc[s.name] || {};
            const start = h.start != null ? Number(h.start) : null;
            const extra = Number(h.extraDarts) || 0;
            return '<div class="hc-zeile"><span class="hc-name">' + esc(s.name) + (s.name === ichName ? ' <span class="du-tag">Du</span>' : "") + '</span>' +
              '<label class="hc-feld"><span>Startrest</span><select class="eingabe hc-select" data-online-hc-start="' + esc(s.name) + '"' + (o.busy ? " disabled" : "") + '>' +
                '<option value="">501 (Standard)</option>' +
                startWerte.map(function (n) { return '<option value="' + n + '"' + (start === n ? " selected" : "") + '>' + n + '</option>'; }).join("") +
              '</select></label>' +
              '<label class="hc-feld"><span>Darts pro Aufnahme</span><select class="eingabe hc-select" data-online-hc-extra="' + esc(s.name) + '"' + (o.busy ? " disabled" : "") + '>' +
                [0, 1, 2].map(function (n) {
                  return '<option value="' + n + '"' + (extra === n ? " selected" : "") + '>' + (3 + n) + (n ? " (+" + n + " Dart" + (n === 1 ? "" : "s") + ")" : " (Standard)") + '</option>';
                }).join("") +
              '</select></label></div>';
          }).join("") + '</div>';
      } else if (hcAktiv) {
        hcHtml = '<div class="hc-box online-hc"><div class="hc-kopf"><strong>Handicap</strong><span class="legende-klein">Vom Gastgeber eingestellt · ohne Elo</span></div>' +
          '<p class="hinweis">' + hcLeute.map(function (s) {
            const h = hc[s.name];
            const teile = [];
            if (h.start != null) teile.push("Start " + h.start);
            if (Number(h.extraDarts) > 0) teile.push((3 + Number(h.extraDarts)) + " Darts");
            return esc(s.name) + ": " + teile.join(", ");
          }).join(" · ") + "</p></div>";
      } else {
        hcHtml = '<p class="hinweis">Der Gastgeber kann im Wartebereich ein Handicap einstellen (Startrest oder mehr Darts pro Aufnahme) – das Spiel ist dann ohne Elo.</p>';
      }
    }
    return '<section class="start start-online start-lobby">' +
      '<div class="setup-kopf">' +
        '<button type="button" class="zurueck" data-aktion="online-verlassen" aria-label="Raum verlassen">' + ICONS.zurueck + '</button>' +
        '<div class="setup-titel"><p class="ueber">Online-Raum · Wartebereich</p><div class="titel-zeile"><h1>Raum ' + esc(o.code) + '</h1></div>' +
          '<p class="unter">' + esc(onlineModusText(raum)) + " · Ein Leg · " + (hcAktiv ? "Handicap · " : "") + (raum.elo ? "Mit Elo" : "ohne Elo") + "</p></div>" +
      '</div>' +
      (o.fehler ? '<div class="warnung online-fehler" role="alert">' + esc(o.fehler) + "</div>" : "") +
      '<div class="karte online-lobby">' +
        '<div class="online-code-box"><p class="ueber">Raumcode</p><div class="online-code" aria-label="Raumcode ' + esc(o.code) + '">' + esc(o.code) + "</div>" +
          '<button type="button" class="knopf" data-aktion="online-kopieren">' + (o.kopiert ? "Code kopiert ✓" : "Code kopieren") + "</button>" +
          '<p class="hinweis">Freunde öffnen FlightBull → „Online spielen“ → „Raum beitreten“ und geben diesen Code ein.</p></div>' +
        '<h2>Spieler im Raum (' + leute.length + ")</h2>" +
        '<ul class="online-spieler">' + leute.map(function (s, i) {
          const du = s.name === ichName;
          return '<li class="online-spieler-zeile"><span class="online-nr">' + (i + 1) + '</span><span class="online-spieler-name">' + esc(s.name) +
            (du ? ' <span class="du-tag">Du</span>' : "") + (s.host ? ' <span class="host-tag">Gastgeber</span>' : "") + hcKurz(s.name) + "</span></li>";
        }).join("") + "</ul>" +
        hcHtml +
        onlineLigaHtml(raum.liga, { host: o.host, busy: o.busy, leute: leute }) +
        '<p class="hinweis">' + (leute.length < 2
          ? "Warte auf mindestens einen Mitspieler. Der Raumcode bleibt gültig, bis du den Raum verlässt."
          : hinweis
            ? hinweis + (o.host ? " Lade weitere Spieler ein." : "")
            : (o.host ? "Alle sind da? Dann kannst du das Spiel starten. Jeder spielt auf seinem eigenen Gerät." : "Warte auf den Gastgeber – er startet das Spiel für alle.")) + "</p>" +
        (o.host
          ? '<button type="button" class="knopf gold gross" data-aktion="online-starten" ' + (o.busy || leute.length < 2 || !!hinweis ? "disabled" : "") + '>Spiel starten</button>'
          : '<div class="online-warte"><span class="online-punkt"></span>Warte auf Gastgeber ' + esc((leute.find(function (s) { return s.host; }) || {}).name || "") + " …</div>") +
        '<button type="button" class="knopf leise online-verlassen-knopf" data-aktion="online-verlassen">Raum verlassen</button>' +
      "</div>" +
      onlineFussHtml() +
    "</section>";
  }

  function onlineSpielHtml() {
    const o = S.online;
    const raum = o && o.raum;
    const spiel = raum && raum.spiel;
    if (!spiel) return onlineLobbyHtml();
    if (spiel.sieger == null) return spielHtml() + onlineFussHtml();
    const ohneElo = !!(spiel.einstellungen && spiel.einstellungen.elo === false);
    const istTeam = istTeamModus(spiel);
    const gewinner = spiel.spieler[spiel.sieger];
    const badges = '<div class="badges">' +
      '<span class="badge">' + esc(L.modusName(spiel)) + "</span>" +
      '<span class="badge online-badge">Online · ' + esc(o.code) + "</span>" +
      (spiel.einstellungen && spiel.einstellungen.handicap ? '<span class="badge handicap-badge">Handicap</span>' : "") +
      (ohneElo ? '<span class="badge elo-aus-badge">ohne Elo</span>' : "") +
    "</div>";
    const ergebnis = istTeam
      ? spiel.spieler.filter(function (p) { return p.team === gewinner.team; }).map(function (p) { return esc(p.name); }).join(" & ")
      : spiel.spieler.map(function (p) { return esc(p.name) + " " + p.legs; }).join(" · ");
    const teamZusatz = istTeam ? " Team-Spiel: zählt nicht in Spielerstatistik und Rangliste." : "";
    const panel = '<div class="karte online-ende">' +
      '<div class="online-ende-kopf"><div><p class="ueber">Online-Raum ' + esc(o.code) + '</p><h2>' + esc(istTeam ? teamName(gewinner.team) : gewinner.name) + " gewinnt</h2></div>" +
        '<span class="online-punkt"></span></div>' +
      '<p class="hinweis">' + ergebnis + "</p>" +
      (o.gespeichert
        ? '<p class="hinweis">Ergebnis ist in deinem Verlauf gespeichert' + (ohneElo ? " (ohne Elo)." : ".") + teamZusatz + "</p>"
        : '<p class="hinweis">Noch nicht gespeichert: Mit „Ergebnis speichern“ kommt es in deinen Verlauf' + (ohneElo ? " – als Spiel ohne Elo." : " und in die Rangliste.") + teamZusatz + "</p>") +
      '<div class="knopfreihe">' +
        '<button type="button" class="knopf leise" data-aktion="online-verlassen">Raum verlassen</button>' +
        (o.host ? '<button type="button" class="knopf" data-aktion="online-revanche" ' + (o.busy ? "disabled" : "") + ">Revanche</button>" : "") +
        '<button type="button" class="knopf gold" data-aktion="online-speichern" ' + (o.gespeichert ? "disabled" : "") + ">" + (o.gespeichert ? "Gespeichert ✓" : "Ergebnis speichern") + "</button>" +
      "</div>" +
      (!o.host ? '<p class="hinweis online-warte-klein">Der Gastgeber kann eine neue Runde starten.</p>' : "") +
    "</div>";
    return '<section class="spiel spiel-fertig">' +
      '<div class="spiel-kopf">' + badges + '<button type="button" class="icon-knopf" data-aktion="spiel-einstellungen" aria-label="Einstellungen im Spiel" title="Einstellungen">' + ICONS.zahnrad + "</button></div>" +
      (istTeam ? teamLeiste(spiel) : '<div class="spieler-leiste">' + spielerLeiste(spiel) + "</div>") +
      panel + (o.raum && o.raum.liga ? '<div class="online-liga-ende">' + onlineLigaHtml(o.raum.liga, { busy: o.busy }) + "</div>" : "") + onlineFussHtml() +
    "</section>";
  }

  /* ---------- Kamera-Schnittstelle ---------- */

  function handyFoto() {
    return new Promise(function (resolve, reject) {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.setAttribute("capture", "environment");
      input.style.position = "fixed";
      input.style.left = "-1000px";
      input.style.top = "0";
      input.style.width = "1px";
      input.style.height = "1px";
      input.style.opacity = "0";
      let fertig = false;
      let fokusTimer = null;
      function aufraeumen() {
        clearTimeout(fokusTimer);
        window.removeEventListener("focus", beiFokus);
        try { input.remove(); } catch (e) {}
      }
      function abschluss(fn, wert) {
        if (fertig) return;
        fertig = true;
        aufraeumen();
        fn(wert);
      }
      function beiFokus() {
        clearTimeout(fokusTimer);
        fokusTimer = setTimeout(function () {
          if (!fertig && (!input.files || !input.files.length)) abschluss(resolve, null);
        }, 1500);
      }
      input.addEventListener("change", function () {
        const datei = input.files && input.files[0];
        if (!datei) { abschluss(resolve, null); return; }
        const bild = new Image();
        const url = URL.createObjectURL(datei);
        bild.onload = function () {
          try {
            const daten = bildVerkleinern(bild, 1280, 0.85);
            URL.revokeObjectURL(url);
            abschluss(resolve, daten);
          } catch (err) {
            URL.revokeObjectURL(url);
            abschluss(reject, err);
          }
        };
        bild.onerror = function () {
          URL.revokeObjectURL(url);
          abschluss(reject, new Error("Das Bild konnte nicht gelesen werden."));
        };
        bild.src = url;
      });
      input.addEventListener("cancel", function () { abschluss(resolve, null); });
      document.body.appendChild(input);
      window.addEventListener("focus", beiFokus);
      input.click();
    });
  }

  async function handyFotoMitFehler() {
    try {
      const bild = await handyFoto();
      if (!bild) toast("Kein Foto aufgenommen.");
      return bild;
    } catch (e) {
      toast("Die Handy-Kamera ließ sich nicht öffnen.");
      return null;
    }
  }

  function bildVerkleinern(quelle, maxSeite, qualitaet) {
    const b = quelle.naturalWidth || quelle.videoWidth || quelle.width || 0;
    const h = quelle.naturalHeight || quelle.videoHeight || quelle.height || 0;
    if (!b || !h) throw new Error("Das Bild ist leer.");
    const f = Math.min(1, maxSeite / Math.max(b, h));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(b * f));
    c.height = Math.max(1, Math.round(h * f));
    c.getContext("2d").drawImage(quelle, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", qualitaet || 0.85);
  }

  async function handyKameraTesten() {
    const bild = await handyFotoMitFehler();
    if (!bild) return;
    const probe = new Image();
    probe.onload = function () {
      modal(
        "<h2>Handy-Kamera funktioniert</h2>" +
        '<p class="hinweis">Das Foto ist ' + probe.naturalWidth + "×" + probe.naturalHeight + " Pixel. Beim Live-Scannen oder Foto-Scannen öffnet sich die Kamera wieder.</p>" +
        '<img class="scan-bild" src="' + esc(bild) + '" alt="Testfoto der Handy-Kamera">' +
        '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="modal-zu">Schließen</button></div>',
        true,
        true
      );
    };
    probe.src = bild;
  }

  async function kameraStatus(neuZeichnen) {
    if (!S.api) {
      S.kamera = null;
      return;
    }
    try {
      const r = await fetch("api/kamera/status", { cache: "no-store" });
      if (r.ok) S.kamera = await r.json();
    } catch (e) {
      S.kamera = null;
    }
    if (neuZeichnen && (S.tab === "einstellungen" || S.tab === "spiel") && $("#modal").hidden) render();
  }

  async function infoLaden(neuZeichnen) {
    if (!S.api) return;
    try {
      const r = await fetch("api/info", { cache: "no-store" });
      if (r.ok) S.info = await r.json();
    } catch (e) {}
    if (neuZeichnen && S.tab === "einstellungen" && $("#modal").hidden) render();
  }

  async function kameraAnwenden() {
    if (!S.api) return;
    try {
      await fetch("api/kamera/quelle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(S.daten.einstellungen.kamera)
      });
    } catch (e) {}
  }

  function kameraStop() {
    if (!S.api) return;
    fetch("api/kamera/stoppen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    }).catch(function () {});
  }

  async function kameraSuchen(art, zeigeToast) {
    if (!S.api) {
      if (zeigeToast) toast("Die Kamerasuche gibt es nur in der Desktop-App.");
      return;
    }
    const quelle = art === "usb" ? "usb" : "webcam";
    if (zeigeToast) {
      S.kameraSuche = true;
      if (S.tab === "einstellungen") render();
    }
    try {
      const r = await fetch("api/kamera/suchen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ art: quelle })
      });
      const o = await r.json().catch(function () { return {}; });
      if (r.ok && o.kamera) S.kamera = o.kamera;
      if (r.ok && o.ok && o.kamera && o.kamera.quelle) {
        S.daten.einstellungen.kamera.art = quelle;
        S.daten.einstellungen.kamera.index = Number(o.kamera.quelle.index) || 0;
        speichern();
      }
      if (zeigeToast) {
        if (r.ok && o.ok) toast("Kamera " + (Number(o.index) + 1) + " gefunden und ausgewählt.");
        else toast((o.kamera && o.kamera.fehler) || o.fehler || "Keine Kamera gefunden.");
      }
    } catch (e) {
      if (zeigeToast) toast("Die Kamerasuche hat nicht geklappt.");
    } finally {
      S.kameraSuche = false;
      if (S.tab === "einstellungen" || (S.tab === "spiel" && S.daten && S.daten.laufendesSpiel)) {
        if ($("#modal").hidden) render();
      }
    }
  }

  async function kameraSpeichern() {
    const idxEl = $("#kameraIndex");
    const urlEl = $("#kameraUrl");
    const alt = S.daten.einstellungen.kamera;
    const k = {
      art: alt.art,
      index: idxEl ? Number(idxEl.value) || 0 : alt.index,
      url: urlEl ? urlEl.value.trim() : (S.kameraUrl || alt.url || "")
    };
    S.kameraUrl = k.url;
    S.daten.einstellungen.kamera = k;
    speichern();
    await kameraAnwenden();
    await kameraStatus(true);
  }

  async function kameraTesten() {
    if (HANDY) { await handyKameraTesten(); return; }
    await kameraSpeichern();
    try {
      const r = await fetch("api/kamera/testen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}"
      });
      const o = await r.json().catch(function () { return {}; });
      await kameraStatus(false);
      if (o.ok && o.kamera && o.kamera.quelle) {
        S.daten.einstellungen.kamera.index = Number(o.kamera.quelle.index) || 0;
        speichern();
        toast("Kamera " + (Number(o.kamera.quelle.index) + 1) + " ist verbunden.");
      } else {
        const fehler = (S.kamera && S.kamera.fehler) || (o.kamera && o.kamera.fehler) || "Kamera nicht erreichbar.";
        toast("Kein Bild: " + fehler);
      }
      if ((S.tab === "einstellungen" || S.tab === "spiel") && $("#modal").hidden) render();
    } catch (e) {
      toast("Kamera nur in der Desktop-App verfügbar.");
    }
  }

  function kameraVorschau() {
    if (HANDY) { handyKameraTesten(); return; }
    S.kameraOffen = true;
    modal(
      "<h2>Livebild</h2><p class=\"hinweis\">So sieht die Kamera das Board. Kamera fest ausrichten, dann einrichten.</p>" +
      '<div class="kalib-bild"><img src="api/kamera/vorschau?t=' + Date.now() + '" alt="Livebild der Kamera"></div>' +
      '<p class="hinweis">Kein Bild? Quelle prüfen und „Verbindung testen“ drücken.</p>' +
      '<div class="knopfreihe"><button type="button" class="knopf" data-aktion="modal-zu">Schließen</button></div>',
      true,
      true
    );
  }

  async function kameraEinrichten() {
    if (HANDY) {
      const bild = await handyFotoMitFehler();
      if (!bild) return;
      S.kalib = { punkte: [], schritt: "punkte", groesse: [0, 0], bild: bild };
      S.kameraOffen = true;
      kalibModal();
      return;
    }
    S.kalib = { punkte: [], schritt: "punkte", groesse: [0, 0] };
    S.kameraOffen = true;
    kalibModal();
  }

  function kalibModal() {
    const k = S.kalib;
    if (!k) return;
    if (k.schritt === "punkte") {
      const reihen = ["20 (oben)", "6 (rechts)", "3 (unten)", "11 (links)"];
      const naechste = reihen[k.punkte.length] || "alle Punkte gesetzt";
      const marken = k.punkte.map(function (p, i) {
        const x = k.groesse[0] ? (p.x / k.groesse[0]) * 100 : 50;
        const y = k.groesse[1] ? (p.y / k.groesse[1]) * 100 : 50;
        return '<span class="kalib-marke" style="left:' + x + "%;top:" + y + '%">' + (i + 1) + "</span>";
      }).join("");
      const bildQuelle = k.bild ? k.bild : "api/kamera/vorschau?t=" + Date.now();
      modal(
        "<h2>Board einrichten</h2>" +
        '<p class="hinweis">Tippe auf dem ' + (HANDY ? "Foto" : "Kamerabild") + ' die Mitte der Doppelfelder an: <b>20 oben</b>, <b>6 rechts</b>, <b>3 unten</b>, <b>11 links</b>.</p>' +
        '<p class="hinweis">Nächster Punkt: <b>' + naechste + "</b></p>" +
        '<div class="kalib-bild"><img id="kalibBild" src="' + esc(bildQuelle) + '" alt="' + (HANDY ? "Foto vom Board" : "Livebild zum Einrichten") + '">' + marken + "</div>" +
        '<p class="hinweis">' + (HANDY ? "Ein Tipp auf das Foto setzt den Punkt. Das Handy muss fest stehen." : (S.kamera && S.kamera.fehler ? esc(S.kamera.fehler) : "Ein Tipp auf das Bild setzt den Punkt. Die Kamera muss fest stehen.")) + "</p>" +
        '<div class="knopfreihe"><button type="button" class="knopf leise" data-aktion="kalib-undo" ' + (k.punkte.length ? "" : "disabled") + ">Letzten Punkt löschen</button>" +
        '<button type="button" class="knopf gold" data-aktion="kalib-speichern" ' + (k.punkte.length === 4 ? "" : "disabled") + ">Kalibrierung speichern</button></div>",
        true,
        true
      );
    } else if (k.schritt === "referenz") {
      modal(
        "<h2>Leeres Board aufnehmen</h2>" +
        '<p class="hinweis">Nimm jetzt <b>alle Darts</b> aus dem Board. Das Licht soll wie beim Spielen sein. Dann nimm das leere Board auf.</p>' +
        (HANDY
          ? '<p class="hinweis">Beim Antippen öffnet sich die Handy-Kamera. Fotografiere das leere Board von derselben Stelle aus wie vorher.</p>'
          : '<div class="kalib-bild"><img src="api/kamera/vorschau?t=' + Date.now() + '" alt="Livebild vom leeren Board"></div>') +
        '<div class="knopfreihe"><button type="button" class="knopf leise" data-aktion="kalib-neu">Nochmal einrichten</button>' +
        '<button type="button" class="knopf gold" data-aktion="referenz-aufnehmen">' + (HANDY ? "Leeres Board fotografieren" : "Leeres Board aufnehmen") + "</button></div>",
        true,
        true
      );
    } else {
      modal(
        "<h2>Kamera ist bereit</h2>" +
        '<p class="hinweis">' + (HANDY ? "Das Board ist eingerichtet. Jetzt kannst du den Live-Scanner starten oder „Foto scannen“ nutzen." : "Das Board ist eingerichtet. Beim Spielen die drei Darts stecken lassen und „Würfe scannen“ drücken.") + '</p>' +
        '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="kalib-fertig">Fertig</button></div>',
        true
      );
    }
  }

  function kalibKlick(e) {
    const k = S.kalib;
    if (!k || k.schritt !== "punkte" || k.punkte.length >= 4) return;
    const img = e.target;
    if (!img || !img.naturalWidth) return;
    const r = img.getBoundingClientRect();
    const x = (e.clientX - r.left) * (img.naturalWidth / r.width);
    const y = (e.clientY - r.top) * (img.naturalHeight / r.height);
    k.groesse = [img.naturalWidth, img.naturalHeight];
    k.punkte.push({ x: x, y: y });
    kalibModal();
  }

  async function kalibSpeichern() {
    const k = S.kalib;
    if (!k || k.punkte.length !== 4) return;
    try {
      const nutzlast = { punkte: k.punkte.map(function (p) { return [p.x, p.y]; }) };
      if (k.bild) nutzlast.bild = k.bild;
      const r = await fetch("api/kamera/einrichten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nutzlast)
      });
      const o = await r.json().catch(function () { return {}; });
      if (!r.ok) {
        toast(o.fehler || "Die Kalibrierung hat nicht geklappt.");
        return;
      }
      k.schritt = "referenz";
      kalibModal();
      await kameraStatus(false);
    } catch (e) {
      toast(LOKAL ? "Die Kalibrierung hat nicht geklappt." : (HANDY ? "Die Verbindung zum PC ist weg." : "Die Kamera ist nur in der Desktop-App verfügbar."));
    }
  }

  async function referenzAufnehmen(vonModal) {
    let handyBild = null;
    if (HANDY) {
      handyBild = await handyFotoMitFehler();
      if (!handyBild) return;
    }
    try {
      const r = await fetch("api/kamera/referenz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(handyBild ? { bild: handyBild } : {})
      });
      const o = await r.json().catch(function () { return {}; });
      if (!r.ok) {
        toast(o.fehler || "Die Referenz konnte nicht gespeichert werden.");
        return;
      }
      if (vonModal && S.kalib) {
        S.kalib.schritt = "fertig";
        kalibModal();
      } else {
        toast("Referenz gespeichert.");
      }
      await kameraStatus(true);
    } catch (e) {
      toast(LOKAL ? "Die Referenz konnte nicht gespeichert werden." : (HANDY ? "Die Verbindung zum PC ist weg." : "Die Kamera ist nur in der Desktop-App verfügbar."));
    }
  }

  /* ---------- Neue Helfer: Sets, Abzeichen, Liga, Sprache, Aufwärmen, Teams, Teilen, Mini ---------- */

  async function kopiereText(text) {
    const wert = String(text == null ? "" : text);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(wert);
        return true;
      }
    } catch (e) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = wert;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-1000px";
      ta.style.top = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  function androidTeilenTextMoeglich() {
    const b = androidBruecke();
    if (b && typeof b.teilenText === "function") return true;
    return typeof navigator !== "undefined" && !!navigator.share;
  }

  function blobZuBase64(blob) {
    return new Promise(function (resolve) {
      try {
        const reader = new FileReader();
        reader.onload = function () {
          try {
            const s = String(reader.result || "");
            const i = s.indexOf(",");
            resolve(i >= 0 ? s.slice(i + 1) : s);
          } catch (e) { resolve(""); }
        };
        reader.onerror = function () { resolve(""); };
        reader.readAsDataURL(blob);
      } catch (e) {
        resolve("");
      }
    });
  }

  async function teileText(titel, text) {
    const b = androidBruecke();
    if (b && typeof b.teilenText === "function") {
      try {
        if (b.teilenText(String(titel || ""), String(text || ""))) return true;
      } catch (e) {}
    }
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: titel, text: text });
        return true;
      } catch (e) {
        return false;
      }
    }
    return false;
  }

  async function teileBildBlob(blob, name, titel, text) {
    const b = androidBruecke();
    if (!b || typeof b.teilenBild !== "function") return false;
    try {
      const base64 = await blobZuBase64(blob);
      if (!base64) return false;
      return !!b.teilenBild(String(name || "flightbull.png"), base64);
    } catch (e) {
      return false;
    }
  }

  async function bildSpeichernAktion() {
    let bild = S.letztesBild;
    if (!bild && S.ergebnisKarte && S.ergebnisKarte.blob) {
      bild = { blob: S.ergebnisKarte.blob, name: S.ergebnisKarte.name || "flightbull-ergebnis.png" };
    }
    if (!bild || !bild.blob) { toast("Bild nicht verfügbar."); return; }
    const b = androidBruecke();
    if (b && typeof b.bildSpeichern === "function") {
      let base64 = "";
      try { base64 = await blobZuBase64(bild.blob); } catch (e) { base64 = ""; }
      if (!base64) { toast("Bild konnte nicht gespeichert werden."); return; }
      let antwort = null;
      try { antwort = JSON.parse(String(b.bildSpeichern(bild.name, base64) || "")); } catch (e) { antwort = null; }
      if (antwort && antwort.ok) {
        toast("Bild gespeichert: " + (antwort.pfad || bild.name));
      } else {
        toast("Bild konnte nicht gespeichert werden" + (antwort && antwort.fehler ? ": " + antwort.fehler : "."));
      }
      return;
    }
    try {
      const url = URL.createObjectURL(bild.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = bild.name;
      a.rel = "noopener";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
      toast("Bild gespeichert: " + bild.name);
    } catch (e) {
      toast("Bild konnte nicht gespeichert werden.");
    }
  }

  function dartSetAusWahl() {
    if (!S.daten || !Array.isArray(S.daten.dartSets)) return null;
    const ds = S.daten.dartSets.find(function (x) { return x.id === S.dartSetWahl; });
    return ds ? { id: ds.id, name: ds.name, art: ds.art } : null;
  }

  function dartSetsKarteHtml() {
    const sets = S.daten.dartSets || [];
    const liste = sets.length
      ? '<ul class="set-liste">' + sets.map(function (s) {
          return '<li class="set-zeile"><span class="set-name">' + esc(s.name) + ' <span class="set-tag ' + s.art + '">' + (s.art === "leih" ? "Geliehen" : "Eigen") + '</span></span>' +
            '<span class="set-knoepfe"><button type="button" class="knopf leise klein" data-aktion="set-art" data-wert="' + esc(s.id) + '">' + (s.art === "leih" ? "Als eigen" : "Als geliehen") + '</button>' +
            '<button type="button" class="knopf leise klein" data-aktion="set-loeschen" data-wert="' + esc(s.id) + '">Löschen</button></span></li>';
        }).join("") + '</ul>'
      : '<p class="hinweis">Noch keine Sets angelegt.</p>';
    return '<div class="karte set-karte"><h2>Dart-Sets</h2>' +
      '<p class="hinweis">Lege eigene und geliehene Darts mit Namen an (z. B. „Meine Steeldarts“ oder „Leihdarts von Aaron“). Wähle das Set beim Spielstart – die Statistik läuft pro Set getrennt.</p>' + liste +
      '<div class="zeile set-neu"><input id="dartSetName" class="eingabe" maxlength="28" aria-label="Name des Dart-Sets" placeholder="z. B. Leihdarts von Aaron" value="' + esc(S.setEingabe) + '">' +
      '<select id="dartSetArt" class="eingabe set-art-wahl"><option value="eigen"' + (S.setArt !== "leih" ? " selected" : "") + '>Eigene Darts</option><option value="leih"' + (S.setArt === "leih" ? " selected" : "") + '>Geliehen</option></select>' +
      '<button type="button" class="knopf" data-aktion="set-add">Hinzufügen</button></div></div>';
  }

  const ABZEICHEN_ICON = {
    erster180: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>',
    dreiLegs: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 19V9M12 19V5M18 19v-7"/></svg>',
    besterAverage: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19h16M5 15l4-4 3 3 6-7"/><path d="M15 7h3v3"/></svg>',
    saubererCheckout: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'
  };
  const ABZEICHEN_FALLBACK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z"/></svg>';

  function abzeichenProfilHtml() {
    const abz = S.daten.abzeichen || [];
    const karten = L.ABZEICHEN.map(function (b) {
      const meine = abz.filter(function (x) { return x.id === b.id; });
      const namen = [];
      meine.forEach(function (x) { if (namen.indexOf(x.spieler) < 0) namen.push(x.spieler); });
      const datumText = meine.length && meine[0].datum ? datum(meine[0].datum) : "";
      return '<div class="abzeichen-karte ' + (meine.length ? "verdient" : "offen") + '">' +
        '<span class="abzeichen-ico" aria-hidden="true">' + (ABZEICHEN_ICON[b.id] || ABZEICHEN_FALLBACK) + '</span>' +
        '<div class="abzeichen-text"><b>' + esc(b.titel) + '</b><p>' + esc(b.text) + '</p>' +
        (meine.length
          ? '<span class="abzeichen-wer">' + esc(namen.join(", ")) + (datumText ? " · " + esc(datumText) : "") + '</span>'
          : '<span class="abzeichen-wer offen">Noch offen</span>') +
        '</div></div>';
    }).join("");
    return '<div class="karte abzeichen-box"><h2>Sitzungs-Abzeichen</h2>' +
      '<p class="hinweis">Kleine Auszeichnungen nach deinen Spielen – komplett offline, ohne Online-Konto. Sie erscheinen automatisch im Profil, sobald du ein Spiel speicherst.</p>' +
      '<div class="abzeichen-raster">' + karten + '</div></div>';
  }

  function dartSetStatistikHtml() {
    const liste = L.dartSetStatistik(S.daten.verlauf);
    if (!liste.length) {
      return '<h2 class="abschnitt-titel">Dart-Sets</h2><div class="karte"><h2>Statistik pro Dart-Set</h2><p class="hinweis">Noch keine Spiele mit Dart-Set. Lege unter „Ich“ → „Dart-Sets“ eigene oder geliehene Darts an und wähle das Set beim Spielstart.</p></div>';
    }
    const karten = liste.map(function (s) {
      const spieler = s.spielerListe.length
        ? '<div class="stat-rahmen" style="margin-top:10px"><table class="statistik"><thead><tr><th>Spieler</th><th>Spiele</th><th>Schnitt</th><th>180</th><th>Checkouts</th></tr></thead><tbody>' +
          s.spielerListe.map(function (p) {
            return '<tr><td>' + esc(p.name) + '</td><td>' + p.spiele + '</td><td>' + fmtZahl(p.schnitt, 1) + '</td><td>' + p.genau180 + '</td><td>' + p.checkouts + '</td></tr>';
          }).join("") + '</tbody></table></div>'
        : "";
      return '<div class="karte set-stat-karte"><div class="set-stat-kopf"><h3>' + esc(s.name) + '</h3><span class="set-tag ' + s.art + '">' + (s.art === "leih" ? "Geliehen" : "Eigene Darts") + '</span></div>' +
        '<div class="set-zahlen"><span><b>Spiele</b>' + s.spiele + '</span><span><b>Legs</b>' + s.legs + '</span><span><b>Schnitt</b>' + (s.darts ? fmtZahl(s.schnitt, 1) : "–") + '</span><span><b>180er</b>' + s.genau180 + '</span><span><b>Checkouts</b>' + s.checkouts + '</span></div>' + spieler + '</div>';
    }).join("");
    return '<h2 class="abschnitt-titel">Dart-Sets</h2>' + karten;
  }

  function archivHinzufuegen(spiel) {
    if (!S.daten || S.daten.verlauf.some(function (g) { return g.id === spiel.id; })) return [];
    const archiv = L.archivEintrag(spiel);
    const neu = L.abzeichenNeu(S.daten.verlauf, archiv, S.daten.abzeichen);
    const vorherRekorde = L.rekordeBerechnen(S.daten.verlauf);
    S.daten.verlauf.unshift(archiv);
    if (S.daten.verlauf.length > 200) S.daten.verlauf.length = 200;
    const nachherRekorde = L.rekordeBerechnen(S.daten.verlauf);
    S.neueRekorde = L.rekordeNeu(vorherRekorde, nachherRekorde);
    S.daten.rekorde = nachherRekorde;
    S.daten.abzeichen = (S.daten.abzeichen || []).concat(neu);
    S.daten.aktivitaet = L.aktivitaetAusArchiv(S.daten.aktivitaet, archiv);
    L.ghostsAktualisieren(S.daten);
    const planJetzt = L.trainingsplan(S.daten.verlauf, { spieler: aktiverSpielerName() });
    S.daten.trainingsplan = L.trainingsplanNachSpiel(planJetzt, S.daten.trainingsplan, spiel, archiv.beendet);
    wochenligaPruefen(false);
    wochenzieleAktualisieren(true);
    if (S.online) onlineWochenligaSenden();
    return neu;
  }

  /* ----- Online-Liga ----- */

  function onlineLigaHtml(liga, opt) {
    opt = opt || {};
    const l = liga && typeof liga === "object" ? liga : { saison: 1, punkteSieg: 2, spiele: [], tabelle: [] };
    const map = {};
    (l.tabelle || []).forEach(function (r) { if (r && r.name) map[r.name] = r; });
    (opt.leute || []).forEach(function (s) {
      const n = s && typeof s === "object" ? s.name : s;
      if (n && !map[n]) map[n] = { name: n, spiele: 0, siege: 0, legsFuer: 0, legsGegen: 0, diff: 0, punkte: 0 };
    });
    const rows = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
      if (b.punkte !== a.punkte) return b.punkte - a.punkte;
      if (b.diff !== a.diff) return b.diff - a.diff;
      if (b.legsFuer !== a.legsFuer) return b.legsFuer - a.legsFuer;
      return a.name.localeCompare(b.name, "de");
    });
    const spiele = Array.isArray(l.spiele) ? l.spiele.length : 0;
    const tabelle = rows.length
      ? '<div class="stat-rahmen"><table class="statistik liga-tabelle"><thead><tr><th>#</th><th>Name</th><th>Spiele</th><th>Legs</th><th>Punkte</th></tr></thead><tbody>' +
        rows.map(function (r, i) {
          return '<tr><td class="platz">' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td>' + r.spiele + '</td><td>' + r.legsFuer + ':' + r.legsGegen + '</td><td><b>' + r.punkte + '</b></td></tr>';
        }).join("") + '</tbody></table></div>'
      : "";
    const host = opt.host
      ? '<div class="liga-steuer"><label class="hc-feld"><span>Punkte pro Sieg</span><select class="eingabe hc-select" data-online-liga-punkte ' + (opt.busy ? "disabled" : "") + '>' +
        [2, 3].map(function (n) { return '<option value="' + n + '"' + (Number(l.punkteSieg) === n ? " selected" : "") + '>' + n + ' Punkte</option>'; }).join("") +
        '</select></label><button type="button" class="knopf leise klein" data-aktion="online-liga-neu" ' + (opt.busy ? "disabled" : "") + '>Neue Saison</button></div>'
      : "";
    return '<div class="karte online-liga-karte"><div class="online-liga-kopf"><h2>Online-Liga · ' + esc(l.name || ("Saison " + (l.saison || 1))) + '</h2>' +
      '<span class="badge">' + (Number(l.punkteSieg) === 3 ? 3 : 2) + ' Punkte pro Sieg</span></div>' +
      '<p class="hinweis">' + (spiele
        ? spiele + " Spiel" + (spiele === 1 ? "" : "e") + " in dieser Saison. Die Tabelle wächst über mehrere Abende und wird über den Raum synchronisiert."
        : "Noch keine Spiele in dieser Saison. Das erste beendete Online-Spiel trägt sich automatisch in die Tabelle ein.") + '</p>' + tabelle + host + '</div>';
  }

  function onlineWochenligaSenden() {
    const o = S.online;
    if (!o || !o.code || !o.token || !S.daten || o.busy) return;
    const name = o.name || aktiverSpielerName();
    const woche = L.isoWoche(new Date());
    const punkte = L.wochenligaPunkte(S.daten.aktivitaet, name, woche);
    const stufe = S.daten.wochenliga ? S.daten.wochenliga.stufe : "bronze";
    const schluessel = woche + "|" + punkte + "|" + stufe;
    if (o.wochenligaGesendet === schluessel) return;
    o.wochenligaGesendet = schluessel;
    onlineApi("raum/" + encodeURIComponent(o.code) + "/aktion", {
      token: o.token, typ: "wochenliga",
      wochenliga: { name: name, woche: woche, punkte: punkte, stufe: stufe }
    }).then(function (a) {
      if (S.online !== o) return;
      if (a && a.ok && a.daten && a.daten.raum) onlineRaumUebernehmen(a.daten.raum, true);
      else o.wochenligaGesendet = "";
    }).catch(function () { if (S.online === o) o.wochenligaGesendet = ""; });
  }

  function onlineLigaLokalSpeichern(raum) {
    if (!S.daten || !raum) return;
    const liga = raum.liga || { saison: 1, punkteSieg: 2, spiele: [], tabelle: [] };
    const tabelle = Array.isArray(liga.tabelle) ? liga.tabelle : L.onlineLigaTabelle(liga);
    const eintrag = {
      code: raum.code,
      name: liga.name || ("Saison " + (liga.saison || 1)),
      saison: liga.saison || 1,
      punkteSieg: Number(liga.punkteSieg) === 3 ? 3 : 2,
      tabelle: tabelle,
      spiele: Array.isArray(liga.spiele) ? liga.spiele.length : 0,
      wochenliga: raum.wochenliga && typeof raum.wochenliga === "object" ? raum.wochenliga : {},
      stand: new Date().toISOString()
    };
    const alt = S.daten.onlineLigen[raum.code];
    if (alt && JSON.stringify(Object.assign({}, alt, { stand: null })) === JSON.stringify(Object.assign({}, eintrag, { stand: null }))) return;
    S.daten.onlineLigen[raum.code] = eintrag;
    const keys = Object.keys(S.daten.onlineLigen);
    if (keys.length > 12) {
      keys.sort(function (a, b) { return String(S.daten.onlineLigen[a].stand || "").localeCompare(String(S.daten.onlineLigen[b].stand || "")); });
      while (keys.length > 12) delete S.daten.onlineLigen[keys.shift()];
    }
    speichern();
  }

  function onlineLigenLokalHtml() {
    const ligen = Object.keys(S.daten.onlineLigen || {}).map(function (k) {
      return Object.assign({ code: k }, S.daten.onlineLigen[k]);
    }).sort(function (a, b) { return String(b.stand || "").localeCompare(String(a.stand || "")); });
    if (!ligen.length) return "";
    return '<div class="karte online-ligen-lokal"><h2>Gespeicherte Ligen</h2>' +
      '<p class="hinweis">Diese Tabellen bleiben auf deinem Gerät gespeichert – auch ohne Serververbindung.</p>' +
      ligen.slice(0, 5).map(function (l) {
        const rows = (l.tabelle || []).slice(0, 8);
        return '<div class="lokal-liga"><div class="online-liga-kopf"><b>' + esc(l.name || ("Saison " + (l.saison || 1))) + ' · Raum ' + esc(l.code) + '</b>' +
          '<span class="legende-klein">' + esc(datum(l.stand, true)) + '</span></div>' +
          (rows.length
            ? '<div class="stat-rahmen"><table class="statistik liga-tabelle"><thead><tr><th>#</th><th>Name</th><th>Spiele</th><th>Legs</th><th>Punkte</th></tr></thead><tbody>' +
              rows.map(function (r, i) {
                return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td>' + (r.spiele || 0) + '</td><td>' + (r.legsFuer || 0) + ':' + (r.legsGegen || 0) + '</td><td><b>' + (r.punkte || 0) + '</b></td></tr>';
              }).join("") + '</tbody></table></div>'
            : '<p class="hinweis">Noch keine Spiele gespeichert.</p>') + '</div>';
      }).join("") + '</div>';
  }

  async function onlineLigaAktion(daten) {
    const o = S.online;
    if (!o || !o.raum) return;
    if (!o.host) { toast("Nur der Gastgeber verwaltet die Liga."); render(); return; }
    if (o.busy) return;
    o.busy = true;
    o.fehler = "";
    render();
    try {
      const payload = Object.assign({ token: o.token, typ: "liga" }, daten);
      const a = await onlineApi("raum/" + encodeURIComponent(o.code) + "/aktion", payload);
      if (S.online !== o) return;
      o.busy = false;
      if (!a.ok) {
        if (a.daten && a.daten.raum) onlineRaumUebernehmen(a.daten.raum, true);
        else render();
        toast(a.fehler || "Liga konnte nicht gespeichert werden.");
        return;
      }
      onlineRaumUebernehmen(a.daten.raum, true);
    } catch (e) {
      if (S.online !== o) return;
      o.busy = false;
      render();
      toast(e.message || "Liga konnte nicht gespeichert werden.");
    }
  }

  /* ----- Sprach-Eingabe ----- */

  function sprachReset() {
    const sp = S.sprache;
    if (!sp) return;
    sp.mikroAnfrage = false;
    sp.mikroAnfrageId = (sp.mikroAnfrageId || 0) + 1;
    sp.vorher = null;
    sp.erkannt = "";
    sp.feedback = "";
    sp.fehler = false;
  }

  function sprachPanelHtml(spiel) {
    const sp = S.sprache;
    const p = spiel.spieler[spiel.aktiv];
    if (!p || p.bot) return "";
    const unterstuetzt = !!sp.unterstuetzt;
    let status;
    if (!unterstuetzt) status = '<span class="sprach-hinweis">Sprach-Eingabe wird von diesem Browser nicht unterstützt – bitte wie gewohnt tippen.</span>';
    else if (sp.mikroAnfrage) status = '<span class="sprach-hinweis">Mikrofon-Erlaubnis wird angefragt …</span>';
    else if (sp.aktiv) status = '<span class="sprach-hinweis hoert">Hört zu … bitte ansagen (z. B. „einhundertachtzig“, „triple zwanzig“, „kein Score“).</span>';
    else if (sp.feedback) status = '<span class="sprach-rueck ' + (sp.fehler ? "fehler" : "") + '">' + esc(sp.feedback) + '</span>';
    else status = '<span class="sprach-hinweis">Sage z. B. „einhundertachtzig“, „triple zwanzig“, „achtundfünfzig“, „kein Score“, „Fehlwurf“ oder „Bust“.</span>';
    const gesperrt = !unterstuetzt || sp.aktiv || sp.mikroAnfrage;
    return '<div class="sprach-box ' + (unterstuetzt ? "" : "aus") + '">' +
      '<div class="sprach-kopf">' +
        '<button type="button" class="knopf sprach-knopf" data-aktion="sprach-start" ' + (gesperrt ? "disabled" : "") + '>' + (sp.aktiv ? "Hört zu …" : sp.mikroAnfrage ? "Mikrofon …" : ICONS.mikro + " Ansage") + '</button>' +
        '<div class="sprach-lang" role="group" aria-label="Sprache"><button type="button" class="seg ' + (sp.lang === "de-DE" ? "aktiv" : "") + '" data-aktion="sprach-lang" data-wert="de-DE" ' + ((sp.aktiv || sp.mikroAnfrage) ? "disabled" : "") + '>DE</button><button type="button" class="seg ' + (sp.lang === "en-US" ? "aktiv" : "") + '" data-aktion="sprach-lang" data-wert="en-US" ' + ((sp.aktiv || sp.mikroAnfrage) ? "disabled" : "") + '>EN</button></div>' +
        (sp.vorher && unterstuetzt ? '<button type="button" class="knopf leise klein sprach-korrigieren" data-aktion="sprach-korrigieren">Korrigieren</button>' : "") +
      '</div>' +
      (sp.erkannt && !sp.aktiv ? '<div class="sprach-gehoert">Gehört: „' + esc(sp.erkannt) + '“</div>' : "") +
      '<div class="sprach-status">' + status + '</div></div>';
  }

  function sprachStarten(ohneMikroPruefung) {
    const sp = S.sprache;
    if (!sp.unterstuetzt) { sp.feedback = "Sprach-Eingabe wird von diesem Browser nicht unterstützt."; sp.fehler = true; render(); return; }
    if (sp.aktiv || sp.mikroAnfrage) return;
    if (S.zugende) return;
    const spiel = S.daten && S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger != null || onlineAktiv() || (spiel.spieler[spiel.aktiv] && spiel.spieler[spiel.aktiv].bot)) return;
    // In der Android-App zuerst die Mikrofon-Berechtigung zur Laufzeit anfragen.
    // Erst danach startet die Spracherkennung; bei Ablehnung bleibt das Tippen normal nutzbar.
    const bridge = window.FlightBullAndroid;
    if (!ohneMikroPruefung && bridge && typeof bridge.mikrofonAnfragen === "function") {
      sp.mikroAnfrage = true;
      sp.erkannt = "";
      sp.feedback = "";
      sp.fehler = false;
      const anfrageId = (sp.mikroAnfrageId || 0) + 1;
      sp.mikroAnfrageId = anfrageId;
      window.__dartMikroErlaubnis = function (erlaubt) {
        if (S.sprache !== sp || sp.mikroAnfrageId !== anfrageId) return;
        sp.mikroAnfrage = false;
        if (!erlaubt) {
          sp.feedback = "Mikrofon nicht erlaubt – bitte in den Android-Einstellungen freigeben oder Würfe tippen.";
          sp.fehler = true;
          render();
          return;
        }
        sprachStarten(true);
      };
      render();
      try {
        bridge.mikrofonAnfragen();
      } catch (e) {
        if (sp.mikroAnfrageId === anfrageId) {
          sp.mikroAnfrage = false;
          sp.feedback = "Mikrofon-Erlaubnis konnte nicht angefragt werden – bitte Würfe tippen.";
          sp.fehler = true;
          render();
        }
      }
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    let rec;
    try { rec = new SR(); } catch (e) {
      sp.unterstuetzt = false;
      sp.feedback = "Sprach-Eingabe konnte nicht gestartet werden – bitte Würfe tippen.";
      sp.fehler = true;
      render();
      return;
    }
    sp.rec = rec;
    sp.aktiv = true;
    sp.erkannt = "";
    sp.feedback = "";
    sp.fehler = false;
    rec.lang = sp.lang || "de-DE";
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    let fertig = false;
    rec.onresult = function (ev) {
      if (fertig) return;
      fertig = true;
      let text = "";
      try { text = ev.results[0][0].transcript || ""; } catch (e) {}
      sp.aktiv = false;
      sp.rec = null;
      sprachBefehlAnwenden(text);
    };
    rec.onerror = function (ev) {
      if (fertig) return;
      fertig = true;
      sp.aktiv = false;
      sp.rec = null;
      const code = ev && ev.error ? ev.error : "";
      if (code === "not-allowed" || code === "service-not-allowed") {
        sp.feedback = "Mikrofon nicht erlaubt – bitte im Browser freigeben oder Würfe tippen.";
      } else if (code === "audio-capture") {
        sp.feedback = "Kein Mikrofon gefunden – bitte Würfe tippen.";
      } else if (code === "no-speech") {
        sp.feedback = "Nichts gehört – bitte noch einmal sprechen.";
      } else if (code === "aborted") {
        sp.feedback = "Sprach-Eingabe abgebrochen – bitte Würfe tippen.";
      } else if (code === "network") {
        sp.feedback = "Sprach-Eingabe braucht eine Verbindung zum Spracherkennungsdienst oder ist offline nicht verfügbar – bitte Würfe tippen.";
      } else {
        sp.feedback = "Sprach-Eingabe fehlgeschlagen (" + code + ") – bitte Würfe tippen.";
      }
      sp.fehler = true;
      render();
    };
    rec.onend = function () {
      if (fertig) return;
      fertig = true;
      if (S.sprache === sp) { sp.aktiv = false; sp.rec = null; render(); }
    };
    try { rec.start(); } catch (e) {
      sp.aktiv = false;
      sp.rec = null;
      sp.feedback = "Sprach-Eingabe konnte nicht gestartet werden – bitte Würfe tippen.";
      sp.fehler = true;
    }
    render();
  }

  function sprachDartsAusfuehren(darts, beschreibung) {
    if (S.zugende) return;
    const spiel = S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger != null) return;
    const p = spiel.spieler[spiel.aktiv];
    if (!p || p.bot) return;
    const vorher = L.klon(spiel);
    const sprachVorher = S.sprache.vorher;
    S.undo.push(vorher);
    if (S.undo.length > 40) S.undo.shift();
    const spielerVorher = spiel.aktiv;
    const maxDarts = L.dartsProAufnahme(spiel, p);
    function turnVorbei() {
      return s.aktiv !== spielerVorher || s.sieger != null || (s.hinweis && s.hinweis.art === "leg");
    }
    let s = spiel;
    let letztes = { ereignis: "weiter" };
    for (let i = 0; i < darts.length; i++) {
      letztes = L.wurf(s, darts[i]);
      s = letztes.spiel;
      if (letztes.ereignis === "bust" || letztes.ereignis === "leg" || letztes.ereignis === "spiel" || turnVorbei()) break;
    }
    S.daten.laufendesSpiel = s;
    nachWurfLokal(spiel, letztes);
    S.sprache.vorher = vorher;
    S.sprache.feedback = "Übernommen: " + beschreibung;
    S.sprache.fehler = false;
    S.mult = 1;
    callerNachAufnahme(spiel, s);
    speichern();
    render();
    if (zugendeFuerErgebnis(letztes)) { /* Zug-Ende-Anzeige */ }
    else if (letztes.ereignis === "bust") toast("Bust – der Punktestand bleibt. Mit „Korrigieren“ geht es zurück.");
    else if (letztes.ereignis === "leg") zeigeLeg(letztes);
    else if (letztes.ereignis === "spiel") zeigeGewinn();
  }

  function sprachBustAusfuehren(beschreibung) {
    if (S.zugende) return;
    const spiel = S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger != null) return;
    const p = spiel.spieler[spiel.aktiv];
    if (!p || p.bot) return;
    const vorher = L.klon(spiel);
    S.undo.push(vorher);
    if (S.undo.length > 40) S.undo.shift();
    let s = L.klon(spiel);
    const md = L.dartsProAufnahme(s, s.spieler[s.aktiv]);
    while (s.aufnahme.length < md) s.aufnahme.push({ daneben: true });
    const r = L.bustAusloesen(s);
    S.daten.laufendesSpiel = r.spiel;
    nachWurfLokal(spiel, r);
    S.sprache.vorher = vorher;
    S.sprache.feedback = "Bust: " + beschreibung;
    S.sprache.fehler = false;
    S.mult = 1;
    callerNachAufnahme(spiel, r.spiel);
    speichern();
    render();
    if (!zugendeFuerErgebnis(r)) {
      if (r.ereignis === "leg" || (r.ergebnis && r.ergebnis.ereignis === "leg")) zeigeLeg(r.ergebnis || r);
      else if (r.ereignis === "spiel") zeigeGewinn();
      else toast("Bust – der Punktestand bleibt. Mit „Korrigieren“ geht es zurück.");
    }
  }

  function sprachBefehlAnwenden(text) {
    const sp = S.sprache;
    if (S.zugende) { sp.feedback = "Zug beendet – bitte kurz warten."; sp.fehler = false; return; }
    const roh = String(text == null ? "" : text).trim();
    sp.erkannt = roh;
    const spiel = S.daten && S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger != null) {
      sp.feedback = "Kein laufendes Spiel für die Ansage.";
      sp.fehler = true;
      sp.vorher = null;
      render();
      return;
    }
    const p = spiel.spieler[spiel.aktiv];
    if (!p || p.bot) {
      sp.feedback = "Bitte warten – der Bot ist am Zug.";
      sp.fehler = true;
      render();
      return;
    }
    if (!roh) {
      sp.feedback = "Nichts gehört – bitte noch einmal sprechen.";
      sp.fehler = true;
      sp.vorher = null;
      render();
      return;
    }
    const cmd = L.parseSprachBefehl(roh);
    if (!cmd || cmd.typ === "unbekannt") {
      sp.feedback = 'Nicht verstanden: „' + roh + '“ – sage z. B. „einhundertachtzig“, „triple zwanzig“ oder „kein Score“.';
      sp.fehler = true;
      sp.vorher = null;
      render();
      return;
    }
    const maxDarts = L.dartsProAufnahme(spiel, p);
    const platz = maxDarts - spiel.aufnahme.length;
    if (cmd.typ === "score") {
      if (["x01", "elimination", "x01-teams"].indexOf(spiel.modus) < 0) {
        sp.feedback = "Summen gehen nur bei X01 und Elimination. Sage z. B. „triple zwanzig“.";
        sp.fehler = true;
        sp.vorher = null;
        render();
        return;
      }
      if (platz < 1) { sp.feedback = "Die Aufnahme ist schon voll."; sp.fehler = true; render(); return; }
      const doubleOut = spiel.modus === "elimination" || spiel.modus === "x01-teams" ? true : (spiel.modus === "x01" ? !!spiel.einstellungen.doubleOut : false);
      const doubleInAktiv = (spiel.modus === "x01" || spiel.modus === "x01-teams") && !!(spiel.einstellungen && spiel.einstellungen.doubleIn) && !p.eingestiegen;
      if (doubleInAktiv) {
        sp.feedback = "Double-In ist aktiv – sage zuerst einen Doppel-Dart, z. B. „doppel 20“.";
        sp.fehler = true;
        sp.vorher = null;
        render();
        return;
      }
      if (cmd.wert > 60 * platz) {
        sp.feedback = cmd.wert + " passt nicht in " + platz + " Dart" + (platz === 1 ? "" : "s") + ".";
        sp.fehler = true;
        sp.vorher = null;
        render();
        return;
      }
      const rest = p.punkte;
      const ziel = doubleOut && cmd.wert === rest;
      if (doubleOut && cmd.wert >= rest) {
        const weg = ziel ? L.scoreZuDarts(cmd.wert, platz, rest, true) : null;
        if (!weg) { sprachBustAusfuehren(cmd.wert + " bei " + rest + " Rest ist überworfen (verstanden: „" + roh + "“)."); return; }
      }
      const darts = L.scoreZuDarts(cmd.wert, platz, rest, doubleOut);
      if (!darts) {
        sp.feedback = cmd.wert + " lässt sich nicht als " + platz + " Dart" + (platz === 1 ? "" : "s") + " eintragen.";
        sp.fehler = true;
        sp.vorher = null;
        render();
        return;
      }
      const textDarts = darts.map(function (d) { return L.dartLabel(d); }).join(" ");
      sprachDartsAusfuehren(darts, cmd.wert + " → " + textDarts + " (verstanden: „" + roh + "“)");
      return;
    }
    if (cmd.typ === "dart") {
      if (platz < 1) { sp.feedback = "Die Aufnahme ist schon voll."; sp.fehler = true; render(); return; }
      sprachDartsAusfuehren([cmd.dart], "Dart " + L.dartLabel(cmd.dart) + " (" + L.dartWert(cmd.dart) + " Punkte, verstanden: „" + roh + "“)");
      return;
    }
    if (cmd.typ === "miss") {
      if (platz < 1) { sp.feedback = "Die Aufnahme ist schon voll."; sp.fehler = true; render(); return; }
      sprachDartsAusfuehren([{ daneben: true }], "Fehlwurf (verstanden: „" + roh + "“)");
      return;
    }
    if (cmd.typ === "keinScore") {
      if (platz < 1) { sp.feedback = "Die Aufnahme ist schon voll."; sp.fehler = true; render(); return; }
      const darts = [];
      for (let i = 0; i < platz; i++) darts.push({ daneben: true });
      sprachDartsAusfuehren(darts, "Kein Score – " + platz + " Darts daneben (verstanden: „" + roh + "“)");
      return;
    }
    if (cmd.typ === "bust") {
      sprachBustAusfuehren("(verstanden: „" + roh + "“) – der Punktestand bleibt.");
      return;
    }
    sp.feedback = 'Nicht verstanden: „' + roh + '“.';
    sp.fehler = true;
    sp.vorher = null;
    render();
  }

  function sprachKorrigieren() {
    const sp = S.sprache;
    if (!sp.vorher || !S.daten || !S.daten.laufendesSpiel) return;
    S.daten.laufendesSpiel = L.klon(sp.vorher);
    for (let i = S.undo.length - 1; i >= 0; i--) {
      if (JSON.stringify(S.undo[i]) === JSON.stringify(sp.vorher)) { S.undo.splice(i); break; }
    }
    sp.vorher = null;
    sp.erkannt = "";
    sp.feedback = "Korrigiert – der Stand vor der Ansage ist zurück. Bitte neu ansagen.";
    sp.fehler = false;
    S.mult = 1;
    speichern();
    render();
  }

  /* ----- Aufwärm-Timer ----- */

  function aufwaermTimerStopp() {
    if (aufwaermTimer) clearInterval(aufwaermTimer);
    aufwaermTimer = null;
  }

  function zeitFormat(sek) {
    const s = Math.max(0, Math.ceil(Number(sek) || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  function quoteProzent(q) {
    return Math.round((Number(q) || 0) * 100);
  }

  function aufwaermFertigSpeichern() {
    const z = S.aufwaerm;
    if (!z || !z.fertig || z.gespeichert) return;
    z.gespeichert = true;
    const b = L.aufwaermBericht(z);
    S.daten.aufwaermBerichte.unshift({
      id: "aw-" + Date.now(),
      datum: new Date().toISOString(),
      dauer: b.dauer,
      darts: b.darts,
      treffer: b.treffer,
      quote: b.quote,
      note: b.note,
      uebungen: b.uebungen.map(function (u) {
        return { titel: u.titel, treffer: u.treffer, darts: u.darts, quote: u.quote, abgebrochen: !!u.abgebrochen, zeitAus: !!u.zeitAus };
      })
    });
    if (S.daten.aufwaermBerichte.length > 10) S.daten.aufwaermBerichte.length = 10;
    speichern();
  }

  function aufwaermStart() {
    aufwaermTimerStopp();
    S.aufwaerm = L.aufwaermNeueSitzung();
    S.aufwaermAktiv = true;
    S.tab = "spiel";
    S.startAnsicht = "home";
    S.kategorie = null;
    S.grossAnzeige = false;
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
    aufwaermTimer = setInterval(function () {
      if (!S.aufwaermAktiv || !S.aufwaerm) { aufwaermTimerStopp(); return; }
      if (S.aufwaerm.fertig) { aufwaermTimerStopp(); return; }
      S.aufwaerm = L.aufwaermSekunde(S.aufwaerm);
      if (S.aufwaerm.fertig) { aufwaermTimerStopp(); aufwaermFertigSpeichern(); }
      if (S.aufwaermAktiv && S.aufwaerm) render();
    }, 1000);
  }

  function aufwaermWurf(getroffen) {
    if (!S.aufwaerm || S.aufwaerm.fertig) return;
    S.aufwaerm = L.aufwaermWurf(S.aufwaerm, !!getroffen);
    if (S.aufwaerm.fertig) { aufwaermTimerStopp(); aufwaermFertigSpeichern(); }
    render();
  }

  function aufwaermEnde() {
    if (!S.aufwaerm || S.aufwaerm.fertig) return;
    aufwaermTimerStopp();
    S.aufwaerm = L.aufwaermBeenden(S.aufwaerm);
    aufwaermFertigSpeichern();
    render();
  }

  function aufwaermVerlassen() {
    aufwaermTimerStopp();
    S.aufwaermAktiv = false;
    S.aufwaerm = null;
    S.tab = "spiel";
    S.startAnsicht = "kat";
    S.kategorie = "training";
    render();
  }

  function aufwaermHtml() {
    const z = S.aufwaerm || L.aufwaermNeueSitzung();
    if (z.fertig) {
      const b = L.aufwaermBericht(z);
      const ueb = (b.uebungen || []).map(function (e) {
        return '<tr><td>' + esc(e.titel) + (e.zeitAus ? ' <span class="legende-klein">Zeit abgelaufen</span>' : e.abgebrochen ? ' <span class="legende-klein">abgebrochen</span>' : '') + '</td><td>' + e.treffer + '/' + e.darts + '</td><td>' + quoteProzent(e.quote) + ' %</td></tr>';
      }).join("");
      const letzte = (S.daten.aufwaermBerichte || []).slice(0, 3).map(function (r) {
        return '<li>' + esc(datum(r.datum, true)) + ' · ' + quoteProzent(r.quote) + ' % (' + r.treffer + '/' + r.darts + ')</li>';
      }).join("");
      return '<section class="aufwaerm">' +
        '<div class="setup-kopf"><button type="button" class="zurueck" data-aktion="aufwaerm-verlassen" aria-label="Zurück zu den Trainingsspielen">' + ICONS.zurueck + '</button>' +
        '<div class="setup-titel"><p class="ueber">Aufwärm-Timer</p><div class="titel-zeile"><h1>Aufwärm-Bericht</h1></div><p class="unter">' + esc(b.note) + '</p></div></div>' +
        '<div class="karte aufwaerm-bericht"><div class="aufwaerm-quote"><span class="aufwaerm-quote-zahl">' + quoteProzent(b.quote) + ' %</span><span>Trefferquote</span></div>' +
        '<div class="set-zahlen"><span><b>Treffer</b>' + b.treffer + '/' + b.darts + '</span><span><b>Dauer</b>' + zeitFormat(b.dauer) + '</span><span><b>Übungen</b>' + (b.uebungen || []).length + '</span></div>' +
        '<div class="stat-rahmen" style="margin-top:12px"><table class="statistik"><thead><tr><th>Übung</th><th>Treffer</th><th>Quote</th></tr></thead><tbody>' + ueb + '</tbody></table></div>' +
        '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="aufwaerm-start">Nochmal aufwärmen</button><button type="button" class="knopf" data-aktion="aufwaerm-verlassen">Fertig</button></div>' +
        (letzte ? '<p class="hinweis" style="margin-top:12px"><b>Letzte Runden:</b></p><ul class="aufwaerm-letzte">' + letzte + '</ul>' : '') + '</div></section>';
    }
    const u = z.uebungen[z.index];
    const restDarts = Math.max(0, u.darts - z.wurf);
    const quote = z.wurf ? Math.round((z.treffer / z.wurf) * 100) : 0;
    const liste = z.uebungen.map(function (x, i) {
      const done = z.ergebnisse[i];
      return '<li class="' + (i === z.index ? "aktiv" : done ? "erledigt" : "") + '"><span>' + (i + 1) + '</span><div><b>' + esc(x.titel) + '</b><small>' +
        (done ? done.treffer + '/' + done.darts + ' · ' + quoteProzent(done.quote) + ' %' : x.darts + ' Darts · ' + zeitFormat(x.zeit) + ' Zeit') + '</small></div></li>';
    }).join("");
    return '<section class="aufwaerm">' +
      '<div class="setup-kopf"><button type="button" class="zurueck" data-aktion="aufwaerm-verlassen" aria-label="Aufwärmen beenden">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Aufwärm-Timer · Übung ' + (z.index + 1) + ' von ' + z.uebungen.length + '</p><div class="titel-zeile"><h1>' + esc(u.titel) + '</h1></div><p class="unter">' + esc(u.text) + '</p></div></div>' +
      '<div class="karte aufwaerm-karte"><div class="aufwaerm-anzeige">' +
      '<div class="aufwaerm-timer"><span class="aufwaerm-label">Countdown</span><b id="aufwaermZeit">' + zeitFormat(z.rest) + '</b></div>' +
      '<div class="aufwaerm-stat"><span class="aufwaerm-label">Darts übrig</span><b>' + restDarts + ' / ' + u.darts + '</b></div>' +
      '<div class="aufwaerm-stat"><span class="aufwaerm-label">Trefferquote</span><b>' + quote + '%</b><small>' + z.treffer + ' Treffer · ' + z.wurf + ' geworfen</small></div></div>' +
      '<div class="aufwaerm-knoepfe"><button type="button" class="knopf gold gross aufwaerm-treffer" data-aktion="aufwaerm-treffer">Treffer</button><button type="button" class="knopf gross aufwaerm-daneben" data-aktion="aufwaerm-daneben">Daneben</button></div>' +
      '<div class="knopfreihe" style="margin-top:12px"><button type="button" class="knopf leise" data-aktion="aufwaerm-ende">Aufwärmen beenden</button></div>' +
      '<ul class="aufwaerm-liste">' + liste + '</ul></div></section>';
  }

  /* ----- Team-Generator ----- */

  function namenFuerTeams() {
    const alle = (S.daten && S.daten.namen) || [];
    if (!S.teamAuswahl) S.teamAuswahl = alle.slice(0, 12);
    S.teamAuswahl = S.teamAuswahl.filter(function (n) { return alle.indexOf(n) >= 0; });
    return alle;
  }

  function teamGeneratorModalHtml() {
    const alle = S.daten.namen || [];
    namenFuerTeams();
    const r = S.teamErgebnis;
    const chips = alle.length
      ? alle.map(function (n) {
          const idx = S.teamAuswahl.indexOf(n);
          const an = idx >= 0;
          return '<button type="button" class="chip ' + (an ? "an" : "") + '" data-aktion="team-name-toggle" data-wert="' + esc(n) + '" aria-pressed="' + an + '"><span class="haken">' + (an ? idx + 1 : "") + '</span>' + esc(n) + botTag(n) + '</button>';
        }).join("")
      : "";
    const ergebnis = r
      ? '<div class="team-ergebnis"><div class="team-spalte"><h3>Team A</h3><p class="team-mitglieder">' + r.teamA.spieler.map(esc).join("<br>") + '</p><span class="legende-klein">Elo-Summe ' + r.teamA.summe + ' · Ø ' + r.teamA.durchschnitt + '</span></div>' +
        '<div class="team-spalte"><h3>Team B</h3><p class="team-mitglieder">' + r.teamB.spieler.map(esc).join("<br>") + '</p><span class="legende-klein">Elo-Summe ' + r.teamB.summe + ' · Ø ' + r.teamB.durchschnitt + '</span></div></div>' +
        '<p class="hinweis">Elo-Differenz: ' + r.differenz + ' · ' + (r.modus === "staerke" ? "nach Stärke (Elo) gemischt" : "fair per Zufall gemischt") + '</p>'
      : "";
    return '<p class="ueber">Team-Generator</p><h2>Teams mischen</h2>' +
      '<p class="hinweis">Wähle Mitspieler und mische zwei Teams – fair per Zufall oder nach Elo-Stärke. Die Teams bleiben gleich groß.</p>' +
      (chips ? '<div class="chips" style="margin-top:12px">' + chips + '</div>' : '<p class="hinweis">Noch keine Namen gespeichert. Lege zuerst Spieler an und starte ein Spiel oder füge sie unter „Ich“ hinzu.</p>') +
      '<div class="segmente" style="margin-top:12px"><button type="button" class="seg ' + (S.teamModus === "zufall" ? "aktiv" : "") + '" data-aktion="team-modus" data-wert="zufall">Fair per Zufall</button><button type="button" class="seg ' + (S.teamModus === "staerke" ? "aktiv" : "") + '" data-aktion="team-modus" data-wert="staerke">Nach Stärke (Elo)</button></div>' +
      '<div class="knopfreihe" style="margin-top:12px"><button type="button" class="knopf gold" data-aktion="team-mischen" ' + (S.teamAuswahl.length < 2 ? "disabled" : "") + '>' + (r ? "Nochmal mischen" : "Teams mischen") + '</button></div>' +
      ergebnis +
      '<div class="knopfreihe" style="margin-top:12px"><button type="button" class="knopf leise" data-aktion="modal-zu">Schließen</button></div>';
  }

  function oeffneTeamGenerator() {
    if (S.teamErgebnis && S.teamErgebnis.modus !== S.teamModus) S.teamErgebnis = null;
    modal(teamGeneratorModalHtml(), true, true);
  }

  function teamMischenAktion() {
    namenFuerTeams();
    if (S.teamAuswahl.length < 2) { toast("Bitte mindestens zwei Spieler auswählen."); return; }
    const elo = {};
    const berechnet = L.eloBerechnen(S.daten.verlauf);
    if (berechnet && berechnet.spieler) {
      Object.keys(berechnet.spieler).forEach(function (n) { elo[n] = berechnet.spieler[n].elo; });
    }
    try { S.teamErgebnis = L.teamsMischen(S.teamAuswahl, S.teamModus, elo); }
    catch (e) { toast(e.message); return; }
    modal(teamGeneratorModalHtml(), true, true);
  }

  /* ----- Turnier teilen und laden ----- */

  function turnierLink(code) {
    try {
      const basis = location.href.split("#")[0].split("?")[0];
      if (!/^https?:/i.test(basis)) return "";
      return basis + "?turnier=" + encodeURIComponent(code);
    } catch (e) { return ""; }
  }

  function oeffneTurnierTeilen() {
    const t = S.daten && S.daten.turnier;
    if (!t) { toast("Gerade gibt es kein Turnier zum Teilen."); return; }
    const code = L.turnierCode(t);
    if (!code) { toast("Turnier konnte nicht als Code erstellt werden."); return; }
    const link = turnierLink(code);
    S.turnierTeilen = { code: code, link: link };
    modal('<p class="ueber">FlightBull · Turnier teilen</p><h2>' + esc(t.name) + '</h2>' +
      '<p class="hinweis">Mitspieler sehen den aktuellen Stand auf ihrem Gerät – ganz ohne Server. Link öffnen oder Code in FlightBull unter „Turnier“ → „Code laden“ einfügen.</p>' +
      (link ? '<div class="feld"><label for="turnierLinkFeld">Link</label><input id="turnierLinkFeld" class="eingabe" readonly value="' + esc(link) + '"></div>' : '<p class="hinweis">In der Offline-App gibt es keinen Web-Link – teile den Code unten.</p>') +
      '<div class="feld"><label for="turnierCodeFeld">Code</label><textarea id="turnierCodeFeld" class="eingabe turnier-code-feld" readonly rows="3">' + esc(code) + '</textarea></div>' +
      '<div class="knopfreihe">' + (link
        ? '<button type="button" class="knopf gold" data-aktion="turnier-link-kopieren">Link kopieren</button><button type="button" class="knopf" data-aktion="turnier-code-kopieren">Code kopieren</button>'
        : '<button type="button" class="knopf gold" data-aktion="turnier-code-kopieren">Code kopieren</button>') +
      '<button type="button" class="knopf leise" data-aktion="modal-zu">Schließen</button></div>', true, true);
  }

  async function turnierTeilenKopieren(was) {
    const d = S.turnierTeilen;
    if (!d) return;
    const text = was === "link" ? (d.link || d.code) : d.code;
    const ok = await kopiereText(text);
    toast(ok ? (was === "link" ? "Turnier-Link kopiert." : "Turnier-Code kopiert.") : (was === "link" ? d.link : "Code: " + d.code));
  }

  function oeffneTurnierCodeLaden() {
    modal('<p class="ueber">FlightBull · Turnier</p><h2>Turnier-Code laden</h2>' +
      '<p class="hinweis">Füge den Link oder Code eines geteilten Turniers ein. Der aktuelle Spielstand ist darin enthalten.</p>' +
      '<div class="feld"><label for="turnierCodeEingabe">Link oder Code</label><textarea id="turnierCodeEingabe" class="eingabe turnier-code-feld" rows="3" placeholder="https://…?turnier=FB1.… oder FB1.…">' + esc(S.tuCodeEingabe) + '</textarea></div>' +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="turnier-code-import">Turnier laden</button><button type="button" class="knopf leise" data-aktion="modal-zu">Abbrechen</button></div>', true, true);
  }

  function turnierCodeImportieren() {
    const el = $("#turnierCodeEingabe");
    const roh = el ? el.value : S.tuCodeEingabe;
    S.tuCodeEingabe = String(roh || "");
    if (S.daten.laufendesSpiel) { toast("Bitte erst das laufende Spiel beenden."); return; }
    const t = L.turnierAusCode(S.tuCodeEingabe);
    if (!t) { toast("Code nicht erkannt. Bitte den ganzen Link oder Code einfügen."); return; }
    S.daten.turnier = t;
    S.tuCodeEingabe = "";
    S.tab = "turnier";
    speichern();
    schliesseModal();
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
    toast("Turnier geladen: " + t.name);
  }

  function pruefeTurnierLink() {
    let code = "";
    try { code = new URLSearchParams(location.search).get("turnier") || ""; } catch (e) {}
    if (!code) return;
    try {
      const u = new URL(location.href);
      u.searchParams.delete("turnier");
      history.replaceState(null, "", u.pathname + (u.search ? u.search : "") + (u.hash || ""));
    } catch (e) {}
    if (S.daten.laufendesSpiel) return;
    const t = L.turnierAusCode(code);
    if (!t) { toast("Der Turnier-Link konnte nicht gelesen werden."); return; }
    S.daten.turnier = t;
    S.tuCodeEingabe = "";
    S.tab = "turnier";
    speichern();
    toast("Turnier geladen: " + t.name);
  }

  /* ----- Mini-Ansicht ----- */

  function miniWert(spiel, p) {
    if (spiel.modus === "clock") return L.UHR_ZIELE[p.ziel] != null ? L.UHR_ZIELE[p.ziel] : "✓";
    if (spiel.modus === "killer") return p.leben > 0 ? p.leben : "✕";
    if (spiel.modus === "training121") return p.fertig ? "✓" : p.ziel;
    if (spiel.modus === "catch40") return p.gesamt || 0;
    return p.punkte;
  }

  function miniInfo(spiel) {
    const titel = L.modusName(spiel) + (spiel.einstellungen && spiel.einstellungen.legs > 1 ? " · Leg " + (spiel.leg || 1) : "");
    const zeilen = [];
    if (istTeamModus(spiel)) {
      [0, 1].forEach(function (t) {
        const ps = spiel.spieler.filter(function (p) { return p.team === t; });
        zeilen.push(teamName(t) + " " + (ps[0] ? ps[0].punkte : 0) + " · " + teamLegs(spiel, t) + " Legs");
      });
    } else {
      spiel.spieler.forEach(function (p) {
        zeilen.push(p.name + " " + miniWert(spiel, p) + " · " + (p.legs || 0) + " Legs");
      });
    }
    const zug = spiel.spieler[spiel.aktiv] ? spiel.spieler[spiel.aktiv].name : "";
    return { titel: titel, zeilen: zeilen, zug: zug, fertig: spiel.sieger != null };
  }

  function miniText(spiel) {
    const m = miniInfo(spiel);
    return "FlightBull · " + m.titel + "\n" + m.zeilen.join(" · ") + (m.fertig ? "\nBeendet" : "\nAm Zug: " + m.zug);
  }

  function miniHtml(spiel) {
    const m = miniInfo(spiel);
    return '<div class="mini-panel" role="region" aria-label="Mini-Ansicht des laufenden Spiels">' +
      '<div class="mini-kopf"><b>Mini-Ansicht</b><span class="mini-marke">FlightBull</span><button type="button" class="mini-zu" data-aktion="mini-toggle" aria-label="Mini-Ansicht schließen">×</button></div>' +
      '<div class="mini-titel">' + esc(m.titel) + '</div>' +
      '<div class="mini-zeilen">' + m.zeilen.map(function (z) { return '<span>' + esc(z) + '</span>'; }).join("") + '</div>' +
      '<div class="mini-fuss"><span>' + (m.fertig ? "Spiel beendet" : "Am Zug: " + esc(m.zug)) + '</span>' +
      '<button type="button" class="knopf leise klein" data-aktion="mini-kopieren">Kopieren</button>' +
      (androidTeilenTextMoeglich() ? '<button type="button" class="knopf leise klein" data-aktion="mini-teilen">Teilen</button>' : "") + '</div></div>';
  }

  async function miniKopieren() {
    const spiel = aktivesSpiel();
    if (!spiel) return;
    const ok = await kopiereText(miniText(spiel));
    toast(ok ? "Mini-Ansicht kopiert." : miniText(spiel));
  }

  async function miniTeilen() {
    const spiel = aktivesSpiel();
    if (!spiel) return;
    const text = miniText(spiel);
    if (await teileText("FlightBull – Spielstand", text)) return;
    const ok = await kopiereText(text);
    toast(ok ? "Mini-Ansicht kopiert." : text);
  }

  /* ---------- Ansichten ---------- */

  function renderNav() {
    $$("#nav [data-aktion='tab']").forEach(function (b) {
      const an = b.dataset.wert === S.tab;
      b.classList.toggle("aktiv", an);
      if (an) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    const spiel = $("#nav [data-wert='spiel']");
    const laeuftJetzt = !!(S.daten && S.daten.laufendesSpiel && S.daten.laufendesSpiel.sieger == null) || (onlineAktiv() && S.online.raum.spiel.sieger == null);
    if (spiel) spiel.classList.toggle("laeuft", laeuftJetzt);
    const nav = $("#nav");
    if (nav && nav.scrollWidth > nav.clientWidth + 1) {
      const aktiv = nav.querySelector("button.aktiv");
      if (aktiv) {
        const nr = nav.getBoundingClientRect();
        const ar = aktiv.getBoundingClientRect();
        if (ar.left < nr.left || ar.right > nr.right) nav.scrollLeft += (ar.left + ar.width / 2) - (nr.left + nr.width / 2);
      }
    }
  }

  /* ---------- Runde 4.24: Ein Schiebeschalter für die ganze App ----------
     Pille mit gleitendem Knopf: an = Akzentfarbe #E63E4A, Knopf rechts;
     aus = neutrales Grau, Knopf links. role="switch" und aria-checked sagen den
     Zustand, das Tap-Ziel ist mindestens 44 px hoch. Der Zustand steht sofort
     im DOM; weil render() neu aufbaut, gleitet der Knopf danach per Web
     Animations von der alten in die neue Lage (220 ms, leichtes Einrasten). */

  const FB_SW_WEG = 20;
  const FB_SW_AN = "#E63E4A";
  const FB_SW_AUS = "#3a3c43";

  function schalterHtml(an, aktion, opt) {
    opt = opt || {};
    const ein = !!an;
    const tag = aktion ? "button" : "span";
    let attr = ' class="fb-sw' + (ein ? " an" : "") + '" role="switch" aria-checked="' + (ein ? "true" : "false") + '"';
    if (opt.label) attr += ' aria-label="' + esc(opt.label) + '"';
    if (opt.titel) attr += ' title="' + esc(opt.titel) + '"';
    if (aktion) {
      attr += ' type="button" data-aktion="' + esc(aktion) + '"';
      if (opt.wert != null) attr += ' data-wert="' + esc(opt.wert) + '"';
      if (opt.gesperrt === true) attr += " disabled";
      else if (typeof opt.gesperrt === "string") attr += opt.gesperrt;
    } else {
      attr += ' aria-disabled="true"';
    }
    return "<" + tag + attr + '><span class="fb-sw-spur" aria-hidden="true"><span class="fb-sw-knopf"></span></span></' + tag + ">";
  }

  function fbSchalterSchluessel(el) {
    return (el.dataset.aktion || "") + "|" + (el.dataset.wert || "");
  }

  function fbSchalterZustand(wurzel) {
    if (!wurzel) return [];
    return Array.prototype.map.call(wurzel.querySelectorAll(".fb-sw"), function (el) {
      return [fbSchalterSchluessel(el), el.getAttribute("aria-checked") === "true"];
    });
  }

  function fbFokusSchalter(aktiv, wurzel) {
    if (!aktiv || !wurzel || !aktiv.classList || !aktiv.classList.contains("fb-sw")) return null;
    return wurzel.contains(aktiv) ? fbSchalterSchluessel(aktiv) : null;
  }

  function fbSchalterGleiten(el, altAn, neuAn) {
    if (fbRollRuhig() || !el || typeof el.animate !== "function") return;
    const knopf = el.querySelector(".fb-sw-knopf");
    const spur = el.querySelector(".fb-sw-spur");
    if (!knopf || !spur) return;
    try {
      const von = altAn ? FB_SW_WEG : 0;
      const nach = neuAn ? FB_SW_WEG : 0;
      knopf.animate(
        [{ transform: "translateX(" + von + "px)" }, { transform: "translateX(" + nach + "px)" }],
        { duration: 220, easing: "cubic-bezier(.34, 1.22, .64, 1)" }
      );
      spur.animate(
        [{ backgroundColor: altAn ? FB_SW_AN : FB_SW_AUS }, { backgroundColor: neuAn ? FB_SW_AN : FB_SW_AUS }],
        { duration: 200, easing: "ease-out" }
      );
    } catch (e) {}
  }

  function fbSchalterAnimieren(wurzel, vorher, fokusSchluessel) {
    if (!wurzel) return;
    const jetzt = Array.prototype.slice.call(wurzel.querySelectorAll(".fb-sw"));
    const altMap = {};
    (vorher || []).forEach(function (eintrag) {
      const k = eintrag[0];
      if (!altMap[k]) altMap[k] = [];
      altMap[k].push(eintrag[1]);
    });
    const zaehler = {};
    let fokusZiel = null;
    jetzt.forEach(function (el) {
      const k = fbSchalterSchluessel(el);
      const idx = zaehler[k] || 0;
      zaehler[k] = idx + 1;
      if (fokusSchluessel && k === fokusSchluessel && !fokusZiel) fokusZiel = el;
      const an = el.getAttribute("aria-checked") === "true";
      const alt = altMap[k] ? altMap[k][idx] : undefined;
      if (alt !== undefined && alt !== an) fbSchalterGleiten(el, alt, an);
    });
    if (fokusZiel) {
      try { fokusZiel.focus({ preventScroll: true }); } catch (e) { try { fokusZiel.focus(); } catch (e2) {} }
    }
  }

  /* ---------- Runde 4.23: Rollende Ziffern (Odometer) ----------
     Nach dem Neuaufbau des Inhalts bekommen geänderte Punktzahlen einen kurzen
     Roll-Effekt: nur die Ziffern, die sich ändern, rollen in Richtung der
     Veränderung (weniger = runter, mehr = hoch). Die neue Zahl steht sofort im
     DOM; nach 380 ms wird der Roll durch den reinen Zahlentext ersetzt.
     Bei prefers-reduced-motion wird gar nicht gerollt. */

  function fbRollRuhig() {
    try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; }
  }

  function fbRollBauen(el, ziffern, richtung, neu) {
    const cs = window.getComputedStyle(el);
    let h = parseFloat(cs.lineHeight);
    if (!isFinite(h) || h <= 0) h = (parseFloat(cs.fontSize) || 16) * 1.2;
    h = Math.round(h * 100) / 100;
    const runter = richtung === "runter";
    const bau = document.createElement("span");
    bau.className = "fb-roll";
    bau.setAttribute("data-richtung", richtung);
    bau.style.setProperty("--fb-roll-h", h + "px");
    ziffern.forEach(function (z) {
      const zelle = document.createElement("span");
      if (!z.rollt) {
        zelle.className = "fb-roll-zelle fb-roll-stand";
        zelle.textContent = z.neu;
        bau.appendChild(zelle);
        return;
      }
      zelle.className = "fb-roll-zelle";
      const zug = document.createElement("span");
      zug.className = "fb-roll-zug";
      const neuEl = document.createElement("span");
      neuEl.className = "fb-roll-ziffer";
      neuEl.textContent = z.neu;
      const altEl = document.createElement("span");
      altEl.className = "fb-roll-ziffer fb-roll-alt";
      altEl.setAttribute("aria-hidden", "true");
      altEl.textContent = z.alt == null ? "" : z.alt;
      if (runter) { zug.appendChild(neuEl); zug.appendChild(altEl); } else { zug.appendChild(altEl); zug.appendChild(neuEl); }
      zelle.appendChild(zug);
      bau.appendChild(zelle);
    });
    el.textContent = "";
    el.appendChild(bau);
    let fertig = false;
    const ende = function () {
      if (fertig) return;
      fertig = true;
      el.textContent = neu;
    };
    bau.addEventListener("animationend", ende);
    setTimeout(ende, (L.ROLL_DAUER_MS || 380) + 80);
  }

  function fbRollZahl(el, altText, neuText) {
    if (!el) return;
    const alt = String(altText == null ? "" : altText).trim();
    const neu = String(neuText == null ? el.textContent : neuText).trim();
    if (!alt || alt === neu) return;
    const daten = L.rollZerlegen(alt, neu);
    if (!daten) return;
    if (fbRollRuhig() || el.getClientRects().length === 0) return;
    fbRollBauen(el, daten.ziffern, daten.richtung, neu);
  }

  // Leg-Anzeige (Punkte ●○): neu gefüllte Punkte rollen wie eine Walze nach oben,
  // verlorene nach unten. Unveränderte Punkte bleiben stehen.
  function fbRollPips(el, altText, neuText) {
    if (!el) return;
    const alt = String(altText == null ? "" : altText).trim();
    const neu = String(neuText == null ? el.textContent : neuText).trim();
    if (!alt || !neu || alt === neu) return;
    if (fbRollRuhig() || el.getClientRects().length === 0) return;
    const laenge = Math.max(alt.length, neu.length);
    const ziffern = [];
    let rollt = false;
    for (let i = 0; i < laenge; i++) {
      const a = i < alt.length ? alt[i] : null;
      const n = i < neu.length ? neu[i] : "";
      if (a !== n) rollt = true;
      ziffern.push({ alt: a, neu: n, rollt: a !== n });
    }
    if (!rollt) return;
    const voll = function (t) { return (t.match(/●/g) || []).length; };
    fbRollBauen(el, ziffern, voll(neu) >= voll(alt) ? "hoch" : "runter", neu);
  }

  function fbRollen(wurzel, alt) {
    if (!wurzel || !alt) return;
    // Hauptscore im Team-Modus: nur rollen, wenn derselbe Spieler am Zug bleibt.
    const rest = wurzel.querySelector(".rest-zahl");
    if (rest && alt.rest && rest.dataset.spieler != null && rest.dataset.spieler === alt.rest.dataset.spieler) {
      fbRollZahl(rest, alt.rest.textContent, rest.textContent);
    }
    // Spielerkarten (aktive Karte und Stapel): Zuordnung über data-spieler.
    Array.prototype.forEach.call(wurzel.querySelectorAll(".spieler-chip[data-spieler]"), function (karte) {
      const id = karte.dataset.spieler;
      const wert = karte.querySelector(".wert");
      if (wert && alt.werte && alt.werte[id] !== undefined) fbRollZahl(wert, alt.werte[id], wert.textContent);
      const legs = karte.querySelector(".legs");
      if (legs && alt.legs && alt.legs[id] !== undefined) fbRollPips(legs, alt.legs[id], legs.textContent);
    });
    // Team-Karten: Punkte rollen, Leg-Punkte (●○) rollen wie eine Walze.
    const teams = wurzel.querySelectorAll(".team-punkte");
    if (alt.team && teams.length === alt.team.length) {
      Array.prototype.forEach.call(teams, function (el, i) { fbRollZahl(el, alt.team[i], el.textContent); });
    }
    const teamLegs = wurzel.querySelectorAll(".team-legs");
    if (alt.teamLegs && teamLegs.length === alt.teamLegs.length) {
      Array.prototype.forEach.call(teamLegs, function (el, i) { fbRollPips(el, alt.teamLegs[i], el.textContent); });
    }
    // Große Anzeige: Hauptzahl nur beim selben Spieler, kleine Karten über data-spieler.
    const gross = wurzel.querySelector(".gross-zahl");
    if (gross && alt.gross && gross.dataset.spieler != null && gross.dataset.spieler === alt.gross.dataset.spieler) {
      fbRollZahl(gross, alt.gross.textContent, gross.textContent);
    }
    Array.prototype.forEach.call(wurzel.querySelectorAll(".gross-chip[data-spieler]"), function (chip) {
      const b = chip.querySelector("b");
      const id = chip.dataset.spieler;
      if (b && alt.grossChips && alt.grossChips[id] !== undefined) fbRollZahl(b, alt.grossChips[id], b.textContent);
    });
    // Leg-Anzeige: die Ziffern der Leg-Nummer rollen mit.
    if (alt.leg != null) {
      Array.prototype.forEach.call(wurzel.querySelectorAll(".fb-leg-nr"), function (el) { fbRollZahl(el, alt.leg, el.textContent); });
    }
  }

  function render() {
    if (!S.daten) return;
    clearTimeout(S.botTimer);
    S.botTimer = null;
    designAnwenden();
    document.body.classList.toggle("pro-seite-aktiv", !!S.proSeite);
    const imOnline = !!S.online;
    const liveAktiv = !!(S.live && S.live.raum);
    document.body.classList.toggle("live-aktiv", liveAktiv);
    const lokalSichtbar = !!(S.daten.laufendesSpiel && !S.fortsetzen);
    const startAktiv = !S.proSeite && !liveAktiv && S.tab === "spiel" && (imOnline ? S.online.ansicht !== "spiel" : !lokalSichtbar);
    document.body.classList.toggle("start-theme", startAktiv);
    document.body.classList.toggle("home-aktiv", startAktiv && S.startAnsicht === "home" && !imOnline);
    document.body.classList.toggle("drill-aktiv", startAktiv && S.startAnsicht === "drills" && !imOnline);
    const laufend = imOnline
      ? (S.online.ansicht === "spiel" && S.online.raum && S.online.raum.spiel ? S.online.raum.spiel : null)
      : (lokalSichtbar ? S.daten.laufendesSpiel : null);
    if (!laufend) S.miniAktiv = false;
    if (S.grossAnzeige && !(S.tab === "spiel" && laufend)) S.grossAnzeige = false;
    const grossAktiv = !!(S.grossAnzeige && S.tab === "spiel" && laufend);
    document.body.classList.toggle("gross-aktiv", grossAktiv);
    const spielAktiv = !S.proSeite && !liveAktiv && !S.aufwaermAktiv && !grossAktiv && S.tab === "spiel" && (imOnline ? (S.online.ansicht === "spiel" && !!laufend) : lokalSichtbar);
    document.body.classList.toggle("spiel-aktiv", spielAktiv);
    if (!laufend) S.mehrOffen = false;
    renderNav();
    let html = "";
    if (S.proSeite) html = proHtml();
    else if (liveAktiv) html = liveHtml();
    else if (S.aufwaermAktiv && S.aufwaerm) html = aufwaermHtml();
    else if (grossAktiv) html = grossAnzeigeHtml(laufend);
    else if (S.tab === "spiel") html = imOnline ? onlineHtml() : (lokalSichtbar ? spielHtml() : startHtml());
    else if (S.tab === "turnier") html = turnierHtml();
    else if (S.tab === "verlauf") html = S.replay ? replayHtml() : verlaufHtml();
    else if (S.tab === "coach") html = coachHtml();
    else if (S.tab === "statistik") html = statistikHtml();
    else html = einstellungenHtml();
    if (!grossAktiv && !S.aufwaermAktiv && S.miniAktiv && laufend) html += miniHtml(laufend);
    const warnung = S.info && S.info.warnung ? '<div class="warnung">' + esc(S.info.warnung) + "</div>" : "";
    const weiterOben = S.fortsetzen && !(S.tab === "spiel" && !imOnline && S.startAnsicht === "home") ? weiterKarteHtml() : "";
    const alterInhalt = $("#inhalt");
    const altSchalter = fbSchalterZustand(alterInhalt);
    const altFokusSchalter = fbFokusSchalter(document.activeElement, alterInhalt);
    const altRest = alterInhalt.querySelector(".rest-zahl");
    const altTeam = Array.prototype.map.call(alterInhalt.querySelectorAll(".team-punkte"), function (el) { return el.textContent; });
    const altWerte = {};
    Array.prototype.forEach.call(alterInhalt.querySelectorAll(".spieler-chip[data-spieler]"), function (chip) {
      const w = chip.querySelector(".wert");
      if (w) altWerte[chip.dataset.spieler] = w.textContent;
    });
    const altGrossChips = {};
    Array.prototype.forEach.call(alterInhalt.querySelectorAll(".gross-chip[data-spieler]"), function (chip) {
      const b = chip.querySelector("b");
      if (b) altGrossChips[chip.dataset.spieler] = b.textContent;
    });
    const altLegs = {};
    Array.prototype.forEach.call(alterInhalt.querySelectorAll(".spieler-chip[data-spieler]"), function (chip) {
      const l = chip.querySelector(".legs");
      if (l) altLegs[chip.dataset.spieler] = l.textContent;
    });
    const altTeamLegs = Array.prototype.map.call(alterInhalt.querySelectorAll(".team-legs"), function (el) { return el.textContent; });
    const altLegEl = alterInhalt.querySelector(".fb-leg-nr");
    const altLeg = altLegEl ? altLegEl.textContent : null;
    const altSp = alterInhalt.querySelector(".spiel.sp-kompakt");
    let spAltDaten = null;
    if (altSp) {
      const rects = {};
      Array.prototype.forEach.call(altSp.querySelectorAll(".spieler-zone .spieler-chip[data-spieler]"), function (el) {
        const r = el.getBoundingClientRect();
        rects[el.dataset.spieler] = { x: r.left, y: r.top, w: r.width, h: r.height };
      });
      const ak = altSp.querySelector(".spieler-zone .spieler-chip.aktiv");
      spAltDaten = { rects: rects, aktiv: ak ? ak.dataset.spieler : null, html: ak ? ak.outerHTML : "" };
    }
    const altGross = alterInhalt.querySelector(".gross-zahl");
    const snapSchluessel = laufend ? (S.tab + "|" + (imOnline ? "online" : "lokal") + "|" + (laufend.id || laufend.gestartet || laufend.modus || "")) : "";
    alterInhalt.innerHTML = warnung + weiterOben + html;
    fbTabellenAnpassen(alterInhalt);
    fbSchalterAnimieren(alterInhalt, altSchalter, altFokusSchalter);
    if (laufend && snapSchluessel && snapSchluessel === fbWertSnap.schluessel) {
      fbRollen(alterInhalt, { rest: altRest, werte: altWerte, legs: altLegs, team: altTeam, teamLegs: altTeamLegs, gross: altGross, grossChips: altGrossChips, leg: altLeg });
    }
    fbWertSnap.schluessel = laufend ? snapSchluessel : "";
    spSpielAnimieren(alterInhalt, laufend, spAltDaten);
    setStatus(S.status, S.statusZustand);
    $("#fussStatus").textContent = S.info && S.info.pfad ? "Daten: " + S.info.pfad : (S.api ? "" : "Browser-Speicher");
    planeBot();
    wakeLockAktualisieren();
  }

  function oeffneTab(tab, ohneVerlauf) {
    if (!ohneVerlauf && tab !== S.tab) {
      if (!Array.isArray(S.tabVerlauf)) S.tabVerlauf = [];
      if (tab !== "spiel") {
        S.tabVerlauf.push(S.tab);
        if (S.tabVerlauf.length > 20) S.tabVerlauf.shift();
      }
    }
    if (tab === "spiel") S.tabVerlauf = [];
    S.mehrOffen = false;
    S.proSeite = false;
    versteckeZugende();
    wrappedSchliessen();
    if (S.live) liveBeendenLokal();
    if (S.aufwaermAktiv) { aufwaermTimerStopp(); S.aufwaermAktiv = false; S.aufwaerm = null; }
    if (S.replayTimer) { clearTimeout(S.replayTimer); S.replayTimer = null; }
    if (tab !== "verlauf") S.replay = null;
    S.tab = tab;
    S.grossAnzeige = false;
    if (tab === "spiel" && S.daten && !S.daten.laufendesSpiel && !S.online) {
      S.startAnsicht = "home";
      S.kategorie = null;
      S.scorerModus = false;
    }
    render();
    fbAnsichtRein();
    try { window.scrollTo(0, 0); } catch (e) {}
    if (tab === "einstellungen") {
      infoLaden(true);
      kameraStatus(true);
    }
    if (tab === "turnier") kameraStatus(false);
    if (tab === "spiel") kameraStatus(true);
  }

  const KATEGORIEN = {
    training: {
      titel: "Training",
      unter: "Gezielt werfen und sicherer werden – allein, gegen Bots oder mit Freunden.",
      icon: "training",
      modi: ["training121", "clock", "bobs27", "catch40", "shanghai"]
    },
    group: {
      titel: "Gruppenspiele",
      unter: "Mehrere Spieler an einem Board – auch mit Bots.",
      icon: "group",
      modi: ["elimination", "killer", "shanghai", "x01-teams"]
    }
  };

  const MODUS_INFO = {
    x01: { titel: "X01", sub: "301 · 501 · Double-Out", text: "301 oder 501 – auf null runterzählen. Double-Out und Double-In stellst du gleich ein.", kat: null },
    cricket: { titel: "Cricket", sub: "Standard oder Cut Throat", text: "20 bis 15 und Bull schließen und dabei Punkte sammeln – oder als Cut Throat Strafpunkte verteilen.", kat: null },
    training121: { titel: "121", sub: "Checkout-Training mit 9 Darts", text: "Checke 121 mit 9 Darts auf ein Doppel und arbeite dich hoch – 10 Versuche pro Spieler.", kat: "training" },
    clock: { titel: "Around the Clock", sub: "1 bis 20, dann Bull – oder nur Doppel", text: "Der Reihe nach 1 bis 20 treffen, am Ende Bull. Auf Wunsch zählen nur Doppel.", kat: "training" },
    "clock-doppel": { titel: "Doppel-Training", sub: "Nur Doppel: D1 bis D20, dann D-Bull", text: "Der Reihe nach nur Doppel treffen: D1 bis D20, am Ende D-Bull.", kat: "training" },
    bobs27: { titel: "Bob's 27", sub: "Doppel D1 bis D20, dann Bull", text: "Triff die Doppel der Reihe nach und halte deine Punktzahl positiv.", kat: "training" },
    catch40: { titel: "Catch 40", sub: "Checkouts 61 bis 100 · 6 Darts", text: "Checke jeden Wert von 61 bis 100 mit Double-Out – schnelle Finishes bringen mehr Punkte.", kat: "training" },
    shanghai: { titel: "Shanghai", sub: "20 Runden, ein Ziel pro Runde", text: "Triff in jeder Runde die Zielzahl. Single, Doppel und Triple in einer Aufnahme = Shanghai!", kat: "training" },
    elimination: { titel: "Elimination", sub: "501 für 3 bis 8 Spieler", text: "Triff genau den Rest eines Gegners und wirf ihn auf 501 zurück.", kat: "group" },
    killer: { titel: "Killer", sub: "Eigene Zahl treffen, Gegner ausschalten", text: "Triff deine eigene Zahl, um Killer zu werden. Als Killer nimmst du Gegnern Leben. Wer zuletzt übrig ist, gewinnt.", kat: "group" },
    "x01-teams": { titel: "X01 Teams", sub: "301/501 in zwei Teams", text: "Zwei Teams teilen sich je einen Punktestand und werfen abwechselnd.", kat: "group" }
  };

  /* ---------- Erklärungen (Info-Fenster) ---------- */

  const ERKLAERUNGEN = {
    x01: {
      titel: "X01",
      unter: "Auf null runterzählen – der letzte Dart muss ein Doppel sein, wenn Double-Out an ist.",
      punkte: [
        "Startwert 501 oder 301. Double-Out und Double-In stellst du vor dem Spiel ein.",
        "Jeder Dart zählt: Einfach = Zahl, Doppel = 2×, Dreifach = 3×. Bull = 25, D-Bull = 50, 0 = daneben.",
        "Mit Double-Out muss der letzte Dart ein Doppel sein. Zu viel, zu wenig oder Rest 1 ist ein Bust: Die Aufnahme zählt nicht und der Punktestand bleibt.",
        "Bei Best of 3 oder Best of 5 wechselt der Startspieler nach jedem Leg. Wer zuerst genug Legs hat, gewinnt.",
        "Handicap: Im Setup und im Online-Wartebereich kannst du einem Spieler einen niedrigeren Startrest (z. B. 401 statt 501) oder bis zu zwei zusätzliche Darts pro Aufnahme geben. Spiele mit Handicap sind immer ohne Elo.",
        "Wurfbild-Aufzeichnung (optional): Jeder eingegebene Dart wird mit Zahl und Ring für das Wurfbild in der Statistik gespeichert – ohne extra Tipp. Wer sie nicht einschaltet, hat keine Nachteile.",
        "Im Spiel: Rückgängig nimmt den letzten eigenen Wurf zurück – auch über einen Bust hinweg. „Aufnahme korrigieren“ ändert eine frühere Aufnahme im Verlauf, ohne das Leg neu zu starten. Nach dem Sieg startet „Revanche“ direkt mit denselben Spielern und Einstellungen. Das Symbol oben rechts öffnet die Große Anzeige; ein Tipp irgendwo schließt sie wieder."
      ]
    },
    cricket: {
      titel: "Cricket",
      unter: "20 bis 15 und Bull schließen und dabei Punkte sammeln.",
      punkte: [
        "Drei Treffer schließen ein Feld. Einfach = 1 Treffer, Doppel = 2, Dreifach = 3. Bull zählt 1, D-Bull 2 Treffer.",
        "Hast du ein Feld geschlossen und ein Gegner hat es noch offen, bringen weitere Treffer Punkte: einfach, doppelt oder dreifach.",
        "Haben alle das Feld zu, zählen keine Punkte mehr darauf.",
        "Wer alle Felder (20 bis 15 und Bull) zu hat und mindestens so viele Punkte wie alle anderen, gewinnt."
      ]
    },
    "cricket-cutthroat": {
      titel: "Cricket · Cut Throat",
      unter: "Felder schließen, Gegner mit Strafpunkten belasten – die wenigsten Punkte gewinnen.",
      punkte: [
        "Triff 15, 16, 17, 18, 19, 20 und 25 jeweils 3-mal. Double und Triple zählen zwei- bzw. dreifach.",
        "Hast du ein Feld geschlossen und ein Gegner hat es noch offen, gehen weitere Treffer als Strafpunkte an alle Gegner, die das Feld noch offen haben.",
        "Wer alle Felder zu hat, beendet das Spiel. Es gewinnt, wer die wenigsten Punkte hat.",
        "Standard-Cricket wählst du auf der Varianten-Seite."
      ]
    },
    "cricket-varianten": {
      titel: "Cricket-Variante",
      unter: "Wähle eine Variante: Standard oder Cut Throat.",
      punkte: [
        "Triff 15, 16, 17, 18, 19, 20 und 25 jeweils 3-mal. Double und Triple zählen zwei- bzw. dreifach.",
        "Treffe die Felder häufiger als 3-mal, um Punkte zu sammeln, so lange dein Gegner das Feld nicht geschlossen hat.",
        "Standard: Sammle Punkte, der Spieler mit der höchsten Punktzahl gewinnt.",
        "Cut Throat: Gegner erhalten Strafpunkte, die geringste Punktzahl gewinnt."
      ]
    },
    clock: {
      titel: "Around the Clock",
      unter: "Ideal für Anfänger und als Aufwärmübung: 1 bis 20 der Reihe nach, am Ende Bull.",
      punkte: [
        "Triff die Zahlen 1 bis 20 der Reihe nach und beende das Spiel mit dem Bullseye.",
        "Jeder Ring zählt: Einfach, Doppel und Dreifach bringen dich einen Schritt weiter. Die aktuelle Zahl ist gold markiert.",
        "Am Ende zählen 25 (Bull) und 50 (D-Bull) als Treffer auf den Bull.",
        "Wer zuerst alle Ziele geschafft hat, gewinnt das Leg. Für gezieltes Doppel-Training wähle beim Spielen die Variante „Nur Doppel“."
      ]
    },
    "clock-doppel": {
      titel: "Doppel-Training",
      unter: "Nur Doppel zählen: D1 bis D20, am Ende D-Bull.",
      punkte: [
        "Triff der Reihe nach nur Doppel: D1, D2 … bis D20, danach den D-Bull.",
        "Tippe die Zielzahl an – sie zählt automatisch als Doppel. Am Ende tippst du 50 für den D-Bull.",
        "Einfach- und Dreifach-Treffer bringen keinen Schritt. Jeder Treffer auf das Ziel bringt genau einen Schritt.",
        "Wer zuerst beim D-Bull fertig ist, gewinnt das Leg."
      ]
    },
    training121: {
      titel: "121",
      unter: "Checkout-Training mit 9 Darts – klettere von Zahl zu Zahl.",
      punkte: [
        "Checke 121 mit 9 Darts auf ein Doppel. Schaffst du es, kommt 122, dann 123, und so weit du kommst.",
        "Verfehlst du, fällst du zurück oder bleibst auf derselben Zahl – das legst du vor dem Spiel fest. Bei „Zurückfallen“ geht es eine Zahl zurück, aber nie unter 121.",
        "Dein Ergebnis ist die höchste Zahl, die du gecheckt hast.",
        "Jeder Spieler hat 10 Versuche. Wer danach die höchste Zahl gecheckt hat, gewinnt."
      ]
    },
    bobs27: {
      titel: "Bob's 27",
      unter: "Das Doppel-Training für langfristigen Fortschritt: D1 bis D20, dann Bull.",
      punkte: [
        "Triff jedes Doppel der Reihe nach von Doppel 1 bis Doppel 20, dann das Bullseye. Spieler starten mit 27 Punkten.",
        "Drei Darts pro Doppel: Jeder Treffer auf das Doppel bringt den doppelten Wert. Ein Fehlwurf kostet den doppelten Wert.",
        "Beim Bullseye bringt Bull 25 und D-Bull 50 Punkte; drei Fehlwürfe kosten 25 Punkte.",
        "Ziel ist eine positive Abschlusspunktzahl. Wer nach allen 21 Zielen die höchste Punktzahl hat, gewinnt."
      ]
    },
    catch40: {
      titel: "Catch 40",
      unter: "Checkouts 61 bis 100 mit Double-Out, mit bis zu 6 Darts pro Wert.",
      punkte: [
        "Catch 40 trainiert deine Checkouts. Du checkst jeden Wert von 61 bis 100 der Reihe nach mit Double Out, mit bis zu 6 Darts – zwei Aufnahmen zu je drei – pro Wert.",
        "Ein Checkout mit 2 Darts bringt 3 Punkte, mit 3 Darts 2 Punkte und mit 4 bis 6 Darts 1 Punkt (die 99 bringt 3 Punkte bei 3 Darts, da sie mit zwei nicht zu schaffen ist).",
        "Ein Überwerfen beendet die aktuelle Aufnahme: die restlichen Darts verfallen und du machst mit der nächsten Aufnahme weiter, sodass ein Checkout nach einem Überwerfen als Abschluss mit 4 bis 6 Darts zählt.",
        "Ziel ist es, möglichst viele der 120 Punkte zu erzielen."
      ]
    },
    shanghai: {
      titel: "Shanghai",
      unter: "20 Runden, ein Ziel pro Runde: Single, Doppel und Triple in einer Aufnahme gewinnen sofort.",
      punkte: [
        "Shanghai trainiert jedes Segment einer Zahl. In jeder Runde ist eine Zahl das Ziel (Runde 1 = die 1, Runde 2 = die 2 usw.) und nur Treffer auf sie zählen: ein Single zählt die Zahl, ein Doppel doppelt, ein Triple dreifach.",
        "Wer Single, Doppel und Triple der Zielzahl in einer Aufnahme trifft, wirft ein „Shanghai“ und gewinnt sofort; andernfalls gewinnt die höchste Gesamtpunktzahl nach der letzten Runde.",
        "Es gibt 20 Runden – nach der 20 ist Schluss. Die aktuelle Zielzahl ist gold markiert."
      ]
    },
    elimination: {
      titel: "Elimination",
      unter: "Mensch ärgere dich nicht mit Darts – ein 501-Spiel für 3 bis 8 Spieler.",
      punkte: [
        "Trifft ein Spieler mit einem Dart genau den Restpunktestand eines Gegners, wird dieser auf 501 zurückgesetzt.",
        "Wer zuerst auf null wirft, gewinnt – ohne dabei selbst zurückgeworfen zu werden. Der letzte Dart muss ein Doppel sein.",
        "Auch ein Wurf, der dich selbst überwirft, setzt einen Gegner zurück, wenn er genau dessen Rest trifft."
      ]
    },
    "x01-teams": {
      titel: "X01 Teams",
      unter: "301/501 in zwei Teams zu zweit oder zu dritt – mit geteiltem Punktestand.",
      punkte: [
        "X01 Teams ist ein normales 301/501-Spiel in Teams zu zweit oder zu dritt. Jedes Team teilt sich einen Punktestand, und die Spieler werfen abwechselnd: Die Teamkollegen wechseln sich bei jeder Aufnahme ab, und wer ein Leg beginnt, rotiert von Leg zu Leg.",
        "Die Teams werden nach der Wurfreihenfolge gebildet: Platz 1, 3, 5 sind Team A, Platz 2, 4, 6 sind Team B.",
        "Team-Spiele fließen bewusst nicht in die Spielerstatistik und die Rangliste ein – ein geteilter Punktestand ist niemandes persönlicher Average –, werden aber in deinem Spielverlauf gespeichert.",
        "X01 Teams braucht 4 oder 6 Spieler. Double-Out und Double-In stellst du vor dem Spiel ein."
      ]
    },
    killer: {
      titel: "Killer",
      unter: "Partyspiel für 2 bis 8 Spieler: eigene Zahl treffen, Killer werden, Gegner ausschalten.",
      punkte: [
        "Jeder Spieler hat eine eigene Zahl. Die Zahlen werden der Reihe nach vergeben: 20, 19, 18, 17, 16, 15, 14, 13.",
        "Triff deine eigene Zahl einmal, dann bist du Killer. Vorher zählt nur deine eigene Zahl.",
        "Als Killer nimmst du Gegnern Leben, wenn du ihre Zahl triffst: Einfach 1, Doppel 2, Dreifach 3 Leben. Jeder startet mit 5 Leben.",
        "Wer keine Leben mehr hat, ist raus und wird übersprungen. Wer als Letzter noch Leben hat, gewinnt."
      ]
    },
    training: {
      titel: "Trainingsspiele",
      unter: "Gezielt werfen und sicherer werden – allein, gegen Bots oder mit Freunden.",
      punkte: [
        "121: Checke 121 mit 9 Darts auf ein Doppel und arbeite dich hoch. Verfehlst du, fällst du zurück oder bleibst – je nach Einstellung.",
        "Around the Clock: Triff 1 bis 20 der Reihe nach, am Ende Bull. Jeder Ring zählt – oder nur Doppel als Doppel-Training.",
        "Bob's 27: Triff die Doppel von D1 bis D20 und danach Bull. Treffer bringen Punkte, Fehlwürfe kosten Punkte.",
        "Catch 40: Checke 61 bis 100 mit Double-Out, max. 6 Darts pro Wert. Schnelle Finishes bringen mehr Punkte.",
        "Shanghai: 20 Runden, je eine Zielzahl. Single, Doppel und Triple in einer Aufnahme = sofortiger Sieg.",
        "Jeder Modus geht allein gegen Bot, mit Freunden oder gemischt. Die Zahlen antippen oder Darts scannen.",
        "Wurfbild-Aufzeichnung (optional): In X01 und allen Trainingsmodi wird jeder eingegebene Dart mit Zahl und Ring gespeichert – ohne extra Tipp. Die Statistik zeigt daraus das Wurfbild und die Trefferquote je Zahl.",
        "Große Anzeige: Das Symbol oben rechts öffnet Rest und letzte Aufnahme in sehr großen Zahlen auf dunklem Hintergrund. Ein Tipp irgendwo bringt dich zurück.",
        "Ergebnisse landen in Verlauf und Statistik – mit Elo, wenn es an ist. Jedes Leg wird mit Würfen, Average, Checkout-Quote und Dauer gespeichert."
      ]
    },
    group: {
      titel: "Gruppenspiele",
      unter: "Mehrere Spieler an einem Board – mit 2 bis 8 Spielern (Elimination ab 3), allein gegen Bots oder gemischt.",
      punkte: [
        "Elimination: 501 für 3 bis 8 Spieler. Triff genau den Rest eines Gegners und wirf ihn auf 501 zurück.",
        "Killer: Jeder hat eine eigene Zahl. Triff deine Zahl, um Killer zu werden, und nimm Gegnern Leben.",
        "Shanghai: 20 Runden mit je einer Zielzahl. Single, Doppel und Triple in einer Aufnahme gewinnen sofort.",
        "X01 Teams: 301/501 in zwei Teams zu zweit oder zu dritt. Jedes Team teilt sich einen Punktestand; Team-Spiele zählen nicht in der Spielerstatistik.",
        "Tippe im Spiel die Zahlen direkt an. Doppel und Dreifach wählst du vorher mit den Tasten unter dem Feld."
      ]
    },
    turnier: {
      titel: "Turnierformate",
      unter: "K.O., Doppel-K.O. oder Jeder gegen jeden – mit Menschen und Bots.",
      punkte: [
        "K.O.: Wer ein Match verliert, scheidet aus. Der Sieger des Finales gewinnt das Turnier. Bei 5 bis 8 Spielern gibt es Freilose in der ersten Runde.",
        "Doppel-K.O.: Nach der ersten Niederlage geht es im Loser Bracket weiter, nach der zweiten ist man raus. Die Sieger beider Brackets treffen im großen Finale aufeinander. Der Sieger des Loser Brackets muss es zweimal gewinnen, denn sein Gegner hat noch keine Niederlage.",
        "Jeder gegen jeden: Alle spielen einmal gegen alle. Die Tabelle entscheidet: 2 Punkte pro Sieg, bei Gleichstand zählt die Leg-Differenz.",
        "Jedes Match ist 501 mit Double-Out. Ein Leg, Best of 3 oder Best of 5 legst du beim Anlegen fest.",
        "Bots spielen ihre Matches automatisch. Du wirfst nur deine eigenen Aufnahmen."
      ]
    }
  };

  const ICONS = {
    x01: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>',
    cricket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M4 5l4.5 4.5M8.5 5L4 9.5M15.5 5L20 9.5M20 5l-4.5 4.5M4 14.5L8.5 19M8.5 14.5L4 19M15.5 14.5L20 19M20 14.5L15.5 19"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    "clock-doppel": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.6" stroke-width="1.8"/><circle cx="12" cy="12" r="5.2" stroke-width="3.4"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/></svg>',
    killer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7.6"/><path d="M12 2.2v3.6M12 18.2v3.6M2.2 12h3.6M18.2 12h3.6"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/></svg>',
    training: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="13" r="7.6"/><circle cx="11" cy="13" r="3.4"/><path d="M11 13l7.5-7.5M15.5 5.5h3v3"/></svg>',
    group: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.5" cy="8.5" r="3"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M2.8 19.2c.4-3.3 2.4-5.2 5.7-5.2s5.3 1.9 5.7 5.2M15.3 14.6c2.8-.3 4.7 1.2 5.4 4"/></svg>',
    pfeil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    online: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 2.7 4.2 5.7 4.2 9s-1.4 6.3-4.2 9c-2.8-2.7-4.2-5.7-4.2-9S9.2 5.7 12 3z"/></svg>',
    zurueck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
    marke: '<svg viewBox="0 0 240 240" fill="none" aria-hidden="true"><defs><mask id="fb-marke-frei"><rect width="240" height="240" fill="#fff"/><circle cx="120" cy="150" r="56" fill="#000"/></mask></defs><g mask="url(#fb-marke-frei)" stroke="currentColor" stroke-width="16" stroke-linecap="butt" stroke-linejoin="miter"><path d="M25 195V45H85L145 10M25 150H120M25 195L65 218M85 230H120M120 230V45H160L195 80V115L180 130V150H120M120 150H180V170L195 185V205L165 230H112M178 36L215 20L195 80"/></g><g stroke="currentColor" stroke-width="7" stroke-linecap="butt"><circle cx="120" cy="150" r="34"/><path d="M120 116V98M120 184V202M86 150H68M154 150H172"/></g><circle cx="120" cy="150" r="10" fill="currentColor"/></svg>',
    bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="7.5" width="15" height="11" rx="3"/><path d="M12 7.5V4M8 3.8h8"/><circle cx="9.5" cy="12.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.5" cy="12.6" r="1.1" fill="currentColor" stroke="none"/><path d="M9.5 15.6h5"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.2"/><circle cx="12" cy="7.7" r="1.15" fill="currentColor" stroke="none"/></svg>',
    gross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    zahnrad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    pokal: '<svg width="1em" height="1em" style="vertical-align:-.14em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8M9 18h6"/></svg>',
    mikro: '<svg width="1em" height="1em" style="vertical-align:-.14em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>'
  };

  ICONS.training121 = ICONS.training;
  ICONS.bobs27 = ICONS["clock-doppel"];
  ICONS.catch40 = ICONS.x01;
  ICONS.shanghai = ICONS.clock;
  ICONS.elimination = ICONS.group;
  ICONS["x01-teams"] = ICONS.group;

  function kategorieVonModus(modus) {
    const info = MODUS_INFO[modus];
    return info && info.kat ? info.kat : null;
  }

  function infoKey(modus) {
    return ERKLAERUNGEN[modus] ? modus : "x01";
  }

  function infoKeyVonSpiel(spiel) {
    if (!spiel) return "x01";
    if (spiel.modus === "clock" && spiel.einstellungen && spiel.einstellungen.nurDoppel) return "clock-doppel";
    if (spiel.modus === "cricket" && spiel.einstellungen && spiel.einstellungen.variante === "cutthroat") return "cricket-cutthroat";
    return infoKey(spiel.modus);
  }

  function setupInfoKey() {
    if (S.modus === "cricket") return S.cricketVariante === "cutthroat" ? "cricket-cutthroat" : "cricket";
    if (S.modus === "clock" && S.clockNurDoppel) return "clock-doppel";
    return infoKey(S.modus);
  }

  function teamName(team) {
    return team === 0 ? "Team A" : "Team B";
  }

  function istTeamModus(spiel) {
    return !!spiel && spiel.modus === "x01-teams";
  }

  function spielOption(key) {
    const standard = { board: true, bilder: true, kamera: true, caller: false };
    const sp = S.daten && S.daten.einstellungen && S.daten.einstellungen.spiel;
    return sp && typeof sp[key] === "boolean" ? sp[key] : !!standard[key];
  }

  function initialen(name) {
    const teile = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!teile.length) return "?";
    if (teile.length === 1) return teile[0].slice(0, 2).toUpperCase();
    return (teile[0].charAt(0) + teile[1].charAt(0)).toUpperCase();
  }

  function avatarHtml(p, i) {
    if (!spielOption("bilder")) return "";
    const av = p && p.bot ? L.botAvatar(p.name) : "";
    if (av) return '<span class="avatar avatar-bot" aria-hidden="true"><img src="' + esc(av) + '" alt=""></span>';
    return '<span class="avatar av-' + (i % 4) + '" aria-hidden="true">' + esc(initialen(p.name)) + "</span>";
  }

  function wurfbildErlaubt(modus) {
    return L.WURFBILD_MODI.indexOf(modus) >= 0;
  }

  function hcEloVorschlag() {
    if (S.modus !== "x01" || !S.auswahl.length || !S.daten) return null;
    return L.eloHandicap(S.daten.verlauf || [], S.auswahl, S.start);
  }

  function hcVorschlagAktiv(v) {
    return S.hcAuto !== false && v && v.ok && v.hatVorgabe;
  }

  function handicapFuer(name) {
    const h = S.handicap && S.handicap[name];
    const extra = h && h.extraDarts ? Number(h.extraDarts) : 0;
    const v = hcEloVorschlag();
    if (hcVorschlagAktiv(v) && v.spieler[name] && v.spieler[name].vorgabe > 0) {
      return { start: v.spieler[name].startRest, extraDarts: extra >= 0 && extra <= 2 ? extra : 0, auto: true };
    }
    const start = h && h.start ? Number(h.start) : null;
    return { start: start != null && isFinite(start) ? start : null, extraDarts: extra >= 0 && extra <= 2 ? extra : 0, auto: false };
  }

  function handicapAktiv() {
    return S.modus === "x01" && S.auswahl.some(function (p) {
      const h = handicapFuer(p.name);
      return h.start != null || h.extraDarts > 0;
    });
  }

  function hcVorschlagText(v) {
    if (S.auswahl.length < 2) return "Sobald beide Spieler feststehen, wird der Elo-Unterschied in eine Vorgabe umgerechnet.";
    if (!v || !v.ok) {
      const fehlend = v && v.fehlend && v.fehlend.length ? v.fehlend : [];
      return fehlend.length
        ? "Keine Elo-Daten für " + fehlend.join(", ") + " – kein Vorschlag, das Feld bleibt leer."
        : "Keine Elo-Daten – kein Vorschlag, das Feld bleibt leer.";
    }
    const praefix = S.hcAuto === false ? "Automatik aus – Vorschlag: " : "";
    if (!v.hatVorgabe) return praefix + "Elo-Unterschied 0 → keine Vorgabe nötig.";
    const basis = praefix + "Elo-Unterschied " + v.eloDiff + " → Vorgabe " + v.vorgabe;
    if (S.auswahl.length === 2) {
      const s = v.spieler[v.staerker], w = v.spieler[v.schwaecher];
      return basis + " · " + w.name + " (" + w.elo + ") startet bei " + w.startRest + " statt " + v.start + ", " + s.name + " (" + s.elo + ") bei " + v.start + ".";
    }
    const teile = S.auswahl.map(function (p) {
      const d = v.spieler[p.name];
      return d ? d.name + " " + d.startRest : p.name;
    });
    return basis + " · Startrest: " + teile.join(", ") + ".";
  }

  function handicapOptionenHtml() {
    if (S.modus !== "x01" || !S.auswahl.length) return "";
    const v = hcEloVorschlag();
    const autoAn = S.hcAuto !== false;
    const startWerte = [401, 351, 301, 251, 201, 151, 101].filter(function (n) { return n < S.start; });
    const zeilen = S.auswahl.map(function (p) {
      const h = handicapFuer(p.name);
      const start = h.start != null && h.start < S.start ? h.start : null;
      const optionen = '<option value="">' + S.start + ' (Standard)</option>' + startWerte.map(function (n) {
        const label = n + (h.auto && start === n ? " (Elo-Vorgabe)" : "");
        return '<option value="' + n + '"' + (start === n ? " selected" : "") + '>' + label + '</option>';
      }).join("") + (start != null && startWerte.indexOf(start) < 0
        ? '<option value="' + start + '" selected>' + start + (h.auto ? " (Elo-Vorgabe)" : "") + '</option>'
        : "");
      return '<div class="hc-zeile"><span class="hc-name">' + esc(p.name) + (p.bot ? ' <span class="bot-tag">Bot</span>' : "") + (h.auto ? ' <span class="hc-auto-tag">Auto</span>' : "") + '</span>' +
        '<label class="hc-feld"><span>Startrest</span><select class="eingabe hc-select" data-hc-start="' + esc(p.name) + '" aria-label="Startrest für ' + esc(p.name) + '">' + optionen + '</select></label>' +
        '<label class="hc-feld"><span>Darts pro Aufnahme</span><select class="eingabe hc-select" data-hc-extra="' + esc(p.name) + '" aria-label="Zusätzliche Darts für ' + esc(p.name) + '">' +
          [0, 1, 2].map(function (n) {
            return '<option value="' + n + '"' + (h.extraDarts === n ? " selected" : "") + '>' + (3 + n) + (n ? " (+" + n + " Dart" + (n === 1 ? "" : "s") + ")" : " (Standard)") + '</option>';
          }).join("") +
        '</select></label></div>';
    }).join("");
    return '<div class="hc-box"><div class="hc-kopf"><strong>Handicap</strong><span class="legende-klein">Startrest senken oder zusätzliche Darts pro Aufnahme geben – z. B. 501 gegen 401. Handicap-Spiele sind immer ohne Elo.</span></div>' +
      '<div class="hc-auto" data-hc-auto="' + (autoAn ? "an" : "aus") + '">' +
        '<div class="hc-auto-kopf"><div><strong>Automatisch aus Elo</strong><small>Vorgabe aus dem Elo-Unterschied der Spieler</small></div>' +
          schalterHtml(autoAn, "hc-auto", { label: "Automatisches Handicap aus Elo" }) + '</div>' +
        '<p class="hinweis hc-auto-text" data-hc-auto-text>' + esc(hcVorschlagText(v)) + '</p>' +
      '</div>' +
      zeilen + '</div>';
  }

  function setupWurfbildHtml() {
    if (!wurfbildErlaubt(S.modus)) return "";
    const an = !!(S.daten && S.daten.einstellungen && S.daten.einstellungen.wurfbild);
    return '<div class="optionen-zeile"><span class="label">Wurfbild-Aufzeichnung <small class="legende-klein">(Verteilung in der Statistik)</small></span>' +
      schalterHtml(an, "wurfbild-toggle", { label: "Wurfbild-Aufzeichnung" }) + '</div>' +
      '<p class="hinweis wb-hinweis">' + (an
        ? "An: Jeder eingegebene Dart wird mit Zahl und Ring gespeichert – ohne extra Tipp. In der Statistik siehst du das Wurfbild und die Trefferquote je Zahl. Wer sie nicht nutzt, hat keine Nachteile."
        : "Optional: Jeder eingegebene Dart wird mit Zahl und Ring für das Wurfbild gespeichert – ohne extra Tipp. Standard ist Aus.") + '</p>';
  }

  function regelnKurz(spiel) {
    if (!spiel) return "";
    const e = spiel.einstellungen || {};
    const teile = [];
    if (spiel.modus === "x01" || spiel.modus === "x01-teams") {
      teile.push(e.start);
      teile.push(e.doubleIn ? "Double-In" : "Single-In");
      teile.push(e.doubleOut ? "Double-Out" : "Ohne Double-Out");
      if (spiel.modus === "x01-teams") teile.push("Teams");
      if (e.handicap) teile.push("Handicap · ohne Elo");
    } else if (spiel.modus === "elimination") {
      teile.push(e.start || 501);
      teile.push(e.doubleOut ? "Double-Out" : "Ohne Double-Out");
    } else if (spiel.modus === "cricket") teile.push(e.variante === "cutthroat" ? "Cut Throat" : "Standard");
    else if (spiel.modus === "clock") teile.push(e.nurDoppel ? "Nur Doppel" : "Jeder Ring zählt");
    else if (spiel.modus === "killer") teile.push("5 Leben");
    else if (spiel.modus === "shanghai") teile.push("20 Runden");
    else if (spiel.modus === "bobs27") teile.push("D1 bis D20 + Bull");
    else if (spiel.modus === "catch40") teile.push("61 bis 100 · 6 Darts");
    else if (spiel.modus === "training121") teile.push("9 Darts · 10 Versuche");
    teile.push(e.legs > 1 ? "Best of " + (e.legs * 2 - 1) : "Ein Leg");
    return teile.join(" · ");
  }

  function namenChips(ziel, aktion) {
    if (!S.daten.namen.length) return '<span class="leer">Noch keine Namen gespeichert.</span>';
    return S.daten.namen.map(function (n) {
      const pos = ziel.indexOf(n);
      const an = pos >= 0;
      return '<button type="button" class="chip ' + (an ? "an" : "") + '" data-aktion="' + aktion + '" data-wert="' + esc(n) + '" aria-pressed="' + an + '">' +
        '<span class="haken">' + (an ? pos + 1 : "") + "</span>" + esc(n) + "</button>";
    }).join("");
  }

  function startSpielerChips() {
    const startwert = S.start || 501;
    const menschHtml = S.daten.namen.length ? S.daten.namen.map(function (n) {
      const pos = S.auswahl.findIndex(function (p) { return !p.bot && p.name === n; });
      const an = pos >= 0;
      return '<button type="button" class="fb-sp-row ' + (an ? "an" : "") + '" data-aktion="name-toggle" data-wert="' + esc(n) + '" aria-pressed="' + an + '">' +
        '<span class="fb-sp-av" aria-hidden="true">' + esc(initialen(n)) + '</span>' +
        '<span class="fb-sp-name">' + esc(n) + '<small>' + (an ? "Wurf " + (pos + 1) : "Antippen zum Wählen") + '</small></span>' +
        '<span class="fb-sp-wert' + (an ? "" : " aus") + '">' + (an ? startwert : "–") + '</span></button>';
    }).join("") : '<span class="leer">Noch keine Namen gespeichert.</span>';
    const botHtml = S.auswahl.map(function (p, i) {
      if (!p.bot) return "";
      const av = L.botAvatar(p.name);
      return '<button type="button" class="fb-sp-row fb-sp-bot an" data-aktion="bot-entfernen" data-wert="' + esc(p.name) + '" title="Bot entfernen" aria-pressed="true">' +
        '<span class="fb-sp-av fb-sp-av-bot" aria-hidden="true">' + (av ? '<img src="' + esc(av) + '" alt="">' : ICONS.bot) + '</span>' +
        '<span class="fb-sp-name">' + esc(p.name) + '<small>' + esc(botArtText(p.name)) + ' · Wurf ' + (i + 1) + ' · entfernen</small></span>' +
        '<span class="fb-sp-wert klein">BOT</span></button>';
    }).join("");
    return menschHtml + botHtml;
  }

  function botArtText(name) {
    const info = L.botInfo(name);
    if (!info) return "Bot";
    if (info.eigene) return "Eigener Bot";
    if (info.pro) return "Profi-Bot";
    return "Bot";
  }

  function botLeiste(ziel) {
    const reihe = L.botReihe();
    const proBots = L.proBots();
    const pro = proAktiv();
    function gewaehlt(name) {
      if (ziel === "turnier") return S.tuAuswahl.indexOf(name) >= 0;
      return S.auswahl.some(function (p) { return p.bot && p.name === name; });
    }
    function chip(b) {
      const an = gewaehlt(b.name);
      const gesperrt = L.botGesperrt(b.name, pro);
      const wert = b.pro
        ? "Ø " + fmtZahl(b.avg, 1) + (b.naeherung ? " ≈" : "") + " · Checkout " + fmtZahl(b.checkoutQuote, 1) + " %" + (b.naeherung ? " ≈" : "")
        : (b.eigene ? "Ø " + fmtZahl(b.avg, 1) + " · Elo " + b.elo : "Elo " + b.elo + " · ±" + b.sigma + " mm");
      const schild = b.pro
        ? (b.name === L.PRO_FREIER_BOT
          ? (pro ? '' : '<span class="fb-pro-schild test">Gratis-Test</span>')
          : (pro ? '' : '<span class="fb-pro-schild">Pro</span>'))
        : (b.eigene ? '<span class="fb-pro-schild eigene">Eigen</span>' : "");
      const av = L.botAvatar(b.name);
      const titel = gesperrt ? "Pro-Bot – mit FlightBull Pro spielbar" : (b.profil + (b.naeherungHinweis ? " · " + b.naeherungHinweis : ""));
      return '<button type="button" class="chip bot-kat-chip ' + (an ? "an " : "") + (gesperrt ? "gesperrt " : "") + '" data-aktion="bot-waehlen" data-ziel="' + ziel + '" data-wert="' + esc(b.name) + '" aria-pressed="' + an + '"' + (gesperrt ? ' aria-label="' + esc(b.name + " – Pro-Bot, mit Pro spielbar") + '"' : "") + ' title="' + esc(titel) + '">' +
        '<span class="bot-kat-av" aria-hidden="true">' + (av ? '<img src="' + esc(av) + '" alt="">' : ICONS.bot) + '</span>' +
        '<span class="bot-kat-text"><strong>' + esc(b.name) + '</strong><small>' + esc(wert) + '</small>' + schild + '</span>' +
        '<span class="haken">' + (an ? "✓" : "+") + '</span></button>';
    }
    const eigene = L.eigeneBots().map(function (b) { return L.botInfo(b.name); }).filter(Boolean);
    const eigeneHtml = pro
      ? (eigene.length
          ? eigene.map(function (info) {
              return '<div class="bot-eigen-zeile">' + chip(info) + '<button type="button" class="bot-eigen-weg" data-aktion="eigener-bot-loeschen" data-wert="' + esc(info.name) + '" aria-label="' + esc(info.name + " löschen") + '" title="Bot löschen">×</button></div>';
            }).join("")
          : '<p class="bot-pro-hinweis">Noch keine eigenen Bots. Baue einen Bot mit deinem Wunsch-Average von 30 bis 120.</p>') +
        '<button type="button" class="knopf klein bot-eigen-neu" data-aktion="eigener-bot-neu">+ Eigener Bot bauen</button>'
      : '<div class="bot-eigen-gesperrt"><span class="bot-eigen-text"><strong>Eigene Bots bauen</strong><small>Bot mit frei gewähltem Average von 30 bis 120 zum Üben.</small></span><button type="button" class="knopf klein" data-aktion="eigener-bot-neu"><span class="fb-pro-schild">Pro</span> Bauen</button></div>';
    return '<div class="bot-box">' +
      '<div class="bot-kopf"><span class="label">Bots</span><span class="legende-klein">Spielen automatisch mit</span></div>' +
      '<div class="bot-zeile">' +
        '<div class="segmente bot-stufe">' +
          [1, 2, 3].map(function (n) {
            return '<button type="button" class="seg ' + (S.botStufe === n ? "aktiv" : "") + '" data-aktion="bot-stufe" data-wert="' + n + '">' + L.BOT_STUFEN[n].name + "</button>";
          }).join("") +
        "</div>" +
        '<button type="button" class="knopf bot-add" data-aktion="bot-add" data-ziel="' + ziel + '">+ Bot</button>' +
      "</div>" +
      '<details class="bot-katalog"' + (S.botKatalogOffen ? " open" : "") + '>' +
        '<summary class="bot-katalog-summary"><span class="label">Bot-Katalog</span><span class="legende-klein bot-katalog-zu">Anzeigen</span><span class="legende-klein bot-katalog-auf">Ausblenden</span></summary>' +
        '<div class="bot-katalog-inhalt">' +
          '<div class="bot-katalog-kopf"><span class="fb-label">Bot-Reihe</span><span class="legende-klein">' + reihe.length + ' Bots · von sehr leicht bis sehr stark</span></div>' +
          '<div class="bot-katalog-liste">' + reihe.map(chip).join("") + '</div>' +
          '<div class="bot-katalog-kopf pro-kopf"><span class="fb-label">Profi-Bots</span><span class="legende-klein">Echte Profis · ' + (pro ? "alle offen" : "Luke Littler gratis testen") + '</span></div>' +
          '<div class="bot-katalog-liste pro-liste">' + proBots.map(chip).join("") + '</div>' +
          '<p class="bot-pro-hinweis">' + esc(L.PRO_BOT_HINWEIS) + ' ≈ = Näherung, wo kein exakter Saisonwert vorlag.</p>' +
          '<div class="bot-katalog-kopf pro-kopf"><span class="fb-label">Eigene Bots</span><span class="legende-klein">' + (pro ? L.EIGENE_BOTS_MAX + " Plätze" : "Mit Pro") + '</span></div>' +
          '<div class="bot-eigen-liste">' + eigeneHtml + '</div>' +
        '</div>' +
      '</details>' +
    '</div>';
  }

  function modusZeile(id) {
    const m = MODUS_INFO[id];
    return '<button type="button" class="modus-zeile mz-' + id + '" data-aktion="modus" data-wert="' + id + '">' +
      '<span class="mz-ico" aria-hidden="true">' + ICONS[id] + '</span>' +
      '<span class="mz-text"><span class="mz-titel">' + m.titel + '</span><span class="mz-sub">' + m.sub + '</span></span>' +
      '<span class="mz-pfeil" aria-hidden="true">' + ICONS.pfeil + '</span></button>';
  }

  function kategorieZeile(key) {
    const k = KATEGORIEN[key];
    const unter = k.modi.map(function (m) { return MODUS_INFO[m].titel; }).join(" · ");
    return '<button type="button" class="modus-zeile mz-' + key + ' mz-kategorie" data-aktion="kategorie" data-wert="' + key + '">' +
      '<span class="mz-ico" aria-hidden="true">' + ICONS[k.icon] + '</span>' +
      '<span class="mz-text"><span class="mz-titel">' + k.titel + '</span><span class="mz-sub">' + unter + '</span></span>' +
      '<span class="mz-pfeil" aria-hidden="true">' + ICONS.pfeil + '</span></button>';
  }

  /* ---------- Daily Checkout, Fortschritt, Wochenliga, Ghost, Jahresrückblick ---------- */

  function aktiverSpielerName() {
    if (!S.daten) return "Du";
    const tz = S.daten.tagesziel || {};
    const namen = S.daten.namen || [];
    if (tz.spieler && (!namen.length || namen.indexOf(tz.spieler) >= 0)) return tz.spieler;
    if (namen.length) return namen[0];
    return tz.spieler || "Du";
  }

  function heuteDatum() {
    return L.tagDatum(new Date());
  }

  function dailyState() {
    if (!S.daily) S.daily = { ansicht: "liste", stufe: "leicht", darts: [], mult: 1, ergebnis: null };
    return S.daily;
  }

  function dartSetName(id) {
    const set = (S.daten && S.daten.dartSets || []).find(function (x) { return x.id === id; });
    return set ? set.name : "Ohne Dart-Set";
  }

  function wochenligaPruefen(mitToast) {
    if (!S.daten) return null;
    const r = L.wochenligaAbschluss(S.daten, new Date());
    if (r.aenderung) speichern();
    if (r.hinweis && mitToast !== false) toast(r.hinweis);
    if (S.online) onlineWochenligaSenden();
    return r;
  }

  function fortschrittErfassen(name, werte) {
    if (!S.daten) return;
    S.daten.aktivitaet = L.aktivitaetErfassen(S.daten.aktivitaet, name || aktiverSpielerName(), heuteDatum(), werte || {});
    wochenligaPruefen(false);
  }

  /* ---------- Runde 4.14: Trainings-Drills, Formkurve, Wochenziele ---------- */

  function drillsState() {
    if (!S.drills) S.drills = { ansicht: "liste", drill: null, zustand: null, startZeit: 0, ergebnis: null, mult: 1, stapel: [] };
    if (!Array.isArray(S.drills.stapel)) S.drills.stapel = [];
    if (!S.drills.mult) S.drills.mult = 1;
    return S.drills;
  }

  function drillsLeeren() {
    S.drills = { ansicht: "liste", drill: null, zustand: null, startZeit: 0, ergebnis: null, mult: 1, stapel: [] };
  }

  function drillsOeffnen() {
    S.tab = "spiel";
    S.startAnsicht = "drills";
    S.kategorie = null;
    drillsLeeren();
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function drillsZurueckListe() {
    S.startAnsicht = "drills";
    drillsLeeren();
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function drillStarten(key) {
    const z = L.drillNeu(key);
    if (!z) return;
    S.tab = "spiel";
    S.startAnsicht = "drills";
    S.drills = { ansicht: "spiel", drill: key, zustand: z, startZeit: Date.now(), ergebnis: null, mult: 1, stapel: [] };
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function drillWurfEingeben(dart) {
    const ds = drillsState();
    if (ds.ansicht !== "spiel" || !ds.zustand || ds.zustand.fertig) return;
    ds.stapel.push(L.klon(ds.zustand));
    if (ds.stapel.length > 400) ds.stapel.shift();
    const r = L.drillWurf(ds.zustand, dart);
    ds.zustand = r.zustand;
    if (r.ereignis === "fertig") { drillFertigSpeichern(); return; }
    render();
  }

  function drillUndo() {
    const ds = drillsState();
    if (ds.ansicht !== "spiel" || !ds.stapel.length) return;
    ds.zustand = ds.stapel.pop();
    render();
  }

  function drillAbbrechen() {
    const ds = drillsState();
    if (ds.ansicht === "spiel" && ds.zustand && ds.zustand.darts > 0) {
      frage("Drill abbrechen? Der Lauf wird nicht gespeichert.", "Abbrechen", function () {
        drillsZurueckListe();
      });
      return;
    }
    if (ds.ansicht === "spiel" || ds.ansicht === "ergebnis") { drillsZurueckListe(); return; }
    S.startAnsicht = "home";
    drillsLeeren();
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function drillFertigSpeichern() {
    const ds = drillsState();
    if (!ds.zustand || !ds.zustand.fertig) return;
    const dauerSek = Math.max(1, Math.min(7200, Math.round((Date.now() - (ds.startZeit || Date.now())) / 1000)));
    const r = L.drillSpeichern(S.daten.drills, ds.zustand, { datum: new Date().toISOString(), dauerSek: dauerSek });
    S.daten.drills = r.drills;
    ds.ergebnis = Object.assign({}, r.ergebnis, { dauerSek: dauerSek, datum: new Date().toISOString() });
    ds.ansicht = "ergebnis";
    ds.startZeit = 0;
    ds.stapel = [];
    const wz = wochenzieleAktualisieren(false);
    speichern();
    let text = r.ergebnis.neuerRekord
      ? "Neuer Rekord: " + r.ergebnis.name + " – " + r.ergebnis.wertText + "."
      : r.ergebnis.name + ": " + r.ergebnis.wertText + " · Bestwert " + r.ergebnis.bestText + ".";
    if (wz && wz.neuErfuellt) text += " Wochenziel geschafft: " + wz.fortschritt.name + "!";
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
    toast(text);
  }

  function drillPadHtml(z) {
    const ds = drillsState();
    const mult = ds.mult === 3 ? 3 : ds.mult === 2 ? 2 : 1;
    const dis = z.fertig ? " disabled" : "";
    const ziele = L.drillZiele(z.drill);
    const ziel = ziele[Math.min(z.zielIndex, L.DRILL_ZIEL_ANZAHL - 1)];
    let zahlen = "";
    for (let n = 1; n <= 20; n++) {
      const zeile = Math.floor((n - 1) / 4) + 1;
      const spalte = ((n - 1) % 4) + 1;
      const istZiel = !z.fertig && n === ziel;
      zahlen += '<button type="button" class="pad-zahl' + (istZiel ? " ziel" : "") + '" style="grid-row:' + zeile + ';grid-column:' + spalte + '" data-aktion="drill-wurf" data-seg="' + n + '" data-mult="' + mult + '"' + dis + '>' + n + '<small>' + (n * mult) + '</small></button>';
    }
    const undo = '<button type="button" class="pad-key pad-undo" data-aktion="drill-undo" aria-label="Letzten Dart zurücknehmen"' + (ds.stapel && ds.stapel.length ? "" : " disabled") + '>' + ICONS.zurueck + '<small>Zurück</small></button>';
    const nullBtn = '<button type="button" class="pad-key pad-sonder-0" data-aktion="drill-wurf" data-seg="0" data-mult="0"' + dis + '>0<small>Daneben</small></button>';
    const b25 = '<button type="button" class="pad-key pad-sonder-25" data-aktion="drill-wurf" data-seg="25" data-mult="1"' + dis + '>25<small>Bull</small></button>';
    const b50 = '<button type="button" class="pad-key pad-sonder-50" data-aktion="drill-wurf" data-seg="25" data-mult="2"' + dis + '>50<small>D-Bull</small></button>';
    const modis = '<div class="pad-modis" style="grid-template-columns:repeat(3,1fr)">' +
      [[1, "Einfach", "×1"], [2, "Doppel", "×2"], [3, "Dreifach", "×3"]].map(function (m) {
        return '<button type="button" class="pad-modus ' + (mult === m[0] ? "aktiv" : "") + '" data-aktion="drill-mult" data-wert="' + m[0] + '" aria-pressed="' + (mult === m[0]) + '"' + dis + '>' + m[1] + '<small>' + m[2] + '</small></button>';
      }).join("") + '</div>';
    return '<div class="pad fb-drill-pad"><div class="pad-raster">' + undo + nullBtn + b25 + b50 + zahlen + '</div>' + modis + '</div>';
  }

  function drillSpielHtml() {
    const ds = drillsState();
    const z = ds.zustand;
    const info = z ? L.drillInfo(z.drill) : null;
    if (!z || !info) { ds.ansicht = "liste"; return drillListeHtml(); }
    const ziele = L.drillZiele(z.drill);
    const ziel = ziele[Math.min(z.zielIndex, L.DRILL_ZIEL_ANZAHL - 1)];
    const best = L.drillBest(S.daten.drills, z.drill);
    const uebrig = 3 - z.zielDarts;
    const zielUnter = z.drill === "aoc"
      ? "Triff die " + ziel + " der Reihe nach."
      : z.drill === "bobs"
        ? "D" + ziel + " · noch " + uebrig + (uebrig === 1 ? " Dart" : " Darts")
        : "D" + ziel + " · Sprosse " + (Math.min(z.zielIndex, 19) + 1) + " von 20 · noch " + uebrig + (uebrig === 1 ? " Dart" : " Darts");
    const bestZahl = best ? String(Math.round(best.wert)) : "–";
    const bestEinheit = info.key === "aoc" ? (best && best.wert === 1 ? "Dart" : "Darts") : (best && Math.abs(best.wert) === 1 ? "Punkt" : "Punkte");
    const bestName = bestEinheit === "Darts" || bestEinheit === "Dart" ? "wenigste Darts" : "höchste Summe";
    const zielName = z.drill === "aoc" ? "Nächste Zahl" : z.drill === "bobs" ? "Doppel" : "Sprosse " + (Math.min(z.zielIndex, 19) + 1);
    return '<section class="fb-drill">' +
      '<div class="setup-kopf"><button type="button" class="zurueck" data-aktion="drill-abbrechen" aria-label="Drill abbrechen">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Trainings-Drill</p><div class="titel-zeile"><h1>' + esc(info.name) + '</h1></div><p class="unter">' + esc(info.kurz) + '</p></div></div>' +
      '<div class="karte fb-drill-karte">' +
        '<div class="fb-drill-stand">' +
          '<div class="fb-drill-ziel"><span class="fb-label">' + esc(zielName) + '</span><b id="drillZiel">' + esc(L.drillZielLabel(z.drill, ziel)) + '</b></div>' +
          '<div class="fb-drill-zahlen">' +
            '<div><small>Fortschritt</small><b id="drillFortschritt">' + z.zielIndex + " / " + L.DRILL_ZIEL_ANZAHL + '</b></div>' +
            '<div><small>Summe</small><b id="drillSumme">' + z.summe + '</b></div>' +
            '<div><small>Bestwert</small><b id="drillBest">' + esc(bestZahl) + '</b><span>' + esc(bestEinheit) + '</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="fb-drill-balken"><div class="fb-balken"><i style="width:' + Math.round((z.zielIndex / L.DRILL_ZIEL_ANZAHL) * 100) + '%"></i></div><p class="fb-drill-hinweis" id="drillHinweis">' + esc(zielUnter) + ' · Bestwert: ' + esc(best ? L.drillWertText(z.drill, best.wert) + " (" + bestName + ")" : "noch keiner") + '</p></div>' +
        dailySlotsHtml({ maxDarts: 3 }, z.letzteDarts || []) +
        drillPadHtml(z) +
      '</div></section>';
  }

  function drillListeHtml() {
    const drills = L.normalisiereDrills(S.daten.drills);
    const karten = L.DRILLS.map(function (info) {
      const best = drills.beste[info.key];
      const letzte = drills.verlauf.find(function (e) { return e.drill === info.key; });
      const bestText = best ? L.drillWertText(info.key, best.wert) : "Noch kein Bestwert";
      const letzteText = letzte
        ? L.drillWertText(info.key, letzte.wert) + " · " + letzte.fortschritt + "/" + L.DRILL_ZIEL_ANZAHL + (letzte.neuerRekord ? " · Neuer Rekord" : "")
        : "Noch kein Lauf";
      return '<button type="button" class="fb-drill-liste-karte" data-aktion="drill-start" data-wert="' + esc(info.key) + '">' +
        '<span class="fb-drill-liste-kopf"><span class="fb-label">' + esc(info.kurz) + '</span><span class="fb-drill-liste-pfeil" aria-hidden="true">Starten →</span></span>' +
        '<strong>' + esc(info.name) + '</strong>' +
        '<span class="fb-drill-liste-text">' + esc(info.beschreibung) + '</span>' +
        '<span class="fb-drill-liste-fuss">' +
          '<span class="fb-drill-liste-best"><small>Bestwert</small><b>' + esc(bestText) + '</b></span>' +
          '<span class="fb-drill-liste-letzte"><small>Letzter Lauf</small><b>' + esc(letzteText) + '</b></span>' +
        '</span></button>';
    }).join("");
    return '<section class="fb-drills">' +
      '<div class="setup-kopf"><button type="button" class="zurueck" data-aktion="drills-zurueck" aria-label="Zurück zur Übersicht">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Training</p><div class="titel-zeile"><h1>Trainings-Drills</h1></div><p class="unter">Drei eigene Drills – jeder mit Fortschritt, Summe und persönlichem Bestwert.</p></div></div>' +
      '<div class="fb-drill-liste">' + karten + '</div>' +
      '<p class="legende-klein">Jeder Drill speichert deinen Bestwert auf diesem Gerät. Ein neuer Bestwert wird mit „Neuer Rekord“ gefeiert.</p></section>';
  }

  function drillErgebnisHtml() {
    const ds = drillsState();
    const e = ds.ergebnis;
    if (!e) { ds.ansicht = "liste"; return drillListeHtml(); }
    const info = L.drillInfo(e.drill);
    const best = L.drillBest(S.daten.drills, e.drill);
    const titel = e.neuerRekord ? "Neuer Rekord" : (e.grund === "gerissen" ? "Leiter gerissen" : "Drill geschafft");
    const unter = e.neuerRekord ? "Persönlicher Bestwert gespeichert." : "Lauf gespeichert.";
    return '<section class="fb-drill fb-drill-erg">' +
      '<div class="setup-kopf"><button type="button" class="zurueck" data-aktion="drill-zurueck" aria-label="Zurück zur Drill-Übersicht">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Trainings-Drill · ' + esc(info ? info.name : "") + '</p><div class="titel-zeile"><h1>' + esc(titel) + '</h1></div><p class="unter">' + esc(unter) + '</p></div></div>' +
      '<div class="karte fb-drill-result-karte' + (e.neuerRekord ? " rekord" : "") + '">' +
        (e.neuerRekord ? '<p class="fb-drill-rekord-banner" role="status">★ Neuer Rekord: ' + esc(e.wertText) + '</p>' : "") +
        '<span class="fb-label">' + esc(e.bestLabel) + '</span>' +
        '<h2 class="fb-drill-result-wert">' + esc(e.wertText) + '</h2>' +
        '<p class="fb-drill-result-delta">' + esc((e.grund === "gerissen" ? "Leiter gerissen – drei Fehlwürfe auf einer Sprosse. " : "") + e.rekordText) + '</p>' +
        '<div class="fb-drill-result-zahlen">' +
          '<div><small>Fortschritt</small><b>' + e.fortschritt + ' / ' + e.gesamt + '</b></div>' +
          '<div><small>Summe</small><b>' + e.summe + '</b></div>' +
          '<div><small>Darts</small><b>' + e.darts + '</b></div>' +
          '<div><small>Zeit</small><b>' + esc(fmtDauer(e.dauerSek || 0)) + '</b></div>' +
        '</div>' +
        '<p class="fb-drill-result-best">Bestwert ' + esc(info ? info.name : "") + ': <b>' + esc(best ? L.drillWertText(e.drill, best.wert) : "–") + '</b></p>' +
        '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="drill-nochmal">Nochmal</button><button type="button" class="knopf leise" data-aktion="drill-zurueck">Zur Übersicht</button></div>' +
      '</div></section>';
  }

  function drillsHtml() {
    const ds = drillsState();
    if (ds.ansicht === "spiel") return drillSpielHtml();
    if (ds.ansicht === "ergebnis") return drillErgebnisHtml();
    return drillListeHtml();
  }

  function drillsKarteHtml() {
    const drills = L.normalisiereDrills(S.daten.drills);
    const teile = L.DRILLS.map(function (info) {
      const b = drills.beste[info.key];
      return '<span class="fb-drill-karte-teil"><small>' + esc(info.name) + '</small><b>' + esc(b ? L.drillWertText(info.key, b.wert) : "–") + '</b></span>';
    }).join("");
    return '<button type="button" class="fb-drills-karte" data-aktion="drills-oeffnen">' +
      '<span class="fb-drills-karte-kopf"><span class="fb-label">Trainings-Drills</span><span class="fb-daily-serie-chip">Mit Bestwert</span></span>' +
      '<strong>Drei Drills für dein Training</strong>' +
      '<span class="fb-drills-karte-sub">Around the Clock, Bob\'s 27 und Doppel-Leiter – mit Fortschritt, Summe und persönlichem Bestwert.</span>' +
      '<span class="fb-drill-karte-teile">' + teile + '</span>' +
      '<span class="fb-drills-karte-fuss">Drill wählen <span aria-hidden="true">→</span></span></button>';
  }

  function ringSvg(prozent, mitteText) {
    const r = 30, c = 36, umfang = 2 * Math.PI * r;
    const p = Math.max(0, Math.min(100, Math.round(Number(prozent) || 0)));
    const dash = (umfang * p) / 100;
    return '<svg class="fb-wz-ring" viewBox="0 0 72 72" role="img" aria-label="' + p + ' Prozent erreicht">' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" class="fb-wz-ring-spur"/>' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" class="fb-wz-ring-lauf" stroke-dasharray="' + dash.toFixed(1) + " " + umfang.toFixed(1) + '" transform="rotate(-90 ' + c + " " + c + ')"/>' +
      '<text x="' + c + '" y="' + (c + 6) + '" text-anchor="middle" class="fb-wz-ring-text">' + esc(mitteText) + '</text></svg>';
  }

  function wochenzieleStand() {
    const w = L.isoWoche(new Date());
    const wz = L.normalisiereWochenziele(S.daten.wochenziele);
    const info = L.wochenzielInfo(wz.ziel) || L.WOCHENZIELE[0];
    const f = L.wochenzielFortschritt(S.daten, info.key, w);
    const eintrag = wz.wochen[w];
    const erfuellt = f.erfuellt || !!(eintrag && eintrag.ziel === info.key && eintrag.erfuellt);
    const serie = L.wochenzielSerie(wz, w);
    return { woche: w, ziel: info.key, info: info, f: f, erfuellt: erfuellt, serie: serie };
  }

  function wochenzieleAktualisieren(mitToast) {
    if (!S.daten) return null;
    const vorher = JSON.stringify(L.normalisiereWochenziele(S.daten.wochenziele));
    const r = L.wochenzielPruefen(S.daten, { jetzt: new Date() });
    S.daten.wochenziele = r.wochenziele;
    const nachher = JSON.stringify(r.wochenziele);
    if (r.neuErfuellt && mitToast !== false) {
      toast("Wochenziel geschafft: " + r.fortschritt.name + "! " + (r.serie.aktuell > 0 ? "Serie: " + r.serie.aktuell + (r.serie.aktuell === 1 ? " Woche" : " Wochen") + " in Folge." : ""));
    }
    if (vorher !== nachher) speichern();
    return r;
  }

  function wochenzieleKarteHtml() {
    const st = wochenzieleStand();
    const f = st.f;
    const zielButtons = L.WOCHENZIELE.map(function (z) {
      const an = z.key === st.ziel;
      return '<button type="button" class="fb-wz-ziel' + (an ? " aktiv" : "") + '" data-aktion="wochenziel-waehlen" data-wert="' + esc(z.key) + '" aria-pressed="' + an + '">' +
        '<span class="fb-wz-ziel-punkt" aria-hidden="true"></span>' +
        '<span class="fb-wz-ziel-text"><strong>' + esc(z.name) + '</strong><small>' + esc(z.beschreibung) + '</small></span>' +
        (an && st.erfuellt ? '<span class="fb-wz-ziel-haken" aria-label="geschafft">✓</span>' : "") + '</button>';
    }).join("");
    const serieText = st.serie.aktuell > 0 ? st.serie.aktuell + (st.serie.aktuell === 1 ? " Woche" : " Wochen") : "0 Wochen";
    return '<div class="karte fb-wz-karte" id="wochenziele">' +
      '<div class="fb-wz-kopf"><div><span class="fb-label">Wochenziele · ' + esc(st.woche.replace(/^(\d{4})-W/, "KW ")) + '</span><h2>' + (st.erfuellt ? "Wochenziel geschafft" : "Dein Wochenziel") + '</h2></div>' +
        '<span class="fb-daily-serie-chip">' + (st.serie.aktuell > 0 ? "Serie " + st.serie.aktuell + (st.serie.aktuell === 1 ? " Woche" : " Wochen") : "Serie starten") + '</span></div>' +
      '<div class="fb-wz-haupt">' +
        '<div class="fb-wz-ring-wrap' + (st.erfuellt ? " fertig" : "") + '">' + ringSvg(f.prozent, f.anzeige + "/" + f.zielAnzeige) + '</div>' +
        '<div class="fb-wz-text"><strong>' + esc(f.name) + '</strong>' +
          '<p class="fb-wz-stand">' + esc(f.text) + ' · ' + esc(st.erfuellt ? "Ziel erreicht" : f.restText) + '</p>' +
          '<div class="fb-balken"><i style="width:' + f.prozent + '%"></i></div>' +
          '<p class="fb-wz-serie">Serie: <b>' + esc(serieText) + '</b> in Folge' + (st.serie.best > st.serie.aktuell ? " · Bestwert " + st.serie.best + (st.serie.best === 1 ? " Woche" : " Wochen") : "") + '</p></div>' +
      '</div>' +
      (st.erfuellt ? '<p class="fb-wz-fertig" role="status"><b>✓ Wochenziel geschafft!</b> ' + esc(f.name) + ' – diese Woche zählt für deine Serie.</p>' : "") +
      '<div class="fb-wz-ziele" role="group" aria-label="Wochenziel wählen">' + zielButtons + '</div>' +
      '<p class="legende-klein">Wähle jede Woche ein Ziel. Der Fortschritt zählt nur in dieser Woche – die Serie zählt Wochen in Folge mit geschafftem Ziel.</p>' +
    '</div>';
  }

  function formkurveSvg(daten) {
    const punkte = daten && Array.isArray(daten.punkte) ? daten.punkte : [];
    const n = punkte.length;
    if (n < 2) return "";
    const w = 380, h = 208, ml = 42, mr = 12, mt = 16, mb = 30;
    const werte = punkte.map(function (p) { return Number(p.wert) || 0; });
    let min = Math.min.apply(null, werte);
    let max = Math.max.apply(null, werte);
    if (max - min < 12) {
      const mitte = (max + min) / 2;
      min = Math.max(0, mitte - 8);
      max = mitte + 8;
    } else {
      min -= 3;
      max += 3;
    }
    const spanne = Math.max(1, max - min);
    const roh = spanne / 4;
    const schritt = roh > 40 ? 50 : roh > 20 ? 25 : roh > 10 ? 10 : roh > 4 ? 5 : 2;
    const yMin = Math.max(0, Math.floor(min / schritt) * schritt);
    const yMax = Math.max(yMin + schritt, Math.ceil(max / schritt) * schritt);
    const plotW = w - ml - mr, plotH = h - mt - mb;
    function xPos(i) { return n <= 1 ? ml + plotW / 2 : ml + (plotW * i) / (n - 1); }
    function yPos(v) { return mt + plotH - (plotH * (Math.max(yMin, Math.min(yMax, v)) - yMin)) / (yMax - yMin); }
    let svg = '<svg class="elo-verlauf-svg" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Formkurve: rollierender 3-Dart-Schnitt der letzten ' + n + ' Legs">';
    for (let k = 0; k <= 4; k++) {
      const val = yMin + ((yMax - yMin) * k) / 4;
      const y = yPos(val);
      svg += '<line x1="' + ml + '" y1="' + y.toFixed(1) + '" x2="' + (w - mr) + '" y2="' + y.toFixed(1) + '" class="elo-gitter"' + (k === 0 ? "" : ' stroke-dasharray="3 5"') + '/>';
      svg += '<text x="' + (ml - 7) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" class="elo-achse">' + Math.round(val) + '</text>';
    }
    const labelIdx = n <= 4 ? punkte.map(function (_, i) { return i; }) : [0, Math.floor((n - 1) / 2), n - 1];
    labelIdx.forEach(function (i) {
      const x = xPos(i);
      svg += '<line x1="' + x.toFixed(1) + '" y1="' + mt + '" x2="' + x.toFixed(1) + '" y2="' + (h - mb) + '" class="elo-gitter" opacity=".32"/>';
      svg += '<text x="' + x.toFixed(1) + '" y="' + (h - 9) + '" text-anchor="' + (i === 0 ? "start" : i === n - 1 ? "end" : "middle") + '" class="elo-achse">L' + (punkte[i].i || (i + 1)) + '</text>';
    });
    svg += '<polyline class="elo-linie" points="' + punkte.map(function (p, i) { return xPos(i).toFixed(1) + "," + yPos(p.wert).toFixed(1); }).join(" ") + '"/>';
    punkte.forEach(function (p, i) {
      const x = xPos(i), y = yPos(p.wert), letzter = i === n - 1;
      svg += '<circle class="elo-punkt' + (letzter ? " letzter" : "") + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (letzter ? 4.4 : 2.5) + '"><title>' + esc((p.datum ? datum(p.datum) + " · " : "") + "Leg " + p.leg + ": Ø " + fmtZahl(p.wert, 1) + " (rollierend über " + p.rollLegs + (p.rollLegs === 1 ? " Leg)" : " Legs)")) + '</title></circle>';
    });
    const lx = xPos(n - 1), ly = yPos(punkte[n - 1].wert);
    const labelY = ly - 10 < mt + 10 ? ly + 16 : ly - 9;
    svg += '<text x="' + (Math.min(w - mr, lx) - 6).toFixed(1) + '" y="' + labelY.toFixed(1) + '" text-anchor="end" class="elo-wert-label">' + fmtZahl(punkte[n - 1].wert, 1) + '</text>';
    svg += '</svg>';
    return svg;
  }

  function formkurveKarteHtml() {
    const verlauf = S.daten.verlauf || [];
    const namen = L.formkurveSpieler(verlauf);
    const titel = '<h2 class="abschnitt-titel">Formkurve</h2>';
    if (!namen.length) {
      return titel + '<div class="karte fb-elo-verlauf fb-form-karte"><div class="fb-elo-kopf"><div><p class="ueber">Statistik · Form</p><h2>Formkurve</h2>' +
        '<p class="hinweis">Rollierender 3-Dart-Schnitt der letzten 10 Legs. Die Linie glättet über je 3 Legs und zeigt, ob deine Form steigt oder fällt.</p></div></div>' +
        '<p class="fb-elo-hinweis">Noch keine Legs mit Average. Spiele eine 501-Partie – dann erscheint hier deine Formkurve.</p></div>';
    }
    const wunsch = S.formSpieler || aktiverSpielerName();
    const name = namen.indexOf(wunsch) >= 0 ? wunsch : namen[0];
    const daten = L.formkurve(verlauf, name, { maxLegs: 10, fenster: 3 });
    const chips = namen.length > 1 ? '<div class="chips fb-elo-spieler">' + namen.map(function (n) {
      const an = n === name;
      return '<button type="button" class="chip ' + (an ? "aktiv" : "") + '" data-aktion="form-spieler" data-wert="' + esc(n) + '" aria-pressed="' + an + '">' + esc(n) + '</button>';
    }).join("") + '</div>' : "";
    const inhalt = daten.anzahl < 2
      ? '<p class="fb-elo-hinweis">' + esc(daten.hinweis) + '</p>'
      : '<div class="fb-elo-kurve">' + formkurveSvg(daten) + '</div>' +
        '<p class="legende-klein fb-elo-fuss">Letzte ' + daten.anzahl + ' von ' + daten.alleLegs + ' Legs mit Average · rollierender 3-Dart-Schnitt über je 3 Legs · aus deinem Verlauf</p>';
    return titel + '<div class="karte fb-elo-verlauf fb-form-karte">' +
      '<div class="fb-elo-kopf"><div><p class="ueber">Statistik · Form</p><h2>Formkurve</h2>' +
        '<p class="hinweis">Rollierender 3-Dart-Schnitt der letzten 10 Legs: Die Linie glättet über je 3 Legs und zeigt, ob deine Form steigt oder fällt.</p></div>' +
        (daten.anzahl >= 2 ? '<span class="fb-elo-liga"><span class="liga-chip">Ø ' + fmtZahl(daten.aktuell, 1) + '</span></span>' : "") + '</div>' +
      chips +
      inhalt +
    '</div>';
  }

  function dailyKarteHtml() {
    const heute = heuteDatum();
    const daily = L.normalisiereDaily(S.daten.daily);
    const serie = L.dailySerie(daily, heute);
    const geloest = L.DAILY_STUFEN.filter(function (st) {
      const e = daily.ergebnisse[heute] && daily.ergebnisse[heute][st.key];
      return !!(e && e.geloest);
    }).length;
    return '<button type="button" class="fb-daily-karte" data-aktion="daily-oeffnen">' +
      '<span class="fb-daily-karte-kopf"><span class="fb-label">Tages-Checkout · ' + esc(heute.split("-").reverse().join(".")) + '</span>' +
      '<span class="fb-daily-serie-chip">' + (serie.aktuell > 0 ? "Serie " + serie.aktuell + " Tage" : "Serie starten") + '</span></span>' +
      '<strong>' + (geloest === L.DAILY_STUFEN.length ? "Alle drei Aufgaben gelöst" : "Drei Checkouts warten auf dich") + '</strong>' +
      '<small class="fb-daily-karte-sub">' + (geloest ? geloest + " von " + L.DAILY_STUFEN.length + " gelöst" : "Leicht, mittel und schwer – jeden Tag neu") + '</small>' +
      '<span class="fb-daily-karte-fuss">Spielen <span aria-hidden="true">→</span></span></button>';
  }

  function fortschrittKarteHtml() {
    const name = aktiverSpielerName();
    const heute = heuteDatum();
    const streak = L.streakBerechnen(S.daten.aktivitaet, name, heute);
    const ziel = L.tageszielFortschritt(S.daten, name, heute);
    const wl = L.wochenligaTabelle(S.daten, { woche: L.isoWoche(heute) });
    return '<div class="fb-fortschritt">' +
      '<div class="fb-fortschritt-spalte"><span class="fb-label">Serie</span><b>' + streak.aktuell + '</b><small>Tage in Folge' + (streak.best > streak.aktuell ? " · Bestwert " + streak.best : "") + '</small></div>' +
      '<div class="fb-fortschritt-spalte"><span class="fb-label">Tagesziel</span><b>' + ziel.wert + ' / ' + ziel.ziel + '</b><small>' + esc(ziel.artName) + ' · ' + esc(name) + '</small><div class="fb-balken"><i style="width:' + ziel.prozent + '%"></i></div></div>' +
      '<button type="button" class="fb-fortschritt-spalte fb-liga-mini" data-aktion="wochenliga-oeffnen"><span class="fb-label">Wochenliga</span><b>' + esc(wl.stufeName) + '</b><small>Platz ' + wl.eigene.platz + ' · ' + wl.eigene.punkte + ' Punkte</small></button>' +
    '</div>';
  }

  function dailyKopfHtml(unter) {
    return '<div class="setup-kopf"><button type="button" class="zurueck" data-aktion="daily-zurueck" aria-label="Zurück">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Tages-Checkout</p><div class="titel-zeile"><h1>Tages-Checkout</h1></div><p class="unter">' + esc(unter) + '</p></div></div>';
  }

  function dailyHtml() {
    const d = dailyState();
    const heute = heuteDatum();
    const auf = L.dailyAufgaben(heute);
    const daily = L.normalisiereDaily(S.daten.daily);
    if (d.ansicht === "liste") return dailyListeHtml(auf, daily, heute);
    if (d.ansicht === "aufgabe" || d.ansicht === "training") return dailyAufgabeHtml(auf, d);
    return dailyErgebnisHtml(auf, d);
  }

  function dailyListeHtml(auf, daily, heute) {
    const serie = L.dailySerie(daily, heute);
    const karten = L.DAILY_STUFEN.map(function (st) {
      const s = auf.stufen[st.key];
      const e = daily.ergebnisse[heute] && daily.ergebnisse[heute][st.key];
      const geloest = !!(e && e.geloest);
      const sSerie = L.dailySerieStufe(daily, st.key, heute);
      return '<button type="button" class="fb-daily-stufen-karte ' + (geloest ? "geloest" : "") + '" data-aktion="daily-stufe" data-wert="' + st.key + '">' +
        '<span class="fb-daily-stufen-kopf"><span class="fb-label">' + esc(st.name.toUpperCase()) + '</span><span class="fb-daily-badge">' + (geloest ? "✓ gelöst" : e ? "versucht" : "offen") + '</span></span>' +
        '<b>Rest ' + s.rest + '</b><small>' + esc(st.text) + ' · Serie ' + sSerie.aktuell + ' Tage</small>' +
        '<span class="fb-daily-pfeil">Spielen →</span></button>';
    }).join("");
    return '<section class="fb-daily">' + dailyKopfHtml("Täglich drei Checkouts · für alle gleich · " + heute.split("-").reverse().join(".")) +
      '<div class="karte fb-daily-serie"><div><span class="fb-label">TAGES-SERIE</span><b>' + serie.aktuell + '</b><small>Tage in Folge · Bestwert ' + serie.best + '</small></div>' +
      '<p class="hinweis">Jeden Tag warten drei neue Checkouts auf dich – leicht, mittel und schwer. Eine Aufgabe pro Stufe, aus dem Datum erzeugt. Eine verpasste Aufgabe ist nicht schlimm: Die Serie startet dann neu.</p></div>' +
      '<div class="fb-daily-liste">' + karten + '</div>' +
      '<p class="legende-klein">Gelöst zählt, sobald der letzte Dart ein Doppel ist und der Rest genau null ergibt.</p></section>';
  }

  function dailySlotsHtml(st, darts) {
    let html = "";
    for (let i = 0; i < st.maxDarts; i++) {
      const d = darts[i];
      const chip = d ? '<span class="wurf-chip' + (d.daneben ? " daneben" : "") + '">' + esc(L.dartLabel(d)) + '<small>' + L.dartWert(d) + '</small></span>' : '<span class="wurf-chip leer">–</span>';
      html += '<span class="wurf-fach"><small>Dart ' + (i + 1) + "</small>" + chip + "</span>";
    }
    const summe = darts.reduce(function (a, d) { return a + L.dartWert(d); }, 0);
    return '<div class="wurf-slots">' + html + (darts.length ? '<span class="wurf-summe">= ' + summe + '</span>' : "") + '</div>';
  }

  function dailyPadHtml(st, d, gesperrt) {
    const mult = d.mult || 1;
    const dis = gesperrt ? " disabled" : "";
    let zahlen = "";
    for (let n = 1; n <= 20; n++) {
      const zeile = Math.floor((n - 1) / 4) + 1;
      const spalte = ((n - 1) % 4) + 1;
      zahlen += '<button type="button" class="pad-zahl" style="grid-row:' + zeile + ';grid-column:' + spalte + '" data-aktion="daily-wurf" data-seg="' + n + '" data-mult="' + mult + '"' + dis + '>' + n + '<small>' + (n * mult) + '</small></button>';
    }
    const undo = '<button type="button" class="pad-key pad-undo" data-aktion="daily-undo" aria-label="Letzten Dart zurücknehmen"' + (d.darts.length ? "" : " disabled") + '>' + ICONS.zurueck + '<small>Zurück</small></button>';
    const nullBtn = '<button type="button" class="pad-key pad-sonder-0" data-aktion="daily-wurf" data-seg="0" data-mult="0"' + dis + '>0<small>Daneben</small></button>';
    const b25 = '<button type="button" class="pad-key pad-sonder-25" data-aktion="daily-wurf" data-seg="25" data-mult="1"' + dis + '>25<small>Bull</small></button>';
    const b50 = '<button type="button" class="pad-key pad-sonder-50" data-aktion="daily-wurf" data-seg="25" data-mult="2"' + dis + '>50<small>D-Bull</small></button>';
    const modis = '<div class="pad-modis" style="grid-template-columns:repeat(3,1fr)">' +
      [[1, "Einfach", "×1"], [2, "Doppel", "×2"], [3, "Dreifach", "×3"]].map(function (m) {
        return '<button type="button" class="pad-modus ' + (mult === m[0] ? "aktiv" : "") + '" data-aktion="daily-mult" data-wert="' + m[0] + '" aria-pressed="' + (mult === m[0]) + '"' + dis + '>' + m[1] + '<small>' + m[2] + '</small></button>';
      }).join("") + '</div>';
    return '<div class="pad"><div class="pad-raster">' + undo + nullBtn + b25 + b50 + zahlen + '</div>' + modis + '</div>';
  }

  function dailyAufgabeHtml(auf, d) {
    const st = auf.stufen[d.stufe];
    const darts = d.darts || [];
    const summe = darts.reduce(function (a, x) { return a + L.dartWert(x); }, 0);
    const restJetzt = st.rest - summe;
    const voll = darts.length >= st.maxDarts;
    const training = d.ansicht === "training";
    const fake = { modus: "x01", spieler: [{ name: "Training" }], aktiv: 0, aufnahme: darts, letzteAufnahme: null };
    return '<section class="fb-daily">' + dailyKopfHtml("Aufgabe · " + st.name + " · " + auf.datum.split("-").reverse().join(".")) +
      '<div class="karte fb-daily-aufgabe">' +
        '<div class="fb-daily-rest"><span class="fb-label">REST</span><b>' + st.rest + '</b><small>Checkout in höchstens ' + st.maxDarts + ' Darts · Double-Out</small></div>' +
        (training ? '<div class="fb-daily-board">' + boardSvg(fake) + '</div>' : "") +
        dailySlotsHtml(st, darts) +
        '<p class="fb-daily-stand">Summe ' + summe + ' · Rest ' + (restJetzt >= 0 ? restJetzt : "überworfen") + '</p>' +
        dailyPadHtml(st, d, voll) +
        '<div class="knopfreihe">' +
          '<button type="button" class="knopf gold" data-aktion="daily-abgeben"' + (darts.length ? "" : " disabled") + '>Abgeben</button>' +
          (training ? '<button type="button" class="knopf leise" data-aktion="daily-eingabe">Zur Eingabe</button>' : '<button type="button" class="knopf leise" data-aktion="daily-training">Im Trainingsmodus werfen</button>') +
        '</div>' +
        '<p class="legende-klein">' + (training ? "Trainingsmodus: Wirf aufs Board und tippe jeden Dart ein. Die Scheibe zeigt deine Darts." : "Tippe deine Darts ein – oder wechsle in den Trainingsmodus mit Scheibe.") + '</p>' +
      '</div></section>';
  }

  function dailyErgebnisHtml(auf, d) {
    const st = auf.stufen[d.stufe];
    const e = d.ergebnis || {};
    const geloest = !!e.geloest;
    const beste = st.loesung;
    const eigene = e.route || [];
    const eigeneText = L.checkoutRouteText(eigene);
    const besteText = L.checkoutRouteText(beste);
    const erklaerung = L.checkoutRouteErklaerung(st.rest, beste);
    const eigeneErklaerung = eigene.length ? L.checkoutRouteErklaerung(st.rest, eigene) : "";
    const idx = L.DAILY_STUFEN.findIndex(function (x) { return x.key === d.stufe; });
    const naechste = L.DAILY_STUFEN[idx + 1];
    return '<section class="fb-daily fb-daily-ergebnis">' + dailyKopfHtml("Ergebnis · " + st.name) +
      '<div class="karte fb-daily-result-karte ' + (geloest ? "gut" : "ueben") + '">' +
        '<span class="fb-label">' + (geloest ? "GELÖST" : "NICHT GELÖST") + '</span>' +
        '<h2>' + (geloest ? "Checkout geschafft" : "Noch nicht getroffen") + '</h2>' +
        '<p class="fb-daily-rest-zeile">Rest <b>' + st.rest + '</b> · höchstens ' + st.maxDarts + ' Darts</p>' +
        (eigene.length ? '<p class="fb-daily-eigene">Deine Darts: <b>' + esc(eigeneText) + '</b>' + (e.grund ? ' · ' + esc(e.grund) : '') + '</p>' : '<p class="fb-daily-eigene">' + esc(e.grund || "Keine Darts eingegeben.") + '</p>') +
        '<div class="fb-daily-route"><span class="fb-label">BESTE ROUTE</span><b>' + esc(besteText) + '</b><p>' + esc(erklaerung) + '</p></div>' +
        (geloest && eigeneText !== besteText ? '<div class="fb-daily-route deine"><span class="fb-label">DEINE ROUTE</span><b>' + esc(eigeneText) + '</b><p>' + esc(eigeneErklaerung) + '</p></div>' : '') +
        '<div class="knopfreihe">' +
          '<button type="button" class="knopf gold" data-aktion="daily-nochmal">Nochmal</button>' +
          (naechste ? '<button type="button" class="knopf" data-aktion="daily-weiter">Weiter zu ' + esc(naechste.name) + '</button>' : '') +
          '<button type="button" class="knopf leise" data-aktion="daily-zurueck">Zur Übersicht</button>' +
        '</div>' +
      '</div></section>';
  }

  function wochenligaHtml() {
    const tab = L.wochenligaTabelle(S.daten, { woche: L.isoWoche(new Date()) });
    const name = L.wochenligaSpieler(S.daten);
    const detail = L.wochenligaPunkteDetail(S.daten.aktivitaet, name, tab.woche);
    const leiter = L.WOCHENLIGA_STUFEN.map(function (s, i) {
      return '<span class="fb-liga-stufe ' + (s.key === tab.stufe ? "aktiv" : "") + '"><b>' + (i + 1) + '</b>' + esc(s.name) + '</span>';
    }).join("");
    const zeilen = tab.rows.map(function (r) {
      const zone = tab.aufstieg != null && r.punkte >= tab.aufstieg ? '<span class="fb-liga-zone auf">Aufstieg</span>' : (tab.abstieg != null && r.punkte < tab.abstieg ? '<span class="fb-liga-zone ab">Abstieg</span>' : "");
      return '<tr class="' + (r.ich ? "ich" : "") + '"><td class="platz">' + r.platz + '</td><td>' + esc(r.name) + (r.ich ? ' <span class="du-tag">Du</span>' : r.bot ? ' <span class="bot-tag">Bot</span>' : ' <span class="fb-liga-freund">Freund</span>') + '</td><td><b>' + r.punkte + '</b></td><td>' + zone + '</td></tr>';
    }).join("");
    const zielText = tab.aufstieg != null ? "Aufstieg ab " + tab.aufstieg + " Punkten" : "Elite: höchste Stufe";
    const abstiegText = tab.abstieg != null ? "Abstieg unter " + tab.abstieg + " Punkten" : "Kein Abstieg";
    return '<div class="fb-liga-modal"><p class="ueber">Wochenliga · ' + esc(tab.woche) + '</p><h2>' + esc(tab.stufeName) + ' · Platz ' + tab.eigene.platz + '</h2>' +
      '<div class="fb-liga-leiter">' + leiter + '</div>' +
      '<p class="hinweis">' + (name === "Du" ? "Du hast" : esc(name) + ' hat') + ' diese Woche <b>' + detail.gesamt + ' Punkte</b> gesammelt: ' + detail.legs + ' Legs × 10, ' + detail.trainingsDarts + ' Trainingsdarts × 1, ' + detail.aufgaben + ' Aufgaben × 25, ' + detail.genau180 + ' 180er × 15.</p>' +
      '<p class="fb-liga-regeln">' + esc(zielText) + ' · ' + esc(abstiegText) + '. Am Wochenende (Sonntag) werden Auf- und Abstieg gebucht.</p>' +
      '<div class="stat-rahmen"><table class="statistik liga-tabelle fb-liga-tabelle"><thead><tr><th>#</th><th>Spieler</th><th>Punkte</th><th>Zone</th></tr></thead><tbody>' + zeilen + '</tbody></table></div>' +
      '<p class="legende-klein">' + (tab.freunde ? "Freunde aus deinen Online-Ligen sind dabei." : "Keine Freunde aus der Online-Liga für diese Woche – du spielst gegen Bots auf deiner Stufe.") + ' Alles lokal gespeichert und über den Online-Raum synchronisiert.</p>' +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="modal-zu">Schließen</button></div></div>';
  }

  function motivationKarteHtml() {
    const tz = L.normalisiereTagesziel(S.daten.tagesziel);
    const name = aktiverSpielerName();
    const heute = heuteDatum();
    const fortschritt = L.tageszielFortschritt(S.daten, name, heute);
    const streak = L.streakBerechnen(S.daten.aktivitaet, name, heute);
    const namen = (S.daten.namen || []).slice();
    if (name && namen.indexOf(name) < 0) namen.push(name);
    const spielerOpts = (namen.length ? namen : ["Du"]).map(function (n) {
      return '<option value="' + esc(n) + '"' + (n === name ? " selected" : "") + '>' + esc(n) + '</option>';
    }).join("");
    const artOpts = L.TAGESZIEL_ARTEN.map(function (a) {
      return '<option value="' + a.key + '"' + (a.key === tz.art ? " selected" : "") + '>' + esc(a.name) + '</option>';
    }).join("");
    return '<div class="karte fb-motivation"><span class="fb-label">Serie, Tagesziel &amp; Wochenliga</span><h2>Dein Tagesfortschritt</h2>' +
      '<p class="hinweis">Serie: ' + streak.aktuell + ' Tage in Folge (Bestwert ' + streak.best + ').</p>' +
      '<div class="fb-tagesziel-form">' +
        '<label class="feld"><span class="fb-label">Spieler</span><select id="tageszielSpieler" class="eingabe">' + spielerOpts + '</select></label>' +
        '<label class="feld"><span class="fb-label">Ziel-Art</span><select id="tageszielArt" class="eingabe">' + artOpts + '</select></label>' +
        '<label class="feld"><span class="fb-label">Ziel</span><input id="tageszielZiel" aria-label="Tagesziel in Spielen" class="eingabe" type="number" min="1" max="999" inputmode="numeric" value="' + tz.ziel + '"></label>' +
        '<button type="button" class="knopf gold" data-aktion="tagesziel-speichern">Speichern</button>' +
      '</div>' +
      '<div class="fb-tagesziel-quick">' + [["darts", 60, "60 Darts"], ["legs", 1, "1 Leg"], ["lektionen", 1, "1 Lektion"], ["aufgaben", 1, "1 Aufgabe"]].map(function (q) {
        return '<button type="button" class="knopf leise klein" data-aktion="tagesziel-quick" data-art="' + q[0] + '" data-ziel="' + q[1] + '">' + q[2] + '</button>';
      }).join("") + '</div>' +
      '<div class="fb-tagesziel-stand"><span>Heute: <b>' + fortschritt.text + '</b> (' + fortschritt.prozent + ' %)</span><div class="fb-balken"><i style="width:' + fortschritt.prozent + '%"></i></div></div>' +
      '<div class="knopfreihe"><button type="button" class="knopf" data-aktion="wochenliga-oeffnen">Wochenliga ansehen</button></div></div>';
  }

  const WRAPPED_UI = {
    de: {
      kopf: "FLIGHTBULL JAHRESRÜCKBLICK",
      folie: "FOLIE",
      zu: "Jahresrückblick schließen",
      sprache: "Sprache des Rückblicks",
      zurueck: "ZURÜCK",
      weiter: "WEITER",
      teilen: "ALS BILD TEILEN",
      teilenTitel: "FlightBull Jahresrückblick ",
      bildFehler: "Bild konnte nicht erstellt werden.",
      alsBild: "Als Bild teilen",
      ober: "Jahresrückblick ",
      hinweis: "Bild speichern oder direkt mit anderen teilen.",
      speichern: "Bild speichern",
      schliessen: "Schließen",
      alt: "FlightBull Jahresrückblick ",
      keinSpiel: "Noch keine Spiele in ",
      keinSpielEnde: " – der Rückblick kommt mit dem ersten Spiel.",
      zeile: function (r) { return fmtZahl(r.spiele, 0) + " Spiele · " + fmtZahl(r.darts, 0) + " Darts · " + fmtZahl(r.genau180, 0) + " 180er"; }
    },
    en: {
      kopf: "FLIGHTBULL WRAPPED",
      folie: "SLIDE",
      zu: "Close wrapped",
      sprache: "Wrapped language",
      zurueck: "BACK",
      weiter: "NEXT",
      teilen: "SHARE AS IMAGE",
      teilenTitel: "FlightBull Wrapped ",
      bildFehler: "Could not create the image.",
      alsBild: "Share as image",
      ober: "Wrapped ",
      hinweis: "Save the image or share it directly.",
      speichern: "Save image",
      schliessen: "Close",
      alt: "FlightBull Wrapped ",
      keinSpiel: "No games yet in ",
      keinSpielEnde: " – your wrapped starts with the first game.",
      zeile: function (r) { return fmtZahl(r.spiele, 0) + " games · " + fmtZahl(r.darts, 0) + " darts · " + fmtZahl(r.genau180, 0) + " 180s"; }
    }
  };

  function wrappedSpracheWahl() {
    if (S.wrappedSprache !== "en" && S.wrappedSprache !== "de") {
      let gespeichert = "";
      try { gespeichert = localStorage.getItem("flightbull-wrapped-sprache") || ""; } catch (e) {}
      S.wrappedSprache = gespeichert === "en" ? "en" : "de";
    }
    return S.wrappedSprache;
  }

  function wrappedSpracheSetzen(sp) {
    S.wrappedSprache = sp === "en" ? "en" : "de";
    try { localStorage.setItem("flightbull-wrapped-sprache", S.wrappedSprache); } catch (e) {}
    if (S.wrapped) {
      S.wrapped.folien = L.wrappedFolien(S.wrapped.daten, S.wrappedSprache, wrappedProOpt());
      S.wrapped.index = Math.max(0, Math.min(S.wrapped.folien.length - 1, S.wrapped.index));
      wrappedZeichne();
    }
  }

  function wrappedProOpt() {
    if (!proAktiv()) return { pro: false };
    return { pro: true, vergleich: L.duGegenLittler(S.daten.verlauf || [], aktiverSpielerName()) };
  }

  function wrappedAnzahlSpiele() {
    const jahr = new Date().getFullYear();
    return (S.daten && Array.isArray(S.daten.verlauf) ? S.daten.verlauf : []).filter(function (g) {
      const d = new Date(g.beendet || g.gestartet || 0);
      return !isNaN(d.getTime()) && d.getFullYear() === jahr;
    }).length;
  }

  function wrappedEinstiegHtml() {
    const anzahl = wrappedAnzahlSpiele();
    if (anzahl < 1) return "";
    const jahr = new Date().getFullYear();
    const pro = proAktiv();
    return '<button type="button" class="fb-wrapped-einstieg" data-aktion="wrapped-oeffnen">' +
      '<span class="fb-wrapped-einstieg-text"><span class="fb-label">JAHRESRÜCKBLICK ' + jahr + '</span><strong>Dein Dart-Jahr in Zahlen</strong><small>' + anzahl + (anzahl === 1 ? ' Spiel' : ' Spiele') + ' · ' + (pro ? 'bis zu 12 Folien · Chart und Littler-Vergleich' : 'bis zu 9 Folien') + ' · Deutsch / English · am Ende als Bild teilen</small></span>' +
      '<span class="fb-pfeil" aria-hidden="true">→</span></button>';
  }

  function wrappedKarteHtml() {
    const jahr = new Date().getFullYear();
    const anzahl = wrappedAnzahlSpiele();
    const pro = proAktiv();
    return '<div class="karte fb-wrapped-start"><span class="fb-label">JAHRESRÜCKBLICK ' + jahr + '</span><h2>Dein Dart-Jahr in Zahlen</h2>' +
      '<p class="hinweis">Bis zu 9 große Folien: Legs, Average, Bestleistung, meistgespielter Modus, längste Serie, Lieblings-Doppel, Trefferquote, bester Monat und dein Jahresmotto.' + (pro ? ' Mit Pro sind es bis zu 12 Folien: dazu kommen ein Monats-Chart und der Vergleich „Du gegen Littler“.' : ' Mit Pro kommen ein Monats-Chart und der Vergleich „Du gegen Littler“ dazu.') + ' Am Ende teilst du alles als Bild, auf Deutsch oder Englisch.</p>' +
      (anzahl
        ? '<button type="button" class="knopf gold" data-aktion="wrapped-oeffnen">Jahresrückblick öffnen · ' + anzahl + (anzahl === 1 ? ' Spiel' : ' Spiele') + '</button>'
        : '<p class="legende-klein">Sobald du in diesem Jahr gespielt hast, erscheint hier dein Rückblick.</p>') +
      (!pro ? '<div class="knopfreihe"><button type="button" class="knopf leise" data-aktion="wrapped-pro">Pro: Chart &amp; Littler-Vergleich</button></div>' : '') + '</div>';
  }

  function wrappedOeffnen() {
    const jahr = new Date().getFullYear();
    const sp = wrappedSpracheWahl();
    const r = L.jahresrueckblick(S.daten.verlauf, S.daten.aktivitaet, jahr);
    const folien = L.wrappedFolien(r, sp, wrappedProOpt());
    if (!folien.length) { toast(WRAPPED_UI[sp].keinSpiel + jahr + WRAPPED_UI[sp].keinSpielEnde); return; }
    S.wrapped = { daten: r, folien: folien, index: 0 };
    document.body.classList.add("wrapped-aktiv");
    wrappedZeichne();
  }

  function wrappedSchliessen() {
    S.wrapped = null;
    document.body.classList.remove("wrapped-aktiv");
    const el = $("#wrapped");
    if (el) { el.hidden = true; el.innerHTML = ""; }
  }

  function wrappedZeichne() {
    const el = $("#wrapped");
    const w = S.wrapped;
    if (!el) return;
    if (!w || !w.folien || !w.folien.length) { el.hidden = true; el.innerHTML = ""; return; }
    const sp = wrappedSpracheWahl();
    const T = WRAPPED_UI[sp];
    const i = Math.max(0, Math.min(w.folien.length - 1, w.index));
    w.index = i;
    const f = w.folien[i];
    const letzte = i === w.folien.length - 1;
    const r = w.daten;
    const punkte = w.folien.map(function (x, k) { return '<i class="' + (k === i ? "an" : k < i ? "war" : "") + '"></i>'; }).join("");
    const wertKlasse = "wr-wert" + (f.motto ? " wr-wert-motto" : (String(f.wert).length > 9 ? " wr-wert-lang" : ""));
    el.setAttribute("aria-label", T.kopf);
    el.innerHTML =
      '<div class="wr-kopf"><span class="fb-label">' + esc(T.kopf) + ' <b>' + esc(r.jahr) + '</b></span>' +
        '<div class="wr-rechts">' +
          (proAktiv() ? '' : '<button type="button" class="wr-lang wr-pro-knopf" data-aktion="wrapped-pro" aria-label="FlightBull Pro ansehen">PRO</button>') +
          '<div class="wr-sprache" role="group" aria-label="' + esc(T.sprache) + '">' +
            '<button type="button" class="wr-lang' + (sp === "de" ? " aktiv" : "") + '" data-aktion="wrapped-sprache" data-wert="de" aria-pressed="' + (sp === "de") + '">DE</button>' +
            '<button type="button" class="wr-lang' + (sp === "en" ? " aktiv" : "") + '" data-aktion="wrapped-sprache" data-wert="en" aria-pressed="' + (sp === "en") + '">EN</button>' +
          '</div>' +
          '<button type="button" class="wr-zu" data-aktion="wrapped-zu" aria-label="' + esc(T.zu) + '">×</button>' +
        '</div></div>' +
      '<div class="wr-fortschritt" aria-hidden="true">' + punkte + '</div>' +
      '<div class="wr-folie' + (f.motto ? " wr-rot" : "") + (f.chart || f.vergleich ? " wr-folie-breit" : "") + '" data-folie="' + esc(f.key) + '">' +
        '<span class="wr-nr">' + esc(T.folie) + ' ' + (i + 1) + ' / ' + w.folien.length + '</span>' +
        '<span class="wr-label">' + esc(f.label) + '</span>' +
        (f.chart ? wrappedChartHtml(f.chart) : (f.vergleich ? wrappedVergleichHtml(f.vergleich) :
          '<b class="' + wertKlasse + '">' + esc(f.wert) + '</b>' +
          (f.einheit ? '<span class="wr-einheit">' + esc(f.einheit) + '</span>' : ''))) +
        (f.text ? '<p class="wr-text">' + esc(f.text) + '</p>' : '') +
        (f.motto ? '<p class="wr-motto-sub">' + esc(T.zeile(r)) + '</p>' : '') +
      '</div>' +
      '<div class="wr-leiste">' +
        '<button type="button" class="wr-knopf" data-aktion="wrapped-zurueck"' + (i === 0 ? " disabled" : "") + '>' + esc(T.zurueck) + '</button>' +
        (letzte
          ? '<button type="button" class="wr-knopf wr-teilen" data-aktion="wrapped-teilen">' + esc(T.teilen) + '</button>'
          : '<button type="button" class="wr-knopf wr-weiter" data-aktion="wrapped-vor">' + esc(T.weiter) + '</button>') +
      '</div>';
    el.hidden = false;
  }

  function wrappedChartHtml(monate) {
    const maxAvg = Math.max.apply(null, monate.map(function (m) { return m.average || 0; }).concat([1]));
    return '<div class="wr-chart" role="img" aria-label="Average je Monat">' + monate.map(function (m) {
      const h = m.average == null ? 0 : Math.max(4, Math.round((m.average / maxAvg) * 100));
      return '<div class="wr-chart-spalte"><span class="wr-chart-wert">' + (m.average == null ? "" : fmtZahl(m.average, 0)) + '</span>' +
        '<span class="wr-chart-balken"><i style="height:' + h + '%"></i></span>' +
        '<span class="wr-chart-monat">' + esc(String(m.name || "").slice(0, 3)) + '</span>' +
        '<span class="wr-chart-spiele">' + (m.spiele || 0) + '</span></div>';
    }).join("") + '</div>' +
    '<div class="wr-chart-legende"><span>Balken: Average</span><span>Zahl unten: Spiele</span></div>';
  }

  function wrappedVergleichHtml(werte) {
    return '<div class="wr-vergleich">' + werte.map(function (w) {
      const n = w.key === "rate180" ? 2 : (w.key === "beste" ? 0 : 1);
      function wt(x) { return x == null || !isFinite(Number(x)) ? "–" : fmtZahl(x, n) + (w.einheit || ""); }
      return '<div class="wr-vergleich-zeile"><span class="wr-vergleich-label">' + esc(w.label) + '</span>' +
        '<span class="wr-vergleich-wert du"><small>Du</small><b>' + wt(w.du) + '</b></span>' +
        '<span class="wr-vergleich-wert"><small>Littler</small><b>' + wt(w.littler) + '</b></span></div>';
    }).join("") + '</div>';
  }

  function wrappedWeiter(richtung) {
    if (!S.wrapped) return;
    const n = S.wrapped.folien.length;
    S.wrapped.index = Math.max(0, Math.min(n - 1, S.wrapped.index + (richtung || 1)));
    wrappedZeichne();
  }

  function wrappedSchriftPassend(x, text, maxBreite, groesse, minGroesse, gewicht, schrift) {
    let t = String(text == null ? "" : text);
    let g = groesse;
    while (g > minGroesse) {
      x.font = gewicht + " " + g + "px " + schrift;
      if (x.measureText(t).width <= maxBreite) break;
      g -= 2;
    }
    x.font = gewicht + " " + g + "px " + schrift;
    if (x.measureText(t).width > maxBreite) {
      while (t.length > 1 && x.measureText(t + "…").width > maxBreite) t = t.slice(0, -1);
      t += "…";
    }
    return t;
  }

  function wrappedBildZeichnen() {
    const w = S.wrapped;
    if (!w) return null;
    const r = w.daten;
    const sp = wrappedSpracheWahl();
    const T = WRAPPED_UI[sp];
    const c = document.createElement("canvas");
    c.width = 1080; c.height = 1350;
    const x = c.getContext("2d");
    if (!x) return null;
    const cond = '"Barlow Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    const body = '"Segoe UI", system-ui, -apple-system, Arial, sans-serif';
    const ink = "#F4F5F7", rot = "#E63E4A", grund = "#17181C", leise = "rgba(244,245,247,.66)";
    x.fillStyle = grund; x.fillRect(0, 0, 1080, 1350);
    x.strokeStyle = "rgba(244,245,247,.05)"; x.lineWidth = 2;
    for (let gx = 0; gx <= 1080; gx += 72) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, 1350); x.stroke(); }
    for (let gy = 0; gy <= 1350; gy += 72) { x.beginPath(); x.moveTo(0, gy); x.lineTo(1080, gy); x.stroke(); }
    x.fillStyle = rot; x.fillRect(0, 0, 1080, 16);
    x.textBaseline = "top";
    x.fillStyle = leise; x.font = '700 30px ' + cond;
    x.fillText(T.kopf, 64, 62);
    x.fillStyle = ink; x.font = '800 150px ' + cond;
    x.fillText(String(r.jahr), 60, 96);
    x.fillStyle = leise; x.font = '600 30px ' + body;
    x.fillText(T.zeile(r), 64, 262);
    x.fillStyle = "rgba(244,245,247,.16)"; x.fillRect(64, 316, 952, 2);
    const bildFolien = [];
    w.folien.forEach(function (f) {
      if (f.chart) {
        const mit = f.chart.filter(function (m) { return m.average != null; });
        if (mit.length) {
          const bester = mit.slice().sort(function (a, b) { return b.average - a.average; })[0];
          bildFolien.push({ label: f.label, wert: "Ø " + fmtZahl(bester.average, 1), einheit: "", text: "Stärkster Monat: " + (bester.name || "") + " · " + f.chart.length + " Monate" });
        }
      } else if (f.vergleich) {
        const avg = f.vergleich.filter(function (x) { return x.key === "average"; })[0];
        const co = f.vergleich.filter(function (x) { return x.key === "checkout"; })[0];
        if (avg) bildFolien.push({ label: f.label, wert: (avg.du == null ? "–" : fmtZahl(avg.du, 1)) + " vs " + fmtZahl(avg.littler, 1), einheit: "", text: "Average · Checkout " + (co && co.du != null ? fmtZahl(co.du, 1) + " %" : "–") + " vs " + (co ? fmtZahl(co.littler, 1) + " %" : "–") });
      } else bildFolien.push(f);
    });
    const folien = bildFolien.slice(0, 9);
    const startY = 334;
    const zeilenH = Math.min(112, Math.floor((1310 - startY) / Math.max(1, folien.length)));
    const dicht = folien.length >= 8;
    folien.forEach(function (f, i) {
      const y = startY + i * zeilenH;
      x.fillStyle = rot; x.fillRect(64, y + 8, 6, zeilenH - 24);
      x.fillStyle = leise; x.font = '700 ' + (dicht ? 22 : 24) + 'px ' + cond;
      x.fillText(String(f.label).toUpperCase(), 90, y + 2);
      const wert = String(f.wert) + (f.einheit ? " " + f.einheit : "");
      x.fillStyle = ink;
      const wertY = y + (dicht ? 24 : 32);
      const wertText = wrappedSchriftPassend(x, wert, 950, f.motto ? (dicht ? 38 : 44) : (dicht ? 46 : 54), f.motto ? 26 : 30, "800", cond);
      x.fillText(wertText, 90, wertY);
      if (f.text) {
        x.fillStyle = leise;
        const textY = wertY + (f.motto ? (dicht ? 42 : 48) : (dicht ? 44 : 54));
        const textText = wrappedSchriftPassend(x, f.text, 950, dicht ? 20 : 22, 15, "600", body);
        x.fillText(textText, 90, textY);
      }
    });
    x.fillStyle = leise; x.font = '700 24px ' + cond;
    x.fillText("FLIGHTBULL · DART SCORER", 64, 1302);
    return c;
  }

  async function wrappedTeilen() {
    if (!S.wrapped) return;
    const sp = wrappedSpracheWahl();
    const T = WRAPPED_UI[sp];
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([document.fonts.load('800 100px "Barlow Condensed"'), document.fonts.load('700 30px "Barlow Condensed"')]);
      }
    } catch (e) {}
    const c = wrappedBildZeichnen();
    if (!c) { toast(T.bildFehler); return; }
    const blob = await new Promise(function (res) { try { c.toBlob(res, "image/png"); } catch (e) { res(null); } });
    if (!blob) { toast(T.bildFehler); return; }
    const name = "flightbull-jahresrueckblick-" + S.wrapped.daten.jahr + ".png";
    const titel = T.teilenTitel + S.wrapped.daten.jahr;
    S.letztesBild = { blob: blob, name: name };
    if (await teileBildBlob(blob, name, titel, "")) return;
    let datei = null;
    try { datei = new File([blob], name, { type: "image/png" }); } catch (e) { datei = null; }
    if (datei && navigator.share && navigator.canShare && navigator.canShare({ files: [datei] })) {
      try {
        const geteilt = await Promise.race([
          navigator.share({ files: [datei], title: titel }).then(function () { return true; }, function () { return false; }),
          new Promise(function (res) { setTimeout(function () { res(false); }, 2500); })
        ]);
        if (geteilt) return;
      } catch (e) {}
    }
    const url = URL.createObjectURL(blob);
    modal('<p class="ueber">' + esc(T.ober + S.wrapped.daten.jahr) + '</p><h2>' + esc(T.alsBild) + '</h2>' +
      '<img class="wr-bild-vorschau" src="' + url + '" alt="' + esc(T.alt + S.wrapped.daten.jahr) + '">' +
      '<p class="hinweis">' + esc(T.hinweis) + '</p>' +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="bild-speichern">' + esc(T.speichern) + '</button><button type="button" class="knopf leise" data-aktion="modal-zu">' + esc(T.schliessen) + '</button></div>', true, true);
  }

  /* ---------- Runde 4.15: Saison-Liga für Freunde ---------- */

  function saisonState() {
    if (!S.saison || typeof S.saison !== "object") S.saison = { ansicht: "liste", detailId: null, form: null, partieId: null };
    if (!S.saison.ansicht) S.saison.ansicht = "liste";
    return S.saison;
  }

  function saisonListe() {
    return S.daten && Array.isArray(S.daten.saisons) ? S.daten.saisons : [];
  }

  function saisonFinden(id) {
    return saisonListe().find(function (s) { return s && s.id === id; }) || null;
  }

  function saisonHeuteIso() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function saisonDatumText(iso, kurz) {
    const s = String(iso || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
    const p = s.split("-");
    return kurz ? (p[2] + "." + p[1] + ".") : (p[2] + "." + p[1] + "." + p[0]);
  }

  function saisonZeitraumText(s) {
    const a = saisonDatumText(s && s.start, true);
    const b = saisonDatumText(s && s.ende);
    if (a && b) return a + " – " + b;
    return b || a || "";
  }

  function saisonModusText(s) {
    return (Number(s && s.startwert) === 301 ? "301" : "501") + (s && s.doubleOut === false ? " · ohne Double-Out" : " · Double-Out");
  }

  function saisonWerteText(v) {
    if (v == null || !isFinite(v)) return "–";
    return fmtZahl(v, 1);
  }

  function saisonFormNeu() {
    const heute = new Date();
    const ende = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() + 89);
    const iso = function (d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
    return { name: "", start: iso(heute), ende: iso(ende), startwert: 501, doubleOut: true, spieler: [], neuerName: "" };
  }

  function saisonOeffnen() {
    S.tab = "spiel";
    S.startAnsicht = "saison";
    S.kategorie = null;
    S.scorerModus = false;
    const st = saisonState();
    if (st.ansicht === "detail" && !saisonFinden(st.detailId)) st.ansicht = "liste";
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function saisonHtml() {
    const st = saisonState();
    if (st.ansicht === "neu") return saisonNeuHtml();
    if (st.ansicht === "detail") {
      const s = saisonFinden(st.detailId);
      if (s) return saisonDetailHtml(s);
      st.ansicht = "liste";
    }
    return saisonListeHtml();
  }

  function saisonListeHtml() {
    const liste = saisonListe();
    const karten = liste.map(function (s) {
      const tab = L.saisonTabelle(s);
      const f = L.saisonFortschritt(s);
      const fuehrung = f.gespielt > 0 && tab.length ? tab[0] : null;
      return '<button type="button" class="fb-saison-liste-karte" data-aktion="saison-detail" data-wert="' + esc(s.id) + '">' +
        '<span class="fb-saison-liste-kopf"><span class="fb-label">Saison</span><span class="fb-saison-chip">' + esc(f.gespielt + " / " + f.gesamt + " Partien") + '</span></span>' +
        '<strong>' + esc(s.name) + '</strong>' +
        '<span class="fb-saison-liste-sub">' + esc(saisonZeitraumText(s) || "Ohne Zeitraum") + ' · ' + esc(saisonModusText(s)) + ' · ' + s.spieler.length + ' Spieler</span>' +
        '<span class="fb-saison-liste-fuss">' +
          '<span><small>' + (f.fertig ? "Meister" : "Tabellenführung") + '</small><b>' + esc(fuehrung ? fuehrung.name : "Noch kein Spiel") + '</b></span>' +
          '<span class="fb-saison-liste-pfeil" aria-hidden="true">Öffnen →</span>' +
        '</span></button>';
    }).join("");
    return '<section class="fb-saison fb-saison-liste">' +
      '<div class="setup-kopf"><button type="button" class="zurueck" data-aktion="saison-zurueck" aria-label="Zurück zur Übersicht">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Für Freunde</p><div class="titel-zeile"><h1>Saison-Liga</h1></div><p class="unter">Tabelle, Spielplan und teilbare Saison-Karte – alles lokal auf diesem Gerät.</p></div></div>' +
      '<p class="fb-saison-hinweis">Alles bleibt lokal: kein Online-Abgleich, keine Konten. Jede Saison liegt nur in deinen Daten auf diesem Gerät.</p>' +
      '<button type="button" class="knopf gold gross fb-saison-neu" data-aktion="saison-neu">Neue Saison anlegen</button>' +
      (liste.length ? '<div class="fb-saison-liste-wrap">' + karten + '</div>' : '<p class="legende-klein fb-saison-leer">Noch keine Saison. Lege eine an mit Name, Zeitraum, 2 bis 8 Spielern und Modus 501 oder 301.</p>') +
    '</section>';
  }

  function saisonNeuHtml() {
    const st = saisonState();
    if (!st.form) st.form = saisonFormNeu();
    const f = st.form;
    const namen = Array.isArray(S.daten.namen) ? S.daten.namen : [];
    const chips = namen.map(function (n) {
      const an = f.spieler.indexOf(n) >= 0;
      return '<button type="button" class="chip fb-saison-chip-wahl' + (an ? " aktiv" : "") + '" data-aktion="saison-spieler" data-wert="' + esc(n) + '" aria-pressed="' + (an ? "true" : "false") + '">' + esc(n) + (an ? " ✓" : "") + '</button>';
    }).join("");
    const modus = [501, 301].map(function (w) {
      return '<button type="button" class="seg ' + (Number(f.startwert) === w ? "aktiv" : "") + '" data-aktion="saison-modus" data-wert="' + w + '" aria-pressed="' + (Number(f.startwert) === w ? "true" : "false") + '">' + w + '</button>';
    }).join("");
    const genug = f.spieler.length >= 2 && f.spieler.length <= 8;
    return '<section class="fb-saison fb-saison-neu-seite">' +
      '<div class="setup-kopf"><button type="button" class="zurueck" data-aktion="saison-form-abbruch" aria-label="Zurück zur Saison-Liste">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Saison-Liga</p><div class="titel-zeile"><h1>Neue Saison</h1></div><p class="unter">Name, Zeitraum, Spieler und Modus festlegen.</p></div></div>' +
      '<div class="karte fb-saison-form">' +
        '<label class="feld"><span class="fb-label">Name der Saison</span><input id="saisonName" class="eingabe" type="text" maxlength="40" autocomplete="off" placeholder="z. B. Winterliga 2027" value="' + esc(f.name) + '"></label>' +
        '<div class="fb-saison-form-zeile">' +
          '<label class="feld"><span class="fb-label">Start</span><input id="saisonStart" class="eingabe" type="date" value="' + esc(f.start) + '"></label>' +
          '<label class="feld"><span class="fb-label">Ende</span><input id="saisonEnde" class="eingabe" type="date" value="' + esc(f.ende) + '"></label>' +
        '</div>' +
        '<div class="optionen-zeile"><span class="label">Modus</span><div class="segmente fb-saison-seg">' + modus + '</div></div>' +
        '<div class="optionen-zeile"><span class="label">Double-Out</span>' + schalterHtml(f.doubleOut, "saison-doubleout", { label: "Double-Out" }) + '</div>' +
        '<div class="fb-saison-spieler-kopf"><span class="fb-label">Spieler (2 bis 8)</span><span class="fb-saison-zaehler">' + f.spieler.length + ' / 8</span></div>' +
        '<div class="fb-saison-chips">' + (chips || '<span class="legende-klein">Noch keine Namen gespeichert. Tippe unten einen Namen ein.</span>') + '</div>' +
        '<div class="fb-saison-name-zeile"><input id="saisonNeuerSpieler" class="eingabe" type="text" maxlength="18" autocomplete="off" placeholder="Neuer Name" value="' + esc(f.neuerName || "") + '" aria-label="Neuer Spielername"><button type="button" class="knopf fb-saison-btn" data-aktion="saison-name-add">Hinzufügen</button></div>' +
      '</div>' +
      '<button type="button" class="knopf gold gross" data-aktion="saison-anlegen">Saison anlegen</button>' +
      '<p class="legende-klein fb-saison-form-hinweis">' + (genug ? "Spielplan als einfache Runde: Jeder spielt einmal gegen jeden." : "Wähle mindestens 2 und höchstens 8 Spieler.") + '</p>' +
    '</section>';
  }

  function saisonDetailHtml(s) {
    const tab = L.saisonTabelle(s);
    const f = L.saisonFortschritt(s);
    const heute = saisonHeuteIso();
    const vorbei = s.ende && s.ende < heute;
    const fuehrung = f.gespielt > 0 && tab.length ? tab[0] : null;
    const zeilen = tab.map(function (r) {
      return '<tr' + (r.platz === 1 && f.gespielt > 0 ? ' class="fb-saison-erster"' : "") + '>' +
        '<td class="fb-sz-platz">' + r.platz + '</td>' +
        '<td class="fb-sz-name">' + esc(r.name) + '</td>' +
        '<td>' + r.spiele + '</td>' +
        '<td>' + r.siege + '</td>' +
        '<td class="fb-sz-legs">' + r.legsGewonnen + ':' + r.legsVerloren + '</td>' +
        '<td class="fb-sz-schnitt">' + (r.schnitt == null ? "–" : saisonWerteText(r.schnitt)) + '</td>' +
        '<td>' + (r.legDifferenz > 0 ? "+" : "") + r.legDifferenz + '</td>' +
        '<td class="fb-sz-pkt">' + r.punkte + '</td>' +
      '</tr>';
    }).join("");
    const runden = {};
    (s.partien || []).forEach(function (p) { (runden[p.runde] = runden[p.runde] || []).push(p); });
    let spielplan = "";
    Object.keys(runden).sort(function (a, b) { return Number(a) - Number(b); }).forEach(function (r) {
      spielplan += '<div class="fb-saison-runde"><p class="fb-saison-runden-label">Spieltag ' + esc(r) + '</p>';
      runden[r].forEach(function (p) {
        const e = p.ergebnis;
        let mitte, aktionen;
        if (e) {
          const siegerHeim = e.legsHeim > e.legsGast;
          const siegerGast = e.legsGast > e.legsHeim;
          const avg = (e.schnittHeim != null || e.schnittGast != null)
            ? " · Ø " + (e.schnittHeim == null ? "–" : saisonWerteText(e.schnittHeim)) + " : " + (e.schnittGast == null ? "–" : saisonWerteText(e.schnittGast))
            : "";
          mitte = '<span class="fb-saison-paar"><span class="fb-saison-name' + (siegerHeim ? " fb-saison-sieger" : "") + '">' + esc(p.heim) + '</span>' +
            '<span class="fb-saison-ergebnis">' + e.legsHeim + ' : ' + e.legsGast + '</span>' +
            '<span class="fb-saison-name' + (siegerGast ? " fb-saison-sieger" : "") + '">' + esc(p.gast) + '</span></span>' +
            '<span class="fb-saison-quelle">' + (e.quelle === "leg" ? "Aus gespieltem Leg" : "Eingetragen") + avg + '</span>';
          aktionen = '<button type="button" class="knopf leise klein fb-saison-btn" data-aktion="saison-eintragen" data-wert="' + esc(p.id) + '">Ändern</button>' +
            '<button type="button" class="knopf leise klein fb-saison-btn" data-aktion="saison-partie-loeschen" data-wert="' + esc(p.id) + '">Leeren</button>';
        } else {
          mitte = '<span class="fb-saison-paar"><span class="fb-saison-name">' + esc(p.heim) + '</span><span class="fb-saison-vs">vs</span><span class="fb-saison-name">' + esc(p.gast) + '</span></span>';
          aktionen = '<button type="button" class="knopf klein fb-saison-btn fb-saison-btn-gold" data-aktion="saison-eintragen" data-wert="' + esc(p.id) + '">Eintragen</button>' +
            '<button type="button" class="knopf leise klein fb-saison-btn" data-aktion="saison-aus-leg" data-wert="' + esc(p.id) + '">Aus Leg</button>';
        }
        spielplan += '<div class="fb-saison-partie' + (e ? " fb-saison-partie-fertig" : "") + '" data-partie="' + esc(p.id) + '">' + mitte + '<div class="fb-saison-partie-aktionen">' + aktionen + '</div></div>';
      });
      spielplan += '</div>';
    });
    let stand = f.gespielt + " von " + f.gesamt + " Partien gespielt";
    if (f.fertig) stand = "Saison gespielt · Meister: " + (fuehrung ? fuehrung.name : "–");
    else if (vorbei) stand += " · Zeitraum vorbei, noch " + f.offen + " offen";
    else if (f.offen) stand += " · noch " + f.offen + " offen";
    return '<section class="fb-saison fb-saison-detail">' +
      '<div class="setup-kopf"><button type="button" class="zurueck" data-aktion="saison-zurueck" aria-label="Zurück zur Saison-Liste">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Saison-Liga</p><div class="titel-zeile"><h1>' + esc(s.name) + '</h1></div>' +
      '<p class="unter">' + esc(saisonZeitraumText(s) || "Ohne Zeitraum") + ' · ' + esc(saisonModusText(s)) + ' · ' + s.spieler.length + ' Spieler</p></div></div>' +
      '<div class="fb-saison-stand"><span class="fb-saison-stand-punkt" aria-hidden="true"></span><span>' + esc(stand) + '</span></div>' +
      (fuehrung ? '<div class="fb-saison-meister"><span class="fb-label">' + (f.fertig ? "Meister" : "Tabellenführung") + '</span>' +
        '<strong>' + esc(fuehrung.name) + '</strong>' +
        '<span class="fb-saison-meister-zahlen">' + fuehrung.punkte + ' Punkte · ' + (fuehrung.legDifferenz > 0 ? "+" : "") + fuehrung.legDifferenz + ' Legs · Ø ' + saisonWerteText(fuehrung.schnitt) + '</span></div>' : "") +
      '<div class="karte fb-saison-tabelle-karte"><h2>Tabelle</h2>' +
        '<div class="fb-saison-tabelle-rahmen"><table class="fb-saison-tabelle" aria-label="Tabelle ' + esc(s.name) + '">' +
          '<thead><tr><th class="fb-sz-platz">Pl.</th><th class="fb-sz-name">Spieler</th><th>Sp.</th><th>S</th><th class="fb-sz-legs">Legs</th><th class="fb-sz-schnitt">Ø</th><th>Diff.</th><th class="fb-sz-pkt">Pkt.</th></tr></thead>' +
          '<tbody>' + zeilen + '</tbody></table></div>' +
        '<p class="legende-klein fb-saison-regeln">3 Punkte pro Sieg, 1 pro Unentschieden. Sortierung: Punkte, dann Leg-Differenz, dann 3-Dart-Schnitt (Ø).</p>' +
      '</div>' +
      '<div class="fb-saison-aktionen">' +
        '<button type="button" class="knopf gold fb-saison-karte-btn" data-aktion="saison-karte" data-wert="' + esc(s.id) + '">Saison-Karte teilen</button>' +
        '<button type="button" class="knopf leise fb-saison-loeschen-btn" data-aktion="saison-loeschen" data-wert="' + esc(s.id) + '">Saison löschen</button>' +
      '</div>' +
      '<div class="karte fb-saison-spielplan-karte"><h2>Spielplan</h2>' + spielplan + '</div>' +
      '<p class="fb-saison-hinweis">Alles bleibt lokal: kein Online-Abgleich, keine Konten. Eine Partie zählt nur, wenn du sie einträgst oder aus einem gespielten Leg übernimmst. Doppelte Einträge fragen vorher nach.</p>' +
    '</section>';
  }

  function saisonZahlAusFeld(id) {
    const el = document.getElementById(id);
    return el ? String(el.value == null ? "" : el.value).trim() : "";
  }

  function saisonSchnittAusFeld(id) {
    const roh = saisonZahlAusFeld(id).replace(",", ".");
    if (!roh) return null;
    const n = Number(roh);
    if (!isFinite(n) || n <= 0 || n > 180) return false;
    return Math.round(n * 100) / 100;
  }

  function saisonNameHinzufuegen() {
    const st = saisonState();
    if (!st.form) return;
    const f = st.form;
    const input = document.querySelector("#saisonNeuerSpieler");
    const roh = input ? input.value : (f.neuerName || "");
    const wert = String(roh || "").trim().replace(/\s+/g, " ").slice(0, 18);
    if (!wert) { toast("Bitte einen Namen eingeben."); return; }
    let name = (S.daten.namen || []).find(function (n) { return n.toLowerCase() === wert.toLowerCase(); });
    if (!name) { name = wert; S.daten.namen.push(name); }
    if (f.spieler.indexOf(name) >= 0) { toast(name + " ist schon ausgewählt."); return; }
    if (f.spieler.length >= 8) { toast("Höchstens 8 Spieler."); return; }
    f.spieler.push(name);
    f.neuerName = "";
    speichern();
    render();
    fokussiere("#saisonNeuerSpieler");
  }

  function saisonEintragenOeffnen(partieId) {
    const st = saisonState();
    const s = saisonFinden(st.detailId);
    if (!s) return;
    const p = (s.partien || []).find(function (x) { return x.id === partieId; });
    if (!p) { toast("Partie nicht gefunden."); return; }
    st.partieId = partieId;
    const e = p.ergebnis || {};
    modal('<p class="ueber">Spieltag ' + esc(p.runde) + '</p><h2>' + esc(p.heim) + ' gegen ' + esc(p.gast) + '</h2>' +
      '<p class="hinweis">Gewonnene Legs eintragen. Der 3-Dart-Schnitt ist optional und zählt nur für die Tabelle.</p>' +
      '<div class="fb-saison-modal-zeile">' +
        '<label class="feld"><span class="fb-label">' + esc(p.heim) + ' · Legs</span><input id="saisonLegsHeim" class="eingabe" type="number" min="0" max="30" step="1" inputmode="numeric" value="' + (e.legsHeim == null ? "" : e.legsHeim) + '"></label>' +
        '<label class="feld"><span class="fb-label">' + esc(p.gast) + ' · Legs</span><input id="saisonLegsGast" class="eingabe" type="number" min="0" max="30" step="1" inputmode="numeric" value="' + (e.legsGast == null ? "" : e.legsGast) + '"></label>' +
      '</div>' +
      '<div class="fb-saison-modal-zeile">' +
        '<label class="feld"><span class="fb-label">Ø ' + esc(p.heim) + ' (optional)</span><input id="saisonSchnittHeim" class="eingabe" type="text" inputmode="decimal" autocomplete="off" placeholder="z. B. 54,3" value="' + (e.schnittHeim == null ? "" : String(e.schnittHeim).replace(".", ",")) + '"></label>' +
        '<label class="feld"><span class="fb-label">Ø ' + esc(p.gast) + ' (optional)</span><input id="saisonSchnittGast" class="eingabe" type="text" inputmode="decimal" autocomplete="off" placeholder="z. B. 48,0" value="' + (e.schnittGast == null ? "" : String(e.schnittGast).replace(".", ",")) + '"></label>' +
      '</div>' +
      '<div class="knopfreihe"><button type="button" class="knopf gold fb-saison-btn" data-aktion="saison-eintrag-speichern">Speichern</button><button type="button" class="knopf leise fb-saison-btn" data-aktion="modal-zu">Abbrechen</button></div>', true);
  }

  function saisonAusLegOeffnen(partieId) {
    const st = saisonState();
    const s = saisonFinden(st.detailId);
    if (!s) return;
    const p = (s.partien || []).find(function (x) { return x.id === partieId; });
    if (!p) { toast("Partie nicht gefunden."); return; }
    st.partieId = partieId;
    const passende = (S.daten.verlauf || []).filter(function (g) {
      if (!L.saisonSpielPasst(s, g)) return false;
      const n = (g.spieler || []).map(function (x) { return x && x.name; });
      return (n[0] === p.heim && n[1] === p.gast) || (n[0] === p.gast && n[1] === p.heim);
    });
    const zeilen = passende.slice(0, 20).map(function (g) {
      const r = L.saisonErgebnisAusSpiel(s, g);
      if (!r) return "";
      const schonIn = L.saisonSpielVerwendet(s, g.id, partieId);
      return '<button type="button" class="fb-saison-leg-zeile" data-aktion="saison-leg-uebernehmen" data-wert="' + esc(p.id) + '" data-spiel="' + esc(g.id || "") + '">' +
        '<span class="fb-saison-leg-kopf"><b>' + esc(r.a) + ' ' + r.aWert.legs + ' : ' + r.bWert.legs + ' ' + esc(r.b) + '</b><small>' + esc(datum(g.beendet || g.gestartet) || "") + '</small></span>' +
        '<span class="fb-saison-leg-sub">Ø ' + saisonWerteText(r.aWert.schnitt) + ' : ' + saisonWerteText(r.bWert.schnitt) + (schonIn ? ' · schon in Partie ' + esc(schonIn.heim + " gegen " + schonIn.gast) : "") + '</span>' +
        '<span class="fb-saison-leg-pfeil" aria-hidden="true">Übernehmen →</span></button>';
    }).join("");
    modal('<p class="ueber">Aus gespieltem Leg</p><h2>' + esc(p.heim) + ' gegen ' + esc(p.gast) + '</h2>' +
      '<p class="hinweis">Nur gespielte 501/301-Spiele von ' + esc(p.heim) + ' gegen ' + esc(p.gast) + ', ohne Bot, passend zu Modus und Double-Out der Saison.</p>' +
      (zeilen ? '<div class="fb-saison-leg-liste">' + zeilen + '</div>' : '<p class="hinweis">Kein passendes gespieltes Leg gefunden. Spiele ' + esc(p.heim) + ' gegen ' + esc(p.gast) + ' als ' + esc(saisonModusText(s)) + ' und übernimm es danach hier.</p>') +
      '<div class="knopfreihe"><button type="button" class="knopf leise fb-saison-btn" data-aktion="modal-zu">Schließen</button></div>', true, true);
  }

  function saisonBildZeichnen(s) {
    const tab = L.saisonTabelle(s);
    const f = L.saisonFortschritt(s);
    const beste = L.saisonBeste(s, tab);
    const c = document.createElement("canvas");
    c.width = 1080; c.height = 1350;
    const x = c.getContext("2d");
    if (!x) return null;
    const cond = '"Barlow Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    const body = '"Segoe UI", system-ui, -apple-system, Arial, sans-serif';
    x.textBaseline = "top";
    x.fillStyle = "#08090a"; x.fillRect(0, 0, 1080, 1350);
    x.strokeStyle = "rgba(255,255,255,0.05)"; x.lineWidth = 2;
    for (let gx = 0; gx <= 1080; gx += 72) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, 1350); x.stroke(); }
    for (let gy = 0; gy <= 1350; gy += 72) { x.beginPath(); x.moveTo(0, gy); x.lineTo(1080, gy); x.stroke(); }
    x.fillStyle = "#e63e4a"; x.fillRect(0, 0, 1080, 16);
    x.fillStyle = "#a8aab0"; x.font = "700 30px " + cond;
    x.fillText("FLIGHTBULL SAISON-LIGA", 64, 56);
    let nameGroesse = 96;
    let nameText = String(s.name);
    x.font = "800 " + nameGroesse + "px " + cond;
    while (nameGroesse > 48 && x.measureText(nameText).width > 952) { nameGroesse -= 6; x.font = "800 " + nameGroesse + "px " + cond; }
    if (x.measureText(nameText).width > 952) nameText = nameText.slice(0, 24) + "…";
    x.fillStyle = "#f4f5f7";
    x.fillText(nameText, 62, 92);
    x.fillStyle = "#a8aab0"; x.font = "600 28px " + body;
    x.fillText(saisonZeitraumText(s) + " · " + saisonModusText(s) + " · " + s.spieler.length + " Spieler", 64, 92 + nameGroesse + 8);
    let y = 92 + nameGroesse + 62;
    const meister = f.gespielt > 0 && tab.length ? tab[0] : null;
    x.fillStyle = "#101113"; x.fillRect(64, y, 952, 128);
    x.fillStyle = "#e63e4a"; x.fillRect(64, y, 8, 128);
    x.fillStyle = "#a8aab0"; x.font = "700 26px " + cond;
    x.fillText(f.fertig ? "MEISTER" : "TABELLENFÜHRUNG", 96, y + 16);
    let mText = meister ? meister.name : "Noch kein Spiel";
    let mGroesse = 64;
    x.font = "800 " + mGroesse + "px " + cond;
    while (mGroesse > 34 && x.measureText(mText).width > 620) { mGroesse -= 4; x.font = "800 " + mGroesse + "px " + cond; }
    if (x.measureText(mText).width > 620) mText = mText.slice(0, 20) + "…";
    x.fillStyle = "#f4f5f7";
    x.fillText(mText, 94, y + 46);
    if (meister) {
      x.fillStyle = "#e63e4a"; x.font = "800 56px " + cond;
      const pktText = meister.punkte + " PTS";
      x.fillText(pktText, 1016 - x.measureText(pktText).width, y + 50);
    }
    y += 160;
    x.fillStyle = "#a8aab0"; x.font = "700 24px " + cond;
    x.fillText("PL", 68, y);
    x.fillText("SPIELER", 136, y);
    x.textAlign = "right";
    x.fillText("SP", 668, y); x.fillText("S", 726, y); x.fillText("LEGS", 830, y); x.fillText("Ø", 906, y); x.fillText("DIFF", 964, y); x.fillText("PKT", 1016, y);
    x.textAlign = "left";
    x.fillStyle = "#26272b"; x.fillRect(64, y + 36, 952, 2);
    y += 50;
    const zeilenH = Math.min(84, Math.floor(470 / Math.max(1, tab.length)));
    tab.forEach(function (r, i) {
      const ry = y + i * zeilenH;
      if (i === 0 && meister) {
        x.fillStyle = "rgba(230,62,74,0.16)"; x.fillRect(64, ry, 952, zeilenH - 6);
        x.fillStyle = "#e63e4a"; x.fillRect(64, ry, 6, zeilenH - 6);
      }
      const mitte = ry + (zeilenH - 6) / 2;
      x.textBaseline = "middle";
      x.fillStyle = i === 0 && meister ? "#f4f5f7" : "#a8aab0"; x.font = "700 34px " + cond;
      x.fillText(String(r.platz), 78, mitte);
      let nText = r.name;
      x.fillStyle = "#f4f5f7"; x.font = "700 " + (tab.length > 6 ? 30 : 34) + "px " + body;
      if (x.measureText(nText).width > 400) {
        while (nText.length > 4 && x.measureText(nText + "…").width > 400) nText = nText.slice(0, -1);
        nText += "…";
      }
      x.fillText(nText, 136, mitte);
      x.font = "700 34px " + cond; x.fillStyle = "#f4f5f7";
      x.textAlign = "right";
      x.fillText(String(r.spiele), 668, mitte);
      x.fillText(String(r.siege), 726, mitte);
      x.fillText(r.legsGewonnen + ":" + r.legsVerloren, 830, mitte);
      x.fillText(r.schnitt == null ? "–" : saisonWerteText(r.schnitt), 906, mitte);
      x.fillText((r.legDifferenz > 0 ? "+" : "") + r.legDifferenz, 964, mitte);
      x.font = "800 38px " + cond;
      x.fillText(String(r.punkte), 1016, mitte);
      x.textAlign = "left"; x.textBaseline = "top";
    });
    y += tab.length * zeilenH + 8;
    x.fillStyle = "#26272b"; x.fillRect(64, y, 952, 2);
    y += 20;
    x.fillStyle = "#a8aab0"; x.font = "700 26px " + cond;
    x.fillText("BESTE ZAHLEN", 64, y);
    y += 40;
    const zahlen = [];
    if (beste.schnitt) zahlen.push(["Bester 3-Dart-Schnitt", saisonWerteText(beste.schnitt.wert), beste.schnitt.name]);
    if (beste.siege) zahlen.push(["Meiste Siege", String(beste.siege.wert), beste.siege.name]);
    if (beste.differenz) zahlen.push(["Beste Leg-Differenz", (beste.differenz.wert > 0 ? "+" : "") + beste.differenz.wert, beste.differenz.name]);
    if (beste.max180) zahlen.push(["Meiste 180er", String(beste.max180.wert), beste.max180.name]);
    if (beste.finish) zahlen.push(["Höchstes Finish", String(beste.finish.wert), beste.finish.name]);
    const kacheln = zahlen.slice(0, 4);
    if (kacheln.length) {
      const bw = Math.floor((952 - (kacheln.length - 1) * 16) / kacheln.length);
      kacheln.forEach(function (z, i) {
        const bx = 64 + i * (bw + 16);
        x.fillStyle = "#101113"; x.fillRect(bx, y, bw, 108);
        x.fillStyle = "#a8aab0"; x.font = "700 20px " + cond;
        let zl = z[0].toUpperCase();
        if (x.measureText(zl).width > bw - 28) zl = zl.slice(0, 18);
        x.fillText(zl, bx + 14, y + 12);
        x.fillStyle = "#f4f5f7"; x.font = "800 46px " + cond;
        x.fillText(z[1], bx + 14, y + 38);
        x.fillStyle = "#a8aab0"; x.font = "600 20px " + body;
        let zn = z[2];
        if (x.measureText(zn).width > bw - 28) {
          while (zn.length > 3 && x.measureText(zn + "…").width > bw - 28) zn = zn.slice(0, -1);
          zn += "…";
        }
        x.fillText(zn, bx + 14, y + 82);
      });
    } else {
      x.fillStyle = "#a8aab0"; x.font = "600 26px " + body;
      x.fillText("Noch keine Partien eingetragen.", 64, y + 8);
    }
    x.fillStyle = "#a8aab0"; x.font = "700 24px " + cond;
    x.fillText("FLIGHTBULL · DART SCORER", 64, 1302);
    x.textAlign = "right";
    x.fillText(f.gespielt + " / " + f.gesamt + " PARTIEN", 1016, 1302);
    x.textAlign = "left";
    return c;
  }

  async function saisonTeilen(id) {
    const s = saisonFinden(id);
    if (!s) { toast("Saison nicht gefunden."); return; }
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([document.fonts.load('800 100px "Barlow Condensed"'), document.fonts.load('700 30px "Barlow Condensed"')]);
      }
    } catch (e) {}
    const c = saisonBildZeichnen(s);
    if (!c) { toast("Bild konnte nicht erstellt werden."); return; }
    const blob = await new Promise(function (res) { try { c.toBlob(res, "image/png"); } catch (e) { res(null); } });
    if (!blob) { toast("Bild konnte nicht erstellt werden."); return; }
    const slug = String(s.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24);
    const name = "flightbull-saison-" + (slug || "karte") + ".png";
    S.letztesBild = { blob: blob, name: name };
    if (await teileBildBlob(blob, name, "FlightBull Saison " + s.name, "")) return;
    let datei = null;
    try { datei = new File([blob], name, { type: "image/png" }); } catch (e) { datei = null; }
    if (datei && navigator.share && navigator.canShare && navigator.canShare({ files: [datei] })) {
      try {
        const geteilt = await Promise.race([
          navigator.share({ files: [datei], title: "FlightBull Saison " + s.name }).then(function () { return true; }, function () { return false; }),
          new Promise(function (res) { setTimeout(function () { res(false); }, 2500); })
        ]);
        if (geteilt) return;
      } catch (e) {}
    }
    const url = URL.createObjectURL(blob);
    modal('<p class="ueber">Saison-Karte</p><h2>' + esc(s.name) + '</h2>' +
      '<img class="wr-bild-vorschau fb-saison-bild-vorschau" src="' + url + '" alt="FlightBull Saison-Karte ' + esc(s.name) + '">' +
      '<p class="hinweis">Saison-Karte als Bild speichern oder direkt mit anderen teilen.</p>' +
      '<div class="knopfreihe"><button type="button" class="knopf gold fb-saison-btn" data-aktion="bild-speichern">Bild speichern</button><button type="button" class="knopf leise fb-saison-btn" data-aktion="modal-zu">Schließen</button></div>', true, true);
  }

  /* ---------- Runde 4.17: K.o.-Turnier für Freunde ---------- */

  function pokalState() {
    if (!S.pokal || typeof S.pokal !== "object") S.pokal = { ansicht: "liste", detailId: null, form: null, frageOffen: false };
    if (!S.pokal.ansicht) S.pokal.ansicht = "liste";
    if (typeof S.pokal.frageOffen !== "boolean") S.pokal.frageOffen = false;
    return S.pokal;
  }

  function pokalListe() {
    return S.daten && Array.isArray(S.daten.pokale) ? S.daten.pokale : [];
  }

  function pokalFinden(id) {
    return pokalListe().find(function (p) { return p && p.id === id; }) || null;
  }

  function pokalFormNeu() {
    return { name: "", groesse: 4, bestOf: 1, teilnehmer: [], neuerName: "" };
  }

  function pokalOeffnen() {
    S.tab = "spiel";
    S.startAnsicht = "pokal";
    S.kategorie = null;
    S.scorerModus = false;
    const st = pokalState();
    if (st.ansicht === "detail" && !pokalFinden(st.detailId)) st.ansicht = "liste";
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
    const p = st.ansicht === "detail" ? pokalFinden(st.detailId) : null;
    if (p && L.pokalOffeneBots(p).length) pokalBotsSpielen(p.id);
  }

  function pokalHtml() {
    const st = pokalState();
    if (st.ansicht === "neu") return pokalNeuHtml();
    if (st.ansicht === "detail") {
      const p = pokalFinden(st.detailId);
      if (p) return pokalDetailHtml(p);
      st.ansicht = "liste";
    }
    return pokalListeHtml();
  }

  function pokalListeHtml() {
    const liste = pokalListe();
    const karten = liste.slice().reverse().map(function (p) {
      const f = L.pokalFortschritt(p);
      const chip = p.fertig ? (p.gespeichert ? "Beendet" : "Nicht gespeichert") : (f.gespielt + " / " + f.gesamt + " Partien");
      const fussLabel = p.fertig ? "Sieger" : "Stand";
      const fussName = p.fertig && p.sieger ? p.sieger : (f.rundeText || "Auslosung");
      const menschen = p.teilnehmer.filter(function (t) { return !t.bot; }).length;
      return '<button type="button" class="fb-saison-liste-karte fb-pokal-liste-karte" data-aktion="pokal-detail" data-wert="' + esc(p.id) + '">' +
        '<span class="fb-saison-liste-kopf"><span class="fb-label">K.o.-Turnier</span><span class="fb-saison-chip">' + esc(chip) + '</span></span>' +
        '<strong>' + esc(p.name) + '</strong>' +
        '<span class="fb-saison-liste-sub">' + p.groesse + ' Teilnehmer · Best of ' + p.bestOf + ' · 501 · Double-Out · ' + menschen + (menschen === 1 ? ' Mensch' : ' Menschen') + ' &amp; Bots</span>' +
        '<span class="fb-saison-liste-fuss"><span><small>' + fussLabel + '</small><b>' + esc(fussName) + '</b></span><span class="fb-saison-liste-pfeil" aria-hidden="true">Öffnen →</span></span></button>';
    }).join("");
    return '<section class="fb-saison fb-pokal fb-pokal-liste">' +
      '<div class="setup-kopf"><button type="button" class="zurueck" data-aktion="pokal-zurueck" aria-label="Zurück zur Übersicht">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Für Freunde</p><div class="titel-zeile"><h1>K.o.-Turnier</h1></div><p class="unter">4 oder 8 Teilnehmer, Bracket bis zum Finale und eine teilbare Turnier-Karte – alles lokal auf diesem Gerät.</p></div></div>' +
      '<p class="fb-saison-hinweis">Alles bleibt lokal: keine Konten, keine Online-Turniere, kein Wett- oder Coin-Feature. Turniere liegen nur in deinen Daten auf diesem Gerät.</p>' +
      '<button type="button" class="knopf gold gross fb-saison-neu" data-aktion="pokal-neu">Neues Turnier auslosen</button>' +
      (liste.length ? '<div class="fb-saison-liste-wrap">' + karten + '</div>' : '<p class="legende-klein fb-saison-leer">Noch kein K.o.-Turnier. Lege eines an mit 4 oder 8 Teilnehmern – Menschen und Bots gemischt – und Best of 1, 3 oder 5 Legs.</p>') +
    '</section>';
  }

  function pokalNeuHtml() {
    const st = pokalState();
    if (!st.form) st.form = pokalFormNeu();
    const f = st.form;
    const namen = Array.isArray(S.daten.namen) ? S.daten.namen : [];
    const gewaehlt = Array.isArray(f.teilnehmer) ? f.teilnehmer : [];
    const groesse = Number(f.groesse) === 8 ? 8 : 4;
    const bestOf = [1, 3, 5].indexOf(Number(f.bestOf)) >= 0 ? Number(f.bestOf) : 1;
    const voll = gewaehlt.length >= groesse;
    const ausgewaehlt = gewaehlt.map(function (n) {
      const info = L.botInfo(n);
      return '<button type="button" class="chip fb-saison-chip-wahl aktiv fb-pokal-weg" data-aktion="pokal-teilnehmer-weg" data-wert="' + esc(n) + '" aria-label="' + esc(n) + ' entfernen">' +
        '<span>' + esc(n) + '</span>' + (info ? '<span class="fb-pokal-chip-bot">Bot</span>' : "") + '<span aria-hidden="true">✕</span></button>';
    }).join("");
    const chips = namen.filter(function (n) { return gewaehlt.indexOf(n) < 0; }).map(function (n) {
      return '<button type="button" class="chip fb-saison-chip-wahl" data-aktion="pokal-teilnehmer" data-wert="' + esc(n) + '"' + (voll ? " disabled" : "") + '>' + esc(n) + '</button>';
    }).join("");
    const groessen = [4, 8].map(function (w) {
      return '<button type="button" class="seg ' + (groesse === w ? "aktiv" : "") + '" data-aktion="pokal-groesse" data-wert="' + w + '" aria-pressed="' + (groesse === w ? "true" : "false") + '">' + w + ' Spieler</button>';
    }).join("");
    const bestOfs = [1, 3, 5].map(function (w) {
      return '<button type="button" class="seg ' + (bestOf === w ? "aktiv" : "") + '" data-aktion="pokal-bestof" data-wert="' + w + '" aria-pressed="' + (bestOf === w ? "true" : "false") + '">Best of ' + w + '</button>';
    }).join("");
    const menschen = gewaehlt.filter(function (n) { return !L.botInfo(n); }).length;
    const bots = gewaehlt.length - menschen;
    let hinweis;
    if (gewaehlt.length < groesse) hinweis = "Noch " + (groesse - gewaehlt.length) + " Teilnehmer wählen (gespeicherte Namen, neuer Name oder Bot hinzufügen).";
    else if (!menschen) hinweis = "Mindestens ein Mensch muss mitspielen – tausche einen Bot gegen einen Namen.";
    else hinweis = "Bereit: " + menschen + (menschen === 1 ? " Mensch" : " Menschen") + " und " + bots + (bots === 1 ? " Bot" : " Bots") + ". Die Auslosung mischt alle Teilnehmer zufällig.";
    return '<section class="fb-saison fb-pokal fb-pokal-neu-seite">' +
      '<div class="setup-kopf"><button type="button" class="zurueck" data-aktion="pokal-form-abbruch" aria-label="Zurück zur Turnier-Liste">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">K.o.-Turnier</p><div class="titel-zeile"><h1>Neues Turnier</h1></div><p class="unter">Name, Teilnehmerzahl, Best of und Teilnehmer festlegen. Danach wird ausgelost.</p></div></div>' +
      '<div class="karte fb-saison-form fb-pokal-form">' +
        '<label class="feld"><span class="fb-label">Name des Turniers</span><input id="pokalName" class="eingabe" type="text" maxlength="40" autocomplete="off" placeholder="z. B. Freitags-Cup" value="' + esc(f.name || "") + '"></label>' +
        '<div class="fb-pokal-block"><span class="label">Teilnehmer</span><div class="segmente fb-saison-seg fb-pokal-seg-voll fb-pokal-seg-zwei" role="group" aria-label="Teilnehmerzahl">' + groessen + '</div></div>' +
        '<div class="fb-pokal-block"><span class="label">Best of</span><div class="segmente fb-saison-seg fb-pokal-seg-voll" role="group" aria-label="Best of Legs">' + bestOfs + '</div></div>' +
        '<div class="fb-saison-spieler-kopf"><span class="fb-label">Teilnehmer (' + groesse + ' nötig)</span><span class="fb-saison-zaehler">' + gewaehlt.length + ' / ' + groesse + '</span></div>' +
        (ausgewaehlt ? '<div class="fb-saison-chips fb-pokal-gewaehlt">' + ausgewaehlt + '</div>' : "") +
        '<div class="fb-saison-chips fb-pokal-teilnehmer">' + (chips || '<span class="legende-klein">Noch keine weiteren gespeicherten Namen. Tippe unten einen neuen Namen ein oder füge einen Bot hinzu.</span>') + '</div>' +
        '<div class="fb-saison-name-zeile"><input id="pokalNeuerName" class="eingabe" type="text" maxlength="24" autocomplete="off" placeholder="Neuer Name" value="' + esc(f.neuerName || "") + '" aria-label="Neuer Teilnehmername"><button type="button" class="knopf fb-saison-btn" data-aktion="pokal-name-add">Hinzufügen</button></div>' +
        '<div class="fb-pokal-form-knoepfe"><button type="button" class="knopf fb-saison-btn" data-aktion="pokal-bot-modal"' + (voll ? " disabled" : "") + '>Bot hinzufügen</button></div>' +
      '</div>' +
      '<button type="button" class="knopf gold gross" data-aktion="pokal-anlegen">Auslosen &amp; starten</button>' +
      '<p class="legende-klein fb-saison-form-hinweis fb-pokal-hinweis">' + esc(hinweis) + '</p>' +
      '<p class="fb-saison-hinweis">Best of ' + bestOf + ': ' + Math.ceil(bestOf / 2) + (Math.ceil(bestOf / 2) === 1 ? " Leg" : " Legs") + ' zum Sieg. Jede Paarung wird 501 mit Double-Out gespielt. Paarungen mit einem Menschen spielst du selbst, reine Bot-Paarungen spielt der Bot-Motor im Hintergrund.</p>' +
    '</section>';
  }

  function pokalSpielerZeile(p, name, legs, istSieger, entschieden) {
    const t = name ? L.pokalTeilnehmer(p, name) : null;
    const nameHtml = name
      ? esc(name) + (t && t.bot ? '<span class="fb-pokal-bot-tag">Bot</span>' : "")
      : '<span class="fb-pokal-offen">offen</span>';
    return '<div class="fb-pokal-zeile' + (istSieger ? " fb-pokal-gewinner" : "") + '">' +
      '<span class="fb-pokal-name">' + nameHtml + '</span>' +
      '<span class="fb-pokal-legs" aria-label="Legs">' + (entschieden ? String(legs) : "–") + '</span></div>';
  }

  function pokalPaarHtml(p, m) {
    const ta = L.pokalTeilnehmer(p, m.a), tb = L.pokalTeilnehmer(p, m.b);
    const bereit = L.pokalMatchBereit(m);
    const beideBots = !!(bereit && ta && tb && ta.bot && tb.bot);
    let status;
    if (m.sieger) {
      status = '<div class="fb-pokal-status fb-pokal-fertig"><span>' + (m.ergebnis && m.ergebnis.quelle === "simulation" ? "Bot-Duell simuliert · " : "") + "Sieger: " + esc(m.sieger) + '</span><span class="fb-pokal-weiter">weiter →</span></div>';
    } else if (beideBots) {
      status = '<div class="fb-pokal-status"><span>Bot-Duell</span></div>';
    } else if (bereit) {
      status = '<div class="fb-pokal-status"><span>Best of ' + p.bestOf + ' · 501 · Double-Out</span><button type="button" class="knopf gold fb-pokal-spielen" data-aktion="pokal-spielen" data-wert="' + esc(m.id) + '">Spielen</button></div>';
    } else {
      status = '<div class="fb-pokal-status fb-pokal-wartet"><span>Wartet auf Sieger</span></div>';
    }
    return '<div class="fb-pokal-paar' + (m.sieger ? " fb-pokal-paar-fertig" : "") + '" data-match="' + esc(m.id) + '">' +
      '<div class="fb-pokal-paar-zeilen">' +
        pokalSpielerZeile(p, m.a, m.legsA, !!m.sieger && m.sieger === m.a, !!m.sieger) +
        pokalSpielerZeile(p, m.b, m.legsB, !!m.sieger && m.sieger === m.b, !!m.sieger) +
      '</div>' + status + '</div>';
  }

  function pokalBracketHtml(p) {
    const runden = Number(p.groesse) === 8 ? 3 : 2;
    let out = "";
    for (let r = 0; r < runden; r++) {
      const ms = p.matches.filter(function (m) { return m.runde === r; }).sort(function (a, b) { return a.position - b.position; });
      out += '<section class="fb-pokal-runde" aria-label="' + esc(L.pokalRundenName(p, r)) + '">' +
        '<h2 class="fb-pokal-runde-titel"><span class="fb-pokal-runde-nr">' + esc(L.pokalRundenName(p, r)) + '</span><span class="fb-pokal-runde-anz">' + ms.length + (ms.length === 1 ? " Partie" : " Partien") + '</span></h2>' +
        '<div class="fb-pokal-paare">' + ms.map(function (m) { return pokalPaarHtml(p, m); }).join("") + '</div></section>';
    }
    return out;
  }

  function pokalDetailHtml(p) {
    const f = L.pokalFortschritt(p);
    const beste = L.pokalBeste(p);
    const stand = (p.fertig ? "Beendet" : (f.rundeText ? f.rundeText + " läuft" : "Läuft")) +
      " · " + f.gesamt + " Partien · " + f.gespielt + " entschieden" + (p.fertig ? "" : " · " + f.offen + " offen · lokal gespeichert") +
      (p.fertig && !p.gespeichert ? " · noch nicht gespeichert" : "");
    const kacheln = [];
    if (beste.schnitt) kacheln.push(["Bester Schnitt", fmtZahl(beste.schnitt.wert, 1), beste.schnitt.name]);
    if (beste.max180) kacheln.push(["Meiste 180er", String(beste.max180.wert), beste.max180.name]);
    if (beste.finish) kacheln.push(["Höchstes Finish", String(beste.finish.wert), beste.finish.name]);
    if (beste.legs) kacheln.push(["Meiste Legs", String(beste.legs.wert), beste.legs.name]);
    return '<section class="fb-saison fb-pokal fb-pokal-detail">' +
      '<div class="setup-kopf"><button type="button" class="zurueck" data-aktion="pokal-zurueck" aria-label="Zurück zur Turnier-Liste">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">K.o.-Turnier</p><div class="titel-zeile"><h1>' + esc(p.name) + '</h1></div>' +
      '<p class="unter">' + p.groesse + ' Teilnehmer · Best of ' + p.bestOf + ' · 501 · Double-Out · lokal</p></div></div>' +
      '<div class="fb-saison-stand"><span class="fb-saison-stand-punkt" aria-hidden="true"></span><span>' + esc(stand) + '</span></div>' +
      (p.fertig && p.sieger ? '<div class="fb-saison-meister fb-pokal-sieger"><span class="fb-label">Turniersieger</span>' +
        '<strong>' + esc(p.sieger) + '</strong>' +
        '<span class="fb-saison-meister-zahlen">Best of ' + p.bestOf + ' · ' + p.groesse + ' Teilnehmer · 501 · Double-Out</span></div>' : "") +
      (p.fertig && !p.gespeichert ? '<div class="fb-pokal-fragebox" role="alert"><p><b>Turnier beendet – noch nicht gespeichert.</b> Soll es in deinen Daten bleiben?</p>' +
        '<div class="fb-pokal-frage-knoepfe"><button type="button" class="knopf gold fb-saison-btn" data-aktion="pokal-speichern" data-wert="' + esc(p.id) + '">Turnier speichern</button>' +
        '<button type="button" class="knopf leise fb-saison-btn" data-aktion="pokal-verwerfen" data-wert="' + esc(p.id) + '">Nicht speichern</button></div></div>' : "") +
      '<div class="karte fb-pokal-bracket"><h2>Bracket</h2>' +
        '<p class="legende-klein fb-pokal-bracket-hinweis">Sieger rücken automatisch weiter. Tippe bei einer Paarung mit Mensch auf „Spielen“ – die Legs zählen direkt fürs Turnier.</p>' +
        pokalBracketHtml(p) +
      '</div>' +
      (kacheln.length ? '<div class="karte fb-pokal-beste-karte"><h2>Beste Zahlen</h2><div class="fb-pokal-beste">' +
        kacheln.map(function (k) {
          return '<div class="fb-pokal-beste-kachel"><small>' + esc(k[0]) + '</small><b>' + esc(k[1]) + '</b><span>' + esc(k[2]) + '</span></div>';
        }).join("") + '</div></div>' : "") +
      '<div class="fb-saison-aktionen fb-pokal-aktionen">' +
        (p.fertig ? '<button type="button" class="knopf gold fb-saison-karte-btn" data-aktion="pokal-karte" data-wert="' + esc(p.id) + '">Turnier-Karte teilen</button>' : "") +
        '<button type="button" class="knopf leise fb-saison-loeschen-btn" data-aktion="pokal-loeschen" data-wert="' + esc(p.id) + '">Turnier löschen</button>' +
      '</div>' +
      '<p class="fb-saison-hinweis">Alles lokal: kein Online-Abgleich, keine Konten, kein Wett-/Coin-Feature. Turnier-Karte als PNG teilen oder speichern – im vorhandenen Teilen-Muster.</p>' +
    '</section>';
  }

  function pokalNameHinzufuegen() {
    const st = pokalState();
    if (!st.form) return;
    const f = st.form;
    const input = document.querySelector("#pokalNeuerName");
    const roh = input ? input.value : (f.neuerName || "");
    const wert = String(roh || "").trim().replace(/\s+/g, " ").slice(0, 24);
    if (!wert) { toast("Bitte einen Namen eingeben."); return; }
    if (L.botInfo(wert)) { toast("„" + wert + "“ ist ein Bot – nutze „Bot hinzufügen“."); return; }
    let name = (S.daten.namen || []).find(function (n) { return n.toLowerCase() === wert.toLowerCase(); });
    const groesse = Number(f.groesse) === 8 ? 8 : 4;
    if (f.teilnehmer.indexOf(name || wert) >= 0) { toast((name || wert) + " ist schon dabei."); return; }
    if (f.teilnehmer.length >= groesse) { toast("Schon " + groesse + " Teilnehmer gewählt – erst jemanden entfernen."); return; }
    if (!name) { name = wert; S.daten.namen.push(name); }
    f.teilnehmer.push(name);
    f.neuerName = "";
    speichern();
    render();
    fokussiere("#pokalNeuerName");
  }

  function pokalBotModalOeffnen() {
    const st = pokalState();
    const f = st.form;
    if (!f) return;
    const gewaehlt = f.teilnehmer || [];
    const haus = L.botReihe().filter(function (b) { return gewaehlt.indexOf(b.name) < 0; });
    const profis = L.proBots().filter(function (b) { return gewaehlt.indexOf(b.name) < 0; });
    const zeile = function (b, pro) {
      const zahlen = pro
        ? ["Elo " + b.elo, "Ø " + fmtZahl(b.avg, 1), "Checkout " + fmtZahl(b.checkoutQuote, 1) + " %", "180er " + fmtZahl((Number(b.rate180) || 0) * 100, 1) + " %"]
        : ["Elo " + b.elo, b.stufeName];
      const gesperrt = L.botGesperrt(b.name, proAktiv());
      const av = L.botAvatar(b.name);
      const schild = pro ? (b.name === L.PRO_FREIER_BOT ? ' <span class="fb-pro-schild test">Gratis-Test</span>' : (gesperrt ? ' <span class="fb-pro-schild">Pro</span>' : "")) : "";
      return '<button type="button" class="fb-pokal-bot-zeile' + (gesperrt ? " gesperrt" : "") + '" data-aktion="pokal-bot-wahl" data-wert="' + esc(b.name) + '">' +
        '<span class="bot-kat-av" aria-hidden="true">' + (av ? '<img src="' + esc(av) + '" alt="">' : ICONS.bot) + '</span>' +
        '<span class="fb-pokal-bot-text"><span class="fb-pokal-bot-name">' + esc(b.name) + schild + '</span>' +
        '<span class="fb-pokal-bot-sub">' + esc(zahlen.join(" · ")) + '</span></span></button>';
    };
    modal('<p class="ueber">K.o.-Turnier</p><h2>Bot hinzufügen</h2>' +
      '<p class="hinweis">Vorhandene Bots mit echten Namen und Stats. Bots spielen ihre Partien automatisch – Bot gegen Bot sofort im Hintergrund.</p>' +
      '<div class="fb-pokal-bot-liste">' +
        (haus.length ? '<p class="fb-pokal-bot-gruppe">Hausmarken</p>' + haus.map(function (b) { return zeile(b, false); }).join("") : "") +
        (profis.length ? '<p class="fb-pokal-bot-gruppe">Profi-Bots</p>' + profis.map(function (b) { return zeile(b, true); }).join("") : "") +
      '</div>' +
      '<div class="knopfreihe"><button type="button" class="knopf leise" data-aktion="modal-zu">Schließen</button></div>', true, true);
  }

  function pokalSpeichern(id) {
    if (!id) return false;
    const liste = pokalListe();
    const i = liste.findIndex(function (x) { return x && x.id === id; });
    if (i < 0) return false;
    const kopie = L.klon(liste[i]);
    kopie.gespeichert = true;
    const neu = liste.slice();
    neu[i] = kopie;
    S.daten.pokale = L.normalisierePokale(neu);
    const st = pokalState();
    st.frageOffen = false;
    speichern();
    return true;
  }

  function pokalSpeichernFragen(id) {
    const p = pokalFinden(id);
    if (!p || !p.fertig || p.gespeichert) return false;
    const st = pokalState();
    if (st.frageOffen) return false;
    st.frageOffen = true;
    modal('<p class="ueber">Turnier beendet</p><h2>' + esc(p.name) + '</h2>' +
      '<p class="fb-pokal-sieger-text">Sieger: <b>' + esc(p.sieger || "–") + '</b></p>' +
      '<p class="hinweis">Soll das Turnier gespeichert werden? Es bleibt lokal auf diesem Gerät – keine Konten, keine Online-Turniere, kein Wett-/Coin-Feature.</p>' +
      '<div class="knopfreihe fb-pokal-frage-knoepfe">' +
        '<button type="button" class="knopf gold" data-aktion="pokal-speichern" data-wert="' + esc(p.id) + '">Turnier speichern</button>' +
        '<button type="button" class="knopf" data-aktion="pokal-karte" data-wert="' + esc(p.id) + '">Karte teilen</button>' +
        '<button type="button" class="knopf leise" data-aktion="pokal-verwerfen" data-wert="' + esc(p.id) + '">Nicht speichern</button>' +
      '</div>', false, true);
    return true;
  }

  function pokalBotsSpielen(id) {
    let p = pokalFinden(id);
    if (!p) return false;
    let letzte = "";
    let schutz = 0;
    while (schutz < 24) {
      const offen = L.pokalOffeneBots(p);
      if (!offen.length) break;
      let geaendert = false;
      offen.forEach(function (mid) {
        const r = L.pokalBotMatch(p, mid);
        if (!r) return;
        p = r.pokal;
        geaendert = true;
        const mm = L.pokalMatch(p, mid);
        letzte = "Bot-Duell: " + mm.sieger + " gewinnt " + Math.max(mm.legsA, mm.legsB) + ":" + Math.min(mm.legsA, mm.legsB) + " gegen " + (mm.sieger === mm.a ? mm.b : mm.a) + ".";
      });
      if (!geaendert) break;
      schutz++;
    }
    const i = pokalListe().findIndex(function (x) { return x && x.id === id; });
    if (i >= 0) S.daten.pokale[i] = p;
    speichern();
    render();
    if (letzte) toast(letzte);
    if (p.fertig && !p.gespeichert) return pokalSpeichernFragen(p.id);
    return false;
  }

  function pokalAnlegen() {
    const st = pokalState();
    const f = st.form || pokalFormNeu();
    if (pokalListe().length >= L.POKAL_ANZAHL_MAX) { toast("Maximal " + L.POKAL_ANZAHL_MAX + " Turniere gespeichert. Lösche zuerst ein altes."); return; }
    const nameEl = document.querySelector("#pokalName");
    let neu;
    try {
      neu = L.pokalErstellen({ name: nameEl ? nameEl.value : f.name, groesse: f.groesse, bestOf: f.bestOf, teilnehmer: f.teilnehmer });
    } catch (err) {
      toast(err && err.message ? err.message : "Bitte Eingaben prüfen.");
      return;
    }
    S.daten.pokale = L.normalisierePokale(pokalListe().concat([neu]));
    st.detailId = neu.id;
    st.ansicht = "detail";
    st.form = null;
    st.frageOffen = false;
    speichern();
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
    toast("Ausgelost: " + neu.name + " · " + neu.groesse + " Teilnehmer · Best of " + neu.bestOf + ".");
    pokalBotsSpielen(neu.id);
  }

  function pokalMatchStarten(matchId) {
    const st = pokalState();
    const p = pokalFinden(st.detailId);
    if (!p) { toast("Turnier nicht gefunden."); return; }
    if (S.daten.laufendesSpiel) { toast("Es läuft noch ein Spiel. Spiel es zu Ende oder brich es ab."); return; }
    const m = L.pokalMatch(p, matchId);
    if (!L.pokalMatchBereit(m)) { toast("Diese Paarung ist nicht bereit."); return; }
    const ta = L.pokalTeilnehmer(p, m.a), tb = L.pokalTeilnehmer(p, m.b);
    if (!ta || !tb) { toast("Teilnehmer fehlen."); return; }
    if (ta.bot && tb.bot) { pokalBotsSpielen(p.id); return; }
    let spiel = null;
    try { spiel = L.pokalMatchSpiel(p, matchId); } catch (e) { spiel = null; }
    if (!spiel) { toast("Spiel konnte nicht gestartet werden."); return; }
    spiel.pokal = { id: p.id, matchId: matchId, name: p.name };
    const i = pokalListe().findIndex(function (x) { return x && x.id === p.id; });
    const gemerkt = L.pokalSpielMerken(p, matchId, spiel.id);
    if (i >= 0 && gemerkt) S.daten.pokale[i] = gemerkt;
    versteckeZugende();
    sprachReset();
    S.tab = "spiel";
    S.startAnsicht = "home";
    S.kategorie = null;
    S.daten.laufendesSpiel = spiel;
    S.undo = [];
    S.mult = 1;
    S.grossAnzeige = false;
    speichern();
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
    toast("K.o.-Turnier · " + L.pokalRundenName(p, m.runde) + ": " + m.a + " gegen " + m.b + " · Best of " + p.bestOf + ".");
  }

  function pokalBildZeichnen(p) {
    const beste = L.pokalBeste(p);
    const c = document.createElement("canvas");
    c.width = 1080; c.height = 1350;
    const x = c.getContext("2d");
    if (!x) return null;
    const cond = '"Barlow Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    const body = '"Segoe UI", system-ui, -apple-system, Arial, sans-serif';
    x.textBaseline = "top";
    x.fillStyle = "#08090a"; x.fillRect(0, 0, 1080, 1350);
    x.strokeStyle = "rgba(255,255,255,0.05)"; x.lineWidth = 2;
    for (let gx = 0; gx <= 1080; gx += 72) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, 1350); x.stroke(); }
    for (let gy = 0; gy <= 1350; gy += 72) { x.beginPath(); x.moveTo(0, gy); x.lineTo(1080, gy); x.stroke(); }
    x.fillStyle = "#e63e4a"; x.fillRect(0, 0, 1080, 16);
    x.fillStyle = "#a8aab0"; x.font = "700 30px " + cond;
    x.fillText("FLIGHTBULL K.O.-TURNIER", 64, 56);
    let nameGroesse = 92;
    let nameText = String(p.name || "K.o.-Turnier");
    x.font = "800 " + nameGroesse + "px " + cond;
    while (nameGroesse > 46 && x.measureText(nameText).width > 952) { nameGroesse -= 6; x.font = "800 " + nameGroesse + "px " + cond; }
    if (x.measureText(nameText).width > 952) nameText = nameText.slice(0, 24) + "…";
    x.fillStyle = "#f4f5f7";
    x.fillText(nameText, 62, 92);
    x.fillStyle = "#a8aab0"; x.font = "600 28px " + body;
    x.fillText(p.groesse + " Teilnehmer · Best of " + p.bestOf + " · 501 · Double-Out", 64, 92 + nameGroesse + 6);
    let y = 92 + nameGroesse + 58;
    x.fillStyle = "#101113"; x.fillRect(64, y, 952, 128);
    x.fillStyle = "#e63e4a"; x.fillRect(64, y, 8, 128);
    x.fillStyle = "#a8aab0"; x.font = "700 26px " + cond;
    x.fillText(p.fertig ? "TURNIERSIEGER" : "STAND", 96, y + 16);
    let sText = p.fertig && p.sieger ? p.sieger : "Noch offen";
    let sGroesse = 64;
    x.font = "800 " + sGroesse + "px " + cond;
    while (sGroesse > 34 && x.measureText(sText).width > 700) { sGroesse -= 4; x.font = "800 " + sGroesse + "px " + cond; }
    if (x.measureText(sText).width > 700) sText = sText.slice(0, 22) + "…";
    x.fillStyle = "#f4f5f7";
    x.fillText(sText, 94, y + 46);
    if (p.fertig) {
      x.fillStyle = "#e63e4a"; x.font = "800 54px " + cond;
      const rText = "SIEGER";
      x.fillText(rText, 1016 - x.measureText(rText).width, y + 50);
    }
    y += 158;
    x.fillStyle = "#a8aab0"; x.font = "700 26px " + cond;
    x.fillText("BRACKET", 64, y);
    y += 40;
    const bracketOben = y;
    const bracketHoehe = 560;
    const runden = Number(p.groesse) === 8 ? 3 : 2;
    const spaltenGap = 24;
    const spaltenBreite = Math.floor((952 - spaltenGap * (runden - 1)) / runden);
    for (let r = 0; r < runden; r++) {
      const cx = 64 + r * (spaltenBreite + spaltenGap);
      const ms = p.matches.filter(function (m) { return m.runde === r; }).sort(function (a, b) { return a.position - b.position; });
      x.fillStyle = "#a8aab0"; x.font = "700 22px " + cond;
      x.fillText(String(L.pokalRundenName(p, r)).toUpperCase(), cx + 4, bracketOben);
      const kartenOben = bracketOben + 36;
      const kartenH = 86, kartenGap = 14;
      const gesamt = ms.length * kartenH + (ms.length - 1) * kartenGap;
      const startY = kartenOben + Math.max(0, Math.floor((bracketHoehe - 36 - gesamt) / 2));
      ms.forEach(function (m, i) {
        const cy = startY + i * (kartenH + kartenGap);
        x.fillStyle = "#101113"; x.fillRect(cx, cy, spaltenBreite, kartenH);
        if (m.sieger) { x.fillStyle = "#e63e4a"; x.fillRect(cx, cy, 5, kartenH); }
        [["a", m.legsA, m.a], ["b", m.legsB, m.b]].forEach(function (s, si) {
          const ly = cy + 12 + si * 34;
          const name = s[2] || "offen";
          const sieger = !!m.sieger && m.sieger === s[2];
          x.font = (sieger ? "700 25px " : "600 25px ") + body;
          let nText = name;
          const maxN = spaltenBreite - (m.sieger ? 76 : 28);
          while (nText.length > 3 && x.measureText(nText).width > maxN) nText = nText.slice(0, -1);
          if (nText !== name) nText += "…";
          x.fillStyle = !s[2] ? "#6f7177" : (sieger ? "#f4f5f7" : "#9a9ca2");
          x.fillText(nText, cx + 16, ly);
          if (m.sieger) {
            x.fillStyle = sieger ? "#f4f5f7" : "#8a8c92";
            x.font = "800 30px " + cond;
            x.textAlign = "right";
            x.fillText(String(s[1]), cx + spaltenBreite - 14, ly - 2);
            x.textAlign = "left";
          }
        });
      });
    }
    y = bracketOben + bracketHoehe + 14;
    x.fillStyle = "#26272b"; x.fillRect(64, y, 952, 2);
    y += 18;
    x.fillStyle = "#a8aab0"; x.font = "700 26px " + cond;
    x.fillText("BESTE ZAHLEN", 64, y);
    y += 38;
    const zahlen = [];
    if (beste.schnitt) zahlen.push(["Bester Schnitt", fmtZahl(beste.schnitt.wert, 1), beste.schnitt.name]);
    if (beste.max180) zahlen.push(["Meiste 180er", String(beste.max180.wert), beste.max180.name]);
    if (beste.finish) zahlen.push(["Höchstes Finish", String(beste.finish.wert), beste.finish.name]);
    if (beste.legs) zahlen.push(["Meiste Legs", String(beste.legs.wert), beste.legs.name]);
    const kacheln = zahlen.slice(0, 4);
    if (kacheln.length) {
      const bw = Math.floor((952 - (kacheln.length - 1) * 16) / kacheln.length);
      kacheln.forEach(function (z, i) {
        const bx = 64 + i * (bw + 16);
        x.fillStyle = "#101113"; x.fillRect(bx, y, bw, 108);
        x.fillStyle = "#a8aab0"; x.font = "700 20px " + cond;
        let zl = z[0].toUpperCase();
        while (zl.length > 3 && x.measureText(zl).width > bw - 28) zl = zl.slice(0, -1);
        x.fillText(zl, bx + 14, y + 12);
        x.fillStyle = "#f4f5f7"; x.font = "800 46px " + cond;
        x.fillText(z[1], bx + 14, y + 38);
        x.fillStyle = "#a8aab0"; x.font = "600 20px " + body;
        let zn = z[2];
        if (x.measureText(zn).width > bw - 28) {
          while (zn.length > 3 && x.measureText(zn + "…").width > bw - 28) zn = zn.slice(0, -1);
          zn += "…";
        }
        x.fillText(zn, bx + 14, y + 82);
      });
    } else {
      x.fillStyle = "#a8aab0"; x.font = "600 26px " + body;
      x.fillText("Noch keine Partien gespielt.", 64, y + 8);
    }
    const f = L.pokalFortschritt(p);
    x.fillStyle = "#a8aab0"; x.font = "700 24px " + cond;
    x.fillText("FLIGHTBULL · DART SCORER", 64, 1302);
    x.textAlign = "right";
    x.fillText(f.gespielt + " / " + f.gesamt + " PARTIEN", 1016, 1302);
    x.textAlign = "left";
    return c;
  }

  async function pokalTeilen(id) {
    const p = pokalFinden(id);
    pokalState().frageOffen = false;
    if (!p) { toast("Turnier nicht gefunden."); return; }
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([document.fonts.load('800 100px "Barlow Condensed"'), document.fonts.load('700 30px "Barlow Condensed"')]);
      }
    } catch (e) {}
    const c = pokalBildZeichnen(p);
    if (!c) { toast("Bild konnte nicht erstellt werden."); return; }
    const blob = await new Promise(function (res) { try { c.toBlob(res, "image/png"); } catch (e) { res(null); } });
    if (!blob) { toast("Bild konnte nicht erstellt werden."); return; }
    const slug = String(p.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24);
    const name = "flightbull-pokal-" + (slug || "karte") + ".png";
    S.letztesBild = { blob: blob, name: name };
    if (await teileBildBlob(blob, name, "FlightBull K.o.-Turnier " + p.name, "")) return;
    let datei = null;
    try { datei = new File([blob], name, { type: "image/png" }); } catch (e) { datei = null; }
    if (datei && navigator.share && navigator.canShare && navigator.canShare({ files: [datei] })) {
      try {
        const geteilt = await Promise.race([
          navigator.share({ files: [datei], title: "FlightBull K.o.-Turnier " + p.name }).then(function () { return true; }, function () { return false; }),
          new Promise(function (res) { setTimeout(function () { res(false); }, 2500); })
        ]);
        if (geteilt) return;
      } catch (e) {}
    }
    const url = URL.createObjectURL(blob);
    modal('<p class="ueber">Turnier-Karte</p><h2>' + esc(p.name) + '</h2>' +
      '<img class="wr-bild-vorschau fb-saison-bild-vorschau fb-pokal-bild-vorschau" src="' + url + '" alt="FlightBull Turnier-Karte ' + esc(p.name) + '">' +
      '<p class="hinweis">Turnier-Karte mit Sieger, Bracket und besten Zahlen als Bild speichern oder direkt mit anderen teilen.</p>' +
      '<div class="knopfreihe"><button type="button" class="knopf gold fb-saison-btn" data-aktion="bild-speichern">Bild speichern</button><button type="button" class="knopf leise fb-saison-btn" data-aktion="modal-zu">Schließen</button></div>', true, true);
  }

  /* ---------- Ergebnis-Karte (PNG zum Teilen) ---------- */

  function ergebnisKennzahl(spiel, p) {
    if (!spiel || !p) return 0;
    if (spiel.modus === "x01" || spiel.modus === "elimination" || spiel.modus === "x01-teams") return p.legs || 0;
    if (spiel.modus === "training121") return p.hoechstes || 0;
    if (spiel.modus === "catch40") return p.gesamt || 0;
    if (spiel.modus === "killer") return Math.max(0, p.leben || 0);
    return p.punkte || 0;
  }

  function ergebnisEinheit(spiel) {
    if (!spiel) return "Ergebnis";
    if (spiel.modus === "x01" || spiel.modus === "elimination" || spiel.modus === "x01-teams") return "Legs";
    if (spiel.modus === "killer") return "Leben";
    if (spiel.modus === "training121") return "Bestes";
    return "Punkte";
  }

  function ergebnisKarteName(p, i) {
    const s = String((p && p.name) || "").trim();
    return s || ("Spieler " + (i + 1));
  }

  function ergebnisKarteModusText(spiel) {
    const e = (spiel && spiel.einstellungen) || {};
    const teile = [L.modusName(spiel)];
    if (spiel.modus === "x01") {
      teile.push(String(e.start || 501));
      teile.push(e.doubleIn ? "Double-In" : "Single-In");
      teile.push(e.doubleOut ? "Double-Out" : "Ohne Double-Out");
      teile.push((e.legs || 1) > 1 ? "Best of " + ((e.legs || 1) * 2 - 1) : "Ein Leg");
    } else if (spiel.modus === "x01-teams") {
      teile.push(String(e.start || 501));
      teile.push((e.legs || 1) > 1 ? "Best of " + ((e.legs || 1) * 2 - 1) : "Ein Leg");
    } else if (spiel.modus === "elimination") {
      teile.push(String(e.start || 501));
      teile.push("Double-Out");
    } else if (spiel.modus === "cricket" && e.variante === "cutthroat") {
      teile.push("Cut Throat");
    } else if (spiel.modus === "clock" && e.nurDoppel) {
      teile.push("Nur Doppel");
    }
    return teile.join(" · ");
  }

  function ergebnisKarteTitel(k) {
    const spiel = k && k.spiel;
    if (!spiel) return "Ergebnis";
    if (k.art === "abbruch") return "Spiel abgebrochen";
    if (k.art === "leg") return (k.legGewinner || "Spieler") + " gewinnt das Leg";
    if (spiel.sieger == null) return "Spiel beendet";
    const g = spiel.spieler[spiel.sieger];
    if (istTeamModus(spiel)) return teamName(g.team) + " gewinnt";
    return ergebnisKarteName(g, spiel.sieger) + " gewinnt";
  }

  function ergebnisKarteErgebnisText(k) {
    const spiel = k && k.spiel;
    const sp = (spiel && spiel.spieler) || [];
    const namen = sp.map(function (p, i) { return ergebnisKarteName(p, i); });
    if (sp.length === 2) {
      if (spiel.modus === "x01" || spiel.modus === "elimination" || spiel.modus === "x01-teams") {
        return namen[0] + " " + ergebnisKennzahl(spiel, sp[0]) + " : " + ergebnisKennzahl(spiel, sp[1]) + " " + namen[1];
      }
      return namen[0] + " " + ergebnisKennzahl(spiel, sp[0]) + " · " + namen[1] + " " + ergebnisKennzahl(spiel, sp[1]);
    }
    return sp.map(function (p, i) { return namen[i] + " " + ergebnisKennzahl(spiel, p); }).join(" · ");
  }

  function ergebnisHandicapText(spiel) {
    const e = (spiel && spiel.einstellungen) || {};
    if (!spiel || spiel.modus !== "x01" || !e.handicap) return "";
    const auto = spiel.handicapAuto && spiel.handicapAuto.quelle === "elo" ? spiel.handicapAuto : null;
    const teile = ["HANDICAP", "OHNE ELO"];
    if (auto) {
      let t = "Elo-Unterschied " + auto.eloDiff + " → Vorgabe " + auto.vorgabe;
      if (auto.schwaecher && auto.startRest && auto.startRest[auto.schwaecher] != null) {
        t += " (" + auto.schwaecher + " startet bei " + auto.startRest[auto.schwaecher] + ")";
      }
      teile.push(t);
    } else {
      (spiel.spieler || []).forEach(function (p) {
        if (p.handicapStart != null) teile.push(p.name + " Start " + p.handicapStart);
        if (p.extraDarts) teile.push(p.name + " " + (3 + p.extraDarts) + " Darts");
      });
    }
    return teile.join(" · ");
  }

  function handicapVerlaufText(g) {
    const txt = ergebnisHandicapText(g);
    return txt ? "Handicap · ohne Elo: " + txt.replace(/^HANDICAP · OHNE ELO · /, "") + ". Kommt in Verlauf und Statistik, zählt nicht für die Rangliste." : "";
  }

  function ergebnisBesteDarts(spiel, name) {
    let best = null;
    (spiel.legVerlauf || []).forEach(function (lv) {
      if (!lv || lv.gewinner !== name) return;
      const x = (lv.spieler || []).find(function (s) { return s && s.name === name; });
      if (x && x.darts > 0 && (best == null || x.darts < best)) best = x.darts;
    });
    if (best == null) {
      (spiel.legVerlauf || []).forEach(function (lv) {
        const x = (lv.spieler || []).find(function (s) { return s && s.name === name; });
        if (x && x.darts > 0 && (best == null || x.darts < best)) best = x.darts;
      });
    }
    return best;
  }

  function ergebnisBildZeichnen(k) {
    const spiel = k && k.spiel;
    if (!spiel) return null;
    const sp = spiel.spieler || [];
    const cond = '"Barlow Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    const body = '"Segoe UI", system-ui, -apple-system, Arial, sans-serif';
    const hcText = ergebnisHandicapText(spiel);
    const n = sp.length;
    const ySpieler = 430, rowH = 92;
    const yNachSpieler = ySpieler + n * rowH + 22;
    const yStatsLabel = yNachSpieler + (hcText ? 62 : 0);
    const yStatsKopf = yStatsLabel + 40;
    const yStatsRows = yStatsKopf + 40;
    const H = Math.max(1080, Math.ceil(yStatsRows + n * 60 + 110));
    const c = document.createElement("canvas");
    c.width = 1080; c.height = H;
    const x = c.getContext("2d");
    if (!x) return null;
    x.fillStyle = "#08090a"; x.fillRect(0, 0, 1080, H);
    x.strokeStyle = "rgba(255,255,255,0.05)"; x.lineWidth = 2;
    for (let gx = 0; gx <= 1080; gx += 72) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); }
    for (let gy = 0; gy <= H; gy += 72) { x.beginPath(); x.moveTo(0, gy); x.lineTo(1080, gy); x.stroke(); }
    x.fillStyle = "#e63e4a"; x.fillRect(0, 0, 1080, 16);
    x.textBaseline = "top";

    function passend(text, weight, groesse, maxBreite, x0, y0, farbe, minGroesse) {
      let t = String(text == null ? "" : text);
      let g = groesse;
      const min = minGroesse || 34;
      x.font = weight + " " + g + "px " + cond;
      while (g > min && x.measureText(t).width > maxBreite) { g -= 2; x.font = weight + " " + g + "px " + cond; }
      if (x.measureText(t).width > maxBreite) {
        while (t.length > 1 && x.measureText(t + "…").width > maxBreite) t = t.slice(0, -1);
        t = t.replace(/\s+$/, "") + "…";
      }
      x.textAlign = "left";
      x.fillStyle = farbe; x.fillText(t, x0, y0);
    }
    function elide(text, weight, groesse, maxBreite, fontFam) {
      let t = String(text == null ? "" : text);
      x.font = weight + " " + groesse + "px " + (fontFam || cond);
      if (x.measureText(t).width <= maxBreite) return t;
      while (t.length > 1 && x.measureText(t + "…").width > maxBreite) t = t.slice(0, -1);
      return t.replace(/\s+$/, "") + "…";
    }

    x.fillStyle = "#e63e4a"; x.fillRect(64, 54, 18, 44);
    x.fillStyle = "#f4f5f7"; x.font = "800 46px " + cond; x.fillText("FLIGHTBULL", 96, 50);
    const statusText = k.art === "abbruch" ? "ABGEBROCHEN" : k.art === "leg" ? "LEG BEENDET" : "SPIEL BEENDET";
    x.fillStyle = "#a8aab0"; x.font = "700 28px " + cond; x.textAlign = "right";
    x.fillText(statusText, 1016, 62);
    x.textAlign = "left";
    x.fillStyle = "#26272b"; x.fillRect(64, 116, 952, 2);

    const datumText = datum(spiel.beendet || k.zeitpunkt || new Date().toISOString());
    const meta = ergebnisKarteModusText(spiel) + (k.art === "leg" && k.legNummer ? " · Leg " + k.legNummer : "") + (datumText ? " · " + datumText : "");
    x.fillStyle = "#a8aab0"; x.font = "700 28px " + cond;
    x.fillText(elide(meta, "700", 28, 952), 64, 148);
    passend(ergebnisKarteTitel(k), "800", 104, 952, 64, 196, "#f4f5f7", 54);
    const ergebnisZeile = (k.art === "abbruch" || k.art === "leg" ? "Stand: " : "") + ergebnisKarteErgebnisText(k);
    passend(ergebnisZeile, "700", 42, 952, 64, 316, "#e63e4a", 30);
    x.fillStyle = "#26272b"; x.fillRect(64, 380, 952, 2);

    const scoreLabel = ergebnisEinheit(spiel);
    x.fillStyle = "#a8aab0"; x.font = "700 22px " + cond;
    x.textAlign = "left"; x.fillText("SPIELER", 64, 396);
    x.textAlign = "right"; x.fillText(scoreLabel.toUpperCase(), 1016, 396); x.textAlign = "left";
    const legGewinnerName = k.art === "leg" ? (k.legGewinner || "") : "";
    const siegerName = k.art === "spiel" && spiel.sieger != null && spiel.spieler[spiel.sieger] ? ergebnisKarteName(spiel.spieler[spiel.sieger], spiel.sieger) : "";
    sp.forEach(function (p, i) {
      const y = ySpieler + i * rowH;
      const name = ergebnisKarteName(p, i);
      const istSieger = (siegerName && name === siegerName && spiel.modus !== "x01-teams") || (k.art === "leg" && legGewinnerName === name);
      x.fillStyle = istSieger ? "#e63e4a" : "#26272b";
      x.fillRect(64, y + 10, 6, rowH - 24);
      passend(name, "700", 46, 700, 88, y + 12, istSieger ? "#f4f5f7" : "#d8d9dd", 28);
      const unter = [];
      if (p.bot) unter.push("Bot");
      if (p.handicapStart != null) unter.push("Start " + p.handicapStart);
      else if (p.extraDarts) unter.push((3 + p.extraDarts) + " Darts/Aufnahme");
      if (k.art === "abbruch" && spiel.modus === "x01" && typeof p.punkte === "number") unter.push("Rest " + p.punkte);
      if (unter.length) {
        x.fillStyle = "#a8aab0"; x.font = "600 21px " + body;
        x.fillText(elide(unter.join(" · "), "600", 21, 700, body), 88, y + 64);
      }
      x.textAlign = "right";
      x.fillStyle = istSieger ? "#f4f5f7" : "#a8aab0";
      x.font = "800 64px " + cond;
      x.fillText(String(ergebnisKennzahl(spiel, p)), 1016, y + 8);
      x.textAlign = "left";
      x.fillStyle = "#26272b"; x.fillRect(64, y + rowH - 2, 952, 2);
    });

    let y = yNachSpieler;
    if (hcText) {
      x.fillStyle = "#141518"; x.fillRect(64, y, 952, 46);
      x.fillStyle = "#e63e4a"; x.fillRect(64, y, 6, 46);
      x.fillStyle = "#e63e4a"; x.font = "700 23px " + cond;
      x.fillText(elide(hcText, "700", 23, 910), 86, y + 12);
      y += 62;
    }
    x.fillStyle = "#e63e4a"; x.font = "700 24px " + cond;
    x.fillText("STATISTIK", 64, y);
    const colName = 64, colAvg = 360, colCheck = 540, colTurn = 720;
    x.fillStyle = "#a8aab0"; x.font = "700 20px " + cond;
    x.fillText("SPIELER", colName, yStatsKopf);
    x.fillText("AVG", colAvg, yStatsKopf);
    x.fillText("CHECKOUT", colCheck, yStatsKopf);
    x.fillText("BESTE AUFNAHME", colTurn, yStatsKopf);
    x.textAlign = "right"; x.fillText("BESTE DARTS", 1016, yStatsKopf); x.textAlign = "left";
    x.fillStyle = "#26272b"; x.fillRect(64, yStatsKopf + 30, 952, 2);
    let yy = yStatsRows;
    sp.forEach(function (p, i) {
      const name = ergebnisKarteName(p, i);
      const st = p.stats || {};
      const avg = st.darts ? (st.punkte * 3) / st.darts : null;
      const cq = st.checkoutVersuche ? (st.checkouts || 0) / st.checkoutVersuche : null;
      const turn = st.beste ? st.beste : null;
      const besteDarts = ergebnisBesteDarts(spiel, p.name);
      x.fillStyle = "#f4f5f7"; x.font = "600 30px " + cond;
      x.fillText(elide(name, "600", 30, 270), colName, yy + 14);
      x.font = "700 34px " + cond;
      x.fillText(avg != null ? avg.toFixed(1).replace(".", ",") : "–", colAvg, yy + 12);
      x.fillText(cq != null ? (Math.round(cq * 1000) / 10).toFixed(1).replace(".", ",") + " %" : "–", colCheck, yy + 12);
      x.fillText(turn != null ? String(turn) : "–", colTurn, yy + 12);
      x.textAlign = "right"; x.fillText(besteDarts != null ? String(besteDarts) : "–", 1016, yy + 12); x.textAlign = "left";
      x.fillStyle = "#1c1d20"; x.fillRect(64, yy + 56, 952, 1);
      yy += 60;
    });
    x.fillStyle = "#26272b"; x.fillRect(64, H - 104, 952, 2);
    x.fillStyle = "#a8aab0"; x.font = "700 24px " + cond;
    x.fillText("FLIGHTBULL · DART SCORER", 64, H - 72);
    x.textAlign = "right";
    x.fillText(datumText || "FLIGHTBULL", 1016, H - 72);
    x.textAlign = "left";
    return c;
  }

  async function ergebnisTeilen() {
    const k = S.ergebnisKarte;
    if (!k) return;
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([document.fonts.load('800 100px "Barlow Condensed"'), document.fonts.load('700 30px "Barlow Condensed"')]);
      }
    } catch (e) {}
    const c = ergebnisBildZeichnen(k);
    if (!c) { toast("Bild konnte nicht erstellt werden."); return; }
    const blob = await new Promise(function (res) { try { c.toBlob(res, "image/png"); } catch (e) { res(null); } });
    if (!blob) { toast("Bild konnte nicht erstellt werden."); return; }
    const spiel = k.spiel;
    const datumKuerzel = String(spiel.beendet || k.zeitpunkt || new Date().toISOString()).slice(0, 10);
    const name = "flightbull-ergebnis-" + datumKuerzel + ".png";
    const titel = "FlightBull Ergebnis";
    const text = ergebnisKarteTitel(k) + " · " + ergebnisKarteErgebnisText(k);
    k.blob = blob;
    k.name = name;
    k.text = text;
    S.letztesBild = { blob: blob, name: name };
    if (await teileBildBlob(blob, name, titel, text)) return;
    let datei = null;
    try { datei = new File([blob], name, { type: "image/png" }); } catch (e) { datei = null; }
    if (datei && navigator.share && navigator.canShare && navigator.canShare({ files: [datei] })) {
      try {
        const geteilt = await Promise.race([
          navigator.share({ files: [datei], title: titel, text: text }).then(function () { return true; }, function () { return false; }),
          new Promise(function (res) { setTimeout(function () { res(false); }, 2500); })
        ]);
        if (geteilt) return;
      } catch (e) {}
    }
    if (k.url) { try { URL.revokeObjectURL(k.url); } catch (e) {} }
    k.url = URL.createObjectURL(blob);
    ergebnisKarteVorschau();
  }

  function ergebnisKarteVorschau() {
    const k = S.ergebnisKarte;
    if (!k || !k.url) return;
    modal(
      '<p class="ueber">Ergebnis-Karte</p><h2>Teilen</h2>' +
      '<img class="wr-bild-vorschau ergebnis-bild-vorschau" src="' + k.url + '" alt="FlightBull Ergebnis-Karte: ' + esc(ergebnisKarteTitel(k)) + '">' +
      '<p class="hinweis">Bild speichern oder direkt mit anderen teilen.</p>' +
      '<div class="knopfreihe ergebnis-karte-knoepfe"><button type="button" class="knopf gold" data-aktion="bild-speichern">Bild speichern</button>' +
      '<button type="button" class="knopf leise" data-aktion="ergebnis-kopieren">Bild kopieren</button>' +
      '<button type="button" class="knopf leise" data-aktion="ergebnis-zurueck">Zurück</button></div>',
      false, true
    );
  }

  function zeigeAbbruchErgebnis(snapshot) {
    S.ergebnisKarte = { spiel: snapshot, art: "abbruch", zeitpunkt: new Date().toISOString() };
    modal(
      '<p class="ueber">Spiel beendet</p><h2>Spiel abgebrochen</h2>' +
      '<p class="hinweis">' + esc(ergebnisKarteErgebnisText(S.ergebnisKarte)) + ' · Nicht im Verlauf gespeichert.</p>' +
      '<div class="knopfreihe"><button type="button" class="knopf" data-aktion="ergebnis-teilen">Teilen</button>' +
      '<button type="button" class="knopf gold" data-aktion="modal-zu">Schließen</button></div>',
      true
    );
  }

  function ergebnisKarteZurueck() {
    const k = S.ergebnisKarte;
    if (!k) { schliesseModal(); return; }
    const art = k.art;
    const legIndex = k.legGewinnerIndex;
    const snapshot = k.spiel;
    schliesseModal();
    if (art === "spiel") {
      if (S.daten && S.daten.laufendesSpiel && S.daten.laufendesSpiel.sieger != null) zeigeSieg();
      else render();
    } else if (art === "leg") {
      if (S.daten && S.daten.laufendesSpiel && S.daten.laufendesSpiel.sieger == null) zeigeLeg({ ergebnis: { legGewinner: legIndex } });
      else render();
    } else {
      zeigeAbbruchErgebnis(snapshot);
    }
  }

  async function ergebnisKopieren() {
    const k = S.ergebnisKarte;
    if (!k || !k.blob) { toast("Bild nicht verfügbar."); return; }
    try {
      if (!navigator.clipboard || !navigator.clipboard.write || typeof window.ClipboardItem === "undefined") throw new Error("kein Clipboard");
      await navigator.clipboard.write([new window.ClipboardItem({ "image/png": k.blob })]);
      toast("Bild in die Zwischenablage kopiert.");
    } catch (e) {
      toast("Kopieren nicht verfügbar – bitte „Bild speichern“ nutzen.");
    }
  }

  function rekordSpielerWaehlen(rek) {
    const namen = Object.keys((rek && rek.spieler) || {});
    if (!namen.length) return "";
    if (S.rekordSpieler && namen.indexOf(S.rekordSpieler) >= 0) return S.rekordSpieler;
    const aktiv = aktiverSpielerName();
    if (aktiv && namen.indexOf(aktiv) >= 0) return aktiv;
    namen.sort(function (a, b) { return (rek.spieler[b].spiele || 0) - (rek.spieler[a].spiele || 0); });
    return namen[0];
  }

  function rekordBalkenHtml(eintrag) {
    const werte = (eintrag && Array.isArray(eintrag.werte) ? eintrag.werte : []).slice(-10);
    if (!werte.length) return "";
    const zahlen = werte.map(function (w) { return Number(w.wert) || 0; });
    let min = Math.min.apply(null, zahlen), max = Math.max.apply(null, zahlen);
    if (max === min) min = 0;
    const balken = werte.map(function (w, i) {
      const v = Number(w.wert) || 0;
      const h = max === min ? 60 : Math.max(12, Math.round(((v - min) / (max - min)) * 76) + 18);
      return '<i class="' + (i === werte.length - 1 ? "neu" : "") + '" style="height:' + h + '%" title="' + esc((w.text || "") + (w.datum ? " · " + datum(w.datum) : "")) + '"></i>';
    }).join("");
    return '<div class="fb-rekord-verlauf" aria-label="' + (werte.length === 1 ? "Letzter Wert" : "Letzte " + werte.length + " Werte") + '"><div class="fb-rekord-balken">' + balken + '</div><small>' + (werte.length === 1 ? "Letzter Wert" : "Letzte " + werte.length + " Werte") + '</small></div>';
  }

  function rekordeKarteHtml() {
    const rek = S.daten.rekorde || L.rekordeBerechnen(S.daten.verlauf);
    const spieler = rekordSpielerWaehlen(rek);
    const namen = Object.keys(rek.spieler || {});
    const s = spieler ? rek.spieler[spieler] : null;
    const eintraege = s ? s.eintraege : {};
    const chips = namen.length > 1 ? '<div class="fb-rekord-spieler">' + namen.map(function (n) {
      return '<button type="button" class="chip ' + (n === spieler ? "an" : "") + '" data-aktion="rekord-spieler" data-wert="' + esc(n) + '">' + esc(n) + '</button>';
    }).join("") + '</div>' : "";
    const zeilen = L.REKORD_ARTEN.map(function (art) {
      const e = eintraege[art.key];
      if (!e) {
        return '<div class="fb-rekord fb-rekord-leer"><div class="fb-rekord-haupt"><span class="fb-label">' + esc(art.titel) + '</span><b class="fb-rekord-wert">–</b><p>' + esc(art.hinweis) + '</p></div></div>';
      }
      const modusName = L.modusName({ modus: e.modus, einstellungen: {} }) || e.modus || "";
      return '<div class="fb-rekord" data-rekord="' + esc(art.key) + '"><div class="fb-rekord-haupt">' +
        '<span class="fb-label">' + esc(art.titel) + '</span>' +
        '<b class="fb-rekord-wert">' + esc(e.text) + '</b>' +
        '<p class="fb-rekord-meta">' + esc(modusName) + (e.datum ? " · " + esc(datum(e.datum)) : "") + '</p>' +
        '<span class="fb-rekord-delta">' + esc(e.deltaText) + '</span>' +
        '</div>' + rekordBalkenHtml(e) + '</div>';
    }).join("");
    const modi = L.verlaufModi(S.daten.verlauf);
    const modus = S.rekordModus && modi.some(function (m) { return m.modus === S.rekordModus; }) ? S.rekordModus : (modi[0] ? modi[0].modus : "");
    let besten = "";
    if (modi.length) {
      const bl = L.bestenlisteModus(S.daten.verlauf, modus);
      const blZeilen = bl.zeilen.slice(0, 8).map(function (z) {
        return '<tr' + (z.name === spieler ? ' class="ich"' : "") + '><td class="platz">' + z.platz + '</td><td>' + esc(z.name) + '</td><td>' + z.spiele + '</td><td>' + z.siege + '</td><td>' + esc(z.wertText) + '</td></tr>';
      }).join("");
      besten = '<div class="fb-rekord-bestenliste"><h3 class="fb-rekord-unter">Bestenliste pro Modus</h3>' +
        '<div class="fb-rekord-modi">' + modi.map(function (m) {
          return '<button type="button" class="seg ' + (m.modus === modus ? "aktiv" : "") + '" data-aktion="rekord-modus" data-wert="' + esc(m.modus) + '">' + esc(m.name) + '</button>';
        }).join("") + '</div>' +
        '<div class="stat-rahmen"><table class="statistik fb-rekord-tabelle"><thead><tr><th>#</th><th>Spieler</th><th>Spiele</th><th>Siege</th><th>' + esc(bl.wertLabel) + '</th></tr></thead><tbody>' + blZeilen + '</tbody></table></div></div>';
    }
    return '<div class="karte fb-rekorde-karte" id="rekorde"><div class="fb-rekorde-kopf"><div><span class="fb-label">REKORDE</span><h2>Persönliche Bestleistungen</h2></div>' +
      '<button type="button" class="knopf leise klein" data-aktion="rekorde-teilen"' + (s ? "" : " disabled") + '>Teilen</button></div>' +
      '<p class="hinweis">Jeder neue Bestwert wird mit Datum und altem Wert gespeichert. Es zählen nur eigene Spiele in X01 und Elimination.</p>' +
      chips +
      (s ? '<div class="fb-rekorde-liste">' + zeilen + '</div>' : '<p class="hinweis">Noch keine Rekorde – spiele eine 501-Partie, dann stehen hier deine Bestleistungen.</p>') +
      besten +
      '<p class="legende-klein">Rein lokal aus deinem Verlauf berechnet – nichts wird hochgeladen.</p></div>';
  }

  function rekordFeierHtml(neu) {
    const zeilen = neu.map(function (r) {
      return '<div class="fb-rekord-feier-zeile"><span class="fb-label">' + esc(r.titel) + '</span><b>' + esc(r.text) + '</b><p>' + esc(r.spieler + " · " + r.deltaText) + '</p></div>';
    }).join("");
    return '<p class="ueber">Neuer Rekord</p><h2>' + (neu.length === 1 ? esc(neu[0].titel) : neu.length + " neue Rekorde") + '</h2>' +
      '<div class="fb-rekord-feier">' + zeilen + '</div>' +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="modal-zu">Weiter</button></div>';
  }

  function rekordFeierZeigen() {
    const neu = S.neueRekorde;
    S.neueRekorde = null;
    if (!neu || !neu.length) return false;
    modal(rekordFeierHtml(neu), true);
    return true;
  }

  async function rekordeTeilen() {
    const rek = S.daten.rekorde || L.rekordeBerechnen(S.daten.verlauf);
    const spieler = rekordSpielerWaehlen(rek);
    if (!spieler) { toast("Noch keine Rekorde zum Teilen."); return; }
    const text = L.rekordeText(rek, spieler);
    if (await teileText("FlightBull Rekorde · " + spieler, text)) return;
    const ok = await kopiereText(text);
    if (ok) { toast("Rekorde in die Zwischenablage kopiert."); return; }
    modal('<p class="ueber">Rekorde teilen</p><h2>' + esc(spieler) + '</h2><pre class="fb-teilen-text">' + esc(text) + '</pre><div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="modal-zu">Schließen</button></div>', true, true);
  }

  function kartenPosText(p) {
    const s = String(p || "");
    if (/^PROFI #/.test(s)) return "Profi #" + s.slice(7);
    if (s === "HAUSMARKE") return "Hausmarke";
    if (s === "TRAININGS-BOT") return "Trainings-Bot";
    return s;
  }

  function botKarteHtml(karte, frei, gross) {
    const cls = "bk-karte bk-" + karte.art + (frei ? " bk-frei" : " bk-gesperrt") + (gross ? " bk-gross" : "");
    const unter = [karte.land, karte.spitzname].filter(Boolean).join(" · ");
    if (gross) {
      const werte = karte.werte.map(function (w) {
        return '<div class="bk-wert"><small>' + esc(w.label) + '</small><b>' + (frei ? esc(w.text) : "–") + '</b></div>';
      }).join("");
      return '<div class="' + cls + '">' +
        '<div class="bk-kopf"><b class="bk-rating">' + karte.rating + '</b><span class="bk-pos">' + esc(kartenPosText(karte.position)) + '</span></div>' +
        '<div class="bk-name">' + esc(karte.name) + '</div>' +
        '<div class="bk-sub">' + esc(unter || karte.artName) + '</div>' +
        '<div class="bk-werte">' + werte + '</div>' +
        '<div class="bk-fuss">' + (frei ? 'Freigeschaltet' + (karte.quelle ? ' · ' + esc(karte.quelle) : '') : 'Gesperrt · Schlage ' + esc(karte.name) + ' in einem Leg') + '</div>' +
        (karte.profil ? '<p class="bk-profil">' + esc(karte.profil) + '</p>' : '') +
        (karte.naeherung ? '<p class="bk-hinweis">≈ ' + esc(karte.naeherungHinweis || 'Werte aus Elo und Doppelstärke geschätzt') + '</p>' : '') +
        '<p class="bk-elo">Elo ' + karte.elo + ' · ' + esc(karte.artName) + (karte.stufeName ? ' · ' + esc(karte.stufeName) : '') + '</p>' +
      '</div>';
    }
    const kurz = karte.werte.slice(0, 3).map(function (w) {
      return '<span><small>' + esc(w.label.split("-")[0]) + '</small><b>' + (frei ? esc(w.text) : "–") + '</b></span>';
    }).join("");
    return '<button type="button" class="' + cls + '" data-aktion="karte-oeffnen" data-wert="' + esc(karte.id) + '" aria-label="' + esc(karte.name + (frei ? " – Karte ansehen" : " – gesperrt, Karte ansehen")) + '">' +
      '<span class="bk-kopf"><b class="bk-rating">' + karte.rating + '</b><span class="bk-pos">' + esc(kartenPosText(karte.position)) + '</span></span>' +
      '<span class="bk-name">' + esc(karte.name) + '</span>' +
      '<span class="bk-sub">' + esc(unter || karte.artName) + '</span>' +
      '<span class="bk-kurz">' + kurz + '</span>' +
      '<span class="bk-fuss">' + (frei ? 'Freigeschaltet' : 'Gesperrt') + '</span>' +
    '</button>';
  }

  function botKartenHtml() {
    const karten = L.botKarten();
    const freiMap = L.normalisiereBotKarten(S.daten.botKarten).frei;
    const anzahl = karten.filter(function (k) { return !!freiMap[k.id]; }).length;
    const filter = S.botFilter || "alle";
    const sichtbar = karten.filter(function (k) { return filter === "alle" || k.art === filter; });
    const chips = [["alle", "Alle"], ["pro", "Profi-Bots"], ["reihe", "Hausmarken"], ["standard", "Trainings-Bots"]].map(function (f) {
      return '<button type="button" class="seg ' + (filter === f[0] ? "aktiv" : "") + '" data-aktion="bots-filter" data-wert="' + f[0] + '">' + f[1] + '</button>';
    }).join("");
    return '<section class="start start-bots"><div class="setup-kopf">' +
      '<button type="button" class="zurueck" data-aktion="start-zurueck" aria-label="Zurück zur Übersicht">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Bots</p><div class="titel-zeile"><h1>Kartensammlung</h1></div>' +
      '<p class="unter">Jeder Bot hat eine Spielerkarte wie bei FIFA Ultimate Team. Schlage einen Bot in einem Leg – dann gehört seine Karte dir.</p></div></div>' +
      '<div class="karte bk-sammlung-kopf"><div class="bk-fortschritt"><span class="fb-label">FREIGESCHALTET</span><b>' + anzahl + ' / ' + karten.length + '</b></div>' +
      '<div class="fb-balken"><i style="width:' + Math.round(anzahl / Math.max(1, karten.length) * 100) + '%"></i></div>' +
      '<div class="segmente bk-filter">' + chips + '</div></div>' +
      '<div class="bk-raster">' + sichtbar.map(function (k) { return botKarteHtml(k, !!freiMap[k.id], false); }).join("") + '</div>' +
      '<p class="start-tipp">Die Werte kommen aus den echten Bot-Daten: Elo, Streuung, Doppel- und Checkout-Qualität sowie bei den Pro-Bots Average, 180-Rate und Checkout-Quote.</p></section>';
  }

  function botKarteGrossOeffnen(name) {
    const karte = L.botKarten().find(function (k) { return k.id === name; });
    if (!karte) return;
    const frei = L.botKarteFrei(S.daten.botKarten, karte.id);
    modal(botKarteHtml(karte, frei, true) + '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="modal-zu">Schließen</button></div>', true, true);
  }

  function geistWahlHtml() {
    const modus = S.modus === "clock-doppel" ? "clock" : S.modus;
    const spieler = (S.auswahl.find(function (p) { return !p.bot; }) || {}).name || aktiverSpielerName();
    const set = S.dartSetWahl || "";
    const start = modus === "x01" ? (Number(S.start) || 501) : null;
    const ghosts = S.daten.ghosts || {};
    const passend = Object.keys(ghosts).map(function (k) { return ghosts[k]; }).filter(function (g) {
      return g && g.spieler === spieler && g.modus === modus && (g.dartSet || "") === set &&
        (start == null || Number(g.start) === start);
    });
    const optionen = '<option value="">Ohne Geist</option>' + passend.map(function (g) {
      return '<option value="' + esc(g.key) + '"' + (S.geistWahl === g.key ? " selected" : "") + '>' + esc(g.spieler + " · " + g.darts + " Darts · Ø " + fmtZahl(g.durchschnitt || 0, 1)) + '</option>';
    }).join("");
    return '<div class="optionen-zeile geist-zeile"><span class="label">Geist-Leg <small class="legende-klein">(bester Leg als Geist)</small></span>' +
      '<select id="geistWahl" class="eingabe set-wahl"' + (passend.length ? "" : " disabled") + '>' + optionen + '</select></div>' +
      '<p class="hinweis geist-hinweis">' + (passend.length
        ? 'Der Geist läuft im Spiel parallel mit – nach jedem Dart siehst du seinen Rest und am Ende, ob du ihn geschlagen hast.'
        : 'Noch kein Geist für ' + esc(spieler) + ' · ' + esc(L.MODUS_NAME[modus] || modus) + ' · ' + esc(dartSetName(set)) + '. Spiele ein Leg, um deinen besten Leg als Geist zu speichern.') + '</p>';
  }

  function geistPanelHtml(spiel) {
    const g = spiel && spiel.geist;
    if (!g) return "";
    const idx = spiel.spieler.findIndex(function (p) { return p.name === g.spieler; });
    if (idx < 0) return "";
    const leg = spiel.leg || 1;
    let darts = L.ghostDartsAusLog(spiel, idx, leg);
    if (spiel.aktiv === idx && Array.isArray(spiel.aufnahme)) darts = darts.concat(spiel.aufnahme);
    const p = spiel.spieler[idx];
    const istX01 = spiel.modus === "x01" || spiel.modus === "elimination";
    const startRest = istX01 ? (Number(p.startPunkte || (spiel.einstellungen && spiel.einstellungen.start)) || 501) : null;
    const stand = L.ghostStand(g, darts, startRest);
    const diffText = stand.diff == null ? "" : stand.diff === 0 ? "Gleichauf mit dem Geist" : stand.diff > 0 ? stand.diff + " Punkte hinter dem Geist" : Math.abs(stand.diff) + " Punkte vor dem Geist";
    const chips = g.dartsListe.slice(0, Math.max(stand.darts, 1)).map(function (d, i) {
      return '<span class="' + (i < stand.darts ? "an" : "") + '">' + esc(d.label) + (d.rest != null ? " · " + d.rest : "") + '</span>';
    }).join("");
    return '<div class="fb-geist-panel"><div class="fb-geist-kopf"><span class="fb-label">GHOST-LEG</span><b>' + esc(g.spieler) + ' · Best-Leg ' + g.darts + ' Darts</b>' +
      '<span class="fb-geist-stand">' + (istX01 ? "Geist-Rest " + (stand.ghostRest != null ? stand.ghostRest : "–") + " · Rest " + esc(g.spieler) + " " + (stand.eigenerRest != null ? stand.eigenerRest : "–") : "Geist nach " + stand.darts + " Darts") + '</span></div>' +
      (diffText ? '<p class="fb-geist-diff">' + esc(diffText) + '</p>' : '') +
      '<div class="fb-geist-darts">' + chips + '</div></div>';
  }

  function geistErgebnisHtml(spiel) {
    if (!spiel || !spiel.geist || !spiel.geistErgebnis) return "";
    const e = spiel.geistErgebnis;
    const g = spiel.geist;
    const rows = (e.vergleich || []).map(function (v) {
      return '<tr><td>' + v.nr + '</td><td>' + esc(v.ghostDarts) + '</td><td>' + (v.ghostRest != null ? v.ghostRest : "–") + '</td><td>' + esc(v.eigeneDarts) + '</td><td>' + (v.eigenerRest != null ? v.eigenerRest : "–") + '</td><td>' + (v.diff == null ? "–" : (v.diff > 0 ? "+" + v.diff : v.diff)) + '</td></tr>';
    }).join("");
    return '<div class="fb-geist-ergebnis ' + e.status + '"><span class="fb-label">GHOST-LEG</span><h3>' + esc(e.titel) + '</h3>' +
      '<p>' + esc(g.spieler) + ' · Best-Leg ' + g.darts + ' Darts · dein Leg ' + e.eigeneDarts + ' Darts</p>' +
      (rows ? '<div class="stat-rahmen"><table class="statistik fb-geist-tabelle"><thead><tr><th>Aufnahme</th><th>Geist</th><th>Rest</th><th>Du</th><th>Rest</th><th>Diff</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '') + '</div>';
  }

  function nachWurfLokal(spielVorher, r) {
    if (!r || !r.spiel || !S.daten) return;
    if (r.ereignis !== "leg" && r.ereignis !== "spiel") return;
    const legNr = spielVorher && spielVorher.leg ? spielVorher.leg : 1;
    const dartSet = spielVorher && spielVorher.dartSet && spielVorher.dartSet.id ? spielVorher.dartSet.id : "";
    if (r.spiel.geist) {
      const idx = r.spiel.spieler.findIndex(function (p) { return p.name === r.spiel.geist.spieler; });
      if (idx >= 0) {
        const darts = L.ghostDartsAusLog(r.spiel, idx, legNr);
        const gewonnen = !!(r.ergebnis && r.ergebnis.legGewinner === idx);
        r.spiel.geistErgebnis = Object.assign({
          leg: legNr, spieler: r.spiel.geist.spieler, eigeneDarts: darts.length, ghostDarts: r.spiel.geist.darts,
          vergleich: L.ghostVergleichAufnahmen(r.spiel.geist, darts)
        }, L.ghostErgebnis(r.spiel.geist, darts, gewonnen));
      }
    }
    let neuerGeist = false;
    (r.spiel.spieler || []).forEach(function (p, i) {
      if (p.bot) return;
      const k = L.ghostAusSpiel(r.spiel, i, legNr, dartSet);
      if (k && L.ghostSpeichern(S.daten, k)) neuerGeist = true;
    });
    if (neuerGeist) tonSpielen("bestesLeg");
    // Bot-Karten: Ein Leg-Sieg gegen einen Bot schaltet dessen Spielerkarte frei.
    const gIdx = r.ergebnis && typeof r.ergebnis.legGewinner === "number" ? r.ergebnis.legGewinner : null;
    if (gIdx != null && r.spiel.modus !== "x01-teams") {
      const gw = r.spiel.spieler[gIdx];
      if (gw && !gw.bot && !L.istBotName(gw.name)) {
        const neuKarten = [];
        (r.spiel.spieler || []).forEach(function (p) {
          if (!p || !(p.bot || L.istBotName(p.name))) return;
          const res = L.botKarteFreischalten(S.daten.botKarten, p.name, { datum: new Date().toISOString(), modus: r.spiel.modus });
          if (res.neu) {
            S.daten.botKarten = res.daten;
            neuKarten.push(res.karte ? res.karte.name : p.name);
          }
        });
        if (neuKarten.length) toast("Bot-Karte freigeschaltet: " + neuKarten.join(", "));
      }
    }
  }

  function startHtml() {
    if (S.startAnsicht === "daily") return dailyHtml();
    if (S.startAnsicht === "pokal") return pokalHtml();
    if (S.startAnsicht === "saison") return saisonHtml();
    if (S.startAnsicht === "drills") return drillsHtml();
    if (S.startAnsicht === "setup") return startSetupHtml();
    if (S.startAnsicht === "kat") return startKategorieHtml();
    if (S.startAnsicht === "variante") return startVarianteHtml();
    if (S.startAnsicht === "scorer") return startScorerHtml();
    if (S.startAnsicht === "bots") return botKartenHtml();
    return startHomeHtml();
  }

  function startVarianteHtml() {
    return '<section class="start start-kategorie">' +
      '<div class="setup-kopf">' +
        '<button type="button" class="zurueck" data-aktion="start-zurueck" aria-label="Zurück zur Übersicht">' + ICONS.zurueck + '</button>' +
        '<div class="setup-titel"><p class="ueber">Cricket</p><div class="titel-zeile"><h1>Cricket-Variante</h1>' +
          '<button type="button" class="info-knopf" data-aktion="info" data-wert="cricket-varianten" aria-label="Cricket-Varianten erklären">' + ICONS.info + '</button></div>' +
          '<p class="unter">Wähle eine Variante.</p></div>' +
      '</div>' +
      '<div class="home-modi kat-modi">' +
        '<button type="button" class="modus-zeile mz-cricket" data-aktion="cricket-variante" data-wert="standard">' +
          '<span class="mz-ico" aria-hidden="true">' + ICONS.cricket + '</span>' +
          '<span class="mz-text"><span class="mz-titel">Standard</span><span class="mz-sub">Felder schließen und die meisten Punkte sammeln</span></span>' +
          '<span class="mz-pfeil" aria-hidden="true">' + ICONS.pfeil + '</span></button>' +
        '<button type="button" class="modus-zeile mz-cricket" data-aktion="cricket-variante" data-wert="cutthroat">' +
          '<span class="mz-ico" aria-hidden="true">' + ICONS.cricket + '</span>' +
          '<span class="mz-text"><span class="mz-titel">Cut Throat</span><span class="mz-sub">Gegnern Strafpunkte geben – die wenigsten Punkte gewinnen</span></span>' +
          '<span class="mz-pfeil" aria-hidden="true">' + ICONS.pfeil + '</span></button>' +
      '</div>' +
      '<p class="start-tipp">Beide Varianten gehen mit 2 bis 8 Spielern, mit Bots oder Freunden.</p>' +
    '</section>';
  }

  function startHomeHtml() {
    return '<section class="home fb-home">' +
      '<div class="fb-hero">' +
        '<img class="fb-logo" src="flightbull-mark-white.svg" alt="FlightBull Logo">' +
        '<div class="fb-hero-text"><p class="fb-wort">FLIGHTBULL</p>' +
        '<p class="fb-unter">Dart Scorer · Version ' + VERSION + '</p></div>' +
      '</div>' +
      weiterKarteHtml() +
      '<div class="fb-start-kopf"><h1>Spiel starten</h1><p>Wähle einen Modus und wirf los.</p></div>' +
      '<div class="home-modi fb-modi">' +
        modusZeile("x01") + modusZeile("cricket") + kategorieZeile("training") + kategorieZeile("group") +
      '</div>' +
      '<h2 class="fb-abschnitt">Weitere Modi</h2>' +
      '<div class="home-modi fb-mehr">' +
        '<button type="button" class="modus-zeile wurf-einstieg" data-aktion="wurf-oeffnen">' +
          '<span class="mz-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.4"/><path d="M5 20l3-4 4 2 4-7"/><path d="M12 9l4 2 3-3"/></svg></span>' +
          '<span class="mz-text"><span class="mz-titel">Wurf-Analyse</span><span class="mz-sub">Skelett, Handpfad &amp; Tipps zur Wurfbewegung · Kamera</span></span>' +
          '<span class="mz-pfeil" aria-hidden="true">' + ICONS.pfeil + '</span>' +
        '</button>' +
        '<button type="button" class="modus-zeile pokal-einstieg" data-aktion="pokal-oeffnen">' +
          '<span class="mz-ico" aria-hidden="true">' + ICONS.pokal + '</span>' +
          '<span class="mz-text"><span class="mz-titel">K.o.-Turnier</span><span class="mz-sub">4 oder 8 Spieler · Bots &amp; Freunde · Bracket &amp; Karte · lokal</span></span>' +
          '<span class="mz-pfeil" aria-hidden="true">' + ICONS.pfeil + '</span>' +
        '</button>' +
        '<button type="button" class="modus-zeile saison-einstieg" data-aktion="saison-oeffnen">' +
          '<span class="mz-ico" aria-hidden="true">' + ICONS.pokal + '</span>' +
          '<span class="mz-text"><span class="mz-titel">Saison-Liga</span><span class="mz-sub">Tabelle, Spielplan &amp; Saison-Karte für Freunde · lokal</span></span>' +
          '<span class="mz-pfeil" aria-hidden="true">' + ICONS.pfeil + '</span>' +
        '</button>' +
        '<button type="button" class="modus-zeile online-einstieg" data-aktion="online-oeffnen">' +
          '<span class="mz-ico" aria-hidden="true">' + ICONS.online + '</span>' +
          '<span class="mz-text"><span class="mz-titel">Online spielen</span><span class="mz-sub">Online-Raum &amp; Live-Lobby für die Gruppe · Beta</span></span>' +
          '<span class="mz-pfeil" aria-hidden="true">' + ICONS.pfeil + '</span>' +
        '</button>' +
        '<button type="button" class="modus-zeile bots-einstieg" data-aktion="bots-oeffnen">' +
          '<span class="mz-ico" aria-hidden="true">' + ICONS.training + '</span>' +
          '<span class="mz-text"><span class="mz-titel">Bots &amp; Karten</span><span class="mz-sub">Spielerkarten der Bots · per Leg-Sieg freischalten</span></span>' +
          '<span class="mz-pfeil" aria-hidden="true">' + ICONS.pfeil + '</span>' +
        '</button>' +
      '</div>' +
      '<h2 class="fb-abschnitt">Dein Fortschritt</h2>' +
      fortschrittKarteHtml() +
      dailyKarteHtml() +
      wochenzieleKarteHtml() +
      drillsKarteHtml() +
      wrappedEinstiegHtml() +
      '<button type="button" class="modus-zeile fb-scorer-zeile" data-aktion="scorer-oeffnen">' +
        '<span class="mz-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/></svg></span>' +
        '<span class="mz-text"><span class="mz-titel">Live-Scanner</span><span class="mz-sub">Kamera wählen und Würfe automatisch eintragen lassen</span></span>' +
        '<span class="mz-pfeil" aria-hidden="true">' + ICONS.pfeil + '</span>' +
      '</button>' +
      '<p class="fb-fussnote">Der Live-Scanner ist optional. Alle Modi funktionieren auch von Hand.</p>' +
    '</section>';
  }

  function scorerLetzterText(w) {
    if (!w || typeof w !== "object") return "Noch kein Wurf.";
    const text = L.scorerWurfText(w) || "Wurf";
    const k = w.koordinaten || {};
    const pos = (typeof k.x_mm === "number" && typeof k.y_mm === "number")
      ? " · x " + fmtZahl(k.x_mm, 1) + " mm / y " + fmtZahl(k.y_mm, 1) + " mm" : "";
    return text + pos + (w.synthetisch ? " · synthetisch" : "");
  }

  function scorerMesswerteHtml(m) {
    if (!m || typeof m !== "object") return '<p class="hinweis">Noch keine Messwerte geladen.</p>';
    const p = m.positionsfehler_mm || {};
    return '<div class="scorer-mess">' +
      '<div class="scorer-mess-haupt">' +
        '<div><b>' + esc(m.korrekt) + '/' + esc(m.anzahl) + '</b><small>KORREKT ERKANNT</small></div>' +
        '<div><b>' + fmtZahl(m.quote_prozent, 1) + ' %</b><small>QUOTE</small></div>' +
        '<div><b>' + esc(m.nicht_erkannt) + '</b><small>NICHT ERKANNT</small></div>' +
      '</div>' +
      '<div class="scorer-mess-zeilen">' +
        '<span>Positionsfehler Mittel <b>' + fmtZahl(p.mittel, 2) + ' mm</b></span>' +
        '<span>Median <b>' + fmtZahl(p.median, 2) + ' mm</b></span>' +
        '<span>Maximum <b>' + fmtZahl(p.max, 2) + ' mm</b></span>' +
        '<span>Reprojektion <b>' + fmtZahl(m.reprojektionsfehler_mm, 2) + ' mm</b></span>' +
      '</div>' +
      '<p class="scorer-synthetisch">' + esc(m.hinweis || "Synthetische Messwerte – keine echten Kameras.") + '</p>' +
    '</div>';
  }

  function startScorerHtml() {
    const quelle = HANDY ? "Rückkamera oder eine andere Kamera des Handys" : "Laptop-Webcam oder USB-Webcam";
    return '<section class="start start-scorer">' +
      '<div class="setup-kopf">' +
        '<button type="button" class="zurueck" data-aktion="start-zurueck" aria-label="Zurück zur Übersicht">' + ICONS.zurueck + '</button>' +
        '<div class="setup-titel"><p class="ueber">Kamera</p><div class="titel-zeile"><h1>Live-Scanner</h1></div>' +
          '<p class="unter">Würfe direkt mit der Kamera erkennen – einfach starten, ohne Adresse und ohne Zusatzsoftware.</p></div>' +
      '</div>' +
      '<div class="karte fb-live-start">' +
        '<span class="fb-label">LIVE-SCANNER</span>' +
        '<h2>In drei Schritten startklar</h2>' +
        '<ol class="fb-live-start-schritte">' +
          '<li><b>Kamera wählen</b> – ' + quelle + '.</li>' +
          '<li><b>Einmal ausrichten</b> – „Neu ausrichten“: 20 oben, 6 rechts, 3 unten, 11 links antippen, dann das leere Board bestätigen.</li>' +
          '<li><b>Loslegen</b> – Die Einrichtung wird je Kamera gespeichert.</li>' +
        '</ol>' +
        '<div class="knopfreihe">' +
          '<button type="button" class="knopf gold gross" data-aktion="live-scannen">Live-Scanner starten</button>' +
          '<button type="button" class="knopf leise" data-aktion="scannen">' + (HANDY ? "Foto scannen" : "Würfe scannen") + '</button>' +
          '<button type="button" class="knopf leise" data-aktion="wurf-oeffnen">Wurf-Analyse</button>' +
        '</div>' +
        '<p class="legende-klein">Pause, Weiter, Kamera wechseln und Handeingabe gehen jederzeit. Ohne laufendes Spiel ist der Scanner nur Vorschau.</p>' +
      '</div>' +
      '<p class="start-tipp">Fällt die Erkennung aus, kannst du jeden Wurf weiter von Hand eintragen.</p>' +
    '</section>';
  }

  function startKategorieHtml() {
    const key = KATEGORIEN[S.kategorie] ? S.kategorie : "training";
    const k = KATEGORIEN[key];
    const tipp = key === "group"
      ? "Elimination braucht 3 bis 8 Spieler. Killer und Shanghai gehen mit 2 bis 8 Spielern, X01 Teams mit 4 oder 6."
      : "Jeder Modus geht allein, gegen Bots oder mit Freunden.";
    return '<section class="start start-kategorie">' +
      '<div class="setup-kopf">' +
        '<button type="button" class="zurueck" data-aktion="start-zurueck" aria-label="Zurück zur Übersicht">' + ICONS.zurueck + '</button>' +
        '<div class="setup-titel"><p class="ueber">Kategorie</p><div class="titel-zeile"><h1>' + k.titel + '</h1>' +
          '<button type="button" class="info-knopf" data-aktion="info" data-wert="' + key + '" aria-label="' + esc(k.titel) + ' erklären">' + ICONS.info + '</button></div>' +
          '<p class="unter">' + k.unter + "</p></div>" +
      '</div>' +
      '<div class="home-modi kat-modi">' + k.modi.map(modusZeile).join("") +
        (key === "training"
          ? '<button type="button" class="modus-zeile mz-aufwaerm" data-aktion="aufwaerm-start"><span class="mz-ico" aria-hidden="true">' + ICONS.clock + '</span><span class="mz-text"><span class="mz-titel">Aufwärm-Timer</span><span class="mz-sub">20 Darts auf die 20, Doppel-Training, Countdown und Trefferquote</span></span><span class="mz-pfeil" aria-hidden="true">' + ICONS.pfeil + '</span></button>'
          : "") + '</div>' +
      (key === "training" && (S.daten.aufwaermBerichte || []).length
        ? '<p class="start-tipp">Letzte Aufwärm-Runde: ' + esc(datum(S.daten.aufwaermBerichte[0].datum, true)) + ' · ' + quoteProzent(S.daten.aufwaermBerichte[0].quote) + ' % Treffer (' + S.daten.aufwaermBerichte[0].treffer + '/' + S.daten.aufwaermBerichte[0].darts + ')</p>'
        : "") +
      '<p class="start-tipp">' + tipp + '</p>' +
    '</section>';
  }

  function teamVorschauHtml() {
    const a = [];
    const b = [];
    S.auswahl.forEach(function (p, i) { (i % 2 === 0 ? a : b).push(p.name); });
    return "Team A: " + (a.join(", ") || "–") + " · Team B: " + (b.join(", ") || "–");
  }

  function dartSetWahlHtml() {
    const sets = S.daten.dartSets || [];
    const optionen = '<option value="">Ohne Dart-Set</option>' + sets.map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (S.dartSetWahl === x.id ? " selected" : "") + '>' + esc(x.name) + (x.art === "leih" ? " (geliehen)" : "") + '</option>';
    }).join("");
    return '<div class="optionen-zeile dart-set-zeile"><span class="label">Dart-Set <small class="legende-klein">(Statistik pro Set)</small></span>' +
      '<select id="dartSetWahl" class="eingabe set-wahl">' + optionen + '</select></div>' +
      (sets.length ? "" : '<p class="hinweis">Noch keine Dart-Sets angelegt – unter „Ich“ → „Dart-Sets“ kannst du eigene oder geliehene Darts benennen.</p>');
  }

  function startSetupHtml() {
    const info = MODUS_INFO[S.modus] || MODUS_INFO.x01;
    const istTeam = S.modus === "x01-teams";
    const istElim = S.modus === "elimination";
    const istCricket = S.modus === "cricket";
    const istClock = S.modus === "clock" || S.modus === "clock-doppel";
    const festeFolge = L.istFesterModus(S.modus);
    const anzahl = S.auswahl.length;
    const menschen = S.auswahl.filter(function (p) { return !p.bot; }).length;
    const bots = anzahl - menschen;
    let hilfe = "";
    let gesperrt = false;
    if (!menschen) {
      gesperrt = true;
      hilfe = "Wähle deinen Namen aus oder tippe auf „Alleine gegen Bot“.";
    } else if (istElim && anzahl < 3) {
      gesperrt = true;
      hilfe = "Elimination braucht 3 bis 8 Spieler.";
    } else if (istTeam && anzahl !== 4 && anzahl !== 6) {
      gesperrt = true;
      hilfe = "X01 Teams braucht 4 oder 6 Spieler (zwei Teams zu zweit oder zu dritt).";
    } else if (anzahl < 2) {
      gesperrt = true;
      hilfe = "Noch 1 Spieler oder Bot hinzufügen.";
    }
    const zaehler = menschen + bots
      ? menschen + " Mensch" + (menschen === 1 ? "" : "en") + (bots ? " · " + bots + " Bot" + (bots === 1 ? "" : "s") : "")
      : "Noch niemand ausgewählt.";
    const hcAktiv = S.modus === "x01" && handicapAktiv();
    let tipp = "Im Spiel tippst du die Zahl an. Für Doppel oder Dreifach tippst du vorher auf „Doppel“ oder „Dreifach“. 25 = Bull, 50 = D-Bull, 0 = daneben.";
    if (S.modus === "clock" || S.modus === "clock-doppel") tipp = "Im Spiel tippst du die Zahl an, die du getroffen hast. Das aktuelle Ziel ist gold markiert, am Ende zählt 25 oder 50 als Bull.";
    else if (S.modus === "training121") tipp = "Im Spiel tippst du jeden Dart ein. Der Finish-Vorschlag zeigt dir einen Weg zum Checkout – Rest und Doppel musst du selbst treffen.";
    else if (S.modus === "bobs27") tipp = "Im Spiel zählt nur ein Treffer auf das aktuelle Doppel (mit „Doppel“ vorher aktivieren). Bull und D-Bull zählen in der Bull-Runde.";
    else if (S.modus === "catch40") tipp = "Im Spiel tippst du jeden Dart ein. Double-Out ist Pflicht; der Finish-Vorschlag hilft beim Checkout.";
    else if (S.modus === "shanghai") tipp = "Im Spiel zählt nur die gold markierte Zielzahl. Single, Doppel und Triple in einer Aufnahme ergeben ein Shanghai.";
    else if (S.modus === "elimination") tipp = "Im Spiel tippst du die Zahlen direkt an. Triff genau den Rest eines Gegners, um ihn auf 501 zurückzuwerfen.";
    else if (S.modus === "killer") tipp = "Im Spiel tippst du die Zahlen direkt an. Für mehr Schaden tippst du vorher auf „Doppel“ oder „Dreifach“.";
    else if (istTeam) tipp = "Im Spiel tippst du die Zahlen direkt an. Die Teamkollegen wechseln sich bei jeder Aufnahme ab.";
    let regel = "";
    if (S.modus === "clock-doppel" || (istClock && S.clockNurDoppel)) {
      regel = '<p class="hinweis regel-text">Nur Doppel zählen: D1 bis D20, danach D-Bull. Jeder Treffer bringt genau einen Schritt.</p>';
    } else if (istClock) {
      regel = '<p class="hinweis regel-text">Jeder Ring zählt: 1 bis 20 der Reihe nach, am Ende Bull. Das aktuelle Ziel ist gold markiert.</p>';
    } else if (istCricket) {
      regel = S.cricketVariante === "cutthroat"
        ? '<p class="hinweis regel-text">Cut Throat: 20 bis 15 und Bull schließen. Treffer auf bereits geschlossene Felder geben offenen Gegnern Strafpunkte. Wer alle Felder zu hat, beendet das Spiel – die wenigsten Punkte gewinnen.</p>'
        : '<p class="hinweis regel-text">20 bis 15 und Bull schließen: drei Treffer pro Feld, danach Punkte sammeln, solange ein Gegner das Feld offen hat.</p>';
    } else if (S.modus === "killer") {
      regel = '<p class="hinweis regel-text">5 Leben pro Spieler. Die eigene Zahl wird der Reihe nach vergeben: 20, 19, 18 … Einfach = 1, Doppel = 2, Dreifach = 3 Leben Schaden. Wer keine Leben mehr hat, ist raus.</p>';
    } else if (istElim) {
      regel = '<p class="hinweis regel-text">501 mit Double-Out für 3 bis 8 Spieler. Trifft ein Dart genau den Rest eines Gegners, wird dieser auf 501 zurückgesetzt. Wer zuerst auf null wirft, gewinnt.</p>';
    } else if (istTeam) {
      regel = '<p class="hinweis regel-text">301/501 mit Double-Out. Zwei Teams teilen sich je einen Punktestand. Die Spieler werfen abwechselnd, der Anwurf rotiert von Leg zu Leg. Zählt nicht in Spielerstatistik und Rangliste.</p>' +
        (anzahl === 4 || anzahl === 6 ? '<p class="hinweis regel-text">' + teamVorschauHtml() + '</p>' : "");
    } else if (S.modus === "training121") {
      regel = '<p class="hinweis regel-text">9 Darts pro Zahl auf ein Doppel. Checkst du, geht es eine Zahl hoch. Verfehlst du, gilt deine Einstellung unten. 10 Versuche pro Spieler, Ergebnis ist die höchste gecheckte Zahl.</p>';
    } else if (S.modus === "bobs27") {
      regel = '<p class="hinweis regel-text">D1 bis D20 und Bull, je 3 Darts. Treffer auf das Doppel bringen den doppelten Wert, drei Fehlwürfe kosten ihn. Start: 27 Punkte.</p>';
    } else if (S.modus === "catch40") {
      regel = '<p class="hinweis regel-text">Checkouts 61 bis 100 mit Double-Out, max. 6 Darts (zwei Aufnahmen). 2 Darts = 3 Punkte, 3 Darts = 2, 4 bis 6 Darts = 1; die 99 bringt bei 3 Darts 3 Punkte. Maximal 120 Punkte.</p>';
    } else if (S.modus === "shanghai") {
      regel = '<p class="hinweis regel-text">20 Runden: Ziel ist die Zahl der Runde (1 bis 20). Single, Doppel und Triple derselben Zahl in einer Aufnahme = Shanghai und sofortiger Sieg. Sonst gewinnt die höchste Punktzahl.</p>';
    }
    let optionen = "";
    if (S.modus === "x01" || istTeam) optionen += x01Optionen();
    if (S.modus === "x01") optionen += handicapOptionenHtml();
    if (istCricket) {
      optionen += '<div class="optionen-zeile"><span class="label">Variante</span><div class="segmente">' +
        '<button type="button" class="seg ' + (S.cricketVariante !== "cutthroat" ? "aktiv" : "") + '" data-aktion="cricket-variante-set" data-wert="standard">Standard</button>' +
        '<button type="button" class="seg ' + (S.cricketVariante === "cutthroat" ? "aktiv" : "") + '" data-aktion="cricket-variante-set" data-wert="cutthroat">Cut Throat</button>' +
      '</div></div>';
    }
    if (istClock) {
      const doppelAn = S.modus === "clock-doppel" || S.clockNurDoppel;
      optionen += '<div class="optionen-zeile"><span class="label">Variante</span><div class="segmente">' +
        '<button type="button" class="seg ' + (!doppelAn ? "aktiv" : "") + '" data-aktion="clock-variante" data-wert="ring">Jeder Ring zählt</button>' +
        '<button type="button" class="seg ' + (doppelAn ? "aktiv" : "") + '" data-aktion="clock-variante" data-wert="doppel">Nur Doppel</button>' +
      '</div></div>';
    }
    if (S.modus === "training121") {
      optionen += '<div class="optionen-zeile"><span class="label">Bei Fehlwurf</span><div class="segmente">' +
        '<button type="button" class="seg ' + (S.verfehlt121 !== "bleiben" ? "aktiv" : "") + '" data-aktion="verfehlt" data-wert="zurueck">Zurückfallen</button>' +
        '<button type="button" class="seg ' + (S.verfehlt121 === "bleiben" ? "aktiv" : "") + '" data-aktion="verfehlt" data-wert="bleiben">Bleiben</button>' +
      '</div></div>';
    }
    optionen += setupWurfbildHtml();
    if (!festeFolge) {
      optionen += '<div class="optionen-zeile"><span class="label">Spielform</span>' +
        '<div class="segmente">' +
          [1, 2, 3].map(function (n) {
            return '<button type="button" class="seg ' + (S.legs === n ? "aktiv" : "") + '" data-aktion="legs" data-wert="' + n + '">' +
              (n === 1 ? "Ein Leg" : n === 2 ? "Best of 3" : "Best of 5") + "</button>";
          }).join("") +
        "</div>" +
      "</div>";
    }
    if (istTeam) {
      optionen += '<div class="optionen-zeile"><span class="label">Elo zählen</span><span class="legende-klein">Team-Spiele zählen nicht in Spielerstatistik und Rangliste.</span></div>';
    } else if (hcAktiv) {
      optionen += '<div class="optionen-zeile"><span class="label">Elo zählen</span><span class="legende-klein">Handicap-Spiel: immer ohne Elo, zählt nicht für die Rangliste.</span></div>' +
        '<p class="hinweis elo-aus-hinweis">Handicap aktiv: Das Ergebnis kommt in Verlauf und Statistik (als Spiel ohne Elo gekennzeichnet), aber nicht in die Rangliste.</p>';
    } else {
      optionen += '<div class="optionen-zeile"><span class="label">Elo zählen <small class="legende-klein">(Rangliste und Ligen)</small></span>' +
        schalterHtml(S.eloAktiv, "elo-toggle", { label: "Elo zählen" }) + "</div>" +
        (S.eloAktiv ? "" : '<p class="hinweis elo-aus-hinweis">Ohne Elo: Das Spiel landet im Verlauf und in der Statistik, verändert aber nicht die Rangliste.</p>');
    }
    return '<section class="start start-setup">' +
      '<div class="setup-kopf">' +
        '<button type="button" class="zurueck" data-aktion="start-zurueck" aria-label="Zurück">' + ICONS.zurueck + '</button>' +
        '<div class="setup-titel"><p class="ueber">Spiel vorbereiten</p><div class="titel-zeile"><h1>' + info.titel + '</h1>' +
          '<button type="button" class="info-knopf" data-aktion="info" data-wert="' + setupInfoKey() + '" aria-label="Regeln von ' + esc(info.titel) + ' erklären">' + ICONS.info + '</button></div>' +
          '<p class="unter">' + info.text + "</p></div>" +
      '</div>' +
      '<div class="karte start-karte">' +
        '<div class="start-schritt">' +
          '<div class="schritt-kopf"><span class="schritt-nr" aria-hidden="true">1</span><h2>Spieler</h2></div>' +
          '<div class="chips fb-spieler-liste">' + startSpielerChips() + "</div>" +
          '<div class="zeile"><input class="eingabe" id="neuerName" maxlength="18" placeholder="Neuer Name" autocomplete="off" value="' + esc(S.eingabeName) + '">' +
          '<button type="button" class="knopf" data-aktion="name-add" data-ziel="start">Hinzufügen</button></div>' +
          '<div class="solo-zeile">' +
            '<button type="button" class="knopf solo-knopf" data-aktion="solo-bot">' + ICONS.bot + '<span>Alleine gegen Bot</span></button>' +
            '<span class="legende-klein">' + esc(zaehler) + '</span>' +
          "</div>" +
          botLeiste("start") +
          '<p class="hinweis start-hinweis">Tippe 1 bis 8 Namen an und füge bei Bedarf Bots hinzu. Die Zahlen zeigen die Wurfreihenfolge.</p>' +
        "</div>" +
        '<div class="start-schritt">' +
          '<div class="schritt-kopf"><span class="schritt-nr" aria-hidden="true">2</span><h2>Regeln</h2></div>' +
          regel +
          '<div class="optionen">' + optionen + dartSetWahlHtml() + geistWahlHtml() + "</div>" +
        "</div>" +
        '<div class="start-fuss">' +
          '<button type="button" class="knopf gold gross fb-start-knopf" data-aktion="spiel-starten" ' + (gesperrt ? "disabled" : "") + '>' +
            '<span class="fb-start-text"><span>Spiel starten</span><small>' + esc(info.titel) + (S.modus === "x01" || istTeam || istElim ? " · " + S.start : "") + " · " + anzahl + " Spieler" + '</small></span>' +
            '<span class="start-pfeil" aria-hidden="true">→</span></button>' +
          (hilfe ? '<p class="start-hilfe">' + hilfe + "</p>" : "") +
        "</div>" +
      "</div>" +
      '<p class="start-tipp">' + tipp + "</p>" +
    "</section>";
  }

  function x01Optionen() {
    return '<div class="optionen-zeile"><span class="label">Startwert</span>' +
      '<div class="segmente">' + [301, 501].map(function (n) {
        return '<button type="button" class="seg ' + (S.start === n ? "aktiv" : "") + '" data-aktion="startwert" data-wert="' + n + '">' + n + "</button>";
      }).join("") + "</div></div>" +
      '<div class="optionen-zeile"><span class="label">Double-Out <small class="legende-klein">(Finish mit Doppel)</small></span>' +
        schalterHtml(S.doubleOut, "double-out", { label: "Double-Out" }) + "</div>" +
      '<div class="optionen-zeile"><span class="label">Double-In <small class="legende-klein">(erst Doppel, dann zählt es)</small></span>' +
        schalterHtml(S.doubleIn, "double-in", { label: "Double-In" }) + "</div>";
  }

  function spielHtml() {
    const spiel = aktivesSpiel();
    const p = spiel.spieler[spiel.aktiv];
    const imOnline = onlineAktiv();
    const onlineBadge = imOnline ? '<span class="badge online-badge">Online · ' + esc(S.online.code) + "</span>" : "";
    const ohneElo = !!(spiel.einstellungen && spiel.einstellungen.elo === false);
    const turnierBadge = spiel.turnier ? '<span class="badge gold">' + esc(spiel.turnier.name) + "</span>" : "";
    const pokalNameBadge = spiel.pokal ? (spiel.pokal.name || (S.daten.pokale ? ((S.daten.pokale.find(function (x) { return x && x.id === spiel.pokal.id; }) || {}).name || "") : "")) : "";
    const pokalBadge = spiel.pokal ? '<span class="badge gold fb-pokal-badge">K.o.-Turnier' + (pokalNameBadge ? " · " + esc(pokalNameBadge) : "") + "</span>" : "";
    const regeln = regelnKurz(spiel).replace(" · Handicap · ohne Elo", "");
    const kopfInfo = (spiel.einstellungen.legs > 1 ? "Leg " + spiel.leg + " · " : "") + regeln;
    const kopfInfoHtml = (spiel.einstellungen.legs > 1 ? 'Leg <span class="fb-leg-nr">' + spiel.leg + '</span> · ' : "") + esc(regeln);
    const badges = turnierBadge + pokalBadge + onlineBadge +
      (spiel.einstellungen && spiel.einstellungen.handicap ? '<span class="badge handicap-badge">Handicap</span>' : "") +
      (ohneElo ? '<span class="badge elo-aus-badge">ohne Elo</span>' : "");
    const mehrIcon = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>';
    return '<section class="spiel sp-kompakt">' +
      '<div class="spiel-kopf"><div class="spiel-kopf-text">' +
        '<div class="spiel-titel-zeile"><h1>' + esc(L.modusName(spiel)) + '</h1>' +
        '<span class="spiel-status' + (imOnline ? " online" : "") + '"><i aria-hidden="true"></i>' + (imOnline ? "Online" : "Lokal") + '</span></div>' +
        '<p class="spiel-info">' + kopfInfoHtml + '</p>' +
        '<div class="badges">' + badges + '</div>' +
      '</div><div class="spiel-kopf-knoepfe">' +
        '<button type="button" class="icon-knopf' + (S.miniAktiv ? " aktiv" : "") + '" data-aktion="mini-toggle" aria-label="Mini-Ansicht umschalten" title="Mini-Ansicht"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="1.5"/><rect x="12.5" y="9" width="5" height="6" fill="currentColor" stroke="none"/></svg></button>' +
        '<button type="button" class="icon-knopf" data-aktion="gross-auf" aria-label="Große Anzeige öffnen" title="Große Anzeige">' + ICONS.gross + "</button>" +
        '<button type="button" class="icon-knopf" data-aktion="spiel-einstellungen" aria-label="Einstellungen im Spiel" title="Einstellungen">' + ICONS.zahnrad + "</button>" +
        '<button type="button" class="icon-knopf sp-mehr-knopf' + (S.mehrOffen ? " aktiv" : "") + '" data-aktion="spiel-mehr" aria-label="Mehr zum Spiel" title="Mehr">' + mehrIcon + "</button>" +
      "</div></div>" +
      (istTeamModus(spiel) ? teamLeiste(spiel) : spielerZoneHtml(spiel)) +
      '<div class="spiel-layout ohne-seite"><div class="aufnahme-karte">' + aufnahmeHtml(spiel, p, !istTeamModus(spiel)) + "</div></div>" +
      spMehrHtml(spiel, kopfInfo, badges) +
    "</section>";
  }

  function spMehrHtml(spiel, kopfInfo, badges) {
    if (!S.mehrOffen) return "";
    const p = spiel.spieler[spiel.aktiv];
    const imOnline = onlineAktiv();
    let extra = "";
    if (imOnline) extra += onlinePauseHtml();
    extra += geistPanelHtml(spiel);
    if (spiel.modus === "cricket") extra += cricketTabelle(spiel);
    else if (spiel.modus === "clock") extra += uhrListe(spiel);
    else if (spiel.modus === "killer") extra += killerListe(spiel);
    else if (L.istFesterModus(spiel.modus)) extra += fortschrittListe(spiel);
    const info = aufnahmeInfoText(spiel, p);
    const sprach = (!imOnline && p && !p.bot) ? sprachPanelHtml(spiel) : "";
    const scan = spielOption("kamera") && !imOnline ? '<div class="aktionen sp-mehr-aktionen">' + (HANDY
      ? '<button type="button" class="knopf gold" data-aktion="live-scannen" ' + (p.bot ? "disabled" : "") + '>Live scannen</button>' +
        '<button type="button" class="knopf leise" data-aktion="scannen" ' + (p.bot ? "disabled" : "") + '>Foto scannen</button>'
      : '<button type="button" class="knopf gold" data-aktion="scannen" ' + (p.bot ? "disabled" : "") + '>Würfe scannen</button>') + '</div>' : "";
    const board = spielOption("board") ? boardKarte(spiel) : "";
    return '<div class="sp-sheet" data-aktion="spiel-mehr-zu">' +
      '<div class="sp-sheet-box" data-aktion="spiel-mehr-stop" role="dialog" aria-modal="true" aria-label="Mehr zum Spiel">' +
        '<div class="sp-sheet-kopf"><h2>Mehr</h2><button type="button" class="knopf leise sp-sheet-zu" data-aktion="spiel-mehr-zu" aria-label="Schließen" title="Schließen">×</button></div>' +
        '<p class="sp-sheet-info">' + esc(kopfInfo) + '</p>' +
        (badges ? '<div class="badges sp-sheet-badges">' + badges + '</div>' : "") +
        (info ? '<p class="sp-sheet-info sp-sheet-detail">' + esc(info) + '</p>' : "") +
        (extra ? '<div class="sp-sheet-extra">' + extra + '</div>' : "") +
        (sprach ? '<div class="sp-sheet-block">' + sprach + '</div>' : "") +
        scan + board +
        '<div class="knopfreihe sp-sheet-knoepfe">' +
          '<button type="button" class="knopf" data-aktion="spiel-einstellungen">Einstellungen</button>' +
          '<button type="button" class="knopf rot" data-aktion="spiel-beenden">Spiel beenden</button>' +
        '</div>' +
      '</div></div>';
  }

  function aufnahmeInfoText(spiel, p) {
    if (!p) return "";
    const e = spiel.einstellungen || {};
    let info = "";
    if (spiel.modus === "cricket") {
      info = cricketInfo(spiel, p);
    } else if (spiel.modus === "clock") {
      info = e.nurDoppel
        ? "Nur Doppel zählen: D1 bis D20, am Ende D-Bull."
        : "Jeder Ring zählt: 1 bis 20 der Reihe nach, am Ende Bull.";
    } else if (spiel.modus === "killer") {
      if (p.killer) {
        const opfer = spiel.spieler.filter(function (q, i) { return i !== spiel.aktiv && q.leben > 0; })
          .map(function (q) { return q.zahl + " (" + q.name + ")"; }).join(", ");
        info = opfer ? "Killer! Gegner: " + opfer + ". Einfach 1, Doppel 2, Dreifach 3 Leben." : "Killer!";
      } else {
        info = "Deine Zahl ist " + p.zahl + ". Triff sie, um Killer zu werden.";
      }
    } else if (spiel.modus === "elimination") {
      info = "Triff genau den Rest eines Gegners, um ihn auf " + (e.start || 501) + " zurückzusetzen.";
    } else if (istTeamModus(spiel)) {
      info = "Geteilter Punktestand · " + teamName(p.team) + " ist am Zug.";
    } else if (spiel.modus === "shanghai") {
      info = p.fertig ? "Alle 20 Runden gespielt." : "Ziel: " + p.ziel + " · Single, Doppel und Triple in einer Aufnahme = Shanghai!";
    } else if (spiel.modus === "bobs27") {
      info = p.fertig ? "Alle Ziele gespielt." : "Ziel: " + (p.ziel <= 19 ? "D" + (p.ziel + 1) : "Bull") + " · 3 Darts, Treffer auf das Doppel zählen.";
    } else if (spiel.modus === "catch40") {
      info = p.fertig ? "Alle Werte gespielt." : "Ziel " + p.ziel + " · " + (p.gesamt || 0) + " Punkte · bis zu 6 Darts (2 Aufnahmen).";
    } else if (spiel.modus === "training121") {
      info = p.fertig ? "Alle 10 Versuche gespielt." : "Ziel " + p.ziel + " mit 9 Darts auf ein Doppel · Bestes " + (p.hoechstes || "–") + " · Versuch " + Math.min(10, (p.versuche || 0) + 1) + "/10.";
    }
    if (spiel.modus === "x01" && e.handicap) {
      const hc = [];
      if (p.extraDarts) hc.push((3 + p.extraDarts) + " Darts pro Aufnahme");
      if (p.startPunkte && p.startPunkte !== e.start) hc.push("Start " + p.startPunkte);
      if (hc.length) info = (info ? info + " · " : "") + "Handicap: " + hc.join(" · ");
    }
    return info;
  }

  function spielerRausStatus(spiel, p) {
    return (spiel.modus === "killer" && p.leben <= 0) || !!p.fertig;
  }

  function spielerWert(spiel, p) {
    let wert;
    let label = "Rest";
    if (spiel.modus === "clock") { wert = L.UHR_ZIELE[p.ziel] != null ? L.UHR_ZIELE[p.ziel] : "✓"; label = "Ziel"; }
    else if (spiel.modus === "killer") { wert = p.leben > 0 ? p.leben : "✕"; label = "Leben"; }
    else if (spiel.modus === "training121") { wert = p.fertig ? "✓" : p.ziel; label = "Ziel"; }
    else if (spiel.modus === "catch40") { wert = p.gesamt || 0; label = "Punkte"; }
    else if (spiel.modus === "cricket") { wert = p.punkte; label = spiel.einstellungen && spiel.einstellungen.variante === "cutthroat" ? "Strafpunkte" : "Punkte"; }
    else if (spiel.modus === "shanghai" || spiel.modus === "bobs27") { wert = p.punkte; label = "Punkte"; }
    else { wert = p.punkte; label = "Rest"; }
    return { wert: wert, label: label };
  }

  // Spielerkarten: Stapel oben rechts (oberste Karte ist die nächste), aktive Karte groß unten links.
  function spielerZoneHtml(spiel) {
    const imOnline = onlineAktiv();
    const n = spiel.spieler.length;
    const aktiv = spiel.aktiv;
    const reihenfolge = [];
    for (let k = 1; k < n; k++) {
      const i = (aktiv + k) % n;
      if (i !== aktiv) reihenfolge.push(i);
    }
    const wartend = reihenfolge.filter(function (i) { return !spielerRausStatus(spiel, spiel.spieler[i]); });
    const fertig = reihenfolge.filter(function (i) { return spielerRausStatus(spiel, spiel.spieler[i]); });
    const alle = wartend.concat(fertig);
    const sichtbar = alle.slice(0, 3);
    const mehr = alle.length - sichtbar.length;
    const stapel = sichtbar.map(function (i, tiefe) {
      const p = spiel.spieler[i];
      const w = spielerWert(spiel, p);
      return '<div class="spieler-chip stapel-chip' + (spielerRausStatus(spiel, p) ? " raus" : "") + (p.bot ? " ist-bot" : "") + '" data-spieler="' + i + '" data-tiefe="' + tiefe + '" style="--d:' + tiefe + '" title="' + esc(p.name) + " · " + esc(w.wert) + " " + esc(w.label) + '">' +
        '<span class="chip-kopf">' + avatarHtml(p, i) + '<span class="name">' + esc(p.name) + (imOnline && i === S.online.ich ? ' <span class="du-tag">Du</span>' : "") + '</span></span>' +
        '<span class="wert">' + w.wert + '</span></div>';
    }).join("");
    const pa = spiel.spieler[aktiv];
    const wa = spielerWert(spiel, pa);
    const legs = spiel.einstellungen.legs > 1 ? "●".repeat(pa.legs) + "○".repeat(Math.max(0, spiel.einstellungen.legs - pa.legs)) : "";
    const letzteDarts = spiel.letzteAufnahme && spiel.letzteAufnahme.spieler === aktiv && Array.isArray(spiel.letzteAufnahme.darts) && spiel.letzteAufnahme.darts.length
      ? spiel.letzteAufnahme.darts.map(function (d) { return L.dartLabel(d); }).join(" · ") : "";
    const aktivHtml = '<div class="spieler-chip aktiv' + (spielerRausStatus(spiel, pa) ? " raus" : "") + (pa.bot ? " ist-bot" : "") + '" data-spieler="' + aktiv + '">' +
      '<span class="chip-kopf">' + avatarHtml(pa, aktiv) + '<span class="name">' + esc(pa.name) + (imOnline && aktiv === S.online.ich ? ' <span class="du-tag">Du</span>' : "") + '</span><span class="chip-zug">am Zug</span></span>' +
      '<span class="chip-wert"><span class="wert">' + wa.wert + '</span><span class="chip-label">' + esc(wa.label) + '</span></span>' +
      '<span class="legs" aria-label="' + pa.legs + ' Legs">' + legs + '</span>' +
      '<span class="chip-letzte">' + (letzteDarts ? "Zuletzt " + esc(letzteDarts) : "Noch kein Wurf") + '</span>' +
    '</div>';
    const pfeil = '<svg class="sp-pfeil" viewBox="0 0 46 42" fill="none" aria-hidden="true"><path d="M44 4 C 30 4, 14 12, 5 37" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M5 37 L6.5 28.5 M5 37 L13.5 35" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    const mehrChip = mehr > 0 ? '<span class="sp-mehr-chip" aria-label="' + mehr + ' weitere Spieler">+' + mehr + '</span>' : "";
    return '<div class="spieler-zone" role="group" aria-label="Spieler">' +
      '<div class="spieler-zone-inner">' +
        '<div class="spieler-stapel" role="group" aria-label="Nächste Spieler">' + stapel + mehrChip + '</div>' +
        pfeil +
        aktivHtml +
      '</div>' +
    '</div>';
  }

  function spielerLeiste(spiel) {
    const imOnline = onlineAktiv();
    return spiel.spieler.map(function (p, i) {
      let wert;
      if (spiel.modus === "clock") wert = L.UHR_ZIELE[p.ziel] != null ? L.UHR_ZIELE[p.ziel] : "✓";
      else if (spiel.modus === "killer") wert = p.leben > 0 ? p.leben : "✕";
      else if (spiel.modus === "training121") wert = p.fertig ? "✓" : p.ziel;
      else if (spiel.modus === "catch40") wert = p.gesamt || 0;
      else wert = p.punkte;
      const legs = spiel.einstellungen.legs > 1 ? "●".repeat(p.legs) + "○".repeat(Math.max(0, spiel.einstellungen.legs - p.legs)) : "";
      const raus = (spiel.modus === "killer" && p.leben <= 0) || !!p.fertig;
      const letzteDarts = spiel.letzteAufnahme && spiel.letzteAufnahme.spieler === i && Array.isArray(spiel.letzteAufnahme.darts) && spiel.letzteAufnahme.darts.length
        ? spiel.letzteAufnahme.darts.map(function (d) { return L.dartLabel(d); }).join(" · ") : "";
      return '<div class="spieler-chip ' + (i === spiel.aktiv ? "aktiv" : "") + (raus ? " raus" : "") + (p.bot ? " ist-bot" : "") + '">' +
        '<span class="chip-kopf">' + avatarHtml(p, i) + '<span class="name">' + esc(p.name) + (imOnline && i === S.online.ich ? ' <span class="du-tag">Du</span>' : "") + (p.bot ? ' <span class="bot-tag">Bot</span>' : "") + '</span></span><span class="wert">' + wert + '</span>' +
        '<span class="chip-letzte">' + (letzteDarts ? "Zuletzt " + esc(letzteDarts) : "Noch kein Wurf") + '</span>' +
        '<span class="legs" aria-label="' + p.legs + ' Legs">' + legs + "</span></div>";
    }).join("");
  }

  function teamLegs(spiel, team) {
    return spiel.spieler.reduce(function (summe, p, i) { return summe + (i % 2 === team ? p.legs || 0 : 0); }, 0);
  }

  function teamLeiste(spiel) {
    return '<div class="team-leiste">' + [0, 1].map(function (team) {
      const leute = spiel.spieler.filter(function (p, i) { return i % 2 === team; });
      const punkte = leute.length ? leute[0].punkte : 0;
      const legs = teamLegs(spiel, team);
      const zielLegs = spiel.einstellungen.legs || 1;
      const aktiv = spiel.aktiv % 2 === team;
      return '<div class="team-karte ' + (aktiv ? "aktiv" : "") + '">' +
        '<div class="team-kopf"><strong>' + teamName(team) + '</strong><span class="team-legs">' + "●".repeat(Math.min(legs, zielLegs)) + "○".repeat(Math.max(0, zielLegs - legs)) + '</span></div>' +
        '<div class="team-punkte">' + punkte + '</div>' +
        '<div class="team-mitglieder">' + leute.map(function (p) {
          const dran = spiel.spieler[spiel.aktiv] === p;
          return '<span class="team-mitglied ' + (dran ? "dran" : "") + '">' + esc(p.name) + (p.bot ? ' <span class="bot-tag">Bot</span>' : "") + (dran ? " · wirft" : "") + '</span>';
        }).join("") + '</div>' +
      '</div>';
    }).join("") + '</div>';
  }

  function fortschrittListe(spiel) {
    function zeile(p, i, zielText, balken, wert) {
      const prozent = Math.round(Math.max(0, Math.min(1, balken)) * 100);
      return '<div class="uhr-zeile ' + (i === spiel.aktiv ? "aktiv" : "") + (p.fertig ? " raus" : "") + '">' +
        '<span class="uhr-name">' + esc(p.name) + '</span>' +
        '<span class="uhr-balken"><span style="width:' + prozent + '%"></span></span>' +
        '<span class="uhr-ziel">' + zielText + '</span>' +
        '<span class="fort-wert">' + wert + '</span></div>';
    }
    return '<div class="uhr">' + spiel.spieler.map(function (p, i) {
      if (spiel.modus === "shanghai") {
        return zeile(p, i, p.fertig ? "✓" : p.ziel, (p.ziel - 1 + (p.fertig ? 1 : 0)) / 20, p.punkte + " P.");
      }
      if (spiel.modus === "bobs27") {
        return zeile(p, i, p.fertig ? "✓" : p.ziel <= 19 ? "D" + (p.ziel + 1) : "Bull", (p.ziel + (p.fertig ? 1 : 0)) / 21, p.punkte + " P.");
      }
      if (spiel.modus === "catch40") {
        const erledigt = p.fertig ? 40 : p.ziel - 61;
        return zeile(p, i, p.fertig ? "✓" : p.ziel, erledigt / 40, (p.gesamt || 0) + " P.");
      }
      return zeile(p, i, p.fertig ? "✓" : p.ziel, p.fertig ? 1 : ((p.versuche || 0) / 10), "Bestes " + (p.hoechstes || "–"));
    }).join("") + '</div>';
  }

  function killerListe(spiel) {
    return '<div class="killer-liste">' + spiel.spieler.map(function (p, i) {
      const pips = [];
      for (let k = 0; k < L.KILLER_LEBEN; k++) pips.push('<span class="killer-pip ' + (k < p.leben ? "an" : "") + '"></span>');
      return '<div class="killer-zeile ' + (i === spiel.aktiv ? "aktiv" : "") + (p.leben <= 0 ? " raus" : "") + '">' +
        '<span class="killer-zahl" title="Zahl von ' + esc(p.name) + '">' + p.zahl + '</span>' +
        '<span class="killer-name">' + esc(p.name) + (p.killer ? ' <span class="killer-flag">Killer</span>' : "") + '</span>' +
        '<span class="killer-leben" aria-label="' + p.leben + ' von ' + L.KILLER_LEBEN + ' Leben">' + pips.join("") + "</span></div>";
    }).join("") + "</div>";
  }

  function cricketInfo(spiel, p) {
    const offen = L.CRICKET_ZAHLEN.filter(function (n) { return (p.marks[String(n)] || 0) < 3; });
    const cut = spiel.einstellungen && spiel.einstellungen.variante === "cutthroat";
    if (offen.length) return (cut ? "Strafpunkte verteilen · Offen: " : "Offen: ") + offen.map(function (n) { return n === 25 ? "Bull" : n; }).join(", ");
    if (cut) return "Alle Felder zu – die wenigsten Punkte gewinnen.";
    const hoechste = spiel.spieler.reduce(function (max, q, i) {
      return i === spiel.aktiv ? max : Math.max(max, q.punkte);
    }, 0);
    if (p.punkte < hoechste) return "Alle Felder zu. Noch " + (hoechste - p.punkte) + " Punkte aufholen.";
    return "Alle Felder zu.";
  }

  function aufnahmeHtml(spiel, p, ohneKopf) {
    const imOnline = onlineAktiv();
    const meinZug = imOnline && spiel.aktiv === S.online.ich;
    const meinName = imOnline && S.online.raum && S.online.raum.spieler[S.online.ich] ? S.online.raum.spieler[S.online.ich].name : (imOnline ? S.online.name : "");
    const onlineHinweis = imOnline
      ? '<div class="online-zug ' + (meinZug ? "du" : "") + '">' + (meinZug
        ? "Du bist dran – trage deine Würfe ein."
        : "Du bist " + esc(meinName) + " · " + esc(p.name) + " ist am Zug.") + "</div>"
      : "";
    let gross = p.punkte;
    let label = "Rest";
    let zielKlasse = "";
    const e = spiel.einstellungen || {};
    const info = aufnahmeInfoText(spiel, p);
    if (spiel.modus === "cricket") {
      label = e.variante === "cutthroat" ? "Strafpunkte" : "Punkte";
    } else if (spiel.modus === "clock") {
      gross = L.UHR_ZIELE[p.ziel] != null ? L.UHR_ZIELE[p.ziel] : "✓";
      label = "Ziel";
      zielKlasse = " rest-ziel";
    } else if (spiel.modus === "killer") {
      gross = p.leben;
      label = "Leben";
      zielKlasse = " rest-ziel";
    } else if (istTeamModus(spiel)) {
      label = teamName(p.team);
    } else if (spiel.modus === "shanghai" || spiel.modus === "bobs27") {
      label = "Punkte";
    }
    const teamBadge = istTeamModus(spiel) ? ' <span class="badge">' + teamName(p.team) + "</span>" : "";
    const korrektur = (!imOnline && Array.isArray(spiel.aufnahmenLog) && spiel.aufnahmenLog.length && !p.bot)
      ? '<button type="button" class="icon-knopf sp-korrektur" data-aktion="aufnahme-korrektur" aria-label="Aufnahme korrigieren" title="Aufnahme korrigieren"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4.2-1 10.6-10.6-3.2-3.2L5 15.8 4 20Z"/><path d="M13.8 6.9l3.2 3.2"/></svg></button>'
      : "";
    const kopf = ohneKopf ? "" : '<div class="aufnahme-kopf"><div class="sp-auf-kopf"><p class="ueber">Jetzt dran</p><h2>' + esc(p.name) +
      (p.bot ? ' <span class="badge bot-badge">Bot</span>' : "") + teamBadge + "</h2>" +
      (info ? '<p class="hinweis">' + esc(info) + "</p>" : "") + "</div>" +
      '<div class="rest"><span class="rest-zahl' + zielKlasse + '" data-spieler="' + spiel.aktiv + '">' + gross + '</span><span class="rest-label">' + label + "</span></div></div>";
    return kopf +
      onlineHinweis +
      checkoutHtml(spiel, p) +
      (p.bot ? '<div class="bot-hinweis"><span class="bot-puls"></span>Bot wirft automatisch …</div>' : "") +
      '<div class="sp-wurf-zeile">' + wurfSlots(spiel) + korrektur + '</div>' +
      ((spiel.modus === "x01" || istTeamModus(spiel)) && e.doubleIn && !p.eingestiegen
        ? '<p class="hinweis sp-doublein">Double-In: Erst ein Doppel treffen. Bis dahin zählt der Wurf nicht.</p>' : "") +
      wurfPad(spiel);
  }

  let doppelStatsCache = { schluessel: "", liste: [] };

  function persoenlicheDoppelStats(spiel, p) {
    if (!S.daten || !p || p.bot || L.istBotName(p.name)) return null;
    const verlauf = S.daten.verlauf || [];
    const key = verlauf.length + "|" + ((verlauf[0] && verlauf[0].id) || "") + "|" + p.name;
    if (doppelStatsCache.schluessel !== key) {
      doppelStatsCache = { schluessel: key, liste: L.erweiterteStatistik(verlauf, { spieler: p.name }).doppelProZiel || [] };
    }
    return doppelStatsCache.liste.some(function (d) { return d.versuche > 0; }) ? doppelStatsCache.liste : null;
  }

  function checkoutHtml(spiel, p) {
    const modus = spiel.modus;
    if (["x01", "x01-teams", "catch40", "training121"].indexOf(modus) < 0) return "";
    if (p.punkte > 170 || p.punkte <= 1) return "";
    const doubleOut = modus === "x01" || modus === "x01-teams" ? !!spiel.einstellungen.doubleOut : true;
    const standard = L.checkout(p.punkte, doubleOut);
    const stats = persoenlicheDoppelStats(spiel, p);
    const persoenlich = stats ? L.checkoutPersoenlich(p.punkte, doubleOut, stats, 3) : null;
    const weg = persoenlich || standard;
    if (!weg) return modus === "x01" ? '<div class="checkout leise">Kein Finish mit drei Darts.</div>' : "";
    const istEigener = !!(stats && standard &&
      weg.map(function (w) { return w.label; }).join(" ") !== standard.map(function (w) { return w.label; }).join(" "));
    const info = istEigener ? L.checkoutDoppelInfo(weg, stats) : null;
    return '<div class="checkout' + (istEigener ? " fb-checkout-persoenlich" : "") + '"><span>Finish</span>' +
      weg.map(function (w) { return "<b>" + w.label + "</b>"; }).join("") +
      '<span class="legende-klein">' + p.punkte + " Punkte</span>" +
      (info ? '<span class="fb-finish-hinweis">Dein Weg · ' + esc(info.label) + " " + info.treffer + "/" + info.versuche + " (" + fmtZahl(info.quote, 1) + " %)</span>" : "") +
    "</div>";
  }

  function wurfSlots(spiel) {
    const cricket = spiel.modus === "cricket";
    const killer = spiel.modus === "killer";
    const maxDarts = L.dartsProAufnahme(spiel, spiel.spieler[spiel.aktiv]);
    const slots = [];
    for (let i = 0; i < maxDarts; i++) slots.push(i);
    const slotsHtml = slots.map(function (i) {
      const d = spiel.aufnahme[i];
      let chip;
      if (!d) chip = '<span class="wurf-chip leer">–</span>';
      else {
        let klein = "";
        if (cricket) {
          if (!d.daneben && L.CRICKET_ZAHLEN.indexOf(d.segment) >= 0) klein = d.mult + " Tr.";
        } else if (killer) {
          klein = d.daneben ? "" : d.mult + "×";
        } else {
          klein = String(L.dartWert(d));
        }
        chip = '<span class="wurf-chip ' + (d.daneben ? "daneben" : "") + '">' + L.dartLabel(d) + (klein ? "<small>" + klein + "</small>" : "") + "</span>";
      }
      return '<span class="wurf-fach"><small>Dart ' + (i + 1) + "</small>" + chip + "</span>";
    }).join("");
    const summe = spiel.aufnahme.reduce(function (a, d) { return a + L.dartWert(d); }, 0);
    return '<div class="wurf-slots">' + slotsHtml + (spiel.modus === "x01" && spiel.aufnahme.length ? '<span class="wurf-summe">= ' + summe + "</span>" : "") + "</div>";
  }

  function wurfPad(spiel) {
    const modus = spiel.modus;
    const p = spiel.spieler[spiel.aktiv];
    const onlineWarten = onlineAktiv() && (spiel.sieger != null || spiel.aktiv !== S.online.ich || S.online.busy || onlinePausiert());
    const gesperrt = !!p.bot || onlineWarten;
    const dis = gesperrt ? " disabled" : "";
    const uhrZiel = modus === "clock" ? L.UHR_ZIELE[p.ziel] : null;
    const doppelOnly = modus === "clock" && !!spiel.einstellungen.nurDoppel;
    const mult = modus === "clock" ? (doppelOnly ? 2 : 1) : S.mult;
    let zahlenHtml = "";
    for (let n = 1; n <= 20; n++) {
      let klasse = "pad-zahl";
      let klein = "";
      let titel = "";
      if (modus === "clock") {
        if (uhrZiel === n) { klasse += " ziel"; klein = "Ziel"; }
      } else if (modus === "cricket") {
        if (L.CRICKET_ZAHLEN.indexOf(n) >= 0) klein = S.mult + " Treffer";
        else { klasse += " aus"; titel = ' title="Zählt bei Cricket nicht"'; }
      } else if (modus === "killer") {
        if (L.KILLER_ZAHLEN.indexOf(n) >= 0) {
          const istZiel = (!p.killer && n === p.zahl) || (p.killer && spiel.spieler.some(function (q, i) {
            return i !== spiel.aktiv && q.leben > 0 && q.zahl === n;
          }));
          if (istZiel) { klasse += " ziel"; klein = "Ziel"; }
          else klasse += " aus";
        } else {
          klasse += " aus";
          titel = ' title="Zählt bei Killer nicht"';
        }
      } else if (modus === "shanghai") {
        if (n === p.ziel) { klasse += " ziel"; klein = "Ziel"; }
        else { klasse += " aus"; titel = ' title="Zählt bei Shanghai nicht"'; }
      } else if (modus === "bobs27") {
        if (p.ziel <= 19 && n === p.ziel + 1) {
          klasse += " ziel";
          klein = S.mult === 2 ? "Ziel" : "Doppel";
        }
      } else if (S.mult !== 1) {
        klein = String(n * S.mult);
      }
      const zeile = Math.floor((n - 1) / 4) + 1;
      const spalte = ((n - 1) % 4) + 1;
      zahlenHtml += '<button type="button" class="' + klasse + '" style="grid-row:' + zeile + ";grid-column:" + spalte + '" data-aktion="wurf" data-seg="' + n + '" data-mult="' + mult + '"' + titel + dis + ">" +
        n + (klein ? "<small>" + klein + "</small>" : "") + "</button>";
    }
    const undoOk = !onlineAktiv() && S.undo.length;
    const undoBtn = '<button type="button" class="pad-key pad-undo" data-aktion="undo" aria-label="Letzten Dart zurücknehmen" title="Letzten Dart zurücknehmen"' + (undoOk ? "" : " disabled") + ">" + ICONS.zurueck + "<small>Zurück</small></button>";
    const nullBtn = '<button type="button" class="pad-key pad-sonder-0" data-aktion="daneben"' + dis + ">0<small>Daneben</small></button>";
    let k25 = "pad-key pad-sonder-25";
    let klein25 = "Bull";
    if (modus === "clock") {
      if (uhrZiel === 25 && !doppelOnly) { k25 += " ziel"; klein25 = "Ziel"; }
      if (doppelOnly) k25 += " aus";
    } else if (modus === "killer" || modus === "shanghai") {
      k25 += " aus";
    } else if (modus === "bobs27" && p.ziel === 20) {
      k25 += " ziel";
    }
    const b25 = '<button type="button" class="' + k25 + '" data-aktion="wurf" data-seg="25" data-mult="1"' + (doppelOnly ? " disabled" : dis) + ">25<small>" + klein25 + "</small></button>";
    let k50 = "pad-key pad-sonder-50";
    let klein50 = "D-Bull";
    if (modus === "clock") {
      if (uhrZiel === 25) { k50 += " ziel"; klein50 = "Ziel"; }
    } else if (modus === "killer" || modus === "shanghai") {
      k50 += " aus";
    } else if (modus === "bobs27" && p.ziel === 20) {
      k50 += " ziel";
      klein50 = "Ziel";
    }
    const b50 = '<button type="button" class="' + k50 + '" data-aktion="wurf" data-seg="25" data-mult="2"' + dis + ">50<small>" + klein50 + "</small></button>";
    let modis = "";
    if (modus !== "clock") {
      const klein2 = modus === "cricket" ? "2 Treffer" : modus === "killer" ? "2 Leben" : "×2 Punkte";
      const klein3 = modus === "cricket" ? "3 Treffer" : modus === "killer" ? "3 Leben" : "×3 Punkte";
      modis = '<div class="pad-modis">' +
        '<button type="button" class="pad-modus ' + (S.mult === 2 ? "aktiv" : "") + '" data-aktion="mult" data-wert="2" aria-pressed="' + (S.mult === 2) + '"' + dis + ">Doppel<small>" + klein2 + "</small></button>" +
        '<button type="button" class="pad-modus ' + (S.mult === 3 ? "aktiv" : "") + '" data-aktion="mult" data-wert="3" aria-pressed="' + (S.mult === 3) + '"' + dis + ">Dreifach<small>" + klein3 + "</small></button>" +
      "</div>";
    }
    const aktMult = modus === "clock" ? (doppelOnly ? 2 : 1) : S.mult;
    const multText = aktMult === 3 ? "Dreifach aktiv" : aktMult === 2 ? "Doppel aktiv" : "Einfach";
    return '<div class="pad"><div class="pad-kopf"><span class="pad-titel">3-DART-EINGABE</span><span class="pad-kopf-modus' + (aktMult === 1 ? " einfach" : "") + '">' + multText + '</span></div><div class="pad-raster">' + undoBtn + nullBtn + b25 + b50 + zahlenHtml + "</div>" + modis + "</div>";
  }

  function cricketTabelle(spiel) {
    const cut = !!(spiel.einstellungen && spiel.einstellungen.variante === "cutthroat");
    const kopf = spiel.spieler.map(function (p, i) {
      return '<th class="' + (i === spiel.aktiv ? "aktiv" : "") + '">' + esc(p.name) + "</th>";
    }).join("");
    const zeilen = L.CRICKET_ZAHLEN.map(function (n) {
      const zellen = spiel.spieler.map(function (p, i) {
        const m = p.marks[String(n)] || 0;
        return '<td class="' + (i === spiel.aktiv ? "aktiv" : "") + '"><span class="mark ' + (m >= 3 ? "voll" : "") + '">' + marksZeichen(m) + "</span></td>";
      }).join("");
      return "<tr><th>" + (n === 25 ? "Bull" : n) + "</th>" + zellen + "</tr>";
    }).join("");
    const punkte = spiel.spieler.map(function (p, i) {
      return '<td class="' + (i === spiel.aktiv ? "aktiv" : "") + '">' + p.punkte + "</td>";
    }).join("");
    return '<div class="cricket-rahmen"><table class="cricket"><thead><tr><th>Feld</th>' + kopf + "</tr></thead><tbody>" +
      zeilen + '<tr class="punkte-zeile"><th>' + (cut ? "Strafpunkte" : "Punkte") + '</th>' + punkte + "</tr></tbody></table>" +
      '<div class="cricket-legende"><span><b>·</b> offen</span><span><b>/</b> 1 Treffer</span><span><b>X</b> 2 Treffer</span><span><b>⊗</b> Feld zu</span></div></div>';
  }

  function marksZeichen(m) {
    return m === 0 ? "·" : m === 1 ? "/" : m === 2 ? "X" : "⊗";
  }

  function uhrListe(spiel) {
    return '<div class="uhr">' + spiel.spieler.map(function (p, i) {
      const ziel = L.UHR_ZIELE[p.ziel];
      const breite = Math.round((p.ziel / L.UHR_ZIELE.length) * 100);
      return '<div class="uhr-zeile ' + (i === spiel.aktiv ? "aktiv" : "") + '">' +
        '<span class="uhr-name">' + esc(p.name) + "</span>" +
        '<span class="uhr-balken"><span style="width:' + breite + '%"></span></span>' +
        '<span class="uhr-ziel">' + (ziel == null ? "✓" : ziel === 25 ? "Bull" : ziel) + "</span></div>";
    }).join("") + "</div>";
  }

  function boardKarte(spiel) {
    return '<div class="karte board-karte">' + boardSvg(spiel) +
      '<div class="legende"><span class="punkt gold"></span> Diese Aufnahme' +
      (spiel.letzteAufnahme ? '<span class="punkt grau"></span> Vorher' : "") + "</div></div>";
  }

  function boardSvg(spiel) {
    const c = 210, R = 176, s = R / 170, rad = Math.PI / 180;
    function pt(r, a) {
      return [c + Math.sin(a * rad) * r * s, c - Math.cos(a * rad) * r * s];
    }
    function f(n) { return n.toFixed(1); }
    function ring(r1, r2, a1, a2) {
      const p1 = pt(r1, a1), p2 = pt(r2, a1), p3 = pt(r2, a2), p4 = pt(r1, a2);
      return "M" + f(p1[0]) + " " + f(p1[1]) + " L" + f(p2[0]) + " " + f(p2[1]) +
        " A" + f(r2 * s) + " " + f(r2 * s) + " 0 0 1 " + f(p3[0]) + " " + f(p3[1]) +
        " L" + f(p4[0]) + " " + f(p4[1]) +
        " A" + f(r1 * s) + " " + f(r1 * s) + " 0 0 0 " + f(p1[0]) + " " + f(p1[1]) + " Z";
    }
    let out = '<svg class="board" viewBox="0 0 420 420" role="img" aria-label="Dartboard mit den Würfen">';
    out += '<circle cx="' + c + '" cy="' + c + '" r="' + (R + 24) + '" fill="#0c0d0f" stroke="#34363b" stroke-width="1.5"/>';
    for (let i = 0; i < 20; i++) {
      const a1 = i * 18 - 9, a2 = i * 18 + 9;
      const dunkel = i % 2 === 0;
      const single = dunkel ? "#141518" : "#e9e6df";
      const ringFarbe = dunkel ? "#e1251b" : "#1e7a3c";
      out += '<path d="' + ring(16, 99, a1, a2) + '" fill="' + single + '"/>';
      out += '<path d="' + ring(107, 162, a1, a2) + '" fill="' + single + '"/>';
      out += '<path d="' + ring(99, 107, a1, a2) + '" fill="' + ringFarbe + '"/>';
      out += '<path d="' + ring(162, 170, a1, a2) + '" fill="' + ringFarbe + '"/>';
    }
    for (let i = 0; i < 20; i++) {
      const p1 = pt(16, i * 18 + 9), p2 = pt(170, i * 18 + 9);
      out += '<line x1="' + f(p1[0]) + '" y1="' + f(p1[1]) + '" x2="' + f(p2[0]) + '" y2="' + f(p2[1]) + '" stroke="#08090a" stroke-width="1" opacity=".55"/>';
    }
    [16, 99, 107, 162, 170].forEach(function (r) {
      out += '<circle cx="' + c + '" cy="' + c + '" r="' + f(r * s) + '" fill="none" stroke="#08090a" stroke-width="1" opacity=".6"/>';
    });
    out += '<circle cx="' + c + '" cy="' + c + '" r="' + f(15.9 * s) + '" fill="#1e7a3c"/>';
    out += '<circle cx="' + c + '" cy="' + c + '" r="' + f(6.35 * s) + '" fill="#e1251b"/>';
    L.SEGMENTE.forEach(function (n, i) {
      const p = pt(185, i * 18);
      out += '<text x="' + f(p[0]) + '" y="' + f(p[1] + 4) + '" text-anchor="middle" font-size="14" font-weight="700" fill="#e9e6df" font-family="Barlow Condensed, Arial Narrow, sans-serif">' + n + "</text>";
    });
    function zeichne(darts, aktiv) {
      if (!darts) return "";
      let html = "";
      darts.forEach(function (d, i) {
        if (!d || d.daneben) return;
        let pos;
        if (d.segment === 25) {
          pos = [c + (i - 1) * 10, c + (d.mult === 2 ? 0 : 7)];
        } else {
          const idx = L.SEGMENTE.indexOf(d.segment);
          const r = d.mult === 2 ? 166 : d.mult === 3 ? 103 : 130;
          pos = pt(r, idx * 18 + (i - 1) * 4);
        }
        html += '<circle cx="' + f(pos[0]) + '" cy="' + f(pos[1]) + '" r="5.5" fill="' + (aktiv ? "#ffffff" : "#a3a19b") +
          '" opacity="' + (aktiv ? 1 : 0.35) + '" stroke="' + (aktiv ? "#e1251b" : "#08090a") + '" stroke-width="1.4"/>';
        if (aktiv) html += '<text x="' + f(pos[0]) + '" y="' + f(pos[1] + 3.1) + '" text-anchor="middle" font-size="7" font-weight="800" fill="#08090a">' + (i + 1) + "</text>";
      });
      return html;
    }
    out += zeichne(spiel.letzteAufnahme && spiel.letzteAufnahme.darts, false);
    out += zeichne(spiel.aufnahme, true);
    out += "</svg>";
    return out;
  }

  function kameraKarte() {
    let text = "Kamera-Status wird geladen …";
    let led = "";
    let fuss = "Kamera startet beim Scannen";
    if (HANDY) {
      fuss = "Kamera wählbar · nichts wird gespeichert";
      if (!S.api) {
        text = LOKAL ? "Der Speicher des Handys ist gerade nicht erreichbar. Von Hand spielen geht immer." : "Keine Verbindung zum PC. Von Hand spielen geht immer.";
        led = "fehler";
      } else if (S.kamera) {
        if (!S.kamera.verfuegbar) { text = LOKAL ? "Die Kamera-Auswertung ist auf diesem Handy nicht verfügbar. Von Hand spielen geht immer." : "Auf dem PC fehlt die Kamera-Auswertung. Von Hand spielen geht immer."; led = "fehler"; }
        else if (!S.kamera.kalibriert) text = "Board noch nicht eingerichtet. Der Live-Scanner richtet die Kamera direkt ein.";
        else if (!S.kamera.referenz) text = "Referenz vom leeren Board fehlt.";
        else { text = "Kamera bereit. Live-Bild starten und Darts werfen."; led = "an"; }
      }
    } else if (!S.api) {
      text = "Kamera nur in der Desktop-App. Von Hand spielen geht immer.";
    } else if (S.kamera) {
      if (!S.kamera.verfuegbar) { text = "Kamera nicht verfügbar. Von Hand spielen geht immer."; led = "fehler"; }
      else if (!S.kamera.kalibriert) text = "Board noch nicht eingerichtet. Der Live-Scanner richtet die Kamera direkt ein.";
      else if (!S.kamera.referenz) text = "Referenz vom leeren Board fehlt.";
      else { text = "Kamera bereit. Live-Bild starten und Darts werfen."; led = "an"; }
      if (S.kamera.fehler) fuss = S.kamera.fehler;
      else if (S.kamera.laeuft) fuss = "Livebild aktiv";
      else fuss = "Live-Scanner im Browser · Einrichtung pro Kamera";
    }
    return '<div class="karte kamera-karte"><h3>Kamera</h3><p>' + text + "</p>" +
      '<div class="knopfreihe">' +
        '<button type="button" class="knopf gold" data-aktion="live-scannen">Live scannen</button>' +
        (HANDY
          ? '<button type="button" class="knopf leise" data-aktion="scannen">Foto scannen</button>'
          : '<button type="button" class="knopf leise" data-aktion="scannen">Würfe scannen</button>') +
        '<button type="button" class="knopf leise" data-aktion="zu-einstellungen">Einrichten</button></div>' +
      '<div class="kamera-status"><span class="led ' + led + '"></span>' + esc(fuss) + "</div></div>";
  }

  /* ---------- Kamera-Scorer (Auto-Scoring) ---------- */

  function scorerUrl() {
    const sc = S.daten && S.daten.einstellungen && S.daten.einstellungen.scorer;
    return L.scorerUrlNormalisieren(sc && sc.url) || "http://127.0.0.1:8765";
  }

  function scorerKalibrierblattUrl() {
    if (scorerProxyAktiv()) return "/api/scorer/kalibrierblatt?url=" + encodeURIComponent(scorerUrl());
    return scorerUrl() + "/api/kalibrierblatt";
  }

  function scorerStatusZeichnen() {
    const verb = S.scorer.status === "verbunden";
    $$("[data-scorer-status]").forEach(function (el) {
      el.textContent = verb ? "VERBUNDEN" : "GETRENNT";
      el.dataset.zustand = S.scorer.status;
    });
    $$("[data-scorer-text]").forEach(function (el) { el.textContent = S.scorer.text || ""; });
    $$("[data-scorer-punkt]").forEach(function (el) { el.dataset.zustand = S.scorer.status; });
    const meld = $("#scorerMeldung");
    if (meld) {
      meld.textContent = S.scorer.meldung || "";
      meld.dataset.art = S.scorer.meldungArt || "";
    }
  }

  function scorerStreamBeenden() {
    if (S.scorerStream) {
      try { S.scorerStream.close(); } catch (e) {}
      S.scorerStream = null;
    }
  }

  function scorerProxyAktiv() {
    return !LOKAL && !!S.api && typeof location !== "undefined" && /^https?:$/.test(location.protocol);
  }

  function scorerFehlerText(e) {
    const msg = e && e.message ? String(e.message) : "";
    if (e && e.name === "AbortError") return "Scorer antwortet nicht.";
    if (!msg || /failed to fetch|networkerror|load failed|network request failed/i.test(msg)) return "Scorer nicht erreichbar.";
    return msg;
  }

  async function scorerApi(pfad, opt) {
    opt = opt || {};
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, (opt.timeout || 6000) + 1500) : null;
    try {
      if (scorerProxyAktiv()) {
        const r = await fetch("/api/scorer/api", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: scorerUrl(), pfad: pfad, methode: opt.method || "GET", body: opt.body || null }),
          cache: "no-store",
          signal: ctrl ? ctrl.signal : undefined
        });
        let huelle = null;
        try { huelle = await r.json(); } catch (e) {}
        if (!r.ok || !huelle || typeof huelle !== "object") throw new Error("Scorer nicht erreichbar.");
        if (huelle.ok === false) throw new Error(huelle.fehler || "Scorer nicht erreichbar.");
        if (Number(huelle.status) >= 400) {
          const d = huelle.daten && typeof huelle.daten === "object" ? huelle.daten : {};
          throw new Error(d.fehler || ("HTTP " + huelle.status));
        }
        return huelle.daten && typeof huelle.daten === "object" ? huelle.daten : {};
      }
      const r = await fetch(scorerUrl() + pfad, {
        method: opt.method || "GET",
        headers: opt.body ? { "Content-Type": "application/json" } : undefined,
        body: opt.body ? JSON.stringify(opt.body) : undefined,
        cache: "no-store",
        signal: ctrl ? ctrl.signal : undefined
      });
      let obj = null;
      try { obj = await r.json(); } catch (e) {}
      if (!r.ok) throw new Error((obj && obj.fehler) || ("HTTP " + r.status));
      return obj || {};
    } catch (e) {
      throw new Error(scorerFehlerText(e));
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function scorerStatusHolen(zeichnen) {
    try {
      let roh;
      if (scorerProxyAktiv()) {
        const r = await fetch("/api/scorer/status?url=" + encodeURIComponent(scorerUrl()), { cache: "no-store" });
        if (!r.ok) throw new Error("HTTP " + r.status);
        roh = await r.json();
        if (!roh || roh.ok === false) throw new Error((roh && roh.fehler) || "Scorer nicht erreichbar.");
      } else {
        roh = await scorerApi("/api/status", { timeout: 3500 });
      }
      const st = L.scorerStatusPruefen(roh);
      if (!st) throw new Error("Kein FlightBull-Scorer");
      S.scorer.info = st;
      S.scorer.verbunden = true;
      S.scorer.status = "verbunden";
      S.scorer.text = "Verbunden · " + (st.simuliert ? "Simulation" : st.kameras + " Kameras") + (st.kalibriert ? " · kalibriert" : " · nicht kalibriert");
      if (st.letzterWurf) S.scorer.letzter = st.letzterWurf;
      if (zeichnen) render(); else scorerStatusZeichnen();
      return st;
    } catch (e) {
      S.scorer.verbunden = false;
      S.scorer.status = "getrennt";
      S.scorer.text = "Nicht erreichbar – Dienst starten oder Adresse prüfen.";
      if (zeichnen) render(); else scorerStatusZeichnen();
      return null;
    }
  }

  function scorerStreamStarten() {
    scorerStreamBeenden();
    if (typeof EventSource === "undefined") {
      S.scorer.text = "Kein Live-Stream möglich – bitte manuell eintragen.";
      scorerStatusZeichnen();
      return;
    }
    let es;
    try { es = new EventSource(scorerUrl() + "/api/stream"); } catch (e) { return; }
    S.scorerStream = es;
    es.onopen = function () {
      if (S.scorerStream !== es) return;
      S.scorer.verbunden = true;
      S.scorer.status = "verbunden";
      const info = S.scorer.info;
      S.scorer.text = "Verbunden · " + (info && info.simuliert ? "Simulation" : ((info && info.kameras) || 3) + " Kameras") + (info && info.kalibriert ? " · kalibriert" : "");
      if (S.tab === "spiel" && S.daten && S.daten.laufendesSpiel && S.daten.laufendesSpiel.autoScoring) render();
      else scorerStatusZeichnen();
    };
    es.addEventListener("status", function (ev) {
      if (S.scorerStream !== es) return;
      try {
        const st = L.scorerStatusPruefen(JSON.parse(ev.data));
        if (!st) return;
        S.scorer.info = st;
        S.scorer.verbunden = true;
        S.scorer.status = "verbunden";
        S.scorer.text = "Verbunden · " + (st.simuliert ? "Simulation" : st.kameras + " Kameras") + (st.kalibriert ? " · kalibriert" : " · nicht kalibriert");
        scorerStatusZeichnen();
      } catch (e) {}
    });
    es.addEventListener("wurf", function (ev) {
      if (S.scorerStream !== es) return;
      try { scorerWurfEmpfangen(JSON.parse(ev.data)); } catch (e) {}
    });
    es.addEventListener("nicht_erkannt", function (ev) {
      if (S.scorerStream !== es) return;
      try { scorerNichtErkannt(JSON.parse(ev.data)); } catch (e) {}
    });
    es.onerror = function () {
      if (S.scorerStream !== es) return;
      S.scorer.verbunden = false;
      S.scorer.status = "getrennt";
      S.scorer.text = "Verbindung getrennt – manuelle Eingabe bleibt möglich.";
      if (S.tab === "spiel" && S.daten && S.daten.laufendesSpiel && S.daten.laufendesSpiel.autoScoring) render();
      else scorerStatusZeichnen();
    };
  }

  async function scorerVerbinden() {
    const input = $("#scorerUrl");
    if (input) {
      const url = L.scorerUrlNormalisieren(input.value);
      if (!url) {
        S.scorer.meldung = "Ungültige Adresse.";
        S.scorer.meldungArt = "fehler";
        render();
        return;
      }
      S.daten.einstellungen.scorer.url = url;
      speichern();
    }
    S.scorer.busy = true;
    S.scorer.meldung = "Verbinde …";
    S.scorer.meldungArt = "";
    render();
    const st = await scorerStatusHolen(false);
    S.scorer.busy = false;
    if (st) {
      S.scorer.meldung = "Verbindung steht" + (st.simuliert ? " · Simulationsmodus" : " · " + st.kameras + " Kameras") + ".";
      S.scorer.meldungArt = "ok";
      scorerStreamStarten();
    } else {
      S.scorer.meldung = "Keine Verbindung. Läuft der Scorer-Dienst und stimmt die Adresse?";
      S.scorer.meldungArt = "fehler";
    }
    render();
  }

  function scorerTrennen() {
    scorerStreamBeenden();
    S.scorer.verbunden = false;
    S.scorer.status = "getrennt";
    S.scorer.text = "Getrennt – manuelle Eingabe bleibt möglich.";
    S.scorer.meldung = "Verbindung getrennt.";
    S.scorer.meldungArt = "";
    render();
  }

  async function scorerKalibrieren() {
    S.scorer.busy = true;
    S.scorer.meldung = "Kalibriere …";
    S.scorer.meldungArt = "";
    render();
    try {
      const r = await scorerApi("/api/kalibrieren", { method: "POST", body: {}, timeout: 20000 });
      const fehler = r.reprojektionsfehler_mm != null ? " · Reprojektionsfehler " + fmtZahl(r.reprojektionsfehler_mm, 2) + " mm" : "";
      S.scorer.meldung = "Kalibriert" + fehler + ".";
      S.scorer.meldungArt = "ok";
    } catch (e) {
      S.scorer.meldung = "Kalibrierung fehlgeschlagen: " + scorerFehlerText(e);
      S.scorer.meldungArt = "fehler";
    }
    S.scorer.busy = false;
    await scorerStatusHolen(false);
    render();
  }

  async function scorerReferenz() {
    S.scorer.busy = true;
    S.scorer.meldung = "Nehme Referenz auf …";
    S.scorer.meldungArt = "";
    render();
    try {
      await scorerApi("/api/referenz", { method: "POST", body: {}, timeout: 20000 });
      S.scorer.meldung = "Referenz vom leeren Board aufgenommen.";
      S.scorer.meldungArt = "ok";
    } catch (e) {
      S.scorer.meldung = "Referenz fehlgeschlagen: " + scorerFehlerText(e);
      S.scorer.meldungArt = "fehler";
    }
    S.scorer.busy = false;
    await scorerStatusHolen(false);
    render();
  }

  async function scorerTestwurf(fall) {
    S.scorer.busy = true;
    S.scorer.meldung = "Testwurf …";
    S.scorer.meldungArt = "";
    render();
    try {
      const r = await scorerApi("/api/testwurf", { method: "POST", body: { fall: fall || "treffer" }, timeout: 20000 });
      if (r.ereignis === "nicht_erkannt") {
        const text = (r.hinweis && r.hinweis.text) || "Wurf nicht erkannt – bitte manuell eintragen.";
        S.scorer.hinweis = text;
        S.scorer.meldung = text;
        S.scorer.meldungArt = "warn";
      } else if (r.wurf) {
        S.scorer.letzter = r.wurf;
        S.scorer.meldung = "Testwurf: " + L.scorerWurfText(r.wurf) + (r.wurf.synthetisch ? " · synthetisch" : "");
        S.scorer.meldungArt = "ok";
      }
    } catch (e) {
      S.scorer.meldung = "Testwurf fehlgeschlagen: " + scorerFehlerText(e);
      S.scorer.meldungArt = "fehler";
    }
    S.scorer.busy = false;
    await scorerStatusHolen(false);
    render();
  }

  async function scorerMesswerteLaden() {
    S.scorer.busy = true;
    S.scorer.meldung = "Lade Messwerte …";
    S.scorer.meldungArt = "";
    render();
    try {
      S.scorer.messwerte = await scorerApi("/api/messwerte", { timeout: 40000 });
      S.scorer.meldung = "Messwerte geladen (synthetisch).";
      S.scorer.meldungArt = "ok";
    } catch (e) {
      S.scorer.meldung = "Messwerte konnten nicht geladen werden: " + scorerFehlerText(e);
      S.scorer.meldungArt = "fehler";
    }
    S.scorer.busy = false;
    render();
  }

  async function scorerVorschauLaden() {
    S.scorer.busy = true;
    S.scorer.meldung = "Lade Standbild …";
    S.scorer.meldungArt = "";
    render();
    try {
      let r;
      if (scorerProxyAktiv()) {
        r = await fetch("/api/scorer/vorschau?url=" + encodeURIComponent(scorerUrl()) + "&t=" + Date.now(), { cache: "no-store" });
        const typ = (r.headers.get("Content-Type") || "").toLowerCase();
        if (!r.ok || typ.indexOf("json") >= 0) {
          let obj = null;
          try { obj = await r.json(); } catch (e) {}
          throw new Error((obj && obj.fehler) || "Vorschau nicht verfügbar.");
        }
      } else {
        r = await fetch(scorerUrl() + "/api/vorschau?t=" + Date.now(), { cache: "no-store" });
        if (!r.ok) throw new Error("Vorschau nicht verfügbar.");
      }
      const blob = await r.blob();
      if (S.scorer.vorschauUrl) { try { URL.revokeObjectURL(S.scorer.vorschauUrl); } catch (e) {} }
      S.scorer.vorschauUrl = URL.createObjectURL(blob);
      S.scorer.meldung = "Kamera-Standbild geladen" + (S.scorer.info && S.scorer.info.simuliert ? " (Simulation)." : ".");
      S.scorer.meldungArt = "ok";
    } catch (e) {
      S.scorer.meldung = "Vorschau nicht verfügbar: " + scorerFehlerText(e);
      S.scorer.meldungArt = "fehler";
    }
    S.scorer.busy = false;
    render();
  }

  function scorerWurfEmpfangen(w) {
    if (!w || typeof w !== "object") return;
    if (w.id && w.id === S.scorerLetzteId) return;
    if (w.id) S.scorerLetzteId = w.id;
    if (S.zugende) {
      S.scorer.hinweis = "Zug beendet – der nächste Wurf wird nach WEITER eingetragen.";
      S.scorer.meldung = S.scorer.hinweis;
      S.scorer.meldungArt = "warn";
      return;
    }
    S.scorer.letzter = w;
    S.scorer.hinweis = "";
    const spiel = S.daten && S.daten.laufendesSpiel;
    const imSpiel = S.tab === "spiel" && spiel && spiel.sieger == null && spiel.autoScoring && !onlineAktiv();
    if (!imSpiel) {
      if (S.startAnsicht === "scorer" || S.tab === "spiel") render();
      return;
    }
    const p = spiel.spieler[spiel.aktiv];
    if (!p) return;
    if (p.bot) {
      S.scorer.meldung = "Bot ist am Zug – der Wurf wird nicht eingetragen.";
      S.scorer.meldungArt = "warn";
      render();
      return;
    }
    const dart = L.scorerWurfDart(w);
    if (!dart) {
      S.scorer.hinweis = "Wurf nicht erkannt – bitte manuell eintragen.";
      S.scorer.meldung = S.scorer.hinweis;
      S.scorer.meldungArt = "warn";
      render();
      return;
    }
    S.scorer.meldung = "Erkannt: " + L.scorerWurfText(w) + (w.synthetisch ? " · synthetisch" : "");
    S.scorer.meldungArt = "ok";
    wurfEingeben(dart, { quelle: "scorer", wurf: w });
  }

  function scorerNichtErkannt(h) {
    const text = (h && h.text) || "Wurf nicht erkannt – bitte manuell eintragen.";
    if (h && h.id) S.scorerLetzteId = h.id;
    S.scorer.hinweis = text;
    S.scorer.meldung = text;
    S.scorer.meldungArt = "warn";
    const spiel = S.daten && S.daten.laufendesSpiel;
    if (S.tab === "spiel" && spiel && spiel.autoScoring) {
      toast(text);
      render();
    } else if (S.startAnsicht === "scorer") {
      render();
    }
  }

  function scorerSpielPanelHtml(spiel) {
    const verb = S.scorer.status === "verbunden";
    const p = spiel.spieler[spiel.aktiv];
    const hinweis = S.scorer.hinweis || (!verb ? "Scorer getrennt – manuelle Eingabe bleibt möglich." : "");
    const meldung = S.scorer.meldung || "";
    const hinweisText = hinweis && hinweis !== meldung ? hinweis : "";
    return '<div class="scorer-panel ' + (verb ? "ist-verbunden" : "ist-getrennt") + '">' +
      '<div class="scorer-panel-kopf">' +
        '<span class="scorer-punkt" data-scorer-punkt data-zustand="' + esc(S.scorer.status) + '"></span>' +
        '<span class="fb-label">AUTO-SCORING</span>' +
        '<strong data-scorer-status data-zustand="' + esc(S.scorer.status) + '">' + (verb ? "VERBUNDEN" : "GETRENNT") + '</strong>' +
        '<span class="scorer-panel-text" data-scorer-text role="status" aria-live="polite">' + esc(S.scorer.text || "") + '</span>' +
        '<button type="button" class="knopf leise klein" data-aktion="scorer-verbinden">' + (verb ? "Neu verbinden" : "Verbinden") + '</button>' +
      '</div>' +
      (meldung ? '<p class="scorer-panel-meldung" data-art="' + esc(S.scorer.meldungArt || "") + '">' + esc(meldung) + '</p>' : "") +
      (hinweisText ? '<p class="scorer-panel-hinweis">' + esc(hinweisText) + '</p>' : "") +
      '<p class="scorer-panel-tipp">' + (p && p.bot ? "Bot ist am Zug – Würfe werden automatisch gespielt." : "Wirf aufs Board. Erkannte Treffer werden automatisch eingetragen. Nicht erkannt? Dann tippe den Wurf unten von Hand ein.") + '</p>' +
    '</div>';
  }

  /* ---------- Spiel-Ablauf ---------- */

  async function spielStarten() {
    if (S.fortsetzen) { toast("Bitte zuerst das gespeicherte Spiel weiterspielen oder verwerfen."); return; }
    const modus = S.modus === "clock-doppel" ? "clock" : S.modus;
    const istTeam = modus === "x01-teams";
    const istElim = modus === "elimination";
    const festeFolge = L.istFesterModus(modus);
    const hcAktiv = modus === "x01" && handicapAktiv();
    const autoVorschlag = modus === "x01" && hcAktiv && S.hcAuto !== false ? hcEloVorschlag() : null;
    let hcAutoMeta = null;
    if (autoVorschlag && autoVorschlag.ok && autoVorschlag.hatVorgabe) {
      const eloMap = {}, startRestMap = {}, vorgabeMap = {};
      S.auswahl.forEach(function (p) {
        const d = autoVorschlag.spieler[p.name];
        if (!d) return;
        eloMap[p.name] = d.elo;
        startRestMap[p.name] = d.startRest;
        vorgabeMap[p.name] = d.vorgabe;
      });
      hcAutoMeta = {
        quelle: "elo", eloDiff: autoVorschlag.eloDiff, vorgabe: autoVorschlag.vorgabe,
        staerker: autoVorschlag.staerker, schwaecher: autoVorschlag.schwaecher,
        elo: eloMap, startRest: startRestMap, vorgabeProSpieler: vorgabeMap
      };
    }
    const spieler = S.auswahl.map(function (p) {
      const roh = { name: p.name, bot: !!p.bot, stufe: p.stufe || 0 };
      if (modus === "x01") {
        const h = handicapFuer(p.name);
        if (h.start != null && h.start < S.start) roh.handicapStart = h.start;
        if (h.extraDarts > 0) roh.extraDarts = h.extraDarts;
      }
      return roh;
    });
    if (spieler.length < 2 || !spieler.some(function (p) { return !p.bot; })) return;
    let spiel;
    try {
      spiel = L.neuesSpiel({
        modus: modus,
        nurDoppel: S.modus === "clock-doppel" || (modus === "clock" && !!S.clockNurDoppel),
        variante: modus === "cricket" ? S.cricketVariante : "standard",
        verfehlt: S.verfehlt121,
        spieler: spieler,
        start: istElim ? 501 : S.start,
        doubleOut: istElim ? true : S.doubleOut,
        doubleIn: istElim ? false : S.doubleIn,
        legs: festeFolge ? 1 : S.legs,
        elo: istTeam || hcAktiv ? false : S.eloAktiv !== false,
        wurfbild: wurfbildErlaubt(modus) && !!(S.daten.einstellungen && S.daten.einstellungen.wurfbild),
        handicapAuto: hcAutoMeta
      });
    } catch (e) {
      toast(e.message);
      return;
    }
    spiel.dartSet = dartSetAusWahl() || undefined;
    const geist = S.geistWahl ? (S.daten.ghosts || {})[S.geistWahl] : null;
    const geistSet = spiel.dartSet && spiel.dartSet.id ? spiel.dartSet.id : "";
    const geistStartOk = !geist || spiel.modus !== "x01" || Number(geist.start) === (Number(spiel.einstellungen && spiel.einstellungen.start) || 501);
    if (geist && geistStartOk && geist.modus === spiel.modus && (geist.dartSet || "") === geistSet && spiel.spieler.some(function (p) { return !p.bot && p.name === geist.spieler; })) {
      spiel.geist = L.klon(geist);
      spiel.geistSpieler = geist.spieler;
    }
    spiel.autoScoring = false;
    S.scorerModus = false;
    versteckeZugende();
    sprachReset();
    S.daten.laufendesSpiel = spiel;
    S.undo = [];
    S.auswahl = [];
    S.handicap = {};
    S.grossAnzeige = false;
    S.startAnsicht = "home";
    S.kategorie = null;
    S.mult = 1;
    speichern();
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* ---------- Bots spielen automatisch ---------- */

  function planeBot() {
    clearTimeout(S.botTimer);
    S.botTimer = null;
    if (S.zugende || S.fortsetzen) return;
    if (!S.daten || S.online) return;
    if (S.tab !== "spiel" && !liveBotErlaubt()) return;
    const spiel = S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger != null) return;
    const p = spiel.spieler[spiel.aktiv];
    if (!p || !p.bot) return;
    const modalEl = $("#modal");
    if (modalEl && !modalEl.hidden && !liveBotErlaubt()) return;
    S.botTimer = setTimeout(botWurfJetzt, S.sprache && S.sprache.vorher ? 2600 : (spiel.botDuell ? 280 : 640));
  }

  function botWurfJetzt() {
    S.botTimer = null;
    if (S.zugende || S.fortsetzen || !S.daten) return;
    if (S.tab !== "spiel" && !liveBotErlaubt()) return;
    const spiel = S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger != null) return;
    const p = spiel.spieler[spiel.aktiv];
    if (!p || !p.bot) return;
    const modalEl = $("#modal");
    if (modalEl && !modalEl.hidden && !liveBotErlaubt()) return;
    S.undo.push(L.klon(spiel));
    if (S.undo.length > 40) S.undo.shift();
    const dart = L.botWurf(spiel, Math.random);
    const r = L.wurf(spiel, dart);
    S.daten.laufendesSpiel = r.spiel;
    nachWurfLokal(spiel, r);
    callerNachAufnahme(spiel, r.spiel);
    speichern();
    render();
    if (r.spiel.botDuell) { if (r.ereignis === "spiel") zeigeSieg(); return; }
    if (zugendeFuerErgebnis(r)) { /* Zug-Ende-Anzeige */ }
    else if (r.ereignis === "bust") toast(p.name + " überwirft sich – der Punktestand bleibt.");
    else if (r.ereignis === "leg") zeigeLeg(r);
    else if (r.ereignis === "spiel") zeigeGewinn();
  }


  function wurfEingeben(d, opt) {
    if (S.zugende) return;
    const spiel = aktivesSpiel();
    if (!spiel) return;
    if (spiel.sieger != null) return;
    if (spiel.spieler[spiel.aktiv] && spiel.spieler[spiel.aktiv].bot) return;
    if (onlineAktiv()) {
      if (onlinePausiert()) { toast("Pausiert – Verbindung unterbrochen. Das Spiel geht automatisch weiter."); return; }
      if (S.online.busy) return;
      if (spiel.aktiv !== S.online.ich) { toast("Du bist gerade nicht am Zug."); return; }
      const vorher = L.klon(spiel);
      const r = L.wurf(spiel, d);
      tonPruefenWurf(spiel, r);
      S.mult = 1;
      onlineStandSenden(r.spiel, r, vorher);
      return;
    }
    if (!opt || opt.quelle !== "scorer") S.scorer.hinweis = "";
    sprachReset();
    S.undo.push(L.klon(spiel));
    if (S.undo.length > 40) S.undo.shift();
    const r = L.wurf(spiel, d);
    S.daten.laufendesSpiel = r.spiel;
    nachWurfLokal(spiel, r);
    tonPruefenWurf(spiel, r);
    S.mult = 1;
    callerNachAufnahme(spiel, r.spiel);
    speichern();
    render();
    if (zugendeFuerErgebnis(r)) { /* Zug-Ende-Anzeige */ }
    else if (r.ereignis === "bust") toast(opt && opt.quelle === "scorer" ? "Auto-Scoring: Überworfen – der Punktestand bleibt." : "Überworfen – der Punktestand bleibt.");
    else if (r.ereignis === "leg") zeigeLeg(r);
    else if (r.ereignis === "spiel") zeigeGewinn();
    else if (opt && opt.quelle === "scorer") toast("Auto-Scoring: " + L.scorerWurfText(opt.wurf));
  }

  function dartsUebernehmen(darts, text) {
    if (onlineAktiv() || S.zugende) return;
    const spiel = S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger != null) return;
    if (spiel.spieler[spiel.aktiv] && spiel.spieler[spiel.aktiv].bot) return;
    sprachReset();
    S.undo.push(L.klon(spiel));
    if (S.undo.length > 40) S.undo.shift();
    const spielerVorher = spiel.aktiv;
    const maxDarts = L.dartsProAufnahme(spiel, spiel.spieler[spiel.aktiv]);
    const platz = Math.max(0, maxDarts - spiel.aufnahme.length);
    const liste = darts.slice(0, platz);
    let s = spiel;
    let letztes = { ereignis: "weiter" };
    function turnFertig() {
      return s.aktiv !== spielerVorher || s.sieger != null || (s.hinweis && s.hinweis.art === "leg");
    }
    for (let i = 0; i < liste.length; i++) {
      letztes = L.wurf(s, liste[i]);
      s = letztes.spiel;
      if (turnFertig()) break;
    }
    if (!turnFertig()) {
      while (s.aufnahme.length < maxDarts) {
        letztes = L.wurf(s, { daneben: true });
        s = letztes.spiel;
        if (turnFertig()) break;
      }
    }
    S.daten.laufendesSpiel = s;
    nachWurfLokal(spiel, letztes);
    tonPruefenWurf(spiel, letztes);
    S.mult = 1;
    callerNachAufnahme(spiel, s);
    schliesseModal();
    speichern();
    render();
    if (zugendeFuerErgebnis(letztes)) return;
    toast(text + " · Rückgängig möglich", "Rückgängig", undo);
    if (letztes.ereignis === "leg") zeigeLeg(letztes);
    else if (letztes.ereignis === "spiel") zeigeGewinn();
  }

  function undo() {
    if (onlineAktiv() || S.zugende) return;
    if (!S.undo.length || !S.daten.laufendesSpiel) return;
    // Springt über Bot-Würfe hinweg zum letzten eigenen Spielstand zurück –
    // auch über einen Bust hinweg mit einem Tipp.
    const vor = L.undoZiel(S.undo);
    if (!vor) return;
    S.daten.laufendesSpiel = vor;
    S.mult = 1;
    S.grossAnzeige = false;
    schliesseModal();
    speichern();
    render();
  }

  /* ---------- Große Anzeige ---------- */

  function grossWert(spiel, p) {
    const e = spiel.einstellungen || {};
    if (spiel.modus === "clock") {
      const ziel = L.UHR_ZIELE[p.ziel];
      return { zahl: ziel != null ? ziel : "✓", label: "Ziel", klasse: " gross-ziel" };
    }
    if (spiel.modus === "killer") {
      return { zahl: p.leben > 0 ? p.leben : "✕", label: p.killer ? "Leben · Killer" : "Leben", klasse: " gross-ziel" };
    }
    if (spiel.modus === "cricket") {
      return { zahl: p.punkte, label: e.variante === "cutthroat" ? "Strafpunkte" : "Punkte", klasse: "" };
    }
    if (spiel.modus === "shanghai" || spiel.modus === "bobs27") {
      return { zahl: p.punkte, label: "Punkte", klasse: "" };
    }
    if (spiel.modus === "catch40") {
      return { zahl: p.punkte, label: "Rest · Ziel " + p.ziel + " · " + (p.gesamt || 0) + " Punkte", klasse: "" };
    }
    if (spiel.modus === "training121") {
      return { zahl: p.punkte, label: "Rest · Ziel " + p.ziel + " · Bestes " + (p.hoechstes || "–"), klasse: "" };
    }
    if (spiel.modus === "x01-teams") {
      return { zahl: p.punkte, label: teamName(p.team), klasse: "" };
    }
    return { zahl: p.punkte, label: "Rest", klasse: "" };
  }

  function grossAnzeigeHtml(spiel) {
    const p = spiel.spieler[spiel.aktiv];
    const w = grossWert(spiel, p);
    const e = spiel.einstellungen || {};
    const la = spiel.letzteAufnahme;
    let lzName = "";
    let lzDarts = "Noch keine Aufnahme";
    let lzSumme = "";
    if (la && Array.isArray(la.darts) && la.darts.length) {
      const werfer = spiel.spieler[la.spieler];
      lzName = werfer ? werfer.name : "";
      lzDarts = la.darts.map(function (d) { return L.dartLabel(d); }).join(" · ");
      const summe = la.darts.reduce(function (a, d) { return a + L.dartWert(d); }, 0);
      if (spiel.modus === "x01" || spiel.modus === "x01-teams" || spiel.modus === "elimination") lzSumme = "= " + summe;
      else if (spiel.modus === "shanghai" || spiel.modus === "bobs27") lzSumme = summe ? "+" + summe : "";
    }
    const chips = spiel.spieler.map(function (q, i) {
      const qw = grossWert(spiel, q);
      return '<span class="gross-chip ' + (i === spiel.aktiv ? "aktiv" : "") + '" data-spieler="' + i + '"><span class="gross-chip-name">' + esc(q.name) + (q.bot ? " · Bot" : "") + '</span><b>' + qw.zahl + '</b></span>';
    }).join("");
    const legText = e.legs > 1 ? ' · Leg <span class="fb-leg-nr">' + spiel.leg + '</span> · Best of ' + (e.legs * 2 - 1) : "";
    return '<section class="gross-anzeige" data-aktion="gross-zu" role="button" tabindex="0" aria-label="Große Anzeige. Tippen zum Zurückkehren.">' +
      '<div class="gross-kopf"><span class="gross-titel">' + esc(L.modusName(spiel)) + legText + '</span><span class="gross-werfer">' + esc(p.name) + (p.bot ? " · Bot" : "") + (e.handicap ? " · Handicap" : "") + '</span></div>' +
      '<div class="gross-mitte"><div class="gross-zahl' + (w.klasse || "") + '" data-spieler="' + spiel.aktiv + '">' + w.zahl + '</div><div class="gross-label">' + esc(w.label) + '</div></div>' +
      '<div class="gross-letzte"><div class="gross-lz-kopf">Letzte Aufnahme' + (lzName ? " · " + esc(lzName) : "") + '</div>' +
        '<div class="gross-lz-inhalt"><span class="gross-lz-darts">' + lzDarts + '</span>' + (lzSumme ? '<span class="gross-lz-summe">' + lzSumme + '</span>' : "") + '</div></div>' +
      '<div class="gross-spieler">' + chips + '</div>' +
      '<div class="gross-zurueck">Tippen zum Zurückkehren</div>' +
    '</section>';
  }

  /* ---------- Zug-Ende-Anzeige (2.3) ---------- */

  const ZE_RING_R = 20;
  const ZE_RING_UMFANG = 2 * Math.PI * ZE_RING_R;

  function zugendeStopp() {
    if (S.zugTimer) { clearInterval(S.zugTimer); S.zugTimer = null; }
  }

  function versteckeZugende() {
    zugendeStopp();
    S.zugende = null;
    const el = $("#zugende");
    if (el) { el.hidden = true; el.innerHTML = ""; el.classList.remove("ueber-modal"); }
  }

  function zeigeZugende(daten) {
    if (!daten) return;
    zugendeStopp();
    clearTimeout(S.botTimer);
    S.botTimer = null;
    S.zugende = Object.assign({ dauer: L.ZUG_ENDE_SEKUNDEN, start: Date.now() }, daten);
    const zEl = $("#zugende");
    if (zEl) zEl.classList.toggle("ueber-modal", !!(S.liveKamera && S.liveKamera.aktiv));
    haptik(12);
    zeichneZugende();
    zugendeTick();
    if (S.zugende) S.zugTimer = setInterval(zugendeTick, 80);
  }

  function zeichneZugende() {
    const el = $("#zugende");
    if (!el) return;
    const z = S.zugende;
    if (!z) { el.hidden = true; el.innerHTML = ""; return; }
    let kopf = "";
    let mitte = "";
    let weiterLabel = "";
    let weiterName = "";
    if (z.art === "daily") {
      const d = z.daily;
      const info = d.info;
      kopf = '<div class="ze-kopf"><div class="ze-kopf-zeile"><span class="fb-label">Tages-Checkout · ' + esc(d.stName) + '</span><span class="ze-name">Rest ' + esc(d.rest) + '</span></div>' +
        '<p class="ze-kopf-sub">Checkout in höchstens ' + esc(d.maxDarts) + ' Darts · Double-Out</p></div>';
      mitte = '<div class="ze-mitte ' + (info.geloest ? "ze-schwarz" : "ze-rot") + '">' +
        '<div class="ze-gross ze-gross-daily' + (info.geloest ? "" : " ze-lang") + '">' + esc(info.titel) + '</div>' +
        '<p class="ze-text">' + esc(info.grund) + '</p>' +
        (info.dartsText ? '<p class="ze-darts">' + esc(info.dartsText) + '</p>' : '') +
        '<p class="ze-klein">' + esc(info.klein) + '</p>' +
      '</div>';
      weiterLabel = "";
      weiterName = "Ergebnis & Route";
    } else {
      const info = z.info;
      kopf = '<div class="ze-kopf"><div class="ze-kopf-zeile"><span class="fb-label">Zug beendet' + (z.modusName ? ' · ' + esc(z.modusName) : '') + '</span><span class="ze-name">' + esc(info.name) + '</span></div>' + (z.kopfHtml || '') + '</div>';
      if (info.bust) {
        mitte = '<div class="ze-mitte ze-rot ze-bust">' +
          '<p class="ze-werfer">' + esc(info.name) + '</p>' +
          '<div class="ze-gross ze-gross-bust">BUST</div>' +
          '<p class="ze-grund">' + esc(info.grund) + '</p>' +
          (info.dartsText ? '<p class="ze-darts">' + esc(info.dartsText) + '</p>' : '') +
          '<p class="ze-klein">' + esc(info.klein) + '</p>' +
        '</div>';
      } else {
        mitte = '<div class="ze-mitte ze-rot">' +
          '<p class="ze-werfer">' + esc(info.name) + '</p>' +
          '<div class="ze-gross ze-gross-summe">' + esc(info.summe) + '</div>' +
          '<p class="ze-label">' + esc(info.label) + '</p>' +
          (info.dartsText ? '<p class="ze-darts">' + esc(info.dartsText) + '</p>' : '') +
        '</div>';
      }
      weiterLabel = "Jetzt dran";
      weiterName = info.naechsterName || "";
    }
    el.innerHTML = kopf + mitte +
      '<button type="button" class="ze-weiter" data-aktion="zug-weiter" aria-label="Weiter">' +
        '<span class="ze-ring" aria-hidden="true"><svg viewBox="0 0 48 48"><circle class="ze-ring-spur" cx="24" cy="24" r="' + ZE_RING_R + '"></circle><circle class="ze-ring-lauf" id="zeRing" cx="24" cy="24" r="' + ZE_RING_R + '"></circle></svg><b id="zeZahl">' + esc(L.ZUG_ENDE_SEKUNDEN) + '</b></span>' +
        '<span class="ze-weiter-text">WEITER</span>' +
        (weiterName ? '<span class="ze-weiter-name">' + (weiterLabel ? '<small>' + esc(weiterLabel) + '</small>' : '') + esc(weiterName) + '</span>' : '') +
      '</button>';
    el.hidden = false;
    const ring = document.getElementById("zeRing");
    if (ring) {
      ring.style.strokeDasharray = ZE_RING_UMFANG.toFixed(2);
      ring.style.strokeDashoffset = "0";
    }
    try {
      const btn = el.querySelector(".ze-weiter");
      if (btn) btn.focus({ preventScroll: true });
    } catch (e) {}
  }

  function zugendeTick() {
    const z = S.zugende;
    if (!z) return;
    const stand = L.zugEndeStand(Date.now() - z.start, z.dauer);
    const zahl = document.getElementById("zeZahl");
    if (zahl) zahl.textContent = String(Math.max(0, stand.sekunden));
    const ring = document.getElementById("zeRing");
    if (ring) ring.style.strokeDashoffset = (ZE_RING_UMFANG * (1 - stand.anteil)).toFixed(2);
    const btn = document.querySelector("#zugende .ze-weiter");
    if (btn) btn.setAttribute("aria-label", "Weiter – noch " + Math.max(0, stand.sekunden) + " Sekunden");
    if (stand.fertig) zugendeWeiter();
  }

  function zugendeWeiter() {
    const z = S.zugende;
    if (!z) return;
    versteckeZugende();
    if (z.art === "daily" && z.daily) {
      const d = dailyState();
      d.darts = [];
      d.mult = 1;
      d.ergebnis = z.daily.ergebnis;
      d.stufe = z.daily.stufe;
      d.ansicht = "ergebnis";
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    render();
  }

  function zugendeFuerErgebnis(r) {
    if (!r || !r.spiel || S.grossAnzeige) return false;
    const istBust = r.ereignis === "bust";
    const istZugEnde = r.ereignis === "weiter" && !!(r.ergebnis && r.ergebnis.zugEnde);
    if (!istBust && !istZugEnde) return false;
    const spiel = r.spiel;
    const info = L.zugEndeInfo(spiel, spiel.letzterZug);
    if (!info) return false;
    let kopfHtml = "";
    try {
      kopfHtml = istTeamModus(spiel) ? teamLeiste(spiel) : '<div class="spieler-leiste">' + spielerLeiste(spiel) + '</div>';
    } catch (e) { kopfHtml = ""; }
    // Die Zug-Ende-Anzeige liegt über dem Spiel: Der Kartenwechsel wird erst beim
    // Schließen sichtbar, deshalb den Animationsstand auf "noch nicht gezeigt" setzen.
    spSpielSnap.aktiv = -1;
    zeigeZugende({ art: "spiel", info: info, kopfHtml: kopfHtml, modusName: L.modusName(spiel) });
    return true;
  }

  function zugendeSpielAnzeigen(spiel) {
    if (!spiel || S.grossAnzeige) return false;
    const info = L.zugEndeInfo(spiel, spiel.letzterZug);
    if (!info) return false;
    let kopfHtml = "";
    try {
      kopfHtml = istTeamModus(spiel) ? teamLeiste(spiel) : '<div class="spieler-leiste">' + spielerLeiste(spiel) + '</div>';
    } catch (e) { kopfHtml = ""; }
    // Die Zug-Ende-Anzeige liegt über dem Spiel: Der Kartenwechsel wird erst beim
    // Schließen sichtbar, deshalb den Animationsstand auf "noch nicht gezeigt" setzen.
    spSpielSnap.aktiv = -1;
    zeigeZugende({ art: "spiel", info: info, kopfHtml: kopfHtml, modusName: L.modusName(spiel) });
    return true;
  }

  function dailyAbgebenAnzeigen() {
    const d = dailyState();
    const heute = heuteDatum();
    const auf = L.dailyAufgaben(heute);
    const st = auf.stufen[d.stufe];
    if (!st || !d.darts.length || S.zugende) return;
    const pruefung = L.checkoutPruefen(st.rest, d.darts, st.maxDarts);
    S.daten.daily = L.dailyErgebnisSpeichern(S.daten.daily, heute, d.stufe, d.darts, pruefung.geloest);
    fortschrittErfassen(aktiverSpielerName(), { aufnahmen: 1, darts: d.darts.length, trainingsDarts: d.darts.length, aufgaben: pruefung.geloest ? 1 : 0 });
    const ergebnis = Object.assign({}, pruefung, {
      besteRoute: st.loesung,
      erklaerung: L.checkoutRouteErklaerung(st.rest, st.loesung),
      eigeneErklaerung: d.darts.length ? L.checkoutRouteErklaerung(st.rest, d.darts) : ""
    });
    d.ergebnis = ergebnis;
    speichern();
    render();
    const info = L.zugEndeDaily(st.rest, d.darts, st.maxDarts);
    zeigeZugende({
      art: "daily",
      daily: { stufe: d.stufe, stName: st.name, rest: st.rest, maxDarts: st.maxDarts, ergebnis: ergebnis, info: info, darts: d.darts.slice() }
    });
  }

  /* ---------- Aufnahme korrigieren ---------- */

  function aufnahmeText(darts) {
    if (!darts || !darts.length) return "–";
    return darts.map(function (d) { return L.dartLabel(d); }).join(" · ");
  }

  function zeigeKorrekturListe() {
    const spiel = aktivesSpiel();
    if (!spiel || onlineAktiv()) return;
    S.korrektur = null;
    const log = Array.isArray(spiel.aufnahmenLog) ? spiel.aufnahmenLog : [];
    if (!log.length) {
      toast("Noch keine abgeschlossenen Aufnahmen zum Korrigieren.");
      return;
    }
    const zeilen = [];
    for (let i = log.length - 1; i >= 0 && zeilen.length < 40; i--) {
      const v = log[i];
      const werfer = spiel.spieler[v.spieler];
      const darts = v.darts || [];
      const summe = darts.reduce(function (a, d) { return a + L.dartWert(d); }, 0);
      zeilen.push('<button type="button" class="korr-zeile" data-aktion="korr-waehlen" data-wert="' + i + '">' +
        '<span class="korr-meta">Leg ' + (v.leg || 1) + ' · ' + esc(werfer ? werfer.name : "?") + '</span>' +
        '<span class="korr-darts">' + esc(aufnahmeText(darts)) + '</span>' +
        (summe ? '<span class="korr-summe">' + summe + '</span>' : "") +
        '<span class="korr-pfeil">Bearbeiten</span></button>');
    }
    modal(
      '<div class="einst-kopf"><div><p class="ueber">Korrektur</p><h2>Aufnahme korrigieren</h2>' +
        '<p class="hinweis">Wähle die falsch eingegebene Aufnahme. Das Spiel wird danach neu berechnet – das Leg läuft weiter, ohne Neustart.</p></div></div>' +
      '<div class="korr-liste">' + zeilen.join("") + '</div>' +
      (log.length > 40 ? '<p class="hinweis">Es werden die letzten 40 Aufnahmen angezeigt.</p>' : "") +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="modal-zu">Schließen</button></div>',
      true, true
    );
  }

  function korrEditorModal() {
    const spiel = aktivesSpiel();
    const k = S.korrektur;
    if (!spiel || !k || !Array.isArray(spiel.aufnahmenLog) || !spiel.aufnahmenLog[k.idx]) { schliesseModal(); return; }
    const v = spiel.aufnahmenLog[k.idx];
    const werfer = spiel.spieler[v.spieler];
    const maxDarts = L.dartsProAufnahme(spiel, werfer);
    const darts = k.darts || [];
    const mult = k.mult || 1;
    const voll = darts.length >= maxDarts;
    const summe = darts.reduce(function (a, d) { return a + L.dartWert(d); }, 0);
    const chips = darts.map(function (d, i) {
      return '<button type="button" class="korr-chip" data-aktion="korr-weg" data-wert="' + i + '" aria-label="' + esc(L.dartLabel(d)) + ' entfernen">' + esc(L.dartLabel(d)) + ' <span aria-hidden="true">×</span></button>';
    }).join("");
    let leer = "";
    for (let i = darts.length; i < maxDarts; i++) leer += '<span class="wurf-chip leer">–</span>';
    let zahlen = "";
    for (let n = 1; n <= 20; n++) {
      zahlen += '<button type="button" class="pad-zahl korr-zahl" data-aktion="korr-wurf" data-seg="' + n + '" data-mult="' + mult + '"' + (voll ? " disabled" : "") + '>' + n + '<small>' + (n * mult) + '</small></button>';
    }
    modal(
      '<div class="einst-kopf"><div><p class="ueber">Leg ' + (v.leg || 1) + ' · ' + esc(werfer ? werfer.name : "") + '</p><h2>Aufnahme korrigieren</h2>' +
        '<p class="hinweis">Darts antippen zum Ändern. Speichern berechnet alles danach neu – die laufende Aufnahme bleibt erhalten.</p></div></div>' +
      '<div class="korr-editor"><div class="wurf-slots korr-slots">' + chips + leer + (darts.length ? '<span class="wurf-summe">= ' + summe + '</span>' : "") + '</div>' +
        '<div class="korr-pad">' +
          '<div class="pad-modis korr-modis">' +
            '<button type="button" class="pad-modus ' + (mult === 1 ? "aktiv" : "") + '" data-aktion="korr-mult" data-wert="1" aria-pressed="' + (mult === 1) + '">Einfach</button>' +
            '<button type="button" class="pad-modus ' + (mult === 2 ? "aktiv" : "") + '" data-aktion="korr-mult" data-wert="2" aria-pressed="' + (mult === 2) + '">Doppel</button>' +
            '<button type="button" class="pad-modus ' + (mult === 3 ? "aktiv" : "") + '" data-aktion="korr-mult" data-wert="3" aria-pressed="' + (mult === 3) + '">Dreifach</button>' +
          '</div>' +
          '<div class="korr-zahlen">' + zahlen +
            '<button type="button" class="pad-key korr-sonder" data-aktion="korr-wurf" data-seg="25" data-mult="1"' + (voll ? " disabled" : "") + '>25<small>Bull</small></button>' +
            '<button type="button" class="pad-key korr-sonder" data-aktion="korr-wurf" data-seg="25" data-mult="2"' + (voll ? " disabled" : "") + '>50<small>D-Bull</small></button>' +
            '<button type="button" class="pad-key korr-sonder" data-aktion="korr-daneben"' + (voll ? " disabled" : "") + '>0<small>Daneben</small></button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="knopfreihe">' +
        '<button type="button" class="knopf leise" data-aktion="korr-zurueck">Zurück zur Liste</button>' +
        '<button type="button" class="knopf leise" data-aktion="modal-zu">Abbrechen</button>' +
        '<button type="button" class="knopf gold" data-aktion="korr-speichern"' + (darts.length ? "" : " disabled") + '>Aufnahme speichern</button>' +
      '</div>',
      true, true
    );
  }

  function korrWaehlen(idx) {
    const spiel = aktivesSpiel();
    const i = Number(idx);
    if (!spiel || onlineAktiv() || !Array.isArray(spiel.aufnahmenLog) || !spiel.aufnahmenLog[i]) return;
    S.korrektur = { idx: i, darts: L.klon(spiel.aufnahmenLog[i].darts || []), mult: 1 };
    korrEditorModal();
  }

  function korrWurf(seg, mult) {
    const spiel = aktivesSpiel();
    const k = S.korrektur;
    if (!spiel || !k) return;
    const v = spiel.aufnahmenLog[k.idx];
    if (!v) return;
    if (k.darts.length >= L.dartsProAufnahme(spiel, spiel.spieler[v.spieler])) return;
    k.darts.push({ segment: Number(seg) || 0, mult: Number(mult) || 1, daneben: false });
    k.mult = 1;
    korrEditorModal();
  }

  function korrDaneben() {
    const spiel = aktivesSpiel();
    const k = S.korrektur;
    if (!spiel || !k) return;
    const v = spiel.aufnahmenLog[k.idx];
    if (!v) return;
    if (k.darts.length >= L.dartsProAufnahme(spiel, spiel.spieler[v.spieler])) return;
    k.darts.push({ segment: 0, mult: 0, daneben: true });
    k.mult = 1;
    korrEditorModal();
  }

  function korrWeg(i) {
    const k = S.korrektur;
    if (!k || !k.darts) return;
    if (i >= 0 && i < k.darts.length) k.darts.splice(i, 1);
    korrEditorModal();
  }

  function korrSpeichern() {
    const spiel = aktivesSpiel();
    const k = S.korrektur;
    if (!spiel || !k || onlineAktiv()) return;
    if (!k.darts || !k.darts.length) { toast("Mindestens einen Dart eingeben."); return; }
    let neu;
    try { neu = L.korrigiereAufnahme(spiel, k.idx, k.darts); }
    catch (e) { toast(e.message); return; }
    if (S.undo.length >= 40) S.undo.shift();
    S.undo.push(L.klon(spiel));
    S.daten.laufendesSpiel = neu;
    S.korrektur = null;
    S.mult = 1;
    speichern();
    schliesseModal();
    render();
    toast("Aufnahme korrigiert · Rückgängig möglich", "Rückgängig", undo);
    if (neu.sieger != null) zeigeGewinn();
  }

  function callerBruecke() {
    try { return window.FlightBullTts || window.VolltrefferTts || null; } catch (e) { return null; }
  }

  function callerSprachAus() {
    return !!(callerBruecke() || ("speechSynthesis" in window));
  }

  function callerStopp() {
    const b = callerBruecke();
    if (b) { try { b.stoppen(); } catch (e) {} }
    try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (e) {}
  }

  function callerSageText(text) {
    if (!text) return false;
    const b = callerBruecke();
    if (b) {
      try {
        if (typeof b.istBereit !== "function" || b.istBereit()) {
          const ok = b.sprechen(String(text));
          if (ok !== false) return true;
        }
      } catch (e) {
        // Ohne nutzbare Android-TTS unten auf die Browser-Sprachausgabe ausweichen.
      }
    }
    if (!("speechSynthesis" in window)) return false;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "de-DE";
      u.rate = 1.05;
      synth.speak(u);
      return true;
    } catch (e) {
      return false;
    }
  }

  function callerNachAufnahme(vorher, spiel) {
    if (!spielOption("caller") || !spiel || !vorher) return;
    let text = "";
    if (spiel.sieger != null) {
      text = spiel.spieler[spiel.sieger].name + " gewinnt.";
    } else if (spiel.aktiv !== vorher.aktiv) {
      const p = spiel.spieler[spiel.aktiv];
      if (spiel.modus === "x01" || spiel.modus === "elimination" || spiel.modus === "x01-teams") text = p.name + ", Rest " + p.punkte;
      else if (spiel.modus === "cricket") text = p.name + ", " + p.punkte + " Punkte";
      else if (spiel.modus === "clock") {
        const z = L.UHR_ZIELE[p.ziel];
        text = p.name + ", " + (z == null ? "fertig" : z === 25 ? "Bull" : "Ziel " + z);
      } else if (spiel.modus === "killer") text = p.name + ", " + p.leben + " Leben";
      else if (spiel.modus === "shanghai") text = p.name + ", Ziel " + p.ziel + ", " + p.punkte + " Punkte";
      else if (spiel.modus === "bobs27") text = p.name + ", " + p.punkte + " Punkte";
      else if (spiel.modus === "catch40") text = p.name + ", Rest " + p.punkte + ", " + (p.gesamt || 0) + " Punkte";
      else if (spiel.modus === "training121") text = p.name + ", Ziel " + p.ziel + ", Bestes " + (p.hoechstes || 0);
    }
    if (text) callerSageText(text);
  }

  function zeigeInfo(key) {
    const e = ERKLAERUNGEN[key];
    if (!e) return;
    modal(
      '<div class="info-kopf"><span class="info-symbol" aria-hidden="true">' + ICONS.info + "</span><div>" +
        '<p class="ueber">Erklärung</p><h2>' + esc(e.titel) + "</h2></div></div>" +
      (e.unter ? '<p class="hinweis info-unter">' + esc(e.unter) + "</p>" : "") +
      '<ul class="info-liste">' + e.punkte.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="modal-zu">Verstanden</button></div>',
      true
    );
  }

  function zeigeSpielEinstellungen() {
    const spiel = aktivesSpiel();
    if (!spiel) return;
    const callerOk = callerSprachAus();
    const imOnline = onlineAktiv();
    const istTeam = istTeamModus(spiel);
    const hcSpiel = !!(spiel.modus === "x01" && spiel.einstellungen && spiel.einstellungen.handicap);
    const ohneElo = !!(spiel.einstellungen && spiel.einstellungen.elo === false);
    const wbAn = !!(spiel.einstellungen && spiel.einstellungen.wurfbild);
    const zLink = zuschauerLink();
    const zBlock = zLink
      ? '<div class="fb-einst-zuschauer"><div class="fb-einst-zuschauer-text"><span class="fb-label">Zuschauer-Anzeige</span><code>' + esc(zLink) + '</code><small>Nur Anzeige für TV oder Laptop – im Browser öffnen, keine Eingabe.</small></div>' +
        '<div class="fb-qr-box fb-qr-klein" aria-label="QR-Code zum Zuschauer-Link">' + L.qrSvg(zLink) + '</div>' +
        '<button type="button" class="knopf leise klein" data-aktion="zuschauer-kopieren">Link kopieren</button></div>'
      : "";
    const wbZeile = (!imOnline && wurfbildErlaubt(spiel.modus))
      ? '<div class="einst-zeile"><div class="einst-text"><strong>Wurfbild erfassen</strong><small>' + (wbAn
          ? "An – jeder eingegebene Dart wird mit Zahl und Ring für das Wurfbild gespeichert. Kein extra Tipp nötig."
          : "Aus – für dieses Spiel werden keine Wurfbild-Daten gespeichert. Jederzeit einschaltbar.") + '</small></div>' +
        schalterHtml(wbAn, "spiel-wurfbild", { label: "Wurfbild erfassen" }) + "</div>"
      : "";
    function zeile(key, titel, text) {
      const an = spielOption(key);
      return '<div class="einst-zeile"><div class="einst-text"><strong>' + titel + "</strong><small>" + text + '</small></div>' +
        schalterHtml(an, "spiel-option", { wert: key, label: titel }) + "</div>";
    }
    const eloText = hcSpiel
      ? "Aus – Handicap-Spiel: immer ohne Elo, zählt nicht für die Rangliste."
      : istTeam
        ? "Aus – Team-Spiel: zählt nicht in Spielerstatistik und Rangliste."
        : imOnline
          ? (ohneElo ? "Aus – ohne Elo, zählt nicht für die Rangliste." : "An – zählt für die Rangliste.") + " Im Online-Raum festgelegt."
          : (ohneElo ? "Aus – ohne Elo: kommt in den Verlauf, aber nicht in die Rangliste." : "An – zählt für Rangliste und Ligen.");
    const eloZeile = '<div class="einst-zeile"><div class="einst-text"><strong>Elo zählen</strong><small>' + eloText + "</small></div>" +
      (imOnline || istTeam || hcSpiel
        ? schalterHtml(!ohneElo, null, { label: "Elo zählen" })
        : schalterHtml(!ohneElo, "spiel-elo", { label: "Elo zählen" })) +
      "</div>";
    modal(
      '<div class="einst-kopf"><div><p class="ueber">Im Spiel</p><h2>Einstellungen</h2>' +
        '<p class="hinweis">' + esc(L.modusName(spiel)) + " · " + esc(regelnKurz(spiel)) + "</p></div>" +
        '<span class="einst-ico" aria-hidden="true">' + ICONS.zahnrad + "</span></div>" +
      '<div class="einst-liste">' +
        eloZeile +
        wbZeile +
        zeile("board", "Board anzeigen", "Dartboard-Grafik unter der Eingabe") +
        zeile("bilder", "Spielerbilder", "Initialen-Kreise bei den Spielern") +
        zeile("kamera", "Kamera-Hilfe", "Kamera-Karte und „Würfe scannen“ im Spiel") +
        zeile("caller", "Caller (Ansage)", "Sagt nach jeder Aufnahme Spieler und Stand an" + (callerOk ? "" : " · hier nicht verfügbar")) +
      "</div>" +
      zBlock +
      '<button type="button" class="knopf einst-regeln" data-aktion="info" data-wert="' + infoKeyVonSpiel(spiel) + '">' + ICONS.info + "<span>Spielregeln anzeigen</span></button>" +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="modal-zu">Spiel fortsetzen</button></div>' +
      '<button type="button" class="knopf einst-beenden" data-aktion="spiel-beenden">Spiel beenden</button>',
      true
    );
  }

  function spielOptionUmschalten(key) {
    if (!S.daten || !S.daten.einstellungen || !S.daten.einstellungen.spiel) return;
    if (["board", "bilder", "kamera", "caller"].indexOf(key) < 0) return;
    const sp = S.daten.einstellungen.spiel;
    if (key === "caller" && !sp.caller && !callerSprachAus()) {
      toast("Sprachansage wird auf diesem Gerät nicht unterstützt.");
      return;
    }
    sp[key] = !sp[key];
    if (key === "caller" && !sp[key]) callerStopp();
    speichern();
    render();
    const modalEl = $("#modal");
    if (modalEl && !modalEl.hidden) zeigeSpielEinstellungen();
    if (key === "caller" && sp[key]) callerSageText("Sprachansage ist an.");
  }

  function spielWurfbildUmschalten() {
    const spiel = aktivesSpiel();
    if (!spiel || onlineAktiv() || !wurfbildErlaubt(spiel.modus)) return;
    if (!spiel.einstellungen) spiel.einstellungen = {};
    const an = !spiel.einstellungen.wurfbild;
    spiel.einstellungen.wurfbild = an;
    if (an) {
      spiel.spieler.forEach(function (p) {
        if (!p.wurfbild || typeof p.wurfbild !== "object") p.wurfbild = L.leererWurfbild();
      });
    }
    speichern();
    render();
    const modalEl = $("#modal");
    if (modalEl && !modalEl.hidden) zeigeSpielEinstellungen();
    toast(an ? "Wurfbild an: Jeder Dart wird gespeichert." : "Wurfbild aus: Für dieses Spiel wird nichts gespeichert.");
  }

  function spielEloUmschalten() {
    const spiel = aktivesSpiel();
    if (!spiel) return;
    if (onlineAktiv()) {
      toast("Elo wird im Online-Raum festgelegt.");
      return;
    }
    if (spiel.modus === "x01" && spiel.einstellungen && spiel.einstellungen.handicap) {
      toast("Handicap-Spiele sind immer ohne Elo.");
      return;
    }
    if (istTeamModus(spiel)) {
      toast("Team-Spiele zählen nicht für die Rangliste.");
      return;
    }
    if (!spiel.einstellungen) spiel.einstellungen = {};
    spiel.einstellungen.elo = spiel.einstellungen.elo === false;
    speichern();
    render();
    const modalEl = $("#modal");
    if (modalEl && !modalEl.hidden) zeigeSpielEinstellungen();
    toast(spiel.einstellungen.elo === false ? "Ohne Elo: Das Spiel zählt nicht für die Rangliste." : "Elo zählt wieder für dieses Spiel.");
  }

  function botTag(name) {
    const info = L.botInfo(name);
    if (!info) return "";
    if (info.eigene) return ' <span class="bot-tag" title="Eigener Bot · Average ' + fmtZahl(info.avg, 1) + '">Eigener Bot</span>';
    if (info.pro) return ' <span class="bot-tag pro" title="Profi-Bot · Elo ' + info.elo + ' · Näherung aus öffentlichen Statistiken">Profi-Bot</span>';
    return ' <span class="bot-tag" title="Bot · Elo ' + info.elo + (info.profil ? ' · ' + esc(info.profil) : '') + '">Bot</span>';
  }

  function eloDeltaHtml(delta, aus) {
    if (aus) return '<span class="elo-delta neutral">ohne Elo</span>';
    if (!delta) return '<span class="elo-delta neutral">±0</span>';
    return '<span class="elo-delta ' + (delta > 0 ? "plus" : "minus") + '">' + (delta > 0 ? "+" : "") + delta + "</span>";
  }

  function ligaChipHtml(elo) {
    const liga = L.eloLiga(elo);
    return '<span class="liga-chip liga-' + liga.key + '">' + liga.name + "</span>";
  }

  function ligaWechselHtml(name, alt, neu) {
    const a = L.eloLiga(alt);
    const b = L.eloLiga(neu);
    if (a.key === b.key) return "";
    const auf = b.index > a.index;
    return '<span class="liga-wechsel ' + (auf ? "auf" : "ab") + '">' + esc(name) + ": " + (auf ? "Aufstieg" : "Abstieg") + " in Liga " + b.name + "</span>";
  }

  function ligaWechselListeHtml(eintraege) {
    const meldungen = (eintraege || []).map(function (x) {
      if (!x || x.alt == null || x.neu == null) return "";
      return ligaWechselHtml(x.name, x.alt, x.neu);
    }).filter(Boolean);
    return meldungen.length ? '<div class="liga-wechsel-liste">' + meldungen.join("") + "</div>" : "";
  }

  function eloVorschau(spiel) {
    const ohne = !!(spiel.einstellungen && spiel.einstellungen.elo === false);
    const archiv = L.archivEintrag(spiel);
    const schon = S.daten.verlauf.some(function (g) { return g.id === spiel.id; });
    const vorher = L.eloBerechnen(S.daten.verlauf);
    const nachher = schon || ohne ? vorher : L.eloBerechnen(S.daten.verlauf.concat([archiv]));
    const map = {};
    spiel.spieler.forEach(function (p) {
      const alt = vorher.spieler[p.name] ? vorher.spieler[p.name].elo : L.eloStart(p.name);
      const neu = nachher.spieler[p.name] ? nachher.spieler[p.name].elo : alt;
      map[p.name] = { alt: alt, neu: neu, delta: neu - alt, aus: ohne, bot: !!(p.bot || L.istBotName(p.name)) };
    });
    return map;
  }

  function eloZelle(p, elo) {
    const e = elo[p.name] || { neu: L.eloStart(p.name), delta: 0, aus: false };
    return '<td class="elo-zelle"><b>' + e.neu + "</b> " + (e.aus ? '<span class="elo-delta neutral">–</span>' : eloDeltaHtml(e.delta)) + "</td>";
  }

  function zeigeLeg(r) {
    const spiel = aktivesSpiel();
    if (!spiel) return;
    const g = r && r.ergebnis ? r.ergebnis.legGewinner : null;
    const gewinner = spiel.spieler[g] || null;
    const team = istTeamModus(spiel);
    const name = team && gewinner ? teamName(g % 2) : (gewinner ? gewinner.name : "");
    const stand = team
      ? teamName(0) + " " + teamLegs(spiel, 0) + " : " + teamLegs(spiel, 1) + " " + teamName(1)
      : spiel.spieler.map(function (p) { return p.legs; }).join(" : ") + " Legs";
    const lv = Array.isArray(spiel.legVerlauf) && spiel.legVerlauf.length ? spiel.legVerlauf[spiel.legVerlauf.length - 1] : null;
    S.ergebnisKarte = { spiel: L.klon(spiel), art: "leg", legGewinner: name, legGewinnerIndex: g, legNummer: lv && lv.leg != null ? lv.leg : spiel.leg, zeitpunkt: new Date().toISOString() };
    modal(
      '<p class="ueber">Leg beendet</p><h2>' + esc(name) + " gewinnt das Leg</h2>" +
      '<p class="hinweis">Stand: ' + stand + ". Nächstes Leg beginnt " + esc(spiel.spieler[spiel.aktiv].name) + ".</p>" +
      geistErgebnisHtml(spiel) +
      '<div class="knopfreihe"><button type="button" class="knopf" data-aktion="ergebnis-teilen">Teilen</button>' +
      '<button type="button" class="knopf gold" data-aktion="modal-zu">Weiter</button></div>',
      true
    );
  }

  function gewinnWahlErlaubt(spiel) {
    if (!spiel || spiel.sieger == null) return false;
    if (onlineAktiv() || spiel.botDuell || spiel.turnier || spiel.pokal) return false;
    return true;
  }

  // Bei einem Spielgewinn zuerst die Auswahl zeigen; nur Turnier, K.o., Online und Bot-Duelle
  // gehen wie bisher direkt zum Endscreen.
  function zeigeGewinn() {
    const spiel = aktivesSpiel();
    if (!spiel || spiel.sieger == null) return;
    if (!gewinnWahlErlaubt(spiel)) { zeigeSieg(); return; }
    zeigeGewinnWahl();
  }

  function zeigeGewinnWahl() {
    const spiel = aktivesSpiel();
    if (!spiel || spiel.sieger == null) return;
    const gewinner = spiel.spieler[spiel.sieger];
    if (!gewinner) return;
    const istTeam = istTeamModus(spiel);
    const name = istTeam ? teamName(gewinner.team) : gewinner.name;
    const stand = istTeam
      ? esc(teamName(0)) + " " + teamLegs(spiel, 0) + " : " + teamLegs(spiel, 1) + " " + esc(teamName(1))
      : spiel.spieler.map(function (p) { return esc(p.name) + " " + p.legs; }).join(" · ");
    modal(
      '<p class="ueber">Spiel beendet</p><h2>' + esc(name) + " gewinnt</h2>" +
      '<p class="hinweis fb-gewinn-stand">' + stand + "</p>" +
      '<div class="fb-gewinn-wahl">' +
        '<button type="button" class="knopf gold fb-gewinn-knopf" data-aktion="gewinn-weiter"><span class="fb-gewinn-titel">Weiterspielen</span> <span class="fb-gewinn-sub">(nächster Leg)</span></button>' +
        '<button type="button" class="knopf fb-gewinn-knopf" data-aktion="gewinn-neue-runde"><span class="fb-gewinn-titel">Neue Runde</span> <span class="fb-gewinn-sub">Zur Konfiguration mit denselben Spielern</span></button>' +
        '<button type="button" class="knopf leise fb-gewinn-knopf" data-aktion="gewinn-ende"><span class="fb-gewinn-titel">Spiel beenden</span> <span class="fb-gewinn-sub">Endstand mit Statistik und Average</span></button>' +
      "</div>",
      false
    );
  }

  function gewinnWeiterspielen() {
    const spiel = S.daten && S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger == null) return;
    const gewinner = spiel.sieger;
    let neu;
    try { neu = L.weiterSpielen(spiel); } catch (e) { toast(e.message); return; }
    if (!neu || neu.sieger != null) return;
    schliesseModal();
    S.daten.laufendesSpiel = neu;
    S.undo = [];
    S.mult = 1;
    S.grossAnzeige = false;
    sprachReset();
    speichern();
    render();
    callerNachAufnahme({ aktiv: gewinner }, neu);
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function gewinnNeueRunde() {
    const spiel = S.daten && S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger == null) return;
    const e = spiel.einstellungen || {};
    spielBeendenArchivieren(spiel);
    const neuR = S.neueRekorde;
    S.neueRekorde = null;
    S.modus = spiel.modus === "clock" && e.nurDoppel ? "clock-doppel" : spiel.modus;
    S.start = Number(e.start) || 501;
    S.doubleOut = e.doubleOut !== false;
    S.doubleIn = !!e.doubleIn;
    S.legs = Math.max(1, Math.min(3, Number(spiel.legsBasis || e.legs) || 1));
    S.cricketVariante = e.variante === "cutthroat" ? "cutthroat" : "standard";
    S.clockNurDoppel = !!e.nurDoppel;
    S.verfehlt121 = e.verfehlt === "bleiben" ? "bleiben" : "zurueck";
    S.eloAktiv = e.elo !== false;
    S.scorerModus = false;
    S.kategorie = kategorieVonModus(S.modus);
    S.auswahl = spiel.spieler.map(function (p) {
      if (!p.bot && S.daten.namen.indexOf(p.name) < 0) S.daten.namen.push(p.name);
      return { name: p.name, bot: !!p.bot, stufe: p.stufe || 0 };
    });
    S.handicap = {};
    if (spiel.modus === "x01") {
      spiel.spieler.forEach(function (p) {
        const hs = typeof p.handicapStart === "number" ? p.handicapStart : null;
        const ed = Math.max(0, Number(p.extraDarts) || 0);
        if (hs != null || ed > 0) S.handicap[p.name] = { start: hs, extraDarts: ed };
      });
      // Handicap wie im beendeten Spiel: aus Elo automatisch oder ohne Automatik (auch ohne Handicap).
      S.hcAuto = !!spiel.handicapAuto;
    }
    S.daten.laufendesSpiel = null;
    S.undo = [];
    S.mult = 1;
    S.grossAnzeige = false;
    S.startAnsicht = "setup";
    S.tab = "spiel";
    versteckeZugende();
    schliesseModal();
    speichern();
    render();
    fbAnsichtRein();
    try { window.scrollTo(0, 0); } catch (err) {}
    toast("Neue Runde · Spieler und Einstellungen sind vorbelegt." + (neuR && neuR.length ? " Neuer Rekord: " + neuR.map(function (r) { return r.titel + " (" + r.deltaText + ")"; }).join(", ") + "." : ""));
  }

  function zeigeSieg() {
    const spiel = aktivesSpiel();
    if (!spiel || spiel.sieger == null) return;
    S.ergebnisKarte = { spiel: L.klon(spiel), art: "spiel", zeitpunkt: new Date().toISOString() };
    const imOnline = onlineAktiv();
    const istTeam = istTeamModus(spiel);
    const ohneElo = !!(spiel.einstellungen && spiel.einstellungen.elo === false);
    const gewinner = spiel.spieler[spiel.sieger];
    const elo = eloVorschau(spiel);
    const modus = spiel.modus;
    let kopf, zeilen;
    if (modus === "x01" || modus === "elimination") {
      kopf = "<tr><th>Spieler</th><th>Legs</th><th>Schnitt</th><th>Bestes</th><th>180</th><th>Finish</th><th>Elo</th></tr>";
      zeilen = spiel.spieler.map(function (p) {
        const st = p.stats;
        const schnitt = st.darts ? fmtZahl(st.punkte * 3 / st.darts, 1) : "0,0";
        return "<tr><td>" + esc(p.name) + botTag(p.name) + "</td><td>" + p.legs + "</td><td>" + schnitt + "</td><td>" + st.beste +
          "</td><td>" + st.genau180 + "</td><td>" + (st.hoechstesFinish || "-") + "</td>" + eloZelle(p, elo) + "</tr>";
      }).join("");
    } else if (modus === "killer") {
      kopf = "<tr><th>Spieler</th><th>Legs</th><th>Leben</th><th>Schaden</th><th>Elo</th></tr>";
      zeilen = spiel.spieler.map(function (p) {
        return "<tr><td>" + esc(p.name) + botTag(p.name) + "</td><td>" + p.legs + "</td><td>" + Math.max(0, p.leben) + "</td><td>" + p.stats.punkte + "</td>" + eloZelle(p, elo) + "</tr>";
      }).join("");
    } else if (istTeam) {
      kopf = "<tr><th>Team</th><th>Spieler</th><th>Legs</th><th>Punkte</th></tr>";
      zeilen = spiel.spieler.map(function (p) {
        return "<tr><td>" + teamName(p.team) + "</td><td>" + esc(p.name) + botTag(p.name) + "</td><td>" + p.legs + "</td><td>" + p.punkte + "</td></tr>";
      }).join("");
    } else if (modus === "training121") {
      kopf = "<tr><th>Spieler</th><th>Legs</th><th>Bestes</th><th>Elo</th></tr>";
      zeilen = spiel.spieler.map(function (p) {
        return "<tr><td>" + esc(p.name) + botTag(p.name) + "</td><td>" + p.legs + "</td><td>" + (p.hoechstes || 0) + "</td>" + eloZelle(p, elo) + "</tr>";
      }).join("");
    } else if (modus === "shanghai" || modus === "bobs27" || modus === "catch40") {
      kopf = "<tr><th>Spieler</th><th>Legs</th><th>Punkte</th><th>Elo</th></tr>";
      zeilen = spiel.spieler.map(function (p) {
        const wert = modus === "catch40" ? (p.gesamt || 0) : p.punkte;
        return "<tr><td>" + esc(p.name) + botTag(p.name) + "</td><td>" + p.legs + "</td><td>" + wert + "</td>" + eloZelle(p, elo) + "</tr>";
      }).join("");
    } else {
      const cut = spiel.einstellungen && spiel.einstellungen.variante === "cutthroat";
      kopf = "<tr><th>Spieler</th><th>Legs</th><th>" + (modus === "clock" ? "Ziele" : cut ? "Strafpunkte" : "Punkte") + "</th><th>Elo</th></tr>";
      zeilen = spiel.spieler.map(function (p) {
        return "<tr><td>" + esc(p.name) + botTag(p.name) + "</td><td>" + p.legs + "</td><td>" + p.stats.punkte + "</td>" + eloZelle(p, elo) + "</tr>";
      }).join("");
    }
    const gespeichert = !!(S.online && S.online.gespeichert);
    const neueAbzeichen = imOnline ? [] : L.abzeichenNeu(S.daten.verlauf, L.archivEintrag(spiel), S.daten.abzeichen);
    const abzeichenHtml = neueAbzeichen.length
      ? '<div class="sieg-abzeichen"><p class="ueber">Neue Abzeichen</p><div class="sieg-abzeichen-liste">' +
        neueAbzeichen.map(function (b) {
          return '<span class="sieg-abz"><span aria-hidden="true">' + (ABZEICHEN_ICON[b.id] || ABZEICHEN_FALLBACK) + '</span><b>' + esc(b.titel) + '</b><small>' + esc(b.spieler) + '</small></span>';
        }).join("") + '</div></div>'
      : "";
    const onlineKnoepfe =
      '<button type="button" class="knopf leise" data-aktion="sieg-online-verlassen">Raum verlassen</button>' +
      (imOnline && S.online && S.online.host
        ? '<button type="button" class="knopf " data-aktion="sieg-online-revanche" ' + (S.online.busy ? "disabled" : "") + '>Revanche</button>'
        : "") +
      '<button type="button" class="knopf gold" data-aktion="sieg-online-speichern" ' + (gespeichert ? "disabled" : "") + ">" +
      (gespeichert ? "Ergebnis gespeichert ✓" : "Ergebnis speichern") + "</button>";
    const lokalKnoepfe = spiel.pokal
      ? '<button type="button" class="knopf leise" data-aktion="sieg-undo" ' + (S.undo.length ? "" : "disabled") + ">Letzten Wurf zurück</button>" +
        '<button type="button" class="knopf gold" data-aktion="sieg-pokal">Zum Turnier</button>' +
        '<button type="button" class="knopf" data-aktion="ergebnis-teilen">Teilen</button>'
      : '<button type="button" class="knopf leise" data-aktion="sieg-undo" ' + (S.undo.length ? "" : "disabled") + ">Letzten Wurf zurück</button>" +
        (spiel.turnier
          ? '<button type="button" class="knopf leise" data-aktion="sieg-turnier">Zum Turnier</button>'
          : '<button type="button" class="knopf gold" data-aktion="sieg-revanche">Revanche</button>' +
            '<button type="button" class="knopf leise" data-aktion="sieg-neu">Neues Spiel</button>') +
        '<button type="button" class="knopf ' + (spiel.turnier ? "gold" : "") + '" data-aktion="sieg-weiter">Ergebnis speichern</button>' +
        '<button type="button" class="knopf" data-aktion="ergebnis-teilen">Teilen</button>';
    modal(
      '<p class="ueber">Spiel beendet' + (imOnline ? " · Online" : "") + '</p><h2>' + esc(istTeam ? teamName(gewinner.team) + " gewinnt" : gewinner.name + " gewinnt") + "</h2>" +
      '<p class="hinweis">' + (spiel.turnier ? esc(spiel.turnier.name) + " · " : "") + (spiel.pokal ? "K.o.-Turnier · " + esc(spiel.pokal.name || "Turnier") + " · " : "") +
      (istTeam
        ? spiel.spieler.filter(function (p) { return p.team === gewinner.team; }).map(function (p) { return esc(p.name); }).join(" & ")
        : spiel.spieler.map(function (p) { return esc(p.name) + " " + p.legs; }).join(" · ")) + "</p>" +
      (istTeam
        ? '<p class="hinweis elo-hinweis elo-aus-hinweis">Team-Spiel: Mit „Ergebnis speichern“ kommt es in deinen Verlauf, zählt aber nicht in Spielerstatistik und Rangliste.</p>'
        : ohneElo
          ? '<p class="hinweis elo-hinweis elo-aus-hinweis">Ohne Elo: Dieses Spiel zählt nicht für die Rangliste. Mit „Ergebnis speichern“ kommt es trotzdem in Verlauf und Statistik.</p>'
          : '<p class="hinweis elo-hinweis">Elo wie im Schach: Die neue Zahl wird mit „Ergebnis speichern“ übernommen.</p>') +
      (istTeam ? "" : '<div class="elo-vorschau">' + spiel.spieler.map(function (p) {
        const e = elo[p.name] || { neu: L.eloStart(p.name), delta: 0, aus: ohneElo, bot: !!(p.bot || L.istBotName(p.name)) };
        return '<span class="elo-v-chip"><span class="elo-v-name">' + esc(p.name) + botTag(p.name) + "</span><b>" + e.neu + "</b>" + eloDeltaHtml(e.delta, e.aus) + ligaChipHtml(e.neu) + "</span>";
      }).join("") + "</div>") +
      (ohneElo ? "" : ligaWechselListeHtml(spiel.spieler.map(function (p) {
        const e = elo[p.name];
        return e ? { name: p.name, alt: e.alt, neu: e.neu } : null;
      }))) +
      '<div class="stat-rahmen" style="margin-top:14px"><table class="statistik"><thead>' + kopf + "</thead><tbody>" + zeilen + "</tbody></table></div>" +
      abzeichenHtml +
      geistErgebnisHtml(spiel) +
      '<div class="knopfreihe">' + (imOnline ? onlineKnoepfe + '<button type="button" class="knopf" data-aktion="ergebnis-teilen">Teilen</button>' : lokalKnoepfe) + "</div>",
      false,
      true
    );
  }

  function spielBeendenArchivieren(spiel) {
    if (!S.daten.verlauf.some(function (g) { return g.id === spiel.id; })) {
      archivHinzufuegen(spiel);
      if (spiel.turnier && S.daten.turnier && S.daten.turnier.id === spiel.turnier.id) {
        S.daten.turnier = L.turnierErgebnis(S.daten.turnier, spiel.turnier.matchId, {
          siegerName: spiel.spieler[spiel.sieger].name,
          legsA: spiel.spieler[0].legs,
          legsB: spiel.spieler[1].legs
        });
      }
      if (spiel.pokal && Array.isArray(S.daten.pokale)) {
        const pi = S.daten.pokale.findIndex(function (x) { return x && x.id === spiel.pokal.id; });
        if (pi >= 0) {
          const neuP = L.pokalAusSpiel(S.daten.pokale[pi], spiel.pokal.matchId, spiel);
          if (neuP) S.daten.pokale[pi] = neuP;
        }
      }
    }
  }

  function spielRevanche() {
    const spiel = S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger == null) return;
    let neu;
    try { neu = L.revancheSpiel(spiel); } catch (e) { toast(e.message); return; }
    spielBeendenArchivieren(spiel);
    versteckeZugende();
    S.daten.laufendesSpiel = neu;
    S.undo = [];
    S.mult = 1;
    S.grossAnzeige = false;
    S.startAnsicht = "home";
    S.kategorie = null;
    speichern();
    schliesseModal();
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
    const neuR = S.neueRekorde;
    S.neueRekorde = null;
    toast("Revanche läuft · gleiche Spieler und Einstellungen." + (neuR && neuR.length ? " Neuer Rekord: " + neuR.map(function (r) { return r.titel + " (" + r.deltaText + ")"; }).join(", ") + "." : ""));
  }

  function spielAbschliessen(feiern) {
    const spiel = S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger == null) return;
    const pokalRef = spiel.pokal && Array.isArray(S.daten.pokale) && S.daten.pokale.some(function (x) { return x && x.id === spiel.pokal.id; }) ? { id: spiel.pokal.id } : null;
    spielBeendenArchivieren(spiel);
    versteckeZugende();
    S.daten.laufendesSpiel = null;
    S.undo = [];
    S.grossAnzeige = false;
    S.startAnsicht = pokalRef ? "pokal" : "home";
    if (pokalRef) { const pst = pokalState(); pst.ansicht = "detail"; pst.detailId = pokalRef.id; }
    S.kategorie = null;
    speichern();
    schliesseModal();
    render();
    if (pokalRef) pokalBotsSpielen(pokalRef.id);
    if (feiern !== false && $("#modal").hidden) rekordFeierZeigen();
  }

  function spielAbbrechen() {
    if (onlineAktiv()) {
      frage("Online-Raum verlassen? Das laufende Online-Spiel wird für dich beendet.", "Raum verlassen", function () {
        onlineVerlassen();
      });
      return;
    }
    const spiel = S.daten.laufendesSpiel;
    if (!spiel) return;
    frage("Spiel ohne Ergebnis beenden?", "Spiel beenden", function () {
      const snapshot = L.klon(spiel);
      if (spiel.turnier && S.daten.turnier && S.daten.turnier.id === spiel.turnier.id) {
        S.daten.turnier = L.turnierAbbrechen(S.daten.turnier, spiel.turnier.matchId);
      }
      let pokalAbbr = null;
      if (spiel.pokal && Array.isArray(S.daten.pokale)) {
        const pi = S.daten.pokale.findIndex(function (x) { return x && x.id === spiel.pokal.id; });
        if (pi >= 0) {
          const q = L.pokalSpielMerken(S.daten.pokale[pi], spiel.pokal.matchId, null);
          if (q) S.daten.pokale[pi] = q;
          pokalAbbr = { id: spiel.pokal.id };
        }
      }
      versteckeZugende();
      S.daten.laufendesSpiel = null;
      S.undo = [];
      S.grossAnzeige = false;
      S.startAnsicht = pokalAbbr ? "pokal" : "home";
      if (pokalAbbr) { const pst = pokalState(); pst.ansicht = "detail"; pst.detailId = pokalAbbr.id; }
      S.kategorie = null;
      speichern();
      render();
      zeigeAbbruchErgebnis(snapshot);
    });
  }

  /* ---------- Live-Kamera-Scanner ---------- */

  function liveBotErlaubt() {
    const lk = S.liveKamera;
    return !!(lk && lk.aktiv && lk.ansicht === "live" && !lk.pausiert && !lk.pruefen);
  }

  function liveGeraetName(geraet) {
    if (!geraet) return "Kamera";
    const n = String(geraet.name || "").trim();
    return n || "Kamera";
  }

  function liveGeraetKopie(geraet) {
    if (!geraet) return null;
    const id = String(geraet.id || "").trim().slice(0, 200);
    if (!id) return null;
    return { id: id, name: String(geraet.name || "").trim().slice(0, 120) };
  }

  function liveWahlLesen() {
    try {
      const roh = localStorage.getItem(KEY_KAMERA_WAHL);
      if (!roh) return null;
      return liveGeraetKopie(JSON.parse(roh));
    } catch (e) { return null; }
  }

  function liveWahlMerken(geraet) {
    const g = liveGeraetKopie(geraet);
    if (!g || /^kamera-\d+$/.test(g.id)) return;
    try { localStorage.setItem(KEY_KAMERA_WAHL, JSON.stringify(g)); } catch (e) {}
  }

  async function liveGeraeteAuflisten() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== "function") return [];
    try {
      const alle = await navigator.mediaDevices.enumerateDevices();
      const geraete = [];
      (alle || []).forEach(function (d) {
        if (!d || d.kind !== "videoinput") return;
        const id = String(d.deviceId || "").trim() || ("kamera-" + (geraete.length + 1));
        const name = String(d.label || "").trim() || ("Kamera " + (geraete.length + 1));
        if (geraete.some(function (g) { return g.id === id; })) return;
        geraete.push({ id: id, name: name });
      });
      return geraete;
    } catch (e) { return []; }
  }

  function liveGeraetAusTrack(stream, liste) {
    try {
      const tracks = stream && stream.getVideoTracks ? stream.getVideoTracks() : [];
      const t = tracks && tracks[0];
      if (!t) return null;
      const st = typeof t.getSettings === "function" ? (t.getSettings() || {}) : {};
      const id = String(st.deviceId || "").trim();
      const label = String(t.label || "").trim();
      if (id) {
        const hit = (liste || []).find(function (g) { return g.id === id; });
        return hit || { id: id, name: label || "Kamera" };
      }
      if (label) {
        const hit = (liste || []).find(function (g) { return g.name === label; });
        return hit || null;
      }
    } catch (e) {}
    return null;
  }

  function liveKameraNameSetzen(lk) {
    const el = $("#liveKameraName");
    if (!el) return;
    el.textContent = lk && lk.geraet
      ? "Kamera: " + liveGeraetName(lk.geraet) + " · nichts wird gespeichert."
      : "Kamera · nichts wird gespeichert.";
  }

  function liveGeraeteWahlFuellen(lk) {
    const box = $("#liveGeraetBox"), sel = $("#liveGeraetWahl");
    if (!box || !sel) return;
    const liste = lk && Array.isArray(lk.geraete) ? lk.geraete : [];
    box.hidden = liste.length <= 1;
    if (liste.length <= 1) { sel.innerHTML = ""; return; }
    sel.innerHTML = liste.map(function (g) {
      const aktiv = lk.geraet && g.id === lk.geraet.id;
      return '<option value="' + esc(g.id) + '"' + (aktiv ? " selected" : "") + '>' + esc(g.name) + '</option>';
    }).join("");
    if (lk.geraet && lk.geraet.id) sel.value = lk.geraet.id;
    sel.disabled = !!lk.busy || !!lk.wechselt;
  }

  async function liveGeraeteAktualisieren(lk) {
    if (!lk) return;
    const gefunden = await liveGeraeteAuflisten();
    if (!S.liveKamera || S.liveKamera !== lk) return;
    if (!gefunden.length) return;
    const liste = gefunden.slice();
    (lk.geraete || []).forEach(function (g) {
      if (g && g.id && !liste.some(function (x) { return x.id === g.id; })) liste.push(g);
    });
    if (lk.geraet) {
      const treffer = liste.find(function (g) { return g.id === lk.geraet.id; });
      if (treffer && treffer.name) lk.geraet.name = treffer.name;
    }
    if (lk.geraete && lk.geraete.length === liste.length && lk.geraete.every(function (g, i) { return liste[i] && g.id === liste[i].id && g.name === liste[i].name; })) return;
    lk.geraete = liste;
    liveGeraeteWahlFuellen(lk);
    liveKameraNameSetzen(lk);
  }

  function liveGeraeteListenerSetzen(lk) {
    if (!lk || lk.geraeteListener || !navigator.mediaDevices || typeof navigator.mediaDevices.addEventListener !== "function") return;
    lk.geraeteListener = function () {
      if (!S.liveKamera || S.liveKamera !== lk || lk.busy || lk.wechselt) return;
      liveGeraeteAktualisieren(lk);
    };
    try { navigator.mediaDevices.addEventListener("devicechange", lk.geraeteListener); } catch (e) {}
  }

  function liveKameraHtml() {
    return '<div class="fb-live">' +
      '<div class="fb-live-kopf"><p class="ueber">Kamera</p><h2>Live-Scanner</h2></div>' +
      '<p class="fb-live-unter" id="liveKameraName">Kamera · nichts wird gespeichert.</p>' +
      '<div class="fb-live-geraet" id="liveGeraetBox" hidden>' +
        '<label for="liveGeraetWahl">Kamera</label>' +
        '<select id="liveGeraetWahl" class="eingabe" aria-label="Kamera wählen"></select>' +
      '</div>' +
      '<div class="fb-live-buehne" id="liveBuehne">' +
        '<video id="liveVideo" class="fb-live-video" autoplay muted playsinline aria-label="Live-Bild der Kamera"></video>' +
        '<canvas id="liveOverlay" class="fb-live-overlay" aria-hidden="true"></canvas>' +
        '<img id="liveKalibBild" class="fb-live-kalibbild" alt="Eingefrorenes Kamerabild zum Ausrichten" hidden>' +
        '<div id="liveKalibMarken" class="fb-live-marken" hidden></div>' +
        '<div class="fb-live-badge" id="liveBadge"><span class="fb-live-punkt" aria-hidden="true"></span><span id="liveBadgeText">Startet</span></div>' +
        '<div class="fb-live-lade" id="liveLade"><span class="fb-live-ladebalken"><span></span></span><span id="liveLadeText">Kamera startet …</span></div>' +
      '</div>' +
      '<div class="fb-live-letzter" id="liveLetzter"><span class="fb-live-letzter-label">Letzter Dart</span><strong id="liveLetzterWert">Noch keiner</strong><span id="liveLetzterInfo" class="fb-live-letzter-info"></span></div>' +
      '<p class="fb-live-status" id="liveStatus" role="status" aria-live="polite">Kamera startet …</p>' +
      '<div id="livePruefen" class="fb-live-pruefen" hidden></div>' +
      '<div id="liveSteuerung" class="fb-live-steuerung">' +
        '<div class="fb-live-knoepfe" id="liveKnoepfe">' +
          '<button type="button" class="knopf gold fb-live-pause" data-aktion="live-pause" id="livePauseBtn" disabled>Pause</button>' +
          '<button type="button" class="knopf leise" data-aktion="live-ausrichten" id="liveAusrichtenBtn" disabled>Neu ausrichten</button>' +
          '<button type="button" class="knopf leise" data-aktion="live-aus" id="liveAusBtn">Kamera aus</button>' +
        '</div>' +
        '<div class="fb-live-kalib-knoepfe" id="liveKalibKnoepfe" hidden>' +
          '<button type="button" class="knopf leise" data-aktion="live-kalib-undo" id="liveKalibUndo" disabled>Letzten Punkt löschen</button>' +
          '<button type="button" class="knopf leise" data-aktion="live-kalib-abbrechen" id="liveKalibAbbrechen">Abbrechen</button>' +
          '<button type="button" class="knopf gold fb-live-breit" data-aktion="live-kalib-save" id="liveKalibSave" disabled>Kalibrierung speichern</button>' +
        '</div>' +
        '<div class="fb-live-ref-knoepfe" id="liveRefKnoepfe" hidden>' +
          '<button type="button" class="knopf gold fb-live-breit" data-aktion="live-ref-save" id="liveRefSave">Leeres Board aufnehmen</button>' +
          '<button type="button" class="knopf leise fb-live-breit" data-aktion="live-kalib-neu" id="liveRefNeu">Nochmal ausrichten</button>' +
        '</div>' +
      '</div>' +
      '<p class="fb-live-tipp" id="liveTipp">Dart werfen und kurz ruhig halten. Handeingabe über „Kamera aus“.</p>' +
    '</div>';
  }

  function liveScrollOben() {
    const k = $("#modal .modal-karte");
    if (k) k.scrollTop = 0;
  }

  function liveStatusSetzen(text, art, haltenMs) {
    const lk = S.liveKamera;
    if (!lk) return;
    lk.statusText = text || "";
    lk.statusArt = art || "";
    lk.statusBis = haltenMs ? Date.now() + haltenMs : 0;
    const el = $("#liveStatus");
    if (el) {
      el.textContent = lk.statusText;
      el.className = "fb-live-status" + (art ? " fb-live-" + art : "");
    }
  }

  function liveBadgeSetzen(text, art) {
    const lk = S.liveKamera;
    if (!lk) return;
    lk.badgeText = text;
    lk.badgeArt = art;
    const b = $("#liveBadge"), t = $("#liveBadgeText");
    if (t) t.textContent = text;
    if (b) b.className = "fb-live-badge" + (art ? " fb-live-badge-" + art : "");
  }

  function liveLetzterAktualisieren() {
    const lk = S.liveKamera;
    if (!lk) return;
    const w = $("#liveLetzterWert"), i = $("#liveLetzterInfo");
    if (w) w.textContent = lk.letzter ? lk.letzter.label : "Noch keiner";
    if (i) i.textContent = lk.letzter ? (lk.letzter.info || "") : "";
  }

  function liveTippSetzen(text) {
    const lk = S.liveKamera;
    if (!lk) return;
    lk.tipp = text;
    const el = $("#liveTipp");
    if (el) el.textContent = text;
  }

  function liveUiAktualisieren() {
    const lk = S.liveKamera;
    if (!lk) return;
    const modalEl = $("#modal");
    if (!modalEl || modalEl.hidden) return;
    const video = $("#liveVideo"), overlay = $("#liveOverlay"), img = $("#liveKalibBild"), marken = $("#liveKalibMarken");
    const lade = $("#liveLade"), ladeText = $("#liveLadeText"), letzter = $("#liveLetzter");
    const knoepfe = $("#liveKnoepfe"), kalibK = $("#liveKalibKnoepfe"), refK = $("#liveRefKnoepfe"), pruefen = $("#livePruefen");
    const geraetBox = $("#liveGeraetBox"), geraetWahl = $("#liveGeraetWahl");
    const ansicht = lk.ansicht || "live";
    const imKalib = ansicht === "kalib-punkte";
    const imRef = ansicht === "kalib-referenz";
    const imPruefen = !!lk.pruefen;
    if (video) video.hidden = imKalib;
    if (img) img.hidden = !imKalib;
    if (marken) marken.hidden = !imKalib;
    if (overlay) overlay.hidden = imKalib || imRef;
    if (letzter) letzter.hidden = imKalib || imRef || imPruefen;
    if (lade) lade.hidden = !!lk.aktiv || imKalib || imRef;
    if (ladeText) ladeText.textContent = lk.ladeText || "Kamera startet …";
    if (knoepfe) knoepfe.hidden = imKalib || imRef || imPruefen;
    if (kalibK) kalibK.hidden = !imKalib;
    if (refK) refK.hidden = !imRef;
    if (pruefen) pruefen.hidden = !imPruefen;
    if (geraetBox) geraetBox.hidden = !lk.geraete || lk.geraete.length <= 1;
    if (geraetWahl) geraetWahl.disabled = !!lk.busy || !!lk.wechselt || !!lk.startend;
    liveKameraNameSetzen(lk);
    if (imKalib) {
      liveBadgeSetzen("Ausrichten", "warn");
      liveTippSetzen("Das Bild ist eingefroren. Tippe die vier Punkte an; die Kamera bleibt an.");
    } else if (imRef) {
      liveBadgeSetzen("Leeres Board", "warn");
      liveTippSetzen("Licht wie beim Spielen. Das Board muss ganz und ruhig im Bild sein.");
    } else if (imPruefen) {
      liveBadgeSetzen("Prüfen", "warn");
      liveTippSetzen("Nichts wird eingetragen, bis du bestätigst. „Verwerfen“ lässt den Dart erkannt und zählt ihn nicht.");
    } else {
      liveBadgeSetzen(lk.wechselt ? "Wechselt" : (lk.pausiert ? "Pause" : (lk.aktiv ? "Live" : "Startet")), lk.wechselt ? "pause" : (lk.pausiert ? "pause" : (lk.aktiv ? "an" : "pause")));
      liveTippSetzen("Dart werfen und kurz ruhig halten. Handeingabe über „Kamera aus“.");
    }
    const pauseBtn = $("#livePauseBtn"), ausBtn = $("#liveAusrichtenBtn");
    if (pauseBtn) { pauseBtn.textContent = lk.pausiert ? "Weiter" : "Pause"; pauseBtn.disabled = !lk.aktiv || imKalib || imRef || imPruefen || !!lk.wechselt; }
    if (ausBtn) ausBtn.disabled = !lk.aktiv || imKalib || imRef || imPruefen || !!lk.wechselt;
    const undo = $("#liveKalibUndo"), save = $("#liveKalibSave"), abbr = $("#liveKalibAbbrechen");
    if (undo) undo.disabled = !lk.kalib || !lk.kalib.punkte.length || lk.busy;
    if (save) save.disabled = !lk.kalib || lk.kalib.punkte.length !== 4 || lk.busy;
    if (abbr) abbr.disabled = !!lk.busy;
    const refSave = $("#liveRefSave"), refNeu = $("#liveRefNeu");
    if (refSave) refSave.disabled = !!lk.busy;
    if (refNeu) refNeu.disabled = !!lk.busy;
    liveLetzterAktualisieren();
  }

  function livePruefenAnzeigen() {
    const lk = S.liveKamera;
    if (!lk || !lk.pruefen) return;
    const p = lk.pruefen;
    const chips = p.darts.map(function (d, i) {
      const label = p.labels && p.labels[i] ? p.labels[i] : L.dartLabel(d);
      const punkte = p.punkte && typeof p.punkte[i] === "number" ? p.punkte[i] : L.dartWert(d);
      return '<span class="scan-chip">' + esc(label) + ' · ' + esc(punkte) + (punkte === 1 ? ' Punkt' : ' Punkte') + '</span>';
    }).join("");
    const box = $("#livePruefen");
    if (box) {
      box.innerHTML = '<h3>Bitte prüfen</h3>' +
        '<p class="fb-live-pruefen-hinweis">' + esc(p.hinweis || "Die Erkennung ist nicht ganz sicher.") + '</p>' +
        '<div class="scan-chips">' + chips + '</div>' +
        '<div class="fb-live-pruefen-knoepfe">' +
          '<button type="button" class="knopf leise" data-aktion="live-pruefen-verwerfen">Verwerfen</button>' +
          '<button type="button" class="knopf gold" data-aktion="live-pruefen-eintragen">Eintragen' + (p.darts.length > 1 ? " (" + p.darts.length + ")" : "") + '</button>' +
        '</div>';
    }
    liveUiAktualisieren();
  }

  function livePruefenVerwerfen() {
    const lk = S.liveKamera;
    if (!lk || !lk.pruefen) return;
    lk.pruefen = null;
    if (lk.letzter) lk.letzter.info = "verworfen";
    liveUiAktualisieren();
    liveStatusSetzen("Nicht eingetragen – Dart bleibt erkannt.", "", 1600);
    planeBot();
  }

  function livePruefenEintragen() {
    const lk = S.liveKamera;
    if (!lk || !lk.pruefen) return;
    const darts = lk.pruefen.darts.slice();
    const labels = (lk.pruefen.labels || []).slice();
    lk.pruefen = null;
    liveUiAktualisieren();
    const spiel = S.daten && S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger != null) { liveStatusSetzen("Kein Spiel läuft – nichts eingetragen.", "", 1600); return; }
    if (onlineAktiv()) { liveStatusSetzen("Online-Spiel – nichts eingetragen.", "warn", 1600); return; }
    const p = spiel.spieler && spiel.spieler[spiel.aktiv];
    if (p && p.bot) { liveStatusSetzen("Bot ist am Zug – nichts eingetragen.", "", 1600); return; }
    for (let i = 0; i < darts.length; i++) {
      if (!S.liveKamera || S.liveKamera !== lk || S.zugende) break;
      wurfEingeben(darts[i], { quelle: "kamera" });
    }
    if (!S.liveKamera || S.liveKamera !== lk) return;
    if (lk.letzter) lk.letzter.info = "eingetragen";
    liveLetzterAktualisieren();
    liveStatusSetzen((labels.length ? labels.join(", ") : "Dart") + " eingetragen.", "ok", 1800);
    planeBot();
  }

  function liveDartErkannt(t, info) {
    const lk = S.liveKamera;
    if (!lk) return;
    const dart = { segment: t.segment, mult: t.mult };
    const label = L.dartLabel(dart);
    const punkte = typeof t.punkte === "number" ? t.punkte : L.dartWert(dart);
    if (S.zugende) {
      lk.letzter = { label: label, punkte: punkte, info: "Zug beendet" };
      liveLetzterAktualisieren();
      return;
    }
    const spiel = S.daten && S.daten.laufendesSpiel;
    const keinSpiel = !spiel || spiel.sieger != null;
    const p = spiel && spiel.spieler ? spiel.spieler[spiel.aktiv] : null;
    const botDran = !!(p && p.bot);
    const unsicher = !t.sicher || !!info || !!lk.formatWarnung;
    const hinweis = info || lk.formatWarnung || (!t.sicher ? "Ein Treffer liegt nah an einer Feldgrenze. Bitte prüfen." : "");
    lk.letzter = { label: label, punkte: punkte, info: unsicher ? "bitte prüfen" : "wird eingetragen …" };
    liveLetzterAktualisieren();
    if (keinSpiel) {
      lk.letzter.info = "kein Spiel läuft";
      liveLetzterAktualisieren();
      liveStatusSetzen("Dart erkannt: " + label + " · " + punkte + " Punkte. Kein Spiel läuft – nur Vorschau.", "", 1800);
      return;
    }
    if (onlineAktiv()) {
      lk.letzter.info = "nicht eingetragen";
      liveLetzterAktualisieren();
      liveStatusSetzen("Online-Spiel – Live-Scanner trägt nicht ein.", "warn");
      return;
    }
    if (botDran) {
      lk.letzter.info = "Bot ist am Zug";
      liveLetzterAktualisieren();
      liveStatusSetzen("Bot ist am Zug – " + label + " wird nicht eingetragen.", "", 1800);
      return;
    }
    if (spiel.modus === "clock" || unsicher) {
      lk.pruefen = { darts: [dart], labels: [label], punkte: [punkte], hinweis: hinweis || "Die Erkennung ist nicht ganz sicher." };
      lk.letzter.info = "bitte prüfen";
      liveLetzterAktualisieren();
      livePruefenAnzeigen();
      liveStatusSetzen("Bitte prüfen: " + label + ".", "warn");
      return;
    }
    const vorher = { aktiv: spiel.aktiv, aufnahme: spiel.aufnahme ? spiel.aufnahme.length : 0, leg: spiel.leg, sieger: spiel.sieger };
    wurfEingeben(dart, { quelle: "kamera" });
    if (!S.liveKamera || S.liveKamera !== lk) return;
    const nach = S.daten && S.daten.laufendesSpiel;
    const eingetragen = !!(nach && (nach.aktiv !== vorher.aktiv || nach.leg !== vorher.leg || nach.sieger !== vorher.sieger || (nach.aufnahme ? nach.aufnahme.length : 0) !== vorher.aufnahme));
    lk.letzter.info = eingetragen ? "eingetragen" : "nicht eingetragen";
    liveLetzterAktualisieren();
    if (eingetragen) liveStatusSetzen(label + " eingetragen · " + punkte + " Punkte.", "ok", 1800);
    else liveStatusSetzen(label + " nicht eingetragen.", "warn", 1800);
    if (!S.zugende) planeBot();
  }

  function liveStandardStatus(lk, r) {
    if (!lk) return;
    if (lk.statusBis && Date.now() < lk.statusBis) return;
    if (S.zugende) { liveStatusSetzen("Zug beendet – es geht gleich weiter.", ""); return; }
    if (lk.formatWarnung) { liveStatusSetzen(lk.formatWarnung, "warn"); return; }
    const spiel = S.daten && S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger != null) { liveStatusSetzen("Kein Spiel läuft – nur Vorschau. Starte ein Spiel, um Treffer automatisch einzutragen.", ""); return; }
    const p = spiel.spieler && spiel.spieler[spiel.aktiv];
    if (p && p.bot) { liveStatusSetzen("Bot ist am Zug – Kamera bleibt bereit.", ""); return; }
    if (r && r.kandidat && r.kandidat.fortschritt > 0) { liveStatusSetzen("Dart erkannt – kurz ruhig halten …", ""); return; }
    liveStatusSetzen("Live – wirf einen Dart und halte ihn kurz ruhig.", "");
  }

  function liveFehlerText(text) {
    const t = String(text || "");
    if (/zu klein/i.test(t)) return "Board zu klein im Bild – näher heran oder „Neu ausrichten“.";
    if (/Referenz/i.test(t)) return "Referenz fehlt – bitte „Neu ausrichten“.";
    if (/eingerichtet/i.test(t)) return "Board ist noch nicht eingerichtet – bitte „Neu ausrichten“.";
    if (/Helligkeit/i.test(t)) return "Licht ist anders als bei der Referenz – bitte Licht prüfen oder „Neu ausrichten“.";
    if (/verändert/i.test(t)) return "Das Board hat sich zu stark verändert – bitte „Neu ausrichten“.";
    return t || "Die Auswertung hat nicht geklappt.";
  }

  function liveOverlayZeichnen(lk, ergebnis, r) {
    if (!lk || !lk.H || !lk.arbeit) return;
    const c = $("#liveOverlay");
    if (!c) return;
    const w = lk.arbeit.w, h = lk.arbeit.h;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    if (lk.ansicht !== "live") return;
    const skala = Math.max(1, Math.max(w, h) / 640);
    const poly = VISION.punkteImBild(lk.H, 170, 96);
    if (poly.length >= 3) {
      ctx.beginPath();
      poly.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.closePath();
      ctx.strokeStyle = "rgba(255,255,255,.55)";
      ctx.lineWidth = 2 * skala;
      ctx.stroke();
    }
    const bekannt = lk.tracker && lk.tracker.bekannt ? lk.tracker.bekannt : [];
    bekannt.forEach(function (b) {
      if (!b.punkt) return;
      ctx.beginPath();
      ctx.arc(b.punkt[0], b.punkt[1], 6 * skala, 0, Math.PI * 2);
      ctx.strokeStyle = lk.pausiert ? "rgba(255,255,255,.45)" : "#78c850";
      ctx.lineWidth = 2 * skala;
      ctx.stroke();
    });
    if (r && r.kandidat && lk.tracker && lk.tracker.kandidaten && lk.tracker.kandidaten.length) {
      let best = null;
      lk.tracker.kandidaten.forEach(function (k) { if (!best || k.seit < best.seit) best = k; });
      if (best && best.punkt) {
        const f = Math.max(0, Math.min(1, r.kandidat.fortschritt || 0));
        ctx.beginPath();
        ctx.arc(best.punkt[0], best.punkt[1], 11 * skala, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f);
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 3 * skala;
        ctx.stroke();
      }
    }
  }

  function liveFrameErfassen(lk) {
    if (!lk || !lk.video || !lk.arbeit) return null;
    const w = lk.arbeit.w, h = lk.arbeit.h;
    if (!lk.canvas) {
      lk.canvas = document.createElement("canvas");
      lk.canvas.width = w;
      lk.canvas.height = h;
      lk.ctx = lk.canvas.getContext("2d", { willReadFrequently: true });
    }
    if (!lk.ctx) return null;
    if (lk.canvas.width !== w || lk.canvas.height !== h) { lk.canvas.width = w; lk.canvas.height = h; }
    lk.ctx.drawImage(lk.video, 0, 0, w, h);
    return lk.ctx.getImageData(0, 0, w, h);
  }

  async function liveDatenVorbereiten(lk, video) {
    if (!VISION || !LiveTracker) throw new Error("Die Kamera-Auswertung ist nicht verfügbar.");
    const daten = lk.daten;
    if (!daten || !daten.H || !daten.referenz || !daten.referenz.bild) throw new Error("Kalibrierung oder Referenz fehlen.");
    const refImg = await VISION.bildLaden(daten.referenz.bild);
    const vw = video.videoWidth || 640, vh = video.videoHeight || 480;
    const f = Math.min(1, 640 / Math.max(vw, vh));
    const ww = Math.max(1, Math.round(vw * f)), wh = Math.max(1, Math.round(vh * f));
    const refCanvas = document.createElement("canvas");
    refCanvas.width = ww;
    refCanvas.height = wh;
    const rctx = refCanvas.getContext("2d", { willReadFrequently: true });
    rctx.drawImage(refImg, 0, 0, ww, wh);
    const refData = rctx.getImageData(0, 0, ww, wh);
    const kalAufl = daten.aufloesung || (daten.referenz && daten.referenz.aufloesung) || [refImg.naturalWidth, refImg.naturalHeight];
    const H = VISION.HfuerGroesse(daten.H, kalAufl, ww, wh);
    const refAspect = (daten.referenz && daten.referenz.aufloesung) ? daten.referenz.aufloesung[0] / daten.referenz.aufloesung[1] : refImg.naturalWidth / refImg.naturalHeight;
    const videoAspect = vw / vh;
    lk.refImg = refImg;
    lk.refData = refData;
    lk.H = H;
    lk.arbeit = { w: ww, h: wh };
    lk.canvas = null;
    lk.ctx = null;
    lk.formatWarnung = Math.abs(refAspect - videoAspect) > 0.12 ? "Bildformat weicht von der Referenz ab – bitte Handy drehen oder „Neu ausrichten“." : "";
    lk.tracker = new LiveTracker({ stabilMs: 900, wegMs: 1200, toleranzAnteil: 0.035, maxDarts: 3 });
    const buehne = $("#liveBuehne");
    if (buehne) buehne.style.aspectRatio = vw + " / " + vh;
  }

  function liveVideoBereit(video, ms) {
    return new Promise(function (resolve) {
      const start = Date.now();
      (function pruefen() {
        if (video && video.videoWidth > 0 && video.videoHeight > 0) { resolve(true); return; }
        if (Date.now() - start >= ms) { resolve(false); return; }
        setTimeout(pruefen, 60);
      })();
    });
  }

  async function liveKameraOeffnen(geraet, daten) {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      const fehler = new Error("Kamerazugriff fehlt.");
      fehler.name = "TypeError";
      throw fehler;
    }
    const gid = geraet && geraet.id && !/^kamera-\d+$/.test(geraet.id) ? geraet.id : "";
    const refAspect = daten && daten.referenz && daten.referenz.aufloesung && daten.referenz.aufloesung[1]
      ? daten.referenz.aufloesung[0] / daten.referenz.aufloesung[1] : 0;
    const ar = refAspect >= 0.5 && refAspect <= 2 ? refAspect : 0;
    const quer = ar ? ar >= 1 : true;
    const idealW = ar ? (quer ? 1280 : Math.round(1280 * ar)) : 1280;
    const idealH = ar ? (quer ? Math.round(1280 / ar) : 1280) : 720;
    let basis;
    if (gid) {
      basis = { audio: false, video: { deviceId: { exact: gid }, width: { ideal: idealW }, height: { ideal: idealH } } };
    } else if (HANDY) {
      basis = { audio: false, video: { facingMode: "environment", width: { ideal: idealW }, height: { ideal: idealH } } };
    } else {
      basis = { audio: false, video: { width: { ideal: idealW }, height: { ideal: idealH } } };
    }
    if (ar) basis.video.aspectRatio = { ideal: ar };
    try {
      return await navigator.mediaDevices.getUserMedia(basis);
    } catch (e) {
      const name = e && e.name ? e.name : "";
      if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError" || name === "TypeError" || (gid && name === "NotFoundError")) {
        return await navigator.mediaDevices.getUserMedia({ audio: false, video: HANDY && !gid ? { facingMode: { ideal: "environment" } } : true });
      }
      throw e;
    }
  }

  function liveKameraFehlerText(e) {
    const name = e && e.name ? e.name : "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
      return "Die Kamera-Berechtigung wurde nicht erteilt. Erlaube FlightBull den Kamerazugriff im Browser (Schloss-Symbol in der Adressleiste) oder in den Android-Einstellungen – oder nutze „Foto scannen“.";
    }
    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return "Keine Kamera gefunden. Schließe eine Webcam an, wähle eine andere Kamera oder nutze „Foto scannen“.";
    }
    if (name === "NotReadableError" || name === "TrackStartError") {
      return "Die Kamera wird gerade von einer anderen App benutzt. Schließe die andere App, wähle eine andere Kamera oder nutze „Foto scannen“.";
    }
    if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") {
      return "Die gewählte Kamera passt nicht zu den Anforderungen. Bitte eine andere Kamera wählen oder „Foto scannen“ nutzen.";
    }
    if (name === "TypeError") {
      return "Die Live-Kamera braucht HTTPS oder localhost. Öffne die App auf dem Laptop über http://localhost:3012 oder http://127.0.0.1 – im WLAN über http://… nutze bitte die FlightBull-App oder „Foto scannen“.";
    }
    return (e && e.message ? e.message : "Die Kamera ließ sich nicht starten.") + " Du kannst stattdessen „Foto scannen“ nutzen.";
  }

  function liveFehlerModal(titel, text) {
    modal(
      '<p class="ueber">Kamera</p><h2>' + esc(titel || "Live-Kamera nicht verfügbar") + '</h2>' +
      '<p class="hinweis">' + esc(text || "Die Live-Kamera ließ sich nicht starten.") + '</p>' +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="live-foto">Foto scannen</button>' +
      '<button type="button" class="knopf leise" data-aktion="modal-zu">Schließen</button></div>',
      true
    );
  }

  function liveEinrichtenModal() {
    modal(
      '<p class="ueber">Kamera</p><h2>Board einrichten</h2>' +
      '<p class="hinweis">Für den Live-Scanner fehlt noch die Einrichtung: vier Punkte am Board antippen und das leere Board aufnehmen. Das geht direkt mit der gewählten Kamera.</p>' +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="kamera-einrichten">Board einrichten</button>' +
      '<button type="button" class="knopf leise" data-aktion="live-foto">Foto scannen</button>' +
      '<button type="button" class="knopf leise" data-aktion="modal-zu">Schließen</button></div>',
      true
    );
  }

  function liveKameraStoppen(ohneModal) {
    const lk = S.liveKamera;
    if (!lk) return;
    S.liveKamera = null;
    S.liveToken += 1;
    if (lk.timer) { clearTimeout(lk.timer); lk.timer = null; }
    if (lk.geraeteListener && navigator.mediaDevices && typeof navigator.mediaDevices.removeEventListener === "function") {
      try { navigator.mediaDevices.removeEventListener("devicechange", lk.geraeteListener); } catch (e) {}
    }
    if (lk.stream) {
      try { lk.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    }
    if (lk.video) {
      try { lk.video.pause(); lk.video.srcObject = null; } catch (e) {}
    }
    document.body.classList.remove("fb-live-offen");
    const z = $("#zugende");
    if (z) z.classList.remove("ueber-modal");
    if (!ohneModal) {
      const el = $("#modal");
      if (el && !el.hidden) { el.hidden = true; el.innerHTML = ""; }
    }
  }

  async function liveDatenLaden(geraet) {
    const g = liveGeraetKopie(geraet);
    const url = "api/kamera/live" + (g ? "?geraet=" + encodeURIComponent(g.id) : "");
    const r = await fetch(url, { cache: "no-store" });
    const o = await r.json().catch(function () { return {}; });
    if (r.status === 400) return null;
    if (!r.ok) throw new Error(o.fehler || "Kalibrierung oder Referenz konnten nicht geladen werden.");
    if (!o.H || !o.referenz || !o.referenz.bild) throw new Error("Kalibrierung oder Referenz fehlen.");
    return o;
  }

  async function liveKameraVerbinden(lk, wunsch, token) {
    if (!lk || lk.token !== token) return;
    lk.ladeText = "Kamera startet …";
    liveUiAktualisieren();
    let datenGeladen = false;
    let daten = null;
    if (wunsch && wunsch.id) {
      try {
        daten = await liveDatenLaden(wunsch);
        datenGeladen = true;
      } catch (e) {
        const fehler = new Error(e && e.message ? e.message : "Kalibrierung oder Referenz konnten nicht geladen werden.");
        fehler.liveTitel = "Live-Scanner nicht bereit";
        fehler.liveText = fehler.message;
        throw fehler;
      }
    }
    if (!S.liveKamera || S.liveKamera !== lk || lk.token !== token) return;
    let stream;
    try {
      stream = await liveKameraOeffnen(wunsch, daten);
    } catch (e) {
      const fehler = e instanceof Error ? e : new Error(String(e || ""));
      fehler.liveTitel = "Kamera startet nicht";
      fehler.liveText = liveKameraFehlerText(e);
      throw fehler;
    }
    if (!S.liveKamera || S.liveKamera !== lk || lk.token !== token || $("#modal").hidden) {
      try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      return;
    }
    lk.stream = stream;
    const video = $("#liveVideo");
    if (!video) {
      const fehler = new Error("Kein Videoelement");
      fehler.liveTitel = "Kamera startet nicht";
      fehler.liveText = "Das Live-Bild konnte nicht angezeigt werden.";
      throw fehler;
    }
    lk.video = video;
    video.srcObject = stream;
    try {
      const abspielen = video.play();
      if (abspielen && typeof abspielen.then === "function") {
        await Promise.race([
          abspielen.catch(function () {}),
          new Promise(function (resolve) { setTimeout(resolve, 1200); })
        ]);
      }
    } catch (e) {}
    const bereit = await liveVideoBereit(video, 3000);
    if (!S.liveKamera || S.liveKamera !== lk || lk.token !== token) {
      try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      return;
    }
    if (!bereit) {
      const fehler = new Error("Kein Bild");
      fehler.liveTitel = "Kamera liefert kein Bild";
      fehler.liveText = "Die Kamera ließ sich öffnen, aber es kommt kein Bild an. Bitte eine andere Kamera wählen oder „Foto scannen“ nutzen.";
      throw fehler;
    }
    const buehne = $("#liveBuehne");
    if (buehne) buehne.style.aspectRatio = video.videoWidth + " / " + video.videoHeight;
    let gefunden = [];
    try { gefunden = await liveGeraeteAuflisten(); } catch (e) { gefunden = []; }
    if (!S.liveKamera || S.liveKamera !== lk || lk.token !== token) return;
    const liste = gefunden.slice();
    (lk.geraete || []).forEach(function (g) {
      if (g && g.id && !liste.some(function (x) { return x.id === g.id; })) liste.push(g);
    });
    if (wunsch && wunsch.id && !/^kamera-\d+$/.test(wunsch.id) && !liste.some(function (x) { return x.id === wunsch.id; })) liste.push(wunsch);
    let actual = liveGeraetAusTrack(stream, liste);
    if (!actual && wunsch && wunsch.id) actual = liste.find(function (x) { return x.id === wunsch.id; }) || liveGeraetKopie(wunsch);
    if (!actual && liste.length) actual = liste[0];
    if (!actual) actual = liveGeraetKopie(lk.geraet) || { id: "kamera-1", name: "Kamera" };
    actual = liveGeraetKopie(actual) || { id: "kamera-1", name: "Kamera" };
    lk.geraet = actual;
    if (actual.id && !/^kamera-\d+$/.test(actual.id)) {
      if (!liste.some(function (x) { return x.id === actual.id; })) liste.push(actual);
      liveWahlMerken(actual);
    }
    if (liste.length) lk.geraete = liste;
    else if (!lk.geraete) lk.geraete = [actual];
    else if (!lk.geraete.some(function (x) { return x.id === actual.id; })) lk.geraete.push(actual);
    liveGeraeteWahlFuellen(lk);
    liveKameraNameSetzen(lk);
    const andererId = !!(wunsch && wunsch.id && actual.id !== wunsch.id);
    if (!datenGeladen || andererId) {
      if (actual.id) {
        try { daten = await liveDatenLaden(actual); }
        catch (e) {
          const fehler = new Error(e && e.message ? e.message : "Kalibrierung oder Referenz konnten nicht geladen werden.");
          fehler.liveTitel = "Live-Scanner nicht bereit";
          fehler.liveText = fehler.message;
          throw fehler;
        }
      } else daten = null;
    }
    if (!S.liveKamera || S.liveKamera !== lk || lk.token !== token) return;
    lk.busy = false;
    lk.wechselt = false;
    if (daten) {
      lk.daten = daten;
      try { await liveDatenVorbereiten(lk, video); }
      catch (e) {
        const fehler = new Error(e && e.message ? e.message : "Kalibrierung oder Referenz konnten nicht geladen werden.");
        fehler.liveTitel = "Live-Scanner nicht bereit";
        fehler.liveText = fehler.message;
        throw fehler;
      }
      if (!S.liveKamera || S.liveKamera !== lk || lk.token !== token) return;
      lk.ansicht = "live";
      lk.pausiert = false;
      lk.pruefen = null;
      lk.aktiv = true;
      lk.startend = false;
      lk.ladeText = "";
      liveUiAktualisieren();
      liveStatusSetzen(lk.formatWarnung || "Live – wirf einen Dart und halte ihn kurz ruhig.", lk.formatWarnung ? "warn" : "");
      liveSchleife(token);
    } else {
      lk.daten = null;
      lk.tracker = null;
      lk.H = null;
      lk.refData = null;
      lk.refImg = null;
      lk.arbeit = null;
      lk.ansicht = "live";
      lk.pausiert = false;
      lk.pruefen = null;
      lk.kalib = null;
      lk.aktiv = true;
      lk.startend = false;
      lk.ladeText = "";
      liveUiAktualisieren();
      liveStatusSetzen("Kamera „" + liveGeraetName(lk.geraet) + "“ ist noch nicht eingerichtet. Board ausrichten.", "");
      liveAusrichtenStarten();
    }
  }

  async function liveKameraWechseln(id) {
    const lk = S.liveKamera;
    if (!lk || !id || lk.wechselt || lk.busy) return;
    const ziel = (lk.geraete || []).find(function (g) { return g.id === id; });
    if (!ziel) return;
    if (lk.geraet && lk.geraet.id === ziel.id && lk.ansicht === "live" && lk.aktiv) {
      liveGeraeteWahlFuellen(lk);
      return;
    }
    const token = ++S.liveToken;
    lk.token = token;
    lk.wechselt = true;
    lk.busy = false;
    lk.startend = false;
    lk.aktiv = false;
    lk.ansicht = "live";
    lk.pausiert = false;
    lk.pruefen = null;
    lk.kalib = null;
    lk.letzter = null;
    lk.formatWarnung = "";
    lk.statusBis = 0;
    lk.daten = null;
    lk.ladeText = "Kamera wird gewechselt …";
    lk.geraet = liveGeraetKopie(ziel);
    liveWahlMerken(lk.geraet);
    if (lk.timer) { clearTimeout(lk.timer); lk.timer = null; }
    if (lk.stream) {
      try { lk.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      lk.stream = null;
    }
    if (lk.video) {
      try { lk.video.pause(); lk.video.srcObject = null; } catch (e) {}
      lk.video = null;
    }
    lk.tracker = null;
    lk.H = null;
    lk.refData = null;
    lk.refImg = null;
    lk.arbeit = null;
    lk.canvas = null;
    lk.ctx = null;
    liveScrollOben();
    liveGeraeteWahlFuellen(lk);
    liveUiAktualisieren();
    liveStatusSetzen("Kamera wird gewechselt: " + liveGeraetName(lk.geraet) + " …", "");
    liveBadgeSetzen("Wechselt", "pause");
    try {
      await liveKameraVerbinden(lk, lk.geraet, token);
    } catch (e) {
      if (!S.liveKamera || S.liveKamera !== lk || lk.token !== token) return;
      const titel = e && e.liveTitel ? e.liveTitel : "Kamera wechselt nicht";
      const text = e && e.liveText ? e.liveText : "Die Kamera ließ sich nicht öffnen.";
      liveKameraStoppen(true);
      liveFehlerModal(titel, text);
    }
  }

  function liveSchleife(token) {
    const lk = S.liveKamera;
    if (!lk || lk.token !== token || !lk.aktiv) return;
    if (lk.timer) { clearTimeout(lk.timer); lk.timer = null; }
    const modalEl = $("#modal");
    if (!modalEl || modalEl.hidden) return;
    if (lk.ansicht !== "live" || lk.pausiert || lk.pruefen || S.zugende) {
      lk.timer = setTimeout(function () { liveSchleife(token); }, 220);
      return;
    }
    const video = lk.video;
    if (!video || video.readyState < 2 || !video.videoWidth || !lk.tracker || !lk.refData || !lk.H) {
      lk.timer = setTimeout(function () { liveSchleife(token); }, 180);
      return;
    }
    const start = Date.now();
    let ergebnis;
    try {
      const frame = liveFrameErfassen(lk);
      if (!frame) { lk.timer = setTimeout(function () { liveSchleife(token); }, 180); return; }
      ergebnis = VISION.erkennenKern(frame, lk.refData, lk.H, { max_treffer: 3 });
    } catch (e) {
      liveStatusSetzen("Die Auswertung hat nicht geklappt. Bitte „Kamera aus“ und neu starten.", "warn");
      lk.timer = setTimeout(function () { liveSchleife(token); }, 600);
      return;
    }
    if (!S.liveKamera || S.liveKamera !== lk) return;
    let r;
    try { r = lk.tracker.update(ergebnis, Date.now()); }
    catch (e) { r = { neu: [], weg: [], kandidat: null, hinweis: "", fehler: "Auswertung fehlgeschlagen." }; }
    liveOverlayZeichnen(lk, ergebnis, r);
    if (r.fehler) {
      liveStatusSetzen(liveFehlerText(r.fehler), "warn");
    } else {
      if (r.weg && r.weg.length) liveStatusSetzen("Dart entfernt – bereit für den nächsten.", "", 1200);
      if (r.neu && r.neu.length) {
        liveDartErkannt(r.neu[0], r.hinweis || "");
      } else if (!lk.pruefen) {
        liveStandardStatus(lk, r);
      }
    }
    if (!S.liveKamera || S.liveKamera !== lk) return;
    const dauer = Date.now() - start;
    const intervall = lk.arbeit && Math.max(lk.arbeit.w, lk.arbeit.h) <= 480 ? 300 : 380;
    lk.timer = setTimeout(function () { liveSchleife(token); }, Math.max(120, intervall - dauer));
  }

  function livePauseUmschalten() {
    const lk = S.liveKamera;
    if (!lk || !lk.aktiv || lk.ansicht !== "live" || lk.pruefen) return;
    lk.pausiert = !lk.pausiert;
    if (lk.tracker) lk.tracker.kandidatLoeschen();
    liveUiAktualisieren();
    if (lk.pausiert) {
      liveStatusSetzen("Pausiert – das Bild bleibt an, es werden keine Darts eingetragen.", "", 0);
    } else {
      liveStatusSetzen("Live – wirf einen Dart und halte ihn kurz ruhig.", "", 0);
      planeBot();
    }
  }

  function liveKalibMarkenZeichnen() {
    const lk = S.liveKamera;
    if (!lk || !lk.kalib) return;
    const k = lk.kalib;
    const box = $("#liveKalibMarken");
    if (box) {
      box.innerHTML = k.punkte.map(function (p, i) {
        const x = k.groesse[0] ? (p.x / k.groesse[0]) * 100 : 50;
        const y = k.groesse[1] ? (p.y / k.groesse[1]) * 100 : 50;
        return '<span class="kalib-marke fb-live-marke" style="left:' + x + '%;top:' + y + '%">' + (i + 1) + '</span>';
      }).join("");
    }
    const reihen = ["20 (oben)", "6 (rechts)", "3 (unten)", "11 (links)"];
    if (k.punkte.length >= 4) liveStatusSetzen("Alle vier Punkte gesetzt. Jetzt „Kalibrierung speichern“.", "");
    else liveStatusSetzen("Punkt " + (k.punkte.length + 1) + " von 4: " + reihen[k.punkte.length] + " antippen.", "");
    liveUiAktualisieren();
  }

  function liveAusrichtenStarten() {
    const lk = S.liveKamera;
    if (!lk || !lk.aktiv || lk.busy || lk.pruefen || !lk.video || !lk.video.videoWidth) return;
    let bild;
    try { bild = bildVerkleinern(lk.video, 1280, 0.88); }
    catch (e) { liveStatusSetzen("Das Kamerabild konnte nicht eingefroren werden.", "warn"); return; }
    const b = lk.video.videoWidth, h = lk.video.videoHeight;
    const f = Math.min(1, 1280 / Math.max(b, h));
    const gw = Math.max(1, Math.round(b * f)), gh = Math.max(1, Math.round(h * f));
    lk.kalib = { bild: bild, groesse: [gw, gh], punkte: [], schritt: "punkte" };
    lk.ansicht = "kalib-punkte";
    lk.pausiert = false;
    lk.pruefen = null;
    lk.busy = false;
    liveScrollOben();
    if (lk.tracker) lk.tracker.kandidatLoeschen();
    try { lk.video.pause(); } catch (e) {}
    const img = $("#liveKalibBild");
    if (img) { img.src = bild; img.hidden = false; }
    const buehne = $("#liveBuehne");
    if (buehne) buehne.style.aspectRatio = gw + " / " + gh;
    liveUiAktualisieren();
    liveKalibMarkenZeichnen();
  }

  function liveKalibKlick(e) {
    const lk = S.liveKamera;
    if (!lk || lk.busy || lk.ansicht !== "kalib-punkte" || !lk.kalib || lk.kalib.punkte.length >= 4) return;
    const img = $("#liveKalibBild");
    if (!img || !img.naturalWidth) return;
    const r = img.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = (e.clientX - r.left) * (img.naturalWidth / r.width);
    const y = (e.clientY - r.top) * (img.naturalHeight / r.height);
    lk.kalib.groesse = [img.naturalWidth, img.naturalHeight];
    lk.kalib.punkte.push({ x: x, y: y });
    liveKalibMarkenZeichnen();
  }

  function liveKalibUndo() {
    const lk = S.liveKamera;
    if (!lk || lk.busy || !lk.kalib || !lk.kalib.punkte.length) return;
    lk.kalib.punkte.pop();
    liveKalibMarkenZeichnen();
  }

  function liveAusrichtenAbbrechen() {
    const lk = S.liveKamera;
    if (!lk || lk.busy || lk.ansicht !== "kalib-punkte") return;
    if (!lk.daten) {
      liveKameraStoppen(false);
      toast("Ausrichten abgebrochen. Kamera aus.");
      return;
    }
    lk.kalib = null;
    lk.ansicht = "live";
    lk.busy = false;
    liveScrollOben();
    if (lk.tracker) lk.tracker.kandidatLoeschen();
    const buehne = $("#liveBuehne");
    if (buehne && lk.video && lk.video.videoWidth) buehne.style.aspectRatio = lk.video.videoWidth + " / " + lk.video.videoHeight;
    if (lk.video) { try { lk.video.play().catch(function () {}); } catch (e) {} }
    liveUiAktualisieren();
    liveStatusSetzen("Ausrichten abgebrochen – Live läuft weiter.", "", 1500);
    planeBot();
  }

  async function liveKalibSpeichern() {
    const lk = S.liveKamera;
    if (!lk || !lk.kalib || lk.kalib.punkte.length !== 4 || lk.busy) return;
    lk.busy = true;
    liveUiAktualisieren();
    liveStatusSetzen("Kalibrierung wird gespeichert …", "");
    try {
      const nutzlast = {
        punkte: lk.kalib.punkte.map(function (p) { return [p.x, p.y]; }),
        bild: lk.kalib.bild
      };
      if (lk.geraet && lk.geraet.id) nutzlast.geraet = { id: lk.geraet.id, name: lk.geraet.name || "" };
      const r = await fetch("api/kamera/einrichten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nutzlast)
      });
      const o = await r.json().catch(function () { return {}; });
      if (!r.ok) throw new Error(o.fehler || "Die Kalibrierung hat nicht geklappt.");
      if (!S.liveKamera || S.liveKamera !== lk || lk.ansicht !== "kalib-punkte" || !lk.kalib) return;
      await kameraStatus(false);
      if (!S.liveKamera || S.liveKamera !== lk || lk.ansicht !== "kalib-punkte" || !lk.kalib) return;
      lk.busy = false;
      lk.daten = null;
      lk.kalib.schritt = "referenz";
      lk.ansicht = "kalib-referenz";
      liveScrollOben();
      const buehne = $("#liveBuehne");
      if (buehne && lk.video && lk.video.videoWidth) buehne.style.aspectRatio = lk.video.videoWidth + " / " + lk.video.videoHeight;
      if (lk.video) { try { lk.video.play().catch(function () {}); } catch (e) {} }
      liveUiAktualisieren();
      liveStatusSetzen("Alle Darts herausnehmen. Leeres Board ruhig im Bild lassen, dann „Leeres Board aufnehmen“.", "");
    } catch (e) {
      if (!S.liveKamera || S.liveKamera !== lk) return;
      lk.busy = false;
      liveUiAktualisieren();
      liveStatusSetzen(e && e.message ? e.message : "Die Kalibrierung hat nicht geklappt.", "warn");
    }
  }

  async function liveReferenzSpeichern() {
    const lk = S.liveKamera;
    if (!lk || lk.ansicht !== "kalib-referenz" || lk.busy || !lk.video || !lk.video.videoWidth) return;
    let bild;
    try { bild = bildVerkleinern(lk.video, 1280, 0.88); }
    catch (e) { liveStatusSetzen("Das Kamerabild konnte nicht aufgenommen werden.", "warn"); return; }
    lk.busy = true;
    liveUiAktualisieren();
    liveStatusSetzen("Leeres Board wird aufgenommen …", "");
    try {
      const nutzlast = { bild: bild };
      if (lk.geraet && lk.geraet.id) nutzlast.geraet = { id: lk.geraet.id, name: lk.geraet.name || "" };
      const r = await fetch("api/kamera/referenz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nutzlast)
      });
      const o = await r.json().catch(function () { return {}; });
      if (!r.ok) throw new Error(o.fehler || "Die Referenz konnte nicht gespeichert werden.");
      if (!S.liveKamera || S.liveKamera !== lk || lk.ansicht !== "kalib-referenz") return;
      await kameraStatus(false);
      if (!S.liveKamera || S.liveKamera !== lk || lk.ansicht !== "kalib-referenz") return;
      const daten = await liveDatenLaden(lk.geraet);
      if (!daten) throw new Error("Die Referenz wurde gespeichert, aber die Live-Daten fehlen.");
      if (!S.liveKamera || S.liveKamera !== lk || lk.ansicht !== "kalib-referenz") return;
      lk.daten = daten;
      await liveDatenVorbereiten(lk, lk.video);
      if (!S.liveKamera || S.liveKamera !== lk) return;
      lk.kalib = null;
      lk.ansicht = "live";
      lk.pausiert = false;
      lk.pruefen = null;
      lk.letzter = null;
      lk.busy = false;
      lk.wechselt = false;
      lk.statusBis = 0;
      liveScrollOben();
      if (lk.video) { try { lk.video.play().catch(function () {}); } catch (e) {} }
      liveUiAktualisieren();
      liveStatusSetzen(lk.formatWarnung || ("Board neu ausgerichtet · " + liveGeraetName(lk.geraet) + " · Live."), lk.formatWarnung ? "warn" : "ok", 2200);
      planeBot();
      liveSchleife(lk.token);
    } catch (e) {
      if (!S.liveKamera || S.liveKamera !== lk) return;
      liveKameraStoppen(true);
      liveFehlerModal("Live-Scanner nicht bereit", e && e.message ? e.message : "Die Referenz wurde gespeichert, aber die Live-Daten konnten nicht geladen werden. Bitte Live-Scanner neu starten.");
    }
  }

  async function liveStarten() {
    if (onlineAktiv()) { toast("Der Live-Scanner geht nur in lokalen Spielen."); return; }
    if (S.liveStartLaeuft || (S.liveKamera && S.liveKamera.aktiv)) return;
    if (!VISION || !LiveTracker) { liveFehlerModal("Live-Scanner nicht verfügbar", "Die Kamera-Auswertung ist auf diesem Gerät nicht verfügbar. Bitte „Foto scannen“ nutzen."); return; }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      liveFehlerModal("Live-Kamera nicht verfügbar", "Dieser Browser gibt die Kamera nur über HTTPS oder localhost frei. Auf dem Laptop öffne die App über http://localhost:3012 oder http://127.0.0.1; auf dem Handy im WLAN nutze bitte die FlightBull-App oder „Foto scannen“.");
      return;
    }
    S.liveStartLaeuft = true;
    try { await liveStartenInnen(); }
    finally { S.liveStartLaeuft = false; }
  }

  async function liveStartenInnen() {
    await kameraStatus(false);
    if (!S.api || !S.kamera) {
      liveFehlerModal("Live-Scanner nicht bereit", LOKAL ? "Der Speicher des Handys ist gerade nicht erreichbar. Bitte „Foto scannen“ nutzen." : "Keine Verbindung zum PC. Handy und PC müssen im gleichen WLAN sein.");
      return;
    }
    if (!S.kamera.verfuegbar) {
      liveFehlerModal("Live-Scanner nicht verfügbar", LOKAL ? "Die Kamera-Auswertung ist auf diesem Handy nicht verfügbar. Bitte „Foto scannen“ nutzen." : "Auf dem PC fehlt die Kamera-Auswertung. Bitte „Foto scannen“ nutzen.");
      return;
    }
    modal(liveKameraHtml(), true);
    const karte = $("#modal .modal-karte");
    if (karte) karte.classList.add("fb-live-karte");
    const token = ++S.liveToken;
    S.liveKamera = {
      token: token, aktiv: false, startend: true, wechselt: false, ansicht: "live", pausiert: false, pruefen: null,
      stream: null, video: null, daten: null, H: null, arbeit: null, canvas: null, ctx: null,
      refImg: null, refData: null, tracker: null, kalib: null, letzter: null, formatWarnung: "",
      statusText: "Kamera startet …", statusArt: "", statusBis: 0, badgeText: "Startet", badgeArt: "pause",
      tipp: "", busy: false, timer: null, geraet: null, geraete: [], geraeteListener: null, ladeText: ""
    };
    document.body.classList.add("fb-live-offen");
    const lk = S.liveKamera;
    liveGeraeteListenerSetzen(lk);
    liveUiAktualisieren();
    let geraete = [];
    try { geraete = await liveGeraeteAuflisten(); } catch (e) { geraete = []; }
    if (!S.liveKamera || S.liveKamera !== lk || lk.token !== token) return;
    lk.geraete = geraete;
    const gemerkt = liveWahlLesen();
    let wunsch = null;
    if (gemerkt && gemerkt.id && !/^kamera-\d+$/.test(gemerkt.id)) {
      const treffer = geraete.find(function (g) { return g.id === gemerkt.id; });
      if (treffer) wunsch = treffer;
      else if (gemerkt.name) {
        const nachName = geraete.find(function (g) { return g.name === gemerkt.name; });
        if (nachName) wunsch = nachName;
      }
      if (!wunsch && !geraete.length) wunsch = gemerkt;
    }
    if (!wunsch && HANDY && geraete.length) {
      const hinten = geraete.find(function (g) { return /(back|rear|rück|hinten|environment|world)/i.test(g.name); });
      if (hinten) wunsch = hinten;
    }
    if (!wunsch && !HANDY && geraete.length) wunsch = geraete[0];
    if (wunsch) {
      lk.geraet = liveGeraetKopie(wunsch);
      liveGeraeteWahlFuellen(lk);
      liveKameraNameSetzen(lk);
    }
    liveUiAktualisieren();
    try {
      await liveKameraVerbinden(lk, wunsch, token);
    } catch (e) {
      if (!S.liveKamera || S.liveKamera !== lk || lk.token !== token) return;
      const titel = e && e.liveTitel ? e.liveTitel : "Kamera startet nicht";
      const text = e && e.liveText ? e.liveText : "Die Kamera ließ sich nicht starten.";
      liveKameraStoppen(true);
      liveFehlerModal(titel, text);
    }
  }

  /* ---------- Kamera-Scan ---------- */

  async function scannen() {
    if (onlineAktiv()) {
      toast("Das Scannen geht nur in lokalen Spielen.");
      return;
    }
    const spiel = S.daten.laufendesSpiel;
    if (!spiel || spiel.sieger != null) return;
    if (spiel.aufnahme.length > 0) {
      modal(
        "<h2>Aufnahme läuft</h2>" +
        '<p class="hinweis">In dieser Aufnahme sind schon ' + spiel.aufnahme.length + ' Darts eingetragen. Trage die restlichen von Hand ein – oder mach die Aufnahme rückgängig und scanne alle drei Darts zusammen.</p>' +
        '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="modal-zu">Weiter spielen</button></div>',
        true
      );
      return;
    }
    let handyBild = null;
    if (HANDY) {
      handyBild = await handyFotoMitFehler();
      if (!handyBild) return;
    }
    S.scan = null;
    const token = ++S.scanToken;
    modal(
      "<h2>Kamera prüft das Board …</h2>" +
      '<p class="hinweis">Die Darts müssen im Board stecken. Darts vom vorigen Spieler vorher herausnehmen.</p>' +
      '<div class="ladebalken"><span></span></div>' +
      '<div class="knopfreihe"><button type="button" class="knopf leise" data-aktion="modal-zu">Abbrechen</button></div>',
      true
    );
    try {
      const r = await fetch("api/kamera/pruefen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(handyBild ? { bild: handyBild } : {})
      });
      const o = await r.json().catch(function () { return {}; });
      if (token !== S.scanToken) return;
      if (!r.ok) {
        modal(
          "<h2>Kamera nicht bereit</h2><p class=\"hinweis\">" + esc(o.fehler || "Die Kamera liefert kein Bild.") + "</p>" +
          '<div class="knopfreihe"><button type="button" class="knopf leise" data-aktion="modal-zu">Schließen</button>' +
          '<button type="button" class="knopf gold" data-aktion="zu-kamera">Kamera einrichten</button></div>',
          true
        );
        return;
      }
      const treffer = Array.isArray(o.treffer) ? o.treffer : [];
      if (o.sicher && treffer.length === 3 && spiel.modus !== "clock" && spiel.aufnahme.length === 0) {
        const darts = treffer.map(function (t) { return { segment: t.segment, mult: t.mult }; });
        schliesseModal();
        dartsUebernehmen(darts, "Kamera: " + darts.map(L.dartLabel).join(", "));
        return;
      }
      S.scan = {
        darts: treffer.map(function (t) { return { segment: t.segment, mult: t.mult }; }),
        hinweis: o.hinweis || "",
        bild: o.bild_url || ""
      };
      scanModal();
    } catch (e) {
      if (token !== S.scanToken) return;
      modal(
        "<h2>" + (LOKAL ? "Kamera-Auswertung nicht bereit" : "Kamera nicht erreichbar") + "</h2><p class=\"hinweis\">" +
        (LOKAL ? "Die Auswertung auf dem Handy hat nicht geklappt. Bitte noch einmal versuchen. Von Hand geht es immer." : (HANDY ? "Die Verbindung zum PC ist weg. Handy und PC müssen im gleichen WLAN sein." : "Die Kamera funktioniert nur in der Desktop-App. Von Hand geht es immer.")) + "</p>" +
        '<div class="knopfreihe"><button type="button" class="knopf" data-aktion="modal-zu">Schließen</button></div>',
        true
      );
    }
  }

  function scanModal() {
    if (!S.scan) return;
    const darts = S.scan.darts;
    const spiel = S.daten.laufendesSpiel;
    const istClock = !!spiel && spiel.modus === "clock";
    const chips = darts.length
      ? darts.map(function (d, i) {
          const pfeile = istClock
            ? '<button type="button" data-aktion="scan-hoch" data-idx="' + i + '" aria-label="nach vorne" ' + (i === 0 ? "disabled" : "") + '>↑</button>' +
              '<button type="button" data-aktion="scan-runter" data-idx="' + i + '" aria-label="nach hinten" ' + (i === darts.length - 1 ? "disabled" : "") + '>↓</button>'
            : "";
          return '<span class="scan-chip">' + (istClock ? '<span class="scan-nr">' + (i + 1) + "</span>" : "") +
            L.dartLabel(d) + pfeile +
            ' <button type="button" data-aktion="scan-entfernen" data-idx="' + i + '" aria-label="Treffer entfernen">×</button></span>';
        }).join("")
      : '<span class="leer">Keine Darts erkannt.</span>';
    const schon = spiel ? spiel.aufnahme.length : 0;
    modal(
      "<h2>Bitte prüfen</h2>" +
      '<p class="hinweis">' + esc(S.scan.hinweis || "Die Erkennung ist nicht ganz sicher.") + "</p>" +
      (schon ? '<p class="hinweis">Achtung: In dieser Aufnahme sind schon ' + schon + " Darts eingetragen.</p>" : "") +
      (S.scan.bild ? '<img class="scan-bild" src="' + esc(S.scan.bild) + '" alt="Kamerabild mit erkannten Darts">' : "") +
      '<div class="scan-chips">' + chips + "</div>" +
      (istClock
        ? '<p class="hinweis">Around the Clock: Die Reihenfolge zählt. Mit ↑ und ↓ sortieren, falsche Treffer mit × entfernen. Fehlende Würfe zählen als „Daneben“.</p>'
        : '<p class="hinweis">Fehlende Würfe zählen als „Daneben“. Falsch erkannt? Abbrechen und von Hand eintragen.</p>') +
      '<div class="knopfreihe"><button type="button" class="knopf leise" data-aktion="modal-zu">Abbrechen</button>' +
      '<button type="button" class="knopf" data-aktion="scan-daneben">Alle daneben</button>' +
      '<button type="button" class="knopf gold" data-aktion="scan-uebernehmen">Übernehmen (' + darts.length + ")</button></div>",
      true,
      true
    );
  }

  /* ---------- Turnier ---------- */

  function turnierHtml() {
    const t = S.daten.turnier;
    if (!t) return turnierNeuHtml();
    const laeuft = S.daten.laufendesSpiel;
    return '<section class="turnier">' +
      '<div class="turnier-kopf"><div>' +
        '<p class="ueber">' + (t.format === "ko" ? "Offizielles K.-o.-System" : t.format === "doppelko" ? "Doppel-K.O." : "Jeder gegen jeden") + "</p>" +
        "<h1>" + esc(t.name) + "</h1>" +
        '<p class="hinweis">' + t.spieler.length + " Spieler · " + legsText(Math.ceil(t.bestOf / 2)) + " pro Spiel · " + datum(t.erstellt, false) + (t.elo === false ? " · ohne Elo" : "") + "</p>" +
      "</div><div class=\"knopfreihe\">" +
        '<button type="button" class="knopf gold" data-aktion="turnier-teilen">Turnier teilen</button>' +
        '<button type="button" class="knopf leise" data-aktion="team-generator">Teams mischen</button>' +
        (t.fertig ? '<button type="button" class="knopf" data-aktion="turnier-neu">Neues Turnier</button>' : "") +
        '<button type="button" class="knopf leise" data-aktion="turnier-loeschen" ' +
          (laeuft && laeuft.turnier && laeuft.turnier.id === t.id ? "disabled" : "") + ">Turnier löschen</button>" +
      "</div></div>" +
      (t.sieger ? '<div class="champion"><span class="pokal" aria-hidden="true">' + ICONS.pokal + '</span><div><p class="ueber">Turniersieger</p><b>' + esc(t.sieger) + "</b></div></div>" : "") +
      (laeuft && laeuft.turnier && laeuft.turnier.id === t.id
        ? '<div class="warnung">Ein Spiel aus diesem Turnier läuft. <button type="button" class="knopf leise" data-aktion="tab" data-wert="spiel">Zum Spiel</button></div>'
        : "") +
      (t.format === "ko" ? koHtml(t) : t.format === "doppelko" ? doppelkoHtml(t) : ligaHtml(t)) +
    "</section>";
  }

  function doppelkoHtml(t) {
    function block(titel, matcher, nameFn) {
      const matches = t.matches.filter(matcher);
      if (!matches.length) return "";
      const max = Math.max.apply(null, matches.map(function (m) { return m.runde; }));
      let runden = "";
      for (let r = 0; r <= max; r++) {
        const ms = matches.filter(function (m) { return m.runde === r; }).sort(function (a, b) { return a.position - b.position; });
        if (!ms.length) continue;
        runden += '<div class="runde"><h3>' + nameFn(ms, r) + "</h3>" + ms.map(function (m) { return matchKarte(m, t); }).join("") + "</div>";
      }
      return '<div class="doppelko-block"><h2 class="abschnitt-titel">' + titel + '</h2><div class="runden">' + runden + "</div></div>";
    }
    return '<div class="doppelko">' +
      block("Gewinnerrunde", function (m) { return m.bereich === "wb"; }, function (ms) { return rundenName(ms.length); }) +
      block("Verliererrunde", function (m) { return m.bereich === "lb"; }, function (ms, r) { return "Verliererrunde " + (r + 1); }) +
      block("Finale", function (m) { return m.bereich === "final" || m.bereich === "reset"; }, function (ms) { return ms[0].bereich === "reset" ? "Entscheidungsspiel" : "Großes Finale"; }) +
    "</div>";
  }

  function rundenName(anzahl) {
    if (anzahl === 1) return "Finale";
    if (anzahl === 2) return "Halbfinale";
    if (anzahl === 4) return "Viertelfinale";
    if (anzahl === 8) return "Achtelfinale";
    return "Runde";
  }

  function matchKarte(m, t) {
    const offen = m.a && m.b && !m.sieger;
    const laeuft = m.spielId && S.daten.laufendesSpiel && S.daten.laufendesSpiel.turnier && S.daten.laufendesSpiel.turnier.matchId === m.id;
    const freilos = !!m.freilos || (!!m.entschieden && (!m.a || !m.b));
    let fuss = "";
    if (laeuft) fuss = '<button type="button" class="knopf gold" data-aktion="tab" data-wert="spiel">Weiterspielen</button>';
    else if (offen) fuss = '<button type="button" class="knopf gold" data-aktion="match-starten" data-wert="' + m.id + '" ' + (S.daten.laufendesSpiel ? "disabled" : "") + ">Spielen</button>";
    else if (freilos) fuss = '<div class="match-status">Freilos</div>';
    else if (m.sieger) fuss = '<div class="match-status">Fertig</div>';
    return '<div class="match ' + (m.sieger ? "fertig" : "") + '">' +
      '<div class="match-spieler ' + (m.sieger && m.sieger === m.a ? "sieger" : "") + '"><span>' + (m.a ? esc(m.a) : "—") + "</span><span>" + (m.legsA || 0) + "</span></div>" +
      '<div class="match-spieler ' + (m.sieger && m.sieger === m.b ? "sieger" : "") + '"><span>' + (m.b ? esc(m.b) : "—") + "</span><span>" + (m.legsB || 0) + "</span></div>" +
      fuss + "</div>";
  }

  function koHtml(t) {
    const max = Math.max.apply(null, t.matches.map(function (m) { return m.runde; }));
    let runden = "";
    for (let r = 0; r <= max; r++) {
      const ms = t.matches.filter(function (m) { return m.runde === r; }).sort(function (a, b) { return a.position - b.position; });
      runden += '<div class="runde"><h3>' + rundenName(ms.length) + "</h3>" + ms.map(function (m) { return matchKarte(m, t); }).join("") + "</div>";
    }
    return '<div class="runden">' + runden + "</div>";
  }

  function ligaHtml(t) {
    const tab = L.ligaTabelle(t);
    const kopf = "<tr><th>#</th><th>Spieler</th><th>Spiele</th><th>Siege</th><th>Legs</th><th>Diff</th><th>Punkte</th></tr>";
    const zeilen = tab.map(function (r, i) {
      return "<tr><td>" + (i + 1) + "</td><td>" + esc(r.name) + "</td><td>" + r.spiele + "</td><td>" + r.siege +
        "</td><td>" + r.legsFuer + ":" + r.legsGegen + "</td><td>" + (r.diff > 0 ? "+" : "") + r.diff + "</td><td><b>" + r.punkte + "</b></td></tr>";
    }).join("");
    const offene = t.matches.filter(function (m) { return !m.sieger; });
    const liste = offene.length
      ? '<div class="matchliste">' + offene.map(function (m) {
          const laeuft = m.spielId && S.daten.laufendesSpiel && S.daten.laufendesSpiel.turnier && S.daten.laufendesSpiel.turnier.matchId === m.id;
          return '<div class="match"><div><b>' + esc(m.a) + "</b> gegen <b>" + esc(m.b) + "</b></div>" +
            (laeuft
              ? '<button type="button" class="knopf gold" data-aktion="tab" data-wert="spiel">Weiterspielen</button>'
              : '<button type="button" class="knopf" data-aktion="match-starten" data-wert="' + m.id + '" ' + (S.daten.laufendesSpiel ? "disabled" : "") + ">Spielen</button>") +
            "</div>";
        }).join("") + "</div>"
      : '<p class="hinweis">Alle Spiele sind gespielt.</p>';
    return '<div class="karte" style="margin-bottom:14px"><h2>Tabelle</h2><div class="liga-rahmen"><table class="liga"><thead>' + kopf + "</thead><tbody>" + zeilen + "</tbody></table></div></div>" +
      '<div class="karte"><h2>Spiele</h2>' + liste + "</div>";
  }

  function turnierNeuHtml() {
    const anzahl = S.tuAuswahl.length;
    const menschen = S.tuAuswahl.filter(function (n) { return !L.istBotName(n); }).length;
    const bots = anzahl - menschen;
    let hilfe = "";
    let gesperrt = false;
    if (!menschen) {
      gesperrt = true;
      hilfe = "Wähle deinen Namen aus oder tippe auf „Alleine gegen Bots“.";
    } else if (anzahl < 2) {
      gesperrt = true;
      hilfe = "Noch 1 Spieler oder Bot hinzufügen.";
    }
    return '<section class="turnier"><div class="hero"><p class="ueber">Turnier</p><h1>Neues Turnier</h1>' +
      '<p class="unter">K.O. ist das offizielle Dart-Turniersystem, Doppel-K.O. gibt eine zweite Chance, „Jeder gegen jeden“ ist die lockere Liga.</p></div>' +
      '<div class="knopfreihe" style="margin-bottom:12px"><button type="button" class="knopf leise" data-aktion="turnier-code-laden">Turnier-Code laden</button><button type="button" class="knopf leise" data-aktion="team-generator">Teams mischen</button></div>' +
      '<div class="karte"><div class="titel-zeile format-kopf"><h2>Format</h2>' +
        '<button type="button" class="info-knopf klein" data-aktion="info" data-wert="turnier" aria-label="Turnierformate erklären">' + ICONS.info + '</button></div>' +
        '<div class="format-wahl">' +
        '<button type="button" class="format ' + (S.tuFormat === "ko" ? "aktiv" : "") + '" data-aktion="turnier-format" data-wert="ko">' +
          '<span class="titel">Offizielles K.-o.-System</span><span class="text">Wer verliert, ist raus. Mit Turnierbaum.</span></button>' +
        '<button type="button" class="format ' + (S.tuFormat === "doppelko" ? "aktiv" : "") + '" data-aktion="turnier-format" data-wert="doppelko">' +
          '<span class="titel">Doppel-K.O.</span><span class="text">Zweite Chance im Verlierer-Bracket, großes Finale mit Entscheidungsspiel.</span></button>' +
        '<button type="button" class="format ' + (S.tuFormat === "liga" ? "aktiv" : "") + '" data-aktion="turnier-format" data-wert="liga">' +
          '<span class="titel">Jeder gegen jeden</span><span class="text">Alle spielen gegeneinander. Mit Tabelle.</span></button>' +
      "</div>" +
      '<div class="feld"><label for="turnierName">Name des Turniers</label><input id="turnierName" class="eingabe" maxlength="40" placeholder="FlightBull Turnier" value="' + esc(S.tuName) + '"></div>' +
      '<div class="optionen-zeile" style="margin-top:12px"><span class="label">Spielform</span><div class="segmente">' +
        [1, 3, 5].map(function (n) {
          return '<button type="button" class="seg ' + (S.tuBestOf === n ? "aktiv" : "") + '" data-aktion="turnier-bestof" data-wert="' + n + '">' +
            (n === 1 ? "Ein Leg" : "Best of " + n) + "</button>";
        }).join("") +
      "</div></div>" +
      '<div class="optionen-zeile" style="margin-top:12px"><span class="label">Elo zählen <small class="legende-klein">(Rangliste und Ligen)</small></span>' +
        schalterHtml(S.tuElo, "turnier-elo", { label: "Elo zählen" }) + "</div>" +
      (S.tuElo ? "" : '<p class="hinweis elo-aus-hinweis">Ohne Elo: Die Turnierspiele kommen in Verlauf und Statistik, zählen aber nicht für die Rangliste.</p>') +
      '<div class="trenner"></div><h2>Spieler</h2>' +
      '<div class="chips">' + namenChips(S.tuAuswahl, "tu-name-toggle") +
        S.tuAuswahl.filter(function (n) { return L.istBotName(n); }).map(function (n) {
          return '<button type="button" class="chip an bot-chip" data-aktion="tu-bot-entfernen" data-wert="' + esc(n) + '" title="Bot entfernen" aria-pressed="true">' +
            '<span class="haken">' + (S.tuAuswahl.indexOf(n) + 1) + '</span>' + esc(n) + '<span class="bot-tag">Bot</span></button>';
        }).join("") +
      "</div>" +
      '<div class="zeile"><input id="neuerTurnierName" class="eingabe" maxlength="18" placeholder="Neuer Name" value="' + esc(S.tuEingabe) + '">' +
      '<button type="button" class="knopf" data-aktion="tu-name-add">Hinzufügen</button></div>' +
      '<div class="solo-zeile">' +
        '<button type="button" class="knopf solo-knopf" data-aktion="solo-bot" data-ziel="turnier">' + ICONS.bot + '<span>Alleine gegen Bots</span></button>' +
        '<span class="legende-klein">' + (anzahl ? menschen + " Mensch" + (menschen === 1 ? "" : "en") + (bots ? " · " + bots + " Bot" + (bots === 1 ? "" : "s") : "") : "Noch niemand ausgewählt.") + "</span>" +
      "</div>" +
      botLeiste("turnier") +
      (hilfe ? '<p class="start-hilfe" style="text-align:left">' + esc(hilfe) + "</p>" : "") +
      '<p class="hinweis" style="margin-top:8px">' + (anzahl
        ? anzahl + " Teilnehmer: " + esc(S.tuAuswahl.join(" · "))
        : "2 bis 8 Spieler oder Bots auswählen.") + "</p>" +
      '<button type="button" class="knopf gold gross" data-aktion="turnier-starten" ' + (gesperrt ? "disabled" : "") + ' style="margin-top:14px">Turnier starten</button>' +
      "</div></section>";
  }

  function turnierStarten() {
    if (S.tuAuswahl.length < 2 || !S.tuAuswahl.some(function (n) { return !L.istBotName(n); })) return;
    const name = (S.tuName || "").trim() || ("FlightBull Turnier " + new Date().toLocaleDateString("de-DE"));
    try {
      S.daten.turnier = L.turnierErstellen({
        name: name,
        format: S.tuFormat,
        bestOf: S.tuBestOf,
        spieler: S.tuAuswahl.slice(),
        elo: S.tuElo !== false
      });
    } catch (e) {
      toast(e.message);
      return;
    }
    S.tuAuswahl = [];
    S.tuName = "";
    S.tuEingabe = "";
    speichern();
    render();
  }

  function matchStarten(matchId) {
    const t = S.daten.turnier;
    if (!t) return;
    if (S.daten.laufendesSpiel) {
      toast("Bitte erst das laufende Spiel beenden.");
      return;
    }
    const m = t.matches.find(function (x) { return x.id === matchId; });
    if (!m || m.sieger || !m.a || !m.b) return;
    const spiel = L.neuesSpiel({
      modus: "x01",
      spieler: [m.a, m.b],
      start: 501,
      doubleOut: true,
      doubleIn: false,
      legs: Math.ceil(t.bestOf / 2),
      elo: t.elo !== false,
      turnier: { id: t.id, matchId: m.id, name: t.name }
    });
    spiel.dartSet = dartSetAusWahl() || undefined;
    S.daten.turnier = L.turnierStarten(t, matchId, spiel.id);
    sprachReset();
    S.daten.laufendesSpiel = spiel;
    S.undo = [];
    S.tab = "spiel";
    speichern();
    render();
  }

  /* ---------- Verlauf, Statistik, Einstellungen ---------- */

  function verlaufHtml() {
    const verlauf = S.daten.verlauf;
    if (!verlauf.length) {
      return '<section><div class="hero"><p class="ueber">Gespielte Spiele</p><h1>Noch kein Spiel</h1>' +
        '<p class="unter">Sobald ein Spiel zu Ende ist, steht das Ergebnis hier – mit Replay Wurf für Wurf.</p></div>' +
        '<div class="leer-karte">Starte auf der Spiel-Seite dein erstes Spiel.</div></section>';
    }
    const alleNamen = [];
    verlauf.forEach(function (g) { (g.spieler || []).forEach(function (p) { if (alleNamen.indexOf(p.name) < 0) alleNamen.push(p.name); }); });
    alleNamen.sort(function (a, b) { return a.localeCompare(b, "de"); });
    const alleModi = [];
    verlauf.forEach(function (g) { if (alleModi.indexOf(g.modus) < 0) alleModi.push(g.modus); });
    const f = S.verlaufFilter || (S.verlaufFilter = { spieler: "", modus: "", ergebnis: "" });
    if (f.spieler && alleNamen.indexOf(f.spieler) < 0) f.spieler = "";
    if (f.modus && alleModi.indexOf(f.modus) < 0) f.modus = "";
    if (f.ergebnis && !f.spieler) f.ergebnis = "";
    const gefiltert = verlauf.filter(function (g) {
      if (f.spieler && !(g.spieler || []).some(function (p) { return p.name === f.spieler; })) return false;
      if (f.modus && g.modus !== f.modus) return false;
      if (f.ergebnis && f.spieler) {
        const sieg = g.sieger === f.spieler;
        if (f.ergebnis === "sieg" && !sieg) return false;
        if (f.ergebnis === "niederlage" && sieg) return false;
      }
      return true;
    });
    function optionen(liste, wert, leerText) {
      return '<option value="">' + esc(leerText) + '</option>' + liste.map(function (x) {
        return '<option value="' + esc(x.wert) + '"' + (wert === x.wert ? " selected" : "") + '>' + esc(x.text) + '</option>';
      }).join("");
    }
    const spielerOpt = alleNamen.map(function (n) { return { wert: n, text: n }; });
    const modusOpt = alleModi.map(function (m) { return { wert: m, text: (L.MODUS_NAME && L.MODUS_NAME[m]) || m }; });
    const ergebnisOpt = f.spieler
      ? [{ wert: "sieg", text: "Siege von " + f.spieler }, { wert: "niederlage", text: "Niederlagen von " + f.spieler }]
      : [];
    const filterHtml = '<div class="karte verlauf-filter">' +
      '<div class="fb-label">FILTER</div>' +
      '<div class="filter-raster">' +
        '<label class="filter-feld"><span>Spieler</span><select id="verlaufFilterSpieler" class="eingabe">' + optionen(spielerOpt, f.spieler, "Alle Spieler") + '</select></label>' +
        '<label class="filter-feld"><span>Modus</span><select id="verlaufFilterModus" class="eingabe">' + optionen(modusOpt, f.modus, "Alle Modi") + '</select></label>' +
        '<label class="filter-feld"><span>Ergebnis</span><select id="verlaufFilterErgebnis" class="eingabe"' + (f.spieler ? "" : " disabled") + '>' + optionen(ergebnisOpt, f.ergebnis, f.spieler ? "Alle Ergebnisse" : "Erst Spieler wählen") + '</select></label>' +
      '</div>' +
      '<p class="legende-klein">' + (f.spieler ? "Ergebnis-Filter gilt für " + esc(f.spieler) + "." : "Der Ergebnis-Filter erscheint, sobald du einen Spieler wählst.") + '</p>' +
    '</div>';
    const zeilen = gefiltert.map(function (g) {
      const namen = g.spieler.map(function (p) { return p.name; }).join(" · ");
      const x01 = g.modus === "x01" || g.modus === "elimination";
      const avgs = g.spieler.map(function (p) {
        const st = p.stats || {};
        if (x01 && st.darts) return esc(p.name) + " " + fmtZahl((st.punkte * 3) / st.darts, 1);
        return "";
      }).filter(Boolean).join(" · ");
      const legs = g.spieler.map(function (p) { return p.legs || 0; }).join(" : ");
      const siegText = g.sieger ? esc(g.sieger) + " gewinnt" + (g.modus !== "x01-teams" ? ' · <span class="sieger-score">' + legs + '</span>' : "") : "Ohne Sieger";
      const hatLog = Array.isArray(g.aufnahmenLog) && g.aufnahmenLog.length > 0;
      return '<button type="button" class="verlauf-zeile replay-zeile" data-aktion="replay-oeffnen" data-wert="' + esc(g.id) + '">' +
        '<span class="wer"><strong>' + esc(L.modusName(g)) + " · " + esc(namen) + '</strong>' +
        '<small class="hinweis">' + datum(g.beendet) + (g.turnier ? " · " + esc(g.turnier.name) : "") + (g.einstellungen && g.einstellungen.handicap ? " · Handicap" : "") + (g.elo === false ? " · ohne Elo" : "") + " · " + (hatLog ? "Replay verfügbar" : "Kein Wurf-Log") + '</small>' +
        (avgs ? '<small class="verlauf-avgs">Ø ' + avgs + '</small>' : "") + '</span>' +
        '<span class="sieger"><span class="sieger-text">' + (g.sieger ? ICONS.pokal + " " : "") + siegText + '</span><small class="replay-oeffnen-text">' + (hatLog ? "Replay →" : "Details →") + '</small></span></button>';
    }).join("");
    return '<section class="verlauf"><div class="hero"><p class="ueber">Gespielte Spiele</p><h1>Replay &amp; Verlauf</h1>' +
      '<p class="unter">' + verlauf.length + (verlauf.length === 1 ? " Spiel" : " Spiele") + ' gespeichert. Öffne ein Spiel und gehe die Würfe vor, zurück oder im Autoplay durch.</p></div>' +
      filterHtml +
      (gefiltert.length
        ? '<div class="liste">' + zeilen + '</div>'
        : '<div class="leer-karte">Keine Spiele für diese Filter. Setze die Filter zurück oder wähle einen anderen Spieler.</div>') +
      (gefiltert.length !== verlauf.length ? '<p class="hinweis" style="margin-top:10px">' + gefiltert.length + " von " + verlauf.length + " Spielen angezeigt.</p>" : "") +
    '</section>';
  }

  function replayFinden() {
    if (!S.replay || !S.daten) return null;
    return S.daten.verlauf.find(function (g) { return g.id === S.replay.id; }) || null;
  }

  function replayStopp() {
    if (S.replayTimer) { clearTimeout(S.replayTimer); S.replayTimer = null; }
    if (S.replay) S.replay.laeuft = false;
  }

  function replayStarten(id) {
    if (S.replayTimer) { clearTimeout(S.replayTimer); S.replayTimer = null; }
    S.replay = { id: id, index: 0, tempo: 1, laeuft: false };
    S.tab = "verlauf";
    render();
    fbAnsichtRein();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function replaySetIndex(index) {
    const g = replayFinden();
    if (!g || !S.replay) return;
    const rep = L.spielReplay(g);
    if (!rep.ok || !rep.frames.length) return;
    S.replay.index = Math.max(0, Math.min(rep.frames.length - 1, Math.floor(Number(index) || 0)));
    render();
  }

  function replayTick() {
    if (S.replayTimer) { clearTimeout(S.replayTimer); S.replayTimer = null; }
    if (!S.replay || !S.replay.laeuft || S.tab !== "verlauf") return;
    const g = replayFinden();
    const rep = g ? L.spielReplay(g) : null;
    if (!rep || !rep.ok || !rep.frames.length) { if (S.replay) S.replay.laeuft = false; render(); return; }
    if (S.replay.index >= rep.frames.length - 1) { S.replay.laeuft = false; render(); return; }
    const tempo = Number(S.replay.tempo) || 1;
    const delay = Math.max(120, Math.round(950 / tempo));
    S.replayTimer = setTimeout(function () {
      if (!S.replay || !S.replay.laeuft) return;
      S.replay.index += 1;
      render();
      replayTick();
    }, delay);
  }

  function replayPlayToggle() {
    const g = replayFinden();
    if (!g || !S.replay) return;
    const rep = L.spielReplay(g);
    if (!rep.ok || !rep.frames.length) { toast(rep.hinweis || "Kein Replay verfügbar."); return; }
    if (S.replay.laeuft) { replayStopp(); render(); return; }
    if (S.replay.index >= rep.frames.length - 1) S.replay.index = 0;
    S.replay.laeuft = true;
    render();
    replayTick();
  }

  function replayHtml() {
    const g = replayFinden();
    if (!g) { S.replay = null; return verlaufHtml(); }
    const rep = L.spielReplay(g);
    const kopf = '<div class="setup-kopf replay-kopf">' +
      '<button type="button" class="zurueck" data-aktion="replay-schliessen" aria-label="Zurück zu den gespielten Spielen">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Replay · ' + esc(datum(g.beendet)) + '</p><div class="titel-zeile"><h1>' + esc(L.modusName(g)) + '</h1></div>' +
      '<p class="unter">' + esc(g.spieler.map(function (p) { return p.name + (p.legs != null ? " " + p.legs : ""); }).join(" · ")) + (g.sieger ? " · Sieger: " + esc(g.sieger) : "") + '</p></div>' +
      '<button type="button" class="knopf leise klein replay-details-knopf" data-aktion="verlauf-details" data-wert="' + esc(g.id) + '">Details</button>' +
    '</div>';
    if (!rep.ok) {
      return '<section class="replay">' + kopf +
        '<div class="karte replay-leer"><h2>Kein Wurf-Log</h2><p class="hinweis">' + esc(rep.hinweis || "Für dieses Spiel sind keine Würfe gespeichert.") + '</p>' +
        '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="replay-schliessen">Zurück zur Liste</button></div></div></section>';
    }
    const frames = rep.frames;
    if (!S.replay) S.replay = { id: g.id, index: 0, tempo: 1, laeuft: false };
    let idx = Math.max(0, Math.min(frames.length - 1, Number(S.replay.index) || 0));
    S.replay.index = idx;
    const f = frames[idx];
    const x01 = rep.modus === "x01" || rep.modus === "elimination" || rep.modus === "x01-teams";
    const vorDarts = frames.filter(function (x) { return x.turn === f.turn && x.nr < f.nr; }).map(function (x) { return x.dart; });
    const spielOptik = { letzteAufnahme: vorDarts.length ? { darts: vorDarts } : null, aufnahme: [f.dart] };
    const spielerInfo = (rep.spieler || []).find(function (p) { return p.name === f.spielerName; }) || {};
    const bInfo = L.botInfo(f.spielerName);
    const restLabel = x01 ? "Rest" : "Stand";
    const restWert = f.restNachher == null ? "–" : f.restNachher;
    let ereignis = "";
    if (f.sieger != null) ereignis = "Spiel gewonnen";
    else if (f.checkout) ereignis = "Leg " + f.leg + " gewonnen" + (f.legGewinner != null && frames[0] ? "" : "");
    else if (f.bust) ereignis = "Bust";
    const infoHtml = '<div class="karte replay-info">' +
      '<div class="replay-info-kopf"><span class="fb-label">WURF ' + (idx + 1) + ' VON ' + frames.length + '</span>' +
        '<span class="replay-leg-chip">Leg ' + f.leg + (f.dartImTurn ? " · Aufnahme " + f.dartImTurn + ". Dart" : "") + '</span></div>' +
      '<div class="replay-spieler"><strong>' + esc(f.spielerName) + '</strong>' + (bInfo ? botTag(f.spielerName) : (f.bot ? ' <span class="bot-tag">Bot</span>' : "")) +
        (bInfo && bInfo.pro ? ' <small class="replay-pro-hinweis">Profi-Bot · Elo ' + bInfo.elo + '</small>' : (bInfo ? ' <small class="replay-pro-hinweis">Elo ' + bInfo.elo + (bInfo.profil ? " · " + esc(bInfo.profil) : "") + '</small>' : "")) + '</div>' +
      '<div class="replay-wurf-gross"><span class="replay-label">' + esc(f.label) + '</span><span class="replay-wert">' + f.wert + ' Punkte</span></div>' +
      '<div class="replay-werte">' +
        '<div><small>' + restLabel + ' danach</small><b>' + restWert + '</b></div>' +
        '<div><small>Running Average</small><b>' + (f.average == null ? "–" : fmtZahl(f.average, 1)) + '</b></div>' +
        '<div><small>Aufnahme</small><b>' + (x01 && f.turnSumme != null ? f.turnSumme + " Pkt" : "–") + '</b></div>' +
        '<div><small>Legs</small><b>' + (f.legs || []).join(" : ") + '</b></div>' +
      '</div>' +
      (ereignis ? '<p class="replay-ereignis ' + (f.bust ? "bust" : "gut") + '">' + esc(ereignis) + '</p>' : "") +
    '</div>';
    const disabledAnfang = idx === 0 ? " disabled" : "";
    const disabledEnde = idx >= frames.length - 1 ? " disabled" : "";
    const steuerung = '<div class="karte replay-steuerung">' +
      '<div class="replay-knoepfe">' +
        '<button type="button" class="knopf" data-aktion="replay-anfang"' + disabledAnfang + ' aria-label="Zum Anfang">⏮ Anfang</button>' +
        '<button type="button" class="knopf" data-aktion="replay-zurueck"' + disabledAnfang + ' aria-label="Ein Wurf zurück">◀ Zurück</button>' +
        '<button type="button" class="knopf gold" data-aktion="replay-play">' + (S.replay.laeuft ? "⏸ Pause" : "▶ Autoplay") + '</button>' +
        '<button type="button" class="knopf" data-aktion="replay-vor"' + disabledEnde + ' aria-label="Ein Wurf vor">Vor ▶</button>' +
        '<button type="button" class="knopf" data-aktion="replay-ende"' + disabledEnde + ' aria-label="Zum Ende">Ende ⏭</button>' +
      '</div>' +
      '<input type="range" id="replaySlider" class="replay-slider" min="0" max="' + (frames.length - 1) + '" step="1" value="' + idx + '" aria-label="Wurf auswählen">' +
      '<div class="replay-tempo-zeile"><label for="replayTempo">Tempo</label><select id="replayTempo" class="eingabe replay-tempo">' +
        [0.5, 1, 2, 4].map(function (t) { return '<option value="' + t + '"' + (Number(S.replay.tempo) === t ? " selected" : "") + '>' + (t === 0.5 ? "0,5× langsam" : t === 1 ? "1× normal" : t === 2 ? "2× schnell" : "4× sehr schnell") + '</option>'; }).join("") +
      '</select></div>' +
    '</div>';
    const aufnahmenHtml = rep.aufnahmen.map(function (a) {
      const aktiv = f.turn === a.index;
      const av = a.averageNachher == null ? "" : " · Ø " + fmtZahl(a.averageNachher, 1);
      const sieg = a.legGewinner != null && rep.spieler[a.legGewinner] && a.spieler === a.legGewinner ? " · Leg gewonnen" : "";
      return '<button type="button" class="replay-aufnahme ' + (aktiv ? "aktiv" : "") + '" data-aktion="replay-sprung" data-wert="' + a.frameEnd + '" aria-pressed="' + aktiv + '">' +
        '<span class="ra-nr">' + (a.index + 1) + '</span>' +
        '<span class="ra-text"><strong>' + esc(a.spielerName) + (L.istBotName(a.spielerName) ? (L.botInfo(a.spielerName).pro ? " · Profi-Bot" : " · Bot") : "") + '</strong>' +
        '<small>' + esc(a.labels.join(" · ")) + (a.bust ? " · Bust" : "") + sieg + '</small></span>' +
        '<span class="ra-wert">' + (x01 ? a.summe + " Pkt" : a.summe + " Pkt") + (a.restNachher != null && x01 ? '<small>Rest ' + a.restNachher + '</small>' : '') + '<small>Leg ' + a.leg + av + '</small></span></button>';
    }).join("");
    return '<section class="replay">' + kopf +
      '<div class="replay-layout">' +
        '<div class="replay-links"><div class="karte replay-board">' + boardSvg(spielOptik) +
          '<div class="legende"><span class="punkt gold"></span> Aktueller Dart<span class="punkt grau"></span> Darts dieser Aufnahme</div></div>' +
          infoHtml + steuerung + '</div>' +
        '<div class="replay-rechts"><div class="karte replay-aufnahmen-karte"><div class="fb-label">AUFNAHMEN</div>' +
          '<h2>Alle Würfe</h2><p class="hinweis">Tippe eine Aufnahme an, um direkt dorthin zu springen.</p>' +
          '<div class="replay-aufnahmen">' + aufnahmenHtml + '</div></div></div>' +
      '</div>' +
    '</section>';
  }

  function verlaufDetail(id) {
    const g = S.daten.verlauf.find(function (x) { return x.id === id; });
    if (!g) return;
    const elo = L.eloBerechnen(S.daten.verlauf);
    function eloHistorie(p) {
      const eintrag = elo.spieler[p.name];
      const h = eintrag ? eintrag.verlauf.find(function (v) { return v.spielId === g.id; }) : null;
      if (!h) return "<td>-</td>";
      return '<td class="elo-zelle"><b>' + h.elo + "</b> " + eloDeltaHtml(h.delta) + "</td>";
    }
    let kopf, zeilen;
    const modus = g.modus;
    const e = g.einstellungen || {};
    const istTeam = modus === "x01-teams";
    if (modus === "x01" || modus === "elimination") {
      kopf = "<tr><th>Spieler</th><th>Legs</th><th>Schnitt</th><th>Bestes</th><th>180</th><th>Checkouts</th><th>Finish</th><th>Elo</th></tr>";
      zeilen = g.spieler.map(function (p) {
        const st = p.stats || {};
        const schnitt = st.darts ? fmtZahl(st.punkte * 3 / st.darts, 1) : "0,0";
        return "<tr><td>" + esc(p.name) + botTag(p.name) + "</td><td>" + (p.legs || 0) + "</td><td>" + schnitt + "</td><td>" + (st.beste || 0) +
          "</td><td>" + (st.genau180 || 0) + "</td><td>" + (st.checkouts || 0) + "</td><td>" + (st.hoechstesFinish || "-") + "</td>" + eloHistorie(p) + "</tr>";
      }).join("");
    } else if (modus === "killer") {
      kopf = "<tr><th>Spieler</th><th>Legs</th><th>Leben</th><th>Schaden</th><th>Elo</th></tr>";
      zeilen = g.spieler.map(function (p) {
        return "<tr><td>" + esc(p.name) + botTag(p.name) + "</td><td>" + (p.legs || 0) + "</td><td>" + (p.leben != null ? p.leben : "-") + "</td><td>" + ((p.stats && p.stats.punkte) || 0) + "</td>" + eloHistorie(p) + "</tr>";
      }).join("");
    } else if (istTeam) {
      kopf = "<tr><th>Team</th><th>Spieler</th><th>Legs</th><th>Punkte</th><th>Elo</th></tr>";
      zeilen = g.spieler.map(function (p) {
        const wert = typeof p.punkte === "number" ? p.punkte : ((p.stats && p.stats.punkte) || 0);
        return "<tr><td>" + teamName(p.team) + "</td><td>" + esc(p.name) + botTag(p.name) + "</td><td>" + (p.legs || 0) + "</td><td>" + wert + "</td><td>-</td></tr>";
      }).join("");
    } else if (modus === "training121") {
      kopf = "<tr><th>Spieler</th><th>Legs</th><th>Bestes</th><th>Elo</th></tr>";
      zeilen = g.spieler.map(function (p) {
        const wert = typeof p.hoechstes === "number" ? p.hoechstes : ((p.stats && p.stats.punkte) || 0);
        return "<tr><td>" + esc(p.name) + botTag(p.name) + "</td><td>" + (p.legs || 0) + "</td><td>" + wert + "</td>" + eloHistorie(p) + "</tr>";
      }).join("");
    } else if (modus === "shanghai" || modus === "bobs27" || modus === "catch40") {
      kopf = "<tr><th>Spieler</th><th>Legs</th><th>Punkte</th><th>Elo</th></tr>";
      zeilen = g.spieler.map(function (p) {
        let wert;
        if (modus === "catch40") wert = typeof p.gesamt === "number" ? p.gesamt : ((p.stats && p.stats.punkte) || 0);
        else wert = typeof p.punkte === "number" ? p.punkte : ((p.stats && p.stats.punkte) || 0);
        return "<tr><td>" + esc(p.name) + botTag(p.name) + "</td><td>" + (p.legs || 0) + "</td><td>" + wert + "</td>" + eloHistorie(p) + "</tr>";
      }).join("");
    } else {
      kopf = "<tr><th>Spieler</th><th>Legs</th><th>" + (modus === "clock" ? "Ziele" : e.variante === "cutthroat" ? "Strafpunkte" : "Punkte") + "</th><th>Elo</th></tr>";
      zeilen = g.spieler.map(function (p) {
        return "<tr><td>" + esc(p.name) + botTag(p.name) + "</td><td>" + (p.legs || 0) + "</td><td>" + ((p.stats && p.stats.punkte) || 0) + "</td>" + eloHistorie(p) + "</tr>";
      }).join("");
    }
    const wechsel = [];
    const ohneElo = g.elo === false;
    const eloChips = istTeam ? "" : '<div class="elo-vorschau">' + g.spieler.map(function (p) {
      const sp = elo.spieler[p.name];
      const h = sp ? sp.verlauf.find(function (v) { return v.spielId === g.id; }) : null;
      const neu = h ? h.elo : (sp ? sp.elo : L.eloStart(p.name));
      if (!ohneElo && sp && h) {
        const pos = sp.verlauf.indexOf(h);
        wechsel.push({ name: p.name, alt: pos > 0 ? sp.verlauf[pos - 1].elo : sp.start, neu: neu });
      }
      return '<span class="elo-v-chip"><span class="elo-v-name">' + esc(p.name) + botTag(p.name) + "</span><b>" + neu + "</b>" + (ohneElo ? eloDeltaHtml(0, true) : eloDeltaHtml(h ? h.delta : 0)) + ligaChipHtml(neu) + "</span>";
    }).join("") + "</div>" +
      (ohneElo
        ? '<p class="hinweis elo-aus-hinweis">Ohne Elo gespielt – die Rangliste bleibt unverändert. Das Spiel zählt aber in Verlauf und Statistik.</p>'
        : ligaWechselListeHtml(wechsel));
    const teamHinweis = '<p class="hinweis elo-aus-hinweis">Team-Spiel: im Verlauf gespeichert, zählt nicht in Spielerstatistik und Rangliste.</p>';
    const hcHinweis = handicapVerlaufText(g);
    modal(
      "<h2>" + esc(L.modusName(g)) + "</h2>" +
      '<p class="hinweis">' + datum(g.beendet) + " · " + (g.sieger ? "Sieger: " + esc(g.sieger) : "Ohne Sieger") +
      (g.turnier ? " · " + esc(g.turnier.name) : "") +
      (g.dartSet && g.dartSet.name ? " · Dart-Set: " + esc(g.dartSet.name) + (g.dartSet.art === "leih" ? " (geliehen)" : "") : "") +
      "</p>" +
      (hcHinweis ? '<p class="hinweis hc-verlauf-hinweis">' + esc(hcHinweis) + "</p>" : "") +
      (istTeam ? teamHinweis : eloChips) +
      '<div class="stat-rahmen" style="margin-top:14px"><table class="statistik"><thead>' + kopf + "</thead><tbody>" + zeilen + "</tbody></table></div>" +
      '<div class="knopfreihe"><button type="button" class="knopf rot" data-aktion="verlauf-loeschen" data-wert="' + esc(g.id) + '">Löschen</button>' +
      '<button type="button" class="knopf" data-aktion="modal-zu">Schließen</button></div>',
      true,
      true
    );
  }

  function eloKarteHtml() {
    const elo = L.eloBerechnen(S.daten.verlauf);
    if (!elo.liste.length) return "";
    const zeilen = elo.liste.map(function (e, i) {
      const letzte = e.verlauf.length ? e.verlauf[e.verlauf.length - 1] : null;
      const liga = L.eloLiga(e.elo);
      const naechsterText = liga.naechste
        ? "Noch " + liga.bis + " bis " + liga.naechste.name
        : "Höchste Liga erreicht";
      const prozent = Math.round(liga.fortschritt * 100);
      return '<div class="elo-zeile ' + (i === 0 ? "top" : "") + '">' +
        '<span class="elo-rang">' + (i + 1) + '</span>' +
        '<span class="elo-name">' +
          '<span class="elo-name-zeile"><strong>' + esc(e.name) + "</strong>" + botTag(e.name) + '</span>' +
          '<small>' + e.spiele + " " + (e.spiele === 1 ? "Spiel" : "Spiele") + " · " + e.siege + " " + (e.siege === 1 ? "Sieg" : "Siege") + (e.hoechstes > e.elo ? " · Höchstwert " + e.hoechstes : "") + '</small>' +
          '<span class="liga-fortschritt liga-' + liga.key + '" title="' + naechsterText + '">' +
            '<span class="liga-balken" role="img" aria-label="' + prozent + ' Prozent bis ' + (liga.naechste ? liga.naechste.name : "oben") + '"><i style="width:' + prozent + '%"></i></span>' +
            '<em>' + naechsterText + '</em>' +
          '</span>' +
        '</span>' +
        '<span class="elo-wert"><span class="elo-wert-zeile"><b>' + e.elo + "</b>" + (letzte ? eloDeltaHtml(letzte.delta) : "") + "</span>" + ligaChipHtml(e.elo) + '</span>' +
      '</div>';
    }).join("");
    const ligaText = L.eloLigen().map(function (l, i) {
      if (l.bis == null) return l.name + " ab " + l.ab;
      if (i === 0) return l.name + " unter " + (l.bis + 1);
      return l.name + " " + l.ab + "–" + l.bis;
    }).join(" · ");
    return '<div class="karte elo-karte">' +
      '<div class="elo-kopf"><div><h2>Elo-Rangliste</h2>' +
        '<p class="hinweis">Wie im Schach: Jeder Mensch startet bei 1200. Ein Sieg gegen Stärkere bringt mehr Punkte, eine Niederlage gegen Schwächere kostet mehr. Neue Spieler haben K = 40, danach K = 32. Bots haben je nach Stärke eine feste Elo: Leicht 900, Mittel 1200, Stark 1500 – sie ändert sich nie.</p></div>' +
        '<span class="elo-symbol" aria-hidden="true">' + ICONS.x01 + '</span></div>' +
      '<div class="elo-liste">' + zeilen + '</div>' +
      '<p class="hinweis elo-hinweis">Die Liga richtet sich nach der Elo-Zahl: Du steigst auf, sobald du die Punktzahl der nächsten Liga erreichst, und steigst ab, wenn du unter deine Liga fällst.</p>' +
      '<p class="hinweis elo-hinweis">Spiele ohne Elo („Elo aus“) zählen nicht für die Rangliste, bleiben aber in Verlauf und Statistik.</p>' +
      '<p class="hinweis liga-uebersicht"><strong>Ligen:</strong> ' + ligaText + '</p>' +
    '</div>';
  }

  function eloVerlaufSvg(daten) {
    const punkte = daten && Array.isArray(daten.punkte) ? daten.punkte : [];
    const n = punkte.length;
    if (n < 2) return "";
    const w = 380, h = 208, ml = 42, mr = 12, mt = 16, mb = 30;
    const werte = punkte.map(function (p) { return Number(p.elo) || 0; });
    let min = Math.min.apply(null, werte);
    let max = Math.max.apply(null, werte);
    if (max - min < 24) {
      const mitte = (max + min) / 2;
      min = mitte - 16;
      max = mitte + 16;
    } else {
      min -= 4;
      max += 4;
    }
    const spanne = max - min;
    const schritt = spanne > 320 ? 100 : spanne > 160 ? 50 : spanne > 80 ? 20 : 10;
    const yMin = Math.floor(min / schritt) * schritt;
    const yMax = Math.ceil(max / schritt) * schritt;
    const plotW = w - ml - mr;
    const plotH = h - mt - mb;
    function xPos(i) { return n <= 1 ? ml + plotW / 2 : ml + (plotW * i) / (n - 1); }
    function yPos(v) { return mt + plotH - (plotH * (v - yMin)) / (yMax - yMin); }
    let svg = '<svg class="elo-verlauf-svg" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Elo-Verlauf von ' + esc(daten.name) + " über " + n + ' Spiele">';
    for (let k = 0; k <= 4; k++) {
      const val = yMin + ((yMax - yMin) * k) / 4;
      const y = yPos(val);
      svg += '<line x1="' + ml + '" y1="' + y.toFixed(1) + '" x2="' + (w - mr) + '" y2="' + y.toFixed(1) + '" class="elo-gitter"' + (k === 0 ? "" : ' stroke-dasharray="3 5"') + '/>';
      svg += '<text x="' + (ml - 7) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" class="elo-achse">' + Math.round(val) + '</text>';
    }
    const labelIdx = n <= 4 ? punkte.map(function (_, i) { return i; }) : [0, Math.floor((n - 1) / 2), n - 1];
    labelIdx.forEach(function (i) {
      const x = xPos(i);
      const punkt = punkte[i];
      const text = punkt.datum ? datumKurz(punkt.datum) : "Spiel " + (daten.allePunkte - n + i + 1);
      svg += '<line x1="' + x.toFixed(1) + '" y1="' + mt + '" x2="' + x.toFixed(1) + '" y2="' + (h - mb) + '" class="elo-gitter" opacity=".32"/>';
      svg += '<text x="' + x.toFixed(1) + '" y="' + (h - 9) + '" text-anchor="' + (i === 0 ? "start" : i === n - 1 ? "end" : "middle") + '" class="elo-achse">' + esc(text || ("Spiel " + (i + 1))) + '</text>';
    });
    svg += '<polyline class="elo-linie" points="' + punkte.map(function (p, i) { return xPos(i).toFixed(1) + "," + yPos(p.elo).toFixed(1); }).join(" ") + '"/>';
    punkte.forEach(function (p, i) {
      const x = xPos(i);
      const y = yPos(p.elo);
      const letzter = i === n - 1;
      const sign = p.delta > 0 ? "+" : p.delta < 0 ? "−" : "±";
      svg += '<circle class="elo-punkt' + (letzter ? " letzter" : "") + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (letzter ? 4.4 : 2.5) + '"><title>' + esc((p.datum ? datum(p.datum) + " · " : "") + "Elo " + p.elo + " (" + sign + Math.abs(p.delta) + ")") + '</title></circle>';
    });
    const lx = xPos(n - 1);
    const ly = yPos(punkte[n - 1].elo);
    const labelY = ly - 10 < mt + 10 ? ly + 16 : ly - 9;
    svg += '<text x="' + (Math.min(w - mr, lx) - 6).toFixed(1) + '" y="' + labelY.toFixed(1) + '" text-anchor="end" class="elo-wert-label">' + punkte[n - 1].elo + '</text>';
    svg += '</svg>';
    return svg;
  }

  function eloVerlaufKarteHtml() {
    const verlauf = S.daten.verlauf || [];
    if (!verlauf.length) return "";
    const elo = L.eloBerechnen(verlauf);
    const spieler = elo.liste.filter(function (e) { return !e.bot && e.verlauf.length > 0; });
    if (!spieler.length) return "";
    const wunsch = S.eloSpieler || aktiverSpielerName();
    const eintrag = spieler.find(function (e) { return e.name === wunsch; }) || spieler[0];
    const daten = L.eloVerlauf(verlauf, eintrag.name, { maxPunkte: 20 });
    const chips = spieler.map(function (e) {
      const an = e.name === eintrag.name;
      return '<button type="button" class="chip ' + (an ? "aktiv" : "") + '" data-aktion="elo-spieler" data-wert="' + esc(e.name) + '" aria-pressed="' + an + '">' + esc(e.name) + '</button>';
    }).join("");
    const delta = daten.delta10;
    const deltaText = (delta > 0 ? "+" : delta < 0 ? "−" : "±") + Math.abs(delta);
    const deltaKlasse = delta > 0 ? "plus" : delta < 0 ? "minus" : "neutral";
    const deltaSub = daten.letzte10 >= 10 ? "10 Spiele" : daten.letzte10 + " von 10 Spielen";
    const liga = L.eloLiga(daten.aktuell);
    const kpis = '<div class="fb-elo-kpis">' +
      '<div><small>Aktuell</small><b>' + daten.aktuell + '</b><span>' + esc(liga.name + " · Start " + daten.start) + '</span></div>' +
      '<div><small>Bester Wert</small><b>' + daten.bester + '</b><span>' + (daten.bester > daten.aktuell ? Math.max(0, daten.bester - daten.aktuell) + " unter Bestwert" : "Aktueller Höchstwert") + '</span></div>' +
      '<div><small>Letzte 10 Spiele</small><b class="fb-elo-delta ' + deltaKlasse + '">' + deltaText + '</b><span>' + esc(deltaSub) + '</span></div>' +
    '</div>';
    const inhalt = daten.anzahl < 2
      ? '<p class="fb-elo-hinweis">' + esc(daten.hinweis || "Erst ein gewertetes Spiel – der Elo-Verlauf erscheint ab dem zweiten Spiel.") + '</p>'
      : '<div class="fb-elo-kurve">' + eloVerlaufSvg(daten) + '</div>' +
        '<p class="legende-klein fb-elo-fuss">' + (daten.allePunkte > 20 ? "Letzte 20 von " + daten.allePunkte + " gewerteten Spielen" : daten.anzahl + (daten.anzahl === 1 ? " gewertetes Spiel" : " gewertete Spiele")) + ' · Start ' + daten.start + ' · ohne Elo zählt nicht</p>';
    return '<h2 class="abschnitt-titel">Elo-Verlauf pro Spieler</h2>' +
      '<div class="karte fb-elo-verlauf">' +
        '<div class="fb-elo-kopf"><div><p class="ueber">Spielerprofil</p><h2>Elo-Verlauf</h2>' +
          '<p class="hinweis">Alle gewerteten Spiele in zeitlicher Reihenfolge – mit aktuellem Wert, Bestwert und Veränderung der letzten 10 Spiele.</p></div>' +
          '<span class="fb-elo-liga">' + ligaChipHtml(daten.aktuell) + '</span></div>' +
        '<div class="chips fb-elo-spieler">' + chips + '</div>' +
        kpis + inhalt +
      '</div>';
  }

  function designKarteHtml() {
    return '<div class="karte design-karte"><h2>Design</h2>' +
      '<p class="hinweis">Ein Design: FlightBull in Schwarz, Weiß und Rot. Ruhige Flächen, große Schrift und ein klares Raster.</p>' +
      '<div class="design-grid">' +
        '<div class="design-wahl aktiv" style="--pv-bg:#08090a;--pv-karte:#101113;--pv-akzent:#e63e4a;--pv-gold:#f4f5f7;--pv-text:#f4f5f7">' +
          '<span class="dw-vorschau"><span class="dw-zeilen"><i></i><i></i><i></i></span><span class="dw-punkt a"></span><span class="dw-punkt b"></span></span>' +
          '<span class="dw-name">FlightBull</span><span class="dw-layout">Technik · Schwarz / Weiß / Rot</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function fmtZahl(v, n) {
    const x = Number(v);
    if (!isFinite(x)) return "–";
    return x.toLocaleString("de-DE", { minimumFractionDigits: n || 0, maximumFractionDigits: n || 0 });
  }

  function fmtProzent(q) {
    const x = Number(q);
    if (!isFinite(x) || x <= 0) return "0 %";
    return (x * 100).toLocaleString("de-DE", { minimumFractionDigits: x < 0.1 ? 1 : 0, maximumFractionDigits: 1 }) + " %";
  }

  function fmtDauer(sek) {
    const s = Math.max(0, Math.round(Number(sek) || 0));
    if (s < 60) return s + " s";
    const m = Math.floor(s / 60);
    return m + ":" + String(s % 60).padStart(2, "0") + " min";
  }

  function wurfbildKarteHtml() {
    const namen = L.wurfbildSpieler(S.daten.verlauf);
    if (!namen.length) {
      return '<div class="karte wb-karte"><div class="wb-kopf"><div><h2>Wurfbild</h2>' +
        '<p class="hinweis">Noch keine Wurfbild-Daten. Schalte vor einem X01- oder Trainingsspiel „Wurfbild-Aufzeichnung“ ein (im Setup oder in den Spiel-Einstellungen). Jeder eingegebene Dart wird dann automatisch mit Zahl und Ring gespeichert – ein zusätzlicher Tipp pro Wurf ist nicht nötig.</p></div></div></div>';
    }
    const name = namen.indexOf(S.heatSpieler) >= 0 ? S.heatSpieler : namen[0];
    const bild = L.wurfbildAuswerten(S.daten.verlauf, name);
    const maxAnteil = bild.segmente.reduce(function (m, x) { return Math.max(m, x.anteil); }, 0) || 1;
    const bySeg = {};
    bild.segmente.forEach(function (x) { bySeg[x.segment] = x; });
    const c = 150, R = 126, rad = Math.PI / 180, s = R / 170;
    function pt(r, a) { return [c + Math.sin(a * rad) * r * s, c - Math.cos(a * rad) * r * s]; }
    function f(n) { return n.toFixed(1); }
    function wedge(r1, r2, a1, a2) {
      const p1 = pt(r1, a1), p2 = pt(r2, a1), p3 = pt(r2, a2), p4 = pt(r1, a2);
      return "M" + f(p1[0]) + " " + f(p1[1]) + " L" + f(p2[0]) + " " + f(p2[1]) +
        " A" + f(r2 * s) + " " + f(r2 * s) + " 0 0 1 " + f(p3[0]) + " " + f(p3[1]) +
        " L" + f(p4[0]) + " " + f(p4[1]) +
        " A" + f(r1 * s) + " " + f(r1 * s) + " 0 0 0 " + f(p1[0]) + " " + f(p1[1]) + " Z";
    }
    function opazitaet(anteil) {
      return anteil > 0 ? 0.55 + 0.45 * Math.min(1, anteil / maxAnteil) : 0.2;
    }
    let svg = '<svg class="wb-svg wb-board-svg" viewBox="0 0 300 300" role="img" aria-label="Dartboard-Wurfbild in offiziellen Boardfarben für ' + esc(name) + '">';
    svg += '<circle cx="' + c + '" cy="' + c + '" r="' + f(R + 5) + '" fill="#0c0d0f" stroke="#34363b" stroke-width="1.5"/>';
    L.SEGMENTE.forEach(function (n, i) {
      const x = bySeg[n] || { anzahl: 0, anteil: 0 };
      const a1 = i * 18 - 9, a2 = i * 18 + 9;
      const dunkel = i % 2 === 0;
      const op = opazitaet(x.anteil);
      const single = dunkel ? "#141518" : "#e9e6df";
      const ringFarbe = dunkel ? "#e1251b" : "#1e7a3c";
      svg += '<g opacity="' + op.toFixed(2) + '">' +
        '<path d="' + wedge(16, 99, a1, a2) + '" fill="' + single + '"/>' +
        '<path d="' + wedge(107, 162, a1, a2) + '" fill="' + single + '"/>' +
        '<path d="' + wedge(99, 107, a1, a2) + '" fill="' + ringFarbe + '"/>' +
        '<path d="' + wedge(162, 170, a1, a2) + '" fill="' + ringFarbe + '"/>' +
        '<title>' + n + ': ' + x.anzahl + ' Treffer (' + fmtProzent(x.anteil) + ')</title></g>';
      const po = pt(185, i * 18);
      svg += '<text x="' + f(po[0]) + '" y="' + f(po[1] + 4) + '" text-anchor="middle" class="wb-ring-zahl">' + n + '</text>';
    });
    for (let i = 0; i < 20; i++) {
      const p1 = pt(16, i * 18 + 9), p2 = pt(170, i * 18 + 9);
      svg += '<line x1="' + f(p1[0]) + '" y1="' + f(p1[1]) + '" x2="' + f(p2[0]) + '" y2="' + f(p2[1]) + '" stroke="#08090a" stroke-width="1" opacity=".55"/>';
    }
    [16, 99, 107, 162, 170].forEach(function (r) {
      svg += '<circle cx="' + c + '" cy="' + c + '" r="' + f(r * s) + '" fill="none" stroke="#08090a" stroke-width="1" opacity=".6"/>';
    });
    const bull = bySeg[25] || { anzahl: 0, anteil: 0 };
    const opB = opazitaet(bull.anteil);
    svg += '<g opacity="' + opB.toFixed(2) + '"><title>Bull: ' + bull.anzahl + ' Treffer (' + fmtProzent(bull.anteil) + ')</title>' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + f(15.9 * s) + '" fill="#1e7a3c"/>' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + f(6.35 * s) + '" fill="#e1251b"/></g>';
    svg += '</svg>';
    const nachAnteil = bild.segmente.filter(function (x) { return x.segment !== 25; });
    const schwach = nachAnteil.slice().sort(function (a, b) { return a.anteil - b.anteil || a.segment - b.segment; }).slice(0, 3);
    const stark = bild.segmente.filter(function (x) { return x.anzahl > 0; }).slice().sort(function (a, b) { return b.anteil - a.anteil || a.segment - b.segment; }).slice(0, 3);
    const liste = bild.segmente.map(function (x) {
      const op = opazitaet(x.anteil);
      return '<div class="wb-zeile" title="' + x.segment + ': ' + x.anzahl + ' Treffer">' +
        '<span class="wb-zeile-nr">' + (x.segment === 25 ? "Bull" : x.segment) + '</span>' +
        '<span class="wb-balken"><i style="width:' + (Math.max(0, Math.min(1, x.anteil / maxAnteil)) * 100).toFixed(1) + '%;opacity:' + (op > 0 ? Math.max(0.4, op) : 0) + '"></i></span>' +
        '<span class="wb-zeile-wert">' + x.anzahl + '×</span>' +
        '<span class="wb-zeile-sdt" title="Single · Doppel · Triple">S ' + (x.single || 0) + ' · D ' + (x.doppel || 0) + ' · T ' + (x.triple || 0) + '</span>' +
        '<span class="wb-zeile-quote">' + (x.anteil > 0 ? fmtProzent(x.anteil) : "0 %") + '</span></div>';
    }).join("");
    return '<div class="karte wb-karte">' +
      '<div class="wb-kopf"><div><h2>Wurfbild</h2><p class="hinweis">Verteilung der getroffenen Segmente und Trefferquote je Zahl aus ' + bild.spiele + ' ' + (bild.spiele === 1 ? "Spiel" : "Spielen") + '. Jede Zeile zeigt zusätzlich die Aufteilung in Single, Doppel und Triple. Schwache Zahlen zeigen, wo du am seltensten triffst.</p></div>' +
        '<span class="wb-gesamt"><b>' + fmtProzent(bild.quote) + '</b><small>Trefferquote · ' + bild.gesamt + ' Darts</small></span></div>' +
      '<div class="chips wb-spieler">' + namen.map(function (n) {
        const an = n === name;
        return '<button type="button" class="chip ' + (an ? "aktiv" : "") + '" data-aktion="heat-spieler" data-wert="' + esc(n) + '" aria-pressed="' + an + '">' + esc(n) + '</button>';
      }).join("") + '</div>' +
      '<div class="wb-layout"><div class="wb-board">' + svg +
        '<div class="wb-legende"><span class="wb-legende-skala"></span>wenig – viel getroffen · <b>Bull ' + (bull.anteil > 0 ? fmtProzent(bull.anteil) : "0 %") + '</b></div></div>' +
        '<div class="wb-seite">' +
          '<div class="wb-fakten">' +
            '<span class="wb-fakt"><b>' + bild.treffer + '</b> Treffer</span>' +
            '<span class="wb-fakt"><b>' + bild.daneben + '</b> daneben</span>' +
            '<span class="wb-fakt"><b>' + bild.ringe[1] + '</b> Single</span>' +
            '<span class="wb-fakt"><b>' + bild.ringe[2] + '</b> Doppel</span>' +
            '<span class="wb-fakt"><b>' + bild.ringe[3] + '</b> Triple</span>' +
          '</div>' +
          '<div class="wb-tipps">' +
            '<p><strong>Schwächste Zahlen:</strong> ' + schwach.map(function (x) { return x.segment + " (" + fmtProzent(x.anteil) + ")"; }).join(" · ") + '</p>' +
            (stark.length ? '<p><strong>Stärkste Zahlen:</strong> ' + stark.map(function (x) { return (x.segment === 25 ? "Bull" : x.segment) + " (" + fmtProzent(x.anteil) + ")"; }).join(" · ") + '</p>' : "") +
          '</div>' +
          '<div class="wb-liste">' + liste + '</div>' +
        '</div></div></div>';
  }

  function legKurveSvg(g) {
    const legs = Array.isArray(g.legVerlauf) ? g.legVerlauf : [];
    const farben = ["#f2f0eb", "#e1251b", "#a3a19b", "#ff8f85", "#d8d5ce", "#7a2a24", "#ffffff", "#77756f"];
    const namen = [];
    legs.forEach(function (lv) { (lv.spieler || []).forEach(function (x) { if (namen.indexOf(x.name) < 0) namen.push(x.name); }); });
    let maxWert = 0;
    legs.forEach(function (lv) { (lv.spieler || []).forEach(function (x) { if (x.average > maxWert) maxWert = x.average; }); });
    if (maxWert <= 0.0001) {
      return '<p class="hinweis leg-kurve-leer">Für dieses Spiel gibt es keine Average-Werte (z. B. feste Trainingsmodi). Die Leg-Liste zeigt Würfe, Checkout-Quote und Dauer.</p>';
    }
    const w = 640, h = 232, ml = 46, mr = 18, mt = 18, mb = 34;
    const n = legs.length;
    const yMax = Math.max(20, Math.ceil(maxWert / 20) * 20);
    const plotW = w - ml - mr, plotH = h - mt - mb;
    function xPos(i) { return n <= 1 ? ml + plotW / 2 : ml + (plotW * i) / (n - 1); }
    function yPos(v) { return mt + plotH - (plotH * Math.max(0, Math.min(yMax, v))) / yMax; }
    let svg = '<svg class="leg-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Average-Verlauf über die Legs">';
    for (let k = 0; k <= 4; k++) {
      const val = (yMax / 4) * k;
      const y = yPos(val);
      svg += '<line x1="' + ml + '" y1="' + y.toFixed(1) + '" x2="' + (w - mr) + '" y2="' + y.toFixed(1) + '" style="stroke:var(--linie)" stroke-width="1" stroke-dasharray="' + (k === 0 ? "0" : "3 5") + '"/>';
      svg += '<text x="' + (ml - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" class="leg-achse">' + Math.round(val) + '</text>';
    }
    legs.forEach(function (lv, i) {
      const x = xPos(i);
      svg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" class="leg-achse">L' + (lv.leg || (i + 1)) + '</text>';
      svg += '<line x1="' + x.toFixed(1) + '" y1="' + mt + '" x2="' + x.toFixed(1) + '" y2="' + (h - mb) + '" style="stroke:var(--linie)" stroke-width="1" opacity=".35"/>';
    });
    namen.forEach(function (name, ni) {
      const farbe = farben[ni % farben.length];
      const punkte = [];
      legs.forEach(function (lv, i) {
        const eintrag = (lv.spieler || []).find(function (x) { return x.name === name; });
        if (!eintrag) return;
        punkte.push({ x: xPos(i), y: yPos(eintrag.average || 0), wert: eintrag.average || 0, leg: lv.leg || (i + 1) });
      });
      if (!punkte.length) return;
      svg += '<polyline fill="none" style="stroke:' + farbe + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" points="' + punkte.map(function (q) { return q.x.toFixed(1) + "," + q.y.toFixed(1); }).join(" ") + '"/>';
      punkte.forEach(function (q) {
        svg += '<circle cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) + '" r="4.2" style="fill:' + farbe + ';stroke:var(--karte)" stroke-width="1.6"><title>' + esc(name) + " · Leg " + q.leg + ": Ø " + fmtZahl(q.wert, 1) + '</title></circle>';
      });
    });
    svg += '</svg>';
    const legende = namen.map(function (name, ni) {
      return '<span class="leg-legende-eintrag"><i style="background:' + farben[ni % farben.length] + '"></i>' + esc(name) + botTag(name) + '</span>';
    }).join("");
    return '<div class="leg-legende">' + legende + '</div>' + svg;
  }

  function legKarteHtml() {
    const matches = S.daten.verlauf.filter(function (g) { return Array.isArray(g.legVerlauf) && g.legVerlauf.length; });
    if (!matches.length) {
      return '<div class="karte leg-karte"><h2>Leg-Verlauf</h2><p class="hinweis">Noch keine Leg-Daten. Bei neuen Spielen wird jedes Leg mit Würfen, Average, Checkout-Quote und Dauer gespeichert – hier siehst du dann Liste und Kurve, ob du am Ende eines Matches nachlässt.</p></div>';
    }
    const g = matches.find(function (x) { return x.id === S.legMatch; }) || matches[0];
    const legN = g.legVerlauf.length;
    const chips = matches.slice(0, 12).map(function (m) {
      const an = m.id === g.id;
      return '<button type="button" class="chip ' + (an ? "aktiv" : "") + '" data-aktion="leg-match" data-wert="' + esc(m.id) + '" aria-pressed="' + an + '">' + esc(L.modusName(m)) + " · " + esc(datum(m.beendet)) + '</button>';
    }).join("");
    const zeilen = g.legVerlauf.map(function (lv, i) {
      const spielerHtml = (lv.spieler || []).map(function (x) {
        const avg = L.istFesterModus(g.modus) ? "–" : fmtZahl(x.average || 0, 1);
        const quote = !x.checkoutVersuche ? "–" : Math.round((x.checkouts / x.checkoutVersuche) * 100) + " % (" + x.checkouts + "/" + x.checkoutVersuche + ")";
        return '<div class="leg-spieler-zeile"><span class="leg-spieler-name">' + esc(x.name) + botTag(x.name) + '</span>' +
          '<span class="leg-wert"><small>Würfe</small>' + (x.aufnahmen || 0) + " Aufn. · " + (x.darts || 0) + ' Darts</span>' +
          '<span class="leg-wert"><small>Average</small>' + avg + '</span>' +
          '<span class="leg-wert"><small>Checkout-Quote</small>' + quote + '</span></div>';
      }).join("");
      return '<div class="leg-eintrag"><div class="leg-eintrag-kopf"><strong>Leg ' + (lv.leg || (i + 1)) + '</strong>' +
        '<span>Sieger: ' + esc(lv.gewinner || "–") + '</span>' +
        '<span class="leg-dauer">' + fmtDauer(lv.dauer) + '</span></div>' + spielerHtml + '</div>';
    }).join("");
    return '<div class="karte leg-karte"><div class="wb-kopf"><div><h2>Leg-Verlauf</h2><p class="hinweis">Average, Würfe, Checkout-Quote und Dauer je Leg. Die Kurve zeigt, ob du über ein Match stärker oder schwächer wirst.</p></div>' +
      '<span class="wb-gesamt"><b>' + legN + " " + (legN === 1 ? "Leg" : "Legs") + '</b><small>' + esc(L.modusName(g)) + ' · ' + esc(datum(g.beendet)) + '</small></span></div>' +
      '<div class="chips leg-spiele">' + chips + '</div>' +
      '<div class="leg-kurve">' + legKurveSvg(g) + '</div>' +
      '<div class="leg-liste">' + zeilen + '</div>' +
      (matches.length > 12 ? '<p class="hinweis">Es werden die letzten 12 Spiele mit Leg-Verlauf angezeigt.</p>' : "") +
    '</div>';
  }

  function erweiterteStatistikHtml() {
    const verlauf = S.daten.verlauf || [];
    if (!verlauf.length) return "";
    const f = S.statFilter || (S.statFilter = { spieler: "", dartSet: "", modus: "", zeitraum: "gesamt", gegner: "" });
    const namen = [];
    verlauf.forEach(function (g) { (g.spieler || []).forEach(function (p) { if (namen.indexOf(p.name) < 0) namen.push(p.name); }); });
    namen.sort(function (a, b) { return a.localeCompare(b, "de"); });
    if (!f.spieler || namen.indexOf(f.spieler) < 0) {
      const eigener = (S.daten.namen || []).find(function (n) { return namen.indexOf(n) >= 0; });
      const mensch = namen.find(function (n) { return !L.istBotName(n); });
      f.spieler = eigener || mensch || namen[0] || "";
    }
    const modi = [];
    verlauf.forEach(function (g) { if (g.modus && modi.indexOf(g.modus) < 0) modi.push(g.modus); });
    if (f.modus && modi.indexOf(f.modus) < 0) f.modus = "";
    const sets = [];
    verlauf.forEach(function (g) { if (g.dartSet && g.dartSet.name && sets.indexOf(g.dartSet.name) < 0) sets.push(g.dartSet.name); });
    if (f.dartSet && f.dartSet !== "__ohne" && sets.indexOf(f.dartSet) < 0) f.dartSet = "";
    const gegner = namen.filter(function (n) { return n !== f.spieler; });
    if (f.gegner && gegner.indexOf(f.gegner) < 0) f.gegner = "";
    const zeitraeume = [["gesamt", "Gesamt"], ["gestern", "Gestern"], ["woche", "Diese Woche"], ["monat", "Dieser Monat"]];
    if (!zeitraeume.some(function (z) { return z[0] === f.zeitraum; })) f.zeitraum = "gesamt";
    const st = L.erweiterteStatistik(verlauf, {
      spieler: f.spieler, dartSet: f.dartSet, modus: f.modus, zeitraum: f.zeitraum, gegner: f.gegner
    });
    function opts(liste, wert, leer) {
      return '<option value="">' + esc(leer) + '</option>' + liste.map(function (x) {
        const w = Array.isArray(x) ? x[0] : x.wert;
        const t = Array.isArray(x) ? x[1] : x.text;
        return '<option value="' + esc(w) + '"' + (wert === w ? " selected" : "") + '>' + esc(t) + '</option>';
      }).join("");
    }
    const modusOpt = modi.map(function (m) { return { wert: m, text: (L.MODUS_NAME && L.MODUS_NAME[m]) || m }; });
    const setOpt = sets.map(function (n) { return { wert: n, text: n }; });
    setOpt.push({ wert: "__ohne", text: "Ohne Dart-Set" });
    const gegnerOpt = gegner.map(function (n) { return { wert: n, text: n }; });
    const filterHtml = '<div class="karte stat-filter">' +
      '<div class="stat-filter-kopf"><div><span class="fb-label">Filter</span><h2>Erweiterte Statistik</h2></div>' +
        '<span class="stat-filter-spieler">' + esc(f.spieler) + botTag(f.spieler) + '</span></div>' +
      '<div class="filter-raster stat-filter-raster">' +
        '<label class="filter-feld"><span>Spieler</span><select id="statSpieler" class="eingabe">' + opts(namen.map(function (n) { return { wert: n, text: n }; }), f.spieler, "") + '</select></label>' +
        '<label class="filter-feld"><span>Dart-Set</span><select id="statDartSet" class="eingabe">' + opts(setOpt, f.dartSet, "Alle Dart-Sets") + '</select></label>' +
        '<label class="filter-feld"><span>Modus</span><select id="statModus" class="eingabe">' + opts(modusOpt, f.modus, "Alle Modi") + '</select></label>' +
        '<label class="filter-feld"><span>Zeitraum</span><select id="statZeitraum" class="eingabe">' +
          zeitraeume.map(function (z) { return '<option value="' + z[0] + '"' + (f.zeitraum === z[0] ? " selected" : "") + '>' + z[1] + '</option>'; }).join("") + '</select></label>' +
        '<label class="filter-feld"><span>Gegner</span><select id="statGegner" class="eingabe">' + opts(gegnerOpt, f.gegner, "Alle Gegner") + '</select></label>' +
      '</div>' +
      '<p class="legende-klein">' + st.spiele + " " + (st.spiele === 1 ? "Spiel" : "Spiele") + " im Filter · Vergleich gegen " + esc(f.spieler || "alle Spieler") + " · Zeitraum: " + esc((zeitraeume.find(function (z) { return z[0] === f.zeitraum; }) || ["", "Gesamt"])[1]) + '</p>' +
    '</div>';
    function wertText(v, n, einheit) {
      if (v == null || !isFinite(Number(v))) return "–";
      return fmtZahl(v, n) + (einheit ? " " + einheit : "");
    }
    function kpi(titel, wert, klein) {
      return '<div class="stat-kpi-karte"><small>' + esc(titel) + '</small><b>' + wert + '</b>' + (klein ? '<span>' + klein + '</span>' : "") + '</div>';
    }
    const ueber = st.uebersicht || {};
    function ueberKarte(titel, key) {
      const u = ueber[key] || {};
      return '<div class="stat-ueber-karte"><span class="fb-label">' + esc(titel) + '</span>' +
        '<div class="stat-ueber-zahlen">' +
          '<div><small>Spiele</small><b>' + (u.spiele || 0) + '</b></div>' +
          '<div><small>Siege</small><b>' + (u.siege || 0) + '</b></div>' +
          '<div><small>Ø</small><b>' + wertText(u.average, 1) + '</b></div>' +
          '<div><small>Checkout</small><b>' + (u.checkoutQuote == null ? "–" : fmtZahl(u.checkoutQuote, 1) + " %") + '</b></div>' +
        '</div></div>';
    }
    const uebersichtHtml = '<div class="stat-uebersicht">' +
      ueberKarte("Gestern", "gestern") + ueberKarte("Diese Woche", "woche") + ueberKarte("Dieser Monat", "monat") + '</div>';
    if (!st.verfuegbar) {
      return '<h2 class="abschnitt-titel">Erweitert</h2>' + filterHtml + uebersichtHtml +
        '<div class="karte"><p class="hinweis">Für diesen Filter gibt es noch keine Spiele. Wähle einen anderen Spieler, Modus oder Zeitraum.</p></div>';
    }
    const v = st.vergleich || {};
    const delta = v.delta;
    const deltaHtml = delta == null ? "–" : '<span class="' + (delta > 0 ? "plus" : delta < 0 ? "minus" : "neutral") + '">' + (delta > 0 ? "+" : "") + fmtZahl(delta, 1) + (v.prozent != null ? " (" + (v.prozent > 0 ? "+" : "") + fmtZahl(v.prozent, 1) + " %)" : "") + '</span>';
    const t5 = st.tendenz.letzte5 || {};
    const t20 = st.tendenz.letzte20 || {};
    function tendenzWert(t) {
      if (!t.spiele || t.average == null) return "–";
      const d = t.delta;
      return fmtZahl(t.average, 1) + ' <small class="' + (d == null ? "" : d > 0 ? "plus" : d < 0 ? "minus" : "neutral") + '">' + (d == null ? "" : "(" + (d > 0 ? "+" : "") + fmtZahl(d, 1) + ")") + '</small>';
    }
    const kpis = '<div class="stat-kpis">' +
      kpi("3-Dart-Average", wertText(st.average, 1), st.darts + " Darts") +
      kpi("First-9-Average", wertText(st.first9, 1), st.first9 == null ? "braucht Wurf-Log" : "erste 9 Darts je Leg") +
      kpi("Checkout-Quote", st.checkoutQuote == null ? "–" : fmtZahl(st.checkoutQuote, 1) + " %", st.checkouts + " / " + st.checkoutVersuche + " Checkouts") +
      kpi("180er", String(st.genau180), st.ueber140 + "× 140 oder mehr") +
      kpi("140+", String(st.ueber140), "Aufnahmen mit 140 bis 180") +
      kpi("Bester Leg", st.besterLeg ? "Ø " + fmtZahl(st.besterLeg.average, 1) : "–", st.besterLeg ? st.besterLeg.darts + " Darts · Leg " + st.besterLeg.leg : (st.detailliert ? "–" : "braucht Wurf-Log")) +
      kpi("Beste Aufnahme", String(st.beste3Darts || 0), "höchste 3-Dart-Aufnahme") +
      kpi("Darts pro Leg", wertText(st.dartsProLeg, 1), st.detailliert ? "Durchschnitt je Leg" : "aus Leg-Verlauf") +
      kpi("Bust-Rate", st.bustRate == null ? "–" : fmtZahl(st.bustRate, 1) + " %", st.busts == null ? "braucht Wurf-Log" : st.busts + " Busts / " + st.aufnahmen + " Aufnahmen") +
      kpi("Spiele / Siege", st.spiele + " / " + st.siege, st.legs + " Legs gewonnen") +
    '</div>';
    const vergleichHtml = '<div class="karte stat-vergleich">' +
      '<h2>Vergleich &amp; Tendenz</h2>' +
      '<div class="stat-vergleich-grid">' +
        '<div><small>Schnitt im Filter</small><b>' + wertText(st.average, 1) + '</b></div>' +
        '<div><small>Eigener Durchschnitt</small><b>' + wertText(v.eigenerAverage, 1) + '</b><span>alle Spiele ohne Filter</span></div>' +
        '<div><small>Abweichung</small><b>' + deltaHtml + '</b></div>' +
      '</div>' +
      '<div class="stat-tendenz">' +
        '<div><small>Letzte 5 Spiele</small><b>' + tendenzWert(t5) + '</b><span>' + (t5.spiele ? t5.spiele + " gewertete Spiele" : "noch keine Spiele") + '</span></div>' +
        '<div><small>Letzte 20 Spiele</small><b>' + tendenzWert(t20) + '</b><span>' + (t20.spiele ? t20.spiele + " gewertete Spiele" : "noch keine Spiele") + '</span></div>' +
      '</div>' +
    '</div>';
    const doppelRows = (st.doppelProZiel || []).map(function (d) {
      const q = d.quote == null ? 0 : Math.max(0, Math.min(100, d.quote));
      return '<div class="doppel-zeile"><span class="doppel-ziel">' + esc(d.label) + '</span>' +
        '<span class="doppel-balken"><i style="width:' + q.toFixed(1) + '%"></i></span>' +
        '<span class="doppel-zahl">' + (d.quote == null ? "–" : fmtZahl(d.quote, 1) + " %") + '<small>' + d.treffer + " / " + d.versuche + '</small></span></div>';
    }).join("");
    const doppelHtml = '<div class="karte stat-doppel"><h2>Doppel-Quote pro Doppel</h2>' +
      '<p class="hinweis">Treffer auf das Ziel-Doppel bei geradem Rest von 2 bis 50 (inklusive D-Bull).</p>' +
      (doppelRows ? '<div class="doppel-liste">' + doppelRows + '</div>' : '<p class="hinweis">Noch keine Checkout-Darts auf ein Doppel im Filter. Dafür braucht es Spiele mit gespeicherten Würfen und Double-Out.</p>') +
    '</div>';
    const zahlenRows = (st.zahlen || []).map(function (z) {
      const q = z.quote == null ? 0 : Math.max(0, Math.min(100, z.quote));
      return '<div class="zahl-zeile"><span class="zahl-name">' + esc(z.label) + '</span>' +
        '<span class="zahl-balken"><i style="width:' + q.toFixed(1) + '%"></i></span>' +
        '<span class="zahl-wert">' + (z.quote == null ? "–" : fmtZahl(z.quote, 1) + " %") + '<small>' + z.treffer + '×</small></span></div>';
    }).join("");
    const zahlenHtml = '<div class="karte stat-zahlen"><h2>Trefferquote pro Zahl</h2>' +
      '<p class="hinweis">Anteil aller Darts, die auf der Zahl landen (Single, Doppel oder Triple; bei Bull zählt der äußere und innere Bull). Miss zählt nicht als Treffer.</p>' +
      '<div class="zahlen-raster">' + zahlenRows + '</div></div>';
    const setHtml = st.proDartSet && st.proDartSet.length
      ? '<div class="karte stat-sets"><h2>Pro Dart-Set</h2><div class="stat-set-liste">' + st.proDartSet.map(function (s) {
          return '<div class="stat-set-karte"><strong>' + esc(s.name) + '</strong><span class="legende-klein">' + s.spiele + " Spiele · " + (s.art === "leih" ? "Geliehen" : s.art === "eigen" ? "Eigene Darts" : "Dart-Set") + '</span>' +
            '<div class="stat-set-zahlen"><span><small>Ø</small><b>' + wertText(s.average, 1) + '</b></span><span><small>First-9-Average</small><b>' + wertText(s.first9, 1) + '</b></span><span><small>Checkout</small><b>' + (s.checkoutQuote == null ? "–" : fmtZahl(s.checkoutQuote, 1) + " %") + '</b></span><span><small>180</small><b>' + s.genau180 + '</b></span><span><small>140+</small><b>' + s.ueber140 + '</b></span></div></div>';
        }).join("") + '</div></div>'
      : "";
    const spieleListe = (st.spieleListe || []).slice(0, 6);
    const spieleHtml = spieleListe.length
      ? '<div class="karte stat-spiele"><h2>Spiele im Filter</h2><div class="stat-spiel-liste">' + spieleListe.map(function (g) {
          return '<div class="stat-spiel-zeile"><span>' + esc(datum(g.datum)) + '</span><strong>' + esc(g.modusName) + '</strong><span>' + esc((g.gegner || []).join(", ") || "–") + '</span><span>' + (g.sieger ? (g.sieg ? "Sieg" : "Niederlage") : "–") + '</span><b>' + wertText(g.average, 1) + '</b></div>';
        }).join("") + '</div>' + (st.spieleListe.length > 6 ? '<p class="legende-klein">' + (st.spieleListe.length - 6) + ' weitere Spiele im Filter.</p>' : "") + '</div>'
      : "";
    return '<h2 class="abschnitt-titel">Erweitert</h2>' + filterHtml + uebersichtHtml +
      (st.detailliert ? "" : '<p class="hinweis stat-log-hinweis">Einige Werte (First-9-Average, Bust-Rate, Doppel- und Zahlentreffer) brauchen gespeicherte Würfe. Spiele ab Version 2.0 speichern jeden Wurf automatisch – ältere Spiele liefern die Basiswerte.</p>') +
      kpis + vergleichHtml + doppelHtml + zahlenHtml + setHtml + spieleHtml;
  }

  function statistikTopHtml(verlauf) {
    if (!verlauf || !verlauf.length) return "";
    const namen = [];
    verlauf.forEach(function (g) { (g.spieler || []).forEach(function (p) { if (p.name && namen.indexOf(p.name) < 0) namen.push(p.name); }); });
    if (!namen.length) return "";
    const wunsch = aktiverSpielerName();
    const spieler = namen.indexOf(wunsch) >= 0 ? wunsch : (namen.find(function (n) { return !L.istBotName(n); }) || namen[0]);
    const basis = { spieler: spieler, dartSet: "", modus: "", zeitraum: "gesamt", gegner: "" };
    const st = L.erweiterteStatistik(verlauf, basis);
    if (!st || !st.verfuegbar) return "";
    const zaehler = {};
    verlauf.forEach(function (g) {
      const namenImSpiel = (g.spieler || []).map(function (p) { return p.name; });
      if (namenImSpiel.indexOf(spieler) < 0) return;
      namenImSpiel.forEach(function (n) { if (n && n !== spieler) zaehler[n] = (zaehler[n] || 0) + 1; });
    });
    const gegner = Object.keys(zaehler).sort(function (a, b) { return zaehler[b] - zaehler[a]; })[0];
    const stG = gegner ? L.erweiterteStatistik(verlauf, Object.assign({}, basis, { spieler: gegner })) : null;
    const gOk = !!(stG && stG.verfuegbar);
    function zahl(v, n) {
      if (v == null || !isFinite(Number(v))) return "–";
      return fmtZahl(v, n);
    }
    function kachel(label, html, klein, gegen) {
      return '<div class="fb-stat-kachel"><small>' + label + '</small>' +
        '<div class="fb-stat-wert">' + html + '</div>' +
        '<span class="fb-stat-sub">' + (klein || "") + '</span>' +
        (gegen ? '<span class="fb-stat-gegen">' + gegen + '</span>' : "") + '</div>';
    }
    function gegen(v, n, einheit) {
      if (!gOk || v == null || !isFinite(Number(v))) return "";
      return "vs. " + esc(gegner) + " " + fmtZahl(v, n) + (einheit || "");
    }
    return '<div class="fb-stat-top">' +
      kachel("3-Dart-Average", zahl(st.average, 1), esc(spieler) + " · " + st.darts + " Darts", gegen(stG && stG.average, 1)) +
      kachel("First-9-Average", zahl(st.first9, 1), "erste 9 Darts je Leg", gegen(stG && stG.first9, 1)) +
      kachel("Doppel-Quote", st.checkoutQuote == null ? "–" : zahl(st.checkoutQuote, 1) + '<span class="fb-stat-einheit">%</span>', st.checkouts + " / " + st.checkoutVersuche + " Checkouts", gegen(stG && stG.checkoutQuote, 1, " %")) +
      kachel("Beste Aufnahme", String(st.beste3Darts || 0), "höchste 3-Dart-Aufnahme", gOk ? "vs. " + esc(gegner) + " " + (stG.beste3Darts || 0) : "") +
    '</div>';
  }

  function duGegenLittlerHtml() {
    const v = L.duGegenLittler(S.daten.verlauf || [], aktiverSpielerName());
    const av = L.botAvatar(v.gegner) || "avatars/luke-littler.svg";
    const zeilen = v.werte.map(function (w) {
      const n = w.key === "rate180" ? 2 : (w.key === "beste" ? 0 : 1);
      function wt(x) { return x == null || !isFinite(Number(x)) ? "–" : fmtZahl(x, n) + (w.einheit || ""); }
      return '<div class="fb-dgl-zeile"><span class="fb-dgl-label">' + esc(w.label) + '</span>' +
        '<span class="fb-dgl-wert du' + (w.besser === true ? " besser" : "") + '"><small>Du</small><b>' + wt(w.du) + '</b></span>' +
        '<span class="fb-dgl-wert"><small>' + esc(v.gegner) + '</small><b>' + wt(w.littler) + '</b></span></div>';
    }).join("");
    return '<div class="karte fb-dgl-karte"><div class="fb-dgl-kopf"><img class="fb-dgl-av" src="' + esc(av) + '" alt="">' +
      '<div><span class="fb-label">DU GEGEN LITTLER</span><h2>' + esc(v.spieler || "Du") + ' gegen ' + esc(v.gegner) + '</h2>' +
      '<p class="hinweis">Dein Average, deine Checkout-Quote und deine 180er pro Leg im direkten Vergleich mit dem Profi-Bot.' + (v.verfuegbar ? "" : " Noch keine Spiele für " + esc(v.spieler || "dich") + " im Verlauf.") + '</p></div></div>' +
      '<div class="fb-dgl-liste">' + zeilen + '</div>' +
      '<p class="legende-klein">' + esc(v.hinweis) + '</p></div>';
  }

  function statProTeaserHtml() {
    return '<div class="karte fb-pro-teaser"><div class="fb-pro-teaser-kopf"><span class="fb-pro-schild">PRO</span><div><span class="fb-label">FLIGHTBULL PRO</span><h2>Mehr aus deinen Würfen holen</h2></div></div>' +
      '<ul class="fb-pro-teaser-liste"><li>Wurfbild-Heatmap mit Single-, Doppel- und Triple-Anteil je Zahl</li><li>Checkout-Quote, Trends, Average-Verlauf und „Du gegen Littler“</li><li>Leg-Verlauf, Elo-Kurve, Formkurve und Head-to-Head</li><li>Export als PDF und CSV</li></ul>' +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="pro-oeffnen" data-wert="statistik">Pro ansehen</button><button type="button" class="knopf leise" data-aktion="pro-zum-spiel">Zum Spiel</button></div></div>';
  }

  function exportKarteHtml() {
    const spieler = (S.statFilter && S.statFilter.spieler) || aktiverSpielerName();
    const info = S.exportInfo;
    return '<div class="karte fb-export-karte"><span class="fb-label">EXPORT</span><h2>Statistik als Datei</h2>' +
      '<p class="hinweis">Alle Spiele aus deinem Verlauf für ' + esc(spieler) + ' als PDF oder CSV. In der Handy-App landet die Datei direkt auf dem Gerät, im Browser im Downloads-Ordner.</p>' +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="export-pdf">PDF exportieren</button><button type="button" class="knopf" data-aktion="export-csv">CSV exportieren</button></div>' +
      (info ? '<p class="fb-export-status" role="status">' + esc(info.text) + '</p>' : "") + '</div>';
  }

  function dateiSpeichern(name, inhalt, mime) {
    let bruecke = null;
    try { bruecke = window.FlightBullAndroid || null; } catch (e) { bruecke = null; }
    if (bruecke && typeof bruecke.backupSpeichern === "function") {
      let ergebnis = null;
      try { ergebnis = JSON.parse(String(bruecke.backupSpeichern(name, inhalt) || "{}")); } catch (e) { ergebnis = null; }
      if (ergebnis && ergebnis.ok) return { ok: true, text: name + " gespeichert" + (ergebnis.pfad ? ": " + ergebnis.pfad : ".") };
      return { ok: false, text: "Die App konnte " + name + " nicht speichern" + (ergebnis && ergebnis.fehler ? ": " + ergebnis.fehler : ".") };
    }
    try {
      const blob = new Blob([inhalt], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
      return { ok: true, text: name + " gespeichert im Downloads-Ordner." };
    } catch (e) {
      return { ok: false, text: name + " konnte nicht gespeichert werden." };
    }
  }

  function exportDatei(art) {
    const spieler = (S.statFilter && S.statFilter.spieler) || aktiverSpielerName();
    const name = "flightbull-statistik-" + L.tagDatum(new Date()) + "." + art;
    const inhalt = art === "pdf" ? L.exportPdf(S.daten.verlauf || [], { spieler: spieler }) : L.exportCsv(S.daten.verlauf || [], { spieler: spieler });
    const r = dateiSpeichern(name, inhalt, art === "pdf" ? "application/pdf" : "text/csv;charset=utf-8");
    S.exportInfo = { art: art, ok: r.ok, text: r.text };
    render();
    toast(r.text);
  }

  function statistikHtml() {
    const liste = L.statistik(S.daten.verlauf);
    if (!liste.length) {
      return '<section><div class="hero"><p class="ueber">Statistik</p><h1>Noch keine Zahlen</h1>' +
        '<p class="unter">Nach dem ersten Spiel stehen hier Elo, Siege, Schnitt und Finishes.</p></div>' +
        '<div class="leer-karte">Die Statistik wächst mit jedem Spiel. Wurfbild und Leg-Verlauf erscheinen hier automatisch, sobald du die passenden Spiele gespielt hast.</div>' +
        '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="pro-zum-spiel">Zum Spiel</button><button type="button" class="knopf leise" data-aktion="pro-oeffnen" data-wert="statistik">Was Pro bringt</button></div></section>';
    }
    const verlauf = S.daten.verlauf || [];
    const pro = proAktiv();
    const zeilen = liste.map(function (s, i) {
      return "<tr><td class=\"platz\">" + (i + 1) + "</td><td>" + esc(s.name) + botTag(s.name) + "</td><td>" + s.spiele + "</td><td>" + s.siege +
        "</td><td>" + fmtZahl(s.schnitt, 1) + "</td><td>" + s.x01.beste + "</td><td>" + s.x01.genau180 +
        "</td><td>" + s.x01.checkouts + "</td><td>" + (s.x01.hoechstesFinish || "-") + "</td></tr>";
    }).join("");
    const proBlock = pro
      ? duGegenLittlerHtml() + wurfbildKarteHtml() + erweiterteStatistikHtml() + legKarteHtml() + eloVerlaufKarteHtml() + formkurveKarteHtml() + h2hKarteHtml() + exportKarteHtml()
      : statProTeaserHtml();
    return '<section class="fb-stat"><div class="hero fb-stat-hero"><p class="ueber">Statistik</p><h1>Wer steht oben?</h1>' +
      '<p class="unter">Elo wie im Schach und alle Zahlen aus dem Verlauf. Der Schnitt und die Finishes zählen nur bei 301 und 501.</p>' +
      '<p class="hero-meta">' + verlauf.length + (verlauf.length === 1 ? " Spiel" : " Spiele") + ' im Verlauf' + (pro ? " · Pro aktiv" : "") + '</p></div>' +
      statistikTopHtml(verlauf) +
      proBlock +
      eloKarteHtml() +
      '<h2 class="abschnitt-titel">Wurf-Statistik</h2>' +
      '<div class="stat-rahmen"><table class="statistik"><thead><tr><th>#</th><th>Spieler</th><th>Spiele</th><th>Siege</th><th>Schnitt</th><th>Bestes</th><th>180</th><th>Checkouts</th><th>Finish</th></tr></thead><tbody>' +
      zeilen + "</tbody></table></div>" +
      wrappedKarteHtml() +
      dartSetStatistikHtml() +
      rekordeKarteHtml() +
      "</section>";
  }

  /* ---------- Runde 2.6: Zuschauer, Ton, Backup, Head-to-Head, Trainingsplan ---------- */

  function zuschauerLink() {
    if (S.info && S.info.zuschauer_url) return String(S.info.zuschauer_url);
    if (S.info && S.info.handy_url) return String(S.info.handy_url).replace(/\/+$/, "") + "/zuschauer";
    if (!LOKAL && S.api && typeof location !== "undefined" && /^https?:$/.test(location.protocol)) return location.origin + "/zuschauer";
    return "";
  }

  async function zuschauerKopieren() {
    const link = zuschauerLink();
    if (!link) { toast("Zuschauer-Link braucht den FlightBull-Server auf dem PC (Port 3012)."); return; }
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(link); ok = true; }
    } catch (e) { ok = false; }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = link;
        ta.style.position = "fixed";
        ta.style.left = "-1000px";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      } catch (e2) { ok = false; }
    }
    toast(ok ? "Zuschauer-Link kopiert: " + link : "Zuschauer-Link: " + link);
  }

  function zuschauerKarteHtml() {
    const link = zuschauerLink();
    if (!link) {
      return '<div class="karte fb-zuschauer-karte"><h2>Zuschauer-Anzeige</h2>' +
        '<p class="hinweis">Für TV oder Laptop braucht die App den FlightBull-Server auf dem PC (Port 3012). Dort erscheint hier ein Link mit QR-Code – die Anzeige läuft im gleichen WLAN auch ohne Internet.</p></div>';
    }
    const qr = L.qrSvg(link);
    return '<div class="karte fb-zuschauer-karte"><div class="fb-zuschauer-kopf"><div>' +
        '<span class="fb-label">TV / LAPTOP</span><h2>Zuschauer-Anzeige</h2>' +
        '<p class="hinweis">Zeigt das laufende Spiel live auf TV oder Laptop – nur Anzeige, keine Eingabe. Beide Geräte müssen im gleichen WLAN sein. Klappt auch ohne Internet.</p></div>' +
        '<div class="fb-qr-box" aria-label="QR-Code zum Zuschauer-Link">' + qr + '</div></div>' +
      '<div class="fb-link-box"><code id="zuschauerLink">' + esc(link) + '</code></div>' +
      '<div class="knopfreihe" style="margin-top:10px"><button type="button" class="knopf" data-aktion="zuschauer-kopieren">Link kopieren</button></div>' +
      '<p class="legende-klein">Im laufenden Spiel auch über das Zahnrad → Zuschauer-Anzeige.</p></div>';
  }

  function tonKarteHtml() {
    const an = !!(S.daten && S.daten.einstellungen && S.daten.einstellungen.ton);
    return '<div class="karte fb-optionen-karte"><h2>Ton</h2>' +
      '<div class="fb-option"><div class="fb-option-text"><strong>Ton bei 180 und bestem Leg</strong>' +
        '<small>' + (an ? "An – bei einer 180 und einem neuen besten Leg ertönt ein kurzer Ton." : "Aus – standardmäßig still. Einschalten für einen kurzen Ton bei 180 und neuem besten Leg.") + '</small></div>' +
        schalterHtml(an, "ton-toggle", { label: "Ton bei 180 und bestem Leg" }) + '</div></div>';
  }

  function backupKarteHtml() {
    return '<div class="karte fb-backup-karte"><h2>Backup</h2>' +
      '<p class="hinweis">Alle Daten als Datei sichern und auf einem anderen Gerät wieder einlesen: Spieler, Spiele, Statistiken, Fortschritt, Einstellungen und laufendes Spiel.</p>' +
      '<div class="knopfreihe" style="margin-top:12px">' +
        '<button type="button" class="knopf gold" data-aktion="backup-export">Backup exportieren</button>' +
        '<button type="button" class="knopf" data-aktion="backup-import">Backup importieren</button>' +
      '</div></div>';
  }

  function backupExportModal() {
    const bak = L.backupBauen(S.daten);
    const text = JSON.stringify(bak, null, 2);
    modal(
      '<p class="ueber">Backup</p><h2>Alle Daten exportieren</h2>' +
      '<p class="hinweis">Enthält ' + (S.daten.namen || []).length + ' Spieler, ' + (S.daten.verlauf || []).length + ' Spiele, Statistiken, Fortschritt, Einstellungen und das laufende Spiel.</p>' +
      '<textarea class="eingabe fb-backup-text" id="backupText" aria-label="Backup-Text" rows="5" readonly>' + esc(text) + '</textarea>' +
      '<div class="knopfreihe">' +
        '<button type="button" class="knopf gold" data-aktion="backup-datei">Als Datei speichern</button>' +
        '<button type="button" class="knopf" data-aktion="backup-kopieren">Kopieren</button>' +
        '<button type="button" class="knopf leise" data-aktion="modal-zu">Fertig</button>' +
      '</div>' +
      '<p class="fb-backup-ergebnis" id="backupErgebnis" role="status" aria-live="polite" hidden></p>' +
      '<p class="legende-klein">Im Browser wird eine Datei flightbull-backup-….json im Downloads-Ordner gespeichert. In der Handy-App speichert „Als Datei speichern“ das Backup direkt auf dem Gerät und nennt den Speicherort. Alternativ den Text kopieren und auf dem anderen Gerät unter „Backup importieren“ einfügen.</p>',
      true, true
    );
  }

  function backupDateiSpeichern() {
    const bak = L.backupBauen(S.daten);
    const text = JSON.stringify(bak, null, 2);
    const name = "flightbull-backup-" + L.tagDatum(new Date()) + ".json";
    const ziel = $("#backupErgebnis");
    function zeigeHinweis(inhalt, ok) {
      if (!ziel) return;
      ziel.textContent = inhalt;
      ziel.dataset.zustand = ok ? "ok" : "fehler";
      ziel.hidden = false;
    }
    let bruecke = null;
    try { bruecke = window.FlightBullAndroid || null; } catch (e) { bruecke = null; }
    if (bruecke && typeof bruecke.backupSpeichern === "function") {
      let ergebnis = null;
      try {
        ergebnis = JSON.parse(String(bruecke.backupSpeichern(name, text) || "{}"));
      } catch (e) { ergebnis = null; }
      if (ergebnis && ergebnis.ok) {
        const pfad = ergebnis.pfad || name;
        const hinweis = "Backup gespeichert: " + pfad + (ergebnis.hinweis ? " – " + ergebnis.hinweis : "");
        zeigeHinweis(hinweis, true);
        toast("Backup gespeichert: " + pfad);
      } else {
        const fehler = ergebnis && ergebnis.fehler ? ergebnis.fehler : "Die App konnte die Datei nicht speichern.";
        zeigeHinweis("Backup konnte nicht gespeichert werden: " + fehler + " Bitte „Kopieren“ nutzen und den Text auf dem anderen Gerät einfügen.", false);
        toast("Backup konnte nicht gespeichert werden – bitte Text kopieren.");
      }
      return;
    }
    try {
      const blob = new Blob([text], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
      zeigeHinweis("Backup gespeichert: " + name + " – Datei liegt im Downloads-Ordner des Browsers.", true);
      toast("Backup gespeichert: " + name);
    } catch (e) {
      zeigeHinweis("Datei konnte nicht gespeichert werden – bitte „Kopieren“ nutzen und den Text einfügen.", false);
      toast("Datei konnte nicht gespeichert werden – bitte Text kopieren.");
    }
  }

  async function backupKopieren() {
    const text = JSON.stringify(L.backupBauen(S.daten), null, 2);
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); ok = true; }
    } catch (e) { ok = false; }
    if (!ok) {
      const ta = $("#backupText");
      if (ta) {
        ta.focus();
        ta.select();
        try { ok = document.execCommand("copy"); } catch (e2) { ok = false; }
      }
    }
    toast(ok ? "Backup-Text kopiert." : "Kopieren nicht möglich – bitte den Text im Feld markieren.");
  }

  function backupImportModal(text, fehler) {
    const vor = text && String(text).length <= 4000 ? String(text) : "";
    modal(
      '<p class="ueber">Backup</p><h2>Backup importieren</h2>' +
      '<p class="hinweis">Wähle eine FlightBull-Backup-Datei oder füge den Backup-Text ein. Alle Daten auf diesem Gerät werden ersetzt.</p>' +
      (fehler ? '<p class="fb-backup-fehler" role="alert">' + esc(fehler) + '</p>' : "") +
      '<textarea class="eingabe fb-backup-text" id="backupImportText" rows="5" placeholder="Backup-Text hier einfügen …" spellcheck="false">' + esc(vor) + '</textarea>' +
      '<div class="knopfreihe">' +
        '<button type="button" class="knopf" data-aktion="backup-datei-waehlen">Datei wählen</button>' +
        '<button type="button" class="knopf gold" data-aktion="backup-einlesen">Importieren</button>' +
      '</div>' +
      '<button type="button" class="knopf leise" data-aktion="modal-zu">Abbrechen</button>',
      true, true
    );
  }

  function backupDateiWaehlen() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.style.position = "fixed";
    input.style.left = "-1000px";
    input.style.top = "0";
    input.style.width = "1px";
    input.style.height = "1px";
    input.style.opacity = "0";
    input.addEventListener("change", function () {
      const datei = input.files && input.files[0];
      try { input.remove(); } catch (e) {}
      if (!datei) return;
      const leser = new FileReader();
      leser.onload = function () { backupImportPruefen(String(leser.result || "")); };
      leser.onerror = function () { backupImportModal("", "Die Datei konnte nicht gelesen werden."); };
      leser.readAsText(datei);
    });
    document.body.appendChild(input);
    input.click();
  }

  function backupImportPruefen(text) {
    const roh = String(text || "").trim();
    if (!roh) { backupImportModal("", "Bitte eine Backup-Datei wählen oder den Backup-Text einfügen."); return; }
    const r = L.backupPruefen(roh);
    if (!r.ok) {
      backupImportModal(text, r.fehler || "Das Backup ist ungültig.");
      return;
    }
    S.backupImport = r;
    const info = r.info || {};
    const datumText = info.exportiert ? datum(info.exportiert, true) : "unbekanntem Datum";
    modal(
      '<p class="ueber">Backup importieren</p><h2>Alle Daten ersetzen?</h2>' +
      '<p class="hinweis">Backup vom ' + esc(datumText) + ' · ' + (info.spieler || 0) + ' Spieler · ' + (info.spiele || 0) + ' Spiele.</p>' +
      '<p class="hinweis">Alle Spieler, Spiele, Statistiken und Fortschritte auf diesem Gerät werden durch das Backup ersetzt.</p>' +
      '<div class="knopfreihe"><button type="button" class="knopf" data-aktion="modal-zu">Abbrechen</button>' +
      '<button type="button" class="knopf gold" data-aktion="backup-uebernehmen">Backup einlesen</button></div>',
      true
    );
  }

  function backupUebernehmen() {
    const r = S.backupImport;
    S.backupImport = null;
    if (!r || !r.daten) { toast("Kein Backup geladen."); return; }
    if (S.online) onlineBeendenLokal();
    if (S.replayTimer) { clearTimeout(S.replayTimer); S.replayTimer = null; }
    S.daten = normalisiere(r.daten);
    S.undo = [];
    S.mult = 1;
    S.grossAnzeige = false;
    S.startAnsicht = "home";
    S.kategorie = null;
    S.replay = null;
    S.wrapped = null;
    S.heatSpieler = null;
    S.h2hGegner = "";
    S.coach = { ansicht: "liste", lektionId: null, uebung: null, ergebnis: null };
    S.daily = { ansicht: "liste", stufe: "leicht", darts: [], mult: 1, ergebnis: null };
    schliesseModal();
    speichernJetzt();
    render();
    toast("Backup eingelesen: " + (r.info.spieler || 0) + " Spieler, " + (r.info.spiele || 0) + " Spiele.");
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function h2hKarteHtml() {
    const verlauf = S.daten.verlauf || [];
    const spieler = aktiverSpielerName();
    const gegnerListe = L.headToHeadGegner(verlauf, spieler);
    if (!gegnerListe.length) {
      return '<div class="karte fb-h2h-karte"><div class="fb-h2h-kopf"><div><span class="fb-label">HEAD-TO-HEAD</span><h2>Direkte Bilanz</h2></div></div>' +
        '<p class="hinweis">Noch keine 1-gegen-1-Spiele im Verlauf. Sobald du gegen jemanden spielst, stehen hier Siege, Niederlagen, Average und die besten Legs.</p></div>';
    }
    const gegner = S.h2hGegner && gegnerListe.some(function (g) { return g.name === S.h2hGegner; }) ? S.h2hGegner : gegnerListe[0].name;
    const h = L.headToHead(verlauf, spieler, gegner);
    const chips = gegnerListe.map(function (g) {
      return '<button type="button" class="fb-h2h-chip' + (g.name === gegner ? " aktiv" : "") + '" data-aktion="h2h-waehler" data-wert="' + esc(g.name) + '" aria-pressed="' + (g.name === gegner) + '">' + esc(g.name) + ' <small>' + g.siege + ':' + g.niederlagen + '</small></button>';
    }).join("");
    function avgText(v) { return v == null ? "–" : fmtZahl(v, 1); }
    function legText(l) {
      if (!l) return "Noch kein Leg";
      return "<b>" + l.darts + " Darts</b> · Ø " + fmtZahl(l.average, 1);
    }
    const letzte = h.letzte.map(function (g) {
      return '<div class="fb-h2h-spiel ' + (g.sieg ? "sieg" : "niederlage") + '"><span class="fb-h2h-wl">' + (g.sieg ? "S" : "N") + '</span><span class="fb-h2h-spiel-text"><b>' + esc(g.modusName) + '</b><small>' + (g.datum ? datum(g.datum, true) : "–") + " · " + g.legs[0] + ":" + g.legs[1] + " Legs</small></span></div>";
    }).join("");
    return '<div class="karte fb-h2h-karte">' +
      '<div class="fb-h2h-kopf"><div><span class="fb-label">HEAD-TO-HEAD</span><h2>' + esc(spieler) + ' gegen ' + esc(gegner) + '</h2></div>' +
        '<span class="fb-h2h-quote">' + (h.quote == null ? "–" : fmtZahl(h.quote, 0) + " %") + '<small>Siege</small></span></div>' +
      '<div class="fb-h2h-chips" role="group" aria-label="Gegner wählen">' + chips + '</div>' +
      '<div class="fb-h2h-zahlen">' +
        '<div class="fb-h2h-gross sieg"><b>' + h.siege + '</b><small>Siege</small></div>' +
        '<div class="fb-h2h-gross niederlage"><b>' + h.niederlagen + '</b><small>Niederlagen</small></div>' +
        '<div class="fb-h2h-klein"><b>' + avgText(h.average) + '</b><small>Ø ' + esc(spieler) + '</small></div>' +
        '<div class="fb-h2h-klein"><b>' + avgText(h.gegnerAverage) + '</b><small>Ø ' + esc(gegner) + '</small></div>' +
      '</div>' +
      '<div class="fb-h2h-legs">' +
        '<div><span class="fb-label">Bestes Leg ' + esc(spieler) + '</span><p>' + legText(h.besteLegs.spieler) + '</p></div>' +
        '<div><span class="fb-label">Bestes Leg ' + esc(gegner) + '</span><p>' + legText(h.besteLegs.gegner) + '</p></div>' +
      '</div>' +
      (letzte ? '<div class="fb-h2h-letzte"><span class="fb-label">' + (h.letzte.length === 1 ? "Letztes direktes Spiel" : "Letzte " + h.letzte.length + " direkte Spiele") + '</span><div class="fb-h2h-spiele">' + letzte + '</div></div>' : "") +
      '<p class="legende-klein">' + h.spiele + (h.spiele === 1 ? " direktes Spiel" : " direkte Spiele") + " · nur 1-gegen-1" + (h.legs + h.legsGegner > 0 ? " · Legs " + h.legs + ":" + h.legsGegner : "") + " · aus deinem Verlauf.</p>" +
    '</div>';
  }

  function trainingsplanKarteHtml() {
    const spieler = aktiverSpielerName();
    const verlauf = S.daten.verlauf || [];
    const plan = L.trainingsplan(verlauf, { spieler: spieler });
    if (!S.daten.trainingsplan) S.daten.trainingsplan = L.normalisiereTrainingsplan(null);
    const f = L.trainingsplanFortschritt(plan, S.daten.trainingsplan);
    const items = plan.items.map(function (it) {
      const er = f.erledigt[it.id];
      const knopfText = it.modus === "clock-doppel" ? "Doppel-Training" : it.modus === "clock" ? "Around the Clock" : it.modus === "catch40" ? "Catch 40" : it.modus === "training121" ? "121" : (L.MODUS_NAME[it.modus] || "Spiel");
      return '<div class="fb-plan-item' + (er ? " erledigt" : "") + '">' +
        '<div class="fb-plan-item-kopf"><span class="fb-plan-art art-' + esc(it.art) + '">' + esc(String(it.label || "").charAt(0) + String(it.label || "").slice(1).toLowerCase()) + '</span><b>' + esc(it.titel) + '</b>' + (er ? '<span class="fb-plan-haken">✓ erledigt</span>' : "") + '</div>' +
        '<p class="fb-plan-grund">' + esc(it.grund) + '</p>' +
        '<p class="fb-plan-uebung">' + esc(it.uebung) + '</p>' +
        '<div class="fb-plan-aktionen">' +
          '<button type="button" class="knopf klein" data-aktion="plan-spiel" data-wert="' + esc(it.modus) + '" aria-label="' + esc(knopfText) + ' starten">Training starten</button>' +
          '<span class="fb-plan-erledigt"><span class="fb-plan-erledigt-label">Erledigt</span>' + schalterHtml(!!er, "plan-erledigt", { wert: it.id, label: it.titel + " erledigt" }) + '</span>' +
        '</div>' +
      '</div>';
    }).join("");
    return '<div class="karte fb-plan-karte">' +
      '<div class="fb-plan-kopf"><div><span class="fb-label">Trainingsplan · ' + esc(plan.woche) + '</span><h2>Dein Plan aus deinen Stats</h2>' +
        '<p class="hinweis">Was bei dir gerade schwach ist, kommt zuerst: ' + esc(spieler) + (plan.datenbasis ? " · " + plan.datenbasis + (plan.datenbasis === 1 ? " Spiel" : " Spiele") + " als Basis" : " · noch ohne Spieldaten") + '.</p></div>' +
        '<div class="fb-plan-stand"><b>' + f.fertig + '/' + f.anzahl + '</b><small>erledigt</small></div></div>' +
      '<div class="fb-plan-balken"><i style="width:' + f.prozent + '%"></i></div>' +
      '<div class="fb-plan-liste">' + items + '</div>' +
      '<p class="legende-klein">Fortschritt wird pro Woche gespeichert. Ein passender Modus markiert den Punkt automatisch als erledigt.</p>' +
    '</div>';
  }

  function datenKarten() {
    if (LOKAL) {
      return '<div class="karte"><h2>Daten</h2><p class="hinweis">Alles wird direkt auf diesem Handy gespeichert. Es gibt keine Anmeldung.</p>' +
        '<div class="status-box"><span>Speicher:</span><span class="pfad">Nur auf diesem Handy</span></div>' +
        '<p class="hinweis" style="margin-top:8px">Version ' + (S.info ? S.info.version : VERSION) + " · Handy-App · Die Kamera-Auswertung läuft auf dem Handy.</p>" +
      "</div>" +
      '<div class="karte"><h2>Über FlightBull</h2><p class="hinweis">FlightBull ' + VERSION + ' · läuft offline · für Freunde und Familie. Die Kamerageschwindigkeit hängt vom Licht und vom Handy ab.</p></div>';
    }
    return '<div class="karte"><h2>Daten</h2><p class="hinweis">' + (HANDY
        ? "Alles wird auf diesem Gerät gespeichert. Es gibt keine Anmeldung."
        : "Alles wird automatisch auf diesem Gerät gespeichert. Es gibt keine Anmeldung.") + "</p>" +
      '<div class="status-box"><span>Ordner:</span><span class="pfad">' + esc(S.info ? S.info.pfad : "daten") + "</span></div>" +
      '<p class="hinweis" style="margin-top:8px">Tägliche Sicherungen: ' + (S.info ? S.info.sicherungen : "…") + " · Version " + (S.info ? S.info.version : VERSION) + "</p>" +
    "</div>" +
    '<div class="karte"><h2>Über FlightBull</h2><p class="hinweis">FlightBull ' + VERSION + ' · läuft offline · für Freunde und Familie. Die Kamerageschwindigkeit hängt vom Licht und von der Kamera ab.</p></div>';
  }

  function ichProfilKarteHtml() {
    const name = aktiverSpielerName();
    const namen = (S.daten.namen || []).slice();
    if (name && namen.indexOf(name) < 0) namen.push(name);
    const liste = namen.length ? namen : ["Du"];
    const spielerOpts = liste.map(function (n) {
      return '<option value="' + esc(n) + '"' + (n === name ? " selected" : "") + '>' + esc(n) + '</option>';
    }).join("");
    const pro = proAktiv();
    return '<div class="karte fb-ich-profil"><span class="fb-label">PROFIL &amp; DATEN</span><h2>Dein Profil</h2>' +
      (liste.length > 1 ? '<div class="feld"><label for="ichSpieler">Aktiver Spieler</label><select id="ichSpieler" class="eingabe">' + spielerOpts + '</select></div>' : "") +
      '<div class="feld"><label for="ichName">Name ändern</label>' +
        '<div class="zeile"><input id="ichName" class="eingabe" maxlength="18" autocomplete="off" value="' + esc(name) + '" aria-label="Neuer Name">' +
        '<button type="button" class="knopf" data-aktion="ich-name-speichern">Namen ändern</button></div>' +
        '<p class="hinweis">Der neue Name wird überall übernommen: Spielerliste, Verlauf, Statistiken, Rekorde und laufendes Spiel.</p></div>' +
      '<div class="fb-option"><div class="fb-option-text"><strong>FlightBull Pro</strong>' +
        '<small>' + (pro ? "Pro ist auf diesem Gerät aktiv – alle Extras sind offen. Kein Echtgeld, keine Zahlung." : "Pro ist aus. Free bleibt komplett spielbar; Pro lässt sich lokal zum Testen einschalten.") + '</small></div>' +
        '<div class="fb-option-aktion"><button type="button" class="knopf klein" data-aktion="pro-oeffnen" data-wert="ich">Pro-Seite</button>' +
        schalterHtml(pro, "ich-pro-toggle", { label: "FlightBull Pro lokal" }) + '</div></div>' +
      '<div class="fb-option"><div class="fb-option-text"><strong>Alle Daten zurücksetzen</strong>' +
        '<small>Löscht Spieler, Spiele, Statistiken, Fortschritt, Karten und Einstellungen auf diesem Gerät. Das lässt sich nicht rückgängig machen.</small></div>' +
        '<button type="button" class="knopf rot klein" data-aktion="ich-reset">Zurücksetzen</button></div>' +
      '</div>';
  }

  function handyEinstellungenHtml() {
    return '<section class="einstellungen"><div class="hero"><p class="ueber">Einstellungen</p><h1>Design, Kamera &amp; Daten</h1>' +
      '<p class="unter">Wähle dein Design. Die App läuft auf dem Handy und nutzt direkt die Kamera dieses Handys. Von Hand spielen geht immer.</p></div>' +
      ichProfilKarteHtml() +
      designKarteHtml() +
      tonKarteHtml() +
      '<div class="karte fb-live-start">' +
        '<span class="fb-label">KAMERA</span>' +
        '<h2>Live-Scanner</h2>' +
        '<p class="hinweis">Der Live-Scanner öffnet die Handy-Kamera direkt in der App und trägt ruhige Darts automatisch ein. Sind mehrere Kameras da, wählst du sie im Scanner. Das Bild bleibt auf dem Gerät und wird nicht gespeichert.</p>' +
        '<ol class="fb-live-start-schritte">' +
          '<li><b>Kamera wählen</b> – Rückkamera oder eine andere Kamera des Handys.</li>' +
          '<li><b>Einmal ausrichten</b> – „Neu ausrichten“: 20 oben, 6 rechts, 3 unten, 11 links antippen, dann das leere Board bestätigen.</li>' +
          '<li><b>Loslegen</b> – Die Einrichtung wird je Kamera gespeichert.</li>' +
        '</ol>' +
        '<div class="knopfreihe">' +
          '<button type="button" class="knopf gold gross" data-aktion="live-scannen">Live-Scanner starten</button>' +
          '<button type="button" class="knopf leise" data-aktion="scannen">Foto scannen</button>' +
        '</div>' +
        '<p class="legende-klein">Falls die Kamera nicht verfügbar ist, kannst du Würfe per Foto scannen oder von Hand eintragen.</p>' +
      '</div>' +
      zuschauerKarteHtml() +
      motivationKarteHtml() + dartSetsKarteHtml() + abzeichenProfilHtml() + backupKarteHtml() + datenKarten() + "</section>";
  }

  function einstellungenHtml() {
    if (HANDY) return handyEinstellungenHtml();
    const handyUrl = S.info && S.info.handy_url;
    return '<section class="einstellungen"><div class="hero"><p class="ueber">Einstellungen</p><h1>Design, Kamera &amp; Daten</h1>' +
      '<p class="unter">Wähle dein Design. Die Kamera ist ein Helfer. Von Hand spielen geht immer.</p></div>' +
      ichProfilKarteHtml() +
      designKarteHtml() +
      tonKarteHtml() +
      '<div class="karte fb-live-start">' +
        '<span class="fb-label">KAMERA · LAPTOP &amp; USB-WEBCAM</span>' +
        '<h2>Live-Scanner</h2>' +
        '<p class="hinweis">Läuft direkt im Browser auf diesem Laptop – mit eingebauter Webcam oder USB-Webcam, ohne Zusatzsoftware. Sind mehrere Kameras angeschlossen, wählst du sie im Scanner. Das Bild bleibt auf dem Gerät.</p>' +
        '<ol class="fb-live-start-schritte">' +
          '<li><b>Kamera wählen</b> – Laptop-Webcam oder USB-Webcam.</li>' +
          '<li><b>Einmal ausrichten</b> – „Neu ausrichten“: 20 oben, 6 rechts, 3 unten, 11 links antippen, dann das leere Board bestätigen.</li>' +
          '<li><b>Loslegen</b> – Die Einrichtung wird je Kamera gespeichert.</li>' +
        '</ol>' +
        '<div class="knopfreihe">' +
          '<button type="button" class="knopf gold gross" data-aktion="live-scannen">Live-Scanner starten</button>' +
          '<button type="button" class="knopf leise" data-aktion="scannen">Würfe scannen</button>' +
        '</div>' +
        '<p class="fb-live-start-url">Im Browser nur über <b>http://localhost:3012</b> oder <b>http://127.0.0.1:3012</b> – dort erlaubt der Browser den Kamerazugriff.</p>' +
      '</div>' +
      '<div class="karte"><h2>Am Handy spielen (optional)</h2>' +
        '<p class="hinweis">Zweiter Weg im WLAN: Öffne diese Adresse im Browser deines Handys. Handy und PC müssen im gleichen WLAN sein. Die App nutzt dann direkt die Kamera des Handys; für die automatische Erkennung nimm die FlightBull-App.</p>' +
        (handyUrl
          ? '<div class="status-box"><span class="pfad">' + esc(handyUrl) + "</span></div>"
          : '<p class="hinweis" style="margin-top:8px">' + (S.api ? "Die Adresse konnte nicht ermittelt werden." : "Nur in der Desktop-App verfügbar.") + "</p>") +
        '<p class="hinweis" style="margin-top:10px">Beim ersten Öffnen fragt Windows vielleicht nach der Firewall. Erlaube den Zugriff für private Netzwerke. Die Daten bleiben auf dem PC.</p>' +
      "</div>" +
      zuschauerKarteHtml() +
      motivationKarteHtml() + dartSetsKarteHtml() + abzeichenProfilHtml() + backupKarteHtml() + datenKarten() + "</section>";
  }

  /* ---------- Coach ---------- */

  function proAktiv() {
    return !!(S.daten && S.daten.pro && S.daten.pro.aktiv);
  }

  function proLokalSetzen(an, text) {
    S.daten.pro = { aktiv: !!an, seit: an ? new Date().toISOString() : null };
    speichern();
    render();
    toast(text || (an ? "Pro lokal aktiv – alle Extras sind offen." : "Pro lokal aus – Free bleibt komplett spielbar."));
  }

  function proOeffnen(fokus) {
    S.proSeite = true;
    S.proFokus = fokus || "";
    wrappedSchliessen();
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
    const ziel = S.proFokus ? document.querySelector('[data-pro-fokus="' + S.proFokus + '"]') : null;
    if (ziel && ziel.scrollIntoView) { try { ziel.scrollIntoView({ block: "center" }); } catch (e) {} }
  }

  function proHtml() {
    const pro = proAktiv();
    const av = L.botAvatar(L.PRO_FREIER_BOT) || "avatars/luke-littler.svg";
    const freiListe = ["Scoring und ein Leg spielen", "Average und Basis-Statistik", "Normale Bots der Hausreihe", "5 Coach-Lektionen", "Luke Littler als Pro-Bot testen"];
    const plusListe = ["Alle 12 Profi-Bots mit echten Stats", "Wurfbild mit Single, Doppel, Triple", "Tiefere Statistik und Trends", "Coach ohne Limit", "Eigene Bots bauen", "Vollständiger Jahres-Rückblick", "Head-to-Head und Export"];
    const features = [
      { key: "bots", titel: "Profi-Bots", text: "12 echte Profis mit echten Stats. Luke Littler bleibt als Gratis-Test für alle spielbar, die übrigen Profis tragen ein Pro-Schild.", aktion: "pro-ziel", wert: "bots", knopf: "Bots ansehen" },
      { key: "wurfbild", titel: "Wurfbild-Heatmap", text: "Wo deine Darts landen, je Segment mit Single-, Doppel- und Triple-Anteil.", aktion: "pro-ziel", wert: "statistik", knopf: "Statistik öffnen" },
      { key: "statistik", titel: "Tiefere Statistik", text: "Checkout-Quote, Average-Verlauf, Trends, Formkurve und der direkte Vergleich „Du gegen Littler“. Basis-Statistik bleibt frei.", aktion: "pro-ziel", wert: "statistik", knopf: "Statistik öffnen" },
      { key: "coach", titel: "Coach ohne Limit", text: "Alle " + L.COACH_LEKTIONEN.length + " Lektionen mit Übungen. Die 5 freien Grundlagen bleiben kostenlos; freie Lektionen füllen sich wöchentlich wieder auf.", aktion: "pro-ziel", wert: "coach", knopf: "Coach öffnen" },
      { key: "eigene-bots", titel: "Eigene Bots bauen", text: "Trainings-Bot mit frei gewähltem Average von 30 bis 120 – für genau die Gegner, die du brauchst.", aktion: "eigener-bot-neu", wert: "", knopf: "Bot bauen" },
      { key: "wrapped", titel: "Jahres-Rückblick komplett", text: "Alle Folien plus Monats-Chart und Pro-Vergleich. Der Basis-Rückblick bleibt frei.", aktion: "pro-ziel", wert: "statistik", knopf: "Zum Rückblick" },
      { key: "h2h-export", titel: "Head-to-Head & Export", text: "Direkte Bilanz gegen Freunde und deine Statistik als PDF oder CSV.", aktion: "pro-ziel", wert: "statistik", knopf: "Export öffnen" }
    ];
    function listePunkte(arr) { return arr.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join(""); }
    return '<section class="fb-pro-seite" aria-label="FlightBull Pro">' +
      '<div class="fb-pro-top">' +
        '<button type="button" class="knopf leise klein" data-aktion="pro-zurueck"><span aria-hidden="true">←</span> Zurück</button>' +
        '<button type="button" class="knopf klein" data-aktion="pro-zum-spiel">Zum Spiel</button>' +
      '</div>' +
      '<div class="karte fb-pro-hero">' +
        '<img class="fb-pro-hero-av" src="' + esc(av) + '" alt="">' +
        '<div class="fb-pro-hero-text"><span class="fb-pro-schild gross">PRO</span><h1>FlightBull Pro</h1>' +
        '<p>Mehr Tiefe für dein Spiel. Scoring, ein Leg, Average, normale Bots, Basis-Statistik und die 5 Coach-Lektionen bleiben für immer kostenlos.</p></div>' +
      '</div>' +
      '<div class="karte fb-pro-tarif" data-pro-fokus="tarif">' +
        '<div class="fb-pro-tarif-kopf"><div><span class="fb-label">EIN TARIF</span><h2>Pro als Abo</h2></div><span class="fb-pro-status ' + (pro ? "an" : "") + '">' + (pro ? "Pro aktiv" : "Pro aus") + '</span></div>' +
        '<p>Ein Abo, ein Tarif, alle Pro-Features. Der Preis folgt mit dem Store-Start. Eine Zahlung ist in dieser Version nicht eingebaut – Pro lässt sich hier lokal zum Testen schalten.</p>' +
        '<div class="optionen-zeile fb-pro-lokal-zeile"><span class="label">Pro lokal <small class="legende-klein">(Test auf diesem Gerät)</small></span>' + schalterHtml(pro, "pro-lokal-toggle", { label: "Pro lokal" }) + '</div>' +
        '<div class="knopfreihe">' +
          '<button type="button" class="knopf" data-aktion="pro-zum-spiel">Weiter spielen</button>' +
        '</div>' +
        '<p class="legende-klein">Kein Echtgeld, keine Zahlung, kein Konto. Der Zustand wird nur auf diesem Gerät gespeichert.</p>' +
      '</div>' +
      '<div class="fb-pro-vergleich">' +
        '<div class="karte fb-pro-liste"><span class="fb-label">IMMER KOSTENLOS</span><ul>' + listePunkte(freiListe) + '</ul></div>' +
        '<div class="karte fb-pro-liste plus"><span class="fb-label">MIT PRO</span><ul>' + listePunkte(plusListe) + '</ul></div>' +
      '</div>' +
      '<div class="fb-pro-features">' + features.map(function (f) {
        return '<div class="karte fb-pro-feature" data-pro-fokus="' + f.key + '"><span class="fb-pro-feature-tag">PRO</span><div class="fb-pro-feature-text"><h2>' + esc(f.titel) + '</h2><p>' + esc(f.text) + '</p></div>' +
          '<button type="button" class="knopf klein" data-aktion="' + f.aktion + '"' + (f.wert ? ' data-wert="' + f.wert + '"' : '') + '>' + esc(f.knopf) + '</button></div>';
      }).join("") + '</div>' +
      '<div class="fb-pro-fuss"><div class="knopfreihe"><button type="button" class="knopf" data-aktion="pro-zurueck">Zurück</button><button type="button" class="knopf gold" data-aktion="pro-zum-spiel">Zum Spiel</button></div></div>' +
    '</section>';
  }

  function eigenerBotFormOeffnen() {
    if (!proAktiv()) { proOeffnen("eigene-bots"); return; }
    const anzahl = (S.daten.eigeneBots || []).length;
    modal('<p class="ueber">Eigene Bots</p><h2>Bot bauen</h2>' +
      '<p class="hinweis">Wähle einen Namen und den Average. Der Bot wirft automatisch auf diesem Niveau. ' + anzahl + ' von ' + L.EIGENE_BOTS_MAX + ' eigenen Bots angelegt.</p>' +
      '<label class="feld"><span class="fb-label">Name</span><input id="ebName" class="eingabe" maxlength="18" autocomplete="off" placeholder="z. B. Trainings-Buddy"></label>' +
      '<label class="feld"><span class="fb-label">Average (' + L.EIGENE_BOT_AVG_MIN + ' bis ' + L.EIGENE_BOT_AVG_MAX + ')</span><input id="ebAvg" class="eingabe" type="number" inputmode="decimal" min="' + L.EIGENE_BOT_AVG_MIN + '" max="' + L.EIGENE_BOT_AVG_MAX + '" step="0.5" value="55"></label>' +
      '<p class="fb-backup-fehler" id="ebFehler" role="alert" hidden></p>' +
      '<div class="knopfreihe"><button type="button" class="knopf gold" data-aktion="eigener-bot-bauen">Bot bauen</button><button type="button" class="knopf leise" data-aktion="modal-zu">Abbrechen</button></div>', true, true);
  }

  function eigenerBotBauenAusForm() {
    if (!proAktiv()) { schliesseModal(); proOeffnen("eigene-bots"); return; }
    const nameFeld = $("#ebName");
    const avgFeld = $("#ebAvg");
    const r = L.eigeneBotBauen(nameFeld ? nameFeld.value : "", avgFeld ? avgFeld.value : "", S.daten.eigeneBots || []);
    if (!r.ok) {
      const f = $("#ebFehler");
      if (f) { f.textContent = r.fehler || "Bot konnte nicht gebaut werden."; f.hidden = false; }
      toast(r.fehler || "Bot konnte nicht gebaut werden.");
      return;
    }
    S.daten.eigeneBots = L.setzeEigeneBots((S.daten.eigeneBots || []).concat([r.bot]));
    schliesseModal();
    speichern();
    render();
    toast("Eigener Bot gebaut: " + r.bot.name + " (Average " + fmtZahl(r.bot.avg, 1) + ").");
  }

  function eigenerBotLoeschen(name) {
    S.daten.eigeneBots = L.setzeEigeneBots((S.daten.eigeneBots || []).filter(function (b) { return b.name !== name; }));
    S.auswahl = (S.auswahl || []).filter(function (p) { return !(p.bot && p.name === name); });
    S.tuAuswahl = (S.tuAuswahl || []).filter(function (n) { return n !== name; });
    if (S.handicap) delete S.handicap[name];
    speichern();
    render();
    toast("Eigener Bot gelöscht: " + name + ".");
  }

  function datenNamenErsetzen(obj, alt, neu) {
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) {
        if (obj[i] === alt) obj[i] = neu;
        else if (obj[i] && typeof obj[i] === "object") datenNamenErsetzen(obj[i], alt, neu);
      }
    } else if (obj && typeof obj === "object") {
      Object.keys(obj).forEach(function (k) {
        const v = obj[k];
        if (v === alt) obj[k] = neu;
        else if (v && typeof v === "object") datenNamenErsetzen(v, alt, neu);
      });
      if (Object.prototype.hasOwnProperty.call(obj, alt) && alt !== neu) {
        obj[neu] = obj[alt];
        delete obj[alt];
      }
    }
  }

  function spielerUmbenennen(alt, neuRoh) {
    const neu = String(neuRoh || "").trim().replace(/\s+/g, " ");
    if (!neu) { toast("Bitte einen Namen eingeben."); return false; }
    if (neu.length > 18) { toast("Der Name darf höchstens 18 Zeichen lang sein."); return false; }
    if (!alt || !S.daten) return false;
    if (neu === alt) { toast("Der Name ist schon gesetzt."); return false; }
    const namen = S.daten.namen || [];
    if (namen.some(function (n) { return n !== alt && n.toLowerCase() === neu.toLowerCase(); })) {
      toast("Der Name ist schon vergeben."); return false;
    }
    if (L.istBotName(neu)) { toast("Dieser Name gehört zu einem Bot."); return false; }
    datenNamenErsetzen(S.daten, alt, neu);
    if ((S.daten.namen || []).indexOf(neu) < 0) S.daten.namen.push(neu);
    if (Array.isArray(S.auswahl)) S.auswahl.forEach(function (p) { if (p && p.name === alt) p.name = neu; });
    if (Array.isArray(S.tuAuswahl)) S.tuAuswahl = S.tuAuswahl.map(function (n) { return n === alt ? neu : n; });
    if (S.rekordSpieler === alt) S.rekordSpieler = neu;
    if (S.heatSpieler === alt) S.heatSpieler = neu;
    if (S.eloSpieler === alt) S.eloSpieler = neu;
    if (S.verlaufFilter && S.verlaufFilter.spieler === alt) S.verlaufFilter.spieler = neu;
    if (S.statFilter) {
      if (S.statFilter.spieler === alt) S.statFilter.spieler = neu;
      if (S.statFilter.gegner === alt) S.statFilter.gegner = neu;
    }
    if (S.h2hGegner === alt) S.h2hGegner = neu;
    if (S.eingabeName === alt) S.eingabeName = neu;
    if (S.wrapped) S.wrapped = null;
    S.rekorde = null;
    speichern();
    render();
    toast("Name geändert: " + alt + " → " + neu + ".");
    return true;
  }

  function coachOffen(l) {
    return L.coachLektionOffen(l, proAktiv(), S.daten.coach);
  }

  function coachHtml() {
    const c = S.coach || (S.coach = { ansicht: "liste", lektionId: null, uebung: null, ergebnis: null });
    const auf = L.coachAuffuellen(S.daten.coach, new Date().toISOString());
    if (auf.geaendert) { S.daten.coach = auf.coach; speichern(); }
    if (c.ansicht === "paywall") { c.ansicht = "liste"; c.lektionId = null; }
    if (c.ansicht === "lektion" || c.ansicht === "uebung" || c.ansicht === "ergebnis") {
      const l = L.coachLektion(c.lektionId);
      if (!l) { c.ansicht = "liste"; c.lektionId = null; }
      else if (c.ansicht === "ergebnis") return coachErgebnisHtml(l);
      else if (!coachOffen(l)) { c.ansicht = "liste"; c.lektionId = null; }
      else if (c.ansicht === "lektion") return coachLektionHtml(l);
      else return coachUebungHtml(l);
    }
    return coachListeHtml();
  }

  function coachListeHtml() {
    const pro = proAktiv();
    const erledigt = (S.daten.coach && S.daten.coach.erledigt) || {};
    const verbraucht = (S.daten.coach && S.daten.coach.frei && S.daten.coach.frei.verbraucht) || {};
    const stand = L.coachFreiStand(S.daten.coach);
    const gesamt = L.COACH_LEKTIONEN.length;
    const offen = L.COACH_LEKTIONEN.filter(function (l) { return coachOffen(l); }).length;
    const erledigtAnzahl = L.COACH_LEKTIONEN.filter(function (l) { return !!erledigt[l.id]; }).length;
    const fortschritt = gesamt ? Math.round((erledigtAnzahl / gesamt) * 100) : 0;
    const wocheText = pro
      ? "Pro aktiv: alle Lektionen offen, kein Limit."
      : (stand.voll
        ? "Vorrat voll: alle " + L.COACH_FREI_ANZAHL + " freien Lektionen sind da."
        : (stand.naechste ? "Nächste freie Lektion: " + datum(stand.naechste, true) : "Die nächste freie Lektion kommt bald."));
    const stufenHtml = L.COACH_STUFEN.map(function (stufe, si) {
      const lektionen = L.COACH_LEKTIONEN.filter(function (l) { return l.stufe === stufe.key; });
      const karten = lektionen.map(function (l) {
        const frei = coachOffen(l);
        const er = erledigt[l.id];
        const istVerbraucht = !frei && !l.pro && !!verbraucht[l.id];
        const badge = frei ? '<span class="coach-badge frei">Frei</span>' : (istVerbraucht ? '<span class="coach-badge verbraucht">Verbraucht</span>' : '<span class="coach-badge pro">Pro</span>');
        return '<button type="button" class="coach-karte ' + (frei ? "" : "gesperrt") + (er ? " erledigt" : "") + '" data-aktion="' + (frei ? "coach-lektion" : "coach-paywall") + '" data-wert="' + esc(l.id) + '">' +
          '<span class="coach-karte-kopf"><strong>' + esc(l.titel) + '</strong><span class="coach-badges">' +
            (er ? '<span class="coach-badge fertig">✓ erledigt</span>' : "") + badge +
            '<span class="coach-badge zeit">' + esc(l.dauer) + '</span></span></span>' +
          '<small>' + esc(l.uebung.beschreibung) + '</small></button>';
      }).join("");
      return '<div class="coach-stufe"><div class="coach-stufe-kopf"><span class="coach-stufe-nr">' + (si + 1) + '</span>' +
        '<div><h2>' + esc(stufe.name) + '</h2><p>' + esc(stufe.text) + '</p></div></div>' +
        '<div class="coach-liste">' + karten + '</div></div>';
    }).join("");
    return '<section class="coach"><div class="hero coach-hero"><img class="fb-coach-av" src="' + esc(L.coachAvatar()) + '" alt="Coach">' +
      '<div class="coach-hero-text"><p class="ueber">Coach</p><h1>Training in Stufen</h1>' +
      '<p class="unter">' + gesamt + ' kurze Lektionen mit Text und Übung, die du direkt startest – von Grundlagen bis Konstanz. Alles offline.</p></div></div>' +
      trainingsplanKarteHtml() +
      '<div class="karte coach-status"><div class="coach-status-kopf">' +
        '<div class="coach-status-text"><span class="fb-label">DEIN FORTSCHRITT</span><b>' + erledigtAnzahl + ' von ' + gesamt + ' Lektionen erledigt</b>' +
        '<span class="legende-klein">' + offen + ' von ' + gesamt + ' Lektionen freigeschaltet</span>' +
        '<span class="coach-woche">' + esc(wocheText) + '</span></div>' +
        (pro
          ? '<div class="coach-pro-aktion"><span class="coach-pro-chip aktiv">Pro aktiv</span>' + schalterHtml(true, "coach-pro-aus", { label: "Pro" }) + '</div>'
          : '<div class="coach-pro-aktion"><span class="coach-pro-chip">' + stand.verfuegbar + ' frei · ' + (gesamt - L.COACH_FREI_ANZAHL) + ' mit Pro</span><button type="button" class="knopf gold klein" data-aktion="coach-paywall">Pro freischalten</button></div>') +
      '</div><div class="coach-fortschritt"><i style="width:' + fortschritt + '%"></i></div></div>' +
      stufenHtml +
      '<p class="coach-fuss">Eigene Texte und Übungen für FlightBull. Alle Lektionen und Übungen laufen offline.</p></section>';
  }

  function coachLektionHtml(l) {
    const frei = coachOffen(l);
    const stufe = L.COACH_STUFEN.find(function (s) { return s.key === l.stufe; }) || { name: l.stufe };
    const er = S.daten.coach && S.daten.coach.erledigt ? S.daten.coach.erledigt[l.id] : null;
    const u = l.uebung;
    let erText = "";
    if (er) {
      erText = '<p class="coach-ergebnis-zeile">Zuletzt: ' + esc(datum(er.datum, true)) + " · " + (er.typ === "game" ? "Matchpraxis gestartet" : (er.bestanden ? "geschafft" : "nicht geschafft") + " · " + (er.treffer != null ? er.treffer : er.geschafft) + " von " + er.anzahl + (er.typ === "darts" ? " Treffern" : " Finishes")) + '</p>';
    }
    return '<section class="coach coach-lektion"><div class="setup-kopf">' +
      '<button type="button" class="zurueck" data-aktion="coach-liste" aria-label="Zurück zu den Lektionen">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Coach · ' + esc(stufe.name) + ' · ' + esc(l.dauer) + '</p><div class="titel-zeile"><h1>' + esc(l.titel) + '</h1></div>' +
      '<p class="unter">' + (frei ? (l.pro ? "Pro-Lektion" : "Freie Lektion") : "Pro-Lektion") + '</p></div></div>' +
      '<div class="karte coach-text-karte"><p class="coach-text">' + esc(l.text) + '</p>' +
        (l.tipp ? '<div class="coach-tipp"><span class="fb-label">TIPP</span><p>' + esc(l.tipp) + '</p></div>' : "") + '</div>' +
      '<div class="karte coach-uebung-karte"><span class="fb-label">ÜBUNG</span><h2>' + esc(u.beschreibung) + '</h2>' +
        (frei
          ? '<button type="button" class="knopf gold gross" data-aktion="coach-uebung-start" data-wert="' + esc(l.id) + '">' + (u.typ === "game" ? "Spiel starten" : "Übung starten") + ' <span aria-hidden="true">→</span></button>'
          : '<p class="hinweis">Diese Lektion ist Teil von FlightBull Pro oder schon verbraucht. Mit Pro sind alle Lektionen dauerhaft offen; eine verbrauchte freie Lektion kommt wöchentlich zurück.</p><button type="button" class="knopf gold" data-aktion="coach-paywall">Pro freischalten</button>') +
        erText +
      '</div></section>';
  }

  function coachUebungHtml(l) {
    if (!coachOffen(l)) { S.coach.ansicht = "liste"; S.coach.lektionId = null; return coachListeHtml(); }
    const u = l.uebung;
    if (u.typ === "game") { S.coach.ansicht = "lektion"; return coachLektionHtml(l); }
    if (!S.coach.uebung || S.coach.uebung.lektionId !== l.id) S.coach.uebung = { lektionId: l.id, schritt: 0, treffer: [], ergebnisse: [] };
    const z = S.coach.uebung;
    let inhalt = "";
    if (u.typ === "darts") {
      const total = u.darts;
      const schritt = Math.min(z.schritt, total);
      const zielLabel = u.ziel === 25 ? "Bull" : (u.mult === 2 ? "D" : u.mult === 3 ? "T" : "") + u.ziel;
      const zielText = u.mult === 2 ? "Doppel " + u.ziel + " (" + zielLabel + ")" : u.mult === 3 ? "Triple " + u.ziel + " (" + zielLabel + ")" : u.ziel === 25 ? "Bull (äußerer oder innerer Bull)" : "die " + u.ziel;
      let punkte = "";
      for (let i = 0; i < total; i++) {
        const w = i < z.treffer.length ? (z.treffer[i] ? "treffer" : "fehl") : "";
        punkte += '<span class="coach-punkt ' + w + '">' + (i < z.treffer.length ? (z.treffer[i] ? "✓" : "✕") : (i + 1)) + '</span>';
      }
      inhalt = '<div class="coach-ziel-zeile"><span class="fb-label">Ziel</span><b>' + esc(zielText) + '</b></div>' +
        (schritt < total ? '<p class="coach-aktuell">Dart ' + (schritt + 1) + ' von ' + total + '</p>' : "") +
        '<div class="coach-punkte">' + punkte + '</div>' +
        '<div class="coach-buttons"><button type="button" class="knopf gold gross" data-aktion="coach-wurf" data-wert="1"' + (schritt >= total ? " disabled" : "") + '>Treffer</button>' +
        '<button type="button" class="knopf gross" data-aktion="coach-wurf" data-wert="0"' + (schritt >= total ? " disabled" : "") + '>Kein Treffer</button></div>' +
        '<div class="knopfreihe"><button type="button" class="knopf leise" data-aktion="coach-wurf-undo"' + (schritt === 0 ? " disabled" : "") + '>Letzten zurück</button></div>' +
        '<p class="legende-klein">Tippe nach jedem Wurf ehrlich „Treffer“ oder „Kein Treffer“.</p>';
    } else if (u.typ === "checkout") {
      const total = u.scores.length;
      const schritt = Math.min(z.schritt, total);
      const aktuell = schritt < total ? u.scores[schritt] : null;
      const punkte = u.scores.map(function (s, i) {
        const fertig = i < z.ergebnisse.length;
        const ok = fertig && z.ergebnisse[i];
        return '<span class="coach-punkt ' + (fertig ? (ok ? "treffer" : "fehl") : i === schritt ? "aktiv" : "") + '">' + s + '</span>';
      }).join("");
      inhalt = '<div class="coach-ziel-zeile"><span class="fb-label">' + (aktuell != null ? "FINISH " + aktuell : "GESCHAFFT") + '</span><b>' + (aktuell != null ? "Checkout " + aktuell + " in höchstens " + u.maxDarts + (u.maxDarts === 1 ? " Dart" : " Darts") : "Alle Finishes gespielt") + '</b></div>' +
        '<div class="coach-punkte">' + punkte + '</div>' +
        '<div class="coach-buttons"><button type="button" class="knopf gold gross" data-aktion="coach-checkout" data-wert="1"' + (schritt >= total ? " disabled" : "") + '>Geschafft</button>' +
        '<button type="button" class="knopf gross" data-aktion="coach-checkout" data-wert="0"' + (schritt >= total ? " disabled" : "") + '>Nicht geschafft</button></div>' +
        '<div class="knopfreihe"><button type="button" class="knopf leise" data-aktion="coach-wurf-undo"' + (schritt === 0 ? " disabled" : "") + '>Letzten zurück</button></div>' +
        '<p class="legende-klein">Ein Finish gilt als geschafft, wenn du mit höchstens ' + u.maxDarts + (u.maxDarts === 1 ? " Dart" : " Darts") + ' auf null checkst.</p>';
    }
    return '<section class="coach coach-uebung"><div class="setup-kopf">' +
      '<button type="button" class="zurueck" data-aktion="coach-lektion" data-wert="' + esc(l.id) + '" aria-label="Zurück zur Lektion">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Übung · ' + esc(l.titel) + '</p><div class="titel-zeile"><h1>' + esc(l.dauer) + '</h1></div><p class="unter">' + esc(u.beschreibung) + '</p></div></div>' +
      '<div class="karte coach-uebung-karte">' + inhalt + '</div></section>';
  }

  function coachErgebnisHtml(l) {
    const e = S.coach.ergebnis && S.coach.ergebnis.lektionId === l.id ? S.coach.ergebnis : null;
    const bestanden = !!(e && e.bestanden);
    const u = l.uebung;
    const zahlText = e
      ? (u.typ === "darts" ? e.treffer + " von " + e.anzahl + " Treffern" : e.geschafft + " von " + e.anzahl + " Finishes")
      : "";
    return '<section class="coach coach-ergebnis"><div class="setup-kopf">' +
      '<button type="button" class="zurueck" data-aktion="coach-liste" aria-label="Zurück zu den Lektionen">' + ICONS.zurueck + '</button>' +
      '<div class="setup-titel"><p class="ueber">Ergebnis · ' + esc(l.titel) + '</p><div class="titel-zeile"><h1>' + (bestanden ? "Geschafft" : "Noch nicht geschafft") + '</h1></div><p class="unter">' + esc(u.beschreibung) + '</p></div></div>' +
      '<div class="karte coach-ergebnis-karte ' + (bestanden ? "gut" : "ueben") + '">' +
        '<div class="coach-ergebnis-gross"><span>' + (e && e.quote != null ? fmtZahl(e.quote, 0) + " %" : "–") + '</span><small>' + esc(zahlText) + '</small></div>' +
        '<p class="hinweis">' + (bestanden ? (coachOffen(l) ? "Übung bestanden – dein Ergebnis wurde gespeichert." : "Übung bestanden – dein Ergebnis wurde gespeichert. Diese freie Lektion ist verbraucht; die nächste kommt wöchentlich dazu oder du öffnest mit Pro alle Lektionen ohne Limit.") : "Knapp verfehlt. Versuch es noch einmal oder wiederhole die Lektion in Ruhe.") + '</p>' +
        '<div class="knopfreihe">' +
        (coachOffen(l)
          ? '<button type="button" class="knopf gold" data-aktion="coach-uebung-start" data-wert="' + esc(l.id) + '">Nochmal</button>' +
            '<button type="button" class="knopf" data-aktion="coach-lektion" data-wert="' + esc(l.id) + '">Zur Lektion</button>'
          : '<button type="button" class="knopf gold" data-aktion="pro-oeffnen" data-wert="coach">Pro ansehen</button>') +
        '<button type="button" class="knopf leise" data-aktion="coach-liste">Zur Übersicht</button></div>' +
      '</div></section>';
  }

  function coachPaywallHtml() {
    return proHtml();
  }

  function coachLektionOeffnen(id) {
    const l = L.coachLektion(id);
    if (!l) return;
    if (!coachOffen(l)) { proOeffnen("coach"); return; }
    S.coach.lektionId = id;
    S.coach.ansicht = "lektion";
    S.coach.ergebnis = null;
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function coachUebungStarten(id) {
    const l = L.coachLektion(id);
    if (!l) return;
    if (!coachOffen(l)) { proOeffnen("coach"); return; }
    if (l.uebung.typ === "game") { coachSpielStarten(l); return; }
    S.coach.lektionId = id;
    S.coach.uebung = { lektionId: id, schritt: 0, treffer: [], ergebnisse: [] };
    S.coach.ergebnis = null;
    S.coach.ansicht = "uebung";
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function coachWurf(wert) {
    const l = L.coachLektion(S.coach.lektionId);
    const z = S.coach.uebung;
    if (!l || !z) return;
    const u = l.uebung;
    const treffer = wert === true || wert === "1" || wert === 1;
    if (u.typ === "darts") {
      if (z.schritt >= u.darts) return;
      z.treffer.push(treffer);
      z.schritt = z.treffer.length;
    } else if (u.typ === "checkout") {
      if (z.schritt >= u.scores.length) return;
      z.ergebnisse.push(treffer);
      z.schritt = z.ergebnisse.length;
    } else return;
    if (z.schritt >= (u.typ === "darts" ? u.darts : u.scores.length)) {
      coachUebungFertig(l);
      return;
    }
    render();
  }

  function coachWurfUndo() {
    const z = S.coach.uebung;
    if (!z) return;
    if (z.treffer.length) { z.treffer.pop(); z.schritt = z.treffer.length; }
    else if (z.ergebnisse.length) { z.ergebnisse.pop(); z.schritt = z.ergebnisse.length; }
    render();
  }

  function coachUebungFertig(l) {
    const z = S.coach.uebung;
    if (!z || !l) return;
    const u = l.uebung;
    const eingabe = u.typ === "darts" ? z.treffer.slice() : z.ergebnisse.slice();
    const aus = L.coachUebungAuswerten(l, eingabe);
    const jetzt = new Date().toISOString();
    S.coach.ergebnis = Object.assign({ lektionId: l.id, datum: jetzt }, aus);
    if (!S.daten.coach.erledigt) S.daten.coach.erledigt = {};
    const vorher = S.daten.coach.erledigt[l.id];
    S.daten.coach.erledigt[l.id] = {
      datum: jetzt, typ: u.typ, bestanden: aus.bestanden,
      treffer: u.typ === "darts" ? aus.treffer : undefined,
      geschafft: u.typ === "checkout" ? aus.geschafft : aus.treffer,
      anzahl: aus.anzahl, quote: aus.quote
    };
    if (vorher && vorher.bestanden && !aus.bestanden) S.daten.coach.erledigt[l.id].bestanden = true;
    if (aus.bestanden && !proAktiv()) {
      const cv = L.coachVerbrauchen(S.daten.coach, l.id, jetzt, false);
      if (cv.verbraucht) S.daten.coach = cv.coach;
    }
    const uFort = l.uebung;
    const dartsFort = uFort.typ === "darts" ? uFort.darts : (uFort.typ === "checkout" ? uFort.scores.length * uFort.maxDarts : 0);
    fortschrittErfassen(aktiverSpielerName(), { lektionen: 1, aufnahmen: 1, trainingsDarts: dartsFort, darts: dartsFort });
    S.coach.ansicht = "ergebnis";
    speichern();
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function coachSpielStarten(l) {
    if (S.fortsetzen) { toast("Bitte zuerst das gespeicherte Spiel weiterspielen oder verwerfen."); return; }
    const u = l && l.uebung;
    if (!u || u.typ !== "game" || !u.preset) return;
    const p = u.preset;
    const eigener = (S.daten.namen && S.daten.namen[0]) || "Du";
    const info = L.botInfo(p.bot);
    if (!S.daten.coach.erledigt) S.daten.coach.erledigt = {};
    S.daten.coach.erledigt[l.id] = { datum: new Date().toISOString(), typ: "game", bestanden: true, hinweis: "Matchpraxis gestartet", anzahl: 1, geschafft: 1, quote: 100 };
    if (!proAktiv()) {
      const cv = L.coachVerbrauchen(S.daten.coach, l.id, new Date().toISOString(), false);
      if (cv.verbraucht) S.daten.coach = cv.coach;
    }
    S.modus = p.modus || "x01";
    S.start = p.start || 501;
    S.doubleOut = p.doubleOut !== false;
    S.doubleIn = false;
    S.legs = p.legs || 1;
    S.kategorie = null;
    S.scorerModus = false;
    S.auswahl = [
      { name: eigener, bot: false, stufe: 0 },
      { name: p.bot, bot: true, stufe: info ? info.stufe : 3 }
    ];
    S.coach.ansicht = "liste";
    S.coach.lektionId = null;
    S.tab = "spiel";
    S.startAnsicht = "home";
    const eloVorher = S.eloAktiv;
    S.eloAktiv = false;
    speichern();
    spielStarten();
    S.eloAktiv = eloVorher;
  }

  /* ---------- Aktionen ---------- */

  function nameHinzufuegen(ziel) {
    const start = ziel === "start";
    const input = document.querySelector(start ? "#neuerName" : "#neuerTurnierName");
    const roh = input ? input.value : (start ? S.eingabeName : S.tuEingabe);
    const wert = String(roh || "").trim().replace(/\s+/g, " ").slice(0, 18);
    if (!wert) return;
    let name = S.daten.namen.find(function (n) { return n.toLowerCase() === wert.toLowerCase(); });
    if (!name) {
      name = wert;
      S.daten.namen.push(name);
    }
    if (start) {
      if (!S.auswahl.some(function (p) { return p.name.toLowerCase() === name.toLowerCase(); })) {
        if (S.auswahl.length >= 8) { toast("Höchstens 8 Spieler."); return; }
        S.auswahl.push({ name: name, bot: false, stufe: 0 });
      }
    } else if (S.tuAuswahl.indexOf(name) < 0) {
      if (S.tuAuswahl.length >= 8) { toast("Höchstens 8 Spieler."); return; }
      S.tuAuswahl.push(name);
    }
    if (start) S.eingabeName = "";
    else S.tuEingabe = "";
    speichern();
    render();
    fokussiere(start ? "#neuerName" : "#neuerTurnierName");
  }

  function nameToggle(liste, name) {
    if (liste === S.auswahl) {
      const i = S.auswahl.findIndex(function (p) { return !p.bot && p.name === name; });
      if (i >= 0) {
        S.auswahl.splice(i, 1);
        if (S.handicap) delete S.handicap[name];
      } else if (S.auswahl.length >= 8) { toast("Höchstens 8 Spieler."); return; }
      else S.auswahl.push({ name: name, bot: false, stufe: 0 });
    } else {
      const i = liste.indexOf(name);
      if (i >= 0) liste.splice(i, 1);
      else if (liste.length >= 8) { toast("Höchstens 8 Spieler."); return; }
      else liste.push(name);
    }
    render();
  }

  function botHinzufuegen(ziel) {
    const nr = Number(S.botStufe) || 2;
    if (ziel === "turnier") {
      if (S.tuAuswahl.length >= 8) { toast("Höchstens 8 Teilnehmer."); return; }
      S.tuAuswahl.push(L.botName(nr, S.tuAuswahl));
    } else {
      if (S.auswahl.length >= 8) { toast("Höchstens 8 Spieler."); return; }
      S.auswahl.push({ name: L.botName(nr, S.auswahl), bot: true, stufe: nr });
    }
    render();
  }

  function botEntfernen(ziel, name) {
    if (ziel === "turnier") S.tuAuswahl = S.tuAuswahl.filter(function (n) { return n !== name; });
    else {
      S.auswahl = S.auswahl.filter(function (p) { return !(p.bot && p.name === name); });
      if (S.handicap) delete S.handicap[name];
    }
    render();
  }

  function botAuswaehlen(ziel, name) {
    const info = L.botInfo(name);
    if (!info) return;
    if (ziel === "turnier") {
      if (S.tuAuswahl.indexOf(name) >= 0) { S.tuAuswahl = S.tuAuswahl.filter(function (n) { return n !== name; }); render(); return; }
    } else if (S.auswahl.some(function (p) { return p.bot && p.name === name; })) { botEntfernen("start", name); return; }
    if (L.botGesperrt(name, proAktiv())) { toast("Dieser Bot braucht FlightBull Pro."); proOeffnen("bots"); return; }
    if (ziel === "turnier") {
      if (S.tuAuswahl.length >= 8) { toast("Höchstens 8 Teilnehmer."); return; }
      S.tuAuswahl.push(name);
    } else {
      if (S.auswahl.length >= 8) { toast("Höchstens 8 Spieler."); return; }
      S.auswahl.push({ name: name, bot: true, stufe: info.stufe || 3 });
    }
    render();
  }

  function soloBot(ziel) {
    const standardName = S.daten.namen[0] || "Du";
    if (!S.daten.namen.length) {
      S.daten.namen.push(standardName);
      speichern();
    }
    if (ziel === "turnier") {
      if (!S.tuAuswahl.some(function (n) { return !L.istBotName(n); })) {
        if (S.tuAuswahl.length >= 8) { toast("Höchstens 8 Teilnehmer."); return; }
        S.tuAuswahl.push(standardName);
      }
      if (!S.tuAuswahl.some(function (n) { return L.istBotName(n); })) {
        [2, 1, 3].forEach(function (st) {
          if (S.tuAuswahl.length < 8 && !S.tuAuswahl.some(function (n) { const bi = L.botInfo(n); return bi && bi.stufe === st; })) {
            S.tuAuswahl.push(L.botName(st, S.tuAuswahl));
          }
        });
      }
    } else {
      if (!S.auswahl.some(function (p) { return !p.bot; })) {
        if (S.auswahl.length >= 8) { toast("Höchstens 8 Spieler."); return; }
        S.auswahl.unshift({ name: standardName, bot: false, stufe: 0 });
      }
      if (!S.auswahl.some(function (p) { return p.bot; })) {
        if (S.auswahl.length >= 8) { toast("Höchstens 8 Spieler."); return; }
        S.auswahl.push({ name: L.botName(2, S.auswahl), bot: true, stufe: 2 });
      }
    }
    render();
  }

  function verlaufLoeschen(id) {
    const g = S.daten.verlauf.find(function (x) { return x.id === id; });
    if (!g) return;
    frage("Dieses Spiel löschen?", "Löschen", function () {
      S.daten.verlauf = S.daten.verlauf.filter(function (x) { return x.id !== id; });
      speichern();
      schliesseModal();
      render();
    });
  }

  async function aktion(a, el, e) {
    if (S.zugende) {
      if (a === "zug-weiter") zugendeWeiter();
      return;
    }
    if (a === "tab") {
      const ziel = el.dataset.wert;
      if (S.tab === "spiel" && S.online && ziel !== "spiel") {
        if (!S.online.code) {
          onlinePollStopp();
          S.online = null;
          oeffneTab(ziel);
          return;
        }
        frage("Online-Raum verlassen? Ein laufendes Online-Spiel wird für dich beendet.", "Raum verlassen", function () {
          onlineVerlassen(function () { oeffneTab(ziel); });
        });
        return;
      }
      oeffneTab(ziel);
      return;
    }
    if (a === "modal-zu") { if (S.modalSchliessbar) schliesseModal(); return; }
    if (a === "bestaetigen") {
      const fn = S.bestaetigen;
      schliesseModal();
      if (fn) fn();
      return;
    }
    if (a === "toast-aktion") {
      const fn = S.toastAktion;
      $("#toast").hidden = true;
      S.toastAktion = null;
      if (fn) fn();
      return;
    }
    if (a === "wurf-oeffnen") {
      if (window.FlightBullWurf) window.FlightBullWurf.oeffnen();
      return;
    }
    if (a && a.indexOf("wurf-") === 0) {
      if (window.FlightBullWurf) window.FlightBullWurf.aktion(a, el);
      return;
    }

    if (!S.daten) return;

    if (a === "design-set") {
      const id = designGueltig(el.dataset.wert);
      if (!id) return;
      S.daten.einstellungen.design = id;
      S.designOverride = null;
      try {
        const u = new URL(location.href);
        if (u.searchParams.has("design")) {
          u.searchParams.delete("design");
          history.replaceState(null, "", u.toString());
        }
      } catch (e) {}
      speichern();
      render();
      toast("Design: " + designName(id));
      return;
    }
    if (a === "scorer-oeffnen") {
      S.scorerModus = false;
      S.startAnsicht = "scorer";
      S.kategorie = null;
      S.tab = "spiel";
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "scorer-verbinden" || a === "scorer-test") { await scorerVerbinden(); return; }
    if (a === "scorer-trennen") { scorerTrennen(); return; }
    if (a === "scorer-kalibrieren") { await scorerKalibrieren(); return; }
    if (a === "scorer-referenz") { await scorerReferenz(); return; }
    if (a === "scorer-testwurf") { await scorerTestwurf(el.dataset.wert); return; }
    if (a === "scorer-vorschau") { await scorerVorschauLaden(); return; }
    if (a === "scorer-messwerte") { await scorerMesswerteLaden(); return; }
    if (a === "scorer-spiel") {
      S.scorerModus = true;
      S.startAnsicht = "setup";
      S.kategorie = null;
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "modus") {
      const id = el.dataset.wert;
      const erlaubt = SPIEL_MODI.concat(["clock-doppel"]);
      if (S.startAnsicht === "home" || S.startAnsicht === "kat") S.scorerModus = false;
      S.modus = erlaubt.indexOf(id) >= 0 ? id : "x01";
      S.mult = 1;
      S.startAnsicht = S.modus === "cricket" ? "variante" : "setup";
      render();
      fbAnsichtRein();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "cricket-variante") {
      S.modus = "cricket";
      S.cricketVariante = el.dataset.wert === "cutthroat" ? "cutthroat" : "standard";
      S.startAnsicht = "setup";
      render();
      fbAnsichtRein();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "cricket-variante-set") {
      S.cricketVariante = el.dataset.wert === "cutthroat" ? "cutthroat" : "standard";
      render();
      return;
    }
    if (a === "clock-variante") {
      S.clockNurDoppel = el.dataset.wert === "doppel";
      if (S.modus === "clock-doppel") S.modus = "clock";
      render();
      return;
    }
    if (a === "verfehlt") {
      S.verfehlt121 = el.dataset.wert === "bleiben" ? "bleiben" : "zurueck";
      render();
      return;
    }
    if (a === "kategorie") {
      if (!KATEGORIEN[el.dataset.wert]) return;
      S.scorerModus = false;
      S.kategorie = el.dataset.wert;
      S.startAnsicht = "kat";
      render();
      fbAnsichtRein();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "start-zurueck") {
      if (S.startAnsicht === "bots") {
        S.startAnsicht = "home";
        render();
        try { window.scrollTo(0, 0); } catch (e) {}
        return;
      }
      if (S.startAnsicht === "scorer") {
        S.startAnsicht = "home";
        S.kategorie = null;
        S.scorerModus = false;
      } else if (S.startAnsicht === "setup") {
        if (S.scorerModus) {
          S.startAnsicht = "scorer";
        } else if (S.modus === "cricket") {
          S.startAnsicht = "variante";
        } else {
          let kat = null;
          if (S.kategorie && KATEGORIEN[S.kategorie] && KATEGORIEN[S.kategorie].modi.indexOf(S.modus) >= 0) kat = S.kategorie;
          if (!kat) kat = kategorieVonModus(S.modus);
          if (kat) {
            S.kategorie = kat;
            S.startAnsicht = "kat";
          } else {
            S.startAnsicht = "home";
            S.scorerModus = false;
          }
        }
      } else {
        S.startAnsicht = "home";
        S.kategorie = null;
        S.scorerModus = false;
      }
      render();
      fbAnsichtRein();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "bot-stufe") { S.botStufe = Number(el.dataset.wert) || 2; render(); return; }
    if (a === "bot-add") { botHinzufuegen(el.dataset.ziel || "start"); return; }
    if (a === "bot-entfernen") { botEntfernen("start", el.dataset.wert); return; }
    if (a === "tu-bot-entfernen") { botEntfernen("turnier", el.dataset.wert); return; }
    if (a === "solo-bot") { soloBot(el.dataset.ziel || "start"); return; }
    if (a === "startwert") {
      S.start = Number(el.dataset.wert) || 501;
      Object.keys(S.handicap || {}).forEach(function (n) {
        const h = S.handicap[n];
        if (!h) return;
        if (h.start != null && h.start >= S.start) h.start = null;
        if (h.start == null && !h.extraDarts) delete S.handicap[n];
      });
      render();
      return;
    }
    if (a === "double-out") { S.doubleOut = !S.doubleOut; render(); return; }
    if (a === "double-in") { S.doubleIn = !S.doubleIn; render(); return; }
    if (a === "legs") { S.legs = Number(el.dataset.wert); render(); return; }
    if (a === "elo-toggle") {
      S.eloAktiv = !S.eloAktiv;
      S.daten.einstellungen.elo = S.eloAktiv;
      speichern();
      render();
      return;
    }
    if (a === "wurfbild-toggle") {
      if (!S.daten || !S.daten.einstellungen) return;
      S.daten.einstellungen.wurfbild = !S.daten.einstellungen.wurfbild;
      speichern();
      render();
      return;
    }
    if (a === "ton-toggle") {
      if (!S.daten || !S.daten.einstellungen) return;
      S.daten.einstellungen.ton = !S.daten.einstellungen.ton;
      speichern();
      render();
      toast(S.daten.einstellungen.ton ? "Ton an: kurzer Ton bei 180 und neuem besten Leg." : "Ton aus.");
      return;
    }
    if (a === "zuschauer-kopieren") { await zuschauerKopieren(); return; }
    if (a === "backup-export") { backupExportModal(); return; }
    if (a === "backup-import") { backupImportModal("", ""); return; }
    if (a === "backup-datei") { backupDateiSpeichern(); return; }
    if (a === "backup-kopieren") { await backupKopieren(); return; }
    if (a === "backup-datei-waehlen") { backupDateiWaehlen(); return; }
    if (a === "backup-einlesen") {
      const ta = $("#backupImportText");
      backupImportPruefen(ta ? ta.value : "");
      return;
    }
    if (a === "backup-uebernehmen") { backupUebernehmen(); return; }
    if (a === "h2h-waehler") { S.h2hGegner = el.dataset.wert || ""; render(); return; }
    if (a === "plan-erledigt") {
      const plan = L.trainingsplan(S.daten.verlauf || [], { spieler: aktiverSpielerName() });
      const f = L.trainingsplanFortschritt(plan, S.daten.trainingsplan);
      const id = el.dataset.wert;
      const neu = !f.erledigt[id];
      S.daten.trainingsplan = L.trainingsplanSetzeErledigt(plan, S.daten.trainingsplan, id, neu);
      speichern();
      render();
      toast(neu ? "Als erledigt markiert – Fortschritt gespeichert." : "Wieder offen.");
      return;
    }
    if (a === "plan-spiel") {
      const modus = el.dataset.wert;
      if (["clock-doppel", "clock", "catch40", "training121"].indexOf(modus) < 0) return;
      S.modus = modus;
      S.clockNurDoppel = modus === "clock-doppel";
      S.mult = 1;
      S.scorerModus = false;
      S.kategorie = "training";
      S.tab = "spiel";
      S.startAnsicht = "setup";
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "turnier-elo") { S.tuElo = !S.tuElo; render(); return; }
    if (a === "spiel-elo") { spielEloUmschalten(); return; }
    if (a === "online-oeffnen") { onlineSeiteOeffnen(); return; }
    if (a === "online-zurueck") {
      if (S.online && S.online.code) {
        frage("Online-Raum verlassen?", "Raum verlassen", function () { onlineVerlassen(); });
      } else {
        onlinePollStopp();
        S.online = null;
        S.startAnsicht = "home";
        render();
      }
      return;
    }
    if (a === "online-modus") {
      if (S.online && ONLINE_MODI.some(function (m) { return m.id === el.dataset.wert; })) S.online.modus = el.dataset.wert;
      render();
      return;
    }
    if (a === "online-cricket-variante") {
      if (S.online) S.online.cricketVariante = el.dataset.wert === "cutthroat" ? "cutthroat" : "standard";
      render();
      return;
    }
    if (a === "online-clock-variante") {
      if (S.online) S.online.clockNurDoppel = el.dataset.wert === "doppel";
      render();
      return;
    }
    if (a === "online-verfehlt") {
      if (S.online) S.online.verfehlt121 = el.dataset.wert === "bleiben" ? "bleiben" : "zurueck";
      render();
      return;
    }
    if (a === "online-elo") { if (S.online) S.online.elo = !S.online.elo; render(); return; }
    if (a === "online-erstellen") { await onlineErstellen(); return; }
    if (a === "online-beitreten") { await onlineBeitreten(); return; }
    if (a === "online-kopieren") { await onlineKopieren(); return; }
    if (a === "online-starten") { await onlineSpielStarten(); return; }
    if (a === "online-revanche" || a === "online-neue-runde") { await onlineRevanche(); return; }
    if (a === "sieg-online-revanche") { await onlineRevanche(); return; }
    if (a === "online-speichern") { onlineErgebnisSpeichern(); return; }
    if (a === "online-verlassen") {
      if (S.online && S.online.code) {
        frage("Online-Raum verlassen?", "Raum verlassen", function () { onlineVerlassen(); });
      } else {
        onlinePollStopp();
        S.online = null;
        S.startAnsicht = "home";
        render();
      }
      return;
    }
    if (a === "online-server-aendern") {
      if (S.online) {
        S.online.serverBearbeiten = true;
        S.online.serverUrl = onlineBasis();
        render();
        fokussiere("#onlineServer");
      }
      return;
    }
    if (a === "online-server-speichern") { onlineServerUebernehmen(); return; }
    if (a === "online-server-standard") {
      if (S.online) {
        onlineServerSpeichern("");
        S.online.serverUrl = "";
        S.online.serverBearbeiten = false;
        S.online.serverStatus = "";
        S.online.serverMeldung = "";
        render();
        onlinePruefen();
      }
      return;
    }
    if (a === "sieg-online-speichern") { onlineErgebnisSpeichern(); schliesseModal(); return; }
    if (a === "sieg-online-verlassen") { schliesseModal(); onlineVerlassen(); return; }
    if (a === "name-toggle") { nameToggle(S.auswahl, el.dataset.wert); return; }
    if (a === "tu-name-toggle") { nameToggle(S.tuAuswahl, el.dataset.wert); return; }
    if (a === "name-add") { nameHinzufuegen("start"); return; }
    if (a === "tu-name-add") { nameHinzufuegen("turnier"); return; }
    if (a === "spiel-starten") { spielStarten(); return; }
    if (a === "weiter-spielen") { await weiterSpielen(); return; }
    if (a === "weiter-verwerfen") { weiterVerwerfen(); return; }
    if (a === "weiter-lokal") { weiterLokalAusOnline(); return; }
    if (a === "weiter-online-pruefen") { await onlineWiederherstellen(); return; }
    if (a === "spiel-abbrechen") { spielAbbrechen(); return; }
    if (a === "spiel-einstellungen") { if (S.mehrOffen) { S.mehrOffen = false; render(); } zeigeSpielEinstellungen(); return; }
    if (a === "spiel-mehr") { S.mehrOffen = true; render(); return; }
    if (a === "spiel-mehr-zu") { S.mehrOffen = false; render(); return; }
    if (a === "spiel-mehr-stop") { return; }
    if (a === "hc-auto") {
      S.hcAuto = S.hcAuto !== false ? false : true;
      render();
      toast(S.hcAuto ? "Automatisches Handicap aus Elo an." : "Automatisches Handicap aus – Startrest manuell einstellbar.");
      return;
    }
    if (a === "spiel-option") { spielOptionUmschalten(el.dataset.wert); return; }
    if (a === "spiel-wurfbild") { spielWurfbildUmschalten(); return; }
    if (a === "spiel-beenden") { if (S.mehrOffen) { S.mehrOffen = false; render(); } schliesseModal(); spielAbbrechen(); return; }
    if (a === "info") { zeigeInfo(el.dataset.wert); return; }
    if (a === "mult") {
      if (onlineAktiv() && onlinePausiert()) { toast("Pausiert – Verbindung unterbrochen. Das Spiel geht automatisch weiter."); return; }
      const m = Number(el.dataset.wert);
      if (m === 2 || m === 3) S.mult = S.mult === m ? 1 : m;
      else S.mult = 1;
      render();
      return;
    }

    if (a === "wurf") {
      haptik(8);
      wurfEingeben({ segment: Number(el.dataset.seg), mult: Number(el.dataset.mult) });
      return;
    }
    if (a === "daneben") { haptik(8); wurfEingeben({ daneben: true }); return; }
    if (a === "undo") { haptik(6); undo(); return; }
    if (a === "sprach-start") { sprachStarten(); return; }
    if (a === "sprach-lang") {
      S.sprache.lang = el.dataset.wert === "en-US" ? "en-US" : "de-DE";
      render();
      return;
    }
    if (a === "sprach-korrigieren") { sprachKorrigieren(); return; }
    if (a === "mini-toggle") {
      S.miniAktiv = !S.miniAktiv;
      render();
      if (S.miniAktiv) toast("Mini-Ansicht an – bleibt sichtbar, auch in anderen Bereichen.");
      return;
    }
    if (a === "mini-kopieren") { await miniKopieren(); return; }
    if (a === "mini-teilen") { await miniTeilen(); return; }
    if (a === "aufwaerm-start") { aufwaermStart(); return; }
    if (a === "aufwaerm-treffer") { aufwaermWurf(true); return; }
    if (a === "aufwaerm-daneben") { aufwaermWurf(false); return; }
    if (a === "aufwaerm-ende") { aufwaermEnde(); return; }
    if (a === "aufwaerm-verlassen") { aufwaermVerlassen(); return; }
    if (a === "set-add") {
      const input = $("#dartSetName");
      const roh = input ? input.value : S.setEingabe;
      const name = String(roh || "").trim().replace(/\s+/g, " ").slice(0, 28);
      S.setEingabe = String(roh || "");
      if (!name) { toast("Bitte einen Namen für das Dart-Set eingeben."); return; }
      if (S.daten.dartSets.some(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })) {
        toast("Ein Dart-Set mit diesem Namen gibt es schon.");
        return;
      }
      if (S.daten.dartSets.length >= 20) { toast("Mehr als 20 Dart-Sets gehen nicht."); return; }
      const neu = { id: "set-" + Date.now().toString(36) + Math.floor(Math.random() * 1000), name: name, art: S.setArt === "leih" ? "leih" : "eigen" };
      S.daten.dartSets.push(neu);
      S.dartSetWahl = neu.id;
      S.setEingabe = "";
      S.setArt = "eigen";
      speichern();
      render();
      toast("Dart-Set angelegt: " + name);
      return;
    }
    if (a === "set-art") {
      const ds = S.daten.dartSets.find(function (x) { return x.id === el.dataset.wert; });
      if (!ds) return;
      ds.art = ds.art === "leih" ? "eigen" : "leih";
      speichern();
      render();
      toast(ds.name + ": " + (ds.art === "leih" ? "geliehen" : "eigene Darts"));
      return;
    }
    if (a === "set-loeschen") {
      const ds = S.daten.dartSets.find(function (x) { return x.id === el.dataset.wert; });
      if (!ds) return;
      frage("Dart-Set „" + ds.name + "“ löschen? Frühere Spiele im Verlauf behalten den Namen.", "Löschen", function () {
        S.daten.dartSets = S.daten.dartSets.filter(function (x) { return x.id !== ds.id; });
        if (S.dartSetWahl === ds.id) S.dartSetWahl = S.daten.dartSets[0] ? S.daten.dartSets[0].id : "";
        speichern();
        render();
        toast("Dart-Set gelöscht.");
      });
      return;
    }
    if (a === "online-liga-neu") {
      const o = S.online;
      if (!o || !o.raum || !o.host) { toast("Nur der Gastgeber verwaltet die Liga."); return; }
      frage("Neue Saison in der Online-Liga starten? Die bisherige Tabelle wird zurückgesetzt.", "Neue Saison", function () {
        onlineLigaAktion({ neu: true });
      });
      return;
    }
    if (a === "online-liga-punkte") {
      onlineLigaAktion({ punkteSieg: Number(el.dataset.wert) === 3 ? 3 : 2 });
      return;
    }
    if (a === "team-generator") { oeffneTeamGenerator(); return; }
    if (a === "team-name-toggle") {
      namenFuerTeams();
      const n = el.dataset.wert;
      if (!n) return;
      const i = S.teamAuswahl.indexOf(n);
      if (i >= 0) S.teamAuswahl.splice(i, 1);
      else if (S.teamAuswahl.length < 12) S.teamAuswahl.push(n);
      else { toast("Höchstens 12 Spieler pro Team-Mix."); return; }
      S.teamErgebnis = null;
      modal(teamGeneratorModalHtml(), true, true);
      return;
    }
    if (a === "team-modus") {
      S.teamModus = el.dataset.wert === "staerke" ? "staerke" : "zufall";
      if (S.teamErgebnis && S.teamErgebnis.modus !== S.teamModus) S.teamErgebnis = null;
      modal(teamGeneratorModalHtml(), true, true);
      return;
    }
    if (a === "team-mischen") { teamMischenAktion(); return; }
    if (a === "turnier-teilen") { oeffneTurnierTeilen(); return; }
    if (a === "turnier-link-kopieren") { await turnierTeilenKopieren("link"); return; }
    if (a === "turnier-code-kopieren") { await turnierTeilenKopieren("code"); return; }
    if (a === "turnier-code-laden") { oeffneTurnierCodeLaden(); return; }
    if (a === "turnier-code-import") { turnierCodeImportieren(); return; }
    if (a === "gross-auf") {
      const sp = aktivesSpiel();
      if (!sp) return;
      S.grossAnzeige = true;
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "gross-zu") { S.grossAnzeige = false; render(); return; }
    if (a === "aufnahme-korrektur") { zeigeKorrekturListe(); return; }
    if (a === "korr-waehlen") { korrWaehlen(el.dataset.wert); return; }
    if (a === "korr-wurf") { korrWurf(el.dataset.seg, el.dataset.mult); return; }
    if (a === "korr-daneben") { korrDaneben(); return; }
    if (a === "korr-weg") { korrWeg(Number(el.dataset.wert)); return; }
    if (a === "korr-mult") {
      if (S.korrektur) { S.korrektur.mult = Number(el.dataset.wert) || 1; korrEditorModal(); }
      return;
    }
    if (a === "korr-zurueck") { zeigeKorrekturListe(); return; }
    if (a === "korr-speichern") { korrSpeichern(); return; }
    if (a === "heat-spieler") { S.heatSpieler = el.dataset.wert; render(); return; }
    if (a === "elo-spieler") { S.eloSpieler = el.dataset.wert; render(); return; }
    if (a === "leg-match") { S.legMatch = el.dataset.wert; render(); return; }
    if (a === "scannen") { if (S.mehrOffen) { S.mehrOffen = false; render(); } await scannen(); return; }
    if (a === "live-scannen") { if (S.mehrOffen) { S.mehrOffen = false; render(); } await liveStarten(); return; }
    if (a === "live-foto") { schliesseModal(); await scannen(); return; }
    if (a === "live-pause") { livePauseUmschalten(); return; }
    if (a === "live-ausrichten") { liveAusrichtenStarten(); return; }
    if (a === "live-aus") { schliesseModal(); return; }
    if (a === "live-kalib-undo") { liveKalibUndo(); return; }
    if (a === "live-kalib-abbrechen") { liveAusrichtenAbbrechen(); return; }
    if (a === "live-kalib-save") { await liveKalibSpeichern(); return; }
    if (a === "live-kalib-neu") { liveAusrichtenStarten(); return; }
    if (a === "live-ref-save") { await liveReferenzSpeichern(); return; }
    if (a === "live-pruefen-verwerfen") { livePruefenVerwerfen(); return; }
    if (a === "live-pruefen-eintragen") { livePruefenEintragen(); return; }

    if (a === "ergebnis-teilen") { await ergebnisTeilen(); return; }
    if (a === "bild-speichern") { await bildSpeichernAktion(); return; }
    if (a === "ergebnis-kopieren") { await ergebnisKopieren(); return; }
    if (a === "ergebnis-zurueck") { ergebnisKarteZurueck(); return; }
    if (a === "sieg-weiter") { spielAbschliessen(); toast("Ergebnis im Verlauf gespeichert."); return; }
    if (a === "sieg-pokal") { spielAbschliessen(false); toast("Ergebnis im Bracket übernommen."); return; }
    if (a === "sieg-turnier") { spielAbschliessen(false); S.tab = "turnier"; render(); const nrT = S.neueRekorde; S.neueRekorde = null; toast("Ergebnis gespeichert." + (nrT && nrT.length ? " Neuer Rekord: " + nrT.map(function (r) { return r.titel + " (" + r.deltaText + ")"; }).join(", ") + "." : "")); return; }
    if (a === "sieg-neu") { spielAbschliessen(false); S.tab = "spiel"; render(); const nrN = S.neueRekorde; S.neueRekorde = null; toast("Ergebnis gespeichert." + (nrN && nrN.length ? " Neuer Rekord: " + nrN.map(function (r) { return r.titel + " (" + r.deltaText + ")"; }).join(", ") + "." : "")); return; }
    if (a === "sieg-revanche") { spielRevanche(); return; }
    if (a === "sieg-undo") { undo(); return; }
    if (a === "gewinn-weiter") { gewinnWeiterspielen(); return; }
    if (a === "gewinn-neue-runde") { gewinnNeueRunde(); return; }
    if (a === "gewinn-ende") { zeigeSieg(); return; }

    if (a === "scan-entfernen") {
      if (S.scan) {
        S.scan.darts.splice(Number(el.dataset.idx), 1);
        scanModal();
      }
      return;
    }
    if (a === "scan-hoch" || a === "scan-runter") {
      if (S.scan) {
        const i = Number(el.dataset.idx);
        const j = a === "scan-hoch" ? i - 1 : i + 1;
        if (j >= 0 && j < S.scan.darts.length) {
          const t = S.scan.darts[i];
          S.scan.darts[i] = S.scan.darts[j];
          S.scan.darts[j] = t;
          scanModal();
        }
      }
      return;
    }
    if (a === "scan-uebernehmen") {
      if (S.scan) {
        const darts = S.scan.darts.slice();
        S.scan = null;
        dartsUebernehmen(darts, "Kamera: " + (darts.length ? darts.map(L.dartLabel).join(", ") : "alle daneben"));
      }
      return;
    }
    if (a === "scan-daneben") {
      S.scan = null;
      dartsUebernehmen([], "Alle daneben");
      return;
    }

    if (a === "zu-einstellungen" || a === "zu-kamera") {
      schliesseModal();
      S.tab = "einstellungen";
      render();
      infoLaden(true);
      kameraStatus(true);
      return;
    }

    if (a === "turnier-format") { S.tuFormat = el.dataset.wert; render(); return; }
    if (a === "turnier-bestof") { S.tuBestOf = Number(el.dataset.wert); render(); return; }
    if (a === "turnier-starten") { turnierStarten(); return; }
    if (a === "match-starten") { matchStarten(el.dataset.wert); return; }
    if (a === "turnier-loeschen") {
      const t = S.daten.turnier;
      if (!t) return;
      if (S.daten.laufendesSpiel && S.daten.laufendesSpiel.turnier && S.daten.laufendesSpiel.turnier.id === t.id) {
        toast("Erst das laufende Spiel beenden.");
        return;
      }
      frage("Turnier „" + t.name + "“ löschen?", "Löschen", function () {
        S.daten.turnier = null;
        speichern();
        render();
      });
      return;
    }
    if (a === "turnier-neu") {
      frage("Neues Turnier anlegen? Das alte Turnier wird aus der Ansicht entfernt.", "Neues Turnier", function () {
        S.daten.turnier = null;
        S.tuAuswahl = [];
        S.tuName = "";
        S.tuEingabe = "";
        speichern();
        render();
      });
      return;
    }

    if (a === "verlauf-oeffnen" || a === "replay-oeffnen") { replayStarten(el.dataset.wert); return; }
    if (a === "verlauf-details") { verlaufDetail(el.dataset.wert); return; }
    if (a === "verlauf-loeschen") { verlaufLoeschen(el.dataset.wert); return; }
    if (a === "replay-schliessen") { replayStopp(); S.replay = null; render(); fbAnsichtRein(); try { window.scrollTo(0, 0); } catch (e) {} return; }
    if (a === "replay-anfang") { replayStopp(); replaySetIndex(0); return; }
    if (a === "replay-zurueck") { replayStopp(); const g = replayFinden(); const rep = g ? L.spielReplay(g) : null; if (rep && rep.ok) replaySetIndex((S.replay ? S.replay.index : 0) - 1); return; }
    if (a === "replay-vor") { replayStopp(); const g = replayFinden(); const rep = g ? L.spielReplay(g) : null; if (rep && rep.ok) replaySetIndex((S.replay ? S.replay.index : 0) + 1); return; }
    if (a === "replay-ende") { replayStopp(); const g = replayFinden(); const rep = g ? L.spielReplay(g) : null; if (rep && rep.ok) replaySetIndex(rep.frames.length - 1); return; }
    if (a === "replay-play") { replayPlayToggle(); return; }
    if (a === "replay-sprung") { replayStopp(); replaySetIndex(Number(el.dataset.wert) || 0); return; }

    if (a === "bot-waehlen") { botAuswaehlen(el.dataset.ziel || "start", el.dataset.wert); return; }

    if (a === "coach-liste") { S.coach.ansicht = "liste"; S.coach.lektionId = null; S.coach.ergebnis = null; render(); try { window.scrollTo(0, 0); } catch (e) {} return; }
    if (a === "coach-lektion") { coachLektionOeffnen(el.dataset.wert); return; }
    if (a === "coach-uebung-start") { coachUebungStarten(el.dataset.wert); return; }
    if (a === "coach-wurf" || a === "coach-checkout") { coachWurf(el.dataset.wert); return; }
    if (a === "coach-wurf-undo") { coachWurfUndo(); return; }
    if (a === "coach-paywall") { S.coach.lektionId = null; S.coach.ansicht = "liste"; proOeffnen("coach"); return; }
    if (a === "coach-paywall-zu") { S.coach.ansicht = S.coach.lektionId ? "lektion" : "liste"; render(); try { window.scrollTo(0, 0); } catch (e) {} return; }
    if (a === "coach-pro-freischalten") { proLokalSetzen(true, "Pro lokal aktiv – alle Lektionen sind offen."); return; }
    if (a === "coach-pro-aus") { proLokalSetzen(false); return; }
    if (a === "ich-pro-toggle") { proLokalSetzen(!proAktiv()); return; }
    if (a === "pro-oeffnen") { proOeffnen(el.dataset.wert || ""); return; }
    if (a === "pro-zurueck") { S.proSeite = false; render(); try { window.scrollTo(0, 0); } catch (e) {} return; }
    if (a === "pro-zum-spiel") { S.proSeite = false; oeffneTab("spiel"); return; }
    if (a === "pro-ziel") {
      const z = el.dataset.wert || "spiel";
      S.proSeite = false;
      if (z === "bots") {
        S.tab = "spiel";
        S.startAnsicht = "setup";
        S.kategorie = null;
        S.scorerModus = false;
        S.botKatalogOffen = true;
        render();
        try { window.scrollTo(0, 0); } catch (e) {}
        return;
      }
      oeffneTab(z);
      return;
    }
    if (a === "pro-lokal-toggle") { proLokalSetzen(!proAktiv()); return; }
    if (a === "wrapped-pro") { wrappedSchliessen(); proOeffnen("wrapped"); return; }
    if (a === "eigener-bot-neu") { eigenerBotFormOeffnen(); return; }
    if (a === "eigener-bot-bauen") { eigenerBotBauenAusForm(); return; }
    if (a === "eigener-bot-loeschen") { eigenerBotLoeschen(el.dataset.wert || ""); return; }
    if (a === "export-pdf" || a === "export-csv") { exportDatei(a === "export-pdf" ? "pdf" : "csv"); return; }
    if (a === "ich-name-speichern") {
      const feld = $("#ichName");
      const alt = aktiverSpielerName();
      if (feld) spielerUmbenennen(alt, feld.value);
      return;
    }
    if (a === "ich-reset") {
      frage("Alle Daten zurücksetzen?", "Alles zurücksetzen", async function () {
        S.daten = normalisiere({ version: 1, namen: [], einstellungen: { kamera: { art: "webcam", index: 0, url: "" } }, laufendesSpiel: null, verlauf: [], turnier: null });
        try { localStorage.removeItem(KEY); localStorage.removeItem(KEY_LAUFEND); } catch (e) {}
        S.auswahl = []; S.tuAuswahl = []; S.eingabeName = ""; S.wrapped = null; S.rekordSpieler = ""; S.heatSpieler = null;
        S.coach = { ansicht: "liste", lektionId: null, uebung: null, ergebnis: null };
        S.daily = { ansicht: "liste", stufe: "leicht", darts: [], mult: 1, ergebnis: null };
        S.verlaufFilter = { spieler: "", modus: "", ergebnis: "" };
        S.statFilter = { spieler: "", dartSet: "", modus: "", zeitraum: "gesamt", gegner: "" };
        S.backupImport = null; S.korrektur = null; S.zugende = null; S.replay = null; S.exportInfo = null; S.proSeite = false; S.proFokus = "";
        S.saison = { ansicht: "liste", detailId: null, form: null, partieId: null };
        S.pokal = { ansicht: "liste", detailId: null, form: null, frageOffen: false };
        render();
        await speichernJetzt();
        render();
        toast("Alle Daten wurden zurückgesetzt.");
      });
      return;
    }

    if (a === "drills-oeffnen") { drillsOeffnen(); return; }
    if (a === "drills-zurueck") { drillsLeeren(); S.startAnsicht = "home"; render(); try { window.scrollTo(0, 0); } catch (e) {} return; }
    if (a === "drill-start") { drillStarten(el.dataset.wert); return; }
    if (a === "drill-wurf") {
      const seg = Number(el.dataset.seg) || 0;
      const mult = Number(el.dataset.mult) || 0;
      haptik(8);
      drillWurfEingeben(seg <= 0 || mult <= 0 ? { daneben: true } : { segment: seg, mult: mult });
      return;
    }
    if (a === "drill-mult") { drillsState().mult = Number(el.dataset.wert) || 1; render(); return; }
    if (a === "drill-undo") { haptik(6); drillUndo(); return; }
    if (a === "drill-abbrechen") { drillAbbrechen(); return; }
    if (a === "drill-nochmal") { drillStarten(drillsState().drill); return; }
    if (a === "drill-zurueck") { drillsZurueckListe(); return; }
    if (a === "wochenziel-waehlen") {
      S.daten.wochenziele = L.wochenzielSetzen(S.daten.wochenziele, el.dataset.wert, null, { jetzt: new Date() });
      const r = L.wochenzielPruefen(S.daten, { jetzt: new Date() });
      S.daten.wochenziele = r.wochenziele;
      speichern();
      render();
      toast("Wochenziel: " + r.fortschritt.name + (r.fortschritt.erfuellt ? " – diese Woche schon geschafft!" : " – " + r.fortschritt.restText + "."));
      return;
    }
    if (a === "form-spieler") { S.formSpieler = el.dataset.wert || ""; render(); return; }
    if (a === "daily-oeffnen") {
      S.tab = "spiel";
      S.startAnsicht = "daily";
      S.daily = { ansicht: "liste", stufe: "leicht", darts: [], mult: 1, ergebnis: null };
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "daily-zurueck") {
      const d = dailyState();
      if (d.ansicht === "training") d.ansicht = "aufgabe";
      else if (d.ansicht === "aufgabe" || d.ansicht === "ergebnis") d.ansicht = "liste";
      else S.startAnsicht = "home";
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "daily-stufe") {
      const d = dailyState();
      d.stufe = ["leicht", "mittel", "schwer"].indexOf(el.dataset.wert) >= 0 ? el.dataset.wert : "leicht";
      d.darts = [];
      d.mult = 1;
      d.ergebnis = null;
      d.ansicht = "aufgabe";
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "daily-mult") { dailyState().mult = Number(el.dataset.wert) || 1; render(); return; }
    if (a === "daily-wurf") {
      const d = dailyState();
      const auf = L.dailyAufgaben(heuteDatum());
      const st = auf.stufen[d.stufe];
      if (!st || d.darts.length >= st.maxDarts) return;
      const seg = Number(el.dataset.seg) || 0;
      const mult = Number(el.dataset.mult) || 1;
      d.darts.push(seg ? { segment: seg, mult: mult, daneben: false } : { daneben: true });
      if (d.darts.length >= st.maxDarts) { dailyAbgebenAnzeigen(); return; }
      render();
      return;
    }
    if (a === "daily-undo") { const d = dailyState(); d.darts.pop(); render(); return; }
    if (a === "daily-training") { dailyState().ansicht = "training"; render(); try { window.scrollTo(0, 0); } catch (e) {} return; }
    if (a === "daily-eingabe") { dailyState().ansicht = "aufgabe"; render(); try { window.scrollTo(0, 0); } catch (e) {} return; }
    if (a === "daily-abgeben") {
      const d = dailyState();
      if (!d.darts.length) return;
      dailyAbgebenAnzeigen();
      return;
    }
    if (a === "daily-nochmal") { const d = dailyState(); d.darts = []; d.mult = 1; d.ergebnis = null; d.ansicht = "aufgabe"; render(); try { window.scrollTo(0, 0); } catch (e) {} return; }
    if (a === "daily-weiter") {
      const d = dailyState();
      const idx = L.DAILY_STUFEN.findIndex(function (x) { return x.key === d.stufe; });
      const next = L.DAILY_STUFEN[idx + 1];
      if (next) { d.stufe = next.key; d.darts = []; d.mult = 1; d.ergebnis = null; d.ansicht = "aufgabe"; }
      else d.ansicht = "liste";
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "wochenliga-oeffnen") { modal(wochenligaHtml(), true, true); return; }
    if (a === "tagesziel-speichern" || a === "tagesziel-quick") {
      const tzAlt = L.normalisiereTagesziel(S.daten.tagesziel);
      const spielerEl = $("#tageszielSpieler");
      const artEl = $("#tageszielArt");
      const zielEl = $("#tageszielZiel");
      const spieler = spielerEl ? spielerEl.value : (tzAlt.spieler || aktiverSpielerName());
      const art = a === "tagesziel-quick" ? (el.dataset.art || tzAlt.art) : (artEl ? artEl.value : tzAlt.art);
      const ziel = a === "tagesziel-quick" ? Number(el.dataset.ziel) : (zielEl ? Number(zielEl.value) : tzAlt.ziel);
      S.daten.tagesziel = L.normalisiereTagesziel({ spieler: spieler, art: art, ziel: ziel });
      S.daten.wochenliga.spieler = S.daten.tagesziel.spieler || aktiverSpielerName();
      wochenligaPruefen(false);
      speichern();
      render();
      toast("Tagesziel gespeichert: " + S.daten.tagesziel.ziel + " " + (L.TAGESZIEL_ARTEN.find(function (x) { return x.key === S.daten.tagesziel.art; }) || {}).einheit + ".");
      return;
    }
    if (a === "wrapped-oeffnen" || a === "wrapped-erstellen") { wrappedOeffnen(); return; }
    if (a === "wrapped-zu" || a === "wrapped-schliessen") { wrappedSchliessen(); return; }
    if (a === "wrapped-vor") { wrappedWeiter(1); return; }
    if (a === "wrapped-zurueck") { wrappedWeiter(-1); return; }
    if (a === "wrapped-teilen") { await wrappedTeilen(); return; }
    if (a === "wrapped-sprache") { wrappedSpracheSetzen(el.dataset.wert); return; }
    if (a === "pokal-oeffnen") { pokalOeffnen(); return; }
    if (a === "pokal-zurueck") {
      const st = pokalState();
      if (st.ansicht === "detail") { st.ansicht = "liste"; st.detailId = null; }
      else if (st.ansicht === "neu") { st.ansicht = "liste"; st.form = null; }
      else { S.startAnsicht = "home"; }
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "pokal-neu") {
      const st = pokalState();
      if (pokalListe().length >= L.POKAL_ANZAHL_MAX) { toast("Maximal " + L.POKAL_ANZAHL_MAX + " Turniere gespeichert. Lösche zuerst ein altes."); return; }
      st.ansicht = "neu";
      st.form = pokalFormNeu();
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "pokal-form-abbruch") {
      const st = pokalState();
      st.ansicht = "liste";
      st.form = null;
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "pokal-groesse") {
      const st = pokalState();
      if (!st.form) return;
      const w = Number(el.dataset.wert) === 8 ? 8 : 4;
      st.form.groesse = w;
      if (st.form.teilnehmer.length > w) { st.form.teilnehmer = st.form.teilnehmer.slice(0, w); toast("Auf " + w + " Teilnehmer gekürzt."); }
      render();
      return;
    }
    if (a === "pokal-bestof") {
      const st = pokalState();
      if (!st.form) return;
      const w = [1, 3, 5].indexOf(Number(el.dataset.wert)) >= 0 ? Number(el.dataset.wert) : 1;
      st.form.bestOf = w;
      render();
      return;
    }
    if (a === "pokal-teilnehmer") {
      const st = pokalState();
      if (!st.form) return;
      const name = el.dataset.wert || "";
      if (!name) return;
      const f = st.form;
      const groesse = Number(f.groesse) === 8 ? 8 : 4;
      if (f.teilnehmer.indexOf(name) >= 0) { f.teilnehmer = f.teilnehmer.filter(function (n) { return n !== name; }); render(); return; }
      if (f.teilnehmer.length >= groesse) { toast("Schon " + groesse + " Teilnehmer gewählt – erst jemanden entfernen."); return; }
      f.teilnehmer.push(name);
      render();
      return;
    }
    if (a === "pokal-teilnehmer-weg") {
      const st = pokalState();
      if (!st.form) return;
      const name = el.dataset.wert || "";
      st.form.teilnehmer = st.form.teilnehmer.filter(function (n) { return n !== name; });
      render();
      return;
    }
    if (a === "pokal-name-add") { pokalNameHinzufuegen(); return; }
    if (a === "pokal-bot-modal") {
      const st = pokalState();
      if (!st.form) return;
      const groesse = Number(st.form.groesse) === 8 ? 8 : 4;
      if (st.form.teilnehmer.length >= groesse) { toast("Schon " + groesse + " Teilnehmer gewählt – erst jemanden entfernen."); return; }
      pokalBotModalOeffnen();
      return;
    }
    if (a === "pokal-bot-wahl") {
      const st = pokalState();
      if (!st.form) return;
      const name = el.dataset.wert || "";
      if (!L.botInfo(name)) { toast("Bot nicht gefunden."); return; }
      if (L.botGesperrt(name, proAktiv())) { schliesseModal(); toast("Dieser Bot braucht FlightBull Pro."); proOeffnen("bots"); return; }
      const groesse = Number(st.form.groesse) === 8 ? 8 : 4;
      if (st.form.teilnehmer.indexOf(name) < 0) {
        if (st.form.teilnehmer.length >= groesse) { toast("Schon " + groesse + " Teilnehmer gewählt."); return; }
        st.form.teilnehmer.push(name);
      }
      schliesseModal();
      render();
      return;
    }
    if (a === "pokal-anlegen") { pokalAnlegen(); return; }
    if (a === "pokal-detail") {
      const p = pokalFinden(el.dataset.wert);
      if (!p) { toast("Turnier nicht gefunden."); return; }
      const st = pokalState();
      st.ansicht = "detail";
      st.detailId = p.id;
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      if (L.pokalOffeneBots(p).length) pokalBotsSpielen(p.id);
      return;
    }
    if (a === "pokal-spielen") { pokalMatchStarten(el.dataset.wert || ""); return; }
    if (a === "pokal-speichern") {
      const st = pokalState();
      const id = el.dataset.wert || st.detailId;
      if (pokalSpeichern(id)) {
        if (!$("#modal").hidden) schliesseModal();
        render();
        toast("Turnier gespeichert.");
      }
      return;
    }
    if (a === "pokal-verwerfen") {
      const st = pokalState();
      const id = el.dataset.wert || st.detailId;
      const p = pokalFinden(id);
      if (!p) return;
      const direkt = !!st.frageOffen;
      st.frageOffen = false;
      const weg = function () {
        S.daten.pokale = pokalListe().filter(function (x) { return x.id !== id; });
        st.ansicht = "liste";
        st.detailId = null;
        speichern();
        render();
        try { window.scrollTo(0, 0); } catch (e) {}
        toast("Turnier nicht gespeichert.");
      };
      if (direkt) { schliesseModal(); weg(); return; }
      frage("Turnier „" + p.name + "“ nicht speichern? Es wird dann gelöscht.", "Nicht speichern", weg);
      return;
    }
    if (a === "pokal-loeschen") {
      const id = el.dataset.wert || pokalState().detailId;
      const p = pokalFinden(id);
      if (!p) return;
      frage("K.o.-Turnier „" + p.name + "“ löschen? Bracket und Ergebnisse sind dann weg.", "Löschen", function () {
        S.daten.pokale = pokalListe().filter(function (x) { return x.id !== id; });
        const st = pokalState();
        st.ansicht = "liste";
        st.detailId = null;
        speichern();
        render();
        try { window.scrollTo(0, 0); } catch (e) {}
        toast("Turnier gelöscht.");
      });
      return;
    }
    if (a === "pokal-karte") { pokalTeilen(el.dataset.wert || (S.pokal && S.pokal.detailId)); return; }
    if (a === "saison-oeffnen") { saisonOeffnen(); return; }
    if (a === "saison-zurueck") {
      const st = saisonState();
      if (st.ansicht === "detail") { st.ansicht = "liste"; st.detailId = null; }
      else if (st.ansicht === "neu") { st.ansicht = "liste"; st.form = null; }
      else { S.startAnsicht = "home"; }
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "saison-neu") {
      const st = saisonState();
      st.ansicht = "neu";
      st.form = saisonFormNeu();
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "saison-form-abbruch") {
      const st = saisonState();
      st.ansicht = "liste";
      st.form = null;
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "saison-modus") {
      const st = saisonState();
      if (st.form) { st.form.startwert = Number(el.dataset.wert) === 301 ? 301 : 501; render(); }
      return;
    }
    if (a === "saison-doubleout") {
      const st = saisonState();
      if (st.form) { st.form.doubleOut = !st.form.doubleOut; render(); }
      return;
    }
    if (a === "saison-spieler") {
      const st = saisonState();
      if (!st.form) return;
      const name = el.dataset.wert || "";
      const i = st.form.spieler.indexOf(name);
      if (i >= 0) st.form.spieler.splice(i, 1);
      else if (st.form.spieler.length >= 8) { toast("Höchstens 8 Spieler."); return; }
      else st.form.spieler.push(name);
      render();
      return;
    }
    if (a === "saison-name-add") { saisonNameHinzufuegen(); return; }
    if (a === "saison-anlegen") {
      const st = saisonState();
      const f = st.form || saisonFormNeu();
      const nameEl = document.querySelector("#saisonName");
      const startEl = document.querySelector("#saisonStart");
      const endeEl = document.querySelector("#saisonEnde");
      let neu;
      try {
        neu = L.saisonErstellen({
          name: nameEl ? nameEl.value : f.name,
          start: startEl ? startEl.value : f.start,
          ende: endeEl ? endeEl.value : f.ende,
          startwert: f.startwert,
          doubleOut: f.doubleOut,
          spieler: f.spieler
        });
      } catch (err) {
        toast(err && err.message ? err.message : "Bitte Eingaben prüfen.");
        return;
      }
      S.daten.saisons = L.normalisiereSaisons(saisonListe().concat([neu]));
      st.detailId = neu.id;
      st.ansicht = "detail";
      st.form = null;
      speichern();
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      toast("Saison „" + neu.name + "“ angelegt: " + neu.partien.length + " Partien im Spielplan.");
      return;
    }
    if (a === "saison-detail") {
      const st = saisonState();
      const s = saisonFinden(el.dataset.wert);
      if (!s) { toast("Saison nicht gefunden."); return; }
      st.detailId = s.id;
      st.ansicht = "detail";
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (a === "saison-loeschen") {
      const id = el.dataset.wert || saisonState().detailId;
      const s = saisonFinden(id);
      if (!s) return;
      frage("Saison „" + s.name + "“ löschen? Tabelle und Spielplan sind dann weg.", "Löschen", function () {
        S.daten.saisons = saisonListe().filter(function (x) { return x.id !== id; });
        const st = saisonState();
        st.ansicht = "liste";
        st.detailId = null;
        speichern();
        render();
        try { window.scrollTo(0, 0); } catch (e) {}
        toast("Saison gelöscht.");
      });
      return;
    }
    if (a === "saison-eintragen") { saisonEintragenOeffnen(el.dataset.wert || ""); return; }
    if (a === "saison-eintrag-speichern") {
      const st = saisonState();
      const s = saisonFinden(st.detailId);
      const p = s && (s.partien || []).find(function (x) { return x.id === st.partieId; });
      if (!s || !p) { schliesseModal(); return; }
      const rohHeim = saisonZahlAusFeld("saisonLegsHeim");
      const rohGast = saisonZahlAusFeld("saisonLegsGast");
      if (rohHeim === "" || rohGast === "") { toast("Bitte die Legs für beide Spieler eintragen."); return; }
      const lh = Number(rohHeim), lg = Number(rohGast);
      if (!Number.isInteger(lh) || !Number.isInteger(lg) || lh < 0 || lg < 0 || lh > 30 || lg > 30) { toast("Bitte ganze Zahlen von 0 bis 30 eintragen."); return; }
      if (lh + lg === 0) { toast("Ein Ergebnis braucht mindestens ein Leg."); return; }
      const sh = saisonSchnittAusFeld("saisonSchnittHeim");
      const sg = saisonSchnittAusFeld("saisonSchnittGast");
      if (sh === false || sg === false) { toast("Der 3-Dart-Schnitt muss zwischen 0 und 180 liegen."); return; }
      const ergebnis = { legsHeim: lh, legsGast: lg, schnittHeim: sh, schnittGast: sg, quelle: "manuell", spielId: null, beendet: new Date().toISOString() };
      function anwenden() {
        const akt = saisonFinden(st.detailId);
        if (!akt) return;
        const neu = L.saisonPartieEintragen(akt, st.partieId, ergebnis);
        if (!neu) { toast("Das hat nicht geklappt."); return; }
        S.daten.saisons = saisonListe().map(function (x) { return x.id === neu.id ? neu : x; });
        speichern();
        render();
        toast("Partie gespeichert: " + p.heim + " " + lh + " : " + lg + " " + p.gast + ".");
      }
      if (p.ergebnis) {
        frage("Diese Partie ist schon eingetragen (" + p.ergebnis.legsHeim + " : " + p.ergebnis.legsGast + "). Neu eintragen und ersetzen?", "Ersetzen", anwenden);
      } else {
        schliesseModal();
        anwenden();
      }
      return;
    }
    if (a === "saison-aus-leg") { saisonAusLegOeffnen(el.dataset.wert || ""); return; }
    if (a === "saison-leg-uebernehmen") {
      const st = saisonState();
      const s = saisonFinden(st.detailId);
      const spielId = el.dataset.spiel || "";
      const partieId = el.dataset.wert || st.partieId;
      const spiel = (S.daten.verlauf || []).find(function (g) { return g.id === spielId; });
      const p = s && (s.partien || []).find(function (x) { return x.id === partieId; });
      if (!s || !p || !spiel) { toast("Das Leg wurde nicht gefunden."); return; }
      const e = L.saisonErgebnisFuerPartie(s, partieId, spiel);
      if (!e) { toast("Dieses Leg passt nicht mehr zur Saison."); return; }
      function anwenden() {
        const akt = saisonFinden(st.detailId);
        if (!akt) return;
        const neu = L.saisonPartieEintragen(akt, partieId, e);
        if (!neu) { toast("Das hat nicht geklappt."); return; }
        S.daten.saisons = saisonListe().map(function (x) { return x.id === neu.id ? neu : x; });
        speichern();
        render();
        toast("Leg übernommen: " + p.heim + " " + e.legsHeim + " : " + e.legsGast + " " + p.gast + ".");
      }
      const schonAnders = L.saisonSpielVerwendet(s, spielId, partieId);
      if (p.ergebnis && schonAnders) {
        frage("Diese Partie ist schon eingetragen, und das Leg steckt schon in der Partie " + schonAnders.heim + " gegen " + schonAnders.gast + ". Neu eintragen und ersetzen?", "Ersetzen", anwenden);
      } else if (schonAnders) {
        frage("Dieses Leg steckt schon in der Partie " + schonAnders.heim + " gegen " + schonAnders.gast + ". Trotzdem noch für " + p.heim + " gegen " + p.gast + " eintragen?", "Trotzdem eintragen", anwenden);
      } else if (p.ergebnis) {
        frage("Diese Partie ist schon eingetragen (" + p.ergebnis.legsHeim + " : " + p.ergebnis.legsGast + "). Neu eintragen und ersetzen?", "Ersetzen", anwenden);
      } else {
        schliesseModal();
        anwenden();
      }
      return;
    }
    if (a === "saison-partie-loeschen") {
      const st = saisonState();
      const s = saisonFinden(st.detailId);
      const p = s && (s.partien || []).find(function (x) { return x.id === el.dataset.wert; });
      if (!s || !p || !p.ergebnis) return;
      frage("Ergebnis " + p.heim + " " + p.ergebnis.legsHeim + " : " + p.ergebnis.legsGast + " " + p.gast + " leeren?", "Leeren", function () {
        const akt = saisonFinden(st.detailId);
        if (!akt) return;
        const neu = L.saisonPartieLeeren(akt, p.id);
        if (!neu) return;
        S.daten.saisons = saisonListe().map(function (x) { return x.id === neu.id ? neu : x; });
        speichern();
        render();
        toast("Partie geleert.");
      });
      return;
    }
    if (a === "saison-karte") { await saisonTeilen(el.dataset.wert || saisonState().detailId); return; }
    if (a === "rekord-spieler") { S.rekordSpieler = el.dataset.wert || ""; render(); return; }
    if (a === "rekord-modus") { S.rekordModus = el.dataset.wert || ""; render(); return; }
    if (a === "rekorde-teilen") { await rekordeTeilen(); return; }
    if (a === "bots-oeffnen") { S.startAnsicht = "bots"; S.botFilter = "alle"; render(); try { window.scrollTo(0, 0); } catch (e) {} return; }
    if (a === "bots-filter") { S.botFilter = el.dataset.wert || "alle"; render(); return; }
    if (a === "karte-oeffnen") { botKarteGrossOeffnen(el.dataset.wert); return; }
    if (a === "live-erstellen") { await liveErstellen(); return; }
    if (a === "live-beitreten") { await liveBeitreten(); return; }
    if (a === "live-kopieren") { const okK = await kopiereText(S.live ? S.live.code : ""); toast(okK ? "Lobby-Code kopiert." : "Lobby-Code: " + (S.live ? S.live.code : "")); return; }
    if (a === "live-vollbild") {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch (e) { toast("Vollbild ist hier nicht verfügbar."); }
      return;
    }
    if (a === "live-start") { liveFrageStarten(); return; }
    if (a === "live-aufloesen") { liveAufloesen(); return; }
    if (a === "live-weiter") { liveWeiter(); return; }
    if (a === "live-nochmal") { liveNochmal(); return; }
    if (a === "live-ende") { liveEnde(); return; }
    if (a === "live-antwort") { liveAntwort(Number(el.dataset.wert)); return; }
    if (a === "live-verlassen") { await liveVerlassen(); return; }

    if (a === "kamera-art") {
      const neu = el.dataset.wert === "usb" ? "usb" : el.dataset.wert === "handy" ? "handy" : "webcam";
      S.daten.einstellungen.kamera.art = neu;
      S.kameraUrl = S.daten.einstellungen.kamera.url || "";
      S.kamera = null;
      speichern();
      render();
      if (neu === "webcam" || neu === "usb") await kameraSuchen(neu, true);
      else {
        await kameraAnwenden();
        await kameraStatus(true);
      }
      return;
    }
    if (a === "kamera-suchen") { await kameraSuchen(S.daten.einstellungen.kamera.art, true); return; }
    if (a === "kamera-speichern") { await kameraSpeichern(); return; }
    if (a === "kamera-testen") { await kameraTesten(); return; }
    if (a === "kamera-vorschau") { kameraVorschau(); return; }
    if (a === "kamera-einrichten") { await kameraEinrichten(); return; }
    if (a === "kamera-stopp") {
      kameraStop();
      toast("Kamera gestoppt.");
      await kameraStatus(true);
      return;
    }
    if (a === "kalib-undo") {
      if (S.kalib && S.kalib.punkte.length) { S.kalib.punkte.pop(); kalibModal(); }
      return;
    }
    if (a === "kalib-speichern") { await kalibSpeichern(); return; }
    if (a === "kalib-neu") {
      if (S.kalib) {
        if (HANDY) {
          const bild = await handyFotoMitFehler();
          if (!bild) return;
          S.kalib = { punkte: [], schritt: "punkte", groesse: [0, 0], bild: bild };
          kalibModal();
          return;
        }
        S.kalib.punkte = [];
        S.kalib.schritt = "punkte";
        kalibModal();
      }
      return;
    }
    if (a === "referenz-aufnehmen") { await referenzAufnehmen(true); return; }
    if (a === "kalib-fertig") {
      schliesseModal();
      await kameraStatus(true);
      toast("Kamera ist eingerichtet.");
      return;
    }
    if (a === "kamera-referenz") {
      frage("Alle Darts aus dem Board nehmen und das leere Board aufnehmen?", "Aufnehmen", function () {
        referenzAufnehmen(false);
      });
      return;
    }
    if (a === "kamera-reset") {
      frage("Kamera-Einrichtung und Referenz löschen?", "Löschen", async function () {
        try {
          await fetch("api/kamera/zuruecksetzen", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
          toast("Kamera wurde zurückgesetzt.");
          await kameraStatus(true);
        } catch (err) {
          toast("Das hat nicht geklappt.");
        }
      });
      return;
    }
  }

  /* ---------- Ereignisse ---------- */

  document.addEventListener("click", function (e) {
    if (e.target && e.target.id === "liveKalibBild") {
      liveKalibKlick(e);
      return;
    }
    if (e.target && e.target.id === "kalibBild") {
      kalibKlick(e);
      return;
    }
    const el = e.target.closest ? e.target.closest("[data-aktion]") : null;
    if (!el) return;
    Promise.resolve(aktion(el.dataset.aktion, el, e)).catch(function () {
      toast("Das hat nicht geklappt.");
    });
  });

  document.addEventListener("toggle", function (e) {
    if (e.target && e.target.classList && e.target.classList.contains("bot-katalog")) S.botKatalogOffen = !!e.target.open;
  }, true);
  document.addEventListener("input", function (e) {
    const id = e.target.id;
    if (id === "saisonName" && S.saison && S.saison.form) S.saison.form.name = e.target.value;
    else if (id === "saisonStart" && S.saison && S.saison.form) S.saison.form.start = e.target.value;
    else if (id === "saisonEnde" && S.saison && S.saison.form) S.saison.form.ende = e.target.value;
    else if (id === "saisonNeuerSpieler" && S.saison && S.saison.form) S.saison.form.neuerName = e.target.value;
    else if (id === "pokalName" && S.pokal && S.pokal.form) S.pokal.form.name = e.target.value;
    else if (id === "pokalNeuerName" && S.pokal && S.pokal.form) S.pokal.form.neuerName = e.target.value;
    else if (id === "neuerName") S.eingabeName = e.target.value;
    else if (id === "neuerTurnierName") S.tuEingabe = e.target.value;
    else if (id === "turnierName") S.tuName = e.target.value;
    else if (id === "dartSetName") S.setEingabe = e.target.value;
    else if (id === "turnierCodeEingabe") S.tuCodeEingabe = e.target.value;
    else if (id === "kameraUrl") S.kameraUrl = e.target.value;
    else if (id === "onlineName" && S.online) S.online.nameEingabe = e.target.value;
    else if (id === "onlineCode" && S.online) {
      const bereinigt = String(e.target.value || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      if (e.target.value !== bereinigt) e.target.value = bereinigt;
      S.online.codeEingabe = bereinigt;
    }
    else if (id === "liveCode" && S.online) {
      const bereinigt = String(e.target.value || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      if (e.target.value !== bereinigt) e.target.value = bereinigt;
      S.online.liveCode = bereinigt;
    }
  });

  document.addEventListener("change", function (e) {
    const id = e.target.id;
    const ds = e.target && e.target.dataset ? e.target.dataset : {};
    if (id === "liveGeraetWahl") {
      liveKameraWechseln(e.target.value).catch(function () { toast("Kamera-Wechsel hat nicht geklappt."); });
      return;
    }
    if (id === "ichSpieler") {
      const n = e.target.value;
      if (n) { S.daten.tagesziel = L.normalisiereTagesziel(Object.assign({}, S.daten.tagesziel, { spieler: n })); S.daten.wochenliga.spieler = n; speichern(); render(); }
      return;
    }
    if (id === "verlaufFilterSpieler") { S.verlaufFilter.spieler = e.target.value; if (!S.verlaufFilter.spieler) S.verlaufFilter.ergebnis = ""; render(); return; }
    if (id === "verlaufFilterModus") { S.verlaufFilter.modus = e.target.value; render(); return; }
    if (id === "verlaufFilterErgebnis") { S.verlaufFilter.ergebnis = e.target.value; render(); return; }
    if (id === "statSpieler") { S.statFilter.spieler = e.target.value; if (S.statFilter.gegner === S.statFilter.spieler) S.statFilter.gegner = ""; render(); return; }
    if (id === "statDartSet") { S.statFilter.dartSet = e.target.value; render(); return; }
    if (id === "statModus") { S.statFilter.modus = e.target.value; render(); return; }
    if (id === "statZeitraum") { S.statFilter.zeitraum = e.target.value || "gesamt"; render(); return; }
    if (id === "statGegner") { S.statFilter.gegner = e.target.value; render(); return; }
    if (id === "replaySlider") { replayStopp(); replaySetIndex(Number(e.target.value) || 0); return; }
    if (id === "replayTempo") { if (S.replay) { S.replay.tempo = Number(e.target.value) || 1; if (S.replay.laeuft) { if (S.replayTimer) clearTimeout(S.replayTimer); render(); replayTick(); } } return; }
    if (id === "dartSetWahl") {
      S.dartSetWahl = e.target.value || "";
      S.geistWahl = "";
      render();
      return;
    }
    if (id === "geistWahl") {
      S.geistWahl = e.target.value || "";
      return;
    }
    if (id === "tageszielSpieler" || id === "tageszielArt" || id === "tageszielZiel") {
      const tzAlt = L.normalisiereTagesziel(S.daten.tagesziel);
      const spielerEl = $("#tageszielSpieler");
      const artEl = $("#tageszielArt");
      const zielEl = $("#tageszielZiel");
      S.daten.tagesziel = L.normalisiereTagesziel({
        spieler: spielerEl ? spielerEl.value : tzAlt.spieler,
        art: artEl ? artEl.value : tzAlt.art,
        ziel: zielEl ? Number(zielEl.value) : tzAlt.ziel
      });
      S.daten.wochenliga.spieler = S.daten.tagesziel.spieler || aktiverSpielerName();
      wochenligaPruefen(false);
      speichern();
      render();
      return;
    }
    if (id === "dartSetArt") {
      S.setArt = e.target.value === "leih" ? "leih" : "eigen";
      return;
    }
    if (ds.onlineLigaPunkte != null) {
      onlineLigaAktion({ punkteSieg: Number(e.target.value) === 3 ? 3 : 2 });
      return;
    }
    if (ds.hcStart != null) {
      const name = ds.hcStart;
      const h = handicapFuer(name);
      const start = e.target.value ? Number(e.target.value) : null;
      if (S.hcAuto !== false) {
        const v = hcEloVorschlag();
        const autoRest = v && v.ok && v.spieler[name] && v.spieler[name].vorgabe > 0 ? v.spieler[name].startRest : null;
        if (autoRest != null && start !== autoRest) S.hcAuto = false;
      }
      const neu = { start: start != null && start < S.start ? start : null, extraDarts: h.extraDarts };
      if (neu.start == null && !neu.extraDarts) delete S.handicap[name];
      else S.handicap[name] = neu;
      render();
      return;
    }
    if (ds.hcExtra != null) {
      const name = ds.hcExtra;
      const man = S.handicap && S.handicap[name];
      const manStart = man && man.start != null && man.start < S.start ? man.start : null;
      const extra = Math.max(0, Math.min(2, Number(e.target.value) || 0));
      const neu = { start: manStart, extraDarts: extra };
      if (neu.start == null && !neu.extraDarts) delete S.handicap[name];
      else S.handicap[name] = neu;
      render();
      return;
    }
    if (ds.onlineHcStart != null) {
      onlineHandicapSetzen(ds.onlineHcStart, "start", e.target.value ? Number(e.target.value) : null);
      return;
    }
    if (ds.onlineHcExtra != null) {
      onlineHandicapSetzen(ds.onlineHcExtra, "extra", Number(e.target.value) || 0);
      return;
    }
    if (id === "kameraIndex" || id === "kameraUrl") {
      const alt = S.daten.einstellungen.kamera;
      S.daten.einstellungen.kamera = {
        art: alt.art,
        index: id === "kameraIndex" ? Number(e.target.value) || 0 : alt.index,
        url: id === "kameraUrl" ? e.target.value.trim() : (S.kameraUrl || alt.url)
      };
      S.kameraUrl = S.daten.einstellungen.kamera.url;
      speichern();
      kameraAnwenden().then(function () { return kameraStatus(true); });
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && window.FlightBullWurf && window.FlightBullWurf.istOffen()) {
      e.preventDefault();
      window.FlightBullWurf.schliessen();
      return;
    }
    if (e.key === "Tab" && modalTabFalle(e)) return;
    if (e.key === "Enter" && e.target && e.target.id === "neuerName") {
      e.preventDefault();
      nameHinzufuegen("start");
    } else if (e.key === "Enter" && e.target && e.target.id === "pokalNeuerName") {
      e.preventDefault();
      pokalNameHinzufuegen();
    } else if (e.key === "Enter" && e.target && e.target.id === "saisonNeuerSpieler") {
      e.preventDefault();
      saisonNameHinzufuegen();
    } else if (e.key === "Enter" && e.target && e.target.id === "neuerTurnierName") {
      e.preventDefault();
      nameHinzufuegen("turnier");
    } else if (e.key === "Enter" && e.target && e.target.id === "dartSetName") {
      e.preventDefault();
      aktion("set-add", e.target, e);
    } else if (e.key === "Enter" && e.target && e.target.id === "onlineCode") {
      e.preventDefault();
      onlineBeitreten();
    } else if (e.key === "Enter" && e.target && e.target.id === "liveCode") {
      e.preventDefault();
      liveBeitreten();
    } else if (e.key === "Escape" && S.wrapped) {
      wrappedSchliessen();
    } else if (e.key === "Enter" && e.target && e.target.id === "onlineServer") {
      e.preventDefault();
      onlineServerUebernehmen();
    } else if (e.key === "Escape" && !$("#modal").hidden && S.modalSchliessbar) {
      schliesseModal();
    } else if (e.key === "Escape" && S.grossAnzeige) {
      S.grossAnzeige = false;
      render();
    }
  });

  document.addEventListener("visibilitychange", function () {
    wakeLockAktualisieren();
    if (document.visibilityState === "hidden" && S.daten && S.timer) {
      speichernSofortSync();
    } else if (document.visibilityState === "visible" && S.online && S.online.code && S.online.ansicht !== "start") {
      // Nach dem Zurückkehren in die App sofort den neuesten Stand holen.
      onlineAbrufen();
    } else if (document.visibilityState === "visible" && S.live && S.live.code) {
      liveAbrufen();
    }
  });

  window.addEventListener("pageshow", function () {
    if (S.fortsetzen) {
      try { window.scrollTo(0, 0); } catch (e) {}
    }
    wakeLockAktualisieren();
  });

  window.addEventListener("pagehide", function () {
    if (window.FlightBullWurf) window.FlightBullWurf.aufraeumen();
    scorerStreamBeenden();
    if (S.daten && S.timer) speichernSofortSync();
  });

  window.addEventListener("beforeunload", function () {
    if (window.FlightBullWurf) window.FlightBullWurf.aufraeumen();
    scorerStreamBeenden();
    if (S.daten && S.timer) speichernSofortSync();
  });

  /* ---------- Runde 2.9: Weiterspielen, Bildschirm wach, Elo-Verlauf ---------- */

  let wakeLockSentinel = null;
  let wakeLockAngefragt = false;
  let wakeBridgeZuletzt = null;

  function wakeLockSollAn() {
    try {
      if (typeof document === "undefined" || document.visibilityState === "hidden") return false;
      if (!S.daten || S.fortsetzen) return false;
      if (S.tab !== "spiel" || S.live || S.aufwaermAktiv) return false;
      if (S.online && !onlineAktiv()) return false;
      const modalEl = document.getElementById("modal");
      if (modalEl && !modalEl.hidden) return false;
      const spiel = aktivesSpiel();
      if (!spiel || spiel.sieger != null) return false;
      if (S.online && onlinePausiert()) return false;
      return true;
    } catch (e) {
      return false;
    }
  }

  // Hält den Bildschirm nur während eines sichtbaren, laufenden Spiels wach.
  // Fehler und fehlende Unterstützung werden still ignoriert (keine Meldung).
  function wakeLockAktualisieren() {
    const soll = wakeLockSollAn();
    try {
      const bridge = window.FlightBullAndroid;
      if (bridge && typeof bridge.bildschirmWach === "function") {
        if (wakeBridgeZuletzt !== soll) {
          wakeBridgeZuletzt = soll;
          bridge.bildschirmWach(!!soll);
        }
      }
    } catch (e) {}
    try {
      if (!navigator.wakeLock || typeof navigator.wakeLock.request !== "function") return;
      if (soll && !wakeLockSentinel && !wakeLockAngefragt) {
        wakeLockAngefragt = true;
        let anfrage;
        try { anfrage = navigator.wakeLock.request("screen"); } catch (e) { wakeLockAngefragt = false; return; }
        if (!anfrage || typeof anfrage.then !== "function") { wakeLockAngefragt = false; return; }
        anfrage.then(function (sentinel) {
          wakeLockAngefragt = false;
          if (!sentinel) return;
          if (!wakeLockSollAn()) {
            try { const r = sentinel.release(); if (r && typeof r.catch === "function") r.catch(function () {}); } catch (e) {}
            return;
          }
          wakeLockSentinel = sentinel;
          try {
            if (typeof sentinel.addEventListener === "function") {
              sentinel.addEventListener("release", function () {
                if (wakeLockSentinel === sentinel) wakeLockSentinel = null;
              });
            }
          } catch (e) {}
        }).catch(function () {
          wakeLockAngefragt = false;
        });
      } else if (!soll && wakeLockSentinel) {
        const sentinel = wakeLockSentinel;
        wakeLockSentinel = null;
        try { const r = sentinel.release(); if (r && typeof r.catch === "function") r.catch(function () {}); } catch (e) {}
      }
    } catch (e) {}
  }
  window.__dartWakeLockAktualisieren = wakeLockAktualisieren;

  function datumKurz(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
  }

  function weiterWert(p, spiel) {
    if (!p) return "–";
    if (spiel.modus === "clock") return L.UHR_ZIELE[p.ziel] != null ? L.UHR_ZIELE[p.ziel] : "✓";
    if (spiel.modus === "killer") return p.leben > 0 ? p.leben : "✕";
    if (spiel.modus === "training121") return p.fertig ? "✓" : p.ziel;
    if (spiel.modus === "catch40") return p.gesamt || 0;
    return p.punkte;
  }

  function weiterWertLabel(spiel) {
    if (spiel.modus === "killer") return "Leben";
    if (spiel.modus === "clock") return "Ziel";
    if (spiel.modus === "cricket") return spiel.einstellungen && spiel.einstellungen.variante === "cutthroat" ? "Strafpunkte" : "Punkte";
    if (spiel.modus === "shanghai" || spiel.modus === "bobs27" || spiel.modus === "catch40") return "Punkte";
    if (spiel.modus === "training121") return "Ziel";
    return "Rest";
  }

  function weiterStatText(p, spiel) {
    const st = (p && p.stats) || {};
    const darts = Number(st.darts) || 0;
    const avg = darts ? ((Number(st.punkte) || 0) * 3 / darts).toFixed(1).replace(".", ",") : "–";
    const co = (Number(st.checkouts) || 0) + "/" + (Number(st.checkoutVersuche) || 0);
    return "Ø " + avg + " · Checkouts " + co + " · 180: " + (Number(st.genau180) || 0) + " · Darts " + darts;
  }

  function weiterHandicapText(spiel) {
    const e = spiel.einstellungen || {};
    if (!e.handicap) return "";
    const teile = [];
    const auto = spiel.handicapAuto;
    if (auto && auto.quelle === "elo" && Number(auto.vorgabe) > 0) {
      teile.push("Elo-Unterschied " + auto.eloDiff + " → Vorgabe " + auto.vorgabe);
    }
    (spiel.spieler || []).forEach(function (p) {
      const start = p.startPunkte != null ? p.startPunkte : p.handicapStart;
      const extra = Number(p.extraDarts) || 0;
      const t = [];
      if (start != null && e.start && Number(start) !== Number(e.start)) t.push("Start " + start);
      if (extra > 0) t.push((3 + extra) + " Darts");
      if (t.length) teile.push(p.name + ": " + t.join(", "));
    });
    return "Handicap · ohne Elo" + (teile.length ? " · " + teile.join(" · ") : "");
  }

  function weiterLetzteWuere(spiel) {
    const teile = [];
    const la = spiel.letzteAufnahme;
    if (la && Array.isArray(la.darts) && la.darts.length) {
      const p = spiel.spieler[la.spieler];
      teile.push((p ? p.name + ": " : "") + la.darts.map(function (d) { return L.dartLabel(d); }).join(" · "));
    }
    const akt = spiel.spieler[spiel.aktiv];
    if (Array.isArray(spiel.aufnahme) && spiel.aufnahme.length) {
      teile.push((akt ? akt.name + ": " : "") + spiel.aufnahme.map(function (d) { return L.dartLabel(d); }).join(" · "));
    }
    return teile.length ? teile.join(" · ") : "Noch kein Wurf";
  }

  function weiterKarteHtml() {
    const f = S.fortsetzen;
    if (!f) return "";
    const spiel = f.quelle === "online" && f.o && f.o.raum && f.o.raum.spiel ? f.o.raum.spiel : f.spiel;
    if (!spiel || !Array.isArray(spiel.spieler) || !spiel.spieler.length) return "";
    const onlineWeg = f.quelle === "online-weg";
    const istOnline = f.quelle === "online" || onlineWeg;
    const pAktiv = spiel.spieler[spiel.aktiv] || spiel.spieler[0];
    const badge = onlineWeg
      ? "Raum " + (f.code || "–") + (f.retry ? " nicht erreichbar" : " beendet")
      : (istOnline ? "Online · " + (f.code || "") : "Lokal gespeichert");
    const modusText = L.modusName(spiel) + " · " + regelnKurz(spiel) + (spiel.einstellungen && spiel.einstellungen.legs > 1 ? " · Leg " + (spiel.leg || 1) + " von " + spiel.einstellungen.legs : "");
    const hcText = weiterHandicapText(spiel);
    const zeilen = spiel.spieler.map(function (p, i) {
      const label = weiterWertLabel(spiel);
      const legs = Number(p.legs) || 0;
      return '<div class="fb-weiter-spieler-zeile' + (i === spiel.aktiv ? " aktiv" : "") + '">' +
        '<div class="fb-weiter-spieler-name"><strong>' + esc(p.name) + (i === spiel.aktiv ? ' <span class="fb-weiter-dran">am Zug</span>' : "") + (p.bot ? ' <span class="bot-tag">Bot</span>' : "") + '</strong>' +
          '<small>' + esc(weiterStatText(p, spiel)) + '</small></div>' +
        '<div class="fb-weiter-wert"><b>' + esc(String(weiterWert(p, spiel))) + '</b><small>' + esc(label + " · " + legs + (legs === 1 ? " Leg" : " Legs")) + '</small></div>' +
      '</div>';
    }).join("");
    const knoepfe = onlineWeg
      ? '<button type="button" class="knopf gold" data-aktion="weiter-lokal">Lokal weiterspielen</button>' +
        (f.retry ? '<button type="button" class="knopf" data-aktion="weiter-online-pruefen">Erneut versuchen</button>' : "") +
        '<button type="button" class="knopf leise" data-aktion="weiter-verwerfen">Verwerfen</button>'
      : '<button type="button" class="knopf gold" data-aktion="weiter-spielen">Weiterspielen</button>' +
        '<button type="button" class="knopf leise" data-aktion="weiter-verwerfen">Verwerfen</button>';
    return '<section class="fb-weiter-karte" role="region" aria-label="Weiterspielen">' +
      '<div class="fb-weiter-kopf"><div>' +
        '<p class="ueber">' + (onlineWeg ? "Online-Spiel gespeichert" : "Weiterspielen") + '</p>' +
        '<h2>' + esc(L.modusName(spiel)) + (onlineWeg ? " · Raum beendet" : " · läuft noch") + '</h2>' +
        '<p class="fb-weiter-sub">' + esc(spiel.spieler.map(function (p) { return p.name; }).join(" · ")) + '</p>' +
      '</div><span class="fb-weiter-badge' + (istOnline ? " online" : "") + '">' + esc(badge) + '</span></div>' +
      (onlineWeg && f.hinweis ? '<p class="fb-weiter-hinweis" role="alert">' + esc(f.hinweis) + '</p>' : "") +
      '<p class="fb-weiter-zeile"><span>Modus</span><b>' + esc(modusText) + '</b></p>' +
      '<p class="fb-weiter-zeile"><span>Am Zug</span><b>' + esc(pAktiv ? pAktiv.name + (pAktiv.bot ? " (Bot)" : "") : "–") + '</b></p>' +
      '<p class="fb-weiter-zeile"><span>Letzte Würfe</span><b>' + esc(weiterLetzteWuere(spiel)) + '</b></p>' +
      '<p class="fb-weiter-zeile"><span>Handicap</span><b>' + esc(hcText || "Kein Handicap") + '</b></p>' +
      '<div class="fb-weiter-spieler">' + zeilen + '</div>' +
      '<p class="fb-weiter-stat-hinweis">Statistik aus dem laufenden Spiel (Ø, Checkouts, 180er, Darts) – nach dem Spielende zählt sie wie gewohnt in Verlauf und Statistik.</p>' +
      '<div class="fb-weiter-knoepfe">' + knoepfe + '</div>' +
    '</section>';
  }

  function onlineFortsetzenWeg(snap, code, hinweis, retry) {
    const spiel = snap && snap.spiel ? snap.spiel : null;
    if (!spiel || spiel.sieger != null || !spielGueltig(spiel)) return;
    S.fortsetzen = {
      quelle: "online-weg",
      spiel: spiel,
      code: code || (snap && snap.code) || "",
      token: (snap && snap.token) || "",
      name: (snap && snap.name) || "",
      serverUrl: (snap && snap.serverUrl) || "",
      hinweis: hinweis || "",
      retry: !!retry
    };
    if (!S.online && S.tab === "spiel") {
      S.startAnsicht = "home";
      S.kategorie = null;
    }
    render();
    if (!S.online) {
      try { window.scrollTo(0, 0); } catch (e) {}
    }
  }

  function onlineRaumWeg(o, text) {
    const code = o ? o.code : "";
    const token = o ? o.token : "";
    const name = o ? o.name : "";
    const basis = onlineBasis();
    const spiel = o && o.raum && o.raum.spiel ? o.raum.spiel : null;
    const laufend = spiel && spiel.sieger == null && spielGueltig(spiel) ? L.klon(spiel) : null;
    onlinePollStopp();
    if (S.online === o) S.online = null;
    if (S.live) liveBeendenLokal();
    versteckeZugende();
    S.grossAnzeige = false;
    onlineSessionLoeschen();
    const modalEl = $("#modal");
    if (modalEl && !modalEl.hidden) schliesseModal();
    if (laufend) {
      onlineLaufendMerken({ code: code, token: token, name: name }, laufend);
      S.fortsetzen = {
        quelle: "online-weg", spiel: laufend, code: code, token: token, name: name,
        serverUrl: basis, retry: false,
        hinweis: "Der Online-Raum " + code + " existiert nicht mehr. Du kannst das Spiel lokal weiterspielen oder verwerfen."
      };
      S.tab = "spiel";
      S.startAnsicht = "home";
      S.kategorie = null;
    } else {
      onlineLaufendLoeschen();
    }
    render();
    if (laufend) {
      try { window.scrollTo(0, 0); } catch (e) {}
    } else {
      toast(text || "Der Online-Raum wurde geschlossen.");
    }
  }

  async function weiterSpielen() {
    const f = S.fortsetzen;
    if (!f) return;
    if (f.quelle === "lokal") {
      const spiel = S.daten && S.daten.laufendesSpiel;
      if (!spiel || spiel.sieger != null || !spielGueltig(spiel)) {
        toast("Das gespeicherte Spiel ist nicht mehr gültig.");
        return;
      }
      S.fortsetzen = null;
      S.tab = "spiel";
      S.startAnsicht = "home";
      S.kategorie = null;
      S.mult = 1;
      S.undo = [];
      versteckeZugende();
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
      return;
    }
    if (f.quelle === "online") {
      await onlineWeiterSpielen(f);
      return;
    }
    if (f.quelle === "online-weg" && f.retry) await onlineWiederherstellen();
  }

  async function onlineWeiterSpielen(f) {
    const code = f.code || "";
    const token = f.token || "";
    if (!code || !token) return;
    if (!onlineBasis() && f.serverUrl) {
      try { onlineServerSpeichern(f.serverUrl); } catch (e) {}
    }
    const snap = { code: code, token: token, name: f.name || "", serverUrl: f.serverUrl || onlineBasis(), spiel: f.spiel };
    try {
      const a = await onlineApi("raum/" + encodeURIComponent(code) + "?token=" + encodeURIComponent(token), null, "GET");
      if (!a.ok) {
        const weg = a.status === 404 || a.status === 403;
        if (weg) onlineSessionLoeschen();
        onlineFortsetzenWeg(snap, code, weg
          ? "Der Online-Raum " + code + " existiert nicht mehr. Du kannst das Spiel lokal weiterspielen oder verwerfen."
          : "Der Online-Raum " + code + " ist gerade nicht erreichbar. Du kannst es erneut versuchen oder lokal weiterspielen/verwerfen.", !weg);
        return;
      }
      const raum = a.daten && a.daten.raum;
      if (!raum) return;
      const o = leererOnline();
      o.code = code;
      o.token = token;
      o.name = f.name || "";
      o.raum = raum;
      o.version = raum.version;
      o.ich = typeof raum.ich === "number" ? raum.ich : -1;
      o.host = !!raum.host;
      o.ansicht = "lobby";
      o.verbunden = true;
      o.serverStatus = "ok";
      S.fortsetzen = null;
      S.online = o;
      S.tab = "spiel";
      S.startAnsicht = "home";
      S.kategorie = null;
      S.mult = 1;
      S.grossAnzeige = false;
      onlineSessionSpeichern();
      onlineRaumUebernehmen(raum, true);
      onlinePollStart();
      render();
      try { window.scrollTo(0, 0); } catch (e) {}
    } catch (e) {
      onlineFortsetzenWeg(snap, code, "Der Online-Raum " + code + " ist gerade nicht erreichbar. Du kannst es erneut versuchen oder lokal weiterspielen/verwerfen.", true);
    }
  }

  function weiterLokalAusOnline() {
    const f = S.fortsetzen;
    if (!f || f.quelle !== "online-weg" || !f.spiel) return;
    if (!spielGueltig(f.spiel)) {
      toast("Das gespeicherte Spiel ist nicht mehr gültig.");
      weiterVerwerfen();
      return;
    }
    const spiel = L.klon(f.spiel);
    delete spiel.standZeit;
    if (S.online) {
      onlinePollStopp();
      S.online = null;
    }
    S.daten.laufendesSpiel = spiel;
    onlineLaufendLoeschen();
    onlineSessionLoeschen();
    S.fortsetzen = null;
    S.tab = "spiel";
    S.startAnsicht = "home";
    S.kategorie = null;
    S.grossAnzeige = false;
    S.mult = 1;
    S.undo = [];
    versteckeZugende();
    speichern();
    render();
    try { window.scrollTo(0, 0); } catch (e) {}
    toast("Online-Raum beendet – du spielst jetzt lokal weiter.");
  }

  function weiterVerwerfen() {
    const f = S.fortsetzen;
    if (!f) return;
    if (f.quelle === "lokal") {
      const spiel = S.daten && S.daten.laufendesSpiel;
      if (spiel && spiel.turnier && S.daten.turnier && S.daten.turnier.id === spiel.turnier.id) {
        S.daten.turnier = L.turnierAbbrechen(S.daten.turnier, spiel.turnier.matchId);
      }
      if (spiel && spiel.pokal && Array.isArray(S.daten.pokale)) {
        const pi = S.daten.pokale.findIndex(function (x) { return x && x.id === spiel.pokal.id; });
        if (pi >= 0) { const q = L.pokalSpielMerken(S.daten.pokale[pi], spiel.pokal.matchId, null); if (q) S.daten.pokale[pi] = q; }
      }
      if (S.daten) S.daten.laufendesSpiel = null;
      laufendNotfallLoeschen();
      S.fortsetzen = null;
      versteckeZugende();
      S.undo = [];
      S.grossAnzeige = false;
      S.mult = 1;
      speichern();
      render();
      toast("Gespeichertes Spiel verworfen.");
      return;
    }
    const code = f.code || (f.o && f.o.code) || "";
    const token = f.token || (f.o && f.o.token) || "";
    const basis = f.serverUrl || onlineBasis();
    if (S.online) {
      onlinePollStopp();
      S.online = null;
    }
    onlineLaufendLoeschen();
    onlineSessionLoeschen();
    S.fortsetzen = null;
    S.undo = [];
    S.grossAnzeige = false;
    versteckeZugende();
    if (code && token && basis) {
      try {
        fetch(basis + "/api/online/raum/" + encodeURIComponent(code) + "/aktion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: token, typ: "verlassen" }),
          keepalive: true
        }).catch(function () {});
      } catch (e) {}
    }
    render();
    toast("Gespeichertes Online-Spiel verworfen.");
  }

  /* ---------- Start ---------- */

  async function start() {
    if (LOKAL) {
      const fuss = $(".fuss span");
      if (fuss) fuss.textContent = "Offline · deine Daten bleiben auf diesem Handy";
    }
    let designAusLink = null;
    try { designAusLink = designGueltig(new URLSearchParams(location.search).get("design")); } catch (e) {}
    if (designAusLink) S.designOverride = designAusLink;
    onlineServerLaden();
    const roh = await laden();
    S.daten = normalisiere(laufendNotfallAnwenden(roh));
    const coachAuf = L.coachAuffuellen(S.daten.coach, new Date().toISOString());
    const coachAufId = coachAuf.aufgefuellt ? coachAuf.lektionId : null;
    if (coachAuf.geaendert) S.daten.coach = coachAuf.coach;
    L.ghostsAktualisieren(S.daten);
    const wzStart = L.wochenzielPruefen(S.daten, { jetzt: new Date() });
    S.daten.wochenziele = wzStart.wochenziele;
    const wlStart = L.wochenligaAbschluss(S.daten, new Date());
    S.eloAktiv = S.daten.einstellungen.elo !== false;
    S.tuElo = S.daten.einstellungen.elo !== false;
    designAnwenden();
    const markeVer = $("#markeVersion");
    if (markeVer) markeVer.textContent = "V " + VERSION;
    if (S.daten.laufendesSpiel && !spielGueltig(S.daten.laufendesSpiel)) {
      S.daten.laufendesSpiel = null;
      laufendNotfallLoeschen();
      S.startWarnung = "Ein gespeichertes Spiel war unvollständig und wurde verworfen.";
    }
    if (S.daten.turnier && !turnierGueltig(S.daten.turnier)) S.daten.turnier = null;
    if (S.dartSetWahl == null) S.dartSetWahl = S.daten.dartSets[0] ? S.daten.dartSets[0].id : "";
    if (S.dartSetWahl && !S.daten.dartSets.some(function (x) { return x.id === S.dartSetWahl; })) S.dartSetWahl = S.daten.dartSets[0] ? S.daten.dartSets[0].id : "";
    S.kameraUrl = S.daten.einstellungen.kamera.url || "";
    if (!S.api) S.status = "Im Browser gespeichert";
    else { try { localStorage.setItem(KEY, JSON.stringify(S.daten)); } catch (e) {} }
    pruefeTurnierLink();
    if (S.daten.laufendesSpiel) S.tab = "spiel";
    if (S.daten.laufendesSpiel && S.daten.laufendesSpiel.sieger == null) {
      S.fortsetzen = { quelle: "lokal", spiel: S.daten.laufendesSpiel };
      S.startAnsicht = "home";
      S.kategorie = null;
    } else if (S.daten.laufendesSpiel) {
      laufendNotfallLoeschen();
    }
    render();
    if (coachAuf.geaendert) speichern();
    if (S.fortsetzen) {
      try { window.scrollTo(0, 0); } catch (e) {}
    }
    if (S.daten.laufendesSpiel && S.daten.laufendesSpiel.sieger != null) zeigeGewinn();
    if (S.startWarnung) toast(S.startWarnung);
    else if (coachAufId) {
      const cl = L.coachLektion(coachAufId);
      toast("Coach: neue freie Lektion ist da" + (cl ? ": " + cl.titel : "") + ".");
    } else if (wlStart && wlStart.hinweis) toast(wlStart.hinweis);
    infoLaden(false);
    kameraStatus(true);
    onlineWiederherstellen();
    if (!HANDY && S.api) {
      const art = S.daten.einstellungen.kamera.art;
      if (art === "webcam" || art === "usb") {
        // Einmal beim Start suchen, falls die Kameraliste noch leer ist.
        fetch("api/kamera/status", { cache: "no-store" })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (st) {
            if (st && Array.isArray(st.kameras) && st.kameras.length) return;
            return kameraSuchen(art, false);
          })
          .catch(function () {});
      } else {
        kameraAnwenden();
      }
    }
  }

  window.addEventListener("popstate", function () {
    if (S.modalBackIgnorieren) { S.modalBackIgnorieren = false; return; }
    const el = $("#modal");
    if (el && !el.hidden) {
      if (S.modalSchliessbar) {
        schliesseModal(true);
      } else {
        try { history.pushState({ fbModal: true }, ""); S.modalHistoryAktiv = true; } catch (e) {}
      }
    }
  });

  window.__flightbullBack = function () {
    if (S.zugende) { zugendeWeiter(); return true; }
    const el = $("#modal");
    if (el && !el.hidden) {
      if (S.ergebnisKarte && !S.modalSchliessbar) {
        ergebnisKarteZurueck();
      } else {
        schliesseModal();
      }
      return true;
    }
    if (S.wrapped) { wrappedSchliessen(); return true; }
    if (S.proSeite) { S.proSeite = false; render(); try { window.scrollTo(0, 0); } catch (e) {} return true; }
    if (S.grossAnzeige) { S.grossAnzeige = false; render(); return true; }
    if (S.aufwaermAktiv) {
      aufwaermTimerStopp();
      S.aufwaermAktiv = false;
      S.aufwaerm = null;
      render();
      return true;
    }
    if (S.live && S.live.raum) { liveVerlassen(); return true; }
    if (S.tab !== "spiel") {
      const ziel = (Array.isArray(S.tabVerlauf) && S.tabVerlauf.length) ? S.tabVerlauf.pop() : "spiel";
      oeffneTab(ziel, true);
      return true;
    }
    if (S.startAnsicht === "drills" && !S.online) {
      const dsB = drillsState();
      if (dsB.ansicht === "spiel" && dsB.zustand && dsB.zustand.darts > 0) { drillAbbrechen(); return true; }
      if (dsB.ansicht === "spiel" || dsB.ansicht === "ergebnis") { drillsZurueckListe(); return true; }
      drillsLeeren();
      S.startAnsicht = "home";
      render();
      return true;
    }
    if (S.startAnsicht !== "home" && !S.online) {
      S.startAnsicht = "home";
      S.kategorie = null;
      S.scorerModus = false;
      render();
      return true;
    }
    const lokalLaeuft = !!(S.daten && S.daten.laufendesSpiel && S.daten.laufendesSpiel.sieger == null && !S.fortsetzen);
    const onlineLaeuft = !!(onlineAktiv() && S.online.raum.spiel.sieger == null);
    if (lokalLaeuft || onlineLaeuft) {
      const b = androidBruecke();
      if (b && typeof b.appBeenden === "function") {
        frage("Spiel läuft – App verlassen?", "App verlassen", function () {
          try { b.appBeenden(); } catch (e) { toast("App konnte nicht beendet werden."); }
        });
      } else {
        toast("Spiel läuft weiter – App bleibt geöffnet.");
      }
      return true;
    }
    return false;
  };

  start();
})();
