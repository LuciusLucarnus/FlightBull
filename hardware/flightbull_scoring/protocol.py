"""Gemeinsames JSON-Protokoll für Würfe und Geschwindigkeitsmeldungen."""

from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable

from .config import SCHEMA_VERSION

VALID_SOURCES = {"imu", "radar", "manual", "unknown"}
VALID_QUALITIES = {"ok", "low", "unknown"}


class ProtocolError(ValueError):
    """Ungültige oder unvollständige Eingabedaten."""


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def parse_iso_utc(value: str) -> datetime:
    if not isinstance(value, str):
        raise ProtocolError("Zeitstempel muss ein ISO-8601-Text sein")
    text = value.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError as exc:
        raise ProtocolError(f"Ungültiger ISO-8601-Zeitstempel: {value!r}") from exc
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def make_speed_object(record: dict[str, Any]) -> dict[str, Any]:
    """Prüft eine Geschwindigkeitsmeldung und baut das `dart`-Objekt.

    Erlaubte Felder: speed_mps (Pflicht), speed_kmh (optional, wird berechnet),
    source, quality, measured_at, device_id (optional). Es werden keine Werte
    erfunden: fehlt speed_mps, ist die Meldung ungültig.
    """
    if not isinstance(record, dict):
        raise ProtocolError("Geschwindigkeitsmeldung muss ein JSON-Objekt sein")
    if "speed_mps" not in record:
        raise ProtocolError("Feld 'speed_mps' fehlt")
    try:
        speed_mps = float(record["speed_mps"])
    except (TypeError, ValueError) as exc:
        raise ProtocolError("speed_mps muss eine Zahl sein") from exc
    if not math.isfinite(speed_mps) or speed_mps < 0:
        raise ProtocolError("speed_mps muss endlich und nicht negativ sein")
    if speed_mps > 100.0:
        raise ProtocolError("speed_mps ist unrealistisch groß (Grenze 100 m/s)")

    source = str(record.get("source", "unknown")).lower()
    if source not in VALID_SOURCES:
        raise ProtocolError(f"Unbekannte Quelle: {source!r}")
    quality = str(record.get("quality", "unknown")).lower()
    if quality not in VALID_QUALITIES:
        raise ProtocolError(f"Unbekannte Qualitätsstufe: {quality!r}")

    measured_at = record.get("measured_at") or utc_now_iso()
    parse_iso_utc(measured_at)

    speed_kmh = round(speed_mps * 3.6, 2)
    if record.get("speed_kmh") is not None:
        try:
            supplied_kmh = float(record["speed_kmh"])
        except (TypeError, ValueError) as exc:
            raise ProtocolError("speed_kmh muss eine Zahl sein") from exc
        if not math.isfinite(supplied_kmh) or abs(supplied_kmh - speed_kmh) > 0.2:
            raise ProtocolError("speed_kmh passt nicht zu speed_mps (Faktor 3,6)")

    result: dict[str, Any] = {
        "speed_mps": round(speed_mps, 3),
        "speed_kmh": speed_kmh,
        "source": source,
        "quality": quality,
        "measured_at": measured_at,
    }
    if record.get("device_id") is not None:
        result["device_id"] = str(record["device_id"])
    return result


def build_throw_event(
    *,
    throw_index: int,
    timestamp: str,
    hit: dict[str, Any] | None,
    fusion: dict[str, Any],
    cameras: list[dict[str, Any]],
    event_id: str,
    session_id: str,
    dart: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Baut das Wurf-Objekt, das die FlightBull-App bekommt."""
    parse_iso_utc(timestamp)
    return {
        "schema_version": SCHEMA_VERSION,
        "event": "throw",
        "status": "ok" if hit is not None else "detection_failed",
        "event_id": event_id,
        "session_id": session_id,
        "throw_index": int(throw_index),
        "timestamp": timestamp,
        "hit": hit,
        "fusion": fusion,
        "cameras": cameras,
        "dart": dart,
    }


def read_jsonl(path: str | Path) -> list[dict[str, Any]]:
    events: list[dict[str, Any]] = []
    with Path(path).open("r", encoding="utf-8") as handle:
        for line_no, line in enumerate(handle, start=1):
            text = line.strip()
            if not text:
                continue
            try:
                item = json.loads(text)
            except json.JSONDecodeError as exc:
                raise ProtocolError(f"Zeile {line_no} in {path} ist kein gültiges JSON") from exc
            if not isinstance(item, dict):
                raise ProtocolError(f"Zeile {line_no} in {path} ist kein JSON-Objekt")
            events.append(item)
    return events


def write_jsonl(path: str | Path, events: Iterable[dict[str, Any]]) -> int:
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    count = 0
    with target.open("w", encoding="utf-8") as handle:
        for event in events:
            handle.write(json.dumps(event, ensure_ascii=False, separators=(",", ":")) + "\n")
            count += 1
    return count
