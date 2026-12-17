"""Zentrale Konstanten für Board, Kalibrierblatt und synthetische Kameras."""

from __future__ import annotations

from dataclasses import dataclass

SCHEMA_VERSION = "1.0"

# Bild und Video der synthetischen Kameras
FRAME_WIDTH = 640
FRAME_HEIGHT = 480
FPS = 30

# Board-Geometrie in Millimetern (Steel-Dart, Standardmaße)
INNER_BULL_RADIUS_MM = 6.35
OUTER_BULL_RADIUS_MM = 15.9
TRIPLE_INNER_RADIUS_MM = 99.0
TRIPLE_OUTER_RADIUS_MM = 107.0
DOUBLE_INNER_RADIUS_MM = 162.0
DOUBLE_OUTER_RADIUS_MM = 170.0

# Zahlenreihenfolge im Uhrzeigersinn, oben beginnend mit 20
NUMBERS_CLOCKWISE = (
    20, 1, 18, 4, 13, 6, 10, 15, 2, 17,
    3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
)

# Kalibrierblatt: vier kodierte Marker auf einem 280 x 180 mm großen Blatt.
# Koordinaten in Board-Millimetern, Ursprung Boardmitte, y nach oben.
TAG_SIZE_MM = 38.0
TAG_CENTERS_MM = {
    0: (-110.0, 65.0),
    1: (110.0, 65.0),
    2: (110.0, -65.0),
    3: (-110.0, -65.0),
}
SHEET_WIDTH_MM = 280.0
SHEET_HEIGHT_MM = 180.0
TAG_CELLS = 6  # 1 Zelle schwarzer Rand + 4x4 Nutzdaten + 1 Zelle Rand

# 4x4-Nutzmuster. Kleinster Hamming-Abstand über alle Drehungen: 7.
TAG_CODES = (
    ("1101", "0000", "1000", "1000"),
    ("0001", "1101", "1110", "0101"),
    ("1000", "0100", "0010", "0100"),
    ("0100", "1001", "1001", "0111"),
)

# Draufsicht-Renderer
TOP_DOWN_SCALE = 3.0  # Pixel pro Millimeter
TOP_DOWN_RADIUS_MM = 238.0  # sichtbarer Surround-Radius


@dataclass(frozen=True)
class CameraConfig:
    camera_id: str
    azimuth_deg: float
    radial_mm: float
    camera_height_mm: float
    hfov_deg: float


# Drei Kameras, 120 Grad versetzt, etwa 47 cm von der Boardmitte entfernt.
# Blickwinkel zur Boardfläche: atan(300 / 360) = 39,8 Grad. Das 72-Grad-
# Objektiv lässt auch die Flights steil steckender Darts im Bild.
CAMERA_CONFIGS = (
    CameraConfig("cam0", 90.0, 360.0, 300.0, 72.0),
    CameraConfig("cam1", 210.0, 360.0, 300.0, 72.0),
    CameraConfig("cam2", 330.0, 360.0, 300.0, 72.0),
)

# Parameter der synthetischen Videoaufnahme
CLIP_EMPTY_BEFORE = 10
CLIP_DART_FRAMES = 14
CLIP_EMPTY_AFTER = 8
SYNTHETIC_NOISE_STD = 2.0

# Schwellwerte der Frame-Differenz (auf 0..255 skalierten Differenzbildern)
MOTION_THRESHOLD = 32
MIN_EVENT_AREA_PX = 220
MIN_STABLE_FRAMES = 3
MIN_COMPONENT_AREA_PX = 90
MIN_COMPONENT_LENGTH_PX = 20.0
MIN_COMPONENT_ASPECT = 1.8
AGREEMENT_THRESHOLD_MM = 2.0
