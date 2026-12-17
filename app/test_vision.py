"""Selbsttest der Kamera-Auswertung ohne echte Kamera.

Zeichnet ein synthetisches Board, setzt drei Darts und prüft
Kalibrierung, Feldzuordnung und Erkennung.
"""
import math
import os
import sys

import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import vision  # noqa: E402

S = 2.4
C = 450


def px(x, y):
    return (int(round(C + x * S)), int(round(C - y * S)))


def board_bild():
    img = np.full((900, 900, 3), 18, np.uint8)
    cv2.circle(img, (C, C), int(170 * S) + 6, (34, 36, 34), -1)
    cv2.circle(img, (C, C), int(170 * S), (203, 212, 203), -1)
    cv2.circle(img, (C, C), int(162 * S), (168, 176, 168), -1)
    cv2.circle(img, (C, C), int(107 * S), (142, 150, 142), -1)
    cv2.circle(img, (C, C), int(99 * S), (196, 205, 196), -1)
    cv2.circle(img, (C, C), int(16 * S), (150, 164, 150), -1)
    cv2.circle(img, (C, C), int(6.35 * S), (92, 102, 92), -1)
    for i in range(20):
        a = math.radians(i * 18 + 9)
        p1 = px(math.sin(a) * 16, math.cos(a) * 16)
        p2 = px(math.sin(a) * 170, math.cos(a) * 170)
        cv2.line(img, p1, p2, (70, 76, 70), 2, cv2.LINE_AA)
    return img


def dart_zeichnen(img, mx, my):
    x, y = px(mx, my)
    dx, dy = x - C, y - C
    n = math.hypot(dx, dy) or 1.0
    ux, uy = dx / n, dy / n
    nah = (int(round(x + ux * 46)), int(round(y + uy * 46)))
    cv2.line(img, (x, y), nah, (18, 18, 18), 5, cv2.LINE_AA)
    nx, ny = -uy, ux
    p1 = (int(round(nah[0] + ux * 12)), int(round(nah[1] + uy * 12)))
    p2 = (int(round(nah[0] + nx * 8)), int(round(nah[1] + ny * 8)))
    p3 = (int(round(nah[0] - nx * 8)), int(round(nah[1] - ny * 8)))
    cv2.fillPoly(img, [np.array([p1, p2, p3], np.int32)], (18, 18, 18))


def mit_darts(basis, ziele):
    img = basis.copy()
    for mx, my in ziele:
        dart_zeichnen(img, mx, my)
    return img


def punkte():
    return [
        list(px(0, 166)),
        list(px(166, 0)),
        list(px(0, -166)),
        list(px(-166, 0)),
    ]


fehler = 0
anzahl = 0


def test(name, fn):
    global fehler, anzahl
    try:
        fn()
        anzahl += 1
        print("ok   " + name)
    except Exception as e:
        fehler += 1
        print("FAIL " + name)
        print("     %s" % e)


def pruefe(cond, text):
    if not cond:
        raise AssertionError(text)


def test_felder():
    pruefe(vision.feld_aus_mm(0, 130)["label"] == "S20", "S20 nicht erkannt")
    pruefe(vision.feld_aus_mm(0, 130)["punkte"] == 20, "S20 Punkte falsch")
    pruefe(vision.feld_aus_mm(0, 103)["label"] == "T20", "T20 nicht erkannt")
    pruefe(vision.feld_aus_mm(0, 166)["label"] == "D20", "D20 nicht erkannt")
    pruefe(vision.feld_aus_mm(0, 0)["label"] == "D-Bull", "D-Bull nicht erkannt")
    pruefe(vision.feld_aus_mm(0, 10)["label"] == "Bull", "Bull nicht erkannt")
    a = math.radians(198)
    pruefe(vision.feld_aus_mm(math.sin(a) * 103, math.cos(a) * 103)["label"] == "T19", "T19 nicht erkannt")
    pruefe(vision.feld_aus_mm(0, 180)["label"] == "Daneben", "Außerhalb ist kein Daneben")
    # Knapp an der Feldgrenze: unsicher, aber zugeordnet.
    a9 = math.radians(9)
    rand = vision.feld_aus_mm(math.sin(a9) * 130, math.cos(a9) * 130)
    pruefe(rand["randabstand"] < 0.5, "Grenzabstand wird nicht klein")


def test_kalibrierung():
    H = vision.kalibrieren(punkte())
    for x, y in [(50, 50), (-40, 70), (0, 166), (120, -30)]:
        mx, my = vision.bild_zu_mm(H, *px(x, y))
        pruefe(abs(mx - x) < 0.8, "x falsch: %.2f statt %d" % (mx, x))
        pruefe(abs(my - y) < 0.8, "y falsch: %.2f statt %d" % (my, y))


def test_kalibrierung_fehler():
    for punkte_liste in [
        punkte()[:3],
        [punkte()[0], punkte()[2], punkte()[1], punkte()[3]],
    ]:
        try:
            vision.kalibrieren(punkte_liste)
        except ValueError:
            continue
        raise AssertionError("Fehler wurde nicht erkannt")


def test_erkennung():
    basis = board_bild()
    H = vision.kalibrieren(punkte())
    ziele = [(0, 130), (math.sin(math.radians(198)) * 103, math.cos(math.radians(198)) * 103), (166, 0)]
    bild = mit_darts(basis, ziele)
    ergebnis = vision.erkennen(bild, basis, H)
    pruefe("fehler" not in ergebnis, "Fehler: %s" % ergebnis.get("fehler"))
    labels = sorted([t["label"] for t in ergebnis["treffer"]])
    pruefe(labels == ["D6", "S20", "T19"], "Erkannt: %s" % labels)
    pruefe(ergebnis["sicher"] is True, "Erkennung sollte sicher sein: %s" % ergebnis.get("hinweis"))
    pruefe(ergebnis["aenderung"] < 0.1, "Zu viel Änderung: %.3f" % ergebnis["aenderung"])


def test_leeres_board():
    basis = board_bild()
    H = vision.kalibrieren(punkte())
    ergebnis = vision.erkennen(basis, basis, H)
    pruefe(ergebnis["treffer"] == [], "Leeres Board liefert Treffer: %s" % ergebnis["treffer"])
    pruefe(ergebnis["sicher"] is False, "Leeres Board darf nicht sicher sein")


def test_helligkeit():
    basis = board_bild()
    H = vision.kalibrieren(punkte())
    ziele = [(0, 130), (math.sin(math.radians(198)) * 103, math.cos(math.radians(198)) * 103), (166, 0)]
    bild = mit_darts(basis, ziele)
    heller = np.clip(basis.astype(np.int16) + 20, 0, 255).astype(np.uint8)
    ergebnis = vision.erkennen(bild, heller, H)
    pruefe(len(ergebnis["treffer"]) == 3, "Mit hellerer Referenz nicht erkannt: %s" % ergebnis["treffer"])


def test_jpeg():
    daten = vision.jpeg(board_bild())
    pruefe(isinstance(daten, bytes) and daten[:2] == b"\xff\xd8", "JPEG falsch")


def test_kamera_live_route():
    import base64
    import json
    import tempfile
    import threading
    import urllib.error
    import urllib.request
    from pathlib import Path

    import app

    basis = board_bild()
    H = vision.kalibrieren(punkte())
    with tempfile.TemporaryDirectory() as tmp:
        ordner = Path(tmp)
        alt = (app.KAMERA, app.KALIBRIERUNG, app.REFERENZ, app.REFERENZ_INFO)
        app.KAMERA = ordner
        app.KALIBRIERUNG = ordner / "kalibrierung.json"
        app.REFERENZ = ordner / "referenz.jpg"
        app.REFERENZ_INFO = ordner / "referenz.json"
        httpd = None
        try:
            httpd = app.ThreadingHTTPServer(("127.0.0.1", 0), app.Handler)
            httpd.daemon_threads = True
            threading.Thread(target=httpd.serve_forever, daemon=True).start()
            port = httpd.server_address[1]

            def hole():
                with urllib.request.urlopen("http://127.0.0.1:%d/api/kamera/live" % port, timeout=5) as r:
                    return r.status, json.loads(r.read().decode("utf-8"))

            try:
                hole()
                raise AssertionError("Ohne Kalibrierung kein Fehler")
            except urllib.error.HTTPError as e:
                pruefe(e.code == 400, "Falscher Status ohne Kalibrierung: %d" % e.code)
                pruefe("eingerichtet" in json.loads(e.read().decode("utf-8")).get("fehler", ""), "Meldung ohne Kalibrierung fehlt")
            app.KALIBRIERUNG.write_text(json.dumps({"H": H.tolist(), "aufloesung": [900, 900], "zeit": "2026-12-17T10:00:00Z"}), encoding="utf-8")
            try:
                hole()
                raise AssertionError("Ohne Referenz kein Fehler")
            except urllib.error.HTTPError as e:
                pruefe(e.code == 400, "Falscher Status ohne Referenz: %d" % e.code)
                pruefe("Referenz" in json.loads(e.read().decode("utf-8")).get("fehler", ""), "Meldung ohne Referenz fehlt")
            cv2.imwrite(str(app.REFERENZ), basis)
            app.REFERENZ_INFO.write_text(json.dumps({"zeit": "2026-12-17T10:01:00Z"}), encoding="utf-8")
            status, daten = hole()
            pruefe(status == 200 and daten.get("ok") is True, "Live-Endpunkt nicht ok")
            pruefe(len(daten.get("H", [])) == 3 and len(daten["H"][0]) == 3, "H fehlt")
            pruefe(daten.get("aufloesung") == [900, 900], "Auflösung fehlt")
            pruefe(daten.get("kalibrierung") == "2026-12-17T10:00:00Z", "Kalibrierzeit fehlt")
            ref = daten.get("referenz") or {}
            pruefe(ref.get("bild", "").startswith("data:image/jpeg;base64,"), "Referenzbild ist keine Data-URL")
            roh = base64.b64decode(ref["bild"].split(",", 1)[1])
            pruefe(roh[:2] == b"\xff\xd8", "Referenz ist kein JPEG")
            pruefe(ref.get("aufloesung") == [900, 900], "Referenzauflösung fehlt")
            pruefe(ref.get("zeit") == "2026-12-17T10:01:00Z", "Referenzzeit fehlt")
        finally:
            if httpd is not None:
                httpd.shutdown()
                httpd.server_close()
            app.KAMERA, app.KALIBRIERUNG, app.REFERENZ, app.REFERENZ_INFO = alt



def test_kamera_pro_geraet_routen():
    import base64
    import json
    import tempfile
    import threading
    import urllib.error
    import urllib.request
    from pathlib import Path

    import app

    basis = board_bild()
    H = vision.kalibrieren(punkte())
    ok, roh = cv2.imencode(".jpg", basis, [int(cv2.IMWRITE_JPEG_QUALITY), 92])
    pruefe(ok, "Testbild konnte nicht kodiert werden")
    bild_url = "data:image/jpeg;base64," + base64.b64encode(roh.tobytes()).decode("ascii")

    with tempfile.TemporaryDirectory() as tmp:
        ordner = Path(tmp)
        alt = (app.KAMERA, app.KALIBRIERUNG, app.REFERENZ, app.REFERENZ_INFO)
        app.KAMERA = ordner
        app.KALIBRIERUNG = ordner / "kalibrierung.json"
        app.REFERENZ = ordner / "referenz.jpg"
        app.REFERENZ_INFO = ordner / "referenz.json"
        httpd = None
        try:
            httpd = app.ThreadingHTTPServer(("127.0.0.1", 0), app.Handler)
            httpd.daemon_threads = True
            threading.Thread(target=httpd.serve_forever, daemon=True).start()
            port = httpd.server_address[1]
            basis_url = "http://127.0.0.1:%d" % port

            def hole(pfad):
                try:
                    with urllib.request.urlopen(basis_url + pfad, timeout=5) as r:
                        return r.status, json.loads(r.read().decode("utf-8"))
                except urllib.error.HTTPError as e:
                    return e.code, json.loads(e.read().decode("utf-8"))

            def post(pfad, objekt):
                req = urllib.request.Request(
                    basis_url + pfad,
                    data=json.dumps(objekt).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                try:
                    with urllib.request.urlopen(req, timeout=10) as r:
                        return r.status, json.loads(r.read().decode("utf-8"))
                except urllib.error.HTTPError as e:
                    return e.code, json.loads(e.read().decode("utf-8"))

            # Alte globale Einrichtung aus 4.7: wird für die erste gewählte Kamera übernommen.
            app.KALIBRIERUNG.write_text(
                json.dumps({"H": H.tolist(), "aufloesung": [900, 900], "zeit": "alt-kalib"}), encoding="utf-8"
            )
            cv2.imwrite(str(app.REFERENZ), basis)
            app.REFERENZ_INFO.write_text(json.dumps({"zeit": "alt-ref"}), encoding="utf-8")
            status, daten = hole("/api/kamera/live?geraet=alte-kamera")
            pruefe(status == 200 and daten.get("ok") is True, "Alte Einrichtung nicht übernommen: %s" % daten)
            alte_pfade = app.geraet_pfade({"id": "alte-kamera"})
            pruefe(alte_pfade["kalibrierung"].exists() and alte_pfade["referenz"].exists(), "Alte Einrichtung nicht pro Kamera gespeichert")
            alt_info = json.loads(alte_pfade["kalibrierung"].read_text(encoding="utf-8"))
            pruefe((alt_info.get("geraet") or {}).get("id") == "alte-kamera", "Kamera-Kennung fehlt in übernommener Kalibrierung")

            # Eine andere Kamera bekommt nicht die Einrichtung der alten Kamera.
            status, daten = hole("/api/kamera/live?geraet=fremde-kamera")
            pruefe(status == 400 and "eingerichtet" in daten.get("fehler", ""), "Fremde Kamera bekam alte Einrichtung: %s" % daten)

            # USB-Kamera einrichten und Referenz speichern.
            status, daten = post("/api/kamera/einrichten", {
                "punkte": punkte(), "bild": bild_url,
                "geraet": {"id": "usb-webcam", "name": "USB-Webcam"},
            })
            pruefe(status == 200 and daten.get("ok") is True, "USB-Kalibrierung fehlgeschlagen: %s" % daten)
            pruefe((daten.get("geraet") or {}).get("id") == "usb-webcam", "USB-Kamera-Kennung fehlt in Antwort")
            usb_pfade = app.geraet_pfade({"id": "usb-webcam"})
            usb_info = json.loads(usb_pfade["kalibrierung"].read_text(encoding="utf-8"))
            pruefe((usb_info.get("geraet") or {}).get("name") == "USB-Webcam", "Kamera-Name fehlt in gespeicherter Kalibrierung")
            pruefe(not usb_pfade["referenz"].exists(), "Alte Referenz der Kamera nicht mit neuer Kalibrierung geleert")
            status, daten = hole("/api/kamera/live?geraet=usb-webcam")
            pruefe(status == 400 and "Referenz" in daten.get("fehler", ""), "Fehlende Referenz der USB-Kamera nicht gemeldet")

            status, daten = post("/api/kamera/referenz", {
                "bild": bild_url, "geraet": {"id": "usb-webcam", "name": "USB-Webcam"},
            })
            pruefe(status == 200 and daten.get("ok") is True, "USB-Referenz fehlgeschlagen: %s" % daten)
            pruefe(usb_pfade["referenz"].exists() and usb_pfade["referenz_info"].exists(), "USB-Referenz nicht pro Kamera gespeichert")

            # Laptop-Kamera separat einrichten.
            status, daten = post("/api/kamera/einrichten", {
                "punkte": punkte(), "bild": bild_url,
                "geraet": {"id": "laptop-cam", "name": "Laptop-Webcam"},
            })
            pruefe(status == 200, "Laptop-Kalibrierung fehlgeschlagen: %s" % daten)
            status, daten = post("/api/kamera/referenz", {
                "bild": bild_url, "geraet": {"id": "laptop-cam", "name": "Laptop-Webcam"},
            })
            pruefe(status == 200, "Laptop-Referenz fehlgeschlagen: %s" % daten)
            laptop_pfade = app.geraet_pfade({"id": "laptop-cam"})
            pruefe(laptop_pfade["kalibrierung"].exists() and laptop_pfade["referenz"].exists(), "Laptop-Einrichtung nicht gespeichert")

            status, daten = hole("/api/kamera/live?geraet=usb-webcam")
            pruefe(status == 200 and (daten.get("geraet") or {}).get("name") == "USB-Webcam", "USB-Kamera liefert falsche Daten: %s" % daten.get("geraet"))
            pruefe((daten.get("referenz") or {}).get("bild", "").startswith("data:image/jpeg;base64,"), "USB-Referenzbild fehlt")
            pruefe(usb_pfade["referenz"].exists(), "USB-Referenz wurde von Laptop-Kamera überschrieben")
            status, daten = hole("/api/kamera/live?geraet=laptop-cam")
            pruefe(status == 200 and (daten.get("geraet") or {}).get("name") == "Laptop-Webcam", "Laptop-Kamera liefert falsche Daten")
            status, daten = hole("/api/kamera/live?geraet=alte-kamera")
            pruefe(status == 200 and (daten.get("geraet") or {}).get("id") == "alte-kamera", "Alte Kamera-Einrichtung verloren")

            status, daten = hole("/api/kamera/status?geraet=usb-webcam")
            pruefe(status == 200 and daten.get("kalibriert") is True and bool(daten.get("referenz")), "Status pro Kamera falsch: %s" % daten)

            # Zurücksetzen nur für die Laptop-Kamera.
            status, daten = post("/api/kamera/zuruecksetzen", {"geraet": {"id": "laptop-cam", "name": "Laptop-Webcam"}})
            pruefe(status == 200 and daten.get("ok") is True, "Zurücksetzen der Laptop-Kamera fehlgeschlagen")
            status, _ = hole("/api/kamera/live?geraet=laptop-cam")
            pruefe(status == 400, "Zurückgesetzte Laptop-Kamera liefert noch Daten")
            status, daten = hole("/api/kamera/live?geraet=usb-webcam")
            pruefe(status == 200 and (daten.get("geraet") or {}).get("id") == "usb-webcam", "USB-Kamera beim Zurücksetzen der Laptop-Kamera beschädigt")
            pruefe(usb_pfade["kalibrierung"].exists() and usb_pfade["referenz"].exists(), "USB-Dateien beim Zurücksetzen der Laptop-Kamera gelöscht")
            pruefe(not laptop_pfade["kalibrierung"].exists() and not laptop_pfade["referenz"].exists(), "Laptop-Dateien nicht gelöscht")
        finally:
            if httpd is not None:
                httpd.shutdown()
                httpd.server_close()
            app.KAMERA, app.KALIBRIERUNG, app.REFERENZ, app.REFERENZ_INFO = alt


def main():
    test("Feldzuordnung", test_felder)
    test("Kalibrierung", test_kalibrierung)
    test("Kalibrierung erkennt falsche Punkte", test_kalibrierung_fehler)
    test("Drei Darts werden erkannt", test_erkennung)
    test("Leeres Board liefert keine Treffer", test_leeres_board)
    test("Helligkeit wird ausgeglichen", test_helligkeit)
    test("JPEG-Ausgabe", test_jpeg)
    test("Live-Endpunkt liefert Kalibrierung und Referenz", test_kamera_live_route)
    test("Kamera-Auswahl: Einrichtung pro Kamera getrennt", test_kamera_pro_geraet_routen)
    if fehler:
        print("\n%d Test(s) fehlgeschlagen, %d bestanden." % (fehler, anzahl))
        sys.exit(1)
    print("\nAlle %d Tests bestanden." % anzahl)


if __name__ == "__main__":
    main()
