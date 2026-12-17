from __future__ import annotations

import math

import pytest

from flightbull_scoring.board import (
    board_point,
    classify_hit,
    number_at,
    number_center_angle_deg,
)
from flightbull_scoring.config import NUMBERS_CLOCKWISE


def test_number_order_clockwise_from_top():
    assert NUMBERS_CLOCKWISE == (20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5)
    assert number_center_angle_deg(20) == 90.0
    assert number_center_angle_deg(1) == 72.0
    assert number_center_angle_deg(5) == 108.0


@pytest.mark.parametrize("number", NUMBERS_CLOCKWISE)
def test_every_number_has_its_single_sector(number):
    x, y = board_point(number, 140.0)
    result = classify_hit(x, y)
    assert result["call"] == f"S{number}"
    assert result["ring"] == "single"
    assert result["multiplier"] == 1
    assert result["score"] == number


@pytest.mark.parametrize(
    ("x_mm", "y_mm", "call", "ring", "number", "multiplier", "score"),
    [
        (0.0, 103.0, "T20", "triple", 20, 3, 60),
        (*board_point(16, 166.0), "D16", "double", 16, 2, 32),
        (*board_point(1, 138.0), "S1", "single", 1, 1, 1),
        (0.0, 166.0, "D20", "double", 20, 2, 40),
        (*board_point(19, 103.0), "T19", "triple", 19, 3, 57),
        (0.0, 0.0, "50", "inner_bull", None, 1, 50),
        (0.0, 10.0, "25", "outer_bull", None, 1, 25),
        (*board_point(5, 140.0), "S5", "single", 5, 1, 5),
        (183.0, 24.0, "MISS", "miss", None, 0, 0),
        (0.0, -103.0, "T3", "triple", 3, 3, 9),
        (*board_point(5, 166.0), "D5", "double", 5, 2, 10),
    ],
)
def test_known_hit_positions(x_mm, y_mm, call, ring, number, multiplier, score):
    result = classify_hit(x_mm, y_mm)
    assert result["call"] == call
    assert result["ring"] == ring
    assert result["number"] == number
    assert result["multiplier"] == multiplier
    assert result["score"] == score


def test_ring_boundaries():
    angle = math.radians(number_center_angle_deg(5))

    def at(radius):
        return radius * math.cos(angle), radius * math.sin(angle)

    assert classify_hit(*at(6.35))["ring"] == "inner_bull"
    assert classify_hit(*at(6.36))["ring"] == "outer_bull"
    assert classify_hit(*at(15.9))["ring"] == "outer_bull"
    assert classify_hit(*at(15.91))["call"] == "S5"
    assert classify_hit(*at(98.99))["call"] == "S5"
    assert classify_hit(*at(99.01))["call"] == "T5"
    assert classify_hit(*at(106.99))["call"] == "T5"
    assert classify_hit(*at(107.01))["call"] == "S5"
    assert classify_hit(*at(161.99))["call"] == "S5"
    assert classify_hit(*at(162.01))["call"] == "D5"
    assert classify_hit(*at(169.99))["call"] == "D5"
    assert classify_hit(*at(170.01))["ring"] == "miss"


def test_sector_boundaries_go_to_next_clockwise_number():
    # 81 Grad liegt genau zwischen 20 (90 Grad) und 1 (72 Grad).
    angle = math.radians(81.0)
    assert number_at(140 * math.cos(angle), 140 * math.sin(angle)) == 1
    angle = math.radians(82.0)  # knapp auf der Seite von 20
    assert number_at(140 * math.cos(angle), 140 * math.sin(angle)) == 20
    angle = math.radians(80.0)  # knapp auf der Seite von 1
    assert number_at(140 * math.cos(angle), 140 * math.sin(angle)) == 1


def test_invalid_inputs():
    with pytest.raises(ValueError):
        classify_hit(float("nan"), 0.0)
    with pytest.raises(ValueError):
        number_center_angle_deg(21)
