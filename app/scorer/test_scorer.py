#!/usr/bin/env python3
"""Tests für den FlightBull Kamera-Scorer-Dienst (ohne echte Kameras)."""
from __future__ import annotations

import json
import math
import queue
import sys
import threading
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path

HIER = Path(__file__).resolve().parent
if str(HIER) not in sys.path:
    sys.path.insert(0, str(HIER))

import numpy as np

import board
import dienst
import kalibrierung
import simulation


class BoardTests(unittest.TestCase):
    def test_alle_zahlen_single_double_triple(self):
        for n in board.REIHENFOLGE:
            for ring, seg, faktor, r in (("single", "Single", 1, 50.0), ("double", "Double", 2, 166.0), ("triple", "Triple", 3, 103.0)):
                x, y = board.punkt_fuer(n, ring, r)
                w = board.punkt_zu_wurf(x, y)
                self.assertEqual(w["segment"], seg, (n, ring, w))
                self.assertEqual(w["nummer"], n)
                self.assertEqual(w["punkte"], n * faktor)
                self.assertEqual(w["ring"], ring)
                self.assertAlmostEqual(w["koordinaten"]["x_mm"], x, places=2)

    def test_20_oben_und_reihenfolge_im_uhrzeigersinn(self):
        w = board.punkt_zu_wurf(0.0, -50.0)
        self.assertEqual((w["segment"], w["nummer"]), ("Single", 20))
        # Rechts von oben (im Uhrzeigersinn) kommt die 1.
        x, y = board.punkt_fuer(1, "single", 50.0)
        self.assertGreater(x, 0)
        self.assertLess(y, 0)
        self.assertEqual(board.punkt_zu_wurf(x, y)["nummer"], 1)
        # Gegen den Uhrzeigersinn links von oben kommt die 5.
        x5, y5 = board.punkt_fuer(5, "single", 50.0)
        self.assertLess(x5, 0)
        self.assertEqual(board.punkt_zu_wurf(x5, y5)["nummer"], 5)

    def test_bull(self):
        w = board.punkt_zu_wurf(0.0, 0.0)
        self.assertEqual((w["segment"], w["nummer"], w["punkte"], w["ring"]), ("Bull", 25, 50, "innen"))
        w = board.punkt_zu_wurf(0.0, 10.0)
        self.assertEqual((w["segment"], w["nummer"], w["punkte"], w["ring"]), ("Bull", 25, 25, "aussen"))
        w = board.punkt_zu_wurf(0.0, 15.9)
        self.assertEqual((w["segment"], w["nummer"], w["punkte"], w["ring"]), ("Bull", 25, 25, "aussen"))

    def test_miss_ausserhalb(self):
        w = board.punkt_zu_wurf(0.0, 170.01)
        self.assertEqual((w["segment"], w["nummer"], w["punkte"], w["ring"]), ("Miss", 0, 0, "miss"))
        self.assertEqual(board.punkt_zu_wurf(0.0, 170.0)["segment"], "Double")

    def test_ringgrenzen(self):
        self.assertEqual(board.punkt_zu_wurf(0.0, 16.01)["segment"], "Single")
        self.assertEqual(board.punkt_zu_wurf(0.0, 98.99)["segment"], "Single")
        self.assertEqual(board.punkt_zu_wurf(0.0, 99.0)["segment"], "Triple")
        self.assertEqual(board.punkt_zu_wurf(0.0, 107.0)["segment"], "Triple")
        self.assertEqual(board.punkt_zu_wurf(0.0, 107.01)["segment"], "Single")
        self.assertEqual(board.punkt_zu_wurf(0.0, 161.99)["segment"], "Single")
        self.assertEqual(board.punkt_zu_wurf(0.0, 162.0)["segment"], "Double")
        self.assertEqual(board.punkt_zu_wurf(6.35, 0.0)["ring"], "innen")
        self.assertEqual(board.punkt_zu_wurf(6.36, 0.0)["ring"], "aussen")


class KalibrierungTests(unittest.TestCase):
    def test_kalibrierblatt_svg_und_png(self):
        svg = kalibrierung.kalibrierblatt_svg()
        self.assertIn("<svg", svg)
        self.assertEqual(svg.count('fill="#000000"/>'), 4)
        self.assertIn("KALIBRIERBLATT", svg)
        png = kalibrierung.kalibrierblatt_png()
        self.assertTrue(png.startswith(b"\x89PNG"))
        marker = kalibrierung.marker_erkennen(png)
        self.assertEqual(marker.shape, (4, 2))
        self.assertLess(marker[0][1], marker[2][1])
        self.assertLess(marker[0][0], marker[1][0])

    def test_kalibrierbilder_und_homographie(self):
        bilder = [simulation.kalibrierbild_simulieren(w) for w in simulation.KAMERA_WINKEL]
        homographien, fehler = kalibrierung.kalibrierung_aus_bildern(bilder)
        self.assertEqual(len(homographien), 3)
        self.assertLess(fehler, 0.5)
        for i, H in enumerate(homographien):
            marker = kalibrierung.marker_erkennen(bilder[i]).reshape(4, 2)
            for j, (mx, my) in enumerate(kalibrierung.MARKER_BOARD_MM):
                v = H.dot([float(marker[j][0]), float(marker[j][1]), 1.0])
                bx, by = v[0] / v[2], v[1] / v[2]
                self.assertAlmostEqual(bx, float(mx), delta=0.05)
                self.assertAlmostEqual(by, float(my), delta=0.05)

    def test_ungueltiges_bild(self):
        with self.assertRaises(kalibrierung.KalibrierFehler):
            kalibrierung.marker_erkennen("kein-bild")
        with self.assertRaises(kalibrierung.KalibrierFehler):
            kalibrierung.kalibrierung_aus_bildern(["x"])


class SimulationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.hintergruende = simulation.hintergruende_simulieren()
        cls.homographien, cls.kalibrierfehler = simulation.kalibrierung_simulieren()

    def test_leere_bilder_ergeben_nicht_erkannt(self):
        self.assertIsNone(simulation.erkennen(self.hintergruende, self.hintergruende, self.homographien))

    def test_synthetischer_treffer_wird_erkannt(self):
        rng = np.random.default_rng(7)
        bilder = [simulation.wurf_bild(self.hintergruende[i], simulation.KAMERA_WINKEL[i], 0.0, -103.0, rng) for i in range(3)]
        ergebnis = simulation.erkennen(bilder, self.hintergruende, self.homographien)
        self.assertIsNotNone(ergebnis)
        self.assertEqual(ergebnis["wurf"]["segment"], "Triple")
        self.assertEqual(ergebnis["wurf"]["nummer"], 20)
        self.assertEqual(ergebnis["kameras"], 3)
        self.assertLess(math.hypot(ergebnis["x_mm"], ergebnis["y_mm"] + 103.0), 5.0)

    def test_messwerte_synthetisch(self):
        m = simulation.messwerte_berechnen()
        self.assertTrue(m["synthetisch"])
        self.assertEqual(m["hinweis"], "Synthetische Messwerte – keine echten Kameras.")
        self.assertGreaterEqual(m["anzahl"], 60)
        self.assertEqual(m["anzahl"], 60)
        self.assertGreaterEqual(m["quote_prozent"], 95.0)
        self.assertEqual(m["korrekt"] + m["nicht_erkannt"], m["anzahl"])
        self.assertLess(m["positionsfehler_mm"]["mittel"], 5.0)
        self.assertLess(m["positionsfehler_mm"]["max"], 15.0)
        self.assertLess(m["reprojektionsfehler_mm"], 1.0)
        for seg in ("Single", "Double", "Triple", "Bull", "Miss"):
            self.assertIn(seg, m["nach_segment"])
            self.assertGreater(m["nach_segment"][seg]["gesamt"], 0)

    def test_vorschau_und_platzhalter_sind_jpeg(self):
        self.assertTrue(simulation.vorschau_jpeg().startswith(b"\xff\xd8"))
        self.assertTrue(simulation.platzhalter_jpeg("Test").startswith(b"\xff\xd8"))


def _http(url: str, methode: str = "GET", daten: dict | None = None, timeout: float = 60.0):
    body = None
    headers = {"Accept": "application/json"}
    if daten is not None:
        body = json.dumps(daten).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=body, headers=headers, method=methode)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            roh = resp.read()
            typ = resp.headers.get("Content-Type", "")
            if "json" in typ:
                return resp.status, json.loads(roh.decode("utf-8")), dict(resp.headers)
            return resp.status, roh, dict(resp.headers)
    except urllib.error.HTTPError as exc:
        roh = exc.read()
        try:
            obj = json.loads(roh.decode("utf-8"))
        except Exception:
            obj = {"roh": roh.decode("utf-8", "replace")}
        return exc.code, obj, dict(exc.headers)


class SseLeser(threading.Thread):
    def __init__(self, url: str):
        super().__init__(daemon=True)
        self.url = url
        self.events: queue.Queue = queue.Queue()
        self.stop = False
        self.resp = None
        self.fehler = ""

    def run(self):
        try:
            req = urllib.request.Request(self.url, headers={"Accept": "text/event-stream"})
            self.resp = urllib.request.urlopen(req, timeout=20)
            event = None
            daten: list[str] = []
            while not self.stop:
                zeile = self.resp.readline()
                if not zeile:
                    break
                text = zeile.decode("utf-8", "replace").rstrip("\r\n")
                if text.startswith(":"):
                    continue
                if text.startswith("event:"):
                    event = text[6:].strip()
                elif text.startswith("data:"):
                    daten.append(text[5:].strip())
                elif text == "" and event:
                    try:
                        self.events.put((event, json.loads("\n".join(daten))))
                    except Exception:
                        pass
                    event = None
                    daten = []
        except Exception as exc:  # pragma: no cover - nur bei Verbindungsabbruch
            if not self.stop:
                self.fehler = str(exc)

    def naechstes(self, timeout: float = 5.0):
        return self.events.get(timeout=timeout)

    def beenden(self):
        self.stop = True
        try:
            if self.resp is not None:
                self.resp.close()
        except Exception:
            pass


class ApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.zustand = dienst.ScorerZustand(simuliert=True)
        cls.httpd = dienst.server_bauen("127.0.0.1", 0, cls.zustand)
        cls.port = cls.httpd.server_address[1]
        cls.basis = "http://127.0.0.1:%d" % cls.port
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        dienst.server_beenden(cls.httpd, cls.zustand)
        cls.thread.join(timeout=3)

    def test_status_kalibrierblatt_vorschau(self):
        status, obj, headers = _http(self.basis + "/api/status")
        self.assertEqual(status, 200)
        self.assertTrue(obj["ok"])
        self.assertEqual(obj["dienst"], "flightbull-scorer")
        self.assertEqual(obj["version"], "1.9")
        self.assertTrue(obj["simuliert"])
        self.assertTrue(obj["kalibriert"])
        self.assertTrue(obj["referenz"])
        self.assertEqual(obj["kameras"], 3)
        self.assertEqual(headers.get("Access-Control-Allow-Origin"), "*")

        status, roh, headers = _http(self.basis + "/api/kalibrierblatt")
        self.assertEqual(status, 200)
        self.assertIn("image/svg+xml", headers.get("Content-Type", ""))
        self.assertIn(b"KALIBRIERBLATT", roh)
        status, roh, headers = _http(self.basis + "/api/kalibrierblatt?format=png")
        self.assertEqual(status, 200)
        self.assertTrue(roh.startswith(b"\x89PNG"))

        status, roh, headers = _http(self.basis + "/api/vorschau?kamera=1")
        self.assertEqual(status, 200)
        self.assertIn("image/jpeg", headers.get("Content-Type", ""))
        self.assertTrue(roh.startswith(b"\xff\xd8"))

        status, obj, _ = _http(self.basis + "/api/kalibrieren", "POST", {})
        self.assertEqual(status, 200)
        self.assertTrue(obj["ok"])
        self.assertTrue(obj["kalibriert"])
        status, obj, _ = _http(self.basis + "/api/referenz", "POST", {})
        self.assertEqual(status, 200)
        self.assertTrue(obj["referenz"])

        status, obj, headers = _http(self.basis + "/api/status", "OPTIONS")
        self.assertEqual(status, 204)
        self.assertEqual(headers.get("Access-Control-Allow-Origin"), "*")

    def test_testwurf_treffer_miss_nicht_erkannt_und_letzter(self):
        status, obj, _ = _http(self.basis + "/api/testwurf", "POST", {"fall": "treffer", "x_mm": 0.0, "y_mm": -103.0})
        self.assertEqual(status, 200)
        self.assertEqual(obj["ereignis"], "wurf")
        w = obj["wurf"]
        self.assertEqual((w["segment"], w["nummer"], w["punkte"], w["ring"]), ("Triple", 20, 60, "triple"))
        self.assertTrue(w["erkannt"])
        self.assertTrue(w["synthetisch"])
        self.assertEqual(w["quelle"], "simulation")
        self.assertTrue(w["id"].startswith("w-"))
        self.assertTrue(w["zeit"].endswith("Z"))
        self.assertIsInstance(w["timestamp"], float)
        for k in ("x_mm", "y_mm", "x_norm", "y_norm"):
            self.assertIn(k, w["koordinaten"])
        self.assertEqual(w["kameras"], 3)
        self.assertGreater(w["konfidenz"], 0.5)
        status, letzter, _ = _http(self.basis + "/api/letzter")
        self.assertEqual(letzter["wurf"]["id"], w["id"])

        status, obj, _ = _http(self.basis + "/api/testwurf", "POST", {"fall": "miss"})
        self.assertEqual(status, 200)
        self.assertEqual(obj["ereignis"], "wurf")
        self.assertEqual(obj["wurf"]["segment"], "Miss")
        self.assertEqual(obj["wurf"]["nummer"], 0)
        self.assertEqual(obj["wurf"]["punkte"], 0)
        self.assertEqual(obj["wurf"]["ring"], "miss")

        status, obj, _ = _http(self.basis + "/api/testwurf", "POST", {"fall": "nicht_erkannt"})
        self.assertEqual(status, 200)
        self.assertEqual(obj["ereignis"], "nicht_erkannt")
        self.assertEqual(obj["hinweis"]["typ"], "nicht_erkannt")
        self.assertEqual(obj["hinweis"]["text"], "Wurf nicht erkannt – bitte manuell eintragen.")
        self.assertTrue(obj["hinweis"]["id"].startswith("h-"))

    def test_externer_post_wurf_und_fehler(self):
        status, obj, _ = _http(self.basis + "/api/wurf", "POST", {
            "segment": "Double", "nummer": 16,
            "koordinaten": {"x_mm": 20.0, "y_mm": 160.0},
        })
        self.assertEqual(status, 201)
        w = obj["wurf"]
        self.assertEqual((w["segment"], w["nummer"], w["punkte"], w["ring"]), ("Double", 16, 32, "double"))
        self.assertEqual(w["koordinaten"]["x_mm"], 20.0)
        self.assertEqual(w["koordinaten"]["y_mm"], 160.0)
        self.assertEqual(w["quelle"], "extern")

        status, obj, _ = _http(self.basis + "/api/wurf", "POST", {"segment": "Quatsch"})
        self.assertEqual(status, 400)
        self.assertFalse(obj["ok"])
        self.assertIn("Segment", obj["fehler"])
        status, obj, _ = _http(self.basis + "/api/unbekannt")
        self.assertEqual(status, 404)
        self.assertFalse(obj["ok"])

    def test_sse_ereignisse(self):
        leser = SseLeser(self.basis + "/api/stream")
        leser.start()
        try:
            event, daten = leser.naechstes(5.0)
            self.assertEqual(event, "status")
            self.assertTrue(daten["ok"])
            _http(self.basis + "/api/testwurf", "POST", {"fall": "treffer", "x_mm": 0.0, "y_mm": -166.0})
            event, daten = leser.naechstes(5.0)
            self.assertEqual(event, "wurf")
            self.assertEqual((daten["segment"], daten["nummer"]), ("Double", 20))
            _http(self.basis + "/api/testwurf", "POST", {"fall": "nicht_erkannt"})
            event, daten = leser.naechstes(5.0)
            self.assertEqual(event, "nicht_erkannt")
            self.assertEqual(daten["typ"], "nicht_erkannt")
            _http(self.basis + "/api/wurf", "POST", {"segment": "Single", "nummer": 5, "koordinaten": {"x_mm": 30.0, "y_mm": -40.0}})
            event, daten = leser.naechstes(5.0)
            self.assertEqual(event, "wurf")
            self.assertEqual((daten["segment"], daten["nummer"], daten["punkte"]), ("Single", 5, 5))
        finally:
            leser.beenden()
            time.sleep(0.1)

    def test_messwerte_api(self):
        status, obj, _ = _http(self.basis + "/api/messwerte", timeout=90.0)
        self.assertEqual(status, 200)
        self.assertTrue(obj["synthetisch"])
        self.assertEqual(obj["hinweis"], "Synthetische Messwerte – keine echten Kameras.")
        self.assertEqual(obj["anzahl"], 60)
        self.assertIn("positionsfehler_mm", obj)
        self.assertIn("mittel", obj["positionsfehler_mm"])
        self.assertIn("median", obj["positionsfehler_mm"])
        self.assertIn("max", obj["positionsfehler_mm"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
