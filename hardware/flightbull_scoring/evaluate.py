"""Vergleich der erkannten Würfe mit bekannten Sollwerten (nur für Tests)."""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

from .protocol import read_jsonl


def evaluate_throws(truth_path: str | Path, throws_path: str | Path) -> dict[str, Any]:
    truth = json.loads(Path(truth_path).read_text(encoding="utf-8"))
    events = read_jsonl(throws_path)
    by_index = {int(event.get("throw_index", -1)): event for event in events}

    rows: list[dict[str, Any]] = []
    correct = 0
    errors_mm: list[float] = []
    for expected in truth.get("throws", []):
        index = int(expected["throw_index"])
        event = by_index.get(index)
        actual_hit = (event or {}).get("hit") or {}
        status = (event or {}).get("status")
        call_ok = bool(event and status == "ok" and actual_hit.get("call") == expected["call"])
        score_ok = bool(event and status == "ok" and actual_hit.get("score") == expected["score"])
        ring_ok = bool(event and status == "ok" and actual_hit.get("ring") == expected["ring"])
        match = call_ok and score_ok and ring_ok
        error_mm: float | None = None
        if event is not None and event.get("status") == "ok" and actual_hit.get("x_mm") is not None:
            error_mm = math.hypot(
                float(actual_hit["x_mm"]) - float(expected["x_mm"]),
                float(actual_hit["y_mm"]) - float(expected["y_mm"]),
            )
            errors_mm.append(error_mm)
        if match:
            correct += 1
        rows.append(
            {
                "throw_index": index,
                "expected": expected["call"],
                "actual": actual_hit.get("call"),
                "status": status,
                "match": match,
                "position_error_mm": round(error_mm, 3) if error_mm is not None else None,
                "spread_mm": ((event or {}).get("fusion") or {}).get("spread_mm"),
                "confidence": ((event or {}).get("fusion") or {}).get("confidence"),
            }
        )

    total = len(rows)
    accuracy = (correct / total) if total else 0.0
    return {
        "total": total,
        "correct": correct,
        "wrong": total - correct,
        "accuracy_percent": round(accuracy * 100.0, 1),
        "mean_position_error_mm": round(sum(errors_mm) / len(errors_mm), 3) if errors_mm else None,
        "max_position_error_mm": round(max(errors_mm), 3) if errors_mm else None,
        "all_correct": total > 0 and correct == total,
        "rows": rows,
    }
