"""Board-Geometrie: Koordinaten, Ringe, Zahlen und Punktwertung."""

from __future__ import annotations

import math

from .config import (
    DOUBLE_INNER_RADIUS_MM,
    DOUBLE_OUTER_RADIUS_MM,
    INNER_BULL_RADIUS_MM,
    NUMBERS_CLOCKWISE,
    OUTER_BULL_RADIUS_MM,
    TRIPLE_INNER_RADIUS_MM,
    TRIPLE_OUTER_RADIUS_MM,
)


def number_center_angle_deg(number: int) -> float:
    """Mittelwinkel eines Feldes in Grad (0 = rechts, 90 = oben)."""
    if number not in NUMBERS_CLOCKWISE:
        raise ValueError(f"Ungültige Dartzahl: {number}")
    index = NUMBERS_CLOCKWISE.index(number)
    return (90.0 - index * 18.0) % 360.0


def board_point(number: int, radius_mm: float) -> tuple[float, float]:
    """Board-Koordinaten (x, y) für Zahl und Radius."""
    angle = math.radians(number_center_angle_deg(number))
    return radius_mm * math.cos(angle), radius_mm * math.sin(angle)


def number_at(x_mm: float, y_mm: float) -> int:
    """Zahl für einen Punkt. 20 liegt oben, die Zahlen laufen im Uhrzeigersinn."""
    if abs(x_mm) < 1e-9 and abs(y_mm) < 1e-9:
        return 20
    angle = math.degrees(math.atan2(y_mm, x_mm))
    delta = (90.0 - angle) % 360.0
    index = int((delta + 9.0) // 18.0) % 20
    return NUMBERS_CLOCKWISE[index]


def classify_hit(x_mm: float, y_mm: float) -> dict:
    """Ordnet einer Board-Position Ring, Feld, Multiplikator und Punkte zu.

    x nach rechts, y nach oben, Ursprung in der Boardmitte. Koordinaten in mm.
    """
    x = float(x_mm)
    y = float(y_mm)
    if not (math.isfinite(x) and math.isfinite(y)):
        raise ValueError("Trefferkoordinaten müssen endliche Zahlen sein")

    radius = math.hypot(x, y)
    number: int | None = None
    ring: str
    call: str
    multiplier: int
    score: int

    if radius > DOUBLE_OUTER_RADIUS_MM:
        ring, call, multiplier, score = "miss", "MISS", 0, 0
    elif radius <= INNER_BULL_RADIUS_MM:
        ring, call, multiplier, score = "inner_bull", "50", 1, 50
    elif radius <= OUTER_BULL_RADIUS_MM:
        ring, call, multiplier, score = "outer_bull", "25", 1, 25
    else:
        number = number_at(x, y)
        if radius <= TRIPLE_INNER_RADIUS_MM:
            ring, call, multiplier = "single", f"S{number}", 1
        elif radius <= TRIPLE_OUTER_RADIUS_MM:
            ring, call, multiplier = "triple", f"T{number}", 3
        elif radius <= DOUBLE_INNER_RADIUS_MM:
            ring, call, multiplier = "single", f"S{number}", 1
        elif radius <= DOUBLE_OUTER_RADIUS_MM:
            ring, call, multiplier = "double", f"D{number}", 2
        else:  # pragma: no cover - wird oben bereits abgefangen
            ring, call, multiplier = "miss", "MISS", 0
        score = number * multiplier

    return {
        "call": call,
        "number": number,
        "ring": ring,
        "multiplier": multiplier,
        "score": score,
        "x_mm": round(x, 2),
        "y_mm": round(y, 2),
    }
