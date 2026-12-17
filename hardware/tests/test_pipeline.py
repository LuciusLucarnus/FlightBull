from __future__ import annotations

import json
import shutil
from pathlib import Path

import cv2

from flightbull_scoring.detection import read_video_frames
from flightbull_scoring.pipeline import load_speed_file, process_synthetic
from flightbull_scoring.protocol import read_jsonl, write_jsonl


def _write_clip(path: Path, frames: list) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    height, width = frames[0].shape[:2]
    writer = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*"MJPG"), 30.0, (width, height))
    assert writer.isOpened()
    for frame in frames:
        writer.write(frame)
    writer.release()


def _mini_session(tmp_path: Path, source_root: Path, empty_cameras: set[str] | None = None):
    """Kopie eines Wurfs, bei der gewählte Kameras einen Clip ohne Dart bekommen."""
    empty_cameras = empty_cameras or set()
    manifest = json.loads((source_root / "manifest.json").read_text(encoding="utf-8"))
    throw = manifest["throws"][0]
    root = tmp_path / "mini"
    (root / "clips").mkdir(parents=True)
    clips = {}
    for cam_id in ("cam0", "cam1", "cam2"):
        source_clip = source_root / throw["clips"][cam_id]
        target_clip = root / "clips" / f"throw_01_{cam_id}.avi"
        if cam_id in empty_cameras:
            frames = read_video_frames(source_clip)
            # 10 leere Frames vorne, 8 leere Frames hinten: kein Dart im Clip.
            _write_clip(target_clip, frames[:10] + frames[24:])
        else:
            shutil.copyfile(source_clip, target_clip)
        clips[cam_id] = f"clips/throw_01_{cam_id}.avi"
    shutil.copyfile(source_root / "calibration.json", root / "calibration.json")
    mini_manifest = {
        "schema_version": "1.0",
        "session_id": "mini-test",
        "fps": 30,
        "width": 640,
        "height": 480,
        "cameras": [{"camera_id": cam} for cam in ("cam0", "cam1", "cam2")],
        "throws": [{"throw_index": 1, "timestamp": throw["timestamp"], "clips": clips}],
    }
    (root / "manifest.json").write_text(json.dumps(mini_manifest), encoding="utf-8")
    return root


def test_evaluation_is_fully_correct_and_accurate(synthetic_run):
    evaluation = synthetic_run["evaluation"]
    assert evaluation["total"] == 12
    assert evaluation["correct"] == 12
    assert evaluation["wrong"] == 0
    assert evaluation["all_correct"] is True
    assert evaluation["mean_position_error_mm"] < 1.0
    assert evaluation["max_position_error_mm"] < 2.0


def test_throw_jsonl_schema_and_quality(synthetic_run):
    path = synthetic_run["throws_path"]
    lines = [line for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    assert len(lines) == 12
    events = read_jsonl(path)
    required_top = {
        "schema_version", "event", "status", "event_id", "session_id", "throw_index",
        "timestamp", "hit", "fusion", "cameras", "dart",
    }
    for index, event in enumerate(events, start=1):
        assert required_top.issubset(event)
        assert event["schema_version"] == "1.0"
        assert event["event"] == "throw"
        assert event["status"] == "ok"
        assert event["throw_index"] == index
        assert event["dart"] is None  # ohne Sensor-Dart werden keine Geschwindigkeiten erfunden
        hit = event["hit"]
        assert set(hit) == {"call", "number", "ring", "multiplier", "score", "x_mm", "y_mm"}
        if hit["number"] is not None:
            assert hit["score"] == hit["number"] * hit["multiplier"]
        elif hit["call"] == "25":
            assert hit["score"] == 25
        elif hit["call"] == "50":
            assert hit["score"] == 50
        else:
            assert hit["call"] == "MISS" and hit["score"] == 0
        fusion = event["fusion"]
        assert fusion["agreement"] is True
        assert fusion["cameras_used"] == 3
        assert fusion["spread_mm"] <= fusion["agreement_threshold_mm"]
        assert 0.0 < fusion["confidence"] <= 1.0
        assert len(event["cameras"]) == 3
        for cam in event["cameras"]:
            assert cam["ok"] is True
            assert cam["used"] is True
            assert 0.0 <= cam["fit_score"] <= 1.0
            assert cam["residual_mm"] is not None


def test_speed_file_attaches_only_to_matching_throw(synthetic_run, tmp_path):
    # Reiner Schnittstellentest mit einem ausgedachten Testwert, keine Messung.
    speed_file = tmp_path / "speed_test.jsonl"
    write_jsonl(
        speed_file,
        [{
            "throw_index": 1,
            "speed_mps": 18.5,
            "source": "imu",
            "quality": "ok",
            "measured_at": "2026-12-16T12:00:00Z",
            "device_id": "test-dart",
        }],
    )
    records = load_speed_file(speed_file)
    out = tmp_path / "results_speed"
    process_synthetic(synthetic_run["root"], out, annotated=False, speed_records=records)
    events = read_jsonl(out / "throws.jsonl")
    assert events[0]["dart"]["speed_mps"] == 18.5
    assert events[0]["dart"]["speed_kmh"] == 66.6
    assert events[0]["dart"]["source"] == "imu"
    assert events[0]["dart"]["device_id"] == "test-dart"
    assert events[1]["dart"] is None


def test_single_camera_failure_is_handled_by_two_camera_fusion(synthetic_run, tmp_path):
    root = _mini_session(tmp_path, synthetic_run["root"], empty_cameras={"cam1"})
    out = tmp_path / "results_fallback"
    process_synthetic(root, out, annotated=False)
    event = read_jsonl(out / "throws.jsonl")[0]
    assert event["status"] == "ok"
    assert event["hit"]["call"] == "T20"
    assert event["fusion"]["cameras_used"] == 2
    assert event["fusion"]["agreement"] is True
    cameras = {cam["camera_id"]: cam for cam in event["cameras"]}
    assert cameras["cam1"]["ok"] is False
    assert cameras["cam0"]["used"] is True
    assert cameras["cam2"]["used"] is True


def test_missing_dart_is_detection_failure_not_miss(synthetic_run, tmp_path):
    root = _mini_session(tmp_path, synthetic_run["root"], empty_cameras={"cam0", "cam1", "cam2"})
    out = tmp_path / "results_failed"
    process_synthetic(root, out, annotated=False)
    event = read_jsonl(out / "throws.jsonl")[0]
    assert event["status"] == "detection_failed"
    assert event["hit"] is None
    assert event["fusion"]["agreement"] is False
    assert event["fusion"]["cameras_used"] == 0
    assert all(cam["ok"] is False for cam in event["cameras"])
