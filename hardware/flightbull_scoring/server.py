"""Kleine HTTP/SSE-Brücke zwischen Scoring und FlightBull-App (nur Standardbibliothek)."""

from __future__ import annotations

import copy
import json
import threading
import time
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlsplit

from .config import SCHEMA_VERSION
from .protocol import ProtocolError, make_speed_object, read_jsonl


class ThrowBridge:
    """Hält Würfe im Speicher, verfolgt neue JSONL-Zeilen und ordnet Geschwindigkeiten zu."""

    def __init__(self, throws_path: str | Path, speed_window: float = 3.0, poll_interval: float = 0.1):
        self.throws_path = Path(throws_path)
        self.speed_window = float(speed_window)
        self.poll_interval = float(poll_interval)
        self.condition = threading.Condition()
        self.events: list[dict[str, Any]] = []
        self._processed = 0
        self._pending_speeds: deque[tuple[dict[str, Any], float]] = deque()
        self._recent_unmatched: deque[tuple[dict[str, Any], float]] = deque()
        self._stop = threading.Event()
        self._watcher: threading.Thread | None = None
        self._seed_from_file()

    def _seed_from_file(self) -> None:
        if not self.throws_path.exists():
            return
        try:
            items = read_jsonl(self.throws_path)
        except ProtocolError:
            items = []
        self.events = items
        self._processed = len(items)

    def start(self) -> None:
        if self._watcher is not None and self._watcher.is_alive():
            return
        self._watcher = threading.Thread(target=self._watch_loop, name="flightbull-jsonl-watcher", daemon=True)
        self._watcher.start()

    def stop(self) -> None:
        self._stop.set()
        with self.condition:
            self.condition.notify_all()
        if self._watcher is not None:
            self._watcher.join(timeout=1.5)

    @property
    def stopping(self) -> bool:
        return self._stop.is_set()

    def _watch_loop(self) -> None:
        while not self._stop.is_set():
            self.poll_once()
            self._stop.wait(self.poll_interval)

    def _prune(self, now: float) -> None:
        while self._recent_unmatched and now - self._recent_unmatched[0][1] > self.speed_window:
            self._recent_unmatched.popleft()
        while self._pending_speeds and now - self._pending_speeds[0][1] > self.speed_window:
            self._pending_speeds.popleft()

    def poll_once(self) -> None:
        """Liest neu angehängte, vollständige JSONL-Zeilen und paart sie mit Geschwindigkeiten."""
        if not self.throws_path.exists():
            return
        try:
            items = read_jsonl(self.throws_path)
        except (ProtocolError, OSError):
            return  # z. B. halb geschriebene Zeile: beim nächsten Durchlauf erneut versuchen
        with self.condition:
            if len(items) < self._processed:
                self.events = items
                self._processed = len(items)
                self._recent_unmatched.clear()
                self.condition.notify_all()
                return
            new_events = items[self._processed:]
            if not new_events:
                return
            now = time.monotonic()
            for event in new_events:
                self._prune(now)
                if event.get("dart") is None and self._pending_speeds:
                    speed, _received = self._pending_speeds.popleft()
                    event["dart"] = speed
                elif event.get("dart") is None:
                    self._recent_unmatched.append((event, now))
                self.events.append(event)
                self._processed += 1
            self.condition.notify_all()

    def submit_speed(self, dart: dict[str, Any], throw_index: int | None = None) -> tuple[int, dict[str, Any]]:
        """Ordnet eine Geschwindigkeit zu: per throw_index, an einen frischen Wurf oder wartend."""
        with self.condition:
            now = time.monotonic()
            self._prune(now)
            if throw_index is not None:
                target = next((e for e in reversed(self.events) if e.get("throw_index") == throw_index), None)
                if target is None:
                    return 404, {"error": f"throw_index {throw_index} nicht gefunden", "status": "not_found"}
                if target.get("dart") is not None:
                    return 409, {"error": "Für diesen Wurf ist schon eine Geschwindigkeit gesetzt", "status": "conflict"}
                target["dart"] = dart
                self.condition.notify_all()
                return 200, {"status": "attached", "throw_index": throw_index, "throw": copy.deepcopy(target)}

            while self._recent_unmatched:
                event, _received = self._recent_unmatched.popleft()
                if event.get("dart") is None:
                    event["dart"] = dart
                    self.condition.notify_all()
                    return 200, {"status": "attached", "throw_index": event.get("throw_index"), "throw": copy.deepcopy(event)}

            self._pending_speeds.append((dart, now))
            return 202, {"status": "pending", "note": "Geschwindigkeit wartet auf den nächsten neuen Wurf."}

    def get_throws(self, since: int | None = None) -> list[dict[str, Any]]:
        with self.condition:
            if since is None:
                return copy.deepcopy(self.events)
            result = []
            for event in self.events:
                try:
                    if int(event.get("throw_index", -1)) > since:
                        result.append(copy.deepcopy(event))
                except (TypeError, ValueError):
                    continue
            return result

    def latest(self) -> dict[str, Any] | None:
        with self.condition:
            return copy.deepcopy(self.events[-1]) if self.events else None

    def counts(self) -> dict[str, int]:
        with self.condition:
            return {
                "throws": len(self.events),
                "pending_speeds": len(self._pending_speeds),
                "recent_unmatched": len(self._recent_unmatched),
            }

    def stream_cursor(self) -> int:
        with self.condition:
            return len(self.events)

    def wait_for_new(self, cursor: int, timeout: float) -> tuple[list[dict[str, Any]], int, bool]:
        with self.condition:
            if cursor > len(self.events):
                cursor = 0
            if len(self.events) <= cursor and not self._stop.is_set():
                self.condition.wait(timeout=timeout)
            if self._stop.is_set():
                return [], cursor, True
            new_events = copy.deepcopy(self.events[cursor:])
            return new_events, len(self.events), False


class BridgeHandler(BaseHTTPRequestHandler):
    server_version = "FlightBullBridge/1.0"
    protocol_version = "HTTP/1.1"

    @property
    def bridge(self) -> ThrowBridge:
        return self.server.bridge  # type: ignore[attr-defined]

    def log_message(self, fmt: str, *args: Any) -> None:  # ruhiger Server
        return

    def _send_json(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlsplit(self.path)
        path = parsed.path.rstrip("/") or "/"
        query = parse_qs(parsed.query)
        if path == "/health":
            counts = self.bridge.counts()
            self._send_json(200, {"status": "ok", "schema_version": SCHEMA_VERSION, **counts})
            return
        if path == "/api/v1/throws":
            since: int | None = None
            if "since" in query:
                try:
                    since = int(query["since"][0])
                except (TypeError, ValueError):
                    self._send_json(400, {"error": "since muss eine ganze Zahl sein"})
                    return
            events = self.bridge.get_throws(since)
            self._send_json(200, {"schema_version": SCHEMA_VERSION, "count": len(events), "throws": events})
            return
        if path == "/api/v1/throws/latest":
            event = self.bridge.latest()
            if event is None:
                self._send_json(404, {"error": "Noch kein Wurf vorhanden"})
            else:
                self._send_json(200, event)
            return
        if path == "/api/v1/throws/stream":
            self._handle_stream()
            return
        self._send_json(404, {"error": "Unbekannter Pfad"})

    def do_POST(self) -> None:  # noqa: N802
        parsed = urlsplit(self.path)
        path = parsed.path.rstrip("/") or "/"
        if path != "/api/v1/speed":
            self._send_json(404, {"error": "Unbekannter Pfad"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(400, {"error": "Ungültiger Content-Length"})
            return
        if length <= 0 or length > 65536:
            self._send_json(400, {"error": "JSON-Body fehlt oder ist zu groß (max. 64 KB)"})
            return
        raw = self.rfile.read(length)
        try:
            payload = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._send_json(400, {"error": "Body ist kein gültiges JSON"})
            return
        if not isinstance(payload, dict):
            self._send_json(400, {"error": "Body muss ein JSON-Objekt sein"})
            return
        try:
            dart = make_speed_object(payload)
            throw_index: int | None = None
            if payload.get("throw_index") is not None:
                throw_index = int(payload["throw_index"])
                if throw_index < 1:
                    raise ValueError
        except ProtocolError as exc:
            self._send_json(400, {"error": str(exc)})
            return
        except (TypeError, ValueError):
            self._send_json(400, {"error": "throw_index muss eine positive ganze Zahl sein"})
            return
        status, result = self.bridge.submit_speed(dart, throw_index)
        self._send_json(status, result)

    def _write_chunk(self, data: bytes) -> None:
        self.wfile.write(f"{len(data):X}\r\n".encode("ascii") + data + b"\r\n")
        self.wfile.flush()

    def _handle_stream(self) -> None:
        cursor = self.bridge.stream_cursor()
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Connection", "close")
        self.send_header("Transfer-Encoding", "chunked")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("X-Accel-Buffering", "no")
        self.end_headers()
        self.close_connection = True
        try:
            while not self.bridge.stopping:
                events, cursor, stopped = self.bridge.wait_for_new(cursor, timeout=1.0)
                if stopped:
                    break
                if events:
                    for event in events:
                        text = "event: throw\ndata: " + json.dumps(event, ensure_ascii=False, separators=(",", ":")) + "\n\n"
                        self._write_chunk(text.encode("utf-8"))
                else:
                    self._write_chunk(b": ping\n\n")
            self.wfile.write(b"0\r\n\r\n")
            self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            return


def create_server(
    throws_path: str | Path,
    host: str = "127.0.0.1",
    port: int = 8765,
    speed_window: float = 3.0,
) -> tuple[ThreadingHTTPServer, ThrowBridge]:
    server = ThreadingHTTPServer((host, int(port)), BridgeHandler)
    server.daemon_threads = True
    bridge = ThrowBridge(throws_path, speed_window=speed_window)
    server.bridge = bridge  # type: ignore[attr-defined]
    bridge.start()
    return server, bridge


def run_server(throws_path: str | Path, host: str = "127.0.0.1", port: int = 8765, speed_window: float = 3.0) -> None:
    server, bridge = create_server(throws_path, host, port, speed_window)
    bound_host, bound_port = server.server_address[:2]
    print(f"FlightBull-Brücke läuft auf http://{bound_host}:{bound_port}")
    print(f"  Würfe:  GET  /api/v1/throws[/latest|/stream]")
    print(f"  Speed:  POST /api/v1/speed   (Zeitfenster {speed_window:.1f} s)")
    print("  Beenden mit Strg+C")
    try:
        server.serve_forever(poll_interval=0.2)
    except KeyboardInterrupt:
        print("\nBrücke wird beendet ...")
    finally:
        bridge.stop()
        server.server_close()
