#!/usr/bin/env python3
"""FlightBull Kamera-Scorer-Dienst (HTTP + SSE, Port 8765).

Startet als eigenständiger Offline-Dienst neben der App. Im Simulationsmodus
werden synthetische Würfe durch denselben Bildverarbeitungsweg geschickt wie
im Kameramodus mit drei USB-Webcams (120° versetzt).
"""
from __future__ import annotations

import argparse
import copy
import datetime
import json
import math
import os
import queue
import sys
import threading
import time
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

import cv2
import numpy as np

import board
import kalibrierung
import simulation

VERSION = "1.9"
DIENST = "flightbull-scorer"
STANDARD_PORT = 8765
MAX_BODY = 25 * 1024 * 1024


def iso_utc(ts: float | None = None) -> str:
    if ts is None:
        ts = time.time()
    return datetime.datetime.fromtimestamp(ts, datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.") + (
        "%03dZ" % int((ts % 1.0) * 1000)
    )


class DienstFehler(Exception):
    def __init__(self, text: str, status: int = 400):
        super().__init__(text)
        self.text = text
        self.status = status


class ScorerZustand:
    """Zustand des Scorer-Dienstes, sicher für parallele HTTP-/SSE-Zugriffe."""

    def __init__(self, simuliert: bool = True, kamera_indizes: list[int] | None = None):
        self.simuliert = bool(simuliert)
        self.kamera_indizes = list(kamera_indizes or [0, 1, 2])
        self.kameras = 3
        self.lock = threading.RLock()
        self.sse_clients: list[queue.Queue] = []
        self.kalibriert = False
        self.referenz = False
        self.homographien: list = []
        self.hintergruende: list = []
        self.reprojektionsfehler: float | None = None
        self.letzter_wurf: dict | None = None
        self.letzter_hinweis: dict | None = None
        self.anzahl_wuerfe = 0
        self.wurf_zaehler = 0
        self.hinweis_zaehler = 0
        self.test_index = 0
        self.messwerte_cache: dict | None = None
        if self.simuliert:
            self.kalibrieren()
            self.referenz_aufnehmen()

    # ---------- Kamera-Hilfen (nur Kameramodus) ----------

    def _kamera_frame(self, index: int):
        cap = cv2.VideoCapture(int(index))
        if not cap.isOpened():
            raise DienstFehler(
                "Kamera %d konnte nicht geöffnet werden. Bitte USB-Webcam und Kameranummer prüfen." % (int(index) + 1),
                503,
            )
        try:
            cap.set(cv2.CAP_PROP_FRAME_WIDTH, simulation.BILD_BREITE)
            cap.set(cv2.CAP_PROP_FRAME_HEIGHT, simulation.BILD_HOEHE)
            frame = None
            for _ in range(8):
                ok, bild = cap.read()
                if ok and bild is not None and getattr(bild, "size", 0) > 0:
                    frame = bild
            if frame is None:
                raise DienstFehler("Kamera %d liefert kein Bild." % (int(index) + 1), 503)
            if frame.ndim == 2:
                frame = cv2.cvtColor(frame, cv2.COLOR_GRAY2BGR)
            if frame.shape[1] != simulation.BILD_BREITE or frame.shape[0] != simulation.BILD_HOEHE:
                frame = cv2.resize(frame, (simulation.BILD_BREITE, simulation.BILD_HOEHE), interpolation=cv2.INTER_AREA)
            return frame
        finally:
            cap.release()

    def _kamera_bilder(self) -> list:
        if len(self.kamera_indizes) != 3:
            raise DienstFehler("Für den Kameramodus werden genau drei Kameras benötigt (--kameras 0,1,2).", 400)
        return [self._kamera_frame(idx) for idx in self.kamera_indizes]

    # ---------- Kalibrierung / Referenz ----------

    def kalibrieren(self, bilder=None) -> dict:
        try:
            if bilder is not None:
                homographien, fehler = kalibrierung.kalibrierung_aus_bildern(bilder)
            elif self.simuliert:
                homographien, fehler = simulation.kalibrierung_simulieren()
            else:
                homographien, fehler = kalibrierung.kalibrierung_aus_bildern(self._kamera_bilder())
        except kalibrierung.KalibrierFehler as exc:
            raise DienstFehler(str(exc), 422) from exc
        with self.lock:
            self.homographien = homographien
            self.reprojektionsfehler = float(fehler)
            self.kalibriert = True
        return {
            "kalibriert": True,
            "simuliert": self.simuliert,
            "kameras": self.kameras,
            "reprojektionsfehler_mm": round(float(fehler), 3),
            "hinweis": (
                "Synthetische Kalibrierung (Simulationsmodus)."
                if self.simuliert
                else "Kalibrierung aus den drei Kamerabildern berechnet."
            ),
        }

    def referenz_aufnehmen(self) -> dict:
        if self.simuliert:
            hintergruende = simulation.hintergruende_simulieren()
        else:
            hintergruende = self._kamera_bilder()
        with self.lock:
            self.hintergruende = hintergruende
            self.referenz = True
        return {
            "referenz": True,
            "simuliert": self.simuliert,
            "hinweis": "Synthetische Referenz (leere Scheibe)." if self.simuliert else "Leere Referenz aufgenommen.",
        }

    # ---------- Würfe ----------

    def _naechste_testposition(self, fall: str | None, x_mm, y_mm) -> tuple[float, float]:
        if x_mm is not None and y_mm is not None:
            try:
                return float(x_mm), float(y_mm)
            except (TypeError, ValueError) as exc:
                raise DienstFehler("x_mm und y_mm müssen Zahlen sein.", 400) from exc
        if (fall or "").lower() in ("miss", "daneben"):
            misses = [(0.0, 195.0), (195.0, 0.0), (0.0, -195.0), (-195.0, 0.0),
                      (142.0, 142.0), (-142.0, 142.0), (142.0, -142.0), (-142.0, -142.0)]
            pos = misses[self.test_index % len(misses)]
            self.test_index += 1
            return pos
        presets = [(20, "triple"), (20, "single"), (19, "triple"), (16, "double"),
                   (25, "innen"), (20, "double"), (5, "single"), (25, "aussen"),
                   (1, "double"), (3, "single")]
        nummer, ring = presets[self.test_index % len(presets)]
        self.test_index += 1
        return board.punkt_fuer(nummer, ring)

    def _wurf_bauen(self, segment: str, nummer: int, punkte: int, ring: str, koordinaten: dict,
                    quelle: str, synthetisch: bool, konfidenz: float, kameras: int) -> dict:
        ts = time.time()
        with self.lock:
            self.wurf_zaehler += 1
            wid = "w-%06d" % self.wurf_zaehler
            self.anzahl_wuerfe += 1
        return {
            "id": wid,
            "zeit": iso_utc(ts),
            "timestamp": ts,
            "segment": segment,
            "nummer": int(nummer),
            "punkte": int(punkte),
            "ring": ring,
            "koordinaten": koordinaten,
            "erkannt": True,
            "quelle": quelle,
            "synthetisch": bool(synthetisch),
            "konfidenz": round(float(max(0.0, min(1.0, konfidenz))), 3),
            "kameras": int(kameras),
        }

    def _hinweis_erstellen(self) -> dict:
        ts = time.time()
        with self.lock:
            self.hinweis_zaehler += 1
            hid = "h-%06d" % self.hinweis_zaehler
        return {
            "typ": "nicht_erkannt",
            "text": "Wurf nicht erkannt – bitte manuell eintragen.",
            "id": hid,
            "zeit": iso_utc(ts),
            "timestamp": ts,
        }

    def _wurf_merken_und_senden(self, wurf: dict) -> None:
        with self.lock:
            self.letzter_wurf = copy.deepcopy(wurf)
        self.broadcast("wurf", wurf)

    def _hinweis_senden(self, hinweis: dict) -> None:
        with self.lock:
            self.letzter_hinweis = copy.deepcopy(hinweis)
        self.broadcast("nicht_erkannt", hinweis)

    def testwurf(self, fall: str | None = None, x_mm=None, y_mm=None) -> dict:
        with self.lock:
            if not self.kalibriert or not self.referenz:
                raise DienstFehler("Bitte zuerst Kalibrierung und leere Referenz aufnehmen.", 409)
            if (fall or "").lower() in ("nicht_erkannt", "nicht erkannt", "unbekannt"):
                self.test_index += 1
                hinweis = self._hinweis_erstellen()
                self._hinweis_senden(hinweis)
                return {"ereignis": "nicht_erkannt", "hinweis": hinweis}
            x, y = self._naechste_testposition(fall, x_mm, y_mm)
            if self.simuliert:
                rng = np.random.default_rng(100000 + self.test_index)
                self.test_index += 1
                # Aktuelle Referenz/Homographien aus dem Zustand verwenden.
                bilder = [
                    simulation.wurf_bild(self.hintergruende[i], simulation.KAMERA_WINKEL[i], x, y, rng)
                    for i in range(3)
                ]
                ergebnis = simulation.erkennen(bilder, self.hintergruende, self.homographien)
            else:
                self.test_index += 1
                bilder = self._kamera_bilder()
                ergebnis = simulation.erkennen(bilder, self.hintergruende, self.homographien)
            if ergebnis is None:
                hinweis = self._hinweis_erstellen()
                self._hinweis_senden(hinweis)
                return {"ereignis": "nicht_erkannt", "hinweis": hinweis}
            w = ergebnis["wurf"]
            wurf = self._wurf_bauen(
                w["segment"], w["nummer"], w["punkte"], w["ring"], w["koordinaten"],
                "simulation" if self.simuliert else "kamera",
                self.simuliert, ergebnis.get("konfidenz", 0.9), ergebnis.get("kameras", 3),
            )
            self._wurf_merken_und_senden(wurf)
            return {"ereignis": "wurf", "wurf": wurf}

    def externer_wurf(self, obj) -> dict:
        if not isinstance(obj, dict):
            raise DienstFehler("Wurf muss als JSON-Objekt gesendet werden.", 400)
        seg_map = {"single": "Single", "double": "Double", "triple": "Triple", "bull": "Bull", "miss": "Miss"}
        segment = seg_map.get(str(obj.get("segment", "")).strip().lower())
        if not segment:
            raise DienstFehler("Ungültiges Segment. Erlaubt: Single, Double, Triple, Bull, Miss.", 400)
        try:
            nummer = int(obj.get("nummer", 25 if segment == "Bull" else (0 if segment == "Miss" else 0)))
        except (TypeError, ValueError) as exc:
            raise DienstFehler("nummer muss eine ganze Zahl sein.", 400) from exc
        ring = str(obj.get("ring") or "").strip().lower()
        if segment == "Miss":
            nummer = 0
            ring = "miss"
            punkte = 0
        elif segment == "Bull":
            nummer = 25
            if ring not in ("aussen", "innen"):
                try:
                    ring = "innen" if int(obj.get("punkte", 25)) >= 50 else "aussen"
                except (TypeError, ValueError):
                    ring = "aussen"
            punkte = 50 if ring == "innen" else 25
        else:
            if nummer < 1 or nummer > 20:
                raise DienstFehler("nummer muss bei Single/Double/Triple zwischen 1 und 20 liegen.", 400)
            if ring not in ("single", "double", "triple"):
                ring = segment.lower()
            punkte = nummer * (1 if segment == "Single" else (2 if segment == "Double" else 3))
        koord = obj.get("koordinaten") if isinstance(obj.get("koordinaten"), dict) else {}
        try:
            x_mm = float(koord.get("x_mm", 0.0))
            y_mm = float(koord.get("y_mm", 0.0))
        except (TypeError, ValueError) as exc:
            raise DienstFehler("koordinaten.x_mm und koordinaten.y_mm müssen Zahlen sein.", 400) from exc
        if not (math.isfinite(x_mm) and math.isfinite(y_mm)):
            raise DienstFehler("koordinaten müssen endliche Zahlen enthalten.", 400)
        norm = board._koordinaten(x_mm, y_mm)
        koordinaten = {
            "x_mm": norm["x_mm"],
            "y_mm": norm["y_mm"],
            "x_norm": round(float(koord.get("x_norm", norm["x_norm"])), 5),
            "y_norm": round(float(koord.get("y_norm", norm["y_norm"])), 5),
        }
        try:
            konfidenz = float(obj.get("konfidenz", 1.0))
        except (TypeError, ValueError):
            konfidenz = 1.0
        try:
            kameras = int(obj.get("kameras", self.kameras))
        except (TypeError, ValueError):
            kameras = self.kameras
        quelle = str(obj.get("quelle") or "extern")[:32]
        synthetisch = bool(obj.get("synthetisch", False))
        ts = obj.get("timestamp")
        if not isinstance(ts, (int, float)) or not math.isfinite(float(ts)):
            ts = time.time()
        ts = float(ts)
        provided_id = str(obj.get("id") or "").strip()
        provided_zeit = str(obj.get("zeit") or "").strip()
        with self.lock:
            if provided_id:
                wid = provided_id[:64]
            else:
                self.wurf_zaehler += 1
                wid = "w-%06d" % self.wurf_zaehler
            self.anzahl_wuerfe += 1
        wurf = {
            "id": wid,
            "zeit": provided_zeit or iso_utc(ts),
            "timestamp": ts,
            "segment": segment,
            "nummer": nummer,
            "punkte": punkte,
            "ring": ring,
            "koordinaten": koordinaten,
            "erkannt": True,
            "quelle": quelle,
            "synthetisch": synthetisch,
            "konfidenz": round(max(0.0, min(1.0, konfidenz)), 3),
            "kameras": kameras,
        }
        self._wurf_merken_und_senden(wurf)
        return wurf

    # ---------- SSE ----------

    def sse_registrieren(self) -> queue.Queue:
        q: queue.Queue = queue.Queue(maxsize=128)
        with self.lock:
            self.sse_clients.append(q)
        return q

    def sse_abmelden(self, q: queue.Queue) -> None:
        with self.lock:
            if q in self.sse_clients:
                self.sse_clients.remove(q)

    def sse_beenden(self) -> None:
        with self.lock:
            clients = list(self.sse_clients)
            self.sse_clients.clear()
        for q in clients:
            try:
                q.put_nowait(None)
            except queue.Full:
                try:
                    q.get_nowait()
                    q.put_nowait(None)
                except Exception:
                    pass

    def broadcast(self, event: str, daten: dict) -> None:
        text = "event: %s\ndata: %s\n\n" % (event, json.dumps(daten, ensure_ascii=False))
        with self.lock:
            clients = list(self.sse_clients)
        for q in clients:
            try:
                q.put_nowait(text)
            except queue.Full:
                try:
                    q.get_nowait()
                except queue.Empty:
                    pass
                try:
                    q.put_nowait(text)
                except queue.Full:
                    pass

    # ---------- Status / Vorschau / Messwerte ----------

    def status(self) -> dict:
        with self.lock:
            return {
                "ok": True,
                "dienst": DIENST,
                "version": VERSION,
                "simuliert": self.simuliert,
                "kalibriert": self.kalibriert,
                "referenz": self.referenz,
                "kameras": self.kameras,
                "letzter_wurf": copy.deepcopy(self.letzter_wurf),
                "anzahl_wuerfe": self.anzahl_wuerfe,
                "letzter_hinweis": copy.deepcopy(self.letzter_hinweis),
                "sse_clients": len(self.sse_clients),
                "reprojektionsfehler_mm": self.reprojektionsfehler,
            }

    def letzter(self) -> dict:
        with self.lock:
            return {"ok": True, "wurf": copy.deepcopy(self.letzter_wurf)}

    def vorschau(self, kamera_index: int = 1) -> bytes:
        if self.simuliert:
            with self.lock:
                letzter = copy.deepcopy(self.letzter_wurf)
            return simulation.vorschau_jpeg(kamera_index, letzter)
        try:
            frame = self._kamera_frame(self.kamera_indizes[max(0, min(2, int(kamera_index)))])
            ok, puffer = cv2.imencode(".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), 85])
            if ok:
                return puffer.tobytes()
        except Exception:
            pass
        return simulation.platzhalter_jpeg("Kamera nicht verfügbar")

    def messwerte(self, neu: bool = False) -> dict:
        with self.lock:
            if self.messwerte_cache is not None and not neu:
                return copy.deepcopy(self.messwerte_cache)
        daten = simulation.messwerte_berechnen()
        with self.lock:
            self.messwerte_cache = daten
        return copy.deepcopy(daten)


class ScorerHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "FlightBullScorer/" + VERSION

    @property
    def zustand(self) -> ScorerZustand:
        return self.server.zustand  # type: ignore[attr-defined]

    def log_message(self, format, *args):  # noqa: A002
        if os.environ.get("FLIGHTBULL_SCORER_LOG") == "1":
            sys.stderr.write("%s - %s\n" % (self.address_string(), format % args))

    def _cors(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept")

    def _json(self, status: int, obj: dict) -> None:
        daten = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(daten)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self._cors()
        self.end_headers()
        self.wfile.write(daten)
        self.close_connection = True

    def _bytes(self, status: int, daten: bytes, content_type: str, extra: dict | None = None) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(daten)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self._cors()
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(daten)
        self.close_connection = True

    def do_OPTIONS(self):  # noqa: N802
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.send_header("Connection", "close")
        self._cors()
        self.end_headers()
        self.close_connection = True

    def _body_lesen(self) -> dict:
        laenge_text = self.headers.get("Content-Length")
        if not laenge_text:
            return {}
        try:
            laenge = int(laenge_text)
        except ValueError as exc:
            raise DienstFehler("Ungültige Content-Length.", 400) from exc
        if laenge < 0 or laenge > MAX_BODY:
            raise DienstFehler("Anfrage ist zu groß.", 413)
        roh = self.rfile.read(laenge) if laenge else b""
        if not roh:
            return {}
        try:
            daten = json.loads(roh.decode("utf-8"))
        except Exception as exc:
            raise DienstFehler("Ungültiges JSON im Anfrage-Body.", 400) from exc
        if not isinstance(daten, dict):
            raise DienstFehler("Der Anfrage-Body muss ein JSON-Objekt sein.", 400)
        return daten

    def _sse_stream(self):
        z = self.zustand
        q = z.sse_registrieren()
        try:
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-cache, no-store, no-transform")
            self.send_header("X-Accel-Buffering", "no")
            self.send_header("Connection", "close")
            self._cors()
            self.end_headers()
            status_text = json.dumps(z.status(), ensure_ascii=False)
            self.wfile.write(("event: status\ndata: %s\n\n" % status_text).encode("utf-8"))
            self.wfile.flush()
            self.close_connection = True
            while True:
                try:
                    text = q.get(timeout=5.0)
                except queue.Empty:
                    self.wfile.write(b": ping\n\n")
                    self.wfile.flush()
                    continue
                if text is None:
                    break
                self.wfile.write(text.encode("utf-8"))
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError, ValueError):
            pass
        finally:
            z.sse_abmelden(q)
            self.close_connection = True

    def do_GET(self):  # noqa: N802
        teile = urlsplit(self.path)
        pfad = teile.path
        query = parse_qs(teile.query)
        try:
            if pfad in ("/", "/api/status"):
                self._json(200, self.zustand.status())
                return
            if pfad == "/api/stream":
                self._sse_stream()
                return
            if pfad == "/api/letzter":
                self._json(200, self.zustand.letzter())
                return
            if pfad == "/api/vorschau":
                try:
                    kamera = int((query.get("kamera") or ["1"])[0])
                except ValueError:
                    kamera = 1
                daten = self.zustand.vorschau(kamera)
                self._bytes(200, daten, "image/jpeg")
                return
            if pfad == "/api/messwerte":
                neu = (query.get("neu") or ["0"])[0] in ("1", "true", "ja")
                self._json(200, self.zustand.messwerte(neu=neu))
                return
            if pfad == "/api/kalibrierblatt":
                fmt = (query.get("format") or ["svg"])[0].lower()
                if fmt == "png":
                    self._bytes(200, kalibrierung.kalibrierblatt_png(), "image/png",
                                {"Content-Disposition": 'inline; filename="flightbull-kalibrierblatt.png"'})
                else:
                    daten = kalibrierung.kalibrierblatt_svg().encode("utf-8")
                    self._bytes(200, daten, "image/svg+xml; charset=utf-8",
                                {"Content-Disposition": 'inline; filename="flightbull-kalibrierblatt.svg"'})
                return
            self._json(404, {"ok": False, "fehler": "Unbekannter Endpunkt."})
        except DienstFehler as exc:
            self._json(exc.status, {"ok": False, "fehler": exc.text})
        except Exception:
            traceback.print_exc()
            self._json(500, {"ok": False, "fehler": "Interner Fehler im Scorer-Dienst."})

    def do_POST(self):  # noqa: N802
        pfad = urlsplit(self.path).path
        try:
            body = self._body_lesen()
            if pfad == "/api/kalibrieren":
                bilder = body.get("bilder")
                if bilder is not None and not isinstance(bilder, list):
                    raise DienstFehler("bilder muss eine Liste mit drei Bildern sein.", 400)
                ergebnis = self.zustand.kalibrieren(bilder)
                self._json(200, {"ok": True, **ergebnis})
                return
            if pfad == "/api/referenz":
                ergebnis = self.zustand.referenz_aufnehmen()
                self._json(200, {"ok": True, **ergebnis})
                return
            if pfad == "/api/testwurf":
                ergebnis = self.zustand.testwurf(
                    fall=body.get("fall"),
                    x_mm=body.get("x_mm"),
                    y_mm=body.get("y_mm"),
                )
                self._json(200, {"ok": True, **ergebnis})
                return
            if pfad == "/api/wurf":
                wurf = self.zustand.externer_wurf(body)
                self._json(201, {"ok": True, "wurf": wurf})
                return
            self._json(404, {"ok": False, "fehler": "Unbekannter Endpunkt."})
        except DienstFehler as exc:
            self._json(exc.status, {"ok": False, "fehler": exc.text})
        except kalibrierung.KalibrierFehler as exc:
            self._json(422, {"ok": False, "fehler": str(exc)})
        except Exception:
            traceback.print_exc()
            self._json(500, {"ok": False, "fehler": "Interner Fehler im Scorer-Dienst."})


def server_bauen(host: str, port: int, zustand: ScorerZustand) -> ThreadingHTTPServer:
    httpd = ThreadingHTTPServer((host, port), ScorerHandler)
    httpd.daemon_threads = True
    httpd.allow_reuse_address = True
    httpd.zustand = zustand  # type: ignore[attr-defined]
    return httpd


def server_beenden(httpd: ThreadingHTTPServer, zustand: ScorerZustand) -> None:
    zustand.sse_beenden()
    try:
        httpd.shutdown()
    except Exception:
        pass
    try:
        httpd.server_close()
    except Exception:
        pass


def _bericht_text(m: dict) -> str:
    p = m["positionsfehler_mm"]
    return (
        "FlightBull Scorer %s – SYNTHETISCHE Messwerte (keine echten Kameras)\n"
        "Würfe gesamt: %s\n"
        "Korrekt erkannt: %s (%.1f %%)\n"
        "Nicht erkannt: %s\n"
        "Positionsfehler: Mittel %.2f mm · Median %.2f mm · Max %.2f mm\n"
        "Reprojektionsfehler Kalibrierung: %.2f mm\n"
        "Dauer: %.2f s\n"
        % (
            VERSION, m.get("anzahl"), m.get("korrekt"), m.get("quote_prozent", 0.0),
            m.get("nicht_erkannt", 0), p.get("mittel") or 0.0, p.get("median") or 0.0,
            p.get("max") or 0.0, m.get("reprojektionsfehler_mm") or 0.0, m.get("dauer_s") or 0.0,
        )
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="FlightBull Kamera-Scorer-Dienst")
    parser.add_argument("--host", default="0.0.0.0", help="Bind-Adresse (Standard 0.0.0.0)")
    parser.add_argument("--port", type=int, default=STANDARD_PORT, help="Port (Standard 8765)")
    parser.add_argument("--sim", action="store_true", help="Simulationsmodus mit synthetischen Würfen")
    parser.add_argument("--kameras", default="", help="Kameramodus: drei Kameraindizes, z. B. 0,1,2")
    parser.add_argument("--selftest", action="store_true", help="synthetische Messung ausführen und beenden")
    parser.add_argument("--kalibrierblatt", default="", help="Kalibrierblatt als .svg oder .png speichern")
    args = parser.parse_args(argv)

    if args.kalibrierblatt:
        ziel = kalibrierung.kalibrierblatt_speichern(args.kalibrierblatt)
        print("Kalibrierblatt gespeichert: %s" % ziel)
        return 0
    if args.selftest:
        m = simulation.messwerte_berechnen()
        print(_bericht_text(m))
        print(json.dumps(m, ensure_ascii=False, indent=2))
        return 0

    kamera_indizes: list[int] = []
    if args.kameras:
        try:
            kamera_indizes = [int(x.strip()) for x in args.kameras.split(",") if x.strip() != ""]
        except ValueError:
            parser.error("--kameras erwartet drei ganze Zahlen, z. B. 0,1,2")
        if len(kamera_indizes) != 3:
            parser.error("--kameras erwartet genau drei Kameraindizes, z. B. 0,1,2")
    simuliert = bool(args.sim or not kamera_indizes)
    zustand = ScorerZustand(simuliert=simuliert, kamera_indizes=kamera_indizes or [0, 1, 2])
    httpd = server_bauen(args.host, args.port, zustand)
    port = httpd.server_address[1]
    if simuliert:
        print("FlightBull Scorer %s – SIMULATION (synthetische Würfe, keine echten Kameras)" % VERSION)
    else:
        print("FlightBull Scorer %s – KAMERAMODUS mit Kameras %s" % (VERSION, ",".join(str(k) for k in kamera_indizes)))
    print("HTTP/SSE: http://%s:%d/  (Status: /api/status, Stream: /api/stream)" % (args.host, port))
    print("Beenden mit Strg+C")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nScorer wird beendet.")
    finally:
        server_beenden(httpd, zustand)
    return 0


if __name__ == "__main__":
    sys.exit(main())
