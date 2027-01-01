"""Selbsttest für die PC-Pakete (Windows-EXE, Linux-tar.gz, macOS-Bauweg).
Aufruf: python3 test_pc_exe.py
"""
from __future__ import annotations

import hashlib
import io
import re
import struct
import sys
import tarfile
import zipfile
import zlib
from pathlib import Path

APP = Path(__file__).resolve().parent
EXE = APP / "pc" / "FlightBull.exe"
LINUX_TAR = APP / "pc" / "FlightBull-linux-x86_64.tar.gz"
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
    for marker in [b"--app=", b"--window-size=1280,900", b"runtime-4.18-", b"pythonw.exe", b"FLIGHTBULL_BASIS", b"FLIGHTBULL_WEB", b"python312._pth", b"web/index.html", b"vision.py", b"4.18.0.0"]:
        assert marker in roh, "Marker fehlt in der EXE: %r" % marker
    assert b"runtime-4.10-" not in roh, "alte 4.10-Laufzeit in der EXE"
    assert b"runtime-4.14-" not in roh, "alte 4.14-Laufzeit in der EXE"
    assert b"runtime-4.15-" not in roh, "alte 4.15-Laufzeit in der EXE"
    assert b"runtime-4.17-" not in roh, "alte 4.17-Laufzeit in der EXE"


def launcher_quelle():
    s = (APP / "pc" / "launcher" / "main.go").read_text(encoding="utf-8")
    for muster in ['defaultPort = 3012', '"--server"', '"--port"', 'pythonw.exe', '0x08000000', '--app=', 'FileProtocolHandler', 'FLIGHTBULL_BASIS', 'FLIGHTBULL_WEB', 'runtime-4.18-']:
        assert muster in s, "Launcher-Quelle fehlt: " + muster
    assert "runtime-4.15-" not in s, "alte 4.15-Laufzeit in der Launcher-Quelle"
    assert "runtime-4.17-" not in s, "alte 4.17-Laufzeit in der Launcher-Quelle"
    assert "payload.zip" in s and "//go:embed payload.zip" in s, "Payload ist nicht eingebettet"


def app_pfade():
    s = (APP / "app.py").read_text(encoding="utf-8")
    for muster in ["FLIGHTBULL_BASIS", "FLIGHTBULL_WEB", "def main()"]:
        assert muster in s, "app.py fehlt: " + muster
    assert re.search(r'VERSION = "4\.\d+"', s), "app.py Version fehlt oder unerwartet"


def doku():
    an = (APP / "ANLEITUNG.md").read_text(encoding="utf-8")
    for muster in ["pc/FlightBull.exe", "Keine Installation", "Port 3012"]:
        assert muster in an, "ANLEITUNG.md erwähnt nicht: " + muster
    readme = (APP / "pc" / "README.md").read_text(encoding="utf-8")
    for muster in [
        "FlightBull.exe", "Port 3012", "%LOCALAPPDATA%", "bash pc/build_windows_exe.sh",
        "FlightBull-linux-x86_64.tar.gz", "cc7733f6ff91e47da017c04d3d8d61d7edc3a1ee23b47461ba0b2b3696a4161a",
        "build_macos.command", "NSCameraUsageDescription", "Datenschutz & Sicherheit", "Gatekeeper",
        "FB_ARCH=x86_64", "Ungetestet",
    ]:
        assert muster in readme, "pc/README.md erwähnt nicht: " + muster
    build = (APP / "pc" / "build_windows_exe.sh").read_text(encoding="utf-8")
    assert "GOOS=windows GOARCH=amd64" in build, "Build-Skript ist kein Windows-Cross-Build"
    handoff = (APP / "HANDOFF.md").read_text(encoding="utf-8")
    for muster in ["## Runde 4.18", "## Runde 4.17", "FlightBull-linux-x86_64.tar.gz", "build_macos.command"]:
        assert muster in handoff, "HANDOFF.md erwähnt nicht: " + muster


def linux_paket():
    assert LINUX_TAR.is_file(), "pc/FlightBull-linux-x86_64.tar.gz fehlt"
    groesse = LINUX_TAR.stat().st_size
    assert 50_000_000 < groesse < 100_000_000, "Linux-Paket unerwartete Größe: %d" % groesse
    with tarfile.open(LINUX_TAR, "r:gz") as tf:
        namen = set(tf.getnames())
        basis = "FlightBull-linux-x86_64"
        for name in [basis + "/FlightBull", basis + "/FlightBull.sh", basis + "/FlightBull.desktop"]:
            assert name in namen, "fehlt im Linux-Paket: " + name
            assert tf.getmember(name).mode & 0o111, "nicht ausführbar: " + name
        launcher = tf.extractfile(basis + "/FlightBull").read()
        sh = tf.extractfile(basis + "/FlightBull.sh").read().decode("utf-8")
        desktop = tf.extractfile(basis + "/FlightBull.desktop").read().decode("utf-8")
    assert launcher[:4] == b"\x7fELF", "FlightBull ist keine ELF-Datei"
    for marker in [b"runtime-4.18-", b"--app=", b"FLIGHTBULL_BASIS", b"FLIGHTBULL_NO_BROWSER", b"xdg-open", b"--server", b"--port"]:
        assert marker in launcher, "Marker fehlt im Linux-Launcher: %r" % marker
    assert b"runtime-4.14-" not in launcher, "alte 4.14-Laufzeit im Linux-Launcher"
    assert b"runtime-4.15-" not in launcher, "alte 4.15-Laufzeit im Linux-Launcher"
    assert b"runtime-4.17-" not in launcher, "alte 4.17-Laufzeit im Linux-Launcher"
    assert "exec ./FlightBull" in sh, "FlightBull.sh startet FlightBull nicht"
    assert "Terminal=false" in desktop and "%k" in desktop and "FlightBull" in desktop, "FlightBull.desktop unvollständig"


def linux_quelle():
    s = (APP / "pc" / "launcher" / "linux" / "main.go").read_text(encoding="utf-8")
    for muster in ["//go:build linux", "defaultPort = 3012", "runtime-4.18-", "--app=", "FLIGHTBULL_BASIS", "FLIGHTBULL_WEB", "FLIGHTBULL_NO_BROWSER", "archive/tar", "Setsid", "xdg-open", "//go:embed payload.tar.gz"]:
        assert muster in s, "Linux-Launcher fehlt: " + muster
    assert "runtime-4.17-" not in s, "alte 4.17-Laufzeit in der Linux-Launcher-Quelle"


def macos_bau():
    cmd = (APP / "pc" / "build_macos.command").read_text(encoding="utf-8")
    for muster in [
        "aarch64-apple-darwin", "x86_64-apple-darwin", "install_only_stripped.tar.gz",
        "python-build-standalone", "macosx_11_0_arm64", "macosx_12_0_x86_64",
        "GOOS=darwin", "NSCameraUsageDescription", "CFBundleExecutable",
        "de.dartabend.flightbull.pc", 'APP_VERSION="4.18"', "codesign", "ditto",
        "FlightBull.app", "FlightBull-macOS-arm64.zip", "FlightBull-macOS-intel.zip",
        "FB_ARCH",
    ]:
        assert muster in cmd, "build_macos.command fehlt: " + muster
    assert "UNGEPR" in cmd.upper() or "ungepr" in cmd, "build_macos.command kennzeichnet sich nicht als ungeprüft"
    s = (APP / "pc" / "launcher" / "macos" / "main.go").read_text(encoding="utf-8")
    for muster in ["//go:build darwin", "defaultPort = 3012", "runtime-4.18-", "Application Support", ".app", "--app=", "FLIGHTBULL_BASIS", "FLIGHTBULL_WEB", "FLIGHTBULL_NO_BROWSER", "osascript", "//go:embed payload.tar.gz"]:
        assert muster in s, "macOS-Launcher fehlt: " + muster
    assert "runtime-4.17-" not in s, "alte 4.17-Laufzeit in der macOS-Launcher-Quelle"


def web_stand():
    # Windows-EXE: eingebettetes payload.zip auslesen und Web-Stand prüfen.
    roh = EXE.read_bytes()
    idx = roh.rfind(b"PK\x05\x06")
    assert idx > 0, "kein ZIP-Ende in der EXE"
    _, _, _, _, cd_size, cd_off, comment_len = struct.unpack("<HHHHIIH", roh[idx + 4:idx + 22])
    zip_start = idx - cd_size - cd_off
    z = zipfile.ZipFile(io.BytesIO(roh[zip_start:idx + 22 + comment_len]))
    for name in ["web/index.html", "web/ui.js", "web/sw.js", "web/lokal.js", "app.py"]:
        assert name in z.namelist(), "fehlt in der EXE-Laufzeit: " + name
    html = z.read("web/index.html")
    assert b"V 4.18" in html and b"flightbull-4-18" in html, "EXE-Web ist nicht 4.18"
    assert b"V 4.10" not in html and b"V 4.14" not in html and b"V 4.15" not in html and b"V 4.17</span>" not in html and b">V 4.17<" not in html, "alter Web-Stand in der EXE"
    assert b'VERSION = "4.18"' in z.read("web/ui.js"), "EXE-ui.js ist nicht 4.18"
    assert b"flightbull-shell-4.18.0" in z.read("web/sw.js"), "EXE-sw.js ist nicht 4.18"
    assert b'VERSION = "4.18"' in z.read("app.py"), "EXE-app.py ist nicht 4.18"
    assert b"jahresrueckblick" in z.read("web/logik.js"), "EXE-logik.js ohne Wrapped"
    # Linux-Paket: eingebettetes payload.tar.gz aus dem Launcher auslesen.
    with tarfile.open(LINUX_TAR, "r:gz") as tf:
        launcher = tf.extractfile("FlightBull-linux-x86_64/FlightBull").read()
    gefunden = False
    for m in re.finditer(re.escape(b"\x1f\x8b\x08"), launcher):
        try:
            raw = zlib.decompressobj(16 + zlib.MAX_WBITS).decompress(launcher[m.start():])
            tf = tarfile.open(fileobj=io.BytesIO(raw), mode="r:")
            if "./web/index.html" not in tf.getnames():
                continue
            html = tf.extractfile("./web/index.html").read()
            assert b"V 4.18" in html and b"flightbull-4-18" in html, "Linux-Web ist nicht 4.18"
            assert b"V 4.10" not in html and b"V 4.14" not in html and b"V 4.15" not in html and b"V 4.17</span>" not in html and b">V 4.17<" not in html, "alter Web-Stand im Linux-Paket"
            assert b'VERSION = "4.18"' in tf.extractfile("./web/ui.js").read(), "Linux-ui.js ist nicht 4.18"
            assert b"flightbull-shell-4.18.0" in tf.extractfile("./web/sw.js").read(), "Linux-sw.js ist nicht 4.18"
            assert b'VERSION = "4.18"' in tf.extractfile("./app.py").read(), "Linux-app.py ist nicht 4.18"
            assert b"jahresrueckblick" in tf.extractfile("./web/logik.js").read(), "Linux-logik.js ohne Wrapped"
            assert b"PRO_FREIER_BOT" in tf.extractfile("./web/logik.js").read(), "Linux-logik.js ohne Free/Pro"
            assert b"proHtml" in tf.extractfile("./web/ui.js").read(), "Linux-ui.js ohne Pro-Seite"
            assert b"avatars/coach.svg" in tf.extractfile("./web/sw.js").read(), "Linux-sw.js ohne Avatare"
            assert b"flightbull-4-20" in html, "Linux-Web ohne 4.20-Stilblock"
            assert b"spielerZoneHtml" in tf.extractfile("./web/ui.js").read(), "Linux-ui.js ohne Spielerkarten-Zone"
            assert b"flightbull-4-21" in html, "Linux-Web ohne 4.21-Stilblock"
            assert b"fb-gewinn-wahl" in tf.extractfile("./web/ui.js").read(), "Linux-ui.js ohne Gewinn-Auswahl"
            assert b"weiterSpielen: weiterSpielen" in tf.extractfile("./web/logik.js").read(), "Linux-logik.js ohne Weiterspielen"
            assert b"flightbull-4-22" in html, "Linux-Web ohne 4.22-Stilblock"
            assert b"flightbull-4-23" in html, "Linux-Web ohne 4.23-Stilblock"
            assert b"fb-roll-zelle" in html, "Linux-Web ohne Roll-Ziffern-Stil"
            assert b"flightbull-4-24" in html, "Linux-Web ohne 4.24-Stilblock"
            assert b"fb-sw-knopf" in html, "Linux-Web ohne Schiebeschalter-Stil"
            assert b"function schalterHtml" in tf.extractfile("./web/ui.js").read(), "Linux-ui.js ohne Schiebeschalter"
            assert b"fbSchalterAnimieren" in tf.extractfile("./web/ui.js").read(), "Linux-ui.js ohne Schalter-Animation"
            assert b"fbRollZahl" in tf.extractfile("./web/ui.js").read(), "Linux-ui.js ohne Roll-Ziffern"
            assert b"rollZerlegen: rollZerlegen" in tf.extractfile("./web/logik.js").read(), "Linux-logik.js ohne Ziffern-Zerlegung"
            assert b"wurf-oeffnen" in tf.extractfile("./web/ui.js").read(), "Linux-ui.js ohne Wurf-Einstieg"
            assert b"wurfAuswerten: wurfAuswerten" in tf.extractfile("./web/logik.js").read(), "Linux-logik.js ohne Wurf-Analyse"
            assert b"FlightBullWurf" in tf.extractfile("./web/wurf.js").read(), "Linux-wurf.js ohne Modul-Export"
            assert b"pose_landmarker_lite.task" in tf.extractfile("./web/wurf.js").read(), "Linux-wurf.js ohne lokales Pose-Modell"
            assert "./web/pose/pose_landmarker_lite.task" in tf.getnames(), "Linux-Paket ohne Pose-Modell"
            assert "./web/pose/vision_bundle.mjs" in tf.getnames(), "Linux-Paket ohne MediaPipe-Bundle"
            assert "./web/pose/wasm/vision_wasm_internal.wasm" in tf.getnames(), "Linux-Paket ohne Pose-WASM"
            assert b'"/pose/"' in tf.extractfile("./app.py").read(), "Linux-app.py ohne Pose-Route"
            assert b'"/wurf.js"' in tf.extractfile("./app.py").read(), "Linux-app.py ohne wurf.js"
            gefunden = True
            break
        except Exception:
            continue
    assert gefunden, "Linux-Payload mit Web-Stand nicht gefunden"


test("pc/FlightBull.exe liegt bereit und passt unter GitHubs 100-MB-Grenze", exe_da)
test("EXE ist eine 64-bit-Windows-GUI-Anwendung ohne Konsole", pe_header)
test("EXE enthält Startprogramm, App-Marker und eingebettete Laufzeit", inhalte)
test("Go-Launcher startet Server, öffnet App-Fenster und nutzt Test-Port-Hook", launcher_quelle)
test("app.py nutzt FLIGHTBULL_BASIS und FLIGHTBULL_WEB für die EXE", app_pfade)
test("Anleitung, pc/README, HANDOFF und Build-Skript sind vorhanden", doku)
test("Linux-Paket liegt bereit, passt unter 100 MB und enthält Launcher, Starter und .desktop", linux_paket)
test("Linux-Launcher enthält Server-, Browser- und Laufzeit-Marker", linux_quelle)
test("macOS-Bauweg und -Launcher sind vollständig (ungeprüft, braucht Mac)", macos_bau)
def store_plan():
    p = APP.parent / "store" / "closed-test-plan.md"
    assert p.is_file(), "store/closed-test-plan.md fehlt"
    t = p.read_text(encoding="utf-8")
    for muster in ["12", "14", "Release-Notes", "Play Console", "versionCode 38", "4.18"]:
        assert muster in t, "closed-test-plan.md erwähnt nicht: " + muster
    assert not re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", t), "Mailadresse im Store-Plan"
    assert not re.search(r"(?i)(KEYSTORE_PASS|KEY_PASS|KEY_ALIAS)\s*=", t), "Zugangsdaten im Store-Plan"


test("Store-Plan für den geschlossenen Test liegt ohne Mailadresse und ohne Zugangsdaten vor", store_plan)
test("Windows-EXE und Linux-Paket enthalten Web-Stand 4.18 (kein 4.10/4.14/4.15/4.17-Rest)", web_stand)

if EXE.is_file():
    print("info Windows-EXE Größe: %d Bytes" % EXE.stat().st_size)
    print("info Windows-EXE SHA-256: " + hashlib.sha256(EXE.read_bytes()).hexdigest())
if LINUX_TAR.is_file():
    print("info Linux-Paket Größe: %d Bytes" % LINUX_TAR.stat().st_size)
    print("info Linux-Paket SHA-256: " + hashlib.sha256(LINUX_TAR.read_bytes()).hexdigest())

if FEHLER:
    print("\n%d Test(s) fehlgeschlagen, %d grün." % (FEHLER, ANZAHL))
    sys.exit(1)
print("\n%d Tests grün." % ANZAHL)
