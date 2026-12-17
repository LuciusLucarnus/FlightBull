"""Kalibrierung: vier kodierte Marker im Kamerabild -> Homografie Board -> Bild."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from .config import (
    SHEET_HEIGHT_MM,
    SHEET_WIDTH_MM,
    TAG_CELLS,
    TAG_CENTERS_MM,
    TAG_CODES,
    TAG_SIZE_MM,
)


class CalibrationError(RuntimeError):
    """Kalibrierbild konnte nicht ausgewertet werden."""


def _rotate_clockwise(grid: tuple[str, ...] | list[str]) -> list[str]:
    return ["".join(grid[3 - r][c] for r in range(4)) for c in range(4)]


def _rotations(code: tuple[str, ...]) -> list[list[str]]:
    result = [list(code)]
    for _ in range(3):
        result.append(_rotate_clockwise(result[-1]))
    return result


def tag_code_min_distance() -> int:
    """Kleinster Hamming-Abstand zwischen allen Codes und Drehungen (für Tests)."""
    best = 16
    all_forms: list[tuple[int, list[str]]] = []
    for tag_id, code in enumerate(TAG_CODES):
        for rotated in _rotations(code):
            all_forms.append((tag_id, rotated))
    for i, (id_a, a) in enumerate(all_forms):
        for id_b, b in all_forms[i + 1:]:
            if id_a == id_b:
                continue
            distance = sum(x != y for ra, rb in zip(a, b) for x, y in zip(ra, rb))
            best = min(best, distance)
    return best


def _order_quad(points: np.ndarray) -> np.ndarray:
    """Eckpunkte als TL, TR, BR, BL (im Bild, y nach unten)."""
    pts = np.asarray(points, dtype=np.float32).reshape(4, 2)
    s = pts.sum(axis=1)
    d = pts[:, 1] - pts[:, 0]
    return np.array([pts[np.argmin(s)], pts[np.argmin(d)], pts[np.argmax(s)], pts[np.argmax(d)]], dtype=np.float32)


def _decode_tag(warped_cells: np.ndarray) -> tuple[int, int, int] | None:
    """Liest 4x4 Nutzbits aus dem entzerrten Tag. Gibt (id, rotation, distanz) zurück."""
    # warped_cells: 60x60 Graustufenbild, Zelle = 10 px
    grid = np.zeros((4, 4), dtype=int)
    for row in range(4):
        for col in range(4):
            cy = int((row + 1.5) * 10)
            cx = int((col + 1.5) * 10)
            patch = warped_cells[cy - 2:cy + 3, cx - 2:cx + 3]
            grid[row, col] = 1 if float(np.mean(patch)) > 127.0 else 0
    as_rows = ["".join(str(int(v)) for v in row) for row in grid]

    best: tuple[int, int, int] | None = None
    for tag_id, code in enumerate(TAG_CODES):
        for rotation, rotated in enumerate(_rotations(code)):
            dist = sum(a != b for ra, rb in zip(as_rows, rotated) for a, b in zip(ra, rb))
            if best is None or dist < best[2]:
                best = (tag_id, rotation, dist)
    if best is None or best[2] > 3:
        return None
    return best


def detect_tags(image_bgr: np.ndarray, debug: bool = False) -> dict[int, dict[str, Any]]:
    """Findet die vier Marker im Kalibrierbild und liest ihre IDs."""
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (3, 3), 0)
    _, binary = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)
    # RETR_LIST statt RETR_EXTERNAL: Die Marker liegen auf einem weißen Blatt,
    # das seinerseits von dunklem Board umgeben ist. Sie sind also Konturen
    # innerhalb eines Lochs und tauchen bei RETR_EXTERNAL nicht auf.
    contours, _ = cv2.findContours(binary, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)

    detections: dict[int, dict[str, Any]] = {}
    dst_square = np.array([[0, 0], [59, 0], [59, 59], [0, 59]], dtype=np.float32)
    for contour in contours:
        area = cv2.contourArea(contour)
        if area < 250.0 or area > 15000.0:
            continue
        perimeter = cv2.arcLength(contour, True)
        quad = None
        for epsilon in (0.02, 0.03, 0.04, 0.05):
            approx = cv2.approxPolyDP(contour, epsilon * perimeter, True)
            if len(approx) == 4 and cv2.isContourConvex(approx):
                quad = approx.reshape(4, 2).astype(np.float32)
                break
        if quad is None:
            continue
        ordered = _order_quad(quad)
        # Seitenverhältnisse grob prüfen (perspektivisch verzerrt, daher großzügig)
        sides = [np.linalg.norm(ordered[(i + 1) % 4] - ordered[i]) for i in range(4)]
        if min(sides) < 12.0 or max(sides) / max(min(sides), 1e-6) > 3.5:
            continue

        canonical_to_img = cv2.getPerspectiveTransform(dst_square, ordered)
        img_to_canonical = np.linalg.inv(canonical_to_img)
        warped = cv2.warpPerspective(gray, img_to_canonical, (60, 60), flags=cv2.INTER_LINEAR)
        decoded = _decode_tag(warped)
        if decoded is None:
            continue
        tag_id, rotation, distance = decoded

        center_h = canonical_to_img @ np.array([29.5, 29.5, 1.0])
        center = center_h[:2] / center_h[2]
        candidate = {
            "tag_id": tag_id,
            "center_px": [float(center[0]), float(center[1])],
            "quad_px": ordered.tolist(),
            "hamming": int(distance),
            "rotation": int(rotation),
        }
        previous = detections.get(tag_id)
        if previous is None or candidate["hamming"] < previous["hamming"]:
            detections[tag_id] = candidate

    if debug:
        print(f"  Marker gefunden: {sorted(detections)}")
    return detections


def calibrate_camera(image_bgr: np.ndarray, camera_id: str) -> dict[str, Any]:
    """Berechnet die Homografie aus einem Kalibrierbild."""
    tags = detect_tags(image_bgr)
    missing = [tag_id for tag_id in sorted(TAG_CENTERS_MM) if tag_id not in tags]
    if missing:
        raise CalibrationError(
            f"{camera_id}: Marker {missing} fehlen. Kalibrierblatt vollständig im Bild, "
            "scharf und mit ruhiger Beleuchtung aufnehmen."
        )

    src = np.array([TAG_CENTERS_MM[i] for i in range(4)], dtype=np.float32)
    dst = np.array([tags[i]["center_px"] for i in range(4)], dtype=np.float32)
    H_centers, _ = cv2.findHomography(src, dst, 0)
    if H_centers is None:
        raise CalibrationError(f"{camera_id}: Homografie konnte nicht berechnet werden")

    # Alle 16 Markerecken für die Verfeinerung und als echte Gegenprobe nutzen.
    # Die Reihenfolge der erkannten Ecken ist TL, TR, BR, BL im Bild. Der beim
    # Dekodieren gefundene Rotationswert sagt, welche Board-Ecke auf Bild-TL liegt.
    half = TAG_SIZE_MM / 2.0
    src_corners: list[tuple[float, float]] = []
    dst_corners: list[tuple[float, float]] = []
    for tag_id in range(4):
        cx, cy = TAG_CENTERS_MM[tag_id]
        board_corners = [
            (cx - half, cy + half),  # oben links (y nach oben)
            (cx + half, cy + half),  # oben rechts
            (cx + half, cy - half),  # unten rechts
            (cx - half, cy - half),  # unten links
        ]
        rotation = int(tags[tag_id]["rotation"])
        for k in range(4):
            src_corners.append(board_corners[(k - rotation) % 4])
            dst_corners.append((tags[tag_id]["quad_px"][k][0], tags[tag_id]["quad_px"][k][1]))
    src_corners_np = np.asarray(src_corners, dtype=np.float32)
    dst_corners_np = np.asarray(dst_corners, dtype=np.float32)
    H, _ = cv2.findHomography(src_corners_np, dst_corners_np, 0)
    if H is None:
        raise CalibrationError(f"{camera_id}: Homografie aus Markerecken fehlgeschlagen")

    # Gegenprobe: Alle 16 Ecken durch die gelernte Homografie vorhersagen.
    projected = cv2.perspectiveTransform(src_corners_np.reshape(-1, 1, 2), H).reshape(-1, 2)
    corner_errors = np.linalg.norm(projected - dst_corners_np, axis=1)
    rmse = float(np.sqrt(np.mean(np.square(corner_errors))))
    max_error = float(np.max(corner_errors))
    H = H / H[2, 2]
    H_inv = np.linalg.inv(H)
    H_inv = H_inv / H_inv[2, 2]

    return {
        "camera_id": camera_id,
        "image_width": int(image_bgr.shape[1]),
        "image_height": int(image_bgr.shape[0]),
        "H_mm_to_px": H.tolist(),
        "H_px_to_mm": H_inv.tolist(),
        "tags_found": 4,
        "tag_ids": sorted(tags),
        "tags": {str(k): tags[k] for k in sorted(tags)},
        "reprojection_rmse_px": round(rmse, 4),
        "reprojection_max_px": round(max_error, 4),
        "calibration_note": (
            "Homografie aus den 16 Ecken der vier Marker (Start aus den vier Mittelpunkten). "
            "reprojection_rmse_px ist der RMS-Abstand zwischen erkannten und vorhergesagten Markerecken."
        ),
    }


def load_calibration(path: str | Path) -> dict[str, Any]:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    if "cameras" not in data or not isinstance(data["cameras"], dict):
        raise CalibrationError("Kalibrierdatei enthält keine Kameradaten")
    for camera_id, entry in data["cameras"].items():
        H = np.asarray(entry.get("H_mm_to_px"), dtype=np.float64)
        H_inv = np.asarray(entry.get("H_px_to_mm"), dtype=np.float64)
        if H.shape != (3, 3) or H_inv.shape != (3, 3):
            raise CalibrationError(f"{camera_id}: Homografie muss 3x3 sein")
        if not (np.all(np.isfinite(H)) and np.all(np.isfinite(H_inv))):
            raise CalibrationError(f"{camera_id}: Homografie enthält ungültige Werte")
    return data


def calibrate_session(synthetic_dir: str | Path, debug: bool = False) -> dict[str, Any]:
    """Kalibriert alle Kameras aus einem synthetischen Datensatz."""
    root = Path(synthetic_dir)
    manifest_path = root / "manifest.json"
    if not manifest_path.exists():
        raise CalibrationError(f"Manifest nicht gefunden: {manifest_path}")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    cameras: dict[str, Any] = {}
    for cam in manifest.get("cameras", []):
        image_path = root / cam["calibration_image"]
        image = cv2.imread(str(image_path), cv2.IMREAD_COLOR)
        if image is None:
            raise CalibrationError(f"Kalibrierbild nicht lesbar: {image_path}")
        cameras[cam["camera_id"]] = calibrate_camera(image, cam["camera_id"])

    result = {
        "schema_version": "1.0",
        "session_id": manifest.get("session_id"),
        "created_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
        "target": {
            "sheet_mm": [SHEET_WIDTH_MM, SHEET_HEIGHT_MM],
            "tag_size_mm": TAG_SIZE_MM,
            "tag_cell_count": TAG_CELLS,
            "tag_centers_mm": {str(k): list(v) for k, v in TAG_CENTERS_MM.items()},
        },
        "cameras": cameras,
    }
    out_path = root / "calibration.json"
    out_path.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return result
