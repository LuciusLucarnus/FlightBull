"""Verarbeitung: Clips -> Kameralinien -> Fusion -> Segment -> JSONL + Kontrollbild."""

from __future__ import annotations

import json
import uuid
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from .board import classify_hit
from .calibration import load_calibration
from .config import AGREEMENT_THRESHOLD_MM, CAMERA_CONFIGS
from .detection import CameraDetection, analyze_clip, line_to_board
from .fusion import CameraLine, FusionError, fuse_lines
from .protocol import (
    ProtocolError,
    build_throw_event,
    make_speed_object,
    read_jsonl,
    write_jsonl,
)


def load_speed_file(path: str | Path) -> dict[int, dict[str, Any]]:
    """Liest Geschwindigkeitsmeldungen je Wurf aus JSONL (Feld throw_index nötig)."""
    records: dict[int, dict[str, Any]] = {}
    for line_no, item in enumerate(read_jsonl(path), start=1):
        if "throw_index" not in item:
            raise ProtocolError(f"Geschwindigkeitsdatei Zeile {line_no}: throw_index fehlt")
        try:
            throw_index = int(item["throw_index"])
        except (TypeError, ValueError) as exc:
            raise ProtocolError(f"Geschwindigkeitsdatei Zeile {line_no}: throw_index ungültig") from exc
        if throw_index in records:
            raise ProtocolError(f"Geschwindigkeitsdatei: throw_index {throw_index} doppelt")
        records[throw_index] = make_speed_object(item)
    return records


def _failed_fusion() -> dict[str, Any]:
    return {
        "confidence": 0.0,
        "spread_mm": None,
        "agreement": False,
        "cameras_used": 0,
        "agreement_threshold_mm": AGREEMENT_THRESHOLD_MM,
    }


def _annotate_camera(det: CameraDetection) -> np.ndarray:
    width, height = 480, 360
    if not det.ok or det.frame is None or det.line_point_px is None or det.line_dir_px is None:
        panel = np.full((360, 480, 3), 26, dtype=np.uint8)
        label = f"{det.camera_id}: kein Dart erkannt"
        if det.error:
            label += " (" + det.error[:28] + ")"
        cv2.putText(panel, label, (12, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (80, 120, 255), 1, cv2.LINE_AA)
        return panel
    frame = det.frame.copy()
    if det.foreground_mask is not None:
        contours, _ = cv2.findContours(det.foreground_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        cv2.drawContours(frame, contours, -1, (0, 220, 255), 1, cv2.LINE_AA)
    px, py = det.line_point_px
    dx, dy = det.line_dir_px
    p1 = (int(round(px - 600 * dx)), int(round(py - 600 * dy)))
    p2 = (int(round(px + 600 * dx)), int(round(py + 600 * dy)))
    cv2.line(frame, p1, p2, (60, 255, 60), 1, cv2.LINE_AA)
    cv2.circle(frame, (int(round(px)), int(round(py))), 4, (0, 0, 255), -1, cv2.LINE_AA)
    label = f"{det.camera_id}  fit={det.fit_score:.2f}  L={det.length_px:.0f}px"
    cv2.rectangle(frame, (8, 8), (8 + 11 * len(label), 34), (18, 18, 18), -1)
    cv2.putText(frame, label, (14, 27), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (235, 235, 235), 1, cv2.LINE_AA)
    frame = cv2.resize(frame, (width, height), interpolation=cv2.INTER_AREA)
    cv2.rectangle(frame, (0, 0), (width - 1, height - 1), (70, 70, 70), 1)
    return frame


def _annotate_overview(
    throw_index: int,
    detections: dict[str, CameraDetection],
    camera_results: list[dict[str, Any]],
    fusion: dict[str, Any] | None,
    raw_point: tuple[float, float] | None,
    hit: dict[str, Any] | None,
    camera_ids: list[str],
) -> np.ndarray:
    from .synthetic import render_board_topdown  # späte Imports vermeiden Zyklen

    top_h, panel_w = 360, 480
    bottom_h = 500
    canvas = np.full((top_h + bottom_h, panel_w * 3, 3), 22, dtype=np.uint8)
    for i, cam_id in enumerate(camera_ids[:3]):
        canvas[0:top_h, i * panel_w:(i + 1) * panel_w] = _annotate_camera(detections[cam_id])
    cv2.line(canvas, (0, top_h), (panel_w * 3, top_h), (80, 80, 80), 1)

    scale = 1.15
    radius = 200.0
    board = render_board_topdown(scale=scale, radius_mm=radius)
    bx, by = 20, top_h + 10
    bh, bw = board.shape[:2]
    canvas[by:by + bh, bx:bx + bw] = board
    cx = bx + bw / 2.0
    cy = by + bh / 2.0
    if raw_point is not None and hit is not None:
        hx = int(round(cx + raw_point[0] * scale))
        hy = int(round(cy - raw_point[1] * scale))
        cv2.drawMarker(canvas, (hx, hy), (255, 255, 255), cv2.MARKER_CROSS, 22, 3, cv2.LINE_AA)
        cv2.drawMarker(canvas, (hx, hy), (255, 0, 255), cv2.MARKER_CROSS, 22, 1, cv2.LINE_AA)
        cv2.circle(canvas, (hx, hy), 9, (255, 255, 255), 1, cv2.LINE_AA)

    tx, ty = bx + bw + 28, top_h + 48
    def put(text: str, size: float = 0.62, color: tuple[int, int, int] = (232, 232, 232), step: int = 32) -> None:
        nonlocal ty
        cv2.putText(canvas, text, (tx, ty), cv2.FONT_HERSHEY_SIMPLEX, size, color, 1, cv2.LINE_AA)
        ty += step

    put(f"Synthetischer Testwurf {throw_index:02d}  (kein echtes Kamerabild)", 0.66, (255, 220, 140))
    ty += 6
    if hit is not None and raw_point is not None:
        put(f"Ergebnis: {hit['call']}   {hit['score']} Punkte   Ring: {hit['ring']}", 0.72, (120, 255, 120))
        put(f"Position: x = {raw_point[0]:+.2f} mm, y = {raw_point[1]:+.2f} mm")
    else:
        put("Ergebnis: Erkennung fehlgeschlagen (kein Konsens)", 0.72, (80, 120, 255))
    if fusion is not None:
        put(f"Fusion: {fusion['cameras_used']} Kameras, Streuung {fusion['spread_mm']:.2f} mm, Vertrauen {fusion['confidence']:.2f}")
    ty += 8
    put("Kameras (Linie in Gruen, Silhouette in Gelb):", 0.56, (190, 190, 190), 28)
    for result in camera_results:
        if result["ok"]:
            residual = result.get("residual_mm")
            residual_text = f"{residual:.2f} mm" if residual is not None else "-"
            used = "ja" if result.get("used") else "nein"
            put(f"{result['camera_id']}: fit {result['fit_score']:.2f}, Abstand {residual_text}, genutzt: {used}", 0.54, (210, 210, 210), 27)
        else:
            put(f"{result['camera_id']}: kein Dart ({result.get('error', '')[:34]})", 0.54, (100, 130, 255), 27)
    ty += 10
    put("Kreuz auf der Scheibe = fusionierte Trefferposition.", 0.5, (170, 170, 170), 24)
    put("Hinweis: Synthetik prueft Geometrie, nicht die echte Trefferquote.", 0.5, (170, 170, 170), 24)
    return canvas


def process_synthetic(
    synthetic_dir: str | Path,
    out_dir: str | Path,
    *,
    annotated: bool = True,
    speed_records: dict[int, dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Verarbeitet alle Würfe eines synthetischen Datensatzes."""
    root = Path(synthetic_dir)
    manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
    calibration_path = root / "calibration.json"
    if not calibration_path.exists():
        raise FileNotFoundError(f"Kalibrierdatei fehlt: {calibration_path}. Zuerst 'calibrate' ausführen.")
    calibration = load_calibration(calibration_path)

    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    annotated_dir = out / "annotated"
    if annotated:
        annotated_dir.mkdir(parents=True, exist_ok=True)

    camera_ids = [cam["camera_id"] for cam in manifest["cameras"]]
    events: list[dict[str, Any]] = []
    for throw in manifest["throws"]:
        throw_index = int(throw["throw_index"])
        lines: list[CameraLine] = []
        detections: dict[str, CameraDetection] = {}
        preliminary: dict[str, dict[str, Any]] = {}

        for camera_id in camera_ids:
            clip_path = root / throw["clips"][camera_id]
            det = analyze_clip(clip_path, camera_id)
            detections[camera_id] = det
            if not det.ok:
                preliminary[camera_id] = {"camera_id": camera_id, "ok": False, "fit_score": 0.0, "error": det.error}
                continue
            try:
                line = line_to_board(det, np.asarray(calibration["cameras"][camera_id]["H_px_to_mm"], dtype=np.float64))
            except Exception as exc:  # noqa: BLE001 - Fehler pro Kamera sauber melden
                preliminary[camera_id] = {"camera_id": camera_id, "ok": False, "fit_score": 0.0, "error": str(exc)}
                continue
            lines.append(CameraLine(camera_id, line["normal"], line["c"], det.fit_score))
            preliminary[camera_id] = {
                "camera_id": camera_id,
                "ok": True,
                "fit_score": round(float(det.fit_score), 3),
                "line_length_px": round(float(det.length_px), 1),
                "area_px": int(det.area_px),
                "aspect": round(float(det.aspect), 2),
                "event_frames": list(det.event_frames) if det.event_frames else None,
                "error": None,
            }

        fusion: dict[str, Any] | None = None
        raw_point: tuple[float, float] | None = None
        hit: dict[str, Any] | None = None
        try:
            fused = fuse_lines(lines)
            fusion = {
                "confidence": round(fused["confidence"], 3),
                "spread_mm": round(fused["spread_mm"], 3),
                "rms_mm": round(fused["rms_mm"], 3),
                "agreement": fused["agreement"],
                "cameras_used": fused["cameras_used"],
                "inlier_ids": fused["inlier_ids"],
                "agreement_threshold_mm": fused["agreement_threshold_mm"],
            }
            if fused["agreement"]:
                raw_point = (fused["x_mm"], fused["y_mm"])
                hit = classify_hit(fused["x_mm"], fused["y_mm"])
            for camera_id in camera_ids:
                item = preliminary[camera_id]
                if item["ok"]:
                    item["residual_mm"] = round(fused["residuals_mm"][camera_id], 3)
                    item["used"] = bool(fused["used_ids"].get(camera_id, False))
        except FusionError as exc:
            fusion = _failed_fusion()
            fusion["error"] = str(exc)
            for camera_id in camera_ids:
                item = preliminary[camera_id]
                if item["ok"]:
                    item["residual_mm"] = None
                    item["used"] = False

        camera_results = [preliminary[camera_id] for camera_id in camera_ids]
        dart = (speed_records or {}).get(throw_index)
        event = build_throw_event(
            throw_index=throw_index,
            timestamp=throw["timestamp"],
            hit=hit,
            fusion=fusion,
            cameras=camera_results,
            event_id=str(uuid.uuid4()),
            session_id=str(manifest.get("session_id", "unknown")),
            dart=dart,
        )
        events.append(event)

        if annotated:
            overview = _annotate_overview(throw_index, detections, camera_results, fusion, raw_point, hit, camera_ids)
            cv2.imwrite(str(annotated_dir / f"throw_{throw_index:02d}.png"), overview)

    throws_path = out / "throws.jsonl"
    write_jsonl(throws_path, events)
    ok_count = sum(1 for event in events if event["status"] == "ok")
    return {
        "throws_file": str(throws_path),
        "annotated_dir": str(annotated_dir) if annotated else None,
        "throws": len(events),
        "ok": ok_count,
        "detection_failed": len(events) - ok_count,
    }
