from __future__ import annotations

import pytest

from flightbull_scoring.protocol import (
    ProtocolError,
    build_throw_event,
    make_speed_object,
    parse_iso_utc,
)


def test_speed_object_computes_kmh_and_keeps_fields():
    # 18.5 m/s ist ein ausgedachter Protokoll-Testwert, keine Dart-Messung.
    dart = make_speed_object(
        {
            "speed_mps": 18.5,
            "source": "imu",
            "quality": "ok",
            "measured_at": "2026-12-16T12:00:00Z",
            "device_id": "fb-dart-01",
        }
    )
    assert dart == {
        "speed_mps": 18.5,
        "speed_kmh": 66.6,
        "source": "imu",
        "quality": "ok",
        "measured_at": "2026-12-16T12:00:00Z",
        "device_id": "fb-dart-01",
    }


def test_speed_object_defaults_without_inventing_speed():
    dart = make_speed_object({"speed_mps": 0})
    assert dart["speed_mps"] == 0.0
    assert dart["source"] == "unknown"
    assert dart["quality"] == "unknown"
    assert dart["measured_at"].endswith("Z")


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"speed_mps": -1},
        {"speed_mps": float("nan")},
        {"speed_mps": 101},
        {"speed_mps": "schnell"},
        {"speed_mps": 18.5, "speed_kmh": 10.0},
        {"speed_mps": 18.5, "source": "zauberei"},
        {"speed_mps": 18.5, "quality": "super"},
        {"speed_mps": 18.5, "measured_at": "gestern"},
    ],
)
def test_invalid_speed_messages_are_rejected(payload):
    with pytest.raises(ProtocolError):
        make_speed_object(payload)


def test_build_throw_event_status_and_dart():
    fusion = {"confidence": 0.9, "spread_mm": 0.5, "agreement": True, "cameras_used": 3}
    event = build_throw_event(
        throw_index=2,
        timestamp="2026-12-16T12:00:03Z",
        hit={"call": "T20", "number": 20, "ring": "triple", "multiplier": 3, "score": 60, "x_mm": 0.0, "y_mm": 102.0},
        fusion=fusion,
        cameras=[],
        event_id="id-1",
        session_id="s-1",
    )
    assert event["status"] == "ok"
    assert event["dart"] is None
    assert event["schema_version"] == "1.0"

    failed = build_throw_event(
        throw_index=3,
        timestamp="2026-12-16T12:00:06Z",
        hit=None,
        fusion={"confidence": 0.0, "spread_mm": None, "agreement": False, "cameras_used": 0},
        cameras=[],
        event_id="id-2",
        session_id="s-1",
    )
    assert failed["status"] == "detection_failed"
    assert failed["hit"] is None


def test_iso_time_parser_accepts_z_and_offset():
    assert parse_iso_utc("2026-12-16T12:00:00Z") == parse_iso_utc("2026-12-16T13:00:00+01:00")
    with pytest.raises(ProtocolError):
        parse_iso_utc("16.12.2026 12:00")
