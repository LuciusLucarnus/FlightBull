"""Synthetische Testwelt: Board, Kameras, Kalibrierbilder und kurze Videos.

Die Szene ist bewusst einfach: Eine Draufsicht der Scheibe wird über eine
perspektivische Kamera in jedes Kamerabild projiziert. Der Dart steckt
senkrecht im Board (entlang +z) und wird als 3D-Körper gezeichnet. Dadurch
liegt seine Projektion in jeder Kamera auf einer Linie, die durch den
Aufprallpunkt geht – genau das nutzt die spätere Fusion.
"""

from __future__ import annotations

import json
import math
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from .board import board_point, classify_hit
from .config import (
    CAMERA_CONFIGS,
    CLIP_DART_FRAMES,
    CLIP_EMPTY_AFTER,
    CLIP_EMPTY_BEFORE,
    DOUBLE_INNER_RADIUS_MM,
    DOUBLE_OUTER_RADIUS_MM,
    FPS,
    FRAME_HEIGHT,
    FRAME_WIDTH,
    INNER_BULL_RADIUS_MM,
    NUMBERS_CLOCKWISE,
    OUTER_BULL_RADIUS_MM,
    SHEET_HEIGHT_MM,
    SHEET_WIDTH_MM,
    SYNTHETIC_NOISE_STD,
    TAG_CELLS,
    TAG_CENTERS_MM,
    TAG_CODES,
    TAG_SIZE_MM,
    TOP_DOWN_RADIUS_MM,
    TOP_DOWN_SCALE,
    TRIPLE_INNER_RADIUS_MM,
    TRIPLE_OUTER_RADIUS_MM,
)

# Farben in BGR
BLACK = (36, 34, 32)
CREAM = (208, 226, 232)
RED = (42, 42, 205)
GREEN = (48, 150, 52)
WIRE = (165, 165, 165)
SURROUND = (46, 38, 34)
NUMBER_INK = (225, 232, 235)

FLIGHT_COLORS = (
    (0, 175, 255),
    (215, 65, 255),
    (255, 195, 0),
    (45, 210, 255),
    (255, 125, 35),
)


class CameraModel:
    """Lochkamera-Modell: Board-Ebene z=0 in Millimeter, Bild in Pixel."""

    def __init__(self, cfg, width: int = FRAME_WIDTH, height: int = FRAME_HEIGHT):
        self.cfg = cfg
        self.width = width
        self.height = height
        azimuth = math.radians(cfg.azimuth_deg)
        self.position = np.array(
            [
                cfg.radial_mm * math.cos(azimuth),
                cfg.radial_mm * math.sin(azimuth),
                cfg.camera_height_mm,
            ],
            dtype=np.float64,
        )
        forward = -self.position / np.linalg.norm(self.position)
        up = np.array([0.0, 1.0, 0.0])
        right = np.cross(forward, up)
        right /= np.linalg.norm(right)
        down = np.cross(forward, right)
        down /= np.linalg.norm(down)
        self.rotation = np.vstack([right, down, forward])
        focal = 0.5 * width / math.tan(math.radians(cfg.hfov_deg) / 2.0)
        self.K = np.array(
            [[focal, 0.0, width / 2.0], [0.0, focal, height / 2.0], [0.0, 0.0, 1.0]],
            dtype=np.float64,
        )
        self.camera_id = cfg.camera_id
        self.H_mm_to_px = self._homography_from_rotation()

    def _homography_from_rotation(self) -> np.ndarray:
        R = self.rotation
        t = -R @ self.position
        H = self.K @ np.column_stack((R[:, 0], R[:, 1], t))
        return H / H[2, 2]

    def project(self, points_mm: np.ndarray) -> np.ndarray:
        """Projiziert 3D-Punkte (N, 3) in Bildpixel (N, 2)."""
        pts = np.asarray(points_mm, dtype=np.float64).reshape(-1, 3)
        t = -self.rotation @ self.position
        cam = pts @ self.rotation.T + t
        if np.any(cam[:, 2] <= 1e-6):
            raise ValueError("Punkt liegt hinter der synthetischen Kamera")
        uv = cam @ self.K.T
        return uv[:, :2] / uv[:, 2:3]


def render_board_topdown(scale: float = TOP_DOWN_SCALE, radius_mm: float = TOP_DOWN_RADIUS_MM) -> np.ndarray:
    """Zeichnet eine Draufsicht der Scheibe. y zeigt nach oben, 20 liegt oben."""
    side = int(round(2.0 * radius_mm * scale))
    cx = cy = side / 2.0
    img = np.empty((side, side, 3), dtype=np.uint8)
    img[:] = SURROUND

    def to_px(x_mm: float, y_mm: float) -> tuple[int, int]:
        return int(round(cx + x_mm * scale)), int(round(cy - y_mm * scale))

    def arc_points(radius_mm_: float, angle_start: float, angle_end: float, steps: int = 12) -> np.ndarray:
        angles = np.radians(np.linspace(angle_start, angle_end, steps))
        pts = np.column_stack((cx + radius_mm_ * scale * np.cos(angles), cy - radius_mm_ * scale * np.sin(angles)))
        return np.round(pts).astype(np.int32)

    cv2.circle(img, (int(round(cx)), int(round(cy))), int(round(radius_mm * scale)), SURROUND, -1, cv2.LINE_AA)
    # Metallring außen am Board
    cv2.circle(img, (int(round(cx)), int(round(cy))), int(round(174.0 * scale)), (115, 120, 125), -1, cv2.LINE_AA)
    cv2.circle(img, (int(round(cx)), int(round(cy))), int(round(170.2 * scale)), BLACK, -1, cv2.LINE_AA)

    # Grundfläche und schwarze Sektoren
    cv2.circle(img, (int(round(cx)), int(round(cy))), int(round(170.0 * scale)), CREAM, -1, cv2.LINE_AA)
    for index in range(20):
        center = 90.0 - index * 18.0
        if index % 2 == 0:
            inner = arc_points(OUTER_BULL_RADIUS_MM, center - 9.0, center + 9.0)
            outer = arc_points(170.0, center + 9.0, center - 9.0)
            cv2.fillPoly(img, [np.vstack((inner, outer))], BLACK, cv2.LINE_AA)

    # Doppel- und Triple-Ringe
    for index in range(20):
        center = 90.0 - index * 18.0
        color = RED if index % 2 == 0 else GREEN
        for r_inner, r_outer in ((DOUBLE_INNER_RADIUS_MM, DOUBLE_OUTER_RADIUS_MM), (TRIPLE_INNER_RADIUS_MM, TRIPLE_OUTER_RADIUS_MM)):
            inner = arc_points(r_inner, center - 9.0, center + 9.0)
            outer = arc_points(r_outer, center + 9.0, center - 9.0)
            cv2.fillPoly(img, [np.vstack((inner, outer))], color, cv2.LINE_AA)

    # Bull
    cv2.circle(img, (int(round(cx)), int(round(cy))), int(round(OUTER_BULL_RADIUS_MM * scale)), GREEN, -1, cv2.LINE_AA)
    cv2.circle(img, (int(round(cx)), int(round(cy))), int(round(INNER_BULL_RADIUS_MM * scale)), RED, -1, cv2.LINE_AA)

    # Spider-Drähte
    wire = max(1, int(round(0.9 * scale)))
    for index in range(20):
        center = 90.0 - index * 18.0
        angle = math.radians(center - 9.0)
        p1 = to_px(OUTER_BULL_RADIUS_MM * math.cos(angle), OUTER_BULL_RADIUS_MM * math.sin(angle))
        p2 = to_px(170.0 * math.cos(angle), 170.0 * math.sin(angle))
        cv2.line(img, p1, p2, WIRE, wire, cv2.LINE_AA)
    for radius in (INNER_BULL_RADIUS_MM, OUTER_BULL_RADIUS_MM, TRIPLE_INNER_RADIUS_MM, TRIPLE_OUTER_RADIUS_MM, DOUBLE_INNER_RADIUS_MM, DOUBLE_OUTER_RADIUS_MM):
        cv2.circle(img, (int(round(cx)), int(round(cy))), int(round(radius * scale)), WIRE, wire, cv2.LINE_AA)

    # Zahlen außerhalb des Doppelrings, aufrecht
    font = cv2.FONT_HERSHEY_SIMPLEX
    font_scale = 1.05 * scale / 3.0
    thickness = max(1, int(round(0.45 * scale)))
    for index, number in enumerate(NUMBERS_CLOCKWISE):
        center = 90.0 - index * 18.0
        angle = math.radians(center)
        center_px = to_px(187.0 * math.cos(angle), 187.0 * math.sin(angle))
        text = str(number)
        (tw, th), _ = cv2.getTextSize(text, font, font_scale, thickness)
        cv2.putText(
            img, text, (center_px[0] - tw // 2, center_px[1] + th // 2),
            font, font_scale, NUMBER_INK, thickness, cv2.LINE_AA,
        )
    return img


def _draw_tag_topdown(canvas: np.ndarray, tag_id: int, scale: float, origin: tuple[float, float]) -> None:
    cx_mm, cy_mm = origin
    half = TAG_SIZE_MM / 2.0
    cell = TAG_SIZE_MM / TAG_CELLS
    x0 = int(round((cx_mm - half) * scale + canvas.shape[1] / 2.0))
    y0 = int(round(canvas.shape[0] / 2.0 - (cy_mm + half) * scale))
    size_px = int(round(TAG_SIZE_MM * scale))
    cell_px = size_px / TAG_CELLS
    cv2.rectangle(canvas, (x0, y0), (x0 + size_px, y0 + size_px), (0, 0, 0), -1)
    code = TAG_CODES[tag_id]
    for row in range(1, TAG_CELLS - 1):
        for col in range(1, TAG_CELLS - 1):
            if code[row - 1][col - 1] == "1":
                xa = int(round(x0 + col * cell_px))
                ya = int(round(y0 + row * cell_px))
                xb = int(round(x0 + (col + 1) * cell_px))
                yb = int(round(y0 + (row + 1) * cell_px))
                cv2.rectangle(canvas, (xa, ya), (xb - 1, yb - 1), (255, 255, 255), -1)


def render_calibration_target_topdown(scale: float = 8.0) -> np.ndarray:
    """Kalibrierblatt (280 x 180 mm), zentriert, y nach oben."""
    width = int(round(SHEET_WIDTH_MM * scale))
    height = int(round(SHEET_HEIGHT_MM * scale))
    # Kein Rahmen um das Blatt: Der schwarze Rand würde die Marker beim
    # Suchen zusammenhängender dunkler Flächen sonst umschließen.
    img = np.full((height, width, 3), 255, dtype=np.uint8)
    for tag_id in sorted(TAG_CENTERS_MM):
        _draw_tag_topdown(img, tag_id, scale, TAG_CENTERS_MM[tag_id])
    return img


def calibration_target_svg() -> str:
    """Druckbares A4-Querformat (297 x 210 mm) mit exakten Millimeterangaben."""
    page_w, page_h = 297.0, 210.0
    sheet_x = (page_w - SHEET_WIDTH_MM) / 2.0
    sheet_y = (page_h - SHEET_HEIGHT_MM) / 2.0
    center_x, center_y = page_w / 2.0, page_h / 2.0
    cell = TAG_SIZE_MM / TAG_CELLS
    parts = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{page_w}mm" height="{page_h}mm" viewBox="0 0 {page_w} {page_h}">',
        '<rect width="297" height="210" fill="#ffffff"/>',
        f'<rect x="{sheet_x:.2f}" y="{sheet_y:.2f}" width="{SHEET_WIDTH_MM}" height="{SHEET_HEIGHT_MM}" fill="none" stroke="#999999" stroke-width="0.2"/>',
        '<text x="148.5" y="11.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="4" fill="#111111">FlightBull Kalibrierblatt · A4 quer · 100 % drucken (nicht skalieren)</text>',
        '<text x="148.5" y="204" text-anchor="middle" font-family="Arial, sans-serif" font-size="3" fill="#333333">Kontrolle: Abstand der oberen Tag-Mitten = 220 mm · unteren = 220 mm · oben/unten = 130 mm</text>',
    ]
    for tag_id in sorted(TAG_CENTERS_MM):
        bx, by = TAG_CENTERS_MM[tag_id]
        cx = center_x + bx
        cy = center_y - by
        x0, y0 = cx - TAG_SIZE_MM / 2.0, cy - TAG_SIZE_MM / 2.0
        parts.append(f'<rect x="{x0:.3f}" y="{y0:.3f}" width="{TAG_SIZE_MM}" height="{TAG_SIZE_MM}" fill="#000000"/>')
        code = TAG_CODES[tag_id]
        for row in range(1, TAG_CELLS - 1):
            for col in range(1, TAG_CELLS - 1):
                if code[row - 1][col - 1] == "1":
                    xa = x0 + col * cell
                    ya = y0 + row * cell
                    parts.append(f'<rect x="{xa:.3f}" y="{ya:.3f}" width="{cell:.3f}" height="{cell:.3f}" fill="#ffffff"/>')
    parts.append("</svg>")
    return "\n".join(parts) + "\n"


def _warp_topdown_to_camera(topdown: np.ndarray, top_left_mm: tuple[float, float], scale: float, H_mm_to_px: np.ndarray, width: int, height: int) -> tuple[np.ndarray, np.ndarray]:
    """Warpt eine Draufsicht (Pixel-y nach unten, y_mm nach oben) in die Kamera."""
    cx_top = topdown.shape[1] / 2.0
    cy_top = topdown.shape[0] / 2.0
    # Topdown-Pixel -> Millimeter (y wird gespiegelt), plus Verschiebung des Blatts.
    to_mm = np.array(
        [
            [1.0 / scale, 0.0, top_left_mm[0] - cx_top / scale],
            [0.0, -1.0 / scale, top_left_mm[1] + cy_top / scale],
            [0.0, 0.0, 1.0],
        ],
        dtype=np.float64,
    )
    H = H_mm_to_px @ to_mm
    warped = cv2.warpPerspective(topdown, H, (width, height), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0))
    mask = cv2.warpPerspective(np.full(topdown.shape[:2], 255, dtype=np.uint8), H, (width, height), flags=cv2.INTER_NEAREST, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    return warped, mask


class SyntheticRenderer:
    """Erzeugt leere Kamerabilder, Kalibrierbilder und Darts in allen Kameras."""

    def __init__(self, seed: int = 20261216):
        self.seed = seed
        self.cameras = {cfg.camera_id: CameraModel(cfg) for cfg in CAMERA_CONFIGS}
        self.board_topdown = render_board_topdown()
        self.calibration_target = render_calibration_target_topdown(scale=6.0)
        self._base_frames = {cid: self._build_base_frame(cam) for cid, cam in self.cameras.items()}

    @staticmethod
    def _wall_background(width: int, height: int) -> np.ndarray:
        top = np.array([96.0, 88.0, 80.0])
        bottom = np.array([50.0, 46.0, 43.0])
        ramp = np.linspace(0.0, 1.0, height)[:, None, None]
        wall = top[None, None, :] * (1.0 - ramp) + bottom[None, None, :] * ramp
        wall = np.repeat(wall, width, axis=1).astype(np.float32)
        yy, xx = np.mgrid[0:height, 0:width]
        nx = (xx - width / 2.0) / (width / 2.0)
        ny = (yy - height / 2.0) / (height / 2.0)
        vignette = 1.0 - 0.16 * (nx * nx + ny * ny)
        return wall * vignette[:, :, None]

    def _build_base_frame(self, cam: CameraModel) -> np.ndarray:
        width, height = cam.width, cam.height
        base = self._wall_background(width, height)
        warped, mask = _warp_topdown_to_camera(self.board_topdown, (0.0, 0.0), TOP_DOWN_SCALE, cam.H_mm_to_px, width, height)
        alpha = (mask.astype(np.float32) / 255.0)[:, :, None]
        # Maske leicht weichzeichnen für saubere Kanten
        alpha = cv2.GaussianBlur(alpha[:, :, 0], (3, 3), 0)[:, :, None]
        base = base * (1.0 - alpha) + warped.astype(np.float32) * alpha
        return np.clip(base, 0, 255).astype(np.uint8)

    def _noisy_copy(self, base: np.ndarray, rng: np.random.Generator) -> np.ndarray:
        flicker = 1.0 + float(rng.normal(0.0, 0.006))
        noise = rng.normal(0.0, SYNTHETIC_NOISE_STD, base.shape).astype(np.float32)
        return np.clip(base.astype(np.float32) * flicker + noise, 0, 255).astype(np.uint8)

    def empty_frame(self, camera_id: str, rng: np.random.Generator) -> np.ndarray:
        return self._noisy_copy(self._base_frames[camera_id], rng)

    def calibration_frame(self, camera_id: str, rng: np.random.Generator) -> np.ndarray:
        cam = self.cameras[camera_id]
        warped, mask = _warp_topdown_to_camera(
            self.calibration_target, (0.0, 0.0), 6.0, cam.H_mm_to_px, cam.width, cam.height
        )
        alpha = (mask.astype(np.float32) / 255.0)[:, :, None]
        frame = self._base_frames[camera_id].astype(np.float32) * (1.0 - alpha) + warped.astype(np.float32) * alpha
        return self._noisy_copy(np.clip(frame, 0, 255).astype(np.uint8), rng)

    @staticmethod
    def _fill_quad(image: np.ndarray, points_uv: np.ndarray, color: tuple[int, int, int]) -> None:
        pts = np.round(points_uv).astype(np.int32)
        cv2.fillPoly(image, [pts], color, cv2.LINE_AA)

    def _plane_quad(self, cam: CameraModel, x_mm: float, y_mm: float, z0: float, z1: float, half_width: float, axis: str) -> np.ndarray:
        w = half_width
        if axis == "x":
            pts3 = [(x_mm - w, y_mm, z0), (x_mm + w, y_mm, z0), (x_mm + w, y_mm, z1), (x_mm - w, y_mm, z1)]
        else:
            pts3 = [(x_mm, y_mm - w, z0), (x_mm, y_mm + w, z0), (x_mm, y_mm + w, z1), (x_mm, y_mm - w, z1)]
        return cam.project(np.array(pts3, dtype=np.float64))

    def draw_dart(self, image: np.ndarray, camera_id: str, x_mm: float, y_mm: float, flight_color: tuple[int, int, int]) -> None:
        """Zeichnet einen steckenden Dart senkrecht zum Board (+z) in das Bild."""
        cam = self.cameras[camera_id]
        # Spitze (silbern)
        for axis in ("x", "y"):
            self._fill_quad(image, self._plane_quad(cam, x_mm, y_mm, 0.0, 19.0, 1.1, axis), (188, 188, 194))
        # Barrel (goldfarben)
        for axis in ("x", "y"):
            self._fill_quad(image, self._plane_quad(cam, x_mm, y_mm, 18.0, 68.0, 4.3, axis), (58, 158, 208))
        p_a, p_b = cam.project(np.array([[x_mm, y_mm, 22.0], [x_mm, y_mm, 64.0]]))
        cv2.line(image, tuple(np.round(p_a).astype(int)), tuple(np.round(p_b).astype(int)), (150, 225, 250), 1, cv2.LINE_AA)
        # Schaft (helles Silber, damit er auch vor schwarzen Feldern sichtbar bleibt)
        for axis in ("x", "y"):
            self._fill_quad(image, self._plane_quad(cam, x_mm, y_mm, 67.0, 103.0, 1.9, axis), (172, 172, 178))
        # Flight: zwei gekreuzte Flügelbahnen, symmetrisch zur Dartachse
        zs = (96.0, 106.0, 118.0, 133.0)
        half_widths = (2.0, 14.5, 14.5, 2.5)
        dark = tuple(int(c * 0.66) for c in flight_color)
        for axis, color in (("y", dark), ("x", flight_color)):
            pts = []
            for z, w in zip(zs, half_widths):
                pts.append((x_mm + w, y_mm, z) if axis == "x" else (x_mm, y_mm + w, z))
            for z, w in zip(reversed(zs), reversed(half_widths)):
                pts.append((x_mm - w, y_mm, z) if axis == "x" else (x_mm, y_mm - w, z))
            self._fill_quad(image, cam.project(np.array(pts, dtype=np.float64)), color)
        # Kleiner heller Kern im Flight, damit die Mitte der Linie klar bleibt
        p_f0, p_f1 = cam.project(np.array([[x_mm, y_mm, 102.0], [x_mm, y_mm, 130.0]]))
        core = tuple(min(255, int(c * 0.75 + 70)) for c in flight_color)
        cv2.line(image, tuple(np.round(p_f0).astype(int)), tuple(np.round(p_f1).astype(int)), core, 1, cv2.LINE_AA)

    def dart_frame(self, camera_id: str, x_mm: float, y_mm: float, flight_color: tuple[int, int, int], rng: np.random.Generator) -> np.ndarray:
        frame = self.empty_frame(camera_id, rng)
        self.draw_dart(frame, camera_id, x_mm, y_mm, flight_color)
        return frame


def _synthetic_hits() -> list[tuple[float, float]]:
    return [
        (0.0, 103.0),                 # T20
        board_point(16, 166.0),       # D16
        board_point(1, 138.0),        # S1
        (0.0, 166.0),                 # D20
        board_point(19, 103.0),       # T19
        (0.0, 0.0),                   # inneres Bull
        (0.0, 10.0),                  # äußeres Bull
        board_point(5, 140.0),        # S5
        (183.0, 24.0),                # Miss außerhalb des Doppelrings
        (0.0, 140.0),                 # S20
        (0.0, -103.0),                # T3
        board_point(5, 166.0),        # D5
    ]


def _write_video(path: Path, frames: list[np.ndarray], fps: int) -> None:
    height, width = frames[0].shape[:2]
    fourcc = cv2.VideoWriter_fourcc(*"MJPG")
    writer = cv2.VideoWriter(str(path), fourcc, float(fps), (width, height))
    if not writer.isOpened():
        raise RuntimeError(f"VideoWriter konnte {path} nicht öffnen (MJPG-Codec fehlt?)")
    try:
        for frame in frames:
            writer.write(frame)
    finally:
        writer.release()
    check = cv2.VideoCapture(str(path))
    count = 0
    while True:
        ok, _ = check.read()
        if not ok:
            break
        count += 1
    check.release()
    if count != len(frames):
        raise RuntimeError(f"Video {path} hat {count} statt {len(frames)} Frames")


def generate_synthetic(out_dir: str | Path, seed: int = 20261216) -> dict[str, Any]:
    """Erzeugt Kalibrierbilder, zwölf Würfe mit je drei Videos, Manifest und Sollwerte."""
    out = Path(out_dir)
    calib_dir = out / "calibration"
    clips_dir = out / "clips"
    calib_dir.mkdir(parents=True, exist_ok=True)
    clips_dir.mkdir(parents=True, exist_ok=True)

    renderer = SyntheticRenderer(seed=seed)
    cv2.imwrite(str(out / "board_topdown.png"), renderer.board_topdown)
    cv2.imwrite(str(calib_dir / "target_print_280x180mm.png"), render_calibration_target_topdown(scale=8.0))
    (calib_dir / "target_print_A4.svg").write_text(calibration_target_svg(), encoding="utf-8")

    base_time = datetime(2026, 12, 16, 12, 0, 0, tzinfo=timezone.utc)
    manifest: dict[str, Any] = {
        "schema_version": "1.0",
        "session_id": "synthetic-session-001",
        "description": "Synthetische Testszene: 3 Kameras, 120 Grad versetzt, kein echtes Kamerabild.",
        "fps": FPS,
        "width": FRAME_WIDTH,
        "height": FRAME_HEIGHT,
        "cameras": [
            {"camera_id": cfg.camera_id, "calibration_image": f"calibration/{cfg.camera_id}.png"}
            for cfg in CAMERA_CONFIGS
        ],
        "throws": [],
    }
    truth: dict[str, Any] = {"schema_version": "1.0", "session_id": manifest["session_id"], "throws": []}

    for cam_index, cfg in enumerate(CAMERA_CONFIGS):
        rng = np.random.default_rng(seed + 1000 + cam_index)
        image = renderer.calibration_frame(cfg.camera_id, rng)
        cv2.imwrite(str(calib_dir / f"{cfg.camera_id}.png"), image)

    hits = _synthetic_hits()
    for throw_index, (x_mm, y_mm) in enumerate(hits, start=1):
        expected = classify_hit(x_mm, y_mm)
        flight_color = FLIGHT_COLORS[(throw_index - 1) % len(FLIGHT_COLORS)]
        timestamp = (base_time + timedelta(seconds=(throw_index - 1) * 3)).isoformat().replace("+00:00", "Z")
        clips: dict[str, str] = {}
        for cam_index, cfg in enumerate(CAMERA_CONFIGS):
            rng = np.random.default_rng(seed + 5000 + throw_index * 97 + cam_index * 13)
            frames: list[np.ndarray] = []
            for _ in range(CLIP_EMPTY_BEFORE):
                frames.append(renderer.empty_frame(cfg.camera_id, rng))
            for _ in range(CLIP_DART_FRAMES):
                frames.append(renderer.dart_frame(cfg.camera_id, x_mm, y_mm, flight_color, rng))
            for _ in range(CLIP_EMPTY_AFTER):
                frames.append(renderer.empty_frame(cfg.camera_id, rng))
            rel = f"clips/throw_{throw_index:02d}_{cfg.camera_id}.avi"
            _write_video(out / rel, frames, FPS)
            clips[cfg.camera_id] = rel
        manifest["throws"].append(
            {"throw_index": throw_index, "timestamp": timestamp, "clips": clips}
        )
        truth["throws"].append(
            {
                "throw_index": throw_index,
                "x_mm": round(float(x_mm), 3),
                "y_mm": round(float(y_mm), 3),
                "call": expected["call"],
                "number": expected["number"],
                "ring": expected["ring"],
                "multiplier": expected["multiplier"],
                "score": expected["score"],
            }
        )

    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (out / "truth.json").write_text(json.dumps(truth, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return {"out_dir": str(out), "throws": len(hits), "cameras": len(CAMERA_CONFIGS), "fps": FPS}
