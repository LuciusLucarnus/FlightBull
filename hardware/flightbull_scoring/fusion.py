"""Fusion: Board-Geraden der Kameras schneiden und Ausreißer erkennen."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from .config import AGREEMENT_THRESHOLD_MM


class FusionError(RuntimeError):
    """Aus den Kameralinien lässt sich kein stabiler Schnittpunkt bilden."""


@dataclass(frozen=True)
class CameraLine:
    camera_id: str
    normal: np.ndarray  # Einheitsnormale (a, b) der Geraden a*x + b*y = c
    c: float
    fit_score: float


def _line_residual(line: CameraLine, point: np.ndarray) -> float:
    return float(abs(line.normal @ point - line.c))


def _weighted_ls(lines: list[CameraLine]) -> np.ndarray | None:
    weights = np.array([max(0.05, min(1.0, line.fit_score)) ** 2 for line in lines], dtype=np.float64)
    A = np.zeros((2, 2), dtype=np.float64)
    b = np.zeros(2, dtype=np.float64)
    for line, weight in zip(lines, weights):
        n = line.normal
        A += weight * np.outer(n, n)
        b += weight * line.c * n
    trace = float(np.trace(A))
    if trace <= 1e-12:
        return None
    eigvals = np.linalg.eigvalsh(A)
    # Bei fast parallelen Geraden ist die Matrix schlecht konditioniert.
    if eigvals[0] < 0.08 * trace:
        return None
    try:
        point = np.linalg.solve(A, b)
    except np.linalg.LinAlgError:
        return None
    if not np.all(np.isfinite(point)):
        return None
    return point


def _pair_intersection(line_a: CameraLine, line_b: CameraLine, min_sine: float = 0.17) -> np.ndarray | None:
    matrix = np.vstack((line_a.normal, line_b.normal))
    det = float(np.linalg.det(matrix))
    if abs(det) < min_sine:
        return None
    point = np.linalg.solve(matrix, np.array([line_a.c, line_b.c], dtype=np.float64))
    return point if np.all(np.isfinite(point)) else None


def fuse_lines(lines: list[CameraLine], threshold_mm: float = AGREEMENT_THRESHOLD_MM) -> dict:
    """Findet den besten gemeinsamen Schnittpunkt der Kameralinien.

    Kandidaten sind alle Paarschnitte und die gewichtete Ausgleichsgerade.
    Bewertet wird die Zahl der Kameras, die innerhalb von threshold_mm liegen
    (Konsens). Danach wird mit diesen Kameras neu ausgeglichen. So kann eine
    einzelne fehlerhafte Kamera verworfen werden.
    """
    if len(lines) < 2:
        raise FusionError("Mindestens zwei gültige Kameralinien sind nötig")

    candidates: list[tuple[np.ndarray, str]] = []
    for i in range(len(lines)):
        for j in range(i + 1, len(lines)):
            point = _pair_intersection(lines[i], lines[j])
            if point is not None:
                candidates.append((point, f"{lines[i].camera_id}+{lines[j].camera_id}"))
    full = _weighted_ls(lines)
    if full is not None:
        candidates.append((full, "all"))
    if not candidates:
        raise FusionError("Alle Kameralinien sind nahezu parallel")

    best_key: tuple[int, float, float] | None = None
    best_point: np.ndarray | None = None
    best_inliers: np.ndarray | None = None
    for point, _name in candidates:
        residuals = np.array([_line_residual(line, point) for line in lines])
        inliers = residuals <= threshold_mm
        count = int(inliers.sum())
        if count < 2:
            continue
        all_clipped = float(np.sum(np.minimum(residuals, 100.0)))
        inlier_max = float(np.max(residuals[inliers]))
        key = (count, -all_clipped, -inlier_max)
        if best_key is None or key > best_key:
            best_key = key
            best_point = point
            best_inliers = inliers

    if best_point is None or best_inliers is None:
        # Kein Paar liegt innerhalb der Toleranz: bester Kandidat mit Warnung.
        point, _name = candidates[0]
        residuals = np.array([_line_residual(line, point) for line in lines])
        inliers = np.zeros(len(lines), dtype=bool)
        inliers[int(np.argmin(residuals))] = True
        best_point = point
        best_inliers = inliers
        agreement = False
    else:
        agreement = True

    subset = [line for line, keep in zip(lines, best_inliers) if keep]
    refined = _weighted_ls(subset) if len(subset) >= 2 else None
    if refined is not None:
        residuals = np.array([_line_residual(line, refined) for line in lines])
        new_inliers = residuals <= threshold_mm
        if int(new_inliers.sum()) >= 2:
            best_point = refined
            best_inliers = new_inliers

    residuals = np.array([_line_residual(line, best_point) for line in lines])
    used = best_inliers & (residuals <= threshold_mm)
    agreement = bool(int(used.sum()) >= 2 and float(np.max(residuals[used])) <= threshold_mm + 1e-9)
    used_lines = [line for line, keep in zip(lines, used) if keep]

    if used_lines:
        spread = float(np.max(residuals[used]))
        rms = float(np.sqrt(np.mean(np.square(residuals[used]))))
    else:
        spread = float(np.max(residuals))
        rms = float(np.sqrt(np.mean(np.square(residuals))))
    if not agreement:
        confidence = 0.0
    else:
        weights = np.array([max(0.05, min(1.0, line.fit_score)) for line in used_lines])
        mean_quality = float(np.average(weights, weights=weights))
        spread_factor = float(np.exp(-spread / 4.0))
        count_factor = 1.0 if len(used_lines) >= 3 else 0.8
        confidence = float(np.clip(mean_quality * (0.55 + 0.45 * spread_factor) * count_factor, 0.0, 1.0))

    return {
        "x_mm": float(best_point[0]),
        "y_mm": float(best_point[1]),
        "spread_mm": spread,
        "rms_mm": rms,
        "agreement": agreement,
        "confidence": confidence,
        "cameras_used": len(used_lines),
        "inlier_ids": [line.camera_id for line, keep in zip(lines, used) if keep],
        "residuals_mm": {line.camera_id: float(_line_residual(line, best_point)) for line in lines},
        "used_ids": {line.camera_id: bool(keep) for line, keep in zip(lines, used)},
        "agreement_threshold_mm": threshold_mm,
    }
