#!/usr/bin/env python3
"""Test-Client für die App-Seite des FlightBull Scorers (ohne echte Hardware).

Startet standardmäßig den Dienst im Simulationsmodus auf einem freien Port
und prüft HTTP-API, SSE-Stream, Kalibrierung, Vorschau, Testwurf, Fehlerfall
„nicht_erkannt“ und externen POST. Am Ende werden die synthetischen Messwerte
ausgegeben. Mit --url kann ein bereits laufender Dienst geprüft werden.
"""
from __future__ import annotations

import argparse
import json
import queue
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

HIER = Path(__file__).resolve().parent
DIENST = HIER / "dienst.py"


def freier_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def http(url: str, methode: str = "GET", daten=None, timeout: float = 90.0):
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
            obj = {"fehler": roh.decode("utf-8", "replace")}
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
            self.resp = urllib.request.urlopen(req, timeout=30)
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
        except Exception as exc:
            if not self.stop:
                self.fehler = str(exc)

    def naechstes(self, timeout: float = 8.0):
        return self.events.get(timeout=timeout)

    def beenden(self):
        self.stop = True
        try:
            if self.resp is not None:
                self.resp.close()
        except Exception:
            pass


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="FlightBull Scorer Test-Client (Simulation)")
    parser.add_argument("--url", default="", help="laufender Scorer, z. B. http://127.0.0.1:8765")
    args = parser.parse_args(argv)

    prozess = None
    ziel_url = args.url.rstrip("/")
    if not ziel_url:
        port = freier_port()
        ziel_url = "http://127.0.0.1:%d" % port
        prozess = subprocess.Popen(
            [sys.executable, str(DIENST), "--sim", "--host", "127.0.0.1", "--port", str(port)],
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
        )

    erfolge = 0
    fehlschlaege = 0

    def pruefe(name: str, bedingung, detail: str = "") -> None:
        nonlocal erfolge, fehlschlaege
        if bedingung:
            erfolge += 1
            print("PASS  %s" % name)
        else:
            fehlschlaege += 1
            print("FAIL  %s%s" % (name, (" – " + str(detail)) if detail else ""))

    def warten_auf_dienst() -> bool:
        for _ in range(60):
            try:
                status, obj, _ = http(ziel_url + "/api/status", timeout=2.0)
                if status == 200 and obj.get("ok"):
                    return True
            except Exception:
                pass
            time.sleep(0.15)
        return False

    leser = None
    try:
        pruefe("Dienst erreichbar", warten_auf_dienst())
        status, st, headers = http(ziel_url + "/api/status")
        pruefe("Status ok, Version 1.9, Simulationsmodus", status == 200 and st.get("ok") and st.get("version") == "1.9" and st.get("simuliert") is True, st)
        pruefe("CORS erlaubt Zugriff der App", headers.get("Access-Control-Allow-Origin") == "*", headers.get("Access-Control-Allow-Origin"))
        if not st.get("kalibriert"):
            status, obj, _ = http(ziel_url + "/api/kalibrieren", "POST", {})
            pruefe("Kalibrierung im Simulationsmodus", status == 200 and obj.get("kalibriert") is True, obj)
        else:
            status, obj, _ = http(ziel_url + "/api/kalibrieren", "POST", {})
            pruefe("Kalibrierung im Simulationsmodus", status == 200 and obj.get("kalibriert") is True and obj.get("simuliert") is True, obj)
        status, obj, _ = http(ziel_url + "/api/referenz", "POST", {})
        pruefe("Leere Referenz aufgenommen", status == 200 and obj.get("referenz") is True, obj)

        status, roh, kopf = http(ziel_url + "/api/kalibrierblatt")
        pruefe("Kalibrierblatt (SVG) abrufbar", status == 200 and b"<svg" in roh and "image/svg+xml" in kopf.get("Content-Type", ""))
        status, roh, kopf = http(ziel_url + "/api/vorschau?kamera=1")
        pruefe("Kamera-Vorschau liefert JPEG", status == 200 and roh.startswith(b"\xff\xd8") and "image/jpeg" in kopf.get("Content-Type", ""))

        leser = SseLeser(ziel_url + "/api/stream")
        leser.start()
        try:
            event, daten = leser.naechstes()
            pruefe("SSE sendet Status beim Verbinden", event == "status" and daten.get("ok") is True, (event, daten))
        except Exception as exc:
            pruefe("SSE sendet Status beim Verbinden", False, exc)

        status, obj, _ = http(ziel_url + "/api/testwurf", "POST", {"fall": "treffer", "x_mm": 0.0, "y_mm": -103.0})
        w = obj.get("wurf", {}) if isinstance(obj, dict) else {}
        pruefe(
            "Testwurf Triple 20 wird erkannt",
            status == 200 and obj.get("ereignis") == "wurf" and w.get("segment") == "Triple" and w.get("nummer") == 20 and w.get("punkte") == 60,
            obj,
        )
        pruefe("Wurf-JSON vollständig", all(k in w for k in ("id", "zeit", "timestamp", "segment", "nummer", "punkte", "ring", "koordinaten", "erkannt", "quelle", "synthetisch", "konfidenz", "kameras")) and w.get("synthetisch") is True and w.get("quelle") == "simulation", w)
        pruefe("Wurf enthält Koordinaten", isinstance(w.get("koordinaten"), dict) and all(k in w.get("koordinaten", {}) for k in ("x_mm", "y_mm", "x_norm", "y_norm")), w.get("koordinaten"))
        try:
            event, daten = leser.naechstes()
            pruefe("SSE sendet erkannten Wurf", event == "wurf" and daten.get("id") == w.get("id"), (event, daten))
        except Exception as exc:
            pruefe("SSE sendet erkannten Wurf", False, exc)

        status, obj, _ = http(ziel_url + "/api/testwurf", "POST", {"fall": "miss"})
        pruefe("Miss außerhalb der Scheibe", status == 200 and obj.get("ereignis") == "wurf" and obj.get("wurf", {}).get("segment") == "Miss" and obj.get("wurf", {}).get("nummer") == 0, obj)
        try:
            event, daten = leser.naechstes()
            pruefe("SSE sendet Miss", event == "wurf" and daten.get("segment") == "Miss", (event, daten))
        except Exception as exc:
            pruefe("SSE sendet Miss", False, exc)

        status, obj, _ = http(ziel_url + "/api/testwurf", "POST", {"fall": "nicht_erkannt"})
        h = obj.get("hinweis", {}) if isinstance(obj, dict) else {}
        pruefe("Nicht erkannter Wurf liefert Hinweis", status == 200 and obj.get("ereignis") == "nicht_erkannt" and h.get("text") == "Wurf nicht erkannt – bitte manuell eintragen.", obj)
        try:
            event, daten = leser.naechstes()
            pruefe("SSE sendet nicht_erkannt", event == "nicht_erkannt" and daten.get("typ") == "nicht_erkannt", (event, daten))
        except Exception as exc:
            pruefe("SSE sendet nicht_erkannt", False, exc)

        status, obj, _ = http(ziel_url + "/api/wurf", "POST", {
            "segment": "Single", "nummer": 5, "koordinaten": {"x_mm": 30.0, "y_mm": -40.0}, "quelle": "testclient",
        })
        ext = obj.get("wurf", {}) if isinstance(obj, dict) else {}
        pruefe("Externer POST /api/wurf", status == 201 and ext.get("segment") == "Single" and ext.get("nummer") == 5 and ext.get("punkte") == 5 and ext.get("quelle") == "testclient", obj)
        try:
            event, daten = leser.naechstes()
            pruefe("SSE sendet externen Wurf", event == "wurf" and daten.get("id") == ext.get("id"), (event, daten))
        except Exception as exc:
            pruefe("SSE sendet externen Wurf", False, exc)

        status, obj, _ = http(ziel_url + "/api/letzter")
        pruefe("GET /api/letzter liefert letzten Wurf", status == 200 and obj.get("wurf", {}).get("id") == ext.get("id"), obj)

        status, m, _ = http(ziel_url + "/api/messwerte")
        pruefe(
            "Messwerte sind synthetisch gekennzeichnet",
            status == 200 and m.get("synthetisch") is True and m.get("hinweis") == "Synthetische Messwerte – keine echten Kameras.",
            m.get("hinweis") if isinstance(m, dict) else m,
        )
        pruefe("Messwerte enthalten Quote und Positionsfehler", status == 200 and "quote_prozent" in m and all(k in m.get("positionsfehler_mm", {}) for k in ("mittel", "median", "max")), m)
        if status == 200 and m.get("positionsfehler_mm"):
            p = m["positionsfehler_mm"]
            print("")
            print("SYNTHETISCHE MESSWERTE (keine echten Kameras):")
            print("  Würfe gesamt: %s" % m.get("anzahl"))
            print("  Korrekt erkannt: %s von %s (%.1f %%)" % (m.get("korrekt"), m.get("anzahl"), m.get("quote_prozent", 0.0)))
            print("  Nicht erkannt: %s" % m.get("nicht_erkannt"))
            print("  Positionsfehler: Mittel %.2f mm · Median %.2f mm · Max %.2f mm" % (p.get("mittel", 0.0), p.get("median", 0.0), p.get("max", 0.0)))
            print("")
    finally:
        if leser is not None:
            leser.beenden()
        if prozess is not None:
            prozess.terminate()
            try:
                prozess.wait(timeout=3)
            except Exception:
                prozess.kill()
            if prozess.stdout:
                prozess.stdout.close()

    print("Ergebnis: %d bestanden, %d fehlgeschlagen" % (erfolge, fehlschlaege))
    return 0 if fehlschlaege == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
