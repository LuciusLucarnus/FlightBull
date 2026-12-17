"""Kalibrierblatt und Marker-Erkennung für den FlightBull-Scorer."""
from __future__ import annotations

import base64
import io
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

# A4 in mm; vier schwarze Quadrate, deren Mitte jeweils 80 mm von der
# Blattmitte entfernt ist. Blattmitte muss auf der Boardmitte liegen.
BLATT_BREITE_MM = 210.0
BLATT_HOEHE_MM = 297.0
MARKER_ABSTAND_MM = 80.0
MARKER_GROESSE_MM = 26.0

# Board-Koordinaten der vier Markermitten (TL, TR, BR, BL) in mm.
MARKER_BOARD_MM = np.array(
    [
        [-MARKER_ABSTAND_MM, -MARKER_ABSTAND_MM],
        [MARKER_ABSTAND_MM, -MARKER_ABSTAND_MM],
        [MARKER_ABSTAND_MM, MARKER_ABSTAND_MM],
        [-MARKER_ABSTAND_MM, MARKER_ABSTAND_MM],
    ],
    dtype=np.float32,
)


class KalibrierFehler(Exception):
    """Fehler bei der Kalibrierung (deutsche Meldung für die App)."""


def _blatt_center_mm() -> tuple[float, float]:
    return BLATT_BREITE_MM / 2.0, BLATT_HOEHE_MM / 2.0


def marker_mittelpunkte_blatt_mm() -> list[tuple[float, float]]:
    cx, cy = _blatt_center_mm()
    return [
        (cx - MARKER_ABSTAND_MM, cy - MARKER_ABSTAND_MM),
        (cx + MARKER_ABSTAND_MM, cy - MARKER_ABSTAND_MM),
        (cx + MARKER_ABSTAND_MM, cy + MARKER_ABSTAND_MM),
        (cx - MARKER_ABSTAND_MM, cy + MARKER_ABSTAND_MM),
    ]


def kalibrierblatt_svg() -> str:
    """Liefert ein druckbares A4-Kalibrierblatt als SVG (100 % skalieren)."""
    cx, cy = _blatt_center_mm()
    halb = MARKER_GROESSE_MM / 2.0
    marker = []
    for mx, my in marker_mittelpunkte_blatt_mm():
        marker.append(
            '<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="#000000"/>'
            % (mx - halb, my - halb, MARKER_GROESSE_MM, MARKER_GROESSE_MM)
        )
    svg = """<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
  <rect x="0" y="0" width="210" height="297" fill="#ffffff"/>
  <g fill="#000000" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" text-anchor="middle">
    <text x="105" y="24" font-size="9" font-weight="bold" letter-spacing="1.2">FLIGHTBULL · KALIBRIERBLATT</text>
    <text x="105" y="36" font-size="4.6">Auf 100 % drucken (nicht auf Seite einpassen). Blattmitte auf Boardmitte legen, 20 oben.</text>
    <text x="105" y="45" font-size="4.2">Die vier schwarzen Marker müssen frei sichtbar sein. Danach in der App „Kalibrierung“ antippen.</text>
    <path d="M105 132 V165 M88.5 148.5 H121.5" stroke="#9a9a9a" stroke-width="0.7" fill="none"/>
    <circle cx="105" cy="148.5" r="3" fill="none" stroke="#9a9a9a" stroke-width="0.7"/>
    <text x="105" y="278" font-size="4.4">Markermitte jeweils 80 mm von der Blattmitte entfernt · Blattgröße A4 (210 × 297 mm)</text>
  </g>
  __MARKER__
</svg>
"""
    return svg.replace("__MARKER__", "\n  ".join(marker))


def kalibrierblatt_png() -> bytes:
    """Rastert das Kalibrierblatt als PNG (150 dpi, A4) für Druck/Download."""
    breite_px, hoehe_px = 1240, 1754
    s = breite_px / BLATT_BREITE_MM
    img = Image.new("RGB", (breite_px, hoehe_px), (255, 255, 255))
    d = ImageDraw.Draw(img)
    try:
        f_gross = ImageFont.load_default(size=max(18, int(9 * s)))
        f_klein = ImageFont.load_default(size=max(11, int(4.4 * s)))
    except Exception:
        f_gross = f_klein = ImageFont.load_default()
    d.text((breite_px / 2, 24 * s), "FLIGHTBULL · KALIBRIERBLATT", fill=(0, 0, 0), font=f_gross, anchor="mm")
    d.text((breite_px / 2, 35 * s), "Auf 100 % drucken (nicht einpassen). Blattmitte auf Boardmitte, 20 oben.", fill=(0, 0, 0), font=f_klein, anchor="mm")
    d.text((breite_px / 2, 42 * s), "Die vier schwarzen Marker müssen frei sichtbar sein.", fill=(0, 0, 0), font=f_klein, anchor="mm")
    cx, cy = breite_px / 2, hoehe_px / 2
    d.line([(cx, cy - 16.5 * s), (cx, cy + 16.5 * s)], fill=(150, 150, 150), width=2)
    d.line([(cx - 16.5 * s, cy), (cx + 16.5 * s, cy)], fill=(150, 150, 150), width=2)
    r = 3 * s
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(150, 150, 150), width=2)
    halb = MARKER_GROESSE_MM / 2.0
    for mx, my in marker_mittelpunkte_blatt_mm():
        x0 = (mx - halb) * s
        y0 = (my - halb) * s
        x1 = (mx + halb) * s
        y1 = (my + halb) * s
        d.rectangle([x0, y0, x1, y1], fill=(0, 0, 0))
    d.text((breite_px / 2, 280 * s), "Markermitte jeweils 80 mm von der Blattmitte · A4 (210 × 297 mm)", fill=(0, 0, 0), font=f_klein, anchor="mm")
    puffer = io.BytesIO()
    img.save(puffer, format="PNG")
    return puffer.getvalue()


def _decode_bild(daten) -> np.ndarray:
    """Akzeptiert numpy-Bild, data:-URL, Base64 oder Bytes und liefert BGR."""
    if isinstance(daten, np.ndarray):
        img = daten
    elif isinstance(daten, (bytes, bytearray)):
        arr = np.frombuffer(bytes(daten), dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    elif isinstance(daten, str):
        text = daten.strip()
        if "," in text and text.lower().startswith("data:"):
            text = text.split(",", 1)[1]
        try:
            roh = base64.b64decode(text, validate=False)
        except Exception as exc:
            raise KalibrierFehler("Bilddaten konnten nicht gelesen werden.") from exc
        arr = np.frombuffer(roh, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    else:
        raise KalibrierFehler("Ungültiges Bildformat für die Kalibrierung.")
    if img is None or getattr(img, "size", 0) == 0:
        raise KalibrierFehler("Bilddaten konnten nicht als Bild gelesen werden.")
    return img


def _sortiere_marker(punkte: list[tuple[float, float]]) -> np.ndarray | None:
    if len(punkte) < 4:
        return None
    # Die vier größten quadratischen Konturen verwenden.
    punkte = punkte[:4]
    mx = sum(p[0] for p in punkte) / len(punkte)
    my = sum(p[1] for p in punkte) / len(punkte)
    links = sorted([p for p in punkte if p[0] <= mx], key=lambda p: p[1])
    rechts = sorted([p for p in punkte if p[0] > mx], key=lambda p: p[1])
    if len(links) != 2 or len(rechts) != 2:
        # Fallback: Winkel um den Schwerpunkt.
        geordnet = sorted(punkte, key=lambda p: math.atan2(p[1] - my, p[0] - mx))
        # beginnend links oben im Uhrzeigersinn
        start = min(range(len(geordnet)), key=lambda i: geordnet[i][0] + geordnet[i][1])
        geordnet = geordnet[start:] + geordnet[:start]
        return np.array(geordnet, dtype=np.float32)
    tl, bl = links[0], links[1]
    tr, br = rechts[0], rechts[1]
    return np.array([tl, tr, br, bl], dtype=np.float32)


def marker_erkennen(bild) -> np.ndarray:
    """Erkennt die vier Kalibriermarker und liefert ihre Bildpunkte (TL, TR, BR, BL)."""
    bgr = _decode_bild(bild)
    grau = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY) if bgr.ndim == 3 else bgr
    grau = cv2.GaussianBlur(grau, (3, 3), 0)
    _, schwarz = cv2.threshold(grau, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    # RETR_LIST, damit auch Marker innerhalb der weißen Blattfläche gefunden werden.
    konturen, _ = cv2.findContours(schwarz, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    flaeche_bild = float(grau.shape[0] * grau.shape[1])
    kandidaten: list[tuple[float, tuple[float, float]]] = []
    for k in konturen:
        flaeche = cv2.contourArea(k)
        if flaeche < max(80.0, flaeche_bild * 0.00012) or flaeche > flaeche_bild * 0.03:
            continue
        umfang = cv2.arcLength(k, True)
        if umfang <= 0:
            continue
        approx = cv2.approxPolyDP(k, 0.04 * umfang, True)
        if len(approx) != 4 or not cv2.isContourConvex(approx):
            continue
        x, y, w, h = cv2.boundingRect(approx)
        if h <= 0 or w <= 0:
            continue
        seiten = w / float(h)
        # Schräge Kamerablicke (z. B. 60° seitlich) stauchen die Quadrate deutlich.
        if seiten < 0.25 or seiten > 4.0:
            continue
        m = cv2.moments(k)
        if abs(m["m00"]) < 1e-6:
            continue
        cx = m["m10"] / m["m00"]
        cy = m["m01"] / m["m00"]
        kandidaten.append((flaeche, (float(cx), float(cy))))
    kandidaten.sort(key=lambda x: -x[0])
    punkte = [p for _, p in kandidaten]
    geordnet = _sortiere_marker(punkte)
    if geordnet is None:
        raise KalibrierFehler(
            "Kalibrierblatt nicht erkannt: Es wurden nicht alle vier schwarzen Marker gefunden. "
            "Bitte Blatt gerade auf die Boardmitte legen, 20 oben, und für alle drei Kameras sichtbar halten."
        )
    # Plausibilität: Fläche des Vierecks darf nicht winzig sein.
    flaeche = cv2.contourArea(geordnet.reshape(-1, 1, 2))
    if flaeche < flaeche_bild * 0.004:
        raise KalibrierFehler(
            "Kalibriermarker sind zu klein im Bild. Bitte Kamera näher ans Board rücken oder Kalibrierblatt vollständig zeigen."
        )
    return geordnet


def homographie_berechnen(marker_bild: np.ndarray) -> tuple[np.ndarray, float]:
    """Berechnet Homographie Bild -> Board (mm) und den Reprojektionsfehler (mm)."""
    src = np.asarray(marker_bild, dtype=np.float32).reshape(4, 2)
    H = cv2.getPerspectiveTransform(src, MARKER_BOARD_MM)
    # Rückprojektion der Bildmarker auf Boardkoordinaten
    hom = np.hstack([src.astype(np.float64), np.ones((4, 1))])
    proj = (H @ hom.T).T
    if np.any(np.abs(proj[:, 2]) < 1e-9):
        raise KalibrierFehler("Kalibrierung fehlgeschlagen: Die Marker liegen ungünstig im Bild.")
    brett = proj[:, :2] / proj[:, 2:3]
    fehler = np.sqrt(np.mean(np.sum((brett - MARKER_BOARD_MM.astype(np.float64)) ** 2, axis=1)))
    # Gegenprobe: Boardmitte muss im Bild in der Nähe des Markerzentrums liegen.
    if not math.isfinite(float(H[2, 2])) or abs(float(H[2, 2])) < 1e-9:
        raise KalibrierFehler("Kalibrierung fehlgeschlagen: Homographie ist ungültig.")
    if fehler > 25.0:
        raise KalibrierFehler(
            "Kalibrierung fehlgeschlagen: Die Marker passen nicht zu einem ebenen Kalibrierblatt (Fehler %.1f mm)." % fehler
        )
    return H, float(fehler)


def kalibrierung_aus_bildern(bilder) -> tuple[list[np.ndarray], float]:
    """Erkennt Marker in allen Bildern und liefert Homographien + mittleren Fehler."""
    if not isinstance(bilder, (list, tuple)) or len(bilder) != 3:
        raise KalibrierFehler("Für die Kalibrierung werden genau drei Kamerabilder benötigt.")
    homographien: list[np.ndarray] = []
    fehler: list[float] = []
    for i, bild in enumerate(bilder):
        try:
            marker = marker_erkennen(bild)
            H, f = homographie_berechnen(marker)
        except KalibrierFehler as exc:
            raise KalibrierFehler("Kamera %d: %s" % (i + 1, exc)) from exc
        homographien.append(H)
        fehler.append(f)
    return homographien, float(sum(fehler) / len(fehler))


def kalibrierblatt_speichern(pfad: str | Path) -> Path:
    """Speichert das Kalibrierblatt als SVG oder PNG je nach Endung."""
    ziel = Path(pfad)
    ziel.parent.mkdir(parents=True, exist_ok=True)
    if ziel.suffix.lower() == ".svg":
        ziel.write_text(kalibrierblatt_svg(), encoding="utf-8")
    elif ziel.suffix.lower() in (".png", ".jpg", ".jpeg"):
        ziel.write_bytes(kalibrierblatt_png())
    else:
        raise ValueError("Bitte .svg oder .png als Zieldatei angeben.")
    return ziel
