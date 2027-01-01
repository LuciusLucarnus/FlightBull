/* FlightBull – Wurf-Analyse: Kamera, Pose-Skelett, Handpfad, Vergleich, Tipps.
   Läuft nur auf dem Gerät. Die Pose-Erkennung (MediaPipe Pose) liegt lokal unter web/pose/.
   Die Auswertung der Körperpunkte steht in logik.js (L.wurfAuswerten, L.wurfVergleichen). */
(function () {
  "use strict";

  const L = window.Logik;
  const WURF_ID = "wurf";
  const KEY_SPRACHE = "flightbull-wurf-sprache";
  const SICHT_LIVE = 0.35;

  const HANDY = (function () {
    try {
      if (window.DART_LOKAL) return true;
      if (new URLSearchParams(location.search).get("handy") === "1") return true;
    } catch (e) {}
    const ua = navigator.userAgent || "";
    if (/Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(ua)) return true;
    return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  })();

  const WURF_UI = {
    de: {
      titel: "Wurf-Analyse", zu: "Wurf-Analyse schließen", sprache: "Sprache",
      introUeber: "Kamera", introTitel: "Wurf-Analyse",
      introText: "Stell dich so hin, dass die Kamera dich von der Seite oder schräg von vorne sieht. Wirf, während die Aufnahme läuft. Die App zeichnet dein Skelett und den Pfad deiner Wurfhand.",
      schritt1: "Kamera erlauben und dich ganz ins Bild stellen.",
      schritt2: "Aufnahme starten und nach dem Countdown werfen.",
      schritt3: "Skelett, Handpfad, Tipps und den Vergleich der Würfe ansehen.",
      introHinweis: "Alles läuft lokal auf diesem Gerät. Das Video wird nicht gespeichert und nicht hochgeladen. Die Pose-Erkennung nutzt MediaPipe Pose (Apache 2.0), lokal eingebunden.",
      kameraStarten: "Kamera starten", kameraWechseln: "Kamera wechseln", beenden: "Beenden",
      kameraGewechselt: "Kamera gewechselt. Die bisherigen Würfe sind gelöscht.",
      laedtKamera: "Kamera startet …", laedtModell: "Pose-Modell wird geladen …",
      kameraVideo: "Live-Bild der Kamera",
      statusKamera: "Pose wird gesucht …",
      statusBereit: "Pose erkannt. Bereit für die Aufnahme.",
      statusKeinePose: "Keine Pose erkannt. Kopf, Arme und Beine müssen im Bild sein, und es muss hell genug sein.",
      statusCountdown: "Mach dich bereit:",
      statusWirf: "Wirf jetzt!", wirfKurz: "Wirf!", statusAufnahme: "Aufnahme läuft …", statusAuswertung: "Wurf wird ausgewertet …",
      aufnahmeStarten: "Wurf aufnehmen", aufnahmeStopp: "Aufnahme stoppen",
      tippKamera: "Stell dich ganz ins Bild, sorge für Licht und wirf ruhig. Die Aufnahme endet automatisch nach dem Wurf.",
      fehlerKameraTitel: "Kamera startet nicht", fehlerErneut: "Erneut versuchen",
      kameraFehlerPerm: "Die Kamera-Berechtigung fehlt. Erlaube den Kamerazugriff im Browser (Schloss-Symbol) oder in den Android-Einstellungen und versuche es erneut.",
      kameraFehlerNone: "Keine Kamera gefunden. Schließe eine Webcam an oder versuche eine andere Kamera.",
      kameraFehlerBusy: "Die Kamera wird gerade von einer anderen App benutzt. Schließe die andere App und versuche es erneut.",
      kameraFehlerSicher: "Die Kamera braucht eine sichere Verbindung (HTTPS oder localhost). Öffne die App über die Vorschau-Adresse oder localhost und versuche es erneut.",
      kameraFehlerAllg: "Die Kamera ließ sich nicht starten. Versuche es erneut.",
      poseFehler: "Das Pose-Modell konnte nicht geladen werden. Prüfe die Verbindung zum App-Server und versuche es erneut.",
      grundZuKurz: "Die Aufnahme war zu kurz. Wirf erst nach dem Countdown.",
      grundKeinePose: "Es wurde keine Pose erkannt. Stell dich ganz ins Bild und sorge für Licht.",
      grundKeineBewegung: "Es war keine klare Wurfbewegung zu sehen. Führ die Wurfhand mit Schwung nach oben.",
      analyseTitel: "Wurf {n}", analyseAlt: "Skelett und Handpfad von Wurf {n}",
      handLabel: "Wurfhand", handLinks: "links", handRechts: "rechts",
      sichtLabel: "Sichtbarkeit ca. {x} von 1",
      sicherLabel: "Pose sicher erkannt", unsicherLabel: "Pose teilweise unsicher erkannt",
      legendePfad: "Handpfad bis zum Release", legendeSkelett: "Skelett beim Release",
      tippsTitel: "Tipps für deinen Wurf", tippArt: "Tipp", gutArt: "Passt",
      bereiche: { gleichmaessig: "Gleichmäßigkeit", handgelenk: "Handgelenk", arm: "Armhaltung", vorne: "Nach vorne", hinweis: "Hinweis" },
      fussnote: "Alle Werte kommen aus den erkannten Körperpunkten der Kamera (2D). Release = höchster Punkt des Handgelenks in der Aufnahme. Dartflug und Geschwindigkeit in km/h werden nicht geschätzt.",
      nochEinWurf: "Noch ein Wurf", vergleichen: "Zwei Würfe vergleichen", neuStarten: "Neu starten", zurAnalyse: "Zur Analyse",
      vergleichAlt: "Zwei Würfe überlagert: aktueller Wurf in Rot, Vergleich in Weiß",
      vergleichZuWenig: "Für einen Vergleich brauchst du zwei Würfe. Nimm zuerst noch einen Wurf auf.",
      legendeRot: "Rot: aktueller Wurf (Wurf {n})", legendeWeiss: "Weiß: {ref}",
      refLabelVorheriger: "vorheriger Wurf (Wurf {n})", refLabelBester: "bester Wurf (Wurf {n})",
      refWahl: "Vergleich mit", refVorheriger: "Vorheriger Wurf", refBester: "Bester Wurf",
      refBesterHinweis: "Bester = gleichmäßigster Pfad (die wenigsten scharfen Richtungswechsel).",
      vergleichTitelTipps: "Was sich verändert hat",
      vergleichFussnote: "Für einen fairen Vergleich: gleiche Kamera-Position und gleicher Stand bei beiden Würfen."
    },
    en: {
      titel: "Throw analysis", zu: "Close throw analysis", sprache: "Language",
      introUeber: "Camera", introTitel: "Throw analysis",
      introText: "Stand so the camera sees you from the side or at a slight angle from the front. Throw while the recording runs. The app draws your skeleton and the path of your throwing hand.",
      schritt1: "Allow the camera and stand fully in frame.",
      schritt2: "Start recording and throw after the countdown.",
      schritt3: "View skeleton, hand path, tips and the comparison of throws.",
      introHinweis: "Everything runs locally on this device. The video is not saved or uploaded. Pose detection uses MediaPipe Pose (Apache 2.0), bundled locally.",
      kameraStarten: "Start camera", kameraWechseln: "Switch camera", beenden: "Close",
      kameraGewechselt: "Camera switched. Previous throws were cleared.",
      laedtKamera: "Starting camera …", laedtModell: "Loading pose model …",
      kameraVideo: "Live camera image",
      statusKamera: "Looking for pose …",
      statusBereit: "Pose detected. Ready to record.",
      statusKeinePose: "No pose detected. Head, arms and legs must be in frame and the light must be good.",
      statusCountdown: "Get ready:",
      statusWirf: "Throw now!", wirfKurz: "Throw!", statusAufnahme: "Recording …", statusAuswertung: "Analysing throw …",
      aufnahmeStarten: "Record throw", aufnahmeStopp: "Stop recording",
      tippKamera: "Stand fully in frame, add light and throw smoothly. Recording stops automatically after the throw.",
      fehlerKameraTitel: "Camera does not start", fehlerErneut: "Try again",
      kameraFehlerPerm: "Camera permission is missing. Allow camera access in the browser (lock icon) or in the Android settings and try again.",
      kameraFehlerNone: "No camera found. Connect a webcam or try another camera.",
      kameraFehlerBusy: "The camera is being used by another app. Close the other app and try again.",
      kameraFehlerSicher: "The camera needs a secure connection (HTTPS or localhost). Open the app via the preview address or localhost and try again.",
      kameraFehlerAllg: "The camera could not be started. Try again.",
      poseFehler: "The pose model could not be loaded. Check the connection to the app server and try again.",
      grundZuKurz: "The recording was too short. Throw only after the countdown.",
      grundKeinePose: "No pose was detected. Stand fully in frame and add light.",
      grundKeineBewegung: "No clear throwing motion was visible. Swing your throwing hand upwards.",
      analyseTitel: "Throw {n}", analyseAlt: "Skeleton and hand path of throw {n}",
      handLabel: "Throwing hand", handLinks: "left", handRechts: "right",
      sichtLabel: "Visibility about {x} of 1",
      sicherLabel: "Pose recognised reliably", unsicherLabel: "Pose partly uncertain",
      legendePfad: "Hand path up to release", legendeSkelett: "Skeleton at release",
      tippsTitel: "Tips for your throw", tippArt: "Tip", gutArt: "Good",
      bereiche: { gleichmaessig: "Consistency", handgelenk: "Wrist", arm: "Arm position", vorne: "Follow-through", hinweis: "Note" },
      fussnote: "All values come from the recognised camera body points (2D). Release = highest wrist point in the recording. Dart flight and speed in km/h are not estimated.",
      nochEinWurf: "Another throw", vergleichen: "Compare two throws", neuStarten: "Start over", zurAnalyse: "Back to analysis",
      vergleichAlt: "Two throws overlaid: current throw in red, comparison in white",
      vergleichZuWenig: "You need two throws for a comparison. Record one more throw first.",
      legendeRot: "Red: current throw (throw {n})", legendeWeiss: "White: {ref}",
      refLabelVorheriger: "previous throw (throw {n})", refLabelBester: "best throw (throw {n})",
      refWahl: "Compare with", refVorheriger: "Previous throw", refBester: "Best throw",
      refBesterHinweis: "Best = smoothest path (fewest sharp changes of direction).",
      vergleichTitelTipps: "What changed",
      vergleichFussnote: "For a fair comparison keep the camera position and your stance the same for both throws."
    }
  };

  const ST = {
    pose: null, poseLaden: null,
    lauf: null, token: 0, raf: 0,
    frames: [], countdownEnde: 0, aufnahmeStart: 0, letztePruefung: 0
  };
  let w = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function spracheLesen() {
    let sp = "";
    try { sp = localStorage.getItem(KEY_SPRACHE) || ""; } catch (e) {}
    return sp === "en" ? "en" : "de";
  }
  function spracheJetzt() { return w && w.sprache === "en" ? "en" : "de"; }
  function T() { return WURF_UI[spracheJetzt()]; }
  function zahlText(x, n, sp) {
    const s = Number(x).toFixed(n);
    return sp === "en" ? s : s.replace(".", ",");
  }
  function istOffen() { return !!w; }

  /* ---------- Zeichnen ---------- */

  function sichtOk(p, schwelle) {
    if (!Array.isArray(p) || p.length < 2) return false;
    if (!isFinite(p[0]) || !isFinite(p[1])) return false;
    const v = p.length >= 3 && isFinite(Number(p[2])) ? Number(p[2]) : 1;
    return v >= (schwelle == null ? SICHT_LIVE : schwelle);
  }

  function zeichneSkelett(ctx, punkte, tf, farbe, strich, punktR, alpha) {
    if (!Array.isArray(punkte)) return;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = farbe;
    ctx.lineWidth = strich;
    (L.WURF_KNOCHEN || []).forEach(function (b) {
      const a = punkte[b[0]], c = punkte[b[1]];
      if (!sichtOk(a) || !sichtOk(c)) return;
      const p1 = tf(a[0], a[1]), p2 = tf(c[0], c[1]);
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    });
    ctx.fillStyle = farbe;
    (L.WURF_GELENKE || []).forEach(function (i) {
      const p = punkte[i];
      if (!sichtOk(p)) return;
      const q = tf(p[0], p[1]);
      ctx.beginPath();
      ctx.arc(q[0], q[1], punktR, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function zeichnePfad(ctx, pfad, tf, farbe, strich, alpha) {
    if (!Array.isArray(pfad) || pfad.length < 2) return;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.strokeStyle = farbe;
    ctx.lineWidth = strich;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    pfad.forEach(function (p, i) {
      const q = tf(p[0], p[1]);
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    });
    ctx.stroke();
    ctx.restore();
  }

  function marke(ctx, q, farbe, ring, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(q[0], q[1], r, 0, Math.PI * 2);
    ctx.fillStyle = farbe;
    ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.36);
    ctx.strokeStyle = ring;
    ctx.stroke();
    ctx.restore();
  }

  /* Dunkler Analyse-Rahmen: passt Skelett und Pfad mit Rand in die Bühne ein. */
  function rahmen(canvas, objekte) {
    const box = canvas.parentElement;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = Math.max(200, box && box.clientWidth ? box.clientWidth : 320);
    const bh = Math.max(160, box && box.clientHeight ? box.clientHeight : 300);
    canvas.width = Math.round(bw * dpr);
    canvas.height = Math.round(bh * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, bw, bh);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    function nimm(nx, ny) {
      if (!isFinite(nx) || !isFinite(ny)) return;
      const x = nx * bw, y = ny * bh;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    objekte.forEach(function (o) {
      (o.skelett || []).forEach(function (p) {
        if (sichtOk(p)) nimm(p[0], p[1]);
      });
      (o.pfad || []).forEach(function (p) { nimm(p[0], p[1]); });
      if (o.startPunkt) nimm(o.startPunkt[0], o.startPunkt[1]);
      if (o.releasePunkt) nimm(o.releasePunkt[0], o.releasePunkt[1]);
    });
    if (!isFinite(minX) || !isFinite(minY) || maxX - minX < 1 || maxY - minY < 1) {
      minX = 0; minY = 0; maxX = bw; maxY = bh;
    }
    const rand = Math.max(16, Math.min(bw, bh) * 0.06);
    const x0 = minX - rand, y0 = minY - rand, x1 = maxX + rand, y1 = maxY + rand;
    const skala = Math.min(bw / Math.max(1, x1 - x0), bh / Math.max(1, y1 - y0));
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const tf = function (nx, ny) {
      return [(nx * bw - mx) * skala + bw / 2, (ny * bh - my) * skala + bh / 2];
    };
    return { ctx: ctx, w: bw, h: bh, tf: tf, skala: skala };
  }

  function analyseZeichnen() {
    const canvas = $("#wurfAnalyseCanvas");
    if (!w || !canvas || w.aktuell < 0) return;
    const r = w.wuerfe[w.aktuell];
    if (!r) return;
    const f = rahmen(canvas, [{ skelett: r.skelett, pfad: r.pfad, startPunkt: r.startPunkt, releasePunkt: r.releasePunkt }]);
    const ctx = f.ctx;
    const strich = Math.max(2, Math.min(3.4, f.w / 160));
    zeichneSkelett(ctx, r.skelett, f.tf, "#F4F5F7", strich, Math.max(2.2, strich * 1.15), 0.95);
    zeichnePfad(ctx, r.pfad, f.tf, "#E63E4A", Math.max(3.6, strich * 2), 1);
    if (r.startPunkt) {
      const q = f.tf(r.startPunkt[0], r.startPunkt[1]);
      ctx.fillStyle = "#F4F5F7";
      ctx.beginPath();
      ctx.arc(q[0], q[1], Math.max(2.6, strich), 0, Math.PI * 2);
      ctx.fill();
    }
    if (r.skelett) {
      const idxHand = r.wurfhand === "links" ? 15 : 16;
      const hp = r.skelett[idxHand];
      if (sichtOk(hp)) {
        const hq = f.tf(hp[0], hp[1]);
        ctx.fillStyle = "#E63E4A";
        ctx.beginPath();
        ctx.arc(hq[0], hq[1], Math.max(3.4, strich * 1.6), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (r.releasePunkt) {
      const q = f.tf(r.releasePunkt[0], r.releasePunkt[1]);
      marke(ctx, q, "#E63E4A", "#F4F5F7", Math.max(5, strich * 2.1));
    }
  }

  function vergleichZeichnen() {
    const canvas = $("#wurfVergleichCanvas");
    if (!w || !canvas) return;
    const wahl = referenzWahl();
    if (!wahl) return;
    const a = w.wuerfe[wahl.aktuellIdx], b = w.wuerfe[wahl.refIdx];
    if (!a || !b) return;
    const f = rahmen(canvas, [
      { skelett: b.skelett, pfad: b.pfad, releasePunkt: b.releasePunkt, startPunkt: b.startPunkt },
      { skelett: a.skelett, pfad: a.pfad, releasePunkt: a.releasePunkt, startPunkt: a.startPunkt }
    ]);
    const ctx = f.ctx;
    const strich = Math.max(2, Math.min(3.4, f.w / 160));
    // Vergleich zuerst und zurückhaltend: weißes Skelett, weißer Pfad.
    zeichneSkelett(ctx, b.skelett, f.tf, "#F4F5F7", strich * 0.9, Math.max(2, strich), 0.34);
    zeichnePfad(ctx, b.pfad, f.tf, "#F4F5F7", Math.max(2.6, strich * 1.5), 0.88);
    if (b.releasePunkt) marke(ctx, f.tf(b.releasePunkt[0], b.releasePunkt[1]), "#17181C", "#F4F5F7", Math.max(4.4, strich * 1.8));
    // Aktueller Wurf: weißes Skelett, roter Pfad, roter Release-Punkt.
    zeichneSkelett(ctx, a.skelett, f.tf, "#F4F5F7", strich, Math.max(2.2, strich * 1.15), 0.95);
    zeichnePfad(ctx, a.pfad, f.tf, "#E63E4A", Math.max(3.8, strich * 2.2), 1);
    if (a.skelett) {
      const idxHand = a.wurfhand === "links" ? 15 : 16;
      const hp = a.skelett[idxHand];
      if (sichtOk(hp)) {
        const hq = f.tf(hp[0], hp[1]);
        ctx.fillStyle = "#E63E4A";
        ctx.beginPath();
        ctx.arc(hq[0], hq[1], Math.max(3.4, strich * 1.6), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (a.releasePunkt) marke(ctx, f.tf(a.releasePunkt[0], a.releasePunkt[1]), "#E63E4A", "#F4F5F7", Math.max(5, strich * 2.1));
  }

  /* Live-Overlay: Skelett und während der Aufnahme der Pfad der Wurfhand. */
  function liveZeichnen(canvas, vw, vh, pose) {
    if (!canvas || !vw || !vh) return;
    if (canvas.width !== vw || canvas.height !== vh) {
      canvas.width = vw;
      canvas.height = vh;
    }
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, vw, vh);
    if (!pose) return;
    const tf = function (nx, ny) { return [nx * vw, ny * vh]; };
    const s = Math.max(2, Math.min(vw, vh) / 240);
    zeichneSkelett(ctx, pose, tf, "#F4F5F7", s, s * 1.15, 0.9);
    const frames = ST.frames;
    if (!w || (w.phase !== "aufnahme" && w.phase !== "auswertung") || frames.length < 2) return;
    const seiten = [15, 16];
    let beste = -1, besteLaenge = 0;
    seiten.forEach(function (idx, nr) {
      let len = 0, prev = null;
      frames.forEach(function (fr) {
        const p = fr.punkte ? fr.punkte[idx] : null;
        if (!sichtOk(p)) { prev = null; return; }
        const q = tf(p[0], p[1]);
        if (prev) len += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
        prev = q;
      });
      if (len > besteLaenge) { besteLaenge = len; beste = nr; }
    });
    if (beste < 0 || besteLaenge < 6) return;
    const idxHand = seiten[beste];
    let erster = null, letzter = null;
    ctx.save();
    ctx.strokeStyle = "#E63E4A";
    ctx.lineWidth = Math.max(3, s * 1.9);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    frames.forEach(function (fr) {
      const p = fr.punkte ? fr.punkte[idxHand] : null;
      if (!sichtOk(p)) { erster = null; return; }
      const q = tf(p[0], p[1]);
      if (!erster) { ctx.moveTo(q[0], q[1]); erster = q; }
      else ctx.lineTo(q[0], q[1]);
      letzter = q;
    });
    ctx.stroke();
    ctx.restore();
    if (letzter) {
      ctx.fillStyle = "#E63E4A";
      ctx.strokeStyle = "#F4F5F7";
      ctx.lineWidth = Math.max(1.5, s * 0.7);
      ctx.beginPath();
      ctx.arc(letzter[0], letzter[1], Math.max(4, s * 2), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  /* ---------- Oberfläche aufbauen ---------- */

  function kopfHtml() {
    const t = T();
    const sp = spracheJetzt();
    const inKamera = w.ansicht === "kamera";
    return '<button type="button" class="wurf-zurueck" data-aktion="wurf-zu" aria-label="' + esc(t.zu) + '"><span aria-hidden="true">←</span></button>' +
      '<div class="wurf-kopf-mitte"><span class="wurf-kopf-label">' + esc(t.titel) + '</span></div>' +
      '<div class="wurf-kopf-rechts">' +
        (inKamera ? "" :
          '<div class="wurf-sprache" role="group" aria-label="' + esc(t.sprache) + '">' +
            '<button type="button" class="wurf-lang' + (sp === "de" ? " aktiv" : "") + '" data-aktion="wurf-sprache" data-wert="de" aria-pressed="' + (sp === "de") + '">DE</button>' +
            '<button type="button" class="wurf-lang' + (sp === "en" ? " aktiv" : "") + '" data-aktion="wurf-sprache" data-wert="en" aria-pressed="' + (sp === "en") + '">EN</button>' +
          '</div>') +
      '</div>';
  }

  function introHtml() {
    const t = T();
    return '<div class="wurf-intro">' +
      '<p class="wurf-ueber">' + esc(t.introUeber) + '</p>' +
      '<h1>' + esc(t.introTitel) + '</h1>' +
      '<p class="wurf-lead">' + esc(t.introText) + '</p>' +
      '<ol class="wurf-schritte"><li>' + esc(t.schritt1) + '</li><li>' + esc(t.schritt2) + '</li><li>' + esc(t.schritt3) + '</li></ol>' +
      '<button type="button" class="knopf gold wurf-gross" data-aktion="wurf-kamera">' + esc(t.kameraStarten) + '</button>' +
      '<p class="wurf-hinweis">' + esc(t.introHinweis) + '</p>' +
    '</div>';
  }

  function kameraHtml() {
    const t = T();
    if (w.fehler) {
      return '<div class="wurf-fehler" role="alert">' +
        '<h1>' + esc(w.fehlerTitel || t.fehlerKameraTitel) + '</h1>' +
        '<p class="wurf-lead">' + esc(w.fehler) + '</p>' +
        '<div class="wurf-knoepfe">' +
          '<button type="button" class="knopf gold wurf-gross" data-aktion="wurf-kamera">' + esc(t.fehlerErneut) + '</button>' +
          '<button type="button" class="knopf leise" data-aktion="wurf-zu">' + esc(t.beenden) + '</button>' +
        '</div>' +
      '</div>';
    }
    const lade = w.laedt ? (w.ladeText || t.laedtKamera) : "";
    return '<div class="wurf-kamera">' +
      '<div class="wurf-buehne wurf-live' + (w.richtung === "user" ? " wurf-spiegel" : "") + '">' +
        '<video id="wurfVideo" autoplay muted playsinline aria-label="' + esc(t.kameraVideo) + '"></video>' +
        '<canvas id="wurfCanvas" aria-hidden="true"></canvas>' +
        '<div id="wurfCountdown" class="wurf-countdown" hidden></div>' +
        '<div id="wurfLade" class="wurf-lade"' + (w.laedt ? "" : " hidden") + '><span class="wurf-ladebalken" aria-hidden="true"><span></span></span><span id="wurfLadeText">' + esc(lade) + '</span></div>' +
      '</div>' +
      '<p id="wurfStatus" class="wurf-status" role="status" aria-live="polite" data-phase="' + esc(w.phase) + '">' + esc(w.laedt ? lade : t.statusKamera) + '</p>' +
      (w.hinweis ? '<p id="wurfHinweis" class="wurf-hinweis-fehler" role="alert">' + esc(w.hinweis) + '</p>' : "") +
      '<div class="wurf-knoepfe wurf-knoepfe-kamera">' +
        '<button type="button" class="knopf gold wurf-gross" id="wurfAufnehmenBtn" data-aktion="wurf-aufnahme"' + (w.laedt ? " disabled" : "") + '>' + esc(t.aufnahmeStarten) + '</button>' +
        '<button type="button" class="knopf rot wurf-gross" id="wurfStoppBtn" data-aktion="wurf-stopp" hidden>' + esc(t.aufnahmeStopp) + '</button>' +
        '<div class="wurf-knoepfe-reihe">' +
          '<button type="button" class="knopf leise" id="wurfWechselnBtn" data-aktion="wurf-kamera-wechseln"' + (w.laedt ? " disabled" : "") + '>' + esc(t.kameraWechseln) + '</button>' +
          '<button type="button" class="knopf leise" data-aktion="wurf-zu">' + esc(t.beenden) + '</button>' +
        '</div>' +
      '</div>' +
      '<p class="wurf-tipp">' + esc(t.tippKamera) + '</p>' +
    '</div>';
  }

  function tippsHtml(tipps) {
    const t = T();
    const sp = spracheJetzt();
    const liste = Array.isArray(tipps) ? tipps : [];
    if (!liste.length) return "";
    return '<div class="wurf-tipps">' + liste.map(function (x) {
      const text = sp === "en" ? x.en : x.de;
      const bereich = (t.bereiche && t.bereiche[x.bereich]) || x.bereich;
      return '<div class="wurf-tipp ' + (x.gut ? "gut" : "acht") + '">' +
        '<div class="wurf-tipp-kopf"><span class="wurf-tipp-bereich">' + esc(bereich) + '</span><span class="wurf-tipp-art">' + esc(x.gut ? t.gutArt : t.tippArt) + '</span></div>' +
        '<p>' + esc(text) + '</p>' +
      '</div>';
    }).join("") + '</div>';
  }

  function analyseHtml() {
    const t = T();
    const sp = spracheJetzt();
    const i = Math.max(0, Math.min(w.wuerfe.length - 1, w.aktuell));
    const r = w.wuerfe[i];
    if (!r) return introHtml();
    const nr = r.nr || (i + 1);
    const hand = r.wurfhand === "links" ? t.handLinks : t.handRechts;
    return '<div class="wurf-ansicht">' +
      '<div class="wurf-buehne wurf-buehne-analyse"><canvas id="wurfAnalyseCanvas" role="img" aria-label="' + esc(t.analyseAlt.replace("{n}", nr)) + '"></canvas></div>' +
      '<div class="wurf-legende"><span><i class="wurf-dot rot"></i>' + esc(t.legendePfad) + '</span><span><i class="wurf-dot weiss"></i>' + esc(t.legendeSkelett) + '</span></div>' +
      '<div class="wurf-meta">' +
        '<h1>' + esc(t.analyseTitel.replace("{n}", nr)) + '</h1>' +
        '<p class="wurf-meta-zeile"><span>' + esc(t.handLabel) + ': ' + esc(hand) + '</span><span>' + esc(t.sichtLabel.replace("{x}", zahlText(r.sichtbarkeit, 2, sp))) + '</span></p>' +
        '<p class="wurf-badge ' + (r.sicher ? "sicher" : "unsicher") + '">' + esc(r.sicher ? t.sicherLabel : t.unsicherLabel) + '</p>' +
      '</div>' +
      '<h2 class="wurf-abschnitt">' + esc(t.tippsTitel) + '</h2>' +
      tippsHtml(r.tipps) +
      '<p class="wurf-fussnote">' + esc(t.fussnote) + '</p>' +
      '<div class="wurf-knoepfe">' +
        '<button type="button" class="knopf gold wurf-gross" data-aktion="wurf-nochmal">' + esc(t.nochEinWurf) + '</button>' +
        (w.wuerfe.length >= 2 ? '<button type="button" class="knopf wurf-gross" data-aktion="wurf-vergleich">' + esc(t.vergleichen) + '</button>' : "") +
        '<button type="button" class="knopf leise" data-aktion="wurf-neu">' + esc(t.neuStarten) + '</button>' +
      '</div>' +
    '</div>';
  }

  function referenzWahl() {
    if (!w || w.wuerfe.length < 2) return null;
    const aktuell = Math.max(0, Math.min(w.wuerfe.length - 1, w.aktuell));
    if (aktuell < 1) return null;
    if (w.vergleich === "bester") {
      const idxListe = [];
      w.wuerfe.forEach(function (x, i) { if (i !== aktuell) idxListe.push(i); });
      const andere = idxListe.map(function (i) { return w.wuerfe[i]; });
      const best = L.wurfBester(andere);
      if (best >= 0) return { aktuellIdx: aktuell, refIdx: idxListe[best], modus: "bester" };
    }
    return { aktuellIdx: aktuell, refIdx: aktuell - 1, modus: "vorheriger" };
  }

  function vergleichHtml() {
    const t = T();
    const sp = spracheJetzt();
    const wahl = referenzWahl();
    if (!wahl) {
      return '<div class="wurf-ansicht">' +
        '<p class="wurf-lead">' + esc(t.vergleichZuWenig) + '</p>' +
        '<div class="wurf-knoepfe">' +
          '<button type="button" class="knopf gold wurf-gross" data-aktion="wurf-nochmal">' + esc(t.nochEinWurf) + '</button>' +
          (w.wuerfe.length ? '<button type="button" class="knopf leise" data-aktion="wurf-analyse">' + esc(t.zurAnalyse) + '</button>' : "") +
        '</div>' +
      '</div>';
    }
    const a = w.wuerfe[wahl.aktuellIdx], b = w.wuerfe[wahl.refIdx];
    const aNr = a.nr || (wahl.aktuellIdx + 1);
    const bNr = b.nr || (wahl.refIdx + 1);
    const vgl = L.wurfVergleichen(a, b);
    const refLabel = (wahl.modus === "bester" ? t.refLabelBester : t.refLabelVorheriger).replace("{n}", bNr);
    return '<div class="wurf-ansicht">' +
      '<div class="wurf-buehne wurf-buehne-analyse"><canvas id="wurfVergleichCanvas" role="img" aria-label="' + esc(t.vergleichAlt) + '"></canvas></div>' +
      '<div class="wurf-legende"><span><i class="wurf-dot rot"></i>' + esc(t.legendeRot.replace("{n}", aNr)) + '</span><span><i class="wurf-dot weiss"></i>' + esc(t.legendeWeiss.replace("{ref}", refLabel)) + '</span></div>' +
      '<div class="wurf-ref-wahl" role="group" aria-label="' + esc(t.refWahl) + '">' +
        '<button type="button" class="wurf-ref' + (wahl.modus === "vorheriger" ? " aktiv" : "") + '" data-aktion="wurf-referenz" data-wert="vorheriger" aria-pressed="' + (wahl.modus === "vorheriger") + '">' + esc(t.refVorheriger) + '</button>' +
        '<button type="button" class="wurf-ref' + (wahl.modus === "bester" ? " aktiv" : "") + '" data-aktion="wurf-referenz" data-wert="bester" aria-pressed="' + (wahl.modus === "bester") + '">' + esc(t.refBester) + '</button>' +
      '</div>' +
      (wahl.modus === "bester" ? '<p class="wurf-hinweis">' + esc(t.refBesterHinweis) + '</p>' : "") +
      '<h2 class="wurf-abschnitt">' + esc(t.vergleichTitelTipps) + '</h2>' +
      tippsHtml(vgl.tipps) +
      '<p class="wurf-fussnote">' + esc(t.fussnote) + ' ' + esc(t.vergleichFussnote) + '</p>' +
      '<div class="wurf-knoepfe">' +
        '<button type="button" class="knopf gold wurf-gross" data-aktion="wurf-nochmal">' + esc(t.nochEinWurf) + '</button>' +
        '<button type="button" class="knopf wurf-gross" data-aktion="wurf-analyse">' + esc(t.zurAnalyse) + '</button>' +
        '<button type="button" class="knopf leise" data-aktion="wurf-neu">' + esc(t.neuStarten) + '</button>' +
      '</div>' +
    '</div>';
  }

  function zeichnen() {
    const el = $("#" + WURF_ID);
    if (!el) return;
    if (!w) {
      el.hidden = true;
      el.innerHTML = "";
      return;
    }
    const t = T();
    let inhalt;
    if (w.ansicht === "intro") inhalt = introHtml();
    else if (w.ansicht === "kamera") inhalt = kameraHtml();
    else if (w.ansicht === "vergleich") inhalt = vergleichHtml();
    else inhalt = analyseHtml();
    el.hidden = false;
    el.setAttribute("aria-label", t.titel);
    el.innerHTML = '<div class="wurf-kopf">' + kopfHtml() + '</div><div class="wurf-inhalt" id="wurfInhalt">' + inhalt + '</div>';
    nachZeichnen();
  }

  function nachZeichnen() {
    if (!w) return;
    if (w.ansicht === "kamera") {
      if (ST.lauf) videoAnhaengen();
      phasenKnoepfe();
      return;
    }
    if (w.ansicht === "analyse") { analyseZeichnen(); return; }
    if (w.ansicht === "vergleich") { vergleichZeichnen(); }
  }

  /* ---------- Kamera und Aufnahme ---------- */

  function kameraFehlerText(e) {
    const t = T();
    const name = e && e.name ? e.name : "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") return t.kameraFehlerPerm;
    if (name === "NotFoundError" || name === "DevicesNotFoundError") return t.kameraFehlerNone;
    if (name === "NotReadableError" || name === "TrackStartError") return t.kameraFehlerBusy;
    if (name === "TypeError") return t.kameraFehlerSicher;
    return t.kameraFehlerAllg;
  }

  function statusDirekt(text, art) {
    const el = $("#wurfStatus");
    if (!el) return;
    if (el.textContent !== text) el.textContent = text;
    el.className = "wurf-status" + (art ? " wurf-status-" + art : "");
    if (w) el.dataset.phase = w.phase;
  }

  function ladeTextSetzen(text) {
    const el = $("#wurfLadeText");
    if (el) el.textContent = text || "";
  }

  function countdownSetzen(text) {
    const el = $("#wurfCountdown");
    if (!el) return;
    if (!text) { el.hidden = true; el.textContent = ""; return; }
    el.hidden = false;
    if (el.textContent !== text) el.textContent = text;
  }

  function phasenKnoepfe() {
    if (!w || w.ansicht !== "kamera") return;
    const laeuft = w.phase === "countdown" || w.phase === "aufnahme";
    const a = $("#wurfAufnehmenBtn"), s = $("#wurfStoppBtn"), c = $("#wurfWechselnBtn");
    if (a) { a.hidden = laeuft || w.phase === "auswertung"; a.disabled = !!w.laedt; }
    if (s) { s.hidden = !laeuft; s.disabled = w.phase === "auswertung"; }
    if (c) c.disabled = !!w.laedt || laeuft || w.phase === "auswertung";
  }

  function videoAnhaengen() {
    const lauf = ST.lauf, video = $("#wurfVideo");
    if (!lauf || !video) return;
    if (video.srcObject !== lauf.stream) {
      try { video.srcObject = lauf.stream; } catch (e) {}
    }
    try {
      const p = video.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
    } catch (e) {}
  }

  function laufBeenden() {
    if (ST.raf) { cancelAnimationFrame(ST.raf); ST.raf = 0; }
    const lauf = ST.lauf;
    ST.lauf = null;
    if (!lauf) return;
    const video = $("#wurfVideo");
    if (video) {
      try { video.pause(); video.srcObject = null; } catch (e) {}
    }
    if (lauf.stream) {
      try { lauf.stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
    }
  }

  async function poseLaden() {
    if (ST.pose) return ST.pose;
    if (ST.poseLaden) return ST.poseLaden;
    ST.poseLaden = (async function () {
      const mod = await import("./pose/vision_bundle.mjs");
      const vision = await mod.FilesetResolver.forVisionTasks("pose/wasm");
      const optionen = {
        runningMode: "VIDEO", numPoses: 1,
        minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5
      };
      let lm;
      try {
        lm = await mod.PoseLandmarker.createFromOptions(vision, Object.assign({
          baseOptions: { modelAssetPath: "pose/pose_landmarker_lite.task", delegate: "GPU" }
        }, optionen));
      } catch (e) {
        lm = await mod.PoseLandmarker.createFromOptions(vision, Object.assign({
          baseOptions: { modelAssetPath: "pose/pose_landmarker_lite.task", delegate: "CPU" }
        }, optionen));
      }
      ST.pose = lm;
      return lm;
    })();
    try {
      return await ST.poseLaden;
    } catch (e) {
      ST.poseLaden = null;
      throw e;
    }
  }

  async function kameraStarten(wechsel) {
    if (!w) return;
    const token = ++ST.token;
    const t = T();
    w.fehler = "";
    w.fehlerTitel = "";
    w.hinweis = "";
    w.phase = "bereit";
    w.ansicht = "kamera";
    if (wechsel) w.richtung = w.richtung === "user" ? "environment" : "user";
    ST.frames = [];
    laufBeenden();
    w.laedt = true;
    w.ladeText = t.laedtKamera;
    zeichnen();
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      w.laedt = false;
      w.fehlerTitel = t.fehlerKameraTitel;
      w.fehler = t.kameraFehlerSicher;
      zeichnen();
      return;
    }
    const videoOpts = { width: { ideal: 1280 }, height: { ideal: 720 } };
    if (w.richtung === "user" || w.richtung === "environment") videoOpts.facingMode = { ideal: w.richtung };
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: videoOpts });
    } catch (e) {
      if (!w || token !== ST.token) return;
      w.laedt = false;
      w.fehlerTitel = t.fehlerKameraTitel;
      w.fehler = kameraFehlerText(e);
      zeichnen();
      return;
    }
    if (!w || token !== ST.token) {
      try { stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
      return;
    }
    w.ladeText = T().laedtModell;
    ladeTextSetzen(w.ladeText);
    let lm = null;
    try {
      lm = await poseLaden();
    } catch (e) {
      try { stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e2) {}
      if (!w || token !== ST.token) return;
      w.laedt = false;
      w.fehlerTitel = T().fehlerKameraTitel;
      w.fehler = T().poseFehler;
      zeichnen();
      return;
    }
    if (!w || token !== ST.token) {
      try { stream.getTracks().forEach(function (tr) { tr.stop(); }); } catch (e) {}
      return;
    }
    if (wechsel) {
      w.wuerfe = [];
      w.aktuell = -1;
      w.vergleich = "vorheriger";
      w.nr = 0;
      w.hinweis = T().kameraGewechselt;
    }
    ST.lauf = { token: token, stream: stream, lm: lm, letztePose: null, letzteVideoZeit: -1, breite: 0, hoehe: 0 };
    w.laedt = false;
    w.ladeText = "";
    w.phase = "bereit";
    zeichnen();
    schleife(token);
  }

  function schleife(token) {
    const lauf = ST.lauf;
    if (!lauf || lauf.token !== token) return;
    const jetzt = performance.now();
    if (w && w.ansicht === "kamera" && !w.laedt && !w.fehler) {
      const t = T();
      if (w.phase === "countdown") {
        const rest = ST.countdownEnde - jetzt;
        if (rest <= 0) {
          w.phase = "aufnahme";
          ST.aufnahmeStart = jetzt;
          ST.letztePruefung = jetzt;
          ST.frames = [];
          phasenKnoepfe();
          countdownSetzen(t.wirfKurz);
          statusDirekt(t.statusWirf, "aufnahme");
        } else {
          const zahl = rest > 1400 ? "3" : (rest > 700 ? "2" : "1");
          countdownSetzen(zahl);
          const el = $("#wurfStatus");
          if (el) {
            el.className = "wurf-status wurf-status-countdown";
            const txt = t.statusCountdown + " " + zahl;
            if (el.textContent !== txt) el.textContent = txt;
          }
        }
      }
      let gestoppt = false;
      if (w.phase === "aufnahme") {
        const dauer = jetzt - ST.aufnahmeStart;
        if (dauer > 800) {
          countdownSetzen("");
          if (dauer < 6500) statusDirekt(t.statusAufnahme, "aufnahme");
        }
        if (dauer >= 6500) {
          aufnahmeStoppen();
          gestoppt = true;
        } else if (jetzt - ST.letztePruefung >= 180 && ST.frames.length >= 10) {
          ST.letztePruefung = jetzt;
          const aus = L.wurfAuswerten(ST.frames, { breite: lauf.breite, hoehe: lauf.hoehe });
          if (aus.ok && typeof aus.releaseT === "number") {
            const letzteT = ST.frames[ST.frames.length - 1].t;
            if (letzteT - aus.releaseT >= 900) {
              aufnahmeStoppen();
              gestoppt = true;
            }
          }
        }
      }
      if (!gestoppt) {
        const video = $("#wurfVideo"), canvas = $("#wurfCanvas");
        if (video && video.readyState >= 2 && video.videoWidth > 0) {
          lauf.breite = video.videoWidth;
          lauf.hoehe = video.videoHeight;
          if (video.currentTime !== lauf.letzteVideoZeit) {
            lauf.letzteVideoZeit = video.currentTime;
            let pose = null;
            try {
              const res = lauf.lm.detectForVideo(video, jetzt);
              if (res && res.landmarks && res.landmarks[0]) {
                pose = res.landmarks[0].map(function (p) {
                  return [p.x, p.y, p.visibility == null ? 1 : p.visibility];
                });
              }
            } catch (e) { pose = null; }
            lauf.letztePose = pose;
            if (w && w.phase === "aufnahme") ST.frames.push({ t: jetzt - ST.aufnahmeStart, punkte: pose || [] });
            if (canvas) liveZeichnen(canvas, video.videoWidth, video.videoHeight, pose);
            if (w && w.phase === "bereit") statusDirekt(pose ? t.statusBereit : t.statusKeinePose, pose ? "ok" : "warn");
          }
        } else if (w && w.phase === "bereit") {
          statusDirekt(t.statusKamera, "");
        }
      }
    }
    ST.raf = requestAnimationFrame(function () { schleife(token); });
  }

  function aufnahmeStarten() {
    if (!w || w.ansicht !== "kamera" || w.laedt || w.fehler) return;
    const lauf = ST.lauf;
    if (!lauf || lauf.token !== ST.token) return;
    if (w.phase !== "bereit") return;
    const t = T();
    w.phase = "countdown";
    w.hinweis = "";
    ST.countdownEnde = performance.now() + 2100;
    ST.frames = [];
    const h = $("#wurfHinweis");
    if (h) h.remove();
    phasenKnoepfe();
    countdownSetzen("3");
    statusDirekt(t.statusCountdown + " 3", "countdown");
  }

  function aufnahmeStoppen() {
    if (!w || w.ansicht !== "kamera") return;
    const t = T();
    if (w.phase === "countdown") {
      w.phase = "bereit";
      countdownSetzen("");
      phasenKnoepfe();
      statusDirekt(t.statusKamera, "");
      return;
    }
    if (w.phase !== "aufnahme") return;
    w.phase = "auswertung";
    countdownSetzen("");
    phasenKnoepfe();
    statusDirekt(t.statusAuswertung, "countdown");
    aufnahmeFertig();
  }

  function aufnahmeFertig() {
    if (!w || w.phase !== "auswertung") return;
    const t = T();
    const lauf = ST.lauf;
    const frames = ST.frames;
    ST.frames = [];
    const breite = (lauf && lauf.breite) || 640;
    const hoehe = (lauf && lauf.hoehe) || 480;
    const aus = L.wurfAuswerten(frames, { breite: breite, hoehe: hoehe });
    if (!aus.ok) {
      w.phase = "bereit";
      w.hinweis = aus.grund === "keine_bewegung" ? t.grundKeineBewegung : (aus.grund === "keine_pose" ? t.grundKeinePose : t.grundZuKurz);
      zeichnen();
      statusDirekt(t.statusKamera, "");
      return;
    }
    w.nr = (w.nr || 0) + 1;
    aus.nr = w.nr;
    w.wuerfe.push(aus);
    if (w.wuerfe.length > 6) w.wuerfe.shift();
    w.aktuell = w.wuerfe.length - 1;
    w.phase = "bereit";
    w.hinweis = "";
    w.ansicht = "analyse";
    zeichnen();
    const inhalt = $("#wurfInhalt");
    if (inhalt) inhalt.scrollTop = 0;
  }

  function ansichtWechseln(ansicht) {
    if (!w) return;
    w.ansicht = ansicht;
    w.phase = "bereit";
    ST.frames = [];
    if (ansicht === "kamera") w.hinweis = "";
    zeichnen();
    if (ansicht === "kamera" && !ST.lauf) {
      kameraStarten(false);
      return;
    }
    const inhalt = $("#wurfInhalt");
    if (inhalt) inhalt.scrollTop = 0;
  }

  /* ---------- Öffnen, Schließen, Aktionen ---------- */

  function oeffnen() {
    if (w) return;
    w = {
      sprache: spracheLesen(), ansicht: "intro", wuerfe: [], aktuell: -1, vergleich: "vorheriger",
      phase: "bereit", laedt: false, ladeText: "", fehler: "", fehlerTitel: "", hinweis: "", nr: 0,
      richtung: HANDY ? "environment" : ""
    };
    const el = $("#" + WURF_ID);
    if (!el) { w = null; return; }
    el.hidden = false;
    document.body.classList.add("wurf-aktiv");
    zeichnen();
    const inhalt = $("#wurfInhalt");
    if (inhalt) inhalt.scrollTop = 0;
  }

  function schliessen() {
    if (!w) return;
    w = null;
    ST.token++;
    ST.frames = [];
    laufBeenden();
    document.body.classList.remove("wurf-aktiv");
    const el = $("#" + WURF_ID);
    if (el) {
      el.hidden = true;
      el.innerHTML = "";
    }
    try {
      const b = document.querySelector('[data-aktion="wurf-oeffnen"]');
      if (b && b.focus) b.focus({ preventScroll: true });
    } catch (e) {}
  }

  function aufraeumen() {
    if (!w) return;
    schliessen();
  }

  async function aktion(a, el) {
    if (!w) return;
    if (a === "wurf-zu") { schliessen(); return; }
    if (a === "wurf-sprache") {
      const sp = el && el.dataset && el.dataset.wert === "en" ? "en" : "de";
      w.sprache = sp;
      try { localStorage.setItem(KEY_SPRACHE, sp); } catch (e) {}
      zeichnen();
      return;
    }
    if (a === "wurf-kamera") { await kameraStarten(false); return; }
    if (a === "wurf-kamera-wechseln") { await kameraStarten(true); return; }
    if (a === "wurf-aufnahme") { aufnahmeStarten(); return; }
    if (a === "wurf-stopp") { aufnahmeStoppen(); return; }
    if (a === "wurf-nochmal") { ansichtWechseln("kamera"); return; }
    if (a === "wurf-vergleich") { ansichtWechseln("vergleich"); return; }
    if (a === "wurf-analyse") { ansichtWechseln("analyse"); return; }
    if (a === "wurf-referenz") {
      w.vergleich = el && el.dataset && el.dataset.wert === "bester" ? "bester" : "vorheriger";
      zeichnen();
      return;
    }
    if (a === "wurf-neu") {
      w.wuerfe = [];
      w.aktuell = -1;
      w.vergleich = "vorheriger";
      w.nr = 0;
      ansichtWechseln("kamera");
      return;
    }
  }

  window.FlightBullWurf = {
    oeffnen: oeffnen,
    schliessen: schliessen,
    aufraeumen: aufraeumen,
    istOffen: istOffen,
    aktion: aktion
  };
})();
