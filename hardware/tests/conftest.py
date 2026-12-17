from __future__ import annotations

import sys
from pathlib import Path

import pytest

# Projektwurzel importierbar machen, auch wenn pytest aus einem Unterordner läuft.
ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from flightbull_scoring.calibration import calibrate_session  # noqa: E402
from flightbull_scoring.evaluate import evaluate_throws  # noqa: E402
from flightbull_scoring.pipeline import process_synthetic  # noqa: E402
from flightbull_scoring.synthetic import generate_synthetic  # noqa: E402


@pytest.fixture(scope="session")
def synthetic_run(tmp_path_factory):
    """Erzeugt und verarbeitet die komplette synthetische Szene einmal pro Testsitzung."""
    base = tmp_path_factory.mktemp("flightbull_synthetic")
    synthetic_dir = base / "synthetic"
    results_dir = base / "results"
    generate_synthetic(synthetic_dir)
    calibration = calibrate_session(synthetic_dir)
    summary = process_synthetic(synthetic_dir, results_dir, annotated=False)
    evaluation = evaluate_throws(synthetic_dir / "truth.json", results_dir / "throws.jsonl")
    return {
        "root": synthetic_dir,
        "results": results_dir,
        "calibration": calibration,
        "summary": summary,
        "evaluation": evaluation,
        "throws_path": results_dir / "throws.jsonl",
    }
