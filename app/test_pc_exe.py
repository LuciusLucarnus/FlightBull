"""Selbsttest für pc/FlightBull.exe (Windows-EXE). Aufruf: python3 test_pc_exe.py"""
from __future__ import annotations

import hashlib
import struct
import sys
from pathlib import Path

APP = Path(__file__).resolve().parent
EXE = APP / "pc" / "FlightBull.exe"
FEHLER = 0
ANZAHL = 0


def test(name, fn):
    global FEHLER, ANZAHL
    try:
        fn()
        ANZAHL += 1
        print("ok   " + name)
    except Exception as e:
        FEHLER += 1
        print("FAIL " + name)
        print("     " + str(e))


def laenge(groesse=0):
    roh = EXE.read_bytes()[:groesse] if groesse else EXE.read_bytes()
    return len(EXE.read_bytes()) if not groesse else len(roh)


def exe_da():
    assert EXE.is_file(), "pc/FlightBull.exe fehlt"
    assert EXE.stat().st_size > 50_000_000, "EXE ist zu klein: %d" % EXE.stat().st_size
    assert EXE.stat().st_size < 100_000_000, "EXE ist größer als GitHubs 100-MB-Grenze"


def pe_header():
    b = EXE.read_bytes()[:8192]
    assert b[:2] == b"MZ", "kein MZ-Header"
    pe = struct.unpack_from("<I", b, 0x3C)[0]
    assert b[pe:pe + 4] == b"PE\0\0", "kein PE-Header"
    machine = struct.unpack_from("<H", b, pe + 4)[0]
    assert machine == 0x8664, "keine 64-bit-EXE (machine 0x%x)" % machine
    opt = pe + 24
    magic = struct.unpack_from("<H", b, opt)[0]
    assert magic == 0x20B, "kein PE32+-Header"
    subsystem = struct.unpack_from("<H", b, opt + 68)[0]
    assert subsystem == 2, "keine GUI-EXE ohne Konsole (Subsystem %d)" % subsystem


def inhalte():
    roh = EXE.read_bytes()
    for marker in [b"--app=", b"--window-size=1280,900", b"runtime-4.10-", b"pythonw.exe", b"FLIGHTBULL_BASIS", b"FLIGHTBULL_WEB", b"python312._pth", b"web/index.html", b"vision.py"]:
        assert marker in roh, "Marker fehlt in der EXE: %r" % marker


def launcher_quelle():
    s = (APP / "pc" / "launcher" / "main.go").read_text(encoding="utf-8")
    for muster in ['defaultPort = 3012', '"--server"', '"--port"', 'pythonw.exe', '0x08000000', '--app=', 'FileProtocolHandler', 'FLIGHTBULL_BASIS', 'FLIGHTBULL_WEB', 'runtime-4.10-']:
        assert muster in s, "Launcher-Quelle fehlt: " + muster
    assert "payload.zip" in s and "//go:embed payload.zip" in s, "Payload ist nicht eingebettet"


def app_pfade():
    s = (APP / "app.py").read_text(encoding="utf-8")
    for muster in ["FLIGHTBULL_BASIS", "FLIGHTBULL_WEB", "def main()"]:
        assert muster in s, "app.py fehlt: " + muster
    assert 'VERSION = "4.9"' in s, "app.py Version unerwartet geändert"


def doku():
    an = (APP / "ANLEITUNG.md").read_text(encoding="utf-8")
    for muster in ["pc/FlightBull.exe", "Keine Installation", "Port 3012"]:
        assert muster in an, "ANLEITUNG.md erwähnt nicht: " + muster
    readme = (APP / "pc" / "README.md").read_text(encoding="utf-8")
    for muster in ["FlightBull.exe", "Port 3012", "%LOCALAPPDATA%", "bash pc/build_windows_exe.sh"]:
        assert muster in readme, "pc/README.md erwähnt nicht: " + muster
    build = (APP / "pc" / "build_windows_exe.sh").read_text(encoding="utf-8")
    assert "GOOS=windows GOARCH=amd64" in build, "Build-Skript ist kein Windows-Cross-Build"


test("pc/FlightBull.exe liegt bereit und passt unter GitHubs 100-MB-Grenze", exe_da)
test("EXE ist eine 64-bit-Windows-GUI-Anwendung ohne Konsole", pe_header)
test("EXE enthält Startprogramm, App-Marker und eingebettete Laufzeit", inhalte)
test("Go-Launcher startet Server, öffnet App-Fenster und nutzt Test-Port-Hook", launcher_quelle)
test("app.py nutzt FLIGHTBULL_BASIS und FLIGHTBULL_WEB für die EXE", app_pfade)
test("Anleitung, pc/README und Build-Skript sind vorhanden", doku)

if EXE.is_file():
    print("info Größe: %d Bytes" % EXE.stat().st_size)
    print("info SHA-256: " + hashlib.sha256(EXE.read_bytes()).hexdigest())

if FEHLER:
    print("\n%d Test(s) fehlgeschlagen, %d grün." % (FEHLER, ANZAHL))
    sys.exit(1)
print("\n%d Tests grün." % ANZAHL)
