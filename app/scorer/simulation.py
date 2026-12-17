"""Synthetische Kameras, Bildverarbeitung und Messwerte für den Scorer.

Der Simulationsmodus erzeugt drei perspektivische Kamerabilder einer
synthetischen Scheibe, zeichnet einen Dart hinein, verrauscht die Bilder und
lässt anschließend denselben Erkennungsweg laufen wie im Kameramodus:
Frame-Differenz, Kontur/Tip, Homographie zurück auf die Board-Ebene und
Fusion der drei Kameras. Die Messwerte sind ausdrücklich synthetisch.
"""
from __future__ import annotations

import math
import time
from functools import lru_cache

import cv2
import numpy as np

import board
import kalibrierung

# Drei Kameras im Abstand von 120° (linke, mittlere, rechte Kamera).
KAMERA_WINKEL = (-60.0, 0.0, 60.0)
BILD_BREITE = 960
BILD_HOEHE = 720

# Synthetische Kamera: Lochkamera-Modell (mm / Pixel).
ABSTAND_MM = 850.0
BRENNWEITE_PX = 900.0
CX = BILD_BREITE / 2.0
CY = BILD_HOEHE / 2.0
EBENE_MM = 240.0
KANON_PX = 960
KANON_MM_PRO_PX = 2.0

RAUSCHEN_SIGMA = 1.4


def projiziere(x_mm: float, y_mm: float, theta_grad: float) -> tuple[float, float]:
    """Projiziert einen Boardpunkt (mm) in das synthetische Kamerabild."""
    rad = math.radians(theta_grad)
    denom = ABSTAND_MM - x_mm * math.sin(rad)
    if denom < 10.0:
        denom = 10.0
    px = CX + BRENNWEITE_PX * x_mm * math.cos(rad) / denom
    py = CY + BRENNWEITE_PX * y_mm / denom
    return float(px), float(py)


def kamera_homographie(theta_grad: float) -> np.ndarray:
    """Homographie Board-mm -> Bildpixel für eine synthetische Kamera."""
    ecken = [
        (-EBENE_MM, -EBENE_MM),
        (EBENE_MM, -EBENE_MM),
        (EBENE_MM, EBENE_MM),
        (-EBENE_MM, EBENE_MM),
    ]
    ziel = [projiziere(x, y, theta_grad) for x, y in ecken]
    return cv2.getPerspectiveTransform(
        np.array(ecken, dtype=np.float32), np.array(ziel, dtype=np.float32)
    )


def _warp_ebene_zu_kamera(kanonisch: np.ndarray, theta_grad: float) -> np.ndarray:
    """Warpt ein kanonisches Bild (960×960, ±240 mm) in die Kameraperspektive."""
    # kanonische Pixel -> Board-mm: x_mm = (px - 480) / 2
    kanon_zu_mm = np.array([[0.5, 0.0, -EBENE_MM], [0.0, 0.5, -EBENE_MM], [0.0, 0.0, 1.0]], dtype=np.float64)
    H = kamera_homographie(theta_grad).astype(np.float64) @ kanon_zu_mm
    if kanonisch.ndim == 2:
        return cv2.warpPerspective(
            kanonisch, H, (BILD_BREITE, BILD_HOEHE), flags=cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_CONSTANT, borderValue=12,
        )
    return cv2.warpPerspective(
        kanonisch, H, (BILD_BREITE, BILD_HOEHE), flags=cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_CONSTANT, borderValue=(12, 12, 12),
    )


def _sektor_polygon(cx: float, cy: float, r0: float, r1: float, mitte_grad: float, halb_grad: float = 9.0) -> np.ndarray:
    punkte = []
    schritte = 10
    for i in range(schritte + 1):
        a = math.radians(mitte_grad - halb_grad + (2.0 * halb_grad) * i / schritte)
        punkte.append([cx + r1 * math.cos(a), cy + r1 * math.sin(a)])
    for i in range(schritte, -1, -1):
        a = math.radians(mitte_grad - halb_grad + (2.0 * halb_grad) * i / schritte)
        punkte.append([cx + r0 * math.cos(a), cy + r0 * math.sin(a)])
    return np.array(punkte, dtype=np.int32)


def _kanonische_scheibe_zeichnen() -> np.ndarray:
    """Zeichnet eine Scheibe aus Sicht senkrecht von vorn (BGR, 960×960)."""
    img = np.full((KANON_PX, KANON_PX, 3), (12, 12, 12), dtype=np.uint8)
    c = KANON_PX / 2.0
    s = 1.0 / KANON_MM_PRO_PX

    def px_r(mm: float) -> int:
        return int(round(mm * s))

    cv2.circle(img, (int(c), int(c)), px_r(174), (26, 26, 26), -1, cv2.LINE_AA)
    cv2.circle(img, (int(c), int(c)), px_r(170), (16, 16, 16), -1, cv2.LINE_AA)

    hell = (205, 226, 236)   # BGR: warmes Off-White
    dunkel = (24, 24, 24)
    rot = (32, 32, 196)
    gruen = (28, 102, 28)

    for i, zahl in enumerate(board.REIHENFOLGE):
        mitte = -90.0 + i * 18.0
        basis = hell if i % 2 == 0 else dunkel
        ringfarbe = rot if i % 2 == 0 else gruen
        # Einzelfelder links und rechts vom Triple-Ring
        cv2.fillPoly(img, [_sektor_polygon(c, c, 15.9 * s, 99.0 * s, mitte)], basis, cv2.LINE_AA)
        cv2.fillPoly(img, [_sektor_polygon(c, c, 107.0 * s, 162.0 * s, mitte)], basis, cv2.LINE_AA)
        # Triple- und Doppelring
        cv2.fillPoly(img, [_sektor_polygon(c, c, 99.0 * s, 107.0 * s, mitte)], ringfarbe, cv2.LINE_AA)
        cv2.fillPoly(img, [_sektor_polygon(c, c, 162.0 * s, 170.0 * s, mitte)], ringfarbe, cv2.LINE_AA)
        # Trennlinien
        for seite in (-1, 1):
            a = math.radians(mitte + seite * 9.0)
            p1 = (int(c + 15.9 * s * math.cos(a)), int(c + 15.9 * s * math.sin(a)))
            p2 = (int(c + 170.0 * s * math.cos(a)), int(c + 170.0 * s * math.sin(a)))
            cv2.line(img, p1, p2, (30, 30, 30), 1, cv2.LINE_AA)
        # Zahl außerhalb der Scheibe
        a = math.radians(mitte)
        tx = int(c + 190.0 * s * math.cos(a))
        ty = int(c + 190.0 * s * math.sin(a))
        text = str(zahl)
        skala = 0.62
        dicke = 2
        (tw, th), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, skala, dicke)
        cv2.putText(img, text, (tx - tw // 2, ty + th // 2), cv2.FONT_HERSHEY_SIMPLEX, skala, (235, 235, 235), dicke, cv2.LINE_AA)

    for r, farbe, dicke in ((15.9, (30, 30, 30), 2), (99.0, (32, 32, 32), 2), (107.0, (32, 32, 32), 2), (162.0, (32, 32, 32), 2), (170.0, (70, 70, 70), 2)):
        cv2.circle(img, (int(c), int(c)), px_r(r), farbe, dicke, cv2.LINE_AA)
    cv2.circle(img, (int(c), int(c)), px_r(15.9), (30, 96, 30), -1, cv2.LINE_AA)
    cv2.circle(img, (int(c), int(c)), px_r(6.35), (32, 32, 196), -1, cv2.LINE_AA)
    cv2.circle(img, (int(c), int(c)), px_r(6.35), (25, 25, 25), 2, cv2.LINE_AA)
    return img


@lru_cache(maxsize=1)
def bord_kanonisch() -> np.ndarray:
    return _kanonische_scheibe_zeichnen()


@lru_cache(maxsize=4)
def hintergrund_kamera(theta_grad: float) -> np.ndarray:
    """Leere synthetische Kameraansicht der Scheibe (BGR)."""
    return _warp_ebene_zu_kamera(bord_kanonisch(), float(theta_grad))


def hintergruende_simulieren() -> list[np.ndarray]:
    return [hintergrund_kamera(theta).copy() for theta in KAMERA_WINKEL]


def _kalibrierblatt_ebene() -> np.ndarray:
    """A4-Blatt in der Board-Ebene (x ±105 mm, y ±150 mm), 3 px/mm."""
    breite, hoehe = 630, 900
    bgra = np.full((hoehe, breite, 3), 255, dtype=np.uint8)
    cx, cy = breite // 2, hoehe // 2
    s = 3.0  # px pro mm
    halb = int(round(kalibrierung.MARKER_GROESSE_MM / 2.0 * s))
    for mx, my in ((-kalibrierung.MARKER_ABSTAND_MM, -kalibrierung.MARKER_ABSTAND_MM),
                   (kalibrierung.MARKER_ABSTAND_MM, -kalibrierung.MARKER_ABSTAND_MM),
                   (kalibrierung.MARKER_ABSTAND_MM, kalibrierung.MARKER_ABSTAND_MM),
                   (-kalibrierung.MARKER_ABSTAND_MM, kalibrierung.MARKER_ABSTAND_MM)):
        px = int(round(cx + mx * s))
        py = int(round(cy + my * s))
        cv2.rectangle(bgra, (px - halb, py - halb), (px + halb, py + halb), (0, 0, 0), -1)
    cv2.line(bgra, (cx, cy - 30), (cx, cy + 30), (150, 150, 150), 2)
    cv2.line(bgra, (cx - 30, cy), (cx + 30, cy), (150, 150, 150), 2)
    return bgra


def kalibrierbild_simulieren(theta_grad: float) -> np.ndarray:
    """Synthetische Kameraansicht des Kalibrierblatts (BGR, 960×720)."""
    ebene = _kalibrierblatt_ebene()
    # Blattpixel -> Board-mm
    s = 3.0
    H_blatt = np.array(
        [[1.0 / s, 0.0, -105.0], [0.0, 1.0 / s, -150.0], [0.0, 0.0, 1.0]],
        dtype=np.float64,
    )
    H = kamera_homographie(theta_grad).astype(np.float64) @ H_blatt
    return cv2.warpPerspective(
        ebene, H, (BILD_BREITE, BILD_HOEHE), flags=cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0),
    )


def kalibrierung_simulieren() -> tuple[list[np.ndarray], float]:
    """Führt die echte Marker-Erkennung auf synthetischen Kalibrierbildern aus."""
    bilder = [kalibrierbild_simulieren(theta) for theta in KAMERA_WINKEL]
    return kalibrierung.kalibrierung_aus_bildern(bilder)


def wurf_bild(hintergrund: np.ndarray, theta_grad: float, x_mm: float, y_mm: float, rng: np.random.Generator) -> np.ndarray:
    """Zeichnet einen synthetischen Dart in ein Kamerabild und verrauscht es."""
    frame = hintergrund.copy()
    tip = projiziere(x_mm, y_mm, theta_grad)
    mitte = projiziere(0.0, 0.0, theta_grad)
    dx = tip[0] - mitte[0]
    dy = tip[1] - mitte[1]
    norm = math.hypot(dx, dy)
    if norm < 2.0:
        ux, uy = 0.0, -1.0
    else:
        ux, uy = dx / norm, dy / norm
    laenge = 48.0 + float(rng.uniform(-6.0, 6.0))
    butt = (tip[0] + ux * laenge, tip[1] + uy * laenge)
    p_tip = (int(round(tip[0])), int(round(tip[1])))
    p_butt = (int(round(butt[0])), int(round(butt[1])))
    # Der breite Schaft beginnt leicht außerhalb der Spitze, damit die
    # Stirnfläche der Linie genau an der Spitze endet.
    p_start = (int(round(tip[0] + ux * 3.0)), int(round(tip[1] + uy * 3.0)))
    # Dunkler Schaft mit heller Mitte: hebt sich auf hellen und dunklen Feldern ab.
    cv2.line(frame, p_butt, p_start, (8, 8, 8), 6, cv2.LINE_AA)
    cv2.line(frame, p_butt, p_start, (246, 246, 246), 2, cv2.LINE_AA)
    float_bild = frame.astype(np.float32)
    rauschen = rng.normal(0.0, RAUSCHEN_SIGMA, frame.shape).astype(np.float32)
    return np.clip(float_bild + rauschen, 0.0, 255.0).astype(np.uint8)


def _transformiere(H: np.ndarray, punkt: tuple[float, float]) -> tuple[float, float]:
    v = H @ np.array([punkt[0], punkt[1], 1.0], dtype=np.float64)
    return float(v[0] / v[2]), float(v[1] / v[2])


def erkennen(
    bilder: list[np.ndarray],
    hintergruende: list[np.ndarray],
    homographien: list[np.ndarray],
) -> dict | None:
    """Erkennt einen Wurf aus drei Kamerabildern und fusioniert die Koordinaten.

    Liefert None, wenn in keinem Kamerabild eine Veränderung gefunden wurde
    (Wurf nicht erkannt).
    """
    if len(bilder) != len(hintergruende) or len(bilder) != len(homographien):
        return None
    kamera_ergebnisse: list[dict] = []
    for i, (bild, hintergrund, H_img_zu_board) in enumerate(zip(bilder, hintergruende, homographien)):
        grau = cv2.cvtColor(bild, cv2.COLOR_BGR2GRAY) if bild.ndim == 3 else bild
        bg = cv2.cvtColor(hintergrund, cv2.COLOR_BGR2GRAY) if hintergrund.ndim == 3 else hintergrund
        if grau.shape != bg.shape:
            continue
        diff = cv2.absdiff(grau, bg)
        diff = cv2.GaussianBlur(diff, (3, 3), 0)
        _, maske = cv2.threshold(diff, 20, 255, cv2.THRESH_BINARY)
        maske = cv2.morphologyEx(maske, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        maske = cv2.morphologyEx(maske, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        konturen, _ = cv2.findContours(maske, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        konturen = [k for k in konturen if cv2.contourArea(k) >= 18.0]
        if not konturen:
            continue
        kontur = max(konturen, key=cv2.contourArea)
        flaeche = float(cv2.contourArea(kontur))
        H = np.asarray(H_img_zu_board, dtype=np.float64)
        try:
            H_inv = np.linalg.inv(H)
        except np.linalg.LinAlgError:
            continue
        mitte_px = _transformiere(H_inv, (0.0, 0.0))
        punkte = kontur.reshape(-1, 2).astype(np.float64)
        abst = (punkte[:, 0] - mitte_px[0]) ** 2 + (punkte[:, 1] - mitte_px[1]) ** 2
        tip = punkte[int(np.argmin(abst))]
        bx, by = _transformiere(H, (float(tip[0]), float(tip[1])))
        if not (math.isfinite(bx) and math.isfinite(by)):
            continue
        if abs(bx) > 400.0 or abs(by) > 400.0:
            continue
        kamera_ergebnisse.append({"kamera": i, "x_mm": bx, "y_mm": by, "flaeche_px": flaeche})
    if not kamera_ergebnisse:
        return None
    xs = np.array([k["x_mm"] for k in kamera_ergebnisse], dtype=np.float64)
    ys = np.array([k["y_mm"] for k in kamera_ergebnisse], dtype=np.float64)
    fx = float(np.median(xs))
    fy = float(np.median(ys))
    streuung = float(np.max(np.sqrt((xs - fx) ** 2 + (ys - fy) ** 2)))
    basis = float(np.mean([min(1.0, k["flaeche_px"] / 220.0) for k in kamera_ergebnisse]))
    konfidenz = 0.35 + 0.64 * basis * max(0.0, 1.0 - streuung / 60.0)
    if len(kamera_ergebnisse) == 1:
        konfidenz *= 0.7
    konfidenz = max(0.05, min(0.99, konfidenz))
    # Median-Fusion: Bei drei Kameras verwirft der Median einen Ausreißer.
    if len(kamera_ergebnisse) >= 3 and streuung > 45.0:
        # Zusätzlich paarweise mitteln, falls eine Kamera stark abweicht.
        bester = None
        for a in range(len(kamera_ergebnisse)):
            for b in range(a + 1, len(kamera_ergebnisse)):
                d = math.hypot(kamera_ergebnisse[a]["x_mm"] - kamera_ergebnisse[b]["x_mm"],
                               kamera_ergebnisse[a]["y_mm"] - kamera_ergebnisse[b]["y_mm"])
                if bester is None or d < bester[0]:
                    bester = (d, a, b)
        if bester and bester[0] < 25.0:
            a, b = bester[1], bester[2]
            fx = (kamera_ergebnisse[a]["x_mm"] + kamera_ergebnisse[b]["x_mm"]) / 2.0
            fy = (kamera_ergebnisse[a]["y_mm"] + kamera_ergebnisse[b]["y_mm"]) / 2.0
            streuung = bester[0] / 2.0
    wurf = board.punkt_zu_wurf(fx, fy)
    return {
        "x_mm": round(fx, 3),
        "y_mm": round(fy, 3),
        "konfidenz": round(konfidenz, 3),
        "kameras": len(kamera_ergebnisse),
        "streuung_mm": round(streuung, 3),
        "wurf": wurf,
        "kamera_werte": [
            {"kamera": k["kamera"], "x_mm": round(k["x_mm"], 2), "y_mm": round(k["y_mm"], 2)}
            for k in kamera_ergebnisse
        ],
    }


def _punkt_mit_jitter(nummer: int, ring: str, rng: np.random.Generator) -> tuple[float, float]:
    if nummer == 25:
        if ring == "innen":
            r = float(rng.uniform(0.6, 4.0))
        else:
            r = float(rng.uniform(8.5, 13.5))
        winkel = float(rng.uniform(0.0, 360.0))
    elif ring == "miss":
        winkel = float(rng.uniform(0.0, 360.0))
        r = float(rng.uniform(192.0, 212.0))
    else:
        basis_r = {"single": 50.0, "double": 166.0, "triple": 103.0}[ring]
        r = basis_r + float(rng.uniform(-1.6, 1.6))
        winkel = board.winkel_fuer_nummer(nummer) + float(rng.uniform(-4.0, 4.0))
    rad = math.radians(winkel)
    return r * math.cos(rad), r * math.sin(rad)


def _selftest_faelle() -> list[tuple[int, str]]:
    faelle: list[tuple[int, str]] = []
    for n in board.REIHENFOLGE:
        faelle.append((n, "single"))
    for n in (20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19):
        faelle.append((n, "double"))
    for n in (20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19):
        faelle.append((n, "triple"))
    for _ in range(4):
        faelle.append((25, "innen"))
    for _ in range(4):
        faelle.append((25, "aussen"))
    for i in range(8):
        faelle.append((board.REIHENFOLGE[(i * 3) % 20], "miss"))
    return faelle


def messwerte_berechnen(seed: int = 20261216) -> dict:
    """Führt den synthetischen Selbsttest aus und liefert Messwerte.

    Alle Zahlen sind synthetisch: erzeugte Bilder, bekannte Sollpositionen.
    """
    start = time.time()
    rng = np.random.default_rng(seed)
    hintergruende = hintergruende_simulieren()
    homographien, reprojektion = kalibrierung_simulieren()
    faelle = _selftest_faelle()
    korrekt = 0
    nicht_erkannt = 0
    fehler: list[float] = []
    nach_segment: dict[str, dict[str, int]] = {}
    fehlbeispiele: list[dict] = []
    for nummer, ring in faelle:
        x, y = _punkt_mit_jitter(nummer, ring, rng)
        soll = board.punkt_zu_wurf(x, y)
        erwartet = {"nummer": nummer, "ring": ring}
        seg = soll["segment"]
        if seg not in nach_segment:
            nach_segment[seg] = {"gesamt": 0, "korrekt": 0}
        nach_segment[seg]["gesamt"] += 1
        bilder = [
            wurf_bild(hintergruende[i], KAMERA_WINKEL[i], x, y, rng)
            for i in range(3)
        ]
        ergebnis = erkennen(bilder, hintergruende, homographien)
        if ergebnis is None:
            nicht_erkannt += 1
            fehlbeispiele.append({"soll": {"nummer": nummer, "ring": ring, "x_mm": round(x, 2), "y_mm": round(y, 2)}, "ergebnis": "nicht_erkannt"})
            continue
        ist = ergebnis["wurf"]
        px, py = ergebnis["x_mm"], ergebnis["y_mm"]
        fehler.append(math.hypot(px - x, py - y))
        treffer = (
            ist["segment"] == soll["segment"]
            and ist["nummer"] == soll["nummer"]
            and ist["punkte"] == soll["punkte"]
            and ist["ring"] == soll["ring"]
        )
        if treffer:
            korrekt += 1
            nach_segment[seg]["korrekt"] += 1
        elif len(fehlbeispiele) < 6:
            fehlbeispiele.append({
                "soll": {"segment": soll["segment"], "nummer": soll["nummer"], "ring": soll["ring"], "x_mm": round(x, 2), "y_mm": round(y, 2)},
                "ist": {"segment": ist["segment"], "nummer": ist["nummer"], "ring": ist["ring"], "x_mm": round(px, 2), "y_mm": round(py, 2)},
            })
    anzahl = len(faelle)
    if fehler:
        arr = np.array(fehler, dtype=np.float64)
        pos = {
            "mittel": round(float(np.mean(arr)), 2),
            "median": round(float(np.median(arr)), 2),
            "max": round(float(np.max(arr)), 2),
        }
    else:
        pos = {"mittel": None, "median": None, "max": None}
    return {
        "synthetisch": True,
        "hinweis": "Synthetische Messwerte – keine echten Kameras.",
        "anzahl": anzahl,
        "korrekt": korrekt,
        "nicht_erkannt": nicht_erkannt,
        "quote_prozent": round(100.0 * korrekt / anzahl, 1) if anzahl else 0.0,
        "positionsfehler_mm": pos,
        "nach_segment": nach_segment,
        "reprojektionsfehler_mm": round(reprojektion, 3),
        "fehlbeispiele": fehlbeispiele,
        "seed": seed,
        "dauer_s": round(time.time() - start, 2),
        "erkennungsweg": "3 synthetische Kameraprojektionen, Frame-Differenz, Kontur/Tip, Homographie, Median-Fusion",
    }


def vorschau_jpeg(kamera_index: int = 1, letzter_wurf: dict | None = None, qualitaet: int = 85) -> bytes:
    """Erzeugt ein synthetisches Kamerastandbild mit Markierung des letzten Wurfs."""
    idx = max(0, min(len(KAMERA_WINKEL) - 1, int(kamera_index)))
    theta = KAMERA_WINKEL[idx]
    frame = hintergrund_kamera(theta).copy()
    if isinstance(letzter_wurf, dict):
        koord = letzter_wurf.get("koordinaten") or {}
        try:
            x = float(koord.get("x_mm"))
            y = float(koord.get("y_mm"))
        except (TypeError, ValueError):
            x = y = None
        if x is not None and y is not None and math.isfinite(x) and math.isfinite(y):
            px, py = projiziere(x, y, theta)
            if 0 <= px < BILD_BREITE and 0 <= py < BILD_HOEHE:
                p = (int(round(px)), int(round(py)))
                cv2.circle(frame, p, 14, (60, 220, 245), 3, cv2.LINE_AA)
                cv2.line(frame, (p[0] - 20, p[1]), (p[0] + 20, p[1]), (60, 220, 245), 2, cv2.LINE_AA)
                cv2.line(frame, (p[0], p[1] - 20), (p[0], p[1] + 20), (60, 220, 245), 2, cv2.LINE_AA)
    ok, puffer = cv2.imencode(".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), int(qualitaet)])
    if not ok:
        return platzhalter_jpeg("Vorschau nicht verfügbar")
    return puffer.tobytes()


def platzhalter_jpeg(text: str = "Kamera nicht verfügbar") -> bytes:
    img = np.full((BILD_HOEHE, BILD_BREITE, 3), (14, 14, 14), dtype=np.uint8)
    cv2.putText(img, "FLIGHTBULL SCORER", (40, 80), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (230, 230, 230), 2, cv2.LINE_AA)
    cv2.putText(img, str(text)[:70], (40, 360), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (80, 80, 220), 2, cv2.LINE_AA)
    ok, puffer = cv2.imencode(".jpg", img, [int(cv2.IMWRITE_JPEG_QUALITY), 85])
    return puffer.tobytes() if ok else b""
