"""Kommandozeile für FlightBull Scoring."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from .calibration import CalibrationError, calibrate_session
from .evaluate import evaluate_throws
from .pipeline import load_speed_file, process_synthetic
from .protocol import ProtocolError
from .synthetic import generate_synthetic


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m flightbull_scoring",
        description="FlightBull Hardware: synthetisches Kamera-Scoring und App-Schnittstelle.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_gen = sub.add_parser("generate", help="Synthetische Testvideos und Kalibrierbilder erzeugen")
    p_gen.add_argument("--out", default="data/synthetic", help="Zielordner (Standard: data/synthetic)")
    p_gen.add_argument("--seed", type=int, default=20261216, help="Zufallssamen für reproduzierbare Bilder")

    p_cal = sub.add_parser("calibrate", help="Marker in den Kalibrierbildern erkennen und Homografien speichern")
    p_cal.add_argument("--synthetic", default="data/synthetic", help="Ordner mit manifest.json und calibration/")
    p_cal.add_argument("--debug", action="store_true", help="Gefundene Marker zusätzlich ausgeben")

    p_proc = sub.add_parser("process", help="Alle Testwürfe auswerten und throws.jsonl schreiben")
    p_proc.add_argument("--synthetic", default="data/synthetic", help="Ordner mit manifest.json und calibration.json")
    p_proc.add_argument("--out", default="data/results", help="Zielordner für throws.jsonl und annotated/")
    p_proc.add_argument("--speed-file", default=None, help="Optionale JSONL mit Geschwindigkeiten je throw_index")
    p_proc.add_argument("--no-annotated", action="store_true", help="Keine Kontrollbilder schreiben")

    p_eval = sub.add_parser("evaluate", help="Erkannte Felder mit truth.json vergleichen")
    p_eval.add_argument("--truth", default="data/synthetic/truth.json", help="Sollwerte (nur für Tests)")
    p_eval.add_argument("--throws", default="data/results/throws.jsonl", help="Erkannte Würfe")
    p_eval.add_argument("--out", default=None, help="Ergebnis zusätzlich als JSON-Datei speichern")

    p_serve = sub.add_parser("serve", help="HTTP/SSE-Brücke für die FlightBull-App starten")
    p_serve.add_argument("--throws", default="data/results/throws.jsonl", help="JSONL-Datei mit Würfen")
    p_serve.add_argument("--host", default="127.0.0.1", help="Adresse (Standard: 127.0.0.1)")
    p_serve.add_argument("--port", type=int, default=8765, help="Port (Standard: 8765)")
    p_serve.add_argument("--speed-window", type=float, default=3.0, help="Zeitfenster für Wurf/Speed-Zuordnung in Sekunden")
    return parser


def _calibrate(args: argparse.Namespace) -> int:
    try:
        result = calibrate_session(args.synthetic, debug=args.debug)
    except (CalibrationError, FileNotFoundError) as exc:
        print(f"Fehler bei der Kalibrierung: {exc}", file=sys.stderr)
        return 2
    print(f"Kalibrierung gespeichert: {Path(args.synthetic) / 'calibration.json'}")
    for camera_id, cam in result["cameras"].items():
        print(f"  {camera_id}: {cam['tags_found']}/4 Marker, Gegenprobe-Fehler {cam['reprojection_rmse_px']:.3f} px")
    return 0


def _process(args: argparse.Namespace) -> int:
    try:
        speed_records = load_speed_file(args.speed_file) if args.speed_file else None
        summary = process_synthetic(
            args.synthetic,
            args.out,
            annotated=not args.no_annotated,
            speed_records=speed_records,
        )
    except (FileNotFoundError, ProtocolError, RuntimeError, json.JSONDecodeError) as exc:
        print(f"Fehler bei der Verarbeitung: {exc}", file=sys.stderr)
        return 2
    print(f"Würfe geschrieben: {summary['throws_file']} ({summary['throws']} Würfe, {summary['ok']} erkannt, {summary['detection_failed']} fehlgeschlagen)")
    if summary["annotated_dir"]:
        print(f"Kontrollbilder: {summary['annotated_dir']}")
    return 0


def _evaluate(args: argparse.Namespace) -> int:
    try:
        result = evaluate_throws(args.truth, args.throws)
    except (FileNotFoundError, ProtocolError, json.JSONDecodeError) as exc:
        print(f"Fehler beim Vergleich: {exc}", file=sys.stderr)
        return 2
    print(f"{'Wurf':>4}  {'Soll':<5}  {'Ist':<5}  {'Status':<9}  {'Fehler mm':>9}  {'Streuung mm':>11}")
    for row in result["rows"]:
        error = "-" if row["position_error_mm"] is None else f"{row['position_error_mm']:.3f}"
        spread = "-" if row["spread_mm"] is None else f"{row['spread_mm']:.3f}"
        mark = "OK" if row["match"] else "FALSCH"
        print(f"{row['throw_index']:>4}  {row['expected']:<5}  {str(row['actual'] or '-'):<5}  {mark:<9}  {error:>9}  {spread:>11}")
    print(
        f"Ergebnis: {result['correct']}/{result['total']} richtig ({result['accuracy_percent']:.1f} %), "
        f"Positionsfehler Mittel {result['mean_position_error_mm']} mm, Maximum {result['max_position_error_mm']} mm"
    )
    if args.out:
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Bericht gespeichert: {args.out}")
    return 0 if result["all_correct"] else 1


def main(argv: list[str] | None = None) -> int:
    parser = _build_parser()
    args = parser.parse_args(argv)
    if args.command == "generate":
        summary = generate_synthetic(args.out, seed=args.seed)
        print(f"Synthetische Daten erzeugt: {summary['out_dir']} ({summary['throws']} Würfe, {summary['cameras']} Kameras, {summary['fps']} fps)")
        print("  Kalibrierblatt zum Drucken: calibration/target_print_A4.svg (100 % / tatsächliche Größe)")
        return 0
    if args.command == "calibrate":
        return _calibrate(args)
    if args.command == "process":
        return _process(args)
    if args.command == "evaluate":
        return _evaluate(args)
    if args.command == "serve":
        from .server import run_server

        run_server(args.throws, host=args.host, port=args.port, speed_window=args.speed_window)
        return 0
    parser.error("Unbekannter Befehl")
    return 2
