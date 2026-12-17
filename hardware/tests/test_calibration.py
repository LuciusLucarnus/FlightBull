from __future__ import annotations

import cv2
import numpy as np
import pytest

from flightbull_scoring.calibration import (
    CalibrationError,
    calibrate_camera,
    detect_tags,
    tag_code_min_distance,
)
from flightbull_scoring.synthetic import SyntheticRenderer


def test_tag_codes_are_far_apart_under_rotation():
    assert tag_code_min_distance() >= 5


def test_all_cameras_decode_four_tags():
    renderer = SyntheticRenderer()
    for index, camera_id in enumerate(renderer.cameras):
        rng = np.random.default_rng(100 + index)
        image = renderer.calibration_frame(camera_id, rng)
        tags = detect_tags(image)
        assert sorted(tags) == [0, 1, 2, 3]
        assert all(tags[tag_id]["hamming"] == 0 for tag_id in tags)
        result = calibrate_camera(image, camera_id)
        assert result["tags_found"] == 4
        assert result["reprojection_rmse_px"] < 2.0
        # Hin- und Rückprojektion müssen sich aufheben.
        H = np.asarray(result["H_mm_to_px"])
        H_inv = np.asarray(result["H_px_to_mm"])
        board = np.array([[0.0, 0.0], [120.0, -80.0], [-150.0, 90.0], [100.0, 150.0]], dtype=np.float32)
        cam = cv2.perspectiveTransform(board.reshape(-1, 1, 2), H.astype(np.float32)).reshape(-1, 2)
        back = cv2.perspectiveTransform(cam.reshape(-1, 1, 2), H_inv.astype(np.float32)).reshape(-1, 2)
        assert np.max(np.abs(back - board)) < 0.05


def test_calibration_recovers_board_geometry():
    renderer = SyntheticRenderer()
    cam = renderer.cameras["cam0"]
    rng = np.random.default_rng(7)
    result = calibrate_camera(renderer.calibration_frame("cam0", rng), "cam0")
    H_est = np.asarray(result["H_mm_to_px"])
    H_true_inv = np.linalg.inv(cam.H_mm_to_px)
    board_points = np.array(
        [[0.0, 0.0], [0.0, 103.0], [160.0, 0.0], [-120.0, -120.0], [45.0, 150.0]], dtype=np.float32
    )
    cam_px = cv2.perspectiveTransform(board_points.reshape(-1, 1, 2), H_est.astype(np.float32)).reshape(-1, 2)
    back_mm = cv2.perspectiveTransform(cam_px.reshape(-1, 1, 2), H_true_inv.astype(np.float32)).reshape(-1, 2)
    errors = np.linalg.norm(back_mm - board_points, axis=1)
    assert float(np.max(errors)) < 1.5  # Millimeter; das Kalibrierbild ist nur 640x480 groß


def test_empty_board_raises_clear_error():
    renderer = SyntheticRenderer()
    rng = np.random.default_rng(3)
    with pytest.raises(CalibrationError, match="Marker"):
        calibrate_camera(renderer.empty_frame("cam0", rng), "cam0")
