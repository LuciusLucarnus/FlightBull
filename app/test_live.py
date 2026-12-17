"""Selbsttest der Live-Lobby im Server (app.py). Aufruf: .venv/bin/python test_live.py"""
import copy
import os
import sys
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import app  # noqa: E402


FRAGE = {
    "id": "f1", "typ": "checkout", "text": "Du hast 64 Rest. T16 sitzt. Welches Doppel brauchst du?",
    "optionen": ["D8", "D16", "D4", "D-Bull"], "richtig": 0, "dauer": 15,
}


class LiveLobbyTest(unittest.TestCase):
    def setUp(self):
        app.LIVE_LOBBYS.clear()

    def host(self, name="Anna"):
        daten, fehler, status = app.live_erstellen({"name": name})
        self.assertEqual((fehler, status), ("", 200))
        self.assertEqual(daten["lobby"]["phase"], "lobby")
        self.assertTrue(daten["lobby"]["host"])
        return daten["code"], daten["token"]

    def beitreten(self, code, name):
        daten, fehler, status = app.live_beitreten(code, {"name": name})
        self.assertEqual((fehler, status), ("", 200), name)
        return daten["token"]

    def aktion(self, code, token, typ, **rest):
        payload = {"token": token, "typ": typ}
        payload.update(rest)
        daten, fehler, status = app.live_aktion(code, payload)
        self.assertEqual(fehler, "", fehler)
        self.assertEqual(status, 200)
        return daten["lobby"]

    def test_code_hat_sechs_zeichen_und_lobby_startet(self):
        code, token = self.host()
        self.assertEqual(len(code), 6)
        self.assertTrue(all(z in app.ONLINE_ZEICHEN for z in code))
        self.assertIn(code, app.LIVE_LOBBYS)
        lobby = app.live_raum_oeffnen(code, token)[0]["lobby"]
        self.assertEqual(lobby["code"], code)
        self.assertEqual(lobby["host"], True)
        self.assertEqual(lobby["spieler"][0]["name"], "Anna")
        self.assertEqual(lobby["gesamt"], 8)

    def test_beitritt_name_pruefung_und_gast(self):
        code, _ = self.host()
        token_ben = self.beitreten(code, "Ben")
        lobby = app.live_raum_oeffnen(code, token_ben)[0]["lobby"]
        self.assertEqual([s["name"] for s in lobby["spieler"]], ["Anna", "Ben"])
        self.assertFalse(lobby["host"])
        daten, fehler, status = app.live_beitreten(code, {"name": "ben"})
        self.assertEqual(status, 409)
        self.assertIn("Name", fehler)
        daten, fehler, status = app.live_beitreten("XXXXXX", {"name": "Cem"})
        self.assertEqual(status, 404)
        daten, fehler, status = app.live_erstellen({"name": "  "})
        self.assertEqual(status, 400)

    def test_quiz_runde_punkte_rangliste_und_ende(self):
        code, host = self.host()
        ben = self.beitreten(code, "Ben")
        clara = self.beitreten(code, "Clara")
        # Nur der Host darf starten.
        daten, fehler, status = app.live_aktion(code, {"token": ben, "typ": "start", "frage": FRAGE})
        self.assertEqual(status, 403)
        lobby = self.aktion(code, host, "start", frage=FRAGE, gesamt=8)
        self.assertEqual(lobby["phase"], "frage")
        self.assertEqual(lobby["runde"], 1)
        self.assertEqual(lobby["frage"]["text"], FRAGE["text"])
        self.assertNotIn("richtig", lobby["frage"], "Lösung bleibt bis zur Auflösung geheim")
        self.assertGreater(lobby["restMs"], 0)
        # Ben antwortet richtig, Clara falsch.
        lobby = self.aktion(code, ben, "antwort", wahl=0)
        self.assertEqual(lobby["phase"], "frage", "Noch nicht alle haben geantwortet")
        self.assertEqual([s["hat"] for s in lobby["spieler"]], [False, True, False])
        lobby = self.aktion(code, clara, "antwort", wahl=2)
        self.assertEqual(lobby["phase"], "aufloesung", "Alle haben geantwortet")
        self.assertEqual(lobby["frage"]["richtig"], 0)
        punkte = {s["name"]: s["punkte"] for s in lobby["spieler"]}
        self.assertGreaterEqual(punkte["Ben"], 100)
        self.assertLessEqual(punkte["Ben"], 150)
        self.assertEqual(punkte["Clara"], 0)
        self.assertEqual(punkte["Anna"], 0)
        self.assertEqual(lobby["rangliste"][0]["name"], "Ben")
        self.assertEqual(lobby["rangliste"][0]["platz"], 1)
        wahlen = {s["name"]: s.get("wahl") for s in lobby["spieler"]}
        self.assertEqual(wahlen["Ben"], 0)
        self.assertEqual(wahlen["Clara"], 2)
        # Nach der Auflösung wird keine zweite Antwort angenommen.
        daten, fehler, status = app.live_aktion(code, {"token": ben, "typ": "antwort", "wahl": 1})
        self.assertEqual(status, 409)
        lobby = app.live_raum_oeffnen(code, ben)[0]["lobby"]
        self.assertEqual({s["name"]: s["punkte"] for s in lobby["spieler"]}["Ben"], punkte["Ben"])
        # Direkt aus der Auflösung zur nächsten Frage starten (Host-Knopf „Nächste Frage“).
        lobby = self.aktion(code, host, "start", frage=FRAGE)
        self.assertEqual(lobby["runde"], 2)
        self.assertEqual(lobby["phase"], "frage")
        self.assertTrue(all(s["hat"] is False for s in lobby["spieler"]))
        daten, fehler, status = app.live_aktion(code, {"token": host, "typ": "start", "frage": FRAGE})
        self.assertEqual(status, 409, "Während der Frage nicht startbar")
        lobby = self.aktion(code, host, "antwort", wahl=0)
        self.assertEqual(lobby["phase"], "frage")
        lobby = self.aktion(code, host, "aufloesen")
        self.assertEqual(lobby["phase"], "aufloesung")
        self.assertGreater(lobby["spieler"][0]["punkte"], 0)
        # Ende: Rangliste bleibt, Nochmal setzt Punkte zurück.
        lobby = self.aktion(code, host, "ende")
        self.assertEqual(lobby["phase"], "ende")
        self.assertEqual(len(lobby["rangliste"]), 3)
        self.assertEqual(lobby["rangliste"][0]["platz"], 1)
        lobby = self.aktion(code, host, "nochmal")
        self.assertEqual(lobby["phase"], "lobby")
        self.assertEqual(lobby["runde"], 0)
        self.assertTrue(all(s["punkte"] == 0 for s in lobby["spieler"]))

    def test_antwort_ungueltig_und_zeitablauf(self):
        code, host = self.host()
        ben = self.beitreten(code, "Ben")
        daten, fehler, status = app.live_aktion(code, {"token": ben, "typ": "antwort", "wahl": 0})
        self.assertEqual(status, 409, "Ohne Frage keine Antwort")
        self.aktion(code, host, "start", frage=FRAGE)
        daten, fehler, status = app.live_aktion(code, {"token": ben, "typ": "antwort", "wahl": 9})
        self.assertEqual(status, 400)
        # Zeit abgelaufen: Sicht löst automatisch auf, späte Antwort wird abgelehnt und bringt keine Punkte.
        app.LIVE_LOBBYS[code]["frage"]["startZeit"] = time.time() - 40
        lobby = app.live_raum_oeffnen(code, ben)[0]["lobby"]
        self.assertEqual(lobby["phase"], "aufloesung")
        self.assertEqual(lobby["restMs"], 0)
        daten, fehler, status = app.live_aktion(code, {"token": ben, "typ": "antwort", "wahl": 0})
        self.assertEqual(status, 409)
        lobby = app.live_raum_oeffnen(code, ben)[0]["lobby"]
        self.assertEqual([s for s in lobby["spieler"] if s["name"] == "Ben"][0]["punkte"], 0)
        self.assertIsNone([s for s in lobby["spieler"] if s["name"] == "Ben"][0]["wahl"])
        # „weiter“ bringt zurück in die Lobby und leert die Frage.
        lobby = self.aktion(code, host, "weiter")
        self.assertEqual(lobby["phase"], "lobby")
        self.assertIsNone(lobby["frage"])

    def test_frage_validierung(self):
        code, host = self.host()
        for kaputt in (None, {}, {"text": "x", "optionen": ["a", "b"], "richtig": 0}, {"text": "x", "optionen": ["a", "b", "c", "d"], "richtig": 4}, {"text": "", "optionen": ["a", "b", "c", "d"], "richtig": 0}):
            daten, fehler, status = app.live_aktion(code, {"token": host, "typ": "start", "frage": kaputt})
            self.assertEqual(status, 400, str(kaputt))
        # Dauer wird begrenzt, Optionen werden bereinigt.
        lobby = self.aktion(code, host, "start", frage={"id": "x", "text": "  Frage   eins  ", "optionen": [" a ", "b", "c", "d"], "richtig": 1, "dauer": 999})
        self.assertEqual(lobby["frage"]["text"], "Frage eins")
        self.assertEqual(lobby["frage"]["dauer"], 60)

    def test_host_wechsel_und_verlassen(self):
        code, host = self.host()
        ben = self.beitreten(code, "Ben")
        lobby = self.aktion(code, host, "verlassen")
        self.assertEqual([s["name"] for s in lobby["spieler"]], ["Ben"])
        lobby_ben = app.live_raum_oeffnen(code, ben)[0]["lobby"]
        self.assertTrue(lobby_ben["host"], "Ben übernimmt als Gastgeber")
        lobby = self.aktion(code, ben, "verlassen")
        self.assertIsNone(lobby)
        self.assertNotIn(code, app.LIVE_LOBBYS)
        # Volle Lobby: 16 Spieler sind das Maximum.
        code, _ = self.host("Host")
        for i in range(15):
            self.beitreten(code, "Spieler" + str(i))
        daten, fehler, status = app.live_beitreten(code, {"name": "Zusatz"})
        self.assertEqual(status, 409)
        self.assertIn("voll", fehler)

    def test_host_schliesst_lobby_fuer_alle(self):
        code, host = self.host()
        ben = self.beitreten(code, "Ben")
        daten, fehler, status = app.live_aktion(code, {"token": ben, "typ": "schliessen"})
        self.assertEqual(status, 403, "Nur der Host darf schließen")
        daten, fehler, status = app.live_aktion(code, {"token": host, "typ": "schliessen"})
        self.assertEqual((fehler, status), ("", 200))
        self.assertIsNone(daten["lobby"])
        self.assertNotIn(code, app.LIVE_LOBBYS)
        daten, fehler, status = app.live_raum_oeffnen(code, ben)
        self.assertEqual(status, 404)

    def test_punkte_formel(self):
        self.assertEqual(app.live_punkte(True, 0, 15000), 150)
        self.assertEqual(app.live_punkte(True, 7500, 15000), 125)
        self.assertEqual(app.live_punkte(True, 15000, 15000), 100)
        self.assertEqual(app.live_punkte(False, 0, 15000), 0)


class OnlinePauseTest(unittest.TestCase):
    """Runde 2.6: Pause bei Verbindungsabbruch im Online-Spiel und Zuschauer-Sicht."""

    def setUp(self):
        app.ONLINE_RAEUME.clear()

    def raum(self):
        daten, fehler, status = app.online_erstellen({"name": "Anna", "modus": "x01", "elo": False})
        self.assertEqual((fehler, status), ("", 200), fehler)
        code, host = daten["code"], daten["token"]
        beitritt, fehler, status = app.online_beitreten(code, {"name": "Ben"})
        self.assertEqual((fehler, status), ("", 200), fehler)
        return code, host, beitritt["token"]

    def test_pause_bei_offline_spieler_und_weiter_bei_wiederverbindung(self):
        code, host, ben = self.raum()
        raum = app.ONLINE_RAEUME[code]
        spiel = {
            "id": "s1", "modus": "x01", "aktiv": 0, "sieger": None,
            "spieler": [{"name": "Anna", "punkte": 501}, {"name": "Ben", "punkte": 501}],
            "einstellungen": {"start": 501},
        }
        daten, fehler, status = app.online_aktion(code, {"token": host, "typ": "start", "spiel": spiel})
        self.assertEqual((fehler, status), ("", 200), fehler)
        sicht = daten["raum"]
        self.assertFalse(sicht["pause"]["aktiv"])
        self.assertEqual(sicht["pause"]["spieler"], [])
        self.assertTrue(all(s["online"] for s in sicht["spieler"]))
        # Ben sendet 20 Sekunden kein Lebenszeichen -> Spiel pausiert für Anna.
        for s in raum["spieler"]:
            if s["name"] == "Ben":
                s["gesehen"] = time.time() - 20
        daten, fehler, status = app.online_raum_oeffnen(code, host)
        self.assertEqual((fehler, status), ("", 200))
        sicht = daten["raum"]
        self.assertTrue(sicht["pause"]["aktiv"])
        self.assertEqual(sicht["pause"]["spieler"], ["Ben"])
        self.assertIsNotNone(sicht["spiel"], "Spielstand bleibt in der Pause erhalten")
        self.assertEqual(sicht["spiel"]["spieler"][0]["punkte"], 501)
        # Ben ist wieder da -> Pause endet, Zustand bleibt, der nächste Wurf geht durch.
        daten, fehler, status = app.online_raum_oeffnen(code, ben)
        self.assertEqual((fehler, status), ("", 200))
        sicht = daten["raum"]
        self.assertFalse(sicht["pause"]["aktiv"])
        self.assertTrue(all(s["online"] for s in sicht["spieler"]))
        neuer_stand = copy.deepcopy(raum["spiel"])
        neuer_stand["spieler"][0]["punkte"] = 481
        daten, fehler, status = app.online_aktion(code, {"token": host, "typ": "stand", "version": raum["version"], "spiel": neuer_stand})
        self.assertEqual((fehler, status), ("", 200), fehler)
        self.assertEqual(daten["raum"]["spiel"]["spieler"][0]["punkte"], 481)

    def test_pause_nur_waehrend_laufendem_spiel(self):
        code, host, _ = self.raum()
        raum = app.ONLINE_RAEUME[code]
        for s in raum["spieler"]:
            s["gesehen"] = time.time() - 20
        sicht = app.online_sicht(raum, host)
        self.assertFalse(sicht["pause"]["aktiv"], "Ohne laufendes Spiel keine Pause")
        self.assertEqual([s["online"] for s in sicht["spieler"]], [False, False])

    def test_zuschauer_sicht_zeigt_nur_laufendes_spiel(self):
        self.assertIsNone(app.zuschauer_spiel({}))
        daten = {"laufendesSpiel": {
            "id": "z1", "modus": "x01", "aktiv": 1, "leg": 2, "sieger": None,
            "einstellungen": {"start": 501, "legs": 3, "doubleOut": True},
            "spieler": [{"name": "Anna", "punkte": 120, "legs": 1}, {"name": "Ben", "punkte": 301, "legs": 0, "bot": True}],
            "letzteAufnahme": {"spieler": 0, "darts": [{"segment": 20, "mult": 3}]},
        }}
        sicht = app.zuschauer_spiel(daten)
        self.assertEqual(sicht["modus"], "x01")
        self.assertEqual(sicht["leg"], 2)
        self.assertEqual(sicht["legsZiel"], 3)
        self.assertEqual([p["name"] for p in sicht["spieler"]], ["Anna", "Ben"])
        self.assertEqual(sicht["letzteAufnahme"]["darts"][0]["segment"], 20)
        self.assertNotIn("einstellungen", sicht)
        self.assertNotIn("aufnahmenLog", sicht)


if __name__ == "__main__":
    unittest.main(verbosity=1)
