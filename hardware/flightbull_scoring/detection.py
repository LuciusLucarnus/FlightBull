"""Frame-Differenz, Dart-Silhouette, Linien-Fit und Rückprojektion ins Board."""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from pathlib import Path

import cv2
import numpy as np

from .config import (
    MIN_COMPONENT_AREA_PX,
    MIN_COMPONENT_ASPECT,
    MIN_COMPONENT_LENGTH_PX,
    MIN_EVENT_AREA_PX,
    MIN_STABLE_FRAMES,
    MOTION_THRESHOLD,
)


class DetectionError(RuntimeError):
    """In einem Clip konnte kein Dart gefunden werden."""


@dataclass
class CameraDetection:
    camera_id: str
    ok: bool
    fit_score: float = 0.0
    line_point_px: tuple[float, float] | None = None
    line_dir_px: tuple[float, float] | None = None
    area_px: int = 0
    length_px: float = 0.0
    aspect: float = 0.0
    event_frames: tuple[int, int] | None = None
    frame_index: int | None = None
    error: str | None = None
    frame: np.ndarray | None = field(default=None, repr=False)
    foreground_mask: np.ndarray | None = field(default=None, repr=False)
    motion_profile: list[int] = field(default_factory=list, repr=False)


def read_video_frames(path: str | Path) -> list[np.ndarray]:
    capture = cv2.VideoCapture(str(path))
    if not capture.isOpened():
        raise DetectionError(f"Video nicht lesbar: {path}")
    frames: list[np.ndarray] = []
    try:
        while True:
            ok, frame = capture.read()
            if not ok:
                break
            frames.append(frame)
    finally:
        capture.release()
    if not frames:
        raise DetectionError(f"Video enthält keine Frames: {path}")
    return frames


def foreground_mask(frame: np.ndarray, background: np.ndarray, threshold: int = MOTION_THRESHOLD) -> np.ndarray:
    """Differenzbild gegen das leere Board, Schwellwert und Morphologie."""
    diff = cv2.absdiff(frame, background).max(axis=2)
    diff = cv2.GaussianBlur(diff, (3, 3), 0)
    _, mask = cv2.threshold(diff, threshold, 255, cv2.THRESH_BINARY)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), dtype=np.uint8))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), dtype=np.uint8))
    return mask


def _fit_line(component_mask: np.ndarray) -> dict | None:
    ys, xs = np.nonzero(component_mask)
    if xs.size == 0:
        return None
    pts = np.column_stack((xs, ys)).astype(np.float32)
    cov = np.cov(pts.T)
    eigvals, _ = np.linalg.eigh(cov)
    minor_var = max(float(eigvals[0]), 1e-6)
    major_var = max(float(eigvals[1]), 1e-6)
    aspect = math.sqrt(major_var / minor_var)

    vx, vy, x0, y0 = (float(v) for v in np.asarray(cv2.fitLine(pts, cv2.DIST_L2, 0, 0.01, 0.01)).ravel())
    norm = math.hypot(vx, vy)
    if norm < 1e-9:
        return None
    vx, vy = vx / norm, vy / norm
    projections = (xs - x0) * vx + (ys - y0) * vy
    length = float(projections.max() - projections.min() + 1.0)

    aspect_score = float(np.clip((aspect - 1.5) / 4.0, 0.05, 1.0))
    length_score = float(np.clip(length / 80.0, 0.35, 1.0))
    fit_score = float(np.clip(aspect_score * length_score, 0.0, 1.0))
    return {
        "line_point_px": (x0, y0),
        "line_dir_px": (vx, vy),
        "length_px": length,
        "aspect": aspect,
        "fit_score": fit_score,
        "area_px": int(xs.size),
    }


def _run_length(run: list[int]) -> int:
    return len(run)


def detect_in_frames(frames: list[np.ndarray], camera_id: str, min_stable_frames: int = MIN_STABLE_FRAMES) -> CameraDetection:
    """Findet den steckenden Dart über Frame-Differenz und passt eine Linie an."""
    if len(frames) < 6:
        return CameraDetection(camera_id=camera_id, ok=False, error="Zu wenige Frames im Clip")

    # Das leere Board steht am Anfang des Clips. Median Unterdrückt Sensorrauschen.
    baseline_count = max(4, min(10, len(frames) // 3))
    baseline = np.stack(frames[:baseline_count], axis=0)
    background = np.median(baseline, axis=0).astype(np.uint8)

    masks = [foreground_mask(frame, background) for frame in frames]
    areas = [int(cv2.countNonZero(mask)) for mask in masks]

    runs: list[list[int]] = []
    current: list[int] = []
    for index, area in enumerate(areas):
        if area >= MIN_EVENT_AREA_PX:
            current.append(index)
        elif current:
            runs.append(current)
            current = []
    if current:
        runs.append(current)

    stable_run = next((run for run in runs if _run_length(run) >= min_stable_frames), None)
    if stable_run is None:
        return CameraDetection(camera_id=camera_id, ok=False, error="Kein stabiles Dart-Ereignis gefunden", motion_profile=areas)

    # Median über die stabilen Frames: Dart bleibt, Rauschen und Kompressionsreste fallen weg.
    stack = np.stack([masks[i] for i in stable_run], axis=0)
    votes = np.count_nonzero(stack, axis=0)
    needed = max(1, int(math.ceil(0.6 * len(stable_run))))
    stable_mask = np.where(votes >= needed, 255, 0).astype(np.uint8)
    stable_mask = cv2.morphologyEx(stable_mask, cv2.MORPH_CLOSE, np.ones((5, 5), dtype=np.uint8))
    stable_mask = cv2.morphologyEx(stable_mask, cv2.MORPH_OPEN, np.ones((3, 3), dtype=np.uint8))

    height, width = stable_mask.shape[:2]
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(stable_mask, connectivity=8)
    best: dict | None = None
    best_score = -1.0
    for label in range(1, num_labels):
        area = int(stats[label, cv2.CC_STAT_AREA])
        if area < MIN_COMPONENT_AREA_PX:
            continue
        x, y, w, h = (int(v) for v in stats[label, :4])
        if x <= 1 or y <= 1 or x + w >= width - 1 or y + h >= height - 1:
            continue  # angeschnittene Objekte am Bildrand sind unzuverlässig
        component = np.where(labels == label, 255, 0).astype(np.uint8)
        fitted = _fit_line(component)
        if fitted is None:
            continue
        if fitted["length_px"] < MIN_COMPONENT_LENGTH_PX or fitted["aspect"] < MIN_COMPONENT_ASPECT:
            continue
        score = float(area) * fitted["fit_score"]
        if score > best_score:
            best_score = score
            best = fitted
            best["mask"] = component

    if best is None:
        return CameraDetection(camera_id=camera_id, ok=False, error="Keine längliche Dart-Silhouette gefunden", motion_profile=areas)

    frame_index = stable_run[len(stable_run) // 2]
    return CameraDetection(
        camera_id=camera_id,
        ok=True,
        fit_score=float(best["fit_score"]),
        line_point_px=best["line_point_px"],
        line_dir_px=best["line_dir_px"],
        area_px=int(best["area_px"]),
        length_px=float(best["length_px"]),
        aspect=float(best["aspect"]),
        event_frames=(stable_run[0], stable_run[-1]),
        frame_index=frame_index,
        frame=frames[frame_index].copy(),
        foreground_mask=best["mask"],
        motion_profile=areas,
    )


def analyze_clip(path: str | Path, camera_id: str) -> CameraDetection:
    try:
        frames = read_video_frames(path)
    except DetectionError as exc:
        return CameraDetection(camera_id=camera_id, ok=False, error=str(exc))
    return detect_in_frames(frames, camera_id)


def line_to_board(detection: CameraDetection, H_px_to_mm: np.ndarray, span_px: float = 200.0) -> dict:
    """Projiziert die Bildgerade des Darts in Board-Millimeter.

    Ergibt eine Gerade in der Board-Ebene: n · p = c mit Einheitsnormale n.
    Die Dartspitze liegt auf dieser Geraden; die Kamera allein kennt nur die
    Gerade, nicht den Punkt darauf. Mehrere Kameras schneiden die Geraden.
    """
    if not detection.ok or detection.line_point_px is None or detection.line_dir_px is None:
        raise DetectionError("Kameraerkennung ist nicht gültig")
    px, py = detection.line_point_px
    dx, dy = detection.line_dir_px
    p1 = np.array([px + span_px * dx, py + span_px * dy], dtype=np.float32)
    p2 = np.array([px - span_px * dx, py - span_px * dy], dtype=np.float32)
    mapped = cv2.perspectiveTransform(np.array([[p1], [p2]], dtype=np.float32), H_px_to_mm.astype(np.float32)).reshape(2, 2).astype(np.float64)
    delta = mapped[0] - mapped[1]
    norm = float(np.linalg.norm(delta))
    if norm < 1e-9 or not np.all(np.isfinite(mapped)):
        raise DetectionError("Bildgerade konnte nicht ins Board projiziert werden")
    direction = delta / norm
    normal = np.array([-direction[1], direction[0]], dtype=np.float64)
    c = float(normal @ mapped[0])
    return {"normal": normal, "c": c, "direction": direction}
