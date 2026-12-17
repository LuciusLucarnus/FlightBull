"""Dartboard-Geometrie für den FlightBull-Scorer.

Koordinatensystem: Millimeter, Ursprung in der Boardmitte, x nach rechts,
y nach unten (Bildschirmrichtung). Oben ist -y. Ein Segment ist 18° breit;
die 20 liegt oben (Mitte bei -90°), die Reihenfolge läuft im Uhrzeigersinn.
"""
from __future__ import annotations

import math

# Reihenfolge im Uhrzeigersinn, beginnend oben mit der 20.
REIHENFOLGE = (20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5)

R_BOARD = 170.0
R_DOPPEL_INNEN = 162.0
R_TRIPLE_INNEN = 99.0
R_TRIPLE_AUSSEN = 107.0
R_BULL_AUSSEN = 15.9
R_BULL_INNEN = 6.35


def _koordinaten(x: float, y: float) -> dict:
    return {
        "x_mm": round(float(x), 3),
        "y_mm": round(float(y), 3),
        "x_norm": round(float(x) / R_BOARD, 5),
        "y_norm": round(float(y) / R_BOARD, 5),
    }


def punkt_zu_wurf(x_mm: float, y_mm: float) -> dict:
    """Ordnet einen Boardpunkt (mm) einem Wurf zu."""
    x = float(x_mm)
    y = float(y_mm)
    r = math.hypot(x, y)
    koordinaten = _koordinaten(x, y)

    if r > R_BOARD:
        return {
            "segment": "Miss",
            "nummer": 0,
            "punkte": 0,
            "ring": "miss",
            "koordinaten": koordinaten,
        }

    if r <= R_BULL_INNEN:
        return {
            "segment": "Bull",
            "nummer": 25,
            "punkte": 50,
            "ring": "innen",
            "koordinaten": koordinaten,
        }
    if r <= R_BULL_AUSSEN:
        return {
            "segment": "Bull",
            "nummer": 25,
            "punkte": 25,
            "ring": "aussen",
            "koordinaten": koordinaten,
        }

    winkel = (math.degrees(math.atan2(y, x)) + 90.0) % 360.0
    index = int(((winkel + 9.0) % 360.0) // 18.0) % 20
    nummer = REIHENFOLGE[index]

    if R_DOPPEL_INNEN <= r <= R_BOARD:
        return {
            "segment": "Double",
            "nummer": nummer,
            "punkte": nummer * 2,
            "ring": "double",
            "koordinaten": koordinaten,
        }
    if R_TRIPLE_INNEN <= r <= R_TRIPLE_AUSSEN:
        return {
            "segment": "Triple",
            "nummer": nummer,
            "punkte": nummer * 3,
            "ring": "triple",
            "koordinaten": koordinaten,
        }
    return {
        "segment": "Single",
        "nummer": nummer,
        "punkte": nummer,
        "ring": "single",
        "koordinaten": koordinaten,
    }


def winkel_fuer_nummer(nummer: int) -> float:
    """Mittelwinkel eines Segments in Grad (Bildschirmkoordinaten, y unten)."""
    if nummer in REIHENFOLGE:
        return -90.0 + REIHENFOLGE.index(nummer) * 18.0
    if nummer == 25:
        return 0.0
    raise ValueError("Unbekannte Zahl: %r" % (nummer,))


def radius_fuer_ring(ring: str) -> float:
    """Typischer sicherer Radius (mm) für einen Ring."""
    if ring == "double":
        return 166.0
    if ring == "triple":
        return 103.0
    if ring == "innen":
        return 1.5
    if ring == "aussen":
        return 11.0
    if ring == "single":
        return 50.0
    if ring == "miss":
        return 205.0
    raise ValueError("Unbekannter Ring: %r" % (ring,))


def punkt_fuer(nummer: int, ring: str, radius: float | None = None) -> tuple[float, float]:
    """Erzeugt einen Punkt (mm) in der Mitte eines Rings."""
    if ring == "miss":
        winkel = math.radians(winkel_fuer_nummer(nummer) if nummer in REIHENFOLGE else -45.0)
        r = radius if radius is not None else radius_fuer_ring("miss")
        return r * math.cos(winkel), r * math.sin(winkel)
    if nummer == 25:
        winkel = math.radians(-35.0)
        r = radius if radius is not None else radius_fuer_ring(ring)
        return r * math.cos(winkel), r * math.sin(winkel)
    winkel = math.radians(winkel_fuer_nummer(nummer))
    r = radius if radius is not None else radius_fuer_ring(ring)
    return r * math.cos(winkel), r * math.sin(winkel)
