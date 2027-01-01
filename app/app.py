"""FlightBull – lokale Windows-App zum Dart spielen.

Start: Doppelklick auf "pc/FlightBull.exe" (Windows-EXE mit eingebauter
Laufzeit, ohne Konsole). Sie startet diesen Server auf Port 3012 und öffnet
die App im Browser-Fenster. Für die Entwicklung geht auch "starten.bat".
Alle Daten bleiben auf dem PC, im Ordner "daten" neben der App bzw. Exe.

Die Kamera-Auswertung läuft in Python. Die Oberfläche holt sich Bilder und
Ergebnisse über den lokalen Server.
"""
from __future__ import annotations

import argparse
import base64
import copy
import ctypes
import datetime
import gzip
import hashlib
import json
import os
import random
import secrets
import shutil
import socket
import sys
import threading
import time
import traceback
import urllib.error
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

FROZEN = bool(getattr(sys, "frozen", False))
# Die Windows-EXE (pc/FlightBull.exe) entpackt die Python-Laufzeit in einen
# eigenen Ordner und setzt FLIGHTBULL_BASIS auf den Ordner neben der Exe
# (dort liegen "daten" und "fehler.log") und FLIGHTBULL_WEB auf die
# mitgelieferte Oberfläche. Ohne diese Variablen bleibt alles wie bisher.
BASIS = (
    Path(os.environ["FLIGHTBULL_BASIS"]).resolve()
    if os.environ.get("FLIGHTBULL_BASIS")
    else (
        Path(sys.executable).resolve().parent
        if FROZEN
        else Path(__file__).resolve().parent
    )
)
# In der Exe steckt die Oberfläche (PyInstaller entpackt sie nach _MEIPASS).
WEB = (
    Path(os.environ["FLIGHTBULL_WEB"]).resolve()
    if os.environ.get("FLIGHTBULL_WEB")
    else (
        Path(sys._MEIPASS) / "web"
        if FROZEN and getattr(sys, "_MEIPASS", None)
        else BASIS / "web"
    )
)
DATEN = BASIS / "daten"
DATEI = DATEN / "daten.json"
SICHERUNGEN = DATEN / "sicherungen"
KAMERA = DATEN / "kamera"
KALIBRIERUNG = KAMERA / "kalibrierung.json"
REFERENZ = KAMERA / "referenz.jpg"
REFERENZ_INFO = KAMERA / "referenz.json"
QUELLE_DATEI = KAMERA / "quelle.json"
LETZTES_BILD = KAMERA / "letzte-aufnahme.jpg"
LOG = BASIS / "fehler.log"
TITEL = "FlightBull"
VERSION = "4.18"
PORT = 42712
MAX_BODY = 8 * 1024 * 1024
KAMERA_INDEX_MAX = 5  # Kamera 1 bis 5 werden bei der Suche geprüft

STATE_LOCK = threading.Lock()
WARNUNG = ""

# Online-Räume (Beta): liegen nur im Speicher, ein Server-Neustart leert sie.
ONLINE_SPERRE = threading.Lock()
ONLINE_RAEUME = {}
ONLINE_MAX = 400
ONLINE_STUNDEN = 6
# Ab dieser Zeit ohne Lebenszeichen gilt ein Online-Spieler als offline und das Spiel pausiert.
ONLINE_PAUSE_SEKUNDEN = 6
ONLINE_MODI = ("x01", "cricket", "clock", "killer", "elimination", "shanghai", "bobs27", "catch40", "training121", "x01-teams")
ONLINE_ZEICHEN = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
# Live-Lobby (Beta): Kahoot-artiges Quiz, liegt nur im Speicher wie die Online-Räume.
LIVE_LOBBYS = {}
LIVE_MAX = 200
LIVE_SPIELER_MAX = 16

try:
    import cv2
    import numpy as np

    import vision

    KAMERA_MODUL = True
except Exception as _fehler:  # Kamera ist optional, Spielen geht immer
    cv2 = None
    np = None
    vision = None
    KAMERA_MODUL = False
    KAMERA_IMPORT_FEHLER = str(_fehler)


def protokoll(text: str) -> None:
    try:
        with open(LOG, "a", encoding="utf-8") as f:
            f.write("[%s] %s\n" % (datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"), text))
    except Exception:
        pass


def meldung(text: str, titel: str = TITEL) -> None:
    try:
        ctypes.windll.user32.MessageBoxW(None, text, titel, 0x10)
    except Exception:
        print(text)


def lan_ip() -> str:
    """Adresse des PCs im WLAN, damit das Handy die App öffnen kann."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    except Exception:
        try:
            ip = socket.gethostbyname(socket.gethostname())
            return "" if ip.startswith("127.") else ip
        except Exception:
            return ""
    finally:
        try:
            s.close()
        except Exception:
            pass


def ordner_anlegen() -> None:
    for p in (DATEN, SICHERUNGEN, KAMERA):
        p.mkdir(parents=True, exist_ok=True)


def standard_daten() -> dict:
    return {
        "version": 1,
        "namen": [],
        "einstellungen": {"kamera": {"art": "webcam", "index": 0, "url": ""}},
        "laufendesSpiel": None,
        "verlauf": [],
        "turnier": None,
    }


def atomar_schreiben(pfad: Path, text: str) -> None:
    tmp = pfad.with_suffix(pfad.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(text)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, pfad)


def scorer_proxy(url: str, pfad: str, methode: str = "GET", daten=None, timeout: float = 8.0):
    """Fragt den Scorer-Dienst vom Server aus ab, damit der Browser bei fehlender Verbindung keine Netzwerkfehler meldet.

    Liefert (status, content_type, rohdaten, fehler). status 0 bedeutet: nicht erreichbar.
    """
    try:
        basis = str(url or "").strip().rstrip("/")
        teile = urlparse(basis)
        if teile.scheme not in ("http", "https") or not teile.netloc or not str(pfad or "").startswith("/api/"):
            return 0, "", b"", "Ungültige Adresse."
        koerper = None
        kopf = {"Accept": "application/json, */*"}
        if methode == "POST":
            koerper = json.dumps(daten if isinstance(daten, dict) else {}).encode("utf-8")
            kopf["Content-Type"] = "application/json"
        req = urllib.request.Request(basis + pfad, data=koerper, headers=kopf, method=methode)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as antwort:
                roh = antwort.read(8 * 1024 * 1024)
                return int(antwort.status), str(antwort.headers.get("Content-Type") or ""), roh, ""
        except urllib.error.HTTPError as exc:
            try:
                roh = exc.read(2 * 1024 * 1024)
            except Exception:
                roh = b""
            return int(exc.code), str((exc.headers.get("Content-Type") if exc.headers else "") or ""), roh, ""
    except Exception:
        return 0, "", b"", "Scorer nicht erreichbar."


def daten_laden() -> dict:
    global WARNUNG
    if not DATEI.exists():
        return standard_daten()
    try:
        with open(DATEI, encoding="utf-8") as f:
            obj = json.load(f)
        if not isinstance(obj, dict):
            raise ValueError("Die Datei enthält kein Objekt.")
        return obj
    except Exception:
        protokoll("daten.json war nicht lesbar:\n" + traceback.format_exc())
        ziel = DATEN / ("kaputt-%s.json" % datetime.datetime.now().strftime("%Y%m%d-%H%M%S"))
        try:
            DATEI.replace(ziel)
        except Exception:
            pass
        WARNUNG = (
            "Die Daten-Datei war nicht lesbar. Sie wurde als %s gesichert. "
            "Die App startet mit leeren Daten." % ziel.name
        )
        return standard_daten()


def sicherung_schreiben(text: str) -> None:
    try:
        ziel = SICHERUNGEN / ("%s.json" % datetime.date.today().strftime("%Y-%m-%d"))
        if not ziel.exists():
            atomar_schreiben(ziel, text)
        atomar_schreiben(DATEN / "letzte.json", text)
        alte = sorted(SICHERUNGEN.glob("*.json"))
        for p in alte[:-30]:
            p.unlink(missing_ok=True)
    except Exception:
        protokoll("Sicherung fehlgeschlagen:\n" + traceback.format_exc())


def daten_speichern(obj: dict) -> None:
    ordner_anlegen()
    with STATE_LOCK:
        if DATEI.exists():
            try:
                sicherung_schreiben(DATEI.read_text(encoding="utf-8"))
            except Exception:
                pass
        text = json.dumps(obj, ensure_ascii=False, indent=1)
        atomar_schreiben(DATEI, text)


def quelle_laden() -> dict:
    try:
        q = json.loads(QUELLE_DATEI.read_text(encoding="utf-8"))
        if isinstance(q, dict) and q.get("art") in ("webcam", "handy", "usb"):
            return {"art": q["art"], "index": int(q.get("index", 0)), "url": str(q.get("url", ""))}
    except Exception:
        pass
    return {"art": "webcam", "index": 0, "url": ""}


def quelle_speichern(q: dict) -> None:
    ordner_anlegen()
    atomar_schreiben(QUELLE_DATEI, json.dumps(q, ensure_ascii=False, indent=1))


def bild_aus_daten(text):
    """Wandelt ein Foto vom Handy (Data-URL oder Base64) in ein Kamerabild um."""
    if cv2 is None or np is None:
        return None, "Die Kamera-Bibliothek fehlt."
    if not isinstance(text, str) or not text.strip():
        return None, "Kein Bild empfangen."
    roh = text.strip()
    if roh.startswith("data:"):
        if "," not in roh:
            return None, "Das Bild ist ungültig."
        roh = roh.split(",", 1)[1]
    try:
        daten = base64.b64decode(roh, validate=False)
    except Exception:
        return None, "Das Bild ist ungültig."
    if not daten:
        return None, "Das Bild ist leer."
    try:
        bild = cv2.imdecode(np.frombuffer(daten, dtype=np.uint8), cv2.IMREAD_COLOR)
    except Exception:
        bild = None
    if bild is None:
        return None, "Das Bild konnte nicht gelesen werden."
    return bild, ""


def kameras_suchen(max_index: int = KAMERA_INDEX_MAX) -> list:
    """Öffnet jede Kamera-Nummer kurz und merkt sich die, die ein Bild liefert."""
    if cv2 is None:
        return []
    gefunden = []
    for index in range(max(1, int(max_index))):
        cap = None
        try:
            if os.name == "nt":
                cap = cv2.VideoCapture(index, cv2.CAP_DSHOW)
            else:
                cap = cv2.VideoCapture(index)
            if cap is None or not cap.isOpened():
                continue
            try:
                cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
                cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
            except Exception:
                pass
            ok, frame = False, None
            for _ in range(4):
                ok, frame = cap.read()
                if ok and frame is not None:
                    break
            if ok and frame is not None:
                hoehe, breite = frame.shape[:2]
                gefunden.append(
                    {"index": index, "name": "Kamera %d" % (index + 1), "breite": int(breite), "hoehe": int(hoehe)}
                )
        except Exception:
            pass
        finally:
            if cap is not None:
                try:
                    cap.release()
                except Exception:
                    pass
    return gefunden


class Kamera:
    """Eine Kamera-Quelle, im Hintergrund gelesen. Webcam oder Handy-Link."""

    def __init__(self):
        self._cond = threading.Condition()
        self._bild = None
        self._nummer = 0
        self._zeit = 0.0
        self._fehler = ""
        self._info = {}
        self._thread = None
        self._stop = threading.Event()
        self._quelle = quelle_laden()
        self._kameras = []
        self._scan_lock = threading.Lock()

    def quelle(self) -> dict:
        with self._cond:
            return dict(self._quelle)

    def quelle_setzen(self, art: str, index: int, url: str) -> None:
        self.stoppen()
        q = {"art": art, "index": int(index), "url": url}
        with self._cond:
            self._quelle = q
            self._fehler = ""
            self._info = {}
        quelle_speichern(q)

    def kameras(self) -> list:
        with self._cond:
            return [dict(k) for k in self._kameras]

    def suchen(self, art: str | None = None) -> dict:
        """Findet angeschlossene Kameras und wählt eine funktionierende aus."""
        if not KAMERA_MODUL:
            return {"ok": False, "kameras": [], "index": 0, "art": art or "webcam"}
        self.stoppen()
        with self._scan_lock:
            gefunden = kameras_suchen()
        with self._cond:
            self._kameras = gefunden
            q = dict(self._quelle)
            if art in ("webcam", "usb"):
                q["art"] = art
            indizes = [k["index"] for k in gefunden]
            if indizes:
                # Webcam: erste Kamera. USB: letzte Kamera (das angesteckte Handy
                # kommt meist nach der eingebauten Webcam).
                if q["art"] == "usb":
                    q["index"] = indizes[-1]
                else:
                    q["index"] = indizes[0]
                self._fehler = ""
            else:
                q["index"] = 0
                if q["art"] == "usb":
                    self._fehler = "Keine Kamera gefunden. Ist das Handy per USB verbunden und am Handy „Webcam“ gewählt?"
                elif q["art"] == "webcam":
                    self._fehler = "Keine Kamera gefunden. Ist eine Webcam angeschlossen?"
            self._quelle = q
            self._info = {}
        quelle_speichern(q)
        return {"ok": bool(indizes), "kameras": gefunden, "index": q["index"], "art": q["art"]}

    def starten(self) -> None:
        if not KAMERA_MODUL:
            return
        with self._cond:
            if self._thread is not None and self._thread.is_alive():
                return
            self._stop = threading.Event()
            q = dict(self._quelle)
            self._thread = threading.Thread(target=self._lauf, args=(self._stop, q), daemon=True)
            self._thread.start()

    def stoppen(self) -> None:
        with self._cond:
            t = self._thread
            stop = self._stop
        stop.set()
        if t is not None:
            t.join(timeout=2.5)
        with self._cond:
            self._thread = None
            self._bild = None
            self._nummer += 1
            self._cond.notify_all()

    def _oeffnen(self, q: dict):
        if cv2 is None:
            raise RuntimeError("Die Kamera-Bibliothek fehlt.")
        if q["art"] == "handy":
            url = (q.get("url") or "").strip()
            if not url:
                raise RuntimeError("Keine Adresse für die Handy-Kamera eingetragen.")
            cap = cv2.VideoCapture(url)
            try:
                cap.set(cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, 4000)
                cap.set(cv2.CAP_PROP_READ_TIMEOUT_MSEC, 4000)
            except Exception:
                pass
            return cap
        index = max(0, int(q.get("index", 0)))
        if os.name == "nt":
            cap = cv2.VideoCapture(index, cv2.CAP_DSHOW)
        else:
            cap = cv2.VideoCapture(index)
        cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
        return cap

    def _lauf(self, stop: threading.Event, q: dict) -> None:
        while not stop.is_set():
            cap = None
            try:
                cap = self._oeffnen(q)
                if cap is None or not cap.isOpened():
                    if q["art"] == "handy":
                        raise RuntimeError("Der Videolink antwortet nicht. Ist das Handy im gleichen WLAN?")
                    if q["art"] == "usb":
                        raise RuntimeError(
                            "Kamera %d lässt sich nicht öffnen. Ist das Handy per USB verbunden und am Handy „Webcam“ gewählt?"
                            % (int(q.get("index", 0)) + 1)
                        )
                    raise RuntimeError(
                        "Kamera %d lässt sich nicht öffnen. Ist sie angeschlossen und nicht von einem anderen Programm belegt?"
                        % (int(q.get("index", 0)) + 1)
                    )
                with self._cond:
                    self._fehler = ""
                    self._info = {
                        "breite": int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0),
                        "hoehe": int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0),
                    }
                fehlversuche = 0
                while not stop.is_set():
                    ok, frame = cap.read()
                    if not ok or frame is None:
                        fehlversuche += 1
                        if fehlversuche > 20:
                            raise RuntimeError("Die Kamera liefert kein Bild mehr.")
                        stop.wait(0.2)
                        continue
                    fehlversuche = 0
                    with self._cond:
                        self._bild = frame
                        self._zeit = time.time()
                        self._nummer += 1
                        self._cond.notify_all()
                    stop.wait(0.02)
            except Exception as e:
                with self._cond:
                    self._fehler = str(e)
                    self._bild = None
                    self._nummer += 1
                    self._cond.notify_all()
                protokoll("Kamera: %s" % e)
                stop.wait(2.0)
            finally:
                if cap is not None:
                    try:
                        cap.release()
                    except Exception:
                        pass
        with self._cond:
            self._bild = None
            self._nummer += 1
            self._cond.notify_all()

    def warte(self, seit_nummer: int = 0, timeout: float = 4.0):
        ende = time.time() + timeout
        with self._cond:
            while self._nummer <= seit_nummer and time.time() < ende:
                self._cond.wait(min(0.25, max(0.02, ende - time.time())))
            if self._bild is None:
                return None, 0.0
            return self._bild.copy(), self._zeit

    def status(self) -> dict:
        with self._cond:
            laeuft = self._thread is not None and self._thread.is_alive()
            info = dict(self._info)
            return {
                "verfuegbar": KAMERA_MODUL,
                "laeuft": bool(laeuft and self._bild is not None),
                "fehler": self._fehler if KAMERA_MODUL else "Die Kamera-Bibliothek fehlt.",
                "quelle": dict(self._quelle),
                "aufloesung": info,
                "bildzeit": self._zeit,
                "kameras": [dict(k) for k in self._kameras],
            }

    def nummer(self) -> int:
        with self._cond:
            return self._nummer


KAM = Kamera()


def geraet_id(geraet) -> str:
    if isinstance(geraet, dict):
        roh = geraet.get("id")
    else:
        roh = geraet
    if roh is None:
        return ""
    return str(roh).strip()[:200]


def geraet_name(geraet) -> str:
    if isinstance(geraet, dict):
        return str(geraet.get("name") or "").strip()[:120]
    return ""


def geraet_info(geraet):
    gid = geraet_id(geraet)
    if not gid:
        return None
    return {"id": gid, "name": geraet_name(geraet)}


def geraet_pfade(geraet):
    gid = geraet_id(geraet)
    if not gid:
        return None
    kennung = hashlib.sha256(gid.encode("utf-8")).hexdigest()[:24]
    ordner = KAMERA / "geraete" / kennung
    return {
        "ordner": ordner,
        "kalibrierung": ordner / "kalibrierung.json",
        "referenz": ordner / "referenz.jpg",
        "referenz_info": ordner / "referenz.json",
        "markiert": ordner / "kalibrierung.jpg",
    }


def geraet_vorhanden() -> bool:
    try:
        return any((KAMERA / "geraete").glob("*/kalibrierung.json"))
    except Exception:
        return False


def _kalibrierung_lesen(pfad):
    try:
        obj = json.loads(pfad.read_text(encoding="utf-8"))
        H = np.array(obj["H"], dtype=np.float64)
        if H.shape != (3, 3):
            return None, None
        return H, obj
    except Exception:
        return None, None


def kalibrierung_laden(geraet=None):
    pfade = geraet_pfade(geraet)
    if pfade:
        if pfade["kalibrierung"].exists():
            H, obj = _kalibrierung_lesen(pfade["kalibrierung"])
            if H is not None:
                return H, obj
        if not geraet_vorhanden():
            return _kalibrierung_lesen(KALIBRIERUNG)
        return None, None
    return _kalibrierung_lesen(KALIBRIERUNG)


def _referenz_lesen(pfad):
    try:
        if not pfad.exists():
            return None
        return cv2.imread(str(pfad))
    except Exception:
        return None


def referenz_laden(geraet=None):
    pfade = geraet_pfade(geraet)
    if pfade:
        if pfade["referenz"].exists():
            return _referenz_lesen(pfade["referenz"])
        if not geraet_vorhanden():
            return _referenz_lesen(REFERENZ)
        return None
    return _referenz_lesen(REFERENZ)


def _referenz_datum_aus(pfad) -> str:
    try:
        return json.loads(pfad.read_text(encoding="utf-8")).get("zeit", "")
    except Exception:
        return ""


def referenz_datum(geraet=None) -> str:
    pfade = geraet_pfade(geraet)
    if pfade:
        if pfade["referenz_info"].exists():
            return _referenz_datum_aus(pfade["referenz_info"])
        if not geraet_vorhanden():
            return _referenz_datum_aus(REFERENZ_INFO)
        return ""
    return _referenz_datum_aus(REFERENZ_INFO)


def geraet_alt_uebernehmen(geraet) -> None:
    """Übernimmt eine alte globale Einrichtung einmalig für die erste gewählte Kamera."""
    pfade = geraet_pfade(geraet)
    if not pfade or geraet_vorhanden():
        return
    H, info = _kalibrierung_lesen(KALIBRIERUNG)
    if H is None:
        return
    gi = geraet_info(geraet) or {"id": geraet_id(geraet), "name": ""}
    alt_gi = (info or {}).get("geraet") if isinstance(info, dict) else None
    if not gi.get("name") and isinstance(alt_gi, dict):
        gi["name"] = str(alt_gi.get("name") or "")
    try:
        pfade["ordner"].mkdir(parents=True, exist_ok=True)
        neu = dict(info or {})
        neu["geraet"] = gi
        atomar_schreiben(pfade["kalibrierung"], json.dumps(neu, ensure_ascii=False, indent=1))
        ref = _referenz_lesen(REFERENZ)
        if ref is not None:
            cv2.imwrite(str(pfade["referenz"]), ref)
            ri = {}
            try:
                geladen = json.loads(REFERENZ_INFO.read_text(encoding="utf-8"))
                if isinstance(geladen, dict):
                    ri = dict(geladen)
            except Exception:
                ri = {}
            ri["geraet"] = gi
            atomar_schreiben(pfade["referenz_info"], json.dumps(ri, ensure_ascii=False))
        atomar_schreiben(KALIBRIERUNG, json.dumps(neu, ensure_ascii=False, indent=1))
    except Exception:
        pass


def kamera_status(geraet=None) -> dict:
    s = KAM.status()
    H, info = kalibrierung_laden(geraet) if KAMERA_MODUL else (None, None)
    s["kalibriert"] = H is not None
    s["kalibrierung"] = (info or {}).get("zeit", "")
    s["referenz"] = referenz_datum(geraet)
    gid = geraet_id(geraet)
    if gid:
        alt_gi = (info or {}).get("geraet") if isinstance(info, dict) else None
        s["geraet"] = {
            "id": gid,
            "name": geraet_name(geraet) or (str(alt_gi.get("name") or "") if isinstance(alt_gi, dict) else ""),
        }
    return s


def bild_holen(timeout: float = 4.0):
    KAM.starten()
    bild, t = KAM.warte(0, timeout)
    if bild is not None:
        return bild, ""
    q = KAM.quelle()
    if KAMERA_MODUL and q.get("art") in ("webcam", "usb"):
        # Vielleicht wurde die Kamera gerade angesteckt oder hat eine andere Nummer.
        erg = KAM.suchen(q.get("art"))
        if erg.get("ok"):
            KAM.starten()
            bild, t = KAM.warte(0, timeout)
            if bild is not None:
                return bild, ""
    return None, KAM.status().get("fehler") or "Kein Kamerabild."


# ---------- Online-Räume (Beta) ----------

def zuschauer_spiel(daten: dict):
    """Minimale, nur lesbare Sicht auf das laufende Spiel für die Zuschauer-Anzeige."""
    spiel = daten.get("laufendesSpiel") if isinstance(daten, dict) else None
    if not isinstance(spiel, dict) or not isinstance(spiel.get("spieler"), list):
        return None
    e = spiel.get("einstellungen") if isinstance(spiel.get("einstellungen"), dict) else {}
    spieler = []
    for p in spiel.get("spieler") or []:
        if not isinstance(p, dict):
            continue
        spieler.append({
            "name": str(p.get("name") or ""),
            "punkte": p.get("punkte"),
            "legs": int(p.get("legs") or 0),
            "ziel": p.get("ziel"),
            "leben": p.get("leben"),
            "team": p.get("team"),
            "bot": bool(p.get("bot")),
            "fertig": bool(p.get("fertig")),
            "gesamt": p.get("gesamt"),
            "hoechstes": p.get("hoechstes"),
        })
    letzte = spiel.get("letzteAufnahme")
    letzte_s = None
    if isinstance(letzte, dict):
        letzte_s = {"spieler": letzte.get("spieler"), "darts": copy.deepcopy(letzte.get("darts") or [])}
    return {
        "id": spiel.get("id"),
        "modus": spiel.get("modus") or "x01",
        "variante": e.get("variante") or "standard",
        "nurDoppel": bool(e.get("nurDoppel")),
        "aktiv": spiel.get("aktiv"),
        "leg": int(spiel.get("leg") or 1),
        "legsZiel": int(e.get("legs") or 1),
        "start": e.get("start") or 501,
        "doubleOut": e.get("doubleOut") is not False,
        "spieler": spieler,
        "sieger": spiel.get("sieger"),
        "letzteAufnahme": letzte_s,
    }


def online_name(wert) -> str:
    return " ".join(str(wert or "").split())[:18].strip()


def online_code() -> str:
    return "".join(random.choice(ONLINE_ZEICHEN) for _ in range(5))


def online_token() -> str:
    return secrets.token_hex(12)


def online_saeubern() -> None:
    jetzt = time.time()
    for code in list(ONLINE_RAEUME.keys()):
        if jetzt - ONLINE_RAEUME[code].get("zuletzt", 0) > ONLINE_STUNDEN * 3600:
            ONLINE_RAEUME.pop(code, None)


def online_liga_neu() -> dict:
    return {"saison": 1, "punkteSieg": 2, "name": "", "spiele": []}


def online_liga_sicher(raum: dict) -> dict:
    liga = raum.get("liga")
    if not isinstance(liga, dict):
        liga = online_liga_neu()
        raum["liga"] = liga
    if not isinstance(liga.get("spiele"), list):
        liga["spiele"] = []
    try:
        liga["saison"] = max(1, int(liga.get("saison", 1)))
    except Exception:
        liga["saison"] = 1
    liga["punkteSieg"] = 3 if liga.get("punkteSieg") == 3 else 2
    liga["name"] = str(liga.get("name") or "")[:32]
    return liga


def online_liga_tabelle(liga: dict) -> list:
    punkte_sieg = 3 if liga.get("punkteSieg") == 3 else 2
    rows = {}

    def zeile(name):
        if name not in rows:
            rows[name] = {"name": name, "spiele": 0, "siege": 0, "legsFuer": 0, "legsGegen": 0, "diff": 0, "punkte": 0}
        return rows[name]

    for g in liga.get("spiele") or []:
        if not isinstance(g, dict):
            continue
        namen = g.get("spieler")
        sieger = g.get("sieger")
        if not isinstance(namen, list) or len(namen) < 2 or not sieger:
            continue
        legs = g.get("legs") if isinstance(g.get("legs"), list) else []
        try:
            la = int(legs[0]) if len(legs) > 0 else 0
            lb = int(legs[1]) if len(legs) > 1 else 0
        except Exception:
            la, lb = 0, 0
        if g.get("team") or len(namen) == 2:
            a, b = zeile(str(namen[0])), zeile(str(namen[1]))
            a["spiele"] += 1
            b["spiele"] += 1
            a["legsFuer"] += la
            a["legsGegen"] += lb
            b["legsFuer"] += lb
            b["legsGegen"] += la
            if sieger == a["name"]:
                a["siege"] += 1
                a["punkte"] += punkte_sieg
            elif sieger == b["name"]:
                b["siege"] += 1
                b["punkte"] += punkte_sieg
            continue
        for i, name in enumerate(namen):
            r = zeile(str(name))
            r["spiele"] += 1
            try:
                eigene = int(legs[i]) if i < len(legs) else 0
            except Exception:
                eigene = 0
            andere = 0
            for j in range(len(namen)):
                if j == i:
                    continue
                try:
                    andere += int(legs[j]) if j < len(legs) else 0
                except Exception:
                    pass
            r["legsFuer"] += eigene
            r["legsGegen"] += andere
            if sieger == name:
                r["siege"] += 1
                r["punkte"] += punkte_sieg
    for r in rows.values():
        r["diff"] = r["legsFuer"] - r["legsGegen"]
    return sorted(rows.values(), key=lambda r: (-r["punkte"], -r["diff"], -r["legsFuer"], r["name"].lower()))


def online_liga_sicht(raum: dict) -> dict:
    liga = online_liga_sicher(raum)
    return {
        "name": liga.get("name") or ("Saison %d" % liga["saison"]),
        "saison": liga["saison"],
        "punkteSieg": liga["punkteSieg"],
        "spiele": copy.deepcopy(liga["spiele"][-200:]),
        "tabelle": online_liga_tabelle(liga),
    }


def online_wochenliga_sicher(raum: dict) -> dict:
    wl = raum.get("wochenliga")
    if not isinstance(wl, dict):
        wl = {}
        raum["wochenliga"] = wl
    return wl


def online_liga_erfassen(raum: dict, spiel: dict) -> bool:
    if not isinstance(spiel, dict):
        return False
    spiel_id = str(spiel.get("id") or "")
    if not spiel_id:
        return False
    liga = online_liga_sicher(raum)
    if any(isinstance(g, dict) and str(g.get("id")) == spiel_id for g in liga["spiele"]):
        return False
    sieger_idx = spiel.get("sieger")
    if not isinstance(sieger_idx, int) or isinstance(sieger_idx, bool):
        return False
    spieler = spiel.get("spieler")
    if not isinstance(spieler, list) or len(spieler) != len(raum.get("spieler") or []):
        return False
    if sieger_idx < 0 or sieger_idx >= len(spieler):
        return False
    try:
        if raum.get("modus") == "x01-teams":
            namen = ["Team A", "Team B"]
            legs = [0, 0]
            for i, p in enumerate(spieler):
                if not isinstance(p, dict):
                    return False
                team = p.get("team")
                if team not in (0, 1):
                    team = i % 2
                legs[team] += int(p.get("legs") or 0)
            gew = spieler[sieger_idx] if isinstance(spieler[sieger_idx], dict) else {}
            team_gew = gew.get("team")
            if team_gew not in (0, 1):
                team_gew = sieger_idx % 2
            eintrag = {
                "id": spiel_id, "datum": time.time(), "modus": spiel.get("modus"), "team": True,
                "spieler": namen, "legs": legs, "sieger": namen[int(team_gew)]
            }
        else:
            namen = []
            legs = []
            for p in spieler:
                if not isinstance(p, dict) or not p.get("name"):
                    return False
                namen.append(str(p["name"]))
                legs.append(int(p.get("legs") or 0))
            eintrag = {
                "id": spiel_id, "datum": time.time(), "modus": spiel.get("modus"), "team": False,
                "spieler": namen, "legs": legs, "sieger": namen[sieger_idx]
            }
    except Exception:
        return False
    liga["spiele"].append(eintrag)
    if len(liga["spiele"]) > 200:
        liga["spiele"] = liga["spiele"][-200:]
    return True


def online_sicht(raum: dict, token: str = None) -> dict:
    ich, host = -1, False
    jetzt = time.time()
    for i, s in enumerate(raum["spieler"]):
        if token and s.get("token") == token and not s.get("weg"):
            ich, host = i, bool(s.get("host"))
    spieler_sicht = []
    offline = []
    for s in raum["spieler"]:
        gesehen = s.get("gesehen", raum.get("erstellt", jetzt))
        online = (not s.get("weg")) and (jetzt - gesehen) < ONLINE_PAUSE_SEKUNDEN
        if not s.get("weg") and not online:
            offline.append(s["name"])
        spieler_sicht.append({
            "name": s["name"], "host": bool(s.get("host")), "weg": bool(s.get("weg")),
            "online": bool(online),
        })
    spiel = raum.get("spiel")
    laeuft = isinstance(spiel, dict) and spiel.get("sieger") is None
    pausiert = bool(laeuft and offline)
    return {
        "code": raum["code"],
        "version": raum["version"],
        "modus": raum["modus"],
        "nurDoppel": bool(raum.get("nurDoppel")),
        "variante": raum.get("variante", "standard"),
        "verfehlt": raum.get("verfehlt", "zurueck"),
        "elo": bool(raum.get("elo")),
        "handicap": copy.deepcopy(raum.get("handicap") or {}),
        "liga": online_liga_sicht(raum),
        "wochenliga": copy.deepcopy(online_wochenliga_sicher(raum)),
        "spieler": spieler_sicht,
        "pause": {"aktiv": pausiert, "spieler": offline if pausiert else [], "sekunden": ONLINE_PAUSE_SEKUNDEN},
        "spiel": spiel,
        "ich": ich,
        "host": host,
        "erstellt": raum.get("erstellt"),
    }


def online_mitglied(raum: dict, token: str):
    for i, s in enumerate(raum["spieler"]):
        if token and s.get("token") == token and not s.get("weg"):
            return i, s
    return -1, None


def online_erstellen(obj: dict):
    name = online_name(obj.get("name"))
    if not name:
        return None, "Bitte deinen Namen eingeben.", 400
    modus = obj.get("modus") if obj.get("modus") in ONLINE_MODI else "x01"
    variante = "cutthroat" if modus == "cricket" and obj.get("variante") == "cutthroat" else "standard"
    nurDoppel = modus == "clock" and bool(obj.get("nurDoppel"))
    verfehlt = "bleiben" if modus == "training121" and obj.get("verfehlt") == "bleiben" else "zurueck"
    elo = modus != "x01-teams" and bool(obj.get("elo"))
    token = online_token()
    with ONLINE_SPERRE:
        online_saeubern()
        if len(ONLINE_RAEUME) >= ONLINE_MAX:
            aeltester = min(ONLINE_RAEUME.values(), key=lambda r: r.get("zuletzt", 0))
            ONLINE_RAEUME.pop(aeltester["code"], None)
        code = online_code()
        while code in ONLINE_RAEUME:
            code = online_code()
        jetzt = time.time()
        raum = {
            "code": code,
            "version": 1,
            "erstellt": jetzt,
            "zuletzt": jetzt,
            "modus": modus,
            "nurDoppel": nurDoppel,
            "variante": variante,
            "verfehlt": verfehlt,
            "elo": elo,
            "handicap": {},
            "liga": online_liga_neu(),
            "wochenliga": {},
            "spieler": [{"name": name, "token": token, "host": True, "weg": False, "gesehen": jetzt}],
            "spiel": None,
        }
        ONLINE_RAEUME[code] = raum
        return {"code": code, "token": token, "raum": copy.deepcopy(online_sicht(raum, token))}, "", 200


def online_beitreten(code: str, obj: dict):
    name = online_name(obj.get("name"))
    if not name:
        return None, "Bitte deinen Namen eingeben.", 400
    with ONLINE_SPERRE:
        online_saeubern()
        raum = ONLINE_RAEUME.get(code)
        if not raum:
            return None, "Raum nicht gefunden. Prüfe den Code.", 404
        if raum.get("spiel") is not None:
            return None, "Der Raum hat schon gespielt. Bitte erstelle einen neuen Raum.", 409
        if any(s["name"].lower() == name.lower() for s in raum["spieler"]):
            return None, "Der Name ist im Raum schon vergeben. Bitte wähle einen anderen.", 409
        if len(raum["spieler"]) >= 8:
            return None, "Der Raum ist voll (höchstens 8 Spieler).", 409
        token = online_token()
        raum["spieler"].append({"name": name, "token": token, "host": False, "weg": False, "gesehen": time.time()})
        raum["version"] += 1
        raum["zuletzt"] = time.time()
        return {"token": token, "raum": copy.deepcopy(online_sicht(raum, token))}, "", 200


def online_raum_oeffnen(code: str, token: str):
    with ONLINE_SPERRE:
        online_saeubern()
        raum = ONLINE_RAEUME.get(code)
        if not raum:
            return None, "Raum nicht gefunden. Prüfe den Code.", 404
        if token:
            _, mitglied = online_mitglied(raum, token)
            if mitglied is None:
                if any(s.get("token") == token for s in raum["spieler"]):
                    return None, "Du bist nicht mehr in diesem Raum.", 403
            else:
                # Lebenszeichen für die Pause-Erkennung (Polling alle ~1 s).
                mitglied["gesehen"] = time.time()
        raum["zuletzt"] = time.time()
        return {"raum": copy.deepcopy(online_sicht(raum, token or None))}, "", 200


def online_aktion(code: str, obj: dict):
    token = str(obj.get("token") or "")
    typ = str(obj.get("typ") or "")
    with ONLINE_SPERRE:
        online_saeubern()
        raum = ONLINE_RAEUME.get(code)
        if not raum:
            return None, "Der Raum wurde geschlossen.", 404
        jetzt = time.time()
        raum["zuletzt"] = jetzt
        for s in raum["spieler"]:
            if token and s.get("token") == token and not s.get("weg"):
                s["gesehen"] = jetzt
                break
        if typ == "verlassen":
            index, mitglied = None, None
            for i, s in enumerate(raum["spieler"]):
                if token and s.get("token") == token:
                    index, mitglied = i, s
                    break
            if mitglied is None or mitglied.get("weg"):
                return {"raum": None}, "", 200
            war_host = bool(mitglied.get("host"))
            if raum.get("spiel") is None:
                raum["spieler"].pop(index)
                if raum.get("handicap"):
                    raum["handicap"].pop(mitglied.get("name"), None)
                if not raum["spieler"]:
                    ONLINE_RAEUME.pop(code, None)
                    return {"raum": None}, "", 200
            else:
                # Während und nach einem Spiel bleiben die Plätze erhalten,
                # damit die Spieler-Indizes stabil bleiben.
                mitglied["weg"] = True
                mitglied["host"] = False
                if not any(not s.get("weg") for s in raum["spieler"]):
                    ONLINE_RAEUME.pop(code, None)
                    return {"raum": None}, "", 200
            if war_host:
                frei = next((s for s in raum["spieler"] if not s.get("weg")), None)
                if frei:
                    frei["host"] = True
            raum["version"] += 1
            _, noch_da = online_mitglied(raum, token)
            return {"raum": copy.deepcopy(online_sicht(raum, token if noch_da else None))}, "", 200

        index, mitglied = online_mitglied(raum, token)
        if mitglied is None:
            return None, "Du bist nicht (mehr) in diesem Raum.", 403

        if typ == "handicap":
            if not mitglied.get("host"):
                return None, "Nur der Gastgeber kann das Handicap einstellen.", 403
            if raum.get("spiel") is not None:
                return None, "Das Handicap lässt sich nur vor dem Spiel ändern.", 409
            if raum["modus"] != "x01":
                return None, "Handicap gibt es nur bei X01.", 409
            daten = obj.get("handicap")
            if not isinstance(daten, dict):
                return None, "Die Handicap-Daten fehlen.", 400
            namen = [s["name"] for s in raum["spieler"] if not s.get("weg")]
            neu = {}
            for name in namen:
                wert = daten.get(name)
                if not isinstance(wert, dict):
                    continue
                start = wert.get("start")
                try:
                    start = int(start) if start not in (None, "", 0, "0") else None
                except Exception:
                    start = None
                if start is not None and (start < 2 or start >= 501):
                    start = None
                extra = wert.get("extraDarts")
                try:
                    extra = int(extra) if extra not in (None, "", 0, "0") else 0
                except Exception:
                    extra = 0
                extra = max(0, min(2, extra))
                if start is not None or extra > 0:
                    neu[name] = {"start": start, "extraDarts": extra}
            raum["handicap"] = neu
            if neu:
                raum["elo"] = False
            raum["version"] += 1
            return {"raum": copy.deepcopy(online_sicht(raum, token))}, "", 200

        if typ == "liga":
            if not mitglied.get("host"):
                return None, "Nur der Gastgeber kann die Liga verwalten.", 403
            liga = online_liga_sicher(raum)
            geaendert = False
            if obj.get("neu"):
                liga["spiele"] = []
                liga["saison"] = int(liga.get("saison", 1)) + 1
                liga["name"] = ""
                geaendert = True
            if "punkteSieg" in obj:
                try:
                    neu = 3 if int(obj.get("punkteSieg")) == 3 else 2
                except Exception:
                    neu = 2
                if liga.get("punkteSieg") != neu:
                    liga["punkteSieg"] = neu
                    geaendert = True
            if "name" in obj:
                neu_name = " ".join(str(obj.get("name") or "").split())[:32]
                if liga.get("name") != neu_name:
                    liga["name"] = neu_name
                    geaendert = True
            if geaendert:
                raum["version"] += 1
            return {"raum": copy.deepcopy(online_sicht(raum, token))}, "", 200

        if typ == "wochenliga":
            daten = obj.get("wochenliga")
            if not isinstance(daten, dict):
                return None, "Die Wochenliga-Daten fehlen.", 400
            woche = str(daten.get("woche") or "")[:10]
            if not woche:
                return None, "Die Woche fehlt.", 400
            try:
                punkte = max(0, int(daten.get("punkte") or 0))
            except Exception:
                punkte = 0
            stufe = str(daten.get("stufe") or "bronze")[:12]
            wl = online_wochenliga_sicher(raum)
            wl[mitglied["name"]] = {
                "name": mitglied["name"], "woche": woche, "punkte": punkte, "stufe": stufe
            }
            raum["version"] += 1
            return {"raum": copy.deepcopy(online_sicht(raum, token))}, "", 200

        if typ == "start":
            if not mitglied.get("host"):
                return None, "Nur der Gastgeber kann das Spiel starten.", 403
            spiel = obj.get("spiel")
            if not isinstance(spiel, dict) or not isinstance(spiel.get("spieler"), list):
                return None, "Die Spieldaten fehlen.", 400
            laufend = raum.get("spiel")
            if laufend is not None and laufend.get("sieger") is None:
                return None, "Das Spiel läuft noch.", 409
            if laufend is not None:
                # Neue Runde: Wer den Raum verlassen hat, fliegt raus.
                raum["spieler"] = [s for s in raum["spieler"] if not s.get("weg")]
                if not raum["spieler"]:
                    ONLINE_RAEUME.pop(code, None)
                    return None, "Der Raum ist leer.", 410
            if len(raum["spieler"]) < 2:
                return None, "Mindestens zwei Spieler müssen im Raum sein.", 409
            namen = [str(p.get("name") if isinstance(p, dict) else p) for p in spiel["spieler"]]
            if namen != [s["name"] for s in raum["spieler"]]:
                return None, "Die Spielerliste passt nicht zum Raum.", 409
            if spiel.get("modus") != raum["modus"]:
                return None, "Das Spiel passt nicht zum Raum.", 409
            if raum["modus"] == "elimination" and len(raum["spieler"]) < 3:
                return None, "Elimination braucht 3 bis 8 Spieler.", 409
            if raum["modus"] == "x01-teams" and len(raum["spieler"]) not in (4, 6):
                return None, "X01 Teams braucht 4 oder 6 Spieler (zwei Teams zu zweit oder zu dritt).", 409
            if raum.get("handicap"):
                if not isinstance(spiel.get("einstellungen"), dict) or spiel["einstellungen"].get("elo") is not False:
                    return None, "Handicap-Spiele sind ohne Elo.", 409
            for i, s in enumerate(raum["spieler"]):
                s["index"] = i
            raum["spiel"] = spiel
            raum["version"] += 1
            return {"raum": copy.deepcopy(online_sicht(raum, token))}, "", 200

        if typ == "stand":
            laufend = raum.get("spiel")
            if laufend is None:
                return None, "Es läuft kein Spiel.", 409
            if laufend.get("sieger") is not None:
                return None, "Das Spiel ist schon beendet.", 409
            spiel = obj.get("spiel")
            if not isinstance(spiel, dict) or spiel.get("id") != laufend.get("id"):
                return {"raum": copy.deepcopy(online_sicht(raum, token))}, "Die Spieldaten passen nicht zum Spiel.", 409
            if mitglied.get("index") != laufend.get("aktiv"):
                return None, "Du bist gerade nicht am Zug.", 403
            try:
                basis = int(obj.get("version"))
            except Exception:
                basis = -1
            if basis != raum["version"]:
                return {"raum": copy.deepcopy(online_sicht(raum, token)), "veraltet": True}, "Der Spielstand war nicht mehr aktuell.", 409
            raum["spiel"] = spiel
            if spiel.get("sieger") is not None:
                online_liga_erfassen(raum, spiel)
            raum["version"] += 1
            return {"raum": copy.deepcopy(online_sicht(raum, token))}, "", 200

        return None, "Unbekannte Aktion.", 400


# ---------- Live-Lobby (Beta) ----------

def live_code() -> str:
    return "".join(random.choice(ONLINE_ZEICHEN) for _ in range(6))


def live_saeubern() -> None:
    jetzt = time.time()
    for code in list(LIVE_LOBBYS.keys()):
        if jetzt - LIVE_LOBBYS[code].get("zuletzt", 0) > ONLINE_STUNDEN * 3600:
            LIVE_LOBBYS.pop(code, None)


def live_punkte(richtig, zeit_ms, dauer_ms) -> int:
    if not richtig:
        return 0
    dauer = max(1000, int(dauer_ms or 15000))
    anteil = max(0.0, min(1.0, 1.0 - max(0.0, float(zeit_ms or 0)) / dauer))
    return 100 + int(round(50 * anteil))


def live_mitglied(raum: dict, token: str):
    for i, s in enumerate(raum["spieler"]):
        if token and s.get("token") == token and not s.get("weg"):
            return i, s
    return -1, None


def live_frage_sicher(frage):
    if not isinstance(frage, dict):
        return None
    optionen = frage.get("optionen")
    if not isinstance(optionen, list) or len(optionen) != 4:
        return None
    optionen = [" ".join(str(o or "").split())[:60] for o in optionen]
    if any(not o for o in optionen):
        return None
    text = " ".join(str(frage.get("text") or "").split())[:160]
    if not text:
        return None
    try:
        richtig = int(frage.get("richtig"))
    except Exception:
        return None
    if richtig < 0 or richtig > 3:
        return None
    try:
        dauer = int(frage.get("dauer") or 15)
    except Exception:
        dauer = 15
    dauer = max(5, min(60, dauer))
    return {
        "id": str(frage.get("id") or "")[:20],
        "typ": str(frage.get("typ") or "quiz")[:16],
        "text": text,
        "optionen": optionen,
        "richtig": richtig,
        "dauer": dauer,
    }


def live_fortschritt(raum: dict) -> None:
    """Löst die Frage automatisch auf, wenn die Zeit abgelaufen ist oder alle geantwortet haben."""
    if raum.get("phase") != "frage" or not raum.get("frage"):
        return
    frage = raum["frage"]
    jetzt = time.time()
    aktiv = [s for s in raum["spieler"] if not s.get("weg")]
    if not aktiv:
        return
    # Der Gastgeber moderiert und muss nicht antworten; aufgelöst wird, sobald alle Gäste geantwortet haben.
    gaeste = [s for s in aktiv if not s.get("host")]
    if jetzt - (frage.get("startZeit") or jetzt) >= (frage.get("dauer", 15) + 1.5):
        raum["phase"] = "aufloesung"
        raum["version"] += 1
    elif gaeste and all(s.get("antwort") is not None for s in gaeste):
        raum["phase"] = "aufloesung"
        raum["version"] += 1


def live_sicht(raum: dict, token: str = None) -> dict:
    live_fortschritt(raum)
    ich, host = -1, False
    for i, s in enumerate(raum["spieler"]):
        if token and s.get("token") == token and not s.get("weg"):
            ich, host = i, bool(s.get("host"))
    phase = raum.get("phase") or "lobby"
    frage = raum.get("frage")
    oeffentlich = None
    rest_ms = 0
    if frage:
        oeffentlich = {
            "id": frage.get("id"), "typ": frage.get("typ"), "text": frage.get("text"),
            "optionen": list(frage.get("optionen") or []), "dauer": frage.get("dauer"),
        }
        if phase == "aufloesung":
            oeffentlich["richtig"] = frage.get("richtig")
        if phase == "frage":
            start = frage.get("startZeit") or 0
            rest_ms = max(0, int((start + (frage.get("dauer") or 15) - time.time()) * 1000))
    spieler = []
    for s in raum["spieler"]:
        if s.get("weg"):
            continue
        e = {
            "name": s["name"], "punkte": int(s.get("punkte") or 0),
            "host": bool(s.get("host")), "hat": s.get("antwort") is not None,
        }
        if phase == "aufloesung":
            e["wahl"] = s.get("antwort")
            e["letztePunkte"] = int(s.get("letztePunkte") or 0)
        spieler.append(e)
    sortiert = sorted(spieler, key=lambda p: (-p["punkte"], p["name"].lower()))
    return {
        "code": raum["code"], "version": raum["version"], "ich": ich, "host": host,
        "phase": phase, "runde": int(raum.get("runde") or 0), "gesamt": int(raum.get("gesamt") or 8),
        "frage": oeffentlich, "restMs": rest_ms, "spieler": spieler,
        "rangliste": [{"name": p["name"], "punkte": p["punkte"], "platz": i + 1} for i, p in enumerate(sortiert)],
    }


def live_erstellen(obj: dict):
    name = online_name(obj.get("name"))
    if not name:
        return None, "Bitte deinen Namen eingeben.", 400
    token = online_token()
    with ONLINE_SPERRE:
        live_saeubern()
        if len(LIVE_LOBBYS) >= LIVE_MAX:
            aeltester = min(LIVE_LOBBYS.values(), key=lambda r: r.get("zuletzt", 0))
            LIVE_LOBBYS.pop(aeltester["code"], None)
        code = live_code()
        while code in LIVE_LOBBYS or code in ONLINE_RAEUME:
            code = live_code()
        jetzt = time.time()
        raum = {
            "code": code, "version": 1, "erstellt": jetzt, "zuletzt": jetzt,
            "phase": "lobby", "runde": 0, "gesamt": 8, "frage": None,
            "spieler": [{"name": name, "token": token, "host": True, "weg": False, "punkte": 0, "antwort": None, "letztePunkte": 0}],
        }
        LIVE_LOBBYS[code] = raum
        return {"code": code, "token": token, "lobby": copy.deepcopy(live_sicht(raum, token))}, "", 200


def live_beitreten(code: str, obj: dict):
    name = online_name(obj.get("name"))
    if not name:
        return None, "Bitte deinen Namen eingeben.", 400
    with ONLINE_SPERRE:
        live_saeubern()
        raum = LIVE_LOBBYS.get(code)
        if not raum:
            return None, "Lobby nicht gefunden. Prüfe den Code.", 404
        live_fortschritt(raum)
        if raum.get("phase") in ("frage", "aufloesung"):
            return None, "Die Runde läuft schon. Warte auf die nächste Frage.", 409
        if any(s["name"].lower() == name.lower() and not s.get("weg") for s in raum["spieler"]):
            return None, "Der Name ist schon vergeben. Bitte wähle einen anderen.", 409
        if len([s for s in raum["spieler"] if not s.get("weg")]) >= LIVE_SPIELER_MAX:
            return None, "Die Lobby ist voll (höchstens 16 Spieler).", 409
        token = online_token()
        raum["spieler"].append({"name": name, "token": token, "host": False, "weg": False, "punkte": 0, "antwort": None, "letztePunkte": 0})
        raum["version"] += 1
        raum["zuletzt"] = time.time()
        return {"token": token, "lobby": copy.deepcopy(live_sicht(raum, token))}, "", 200


def live_raum_oeffnen(code: str, token: str):
    with ONLINE_SPERRE:
        live_saeubern()
        raum = LIVE_LOBBYS.get(code)
        if not raum:
            return None, "Die Lobby wurde geschlossen.", 404
        if token:
            _, mitglied = live_mitglied(raum, token)
            if mitglied is None:
                return None, "Du bist nicht mehr in dieser Lobby.", 403
        raum["zuletzt"] = time.time()
        return {"lobby": copy.deepcopy(live_sicht(raum, token or None))}, "", 200


def live_aktion(code: str, obj: dict):
    token = str(obj.get("token") or "")
    typ = str(obj.get("typ") or "")
    with ONLINE_SPERRE:
        live_saeubern()
        raum = LIVE_LOBBYS.get(code)
        if not raum:
            return None, "Die Lobby wurde geschlossen.", 404
        raum["zuletzt"] = time.time()
        live_fortschritt(raum)
        if typ == "verlassen":
            for s in raum["spieler"]:
                if s.get("token") == token and not s.get("weg"):
                    war_host = bool(s.get("host"))
                    s["weg"] = True
                    s["host"] = False
                    if not any(not x.get("weg") for x in raum["spieler"]):
                        LIVE_LOBBYS.pop(code, None)
                        return {"lobby": None}, "", 200
                    if war_host:
                        frei = next((x for x in raum["spieler"] if not x.get("weg")), None)
                        if frei:
                            frei["host"] = True
                    raum["version"] += 1
                    break
            lebendig = any(s.get("token") == token and not s.get("weg") for s in raum["spieler"])
            return {"lobby": copy.deepcopy(live_sicht(raum, token if lebendig else None))}, "", 200
        index, mitglied = live_mitglied(raum, token)
        if mitglied is None:
            return None, "Du bist nicht (mehr) in dieser Lobby.", 403
        if typ == "antwort":
            if raum.get("phase") != "frage" or not raum.get("frage"):
                return None, "Gerade läuft keine Frage.", 409
            if mitglied.get("antwort") is not None:
                return {"lobby": copy.deepcopy(live_sicht(raum, token))}, "", 200
            try:
                wahl = int(obj.get("wahl"))
            except Exception:
                wahl = -1
            if wahl < 0 or wahl > 3:
                return None, "Ungültige Antwort.", 400
            frage = raum["frage"]
            jetzt = time.time()
            verstrichen = max(0.0, jetzt - (frage.get("startZeit") or jetzt))
            dauer = float(frage.get("dauer") or 15)
            if verstrichen > dauer + 1.5:
                raum["phase"] = "aufloesung"
                raum["version"] += 1
                return {"lobby": copy.deepcopy(live_sicht(raum, token))}, "", 200
            richtig = wahl == frage.get("richtig")
            punkte = live_punkte(richtig, int(verstrichen * 1000), int(dauer * 1000)) if richtig else 0
            mitglied["antwort"] = wahl
            mitglied["letztePunkte"] = punkte
            mitglied["punkte"] = int(mitglied.get("punkte") or 0) + punkte
            raum["version"] += 1
            live_fortschritt(raum)
            return {"lobby": copy.deepcopy(live_sicht(raum, token))}, "", 200
        if not mitglied.get("host"):
            return None, "Nur der Gastgeber kann das steuern.", 403
        if typ == "schliessen":
            # Der Gastgeber schließt die Lobby für alle.
            LIVE_LOBBYS.pop(code, None)
            return {"lobby": None}, "", 200
        if typ == "start":
            if raum.get("phase") not in ("lobby", "ende", "aufloesung"):
                return None, "Die Runde läuft noch.", 409
            frage = live_frage_sicher(obj.get("frage"))
            if frage is None:
                return None, "Die Frage ist ungültig.", 400
            if raum.get("phase") == "ende":
                raum["runde"] = 0
                for s in raum["spieler"]:
                    s["punkte"] = 0
            for s in raum["spieler"]:
                s["antwort"] = None
                s["letztePunkte"] = 0
            try:
                gesamt = int(obj.get("gesamt") or raum.get("gesamt") or 8)
            except Exception:
                gesamt = 8
            raum["gesamt"] = max(1, min(20, gesamt))
            try:
                runde = int(obj.get("runde") or (int(raum.get("runde") or 0) + 1))
            except Exception:
                runde = int(raum.get("runde") or 0) + 1
            raum["runde"] = max(1, runde)
            frage["startZeit"] = time.time()
            raum["frage"] = frage
            raum["phase"] = "frage"
            raum["version"] += 1
            return {"lobby": copy.deepcopy(live_sicht(raum, token))}, "", 200
        if typ == "aufloesen":
            if raum.get("phase") == "frage":
                raum["phase"] = "aufloesung"
                raum["version"] += 1
            return {"lobby": copy.deepcopy(live_sicht(raum, token))}, "", 200
        if typ == "weiter":
            if raum.get("phase") not in ("aufloesung", "frage"):
                return None, "Es gibt nichts aufzulösen.", 409
            raum["phase"] = "lobby"
            raum["frage"] = None
            for s in raum["spieler"]:
                s["antwort"] = None
                s["letztePunkte"] = 0
            raum["version"] += 1
            return {"lobby": copy.deepcopy(live_sicht(raum, token))}, "", 200
        if typ == "ende":
            raum["phase"] = "ende"
            raum["frage"] = None
            raum["version"] += 1
            return {"lobby": copy.deepcopy(live_sicht(raum, token))}, "", 200
        if typ == "nochmal":
            raum["phase"] = "lobby"
            raum["frage"] = None
            raum["runde"] = 0
            for s in raum["spieler"]:
                s["punkte"] = 0
                s["antwort"] = None
                s["letztePunkte"] = 0
            raum["version"] += 1
            return {"lobby": copy.deepcopy(live_sicht(raum, token))}, "", 200
        return None, "Unbekannte Aktion.", 400


def jpeg_antwort(handler, bild, qualitaet: int = 82) -> None:
    ok, buf = cv2.imencode(".jpg", bild, [int(cv2.IMWRITE_JPEG_QUALITY), int(qualitaet)])
    if not ok:
        handler._json({"fehler": "Bild konnte nicht erzeugt werden."}, 500)
        return
    daten = buf.tobytes()
    handler.send_response(200)
    handler.send_header("Content-Type", "image/jpeg")
    handler.send_header("Content-Length", str(len(daten)))
    handler.send_header("Cache-Control", "no-store")
    handler.end_headers()
    handler.wfile.write(daten)


class Handler(BaseHTTPRequestHandler):
    server_version = "FlightBull/" + VERSION
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        pass

    # ---------- Hilfen ----------
    def _json(self, obj, status: int = 200) -> None:
        daten = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(daten)))
        self.send_header("Cache-Control", "no-store")
        if getattr(self, "_cors", False):
            # Nur die Online-Endpunkte dürfen von anderen Geräten/Seiten aus zugreifen.
            self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        try:
            self.wfile.write(daten)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _fehler(self, text: str, status: int = 400) -> None:
        self._json({"fehler": text}, status)

    def _online(self, ergebnis) -> None:
        daten, fehler, status = ergebnis
        antwort = {"ok": not fehler}
        if fehler:
            antwort["fehler"] = fehler
        if daten:
            antwort.update(daten)
        self._json(antwort, status)

    def do_OPTIONS(self):
        pfad = self.path.split("?")[0]
        self.send_response(204)
        if pfad.startswith("/api/online/"):
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Max-Age", "600")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _body_json(self):
        roh = getattr(self, "_roh", None)
        if roh is None:
            try:
                laenge = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                return None, "Ungültige Länge."
            if laenge <= 0 or laenge > MAX_BODY:
                return None, "Die Anfrage ist leer oder zu groß."
            try:
                roh = self.rfile.read(laenge)
            except Exception:
                return None, "Die Anfrage konnte nicht gelesen werden."
            self._roh = roh
        if not roh:
            return None, "Die Anfrage ist leer."
        try:
            return json.loads(roh.decode("utf-8")), ""
        except Exception:
            return None, "Die Anfrage enthält kein gültiges JSON."

    def _static(self, pfad: str) -> None:
        dateien = {
            "/": ("index.html", "text/html; charset=utf-8"),
            "/index.html": ("index.html", "text/html; charset=utf-8"),
            "/logik.js": ("logik.js", "text/javascript; charset=utf-8"),
            "/lokal.js": ("lokal.js", "text/javascript; charset=utf-8"),
            "/ui.js": ("ui.js", "text/javascript; charset=utf-8"),
            "/wurf.js": ("wurf.js", "text/javascript; charset=utf-8"),
            "/zuschauer": ("zuschauer.html", "text/html; charset=utf-8"),
            "/zuschauer.html": ("zuschauer.html", "text/html; charset=utf-8"),
            "/manifest.webmanifest": ("manifest.webmanifest", "application/manifest+json; charset=utf-8"),
            "/sw.js": ("sw.js", "text/javascript; charset=utf-8"),
            "/icons/icon-192.png": ("icons/icon-192.png", "image/png"),
            "/icons/icon-512.png": ("icons/icon-512.png", "image/png"),
            "/logo.svg": ("flightbull-mark-white.svg", "image/svg+xml"),
            "/logo-mono.svg": ("flightbull-mark-white.svg", "image/svg+xml"),
            "/flightbull-app-icon.svg": ("flightbull-app-icon.svg", "image/svg+xml"),
            "/flightbull-android-foreground.svg": ("flightbull-android-foreground.svg", "image/svg+xml"),
            "/flightbull-mark-white.svg": ("flightbull-mark-white.svg", "image/svg+xml"),
            "/flightbull-logo-white.svg": ("flightbull-logo-white.svg", "image/svg+xml"),
            "/flightbull-logo-dark-bg.svg": ("flightbull-logo-dark-bg.svg", "image/svg+xml"),
        }
        eintrag = dateien.get(pfad)
        if not eintrag and pfad.startswith("/fonts/"):
            basis = (WEB / "fonts").resolve()
            ziel = (basis / unquote(pfad[len("/fonts/"):])).resolve()
            if basis in ziel.parents and ziel.is_file() and ziel.suffix.lower() == ".woff2":
                daten = ziel.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "font/woff2")
                self.send_header("Content-Length", str(len(daten)))
                self.send_header("Cache-Control", "public, max-age=86400")
                self.end_headers()
                try:
                    self.wfile.write(daten)
                except (BrokenPipeError, ConnectionResetError):
                    pass
                return
            self._fehler("Nicht gefunden.", 404)
            return
        if not eintrag and pfad.startswith("/avatars/"):
            basis = (WEB / "avatars").resolve()
            ziel = (basis / unquote(pfad[len("/avatars/"):])).resolve()
            if basis in ziel.parents and ziel.is_file() and ziel.suffix.lower() == ".svg" and ".." not in ziel.parts[len(basis.parts):]:
                daten = ziel.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "image/svg+xml")
                self.send_header("Content-Length", str(len(daten)))
                self.send_header("Cache-Control", "public, max-age=86400")
                self.end_headers()
                try:
                    self.wfile.write(daten)
                except (BrokenPipeError, ConnectionResetError):
                    pass
                return
            self._fehler("Nicht gefunden.", 404)
            return
        if not eintrag and pfad.startswith("/pose/"):
            # Lokale Pose-Erkennung für die Wurf-Analyse (MediaPipe Tasks Vision).
            basis = (WEB / "pose").resolve()
            ziel = (basis / unquote(pfad[len("/pose/"):])).resolve()
            typen = {
                ".mjs": "text/javascript; charset=utf-8",
                ".js": "text/javascript; charset=utf-8",
                ".wasm": "application/wasm",
                ".task": "application/octet-stream",
                ".txt": "text/plain; charset=utf-8",
            }
            if basis in ziel.parents and ziel.is_file() and ziel.suffix.lower() in typen and ".." not in ziel.parts[len(basis.parts):]:
                daten = ziel.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", typen[ziel.suffix.lower()])
                self.send_header("Content-Length", str(len(daten)))
                self.send_header("Cache-Control", "public, max-age=86400")
                self.end_headers()
                try:
                    self.wfile.write(daten)
                except (BrokenPipeError, ConnectionResetError):
                    pass
                return
            self._fehler("Nicht gefunden.", 404)
            return
        if not eintrag and pfad.startswith("/designs/"):
            # Galerie der Design-Screenshots (Projektordner designs/).
            basis = (BASIS / "designs").resolve()
            ziel = (basis / unquote(pfad[len("/designs/"):])).resolve()
            typen = {
                ".html": "text/html; charset=utf-8",
                ".png": "image/png",
                ".jpg": "image/jpeg",
                ".jpeg": "image/jpeg",
                ".svg": "image/svg+xml",
                ".css": "text/css; charset=utf-8",
                ".js": "text/javascript; charset=utf-8",
                ".json": "application/json; charset=utf-8",
            }
            if basis in ziel.parents and ziel.is_file() and ziel.suffix.lower() in typen:
                daten = ziel.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", typen[ziel.suffix.lower()])
                self.send_header("Content-Length", str(len(daten)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                try:
                    self.wfile.write(daten)
                except (BrokenPipeError, ConnectionResetError):
                    pass
                return
            self._fehler("Nicht gefunden.", 404)
            return
        if not eintrag:
            if pfad == "/favicon.ico":
                self.send_response(204)
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            self._fehler("Nicht gefunden.", 404)
            return
        name, typ = eintrag
        ziel = WEB / name
        if not ziel.exists():
            self._fehler("Die Datei %s fehlt. Bitte den Ordner web neben die App legen." % name, 500)
            return
        daten = ziel.read_bytes()
        komprimieren = any(t in typ for t in ("text/", "javascript", "json", "svg+xml")) and "gzip" in (self.headers.get("Accept-Encoding") or "").lower()
        if komprimieren:
            daten = gzip.compress(daten, compresslevel=6)
        self.send_response(200)
        self.send_header("Content-Type", typ)
        if komprimieren:
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", "Accept-Encoding")
        self.send_header("Content-Length", str(len(daten)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            self.wfile.write(daten)
        except (BrokenPipeError, ConnectionResetError):
            pass

    # ---------- GET ----------
    def do_GET(self):
        pfad = self.path.split("?")[0]
        self._cors = pfad.startswith("/api/online/")
        if pfad == "/api/online/status":
            with ONLINE_SPERRE:
                online_saeubern()
                anzahl = len(ONLINE_RAEUME)
            self._online(({"online": True, "version": VERSION, "raeume": anzahl}, "", 200))
            return
        if pfad.startswith("/api/online/live/"):
            teile = [unquote(t) for t in pfad[len("/api/online/live/"):].split("/") if t]
            if len(teile) == 1:
                code = teile[0].upper()
                token = ""
                if "?" in self.path:
                    try:
                        token = (parse_qs(self.path.split("?", 1)[1]).get("token") or [""])[0]
                    except Exception:
                        token = ""
                daten, fehler, status = live_raum_oeffnen(code, token)
                if status == 404 and token:
                    # Bereits geschlossene Lobby: sauberer 200-Abschluss statt 404-Netzwerkzeile im Browser.
                    self._online(({"geschlossen": True}, fehler, 200))
                else:
                    self._online((daten, fehler, status))
                return
            self._online((None, "Nicht gefunden.", 404))
            return
        if pfad.startswith("/api/online/raum/"):
            teile = [unquote(t) for t in pfad[len("/api/online/raum/"):].split("/") if t]
            if len(teile) == 1:
                code = teile[0].upper()
                token = ""
                if "?" in self.path:
                    try:
                        token = (parse_qs(self.path.split("?", 1)[1]).get("token") or [""])[0]
                    except Exception:
                        token = ""
                self._online(online_raum_oeffnen(code, token))
                return
            self._online((None, "Nicht gefunden.", 404))
            return
        if pfad.startswith("/api/online/"):
            self._online((None, "Nicht gefunden.", 404))
            return
        if pfad == "/api/zuschauer/status":
            daten = daten_laden()
            spiel = zuschauer_spiel(daten)
            self._json({"ok": True, "version": VERSION, "aktiv": spiel is not None, "spiel": spiel})
            return
        if pfad == "/api/state":
            self._json(daten_laden())
            return
        if pfad == "/api/info":
            s = kamera_status()
            try:
                anzahl = len(list(SICHERUNGEN.glob("*.json")))
            except Exception:
                anzahl = 0
            ip = lan_ip()
            port = self.server.server_address[1]
            handy_url = "http://%s:%d/" % (ip, port) if ip else ""
            self._json(
                {
                    "pfad": str(DATEN),
                    "datei": str(DATEI),
                    "version": VERSION,
                    "warnung": WARNUNG,
                    "sicherungen": anzahl,
                    "kamera": s,
                    "handy_url": handy_url,
                    "zuschauer_url": (handy_url + "zuschauer") if handy_url else "",
                }
            )
            return
        if pfad in ("/api/scorer/status", "/api/scorer/vorschau", "/api/scorer/kalibrierblatt"):
            try:
                q = parse_qs(self.path.split("?", 1)[1]) if "?" in self.path else {}
            except Exception:
                q = {}
            ziel = (q.get("url") or [""])[0]
            if pfad == "/api/scorer/status":
                status, _typ, roh, fehler = scorer_proxy(ziel, "/api/status", timeout=4.0)
                obj = None
                if not fehler:
                    try:
                        obj = json.loads(roh.decode("utf-8"))
                    except Exception:
                        obj = None
                if status == 200 and isinstance(obj, dict):
                    self._json(obj, 200)
                else:
                    text = (obj.get("fehler") if isinstance(obj, dict) and obj.get("fehler") else "") or fehler or "Scorer nicht erreichbar."
                    self._json({"ok": False, "fehler": str(text)}, 200)
                return
            if pfad == "/api/scorer/vorschau":
                status, typ, roh, fehler = scorer_proxy(ziel, "/api/vorschau", timeout=12.0)
                if status == 200 and roh:
                    self.send_response(200)
                    self.send_header("Content-Type", typ or "image/jpeg")
                    self.send_header("Content-Length", str(len(roh)))
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    try:
                        self.wfile.write(roh)
                    except (BrokenPipeError, ConnectionResetError):
                        pass
                else:
                    self._json({"ok": False, "fehler": fehler or "Vorschau nicht verfügbar."}, 200)
                return
            status, typ, roh, fehler = scorer_proxy(ziel, "/api/kalibrierblatt", timeout=8.0)
            if status == 200 and roh:
                self.send_response(200)
                self.send_header("Content-Type", typ or "application/octet-stream")
                self.send_header("Content-Length", str(len(roh)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                try:
                    self.wfile.write(roh)
                except (BrokenPipeError, ConnectionResetError):
                    pass
            else:
                self._json({"ok": False, "fehler": fehler or "Kalibrierblatt nicht verfügbar."}, 200)
            return
        if pfad == "/api/kamera/live":
            if not KAMERA_MODUL:
                self._fehler("Die Kamera-Auswertung ist nicht verfügbar.", 503)
                return
            q = parse_qs(urlparse(self.path).query)
            geraet_roh = (q.get("geraet") or [""])[0]
            gi = {"id": geraet_roh, "name": ""} if geraet_roh else None
            if gi:
                geraet_alt_uebernehmen(gi)
            H, info = kalibrierung_laden(gi)
            if H is None:
                self._fehler("Das Board ist noch nicht eingerichtet.")
                return
            referenz = referenz_laden(gi)
            if referenz is None:
                self._fehler("Es gibt noch keine Referenz vom leeren Board.")
                return
            try:
                ok, roh = cv2.imencode(".jpg", referenz, [int(cv2.IMWRITE_JPEG_QUALITY), 88])
                if not ok:
                    raise RuntimeError("Referenz konnte nicht gelesen werden.")
                daten_url = "data:image/jpeg;base64," + base64.b64encode(roh.tobytes()).decode("ascii")
            except Exception:
                self._fehler("Die Referenz konnte nicht gelesen werden.", 500)
                return
            hoehe, breite = referenz.shape[:2]
            antwort = {
                "ok": True,
                "H": H.tolist(),
                "aufloesung": (info or {}).get("aufloesung"),
                "kalibrierung": (info or {}).get("zeit", ""),
                "referenz": {
                    "bild": daten_url,
                    "zeit": referenz_datum(gi),
                    "aufloesung": [breite, hoehe],
                },
            }
            if gi:
                alt_gi = (info or {}).get("geraet") if isinstance(info, dict) else None
                antwort["geraet"] = {
                    "id": gi["id"],
                    "name": (str(alt_gi.get("name") or "") if isinstance(alt_gi, dict) else ""),
                }
            self._json(antwort)
            return
        if pfad == "/api/kamera/status":
            q = parse_qs(urlparse(self.path).query)
            geraet_roh = (q.get("geraet") or [""])[0]
            gi = {"id": geraet_roh, "name": ""} if geraet_roh else None
            if gi:
                geraet_alt_uebernehmen(gi)
            self._json(kamera_status(gi))
            return
        if pfad == "/api/kamera/letzte":
            if LETZTES_BILD.exists():
                try:
                    daten = LETZTES_BILD.read_bytes()
                    self.send_response(200)
                    self.send_header("Content-Type", "image/jpeg")
                    self.send_header("Content-Length", str(len(daten)))
                    self.send_header("Cache-Control", "no-store")
                    self.end_headers()
                    self.wfile.write(daten)
                    return
                except Exception:
                    pass
            self._fehler("Noch kein Bild.", 404)
            return
        if pfad == "/api/kamera/bild":
            if not KAMERA_MODUL:
                self._fehler("Die Kamera-Bibliothek fehlt.", 503)
                return
            bild, fehler = bild_holen(4.0)
            if bild is None:
                self._fehler(fehler, 503)
                return
            jpeg_antwort(self, bild, 84)
            return
        if pfad == "/api/kamera/vorschau":
            self._vorschau()
            return
        self._static(pfad)

    def _vorschau(self):
        if not KAMERA_MODUL:
            self._fehler("Die Kamera-Bibliothek fehlt.", 503)
            return
        KAM.starten()
        erst, _ = KAM.warte(0, 4.5)
        if erst is None:
            self._fehler(KAM.status().get("fehler") or "Kein Kamerabild.", 503)
            return
        self.send_response(200)
        self.send_header("Content-Type", "multipart/x-mixed-replace; boundary=frame")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True
        nummer = 0
        try:
            while True:
                if nummer == 0:
                    bild = erst
                else:
                    bild, _ = KAM.warte(nummer, 3.0)
                if bild is None:
                    break
                nummer = KAM.nummer()
                ok, buf = cv2.imencode(".jpg", bild, [int(cv2.IMWRITE_JPEG_QUALITY), 72])
                if not ok:
                    continue
                daten = buf.tobytes()
                self.wfile.write(b"--frame\r\nContent-Type: image/jpeg\r\nContent-Length: %d\r\n\r\n" % len(daten))
                self.wfile.write(daten)
                self.wfile.write(b"\r\n")
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass

    # ---------- POST ----------
    def do_POST(self):
        pfad = self.path.split("?")[0]
        self._cors = pfad.startswith("/api/online/")
        # Body einmal lesen, sonst bleiben Reste in der Keep-Alive-Verbindung.
        try:
            laenge = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            laenge = 0
        if laenge > MAX_BODY:
            self.close_connection = True
            self._fehler("Die Anfrage ist zu groß.", 413)
            return
        try:
            self._roh = self.rfile.read(laenge) if laenge > 0 else b""
        except Exception:
            self.close_connection = True
            self._fehler("Die Anfrage konnte nicht gelesen werden.")
            return
        if pfad == "/api/scorer/api":
            try:
                obj = json.loads(self._roh.decode("utf-8") or "{}") if self._roh else {}
            except Exception:
                obj = {}
            if not isinstance(obj, dict):
                obj = {}
            ziel = str(obj.get("url") or "")
            ziel_pfad = str(obj.get("pfad") or "")
            methode = "POST" if str(obj.get("methode") or "GET").upper() == "POST" else "GET"
            if ziel_pfad not in ("/api/kalibrieren", "/api/referenz", "/api/testwurf", "/api/messwerte"):
                self._json({"ok": False, "status": 0, "fehler": "Unbekannter Scorer-Endpunkt."}, 200)
                return
            timeout = 40.0 if ziel_pfad == "/api/messwerte" else (20.0 if ziel_pfad in ("/api/kalibrieren", "/api/referenz", "/api/testwurf") else 8.0)
            status, _typ, roh, fehler = scorer_proxy(ziel, ziel_pfad, methode, obj.get("body"), timeout)
            if fehler:
                self._json({"ok": False, "status": 0, "fehler": fehler}, 200)
                return
            try:
                daten = json.loads(roh.decode("utf-8"))
            except Exception:
                daten = {"ok": False, "fehler": "Ungültige Antwort vom Scorer."}
            self._json({"ok": True, "status": status, "daten": daten}, 200)
            return
        if pfad == "/api/state":
            obj, fehler = self._body_json()
            if fehler:
                self._fehler(fehler)
                return
            if not isinstance(obj, dict) or "version" not in obj:
                self._fehler("Die Spieldaten sind ungültig.")
                return
            try:
                daten_speichern(obj)
            except Exception as e:
                protokoll("Speichern fehlgeschlagen:\n" + traceback.format_exc())
                self._fehler("Speichern fehlgeschlagen: %s" % e, 500)
                return
            self._json({"ok": True})
            return

        if pfad == "/api/online/live":
            obj, fehler = self._body_json()
            if fehler or not isinstance(obj, dict):
                self._online((None, fehler or "Ungültige Anfrage.", 400))
                return
            self._online(live_erstellen(obj))
            return

        if pfad.startswith("/api/online/live/"):
            teile = [unquote(t) for t in pfad[len("/api/online/live/"):].split("/") if t]
            if len(teile) == 2 and teile[1] in ("beitreten", "aktion"):
                obj, fehler = self._body_json()
                if fehler or not isinstance(obj, dict):
                    self._online((None, fehler or "Ungültige Anfrage.", 400))
                    return
                code = teile[0].upper()
                if teile[1] == "beitreten":
                    self._online(live_beitreten(code, obj))
                else:
                    ergebnis = live_aktion(code, obj)
                    if ergebnis[2] == 404 and str(obj.get("token") or ""):
                        ergebnis = ({"geschlossen": True}, ergebnis[1], 200)
                    self._online(ergebnis)
                return
            self._online((None, "Nicht gefunden.", 404))
            return

        if pfad == "/api/online/raum":
            obj, fehler = self._body_json()
            if fehler or not isinstance(obj, dict):
                self._online((None, fehler or "Ungültige Anfrage.", 400))
                return
            self._online(online_erstellen(obj))
            return

        if pfad.startswith("/api/online/raum/"):
            teile = [unquote(t) for t in pfad[len("/api/online/raum/"):].split("/") if t]
            if len(teile) == 2 and teile[1] in ("beitreten", "aktion"):
                obj, fehler = self._body_json()
                if fehler or not isinstance(obj, dict):
                    self._online((None, fehler or "Ungültige Anfrage.", 400))
                    return
                code = teile[0].upper()
                if teile[1] == "beitreten":
                    self._online(online_beitreten(code, obj))
                else:
                    self._online(online_aktion(code, obj))
                return
            self._online((None, "Nicht gefunden.", 404))
            return

        if pfad.startswith("/api/online/"):
            self._online((None, "Nicht gefunden.", 404))
            return

        if not KAMERA_MODUL and pfad.startswith("/api/kamera/"):
            self._fehler("Die Kamera ist nicht verfügbar. Ist opencv installiert?", 503)
            return

        if pfad == "/api/kamera/quelle":
            obj, fehler = self._body_json()
            if fehler:
                self._fehler(fehler)
                return
            art = obj.get("art")
            if art not in ("webcam", "handy", "usb"):
                self._fehler("Unbekannte Kamera-Quelle.")
                return
            url = str(obj.get("url") or "").strip()
            if art == "handy" and not (url.startswith("http://") or url.startswith("https://")):
                self._fehler("Bitte eine Adresse mit http:// oder https:// eintragen.")
                return
            try:
                index = max(0, min(9, int(obj.get("index", 0))))
            except Exception:
                index = 0
            KAM.quelle_setzen(art, index, url)
            self._json({"ok": True, "kamera": kamera_status()})
            return

        if pfad == "/api/kamera/suchen":
            try:
                obj, _ = self._body_json()
            except Exception:
                obj = None
            if not isinstance(obj, dict):
                obj = {}
            art = obj.get("art") or KAM.quelle().get("art")
            if art not in ("webcam", "usb"):
                self._fehler("Die Kamerasuche gilt nur für Webcam und Handy per USB.")
                return
            erg = KAM.suchen(art)
            erg["kamera"] = kamera_status()
            self._json(erg)
            return

        if pfad == "/api/kamera/testen":
            q = KAM.quelle()
            if q.get("art") in ("webcam", "usb"):
                erg = KAM.suchen(q.get("art"))
                if erg.get("ok"):
                    KAM.starten()
                    bild, _ = KAM.warte(0, 5.0)
                else:
                    bild = None
            else:
                KAM.starten()
                bild, _ = KAM.warte(0, 5.0)
            self._json({"ok": bild is not None, "kameras": KAM.kameras(), "kamera": kamera_status()})
            return

        if pfad == "/api/kamera/stoppen":
            KAM.stoppen()
            self._json({"ok": True, "kamera": kamera_status()})
            return

        if pfad == "/api/kamera/einrichten":
            obj, fehler = self._body_json()
            if fehler:
                self._fehler(fehler)
                return
            if not isinstance(obj, dict):
                self._fehler("Die Anfrage ist ungültig.")
                return
            punkte = obj.get("punkte")
            if obj.get("bild"):
                bild, fehler_bild = bild_aus_daten(obj.get("bild"))
            else:
                bild, fehler_bild = bild_holen(4.0)
            try:
                H = vision.kalibrieren(punkte)
            except Exception as e:
                self._fehler(str(e), 400)
                return
            if bild is None:
                self._fehler(fehler_bild or "Kein Kamerabild.", 503)
                return
            hoehe, breite = bild.shape[:2]
            gi = geraet_info(obj.get("geraet"))
            info = {
                "H": H.tolist(),
                "punkte": punkte,
                "zeit": datetime.datetime.now().isoformat(timespec="seconds"),
                "aufloesung": [breite, hoehe],
            }
            if gi:
                info["geraet"] = gi
            pfade = geraet_pfade(gi)
            try:
                if pfade:
                    pfade["ordner"].mkdir(parents=True, exist_ok=True)
                    atomar_schreiben(pfade["kalibrierung"], json.dumps(info, ensure_ascii=False, indent=1))
                    for p in (pfade["referenz"], pfade["referenz_info"], pfade["markiert"]):
                        try:
                            p.unlink(missing_ok=True)
                        except Exception:
                            pass
                atomar_schreiben(KALIBRIERUNG, json.dumps(info, ensure_ascii=False, indent=1))
                for p in (REFERENZ, REFERENZ_INFO):
                    try:
                        p.unlink(missing_ok=True)
                    except Exception:
                        pass
            except Exception as e:
                self._fehler("Die Kalibrierung konnte nicht gespeichert werden: %s" % e, 500)
                return
            try:
                markiert = bild.copy()
                for i, (x, y) in enumerate(punkte):
                    cv2.circle(markiert, (int(x), int(y)), 7, (0, 215, 255), 2)
                    cv2.putText(markiert, str(i + 1), (int(x) + 9, int(y) - 9),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 215, 255), 2)
                cv2.imwrite(str(KAMERA / "kalibrierung.jpg"), markiert)
                if pfade:
                    cv2.imwrite(str(pfade["markiert"]), markiert)
            except Exception:
                pass
            self._json({"ok": True, "kamera": kamera_status(gi), "geraet": gi})
            return

        if pfad == "/api/kamera/referenz":
            obj = {}
            if getattr(self, "_roh", None):
                try:
                    roh_obj, _ = self._body_json()
                    if isinstance(roh_obj, dict):
                        obj = roh_obj
                except Exception:
                    obj = {}
            gi = geraet_info(obj.get("geraet"))
            if gi:
                geraet_alt_uebernehmen(gi)
            if obj.get("bild"):
                bild, fehler = bild_aus_daten(obj.get("bild"))
            else:
                bild, fehler = bild_holen(4.0)
            if bild is None:
                self._fehler(fehler or "Kein Kamerabild.", 503)
                return
            H, _ = kalibrierung_laden(gi)
            if H is None:
                self._fehler("Bitte zuerst das Board einrichten (vier Punkte tippen).")
                return
            info = {"zeit": datetime.datetime.now().isoformat(timespec="seconds")}
            if gi:
                info["geraet"] = gi
            pfade = geraet_pfade(gi)
            try:
                if pfade:
                    pfade["ordner"].mkdir(parents=True, exist_ok=True)
                    cv2.imwrite(str(pfade["referenz"]), bild)
                    atomar_schreiben(pfade["referenz_info"], json.dumps(info, ensure_ascii=False))
                cv2.imwrite(str(REFERENZ), bild)
                atomar_schreiben(REFERENZ_INFO, json.dumps(info, ensure_ascii=False))
            except Exception as e:
                self._fehler("Die Referenz konnte nicht gespeichert werden: %s" % e, 500)
                return
            self._json({"ok": True, "kamera": kamera_status(gi), "geraet": gi})
            return

        if pfad == "/api/kamera/zuruecksetzen":
            obj = {}
            if getattr(self, "_roh", None):
                try:
                    roh_obj, _ = self._body_json()
                    if isinstance(roh_obj, dict):
                        obj = roh_obj
                except Exception:
                    obj = {}
            gi = geraet_info(obj.get("geraet"))
            gid = gi["id"] if gi else ""
            if gid:
                pfade = geraet_pfade(gi)
                if pfade:
                    for p in (pfade["kalibrierung"], pfade["referenz"], pfade["referenz_info"], pfade["markiert"]):
                        try:
                            p.unlink(missing_ok=True)
                        except Exception:
                            pass
                    try:
                        if pfade["ordner"].is_dir() and not any(pfade["ordner"].iterdir()):
                            pfade["ordner"].rmdir()
                    except Exception:
                        pass
                legacy_info = {}
                try:
                    if KALIBRIERUNG.exists():
                        geladen = json.loads(KALIBRIERUNG.read_text(encoding="utf-8"))
                        if isinstance(geladen, dict):
                            legacy_info = geladen
                except Exception:
                    legacy_info = {}
                alt_gi = legacy_info.get("geraet") if isinstance(legacy_info, dict) else None
                legacy_id = str(alt_gi.get("id") or "") if isinstance(alt_gi, dict) else ""
                if not legacy_id or legacy_id == gid or not geraet_vorhanden():
                    for p in (KALIBRIERUNG, REFERENZ, REFERENZ_INFO):
                        try:
                            p.unlink(missing_ok=True)
                        except Exception:
                            pass
            else:
                for p in (KALIBRIERUNG, REFERENZ, REFERENZ_INFO, LETZTES_BILD, KAMERA / "kalibrierung.jpg"):
                    try:
                        p.unlink(missing_ok=True)
                    except Exception:
                        pass
                try:
                    shutil.rmtree(KAMERA / "geraete", ignore_errors=True)
                except Exception:
                    pass
            for p in (LETZTES_BILD, KAMERA / "kalibrierung.jpg"):
                try:
                    p.unlink(missing_ok=True)
                except Exception:
                    pass
            self._json({"ok": True, "kamera": kamera_status(gi), "geraet": gi})
            return

        if pfad == "/api/kamera/pruefen":
            H, _ = kalibrierung_laden()
            if H is None:
                self._fehler("Das Board ist noch nicht eingerichtet.")
                return
            referenz = referenz_laden()
            if referenz is None:
                self._fehler("Es gibt noch keine Referenz vom leeren Board.")
                return
            obj = {}
            if getattr(self, "_roh", None):
                try:
                    roh_obj, _ = self._body_json()
                    if isinstance(roh_obj, dict):
                        obj = roh_obj
                except Exception:
                    obj = {}
            if obj.get("bild"):
                bild, fehler = bild_aus_daten(obj.get("bild"))
            else:
                bild, fehler = bild_holen(4.0)
            if bild is None:
                self._fehler(fehler or "Kein Kamerabild.", 503)
                return
            try:
                ergebnis = vision.erkennen(bild, referenz, H)
            except Exception:
                protokoll("Erkennung fehlgeschlagen:\n" + traceback.format_exc())
                self._fehler("Die Erkennung ist fehlgeschlagen.", 500)
                return
            if ergebnis.get("bild") is not None:
                try:
                    cv2.imwrite(str(LETZTES_BILD), ergebnis["bild"])
                except Exception:
                    pass
                ergebnis["bild_url"] = "/api/kamera/letzte?t=%d" % int(time.time() * 1000)
                ergebnis.pop("bild", None)
            self._json(ergebnis)
            return

        self._fehler("Nicht gefunden.", 404)


def server_starten(host: str, port: int):
    for p in range(port, port + 20):
        try:
            httpd = ThreadingHTTPServer((host, p), Handler)
            httpd.daemon_threads = True
            return httpd
        except OSError:
            continue
    raise RuntimeError("Kein freier Port für die App gefunden.")


def main() -> None:
    parser = argparse.ArgumentParser(description="FlightBull")
    parser.add_argument("--server", action="store_true", help="nur den lokalen Server starten")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=PORT)
    args = parser.parse_args()

    ordner_anlegen()
    daten_laden()  # prüft und repariert die Datei beim Start
    if not (WEB / "index.html").exists():
        meldung("Die Oberfläche fehlt.\nBitte die Exe neu bauen oder den Ordner web neben app.py legen.")
        return

    try:
        httpd = server_starten(args.host, args.port)
    except Exception as e:
        protokoll(traceback.format_exc())
        meldung("Die App konnte nicht starten:\n%s" % e)
        return

    port = httpd.server_address[1]
    url = "http://127.0.0.1:%d/" % port
    print("FlightBull läuft auf %s" % url)
    ip = lan_ip()
    if ip and args.host in ("0.0.0.0", ""):
        print("Am Handy öffnen (gleiches WLAN): http://%s:%d/" % (ip, port))

    if args.server:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
        return

    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        import webview

        webview.create_window(TITEL, url, width=1280, height=900, min_size=(940, 660))
        webview.start()
    except Exception as e:
        protokoll("WebView nicht verfügbar:\n" + traceback.format_exc())
        print("WebView nicht verfügbar (%s). Öffne den Browser." % e)
        webbrowser.open(url)
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            pass
    finally:
        KAM.stoppen()


if __name__ == "__main__":
    try:
        main()
    except Exception:
        text = traceback.format_exc()
        protokoll(text)
        meldung("Die App hat ein Problem:\n\n%s" % text[-1800:])
