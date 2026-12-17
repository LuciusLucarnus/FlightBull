from __future__ import annotations

import json
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

from flightbull_scoring.protocol import build_throw_event


def _request(base: str, path: str, method: str = "GET", payload: dict | None = None, timeout: float = 5.0):
    data = None
    headers = {}
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(base + path, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status, json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        return exc.code, json.loads(exc.read().decode("utf-8"))


def _throw_line(index: int, timestamp: str) -> str:
    event = build_throw_event(
        throw_index=index,
        timestamp=timestamp,
        hit={"call": "T20", "number": 20, "ring": "triple", "multiplier": 3, "score": 60, "x_mm": 0.0, "y_mm": 103.0},
        fusion={"confidence": 0.9, "spread_mm": 0.2, "agreement": True, "cameras_used": 3},
        cameras=[],
        event_id=f"test-{index}",
        session_id="server-test",
    )
    return json.dumps(event, ensure_ascii=False) + "\n"


def _wait_for(predicate, timeout: float = 4.0) -> bool:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if predicate():
            return True
        time.sleep(0.05)
    return False


def test_bridge_http_sse_and_speed_matching(tmp_path):
    from flightbull_scoring.server import create_server

    throws_file: Path = tmp_path / "throws.jsonl"
    server, bridge = create_server(throws_file, host="127.0.0.1", port=0, speed_window=3.0)
    thread = threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    try:
        status, health = _request(base, "/health")
        assert status == 200 and health["status"] == "ok" and health["throws"] == 0

        status, latest = _request(base, "/api/v1/throws/latest")
        assert status == 404

        # 1) Geschwindigkeit kommt vor dem Wurf an und wartet.
        status, result = _request(
            base,
            "/api/v1/speed",
            method="POST",
            payload={"speed_mps": 18.0, "source": "imu", "quality": "ok", "device_id": "test-dart"},
        )
        assert status == 202 and result["status"] == "pending"

        # 2) Neuer Wurf wird an die JSONL angehängt; Watcher paart ihn mit dem wartenden Speed.
        with throws_file.open("a", encoding="utf-8") as handle:
            handle.write(_throw_line(1, "2026-12-16T12:00:00Z"))
        assert _wait_for(lambda: (_request(base, "/api/v1/throws/latest")[0] == 200))
        status, event = _request(base, "/api/v1/throws/latest")
        assert status == 200
        assert event["throw_index"] == 1
        assert event["dart"]["speed_mps"] == 18.0
        assert event["dart"]["speed_kmh"] == 64.8
        assert event["dart"]["device_id"] == "test-dart"

        # 3) SSE: vor dem Anhängen verbinden, dann Wurf 2 anhängen.
        stream_result: dict = {}

        def read_stream() -> None:
            try:
                with urllib.request.urlopen(base + "/api/v1/throws/stream", timeout=6.0) as response:
                    stream_result["content_type"] = response.headers.get("Content-Type", "")
                    event_name = None
                    while True:
                        raw = response.readline()
                        if not raw:
                            break
                        line = raw.decode("utf-8").rstrip("\r\n")
                        if line.startswith("event:"):
                            event_name = line.split(":", 1)[1].strip()
                        elif line.startswith("data:"):
                            data = json.loads(line.split(":", 1)[1].strip())
                            if event_name == "throw" and data.get("throw_index") == 2:
                                stream_result["data"] = data
                                break
            except Exception as exc:  # noqa: BLE001 - im Testthread für Fehlermeldung speichern
                stream_result["error"] = repr(exc)

        reader = threading.Thread(target=read_stream, daemon=True)
        reader.start()
        time.sleep(0.25)  # SSE-Verbindung aufbauen
        with throws_file.open("a", encoding="utf-8") as handle:
            handle.write(_throw_line(2, "2026-12-16T12:00:03Z"))
        reader.join(timeout=5.0)
        assert "error" not in stream_result, stream_result.get("error")
        assert stream_result.get("data", {}).get("throw_index") == 2
        assert "text/event-stream" in stream_result.get("content_type", "")

        # 4) Speed kommt nach dem Wurf an: wird dem frischen unpaaren Wurf zugeordnet.
        status, result = _request(
            base, "/api/v1/speed", method="POST",
            payload={"speed_mps": 21.0, "source": "radar", "quality": "low"},
        )
        assert status == 200 and result["status"] == "attached" and result["throw_index"] == 2
        status, latest = _request(base, "/api/v1/throws/latest")
        assert latest["dart"]["speed_mps"] == 21.0
        assert latest["dart"]["source"] == "radar"

        # 5) Doppelte Zuordnung und Fehlerfälle.
        status, result = _request(base, "/api/v1/speed", method="POST", payload={"speed_mps": 19.0, "throw_index": 2})
        assert status == 409
        status, result = _request(base, "/api/v1/speed", method="POST", payload={"speed_mps": 19.0, "throw_index": 99})
        assert status == 404
        status, result = _request(base, "/api/v1/speed", method="POST", payload={"speed_mps": -5})
        assert status == 400
        status, result = _request(base, "/api/v1/throws?since=1")
        assert status == 200 and result["count"] == 1 and result["throws"][0]["throw_index"] == 2
        status, result = _request(base, "/api/v1/throws?since=abc")
        assert status == 400
        status, result = _request(base, "/unbekannt")
        assert status == 404

        # 6) Explizite Zuordnung zu einem vorhandenen Wurf ohne Speed.
        with throws_file.open("a", encoding="utf-8") as handle:
            handle.write(_throw_line(3, "2026-12-16T12:00:06Z"))
        assert _wait_for(lambda: _request(base, "/api/v1/throws/latest")[1].get("throw_index") == 3)
        status, result = _request(
            base, "/api/v1/speed", method="POST",
            payload={"speed_mps": 15.0, "source": "manual", "quality": "ok", "throw_index": 3},
        )
        assert status == 200 and result["status"] == "attached" and result["throw_index"] == 3
        status, all_throws = _request(base, "/api/v1/throws")
        assert status == 200 and all_throws["count"] == 3
        assert all_throws["throws"][2]["dart"]["speed_mps"] == 15.0
        assert all_throws["throws"][0]["dart"]["speed_mps"] == 18.0
    finally:
        bridge.stop()
        server.shutdown()
        server.server_close()
        thread.join(timeout=2.0)
