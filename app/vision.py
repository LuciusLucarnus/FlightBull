"""FlightBull – Kamera-Auswertung.

Kalibrierung über vier Punkte, Zuordnung von Bildpunkten zum Dartboard und
Erkennung neuer Darts durch Vergleich mit einem leeren Referenzbild.

Alle Board-Maße sind Millimeter (Standard-Steeldartboard).
"""
from __future__ import annotations

import math

import cv2
import numpy as np

INNENBULL = 6.35
AUSSENBULL = 15.9
TRIPLE_INNEN = 99.0
TRIPLE_AUSSEN = 107.0
DOPPEL_INNEN = 162.0
DOPPEL_AUSSEN = 170.0
RING_MITTE = (DOPPEL_INNEN + DOPPEL_AUSSEN) / 2.0  # 166 mm

SEGMENTE = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]

RINGE = [INNENBULL, AUSSENBULL, TRIPLE_INNEN, TRIPLE_AUSSEN, DOPPEL_INNEN, DOPPEL_AUSSEN]


def feld_aus_mm(x: float, y: float, toleranz: float = 1.0) -> dict:
    """Bestimmt Feld, Ring und Punkte aus Board-Koordinaten in Millimetern."""
    r = math.hypot(x, y)
    winkel = (math.degrees(math.atan2(x, y)) + 360.0) % 360.0
    idx = int((winkel + 9.0) // 18.0) % 20
    segment = SEGMENTE[idx]
    ring_abstand = min(abs(r - b) for b in RINGE)
    # Feldgrenzen liegen bei 9, 27, 45 ... Grad. Abstand zur nächsten Grenze:
    bis_grenze = (winkel - 9.0) % 18.0
    sektor_abstand_grad = min(bis_grenze, 18.0 - bis_grenze)
    sektor_abstand = math.radians(sektor_abstand_grad) * r if r > AUSSENBULL else 99.0
    randabstand = min(ring_abstand, sektor_abstand)

    if r <= INNENBULL:
        return _feld(25, 2, 50, "D-Bull", r, randabstand)
    if r <= AUSSENBULL:
        return _feld(25, 1, 25, "Bull", r, randabstand)
    if r <= TRIPLE_INNEN:
        return _feld(segment, 1, segment, "S%d" % segment, r, randabstand)
    if r <= TRIPLE_AUSSEN:
        return _feld(segment, 3, segment * 3, "T%d" % segment, r, randabstand)
    if r <= DOPPEL_INNEN:
        return _feld(segment, 1, segment, "S%d" % segment, r, randabstand)
    if r <= DOPPEL_AUSSEN + toleranz:
        return _feld(segment, 2, segment * 2, "D%d" % segment, r, randabstand)
    return {
        "segment": 0,
        "mult": 0,
        "punkte": 0,
        "label": "Daneben",
        "radius": r,
        "randabstand": -abs(r - DOPPEL_AUSSEN),
        "aussen": True,
    }


def _feld(segment, mult, punkte, label, radius, randabstand):
    return {
        "segment": int(segment),
        "mult": int(mult),
        "punkte": int(punkte),
        "label": label,
        "radius": float(radius),
        "randabstand": float(randabstand),
        "aussen": False,
    }


def kalibrieren(punkte, min_abstand: float = 40.0) -> np.ndarray:
    """Berechnet die Abbildung Bild -> Board aus vier Klick-Punkten.

    Reihenfolge: Doppelfeld 20 oben, 6 rechts, 3 unten, 11 links.
    """
    pts = np.asarray(punkte, dtype=np.float64)
    if pts.shape != (4, 2) or not np.isfinite(pts).all():
        raise ValueError("Es werden genau vier gültige Punkte gebraucht.")
    f32 = pts.astype(np.float32)
    if cv2.contourArea(f32) < 1000:
        raise ValueError("Die vier Punkte liegen zu nah beieinander.")
    if not cv2.isContourConvex(f32):
        raise ValueError("Die vier Punkte bilden kein Viereck.")

    mx, my = pts[:, 0].mean(), pts[:, 1].mean()
    erwartet = [-90.0, 0.0, 90.0, 180.0]  # Bildkoordinaten, y zeigt nach unten
    for (x, y), soll in zip(pts, erwartet):
        ist = math.degrees(math.atan2(y - my, x - mx))
        diff = abs((ist - soll + 180.0) % 360.0 - 180.0)
        if diff > 50.0:
            raise ValueError(
                "Bitte in dieser Reihenfolge tippen: Doppelfeld 20 (oben), 6 (rechts), 3 (unten), 11 (links)."
            )

    ziel = np.array(
        [
            [0.0, RING_MITTE],
            [RING_MITTE, 0.0],
            [0.0, -RING_MITTE],
            [-RING_MITTE, 0.0],
        ],
        dtype=np.float32,
    )
    H, _ = cv2.findHomography(f32, ziel, 0)
    if H is None or not np.isfinite(H).all():
        raise ValueError("Die vier Punkte passen nicht. Bitte noch einmal tippen.")
    abstand = float(np.linalg.norm(pts[0] - pts[1]))
    if abstand < min_abstand:
        raise ValueError("Die Kamera sieht das Board zu klein. Bitte näher heran oder höher auflösen.")
    return H


def bild_zu_mm(H: np.ndarray, x: float, y: float) -> tuple[float, float]:
    p = np.array([x, y, 1.0], dtype=np.float64)
    q = H @ p
    if abs(q[2]) < 1e-9:
        return 0.0, 0.0
    return float(q[0] / q[2]), float(q[1] / q[2])


def punkte_im_bild(H: np.ndarray, radius: float = DOPPEL_AUSSEN, anzahl: int = 96) -> np.ndarray:
    inv = np.linalg.inv(H)
    out = []
    for i in range(anzahl):
        a = 2.0 * math.pi * i / anzahl
        x = math.sin(a) * radius
        y = math.cos(a) * radius
        q = inv @ np.array([x, y, 1.0])
        if abs(q[2]) < 1e-9:
            continue
        out.append([q[0] / q[2], q[1] / q[2]])
    return np.array(out, dtype=np.int32)


def _maske(H: np.ndarray, breite: int, hoehe: int, radius: float = 172.0) -> np.ndarray:
    m = np.zeros((hoehe, breite), dtype=np.uint8)
    poly = punkte_im_bild(H, radius, 96)
    if len(poly) >= 3:
        cv2.fillPoly(m, [poly], 255)
    return m


def _beschreibe_feld(feld: dict) -> str:
    return "%s (%d Punkte)" % (feld["label"], feld["punkte"])


def erkennen(bild, referenz, H, optionen: dict | None = None) -> dict:
    """Vergleicht ein Kamerabild mit dem leeren Board und findet neue Darts."""
    opt = {"schwelle": 28, "max_treffer": 3, "rand_sicher": 2.0}
    if optionen:
        opt.update(optionen)

    leer = {"treffer": [], "sicher": False, "hinweis": "", "aenderung": 0.0}
    if bild is None:
        return {**leer, "fehler": "Kein Kamerabild. Ist die Kamera verbunden?"}
    if referenz is None:
        return {**leer, "fehler": "Noch keine Referenz vom leeren Board gespeichert."}
    if H is None:
        return {**leer, "fehler": "Das Board ist noch nicht eingerichtet."}

    hoehe, breite = bild.shape[:2]
    ref = referenz
    if ref.shape[:2] != (hoehe, breite):
        ref = cv2.resize(ref, (breite, hoehe), interpolation=cv2.INTER_AREA)

    grau = cv2.cvtColor(bild, cv2.COLOR_BGR2GRAY)
    refg = cv2.cvtColor(ref, cv2.COLOR_BGR2GRAY)
    # Automatische Helligkeit etwas ausgleichen, damit Gegenlicht nicht alles auslöst.
    m1, s1 = float(grau.mean()), float(grau.std()) + 1e-6
    m2, s2 = float(refg.mean()), float(refg.std()) + 1e-6
    refg = np.clip((refg.astype(np.float32) - m2) * (s1 / s2) + m1, 0, 255).astype(np.uint8)
    diff = cv2.absdiff(grau, refg)
    diff = cv2.GaussianBlur(diff, (5, 5), 0)

    board = _maske(H, breite, hoehe)
    board_flaeche = int(np.count_nonzero(board))
    if board_flaeche < 5000:
        return {**leer, "fehler": "Das Board ist im Bild zu klein. Bitte die Einrichtung wiederholen."}

    _, roh = cv2.threshold(diff, opt["schwelle"], 255, cv2.THRESH_BINARY)
    aenderung = float(np.count_nonzero(cv2.bitwise_and(roh, board))) / float(board_flaeche)

    maske = cv2.bitwise_and(roh, board)
    maske = cv2.morphologyEx(maske, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    maske = cv2.morphologyEx(maske, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    anzahl, labels, stats, _ = cv2.connectedComponentsWithStats(maske, 8)

    min_flaeche = max(24, int(board_flaeche * 0.000015))
    max_flaeche = max(1200, int(board_flaeche * 0.03))

    kandidaten = []
    for i in range(1, anzahl):
        x, y, w, h, flaeche = [int(v) for v in stats[i]]
        if flaeche < min_flaeche or flaeche > max_flaeche:
            continue
        ys, xs = np.where(labels == i)
        if len(xs) < 6:
            continue
        q = H @ np.vstack([xs.astype(np.float64), ys.astype(np.float64), np.ones(len(xs))])
        qx = q[0] / q[2]
        qy = q[1] / q[2]
        radien = np.hypot(qx, qy)
        k = int(np.argmin(radien))
        nah = np.abs(radien - radien[k]) < 1.6
        tip_x = float(xs[nah].mean())
        tip_y = float(ys[nah].mean())
        mx, my = bild_zu_mm(H, tip_x, tip_y)
        feld = feld_aus_mm(mx, my, toleranz=2.0)
        if feld["radius"] > 174.0:
            continue
        lang = max(w, h) / max(1.0, float(min(w, h)))
        sicher = (
            not feld["aussen"]
            and feld["randabstand"] >= opt["rand_sicher"]
            and flaeche >= min_flaeche * 1.4
            and flaeche <= max_flaeche * 0.55
        )
        kandidaten.append(
            {
                "segment": feld["segment"],
                "mult": feld["mult"],
                "punkte": feld["punkte"],
                "label": feld["label"],
                "radius": round(float(feld["radius"]), 1),
                "randabstand": round(float(feld["randabstand"]), 1),
                "flaeche": flaeche,
                "laenge": round(float(lang), 2),
                "bildpunkt": [round(tip_x, 1), round(tip_y, 1)],
                "sicher": bool(sicher),
            }
        )

    # Doppelte Treffer (Schatten, getrennte Teile) zusammenfassen.
    kandidaten.sort(key=lambda t: t["flaeche"], reverse=True)
    treffer = []
    for t in kandidaten:
        if any(abs(t["radius"] - u["radius"]) < 7.0 and
               math.hypot(t["bildpunkt"][0] - u["bildpunkt"][0], t["bildpunkt"][1] - u["bildpunkt"][1]) < 14.0
               for u in treffer):
            continue
        treffer.append(t)
    if len(treffer) > opt["max_treffer"]:
        treffer = treffer[: opt["max_treffer"]]
        for t in treffer:
            t["sicher"] = False

    warnung = ""
    if aenderung > 0.24:
        warnung = "Das Board hat sich zu stark verändert. Licht prüfen und Referenz neu aufnehmen."
    if abs(m1 - m2) > 24:
        warnung = warnung or "Die Helligkeit ist deutlich anders als bei der Referenz."

    sicher = (
        not warnung
        and len(treffer) == 3
        and all(t["sicher"] for t in treffer)
    )

    hinweis = warnung
    if not treffer:
        hinweis = hinweis or "Keine Darts erkannt. Sind die Darts im Bild?"
    elif len(treffer) < 3:
        hinweis = hinweis or "Es wurden nur %d von 3 Darts erkannt. Bitte prüfen." % len(treffer)
    elif not sicher and not warnung:
        hinweis = hinweis or "Ein Treffer liegt nah an einer Feldgrenze. Bitte prüfen."

    ergebnis = {
        "treffer": treffer,
        "sicher": bool(sicher),
        "hinweis": hinweis,
        "aenderung": round(aenderung, 4),
        "bild": _zeichne(bild, H, treffer),
        "bildgroesse": [breite, hoehe],
    }
    return ergebnis


def _zeichne(bild, H, treffer):
    out = bild.copy()
    poly = punkte_im_bild(H, DOPPEL_AUSSEN, 96)
    if len(poly) >= 3:
        cv2.polylines(out, [poly], True, (80, 200, 120), 2, cv2.LINE_AA)
    for i, t in enumerate(treffer):
        x, y = int(t["bildpunkt"][0]), int(t["bildpunkt"][1])
        cv2.circle(out, (x, y), 7, (0, 215, 255), 2, cv2.LINE_AA)
        cv2.putText(
            out,
            "%d %s" % (i + 1, t["label"]),
            (x + 10, y - 10),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.62,
            (0, 215, 255),
            2,
            cv2.LINE_AA,
        )
    return out


def jpeg(bild, qualitaet: int = 78) -> bytes:
    ok, buf = cv2.imencode(".jpg", bild, [int(cv2.IMWRITE_JPEG_QUALITY), int(qualitaet)])
    if not ok:
        raise RuntimeError("Bild konnte nicht gespeichert werden.")
    return buf.tobytes()
