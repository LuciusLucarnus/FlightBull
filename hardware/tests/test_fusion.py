from __future__ import annotations

import math

import numpy as np
import pytest

from flightbull_scoring.fusion import CameraLine, FusionError, fuse_lines


def _line(camera_id: str, angle_deg: float, point: tuple[float, float], offset_mm: float = 0.0, fit_score: float = 0.9) -> CameraLine:
    direction = np.array([math.cos(math.radians(angle_deg)), math.sin(math.radians(angle_deg))])
    normal = np.array([-direction[1], direction[0]])
    c = float(normal @ np.asarray(point)) + offset_mm
    return CameraLine(camera_id, normal, c, fit_score)


def test_three_concurrent_lines_give_exact_point():
    point = (30.0, -40.0)
    lines = [_line("cam0", 0.0, point), _line("cam1", 60.0, point), _line("cam2", 120.0, point)]
    result = fuse_lines(lines)
    assert result["agreement"] is True
    assert result["cameras_used"] == 3
    assert abs(result["x_mm"] - point[0]) < 1e-6
    assert abs(result["y_mm"] - point[1]) < 1e-6
    assert result["spread_mm"] < 1e-6
    assert result["confidence"] > 0.85
    assert result["inlier_ids"] == ["cam0", "cam1", "cam2"]


def test_one_bad_camera_is_rejected():
    point = (50.0, 20.0)
    lines = [
        _line("cam0", 0.0, point),
        _line("cam1", 60.0, point),
        _line("cam2", 120.0, point, offset_mm=8.0),
    ]
    result = fuse_lines(lines)  # Standard-Konsensgrenze 2,0 mm
    assert result["agreement"] is True
    assert result["cameras_used"] == 2
    assert result["inlier_ids"] == ["cam0", "cam1"]
    assert result["used_ids"]["cam2"] is False
    assert result["residuals_mm"]["cam2"] > 2.0
    assert abs(result["x_mm"] - point[0]) < 1e-6
    assert abs(result["y_mm"] - point[1]) < 1e-6


def test_two_lines_are_enough_but_less_confident():
    point = (-12.0, 75.0)
    lines = [_line("cam0", 10.0, point), _line("cam1", 70.0, point)]
    result = fuse_lines(lines)
    assert result["agreement"] is True
    assert result["cameras_used"] == 2
    assert abs(result["x_mm"] - point[0]) < 1e-6
    assert abs(result["y_mm"] - point[1]) < 1e-6
    assert result["confidence"] < 0.9


def test_parallel_or_too_few_lines_fail():
    with pytest.raises(FusionError):
        fuse_lines([_line("cam0", 0.0, (10.0, 10.0))])
    with pytest.raises(FusionError):
        fuse_lines([_line("cam0", 0.0, (10.0, 10.0)), _line("cam1", 1.0, (10.0, 30.0))])


def test_far_apart_lines_keep_best_pair():
    # Drei Geraden, die sich weit auseinander schneiden: nur ein Paar bleibt übrig.
    point = (0.0, 0.0)
    lines = [
        _line("cam0", 0.0, point, offset_mm=0.0),
        _line("cam1", 60.0, point, offset_mm=25.0),
        _line("cam2", 120.0, point, offset_mm=-25.0),
    ]
    result = fuse_lines(lines, threshold_mm=3.0)
    # Bei diesem Muster gibt es Paare mit Konsens; entscheidend ist, dass
    # mindestens eine Linie verworfen wird und die Streuung begrenzt bleibt.
    assert result["cameras_used"] == 2
    assert result["spread_mm"] <= 3.0
    assert set(result["inlier_ids"]) in ({"cam0", "cam1"}, {"cam0", "cam2"}, {"cam1", "cam2"})
