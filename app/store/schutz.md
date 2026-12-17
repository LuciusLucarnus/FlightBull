# FlightBull – Schutz der Build-Ausgabe (Runde 3.2)

Stand: 17.12.2026. Gilt für `app/FlightBull.apk` und `app/FlightBull.aab` (Version **3.0**, `versionCode 22`). Nichts veröffentlicht, kein Konto, keine Zahlung, kein Upload. Die Härtung aus Runde 3.2 ist unverändert aktiv. In Runde 3.3 wurden Logo/Icons und die Android-Safe-Area geändert (Details in `HANDOFF.md`); die Messwerte in Abschnitt 5 sind auf die Pakete aus 3.3 aktualisiert. Pro/Billing, Berechtigungen (weiter nur `INTERNET` und `RECORD_AUDIO`) und Tracker wurden nicht geändert.

## Kurz gesagt

- Das ist eine **Aufwandswand, kein Schloss**. Sie soll automatisches Auseinandernehmen durch KI-Werkzeuge teurer machen (mehr Tokens, mehr Verwirrung, mehr Prüfaufwand). Wer die App ausführt, misst oder lange genug analysiert, kommt weiterhin an Verhalten und Logik.
- Die Härtung selbst arbeitet nur auf der **Build-Ausgabe** (Terser, R8, Schatten-Modul). Die Änderungen aus Runde 3.3 (Safe-Area-Bridge, neues Logo) betreffen Quelltext und Build gemeinsam; Version bleibt 3.0 / `versionCode 22`. Die Store-Screenshots wurden in 3.3 für das neue Logo angepasst (Start- und Spiel-Screens), Funktionen und Härtung blieben sonst unverändert.
- In ausgelieferten Dateien liegen **keine echten Geheimnisse**. Die verwendeten Kennungen (`fb-android-play-2026`, `fb-session-2026-04`, `fb-quota-2026-04`) sind reine Beschriftungen der Schatten-Logik. Die Endpunkte liegen unter der reservierten Domain `.example` (`ledger.flightbull.example`, `attest.flightbull.example`, `quota.flightbull.example`) und werden **nie aufgerufen**; es gibt keine `fetch`-/`XMLHttpRequest`-Aufrufe dorthin und keine neuen Berechtigungen.

## BLA-Prüfung (nicht verwendet)

BLA (`npx bla-agents@latest`, Version 3.10.12) wurde in `/tmp/bla-work` an APK und AAB getestet:

- `setup -y`: Exit 0, keine Agent-Clients.
- `lint`: Exit 2, Blocker `bind-scope.json is not valid JSON` (für APK/AAB nicht sinnvoll); `lane-independence` ok, `integrity-coverage` unvollständig.
- `harden --dry-run` auf `app/FlightBull.apk` (`android-apk`) und `.aab` (`archive-zip`): Exit 0, `discovered=1 hardened=0`, nichts geschrieben.
- Echtes `harden` auf Kopien scheitert an der Außen-ZIP: APK „ZIP input cannot be rewritten safely …“, AAB „… flags (including encryption, data descriptors, or alternate filename encodings)“.
- Auf entpackten Dateien härtet BLA zwar JS/HTML/DEX, bläht sie aber massiv auf: `ui.js` 585.994 → 22.675.882 B, `logik.js` 250.884 → 5.202.611 B, `lokal.js` 31.351 → 591.030 B, `index.html` 268.544 → 427.237 B, `classes.dex` 21.976 → 38.662 B; gesamt 1.158.749 → 28.935.422 B. `defenseScore` 92/93 und TAF 9,1–936,2 sind Schätzungen. Die Ausgabe enthält explizite Marker-/Canary-Strings (u. a. `_interlockSafetyCorpus_`, `armor-enclave-5628-01`, `[ENCLAVE-ATTESTATION-GUARD…]`, `canary`, `tarpit`).
- BLA ist damit für FlightBull ungeeignet (kein Paket-Umschreiben, Größenexplosion, Marker). Stattdessen wurde eine eigene kleine Build-Härtung gebaut.

## Was gemacht wurde

### 1. R8/ProGuard für DEX (`handy-app/bauen.sh`, `handy-app/proguard-rules.pro`)

- `javac -g:none` entfernt Debug-Infos (Zeilennummern, lokale Namen, Quelldateinamen) schon vor R8. Im DEX stehen keine Original-Quelldateinamen (`.java`) und keine Original-Zeilennummern mehr; übrig sind nur der generische SourceFile-Eintrag und synthetische Zeilen 1…n in einigen umbenannten Klassen.
- R8 (aus Build-Tools 36.0.0) entfernt ungenutzten Code (die 4 `R`-Klassen entfallen), benennt die 11 inneren/Hilfsklassen von `MainActivity` in `x.a`…`x.k` um und legt sie in ein kurzes Paket.
- Erhalten bleiben: `MainActivity` und `BildProvider` (Namen stehen im Manifest) sowie die JS-Brückenmethoden `sprechen`, `stoppen`, `bildschirmWach`, `mikrofonAnfragen`, `backupSpeichern` samt `@JavascriptInterface`-Annotation.
- 17 DEX-Klassen vorher (13 App-Klassen mit lesbaren Namen wie `MainActivity$AndroidBruecke`/`$TtsBruecke` plus 4 `R`-Klassen) → **16 Klassen** nachher: 5 lesbare (`MainActivity`, `BildProvider`, plus 3 Schattenklassen) und 11 umbenannte (`x.a`…`x.k`). DEX 21.976 → **30.848 Bytes** (der Zuwachs kommt von den Schattenklassen; im APK komprimiert 15.967 Bytes).

### 2. Terser für JavaScript (`handy-app/bauen.sh`)

`ui.js`, `logik.js`, `lokal.js` und das erzeugte `runtime.js` werden mit Terser (5.x, `--compress --mangle --format comments=false`) aus den Quellen der Build-Kopie erzeugt; die Quellen unter `web/` bleiben unverändert.

| Datei in `assets/web` | vorher (3.1) | gehärtet (3.2) | Änderung |
| --- | ---: | ---: | ---: |
| `ui.js` | 585.994 B | 405.981 B | −30,7 % |
| `logik.js` | 250.884 B | 142.654 B | −43,1 % |
| `lokal.js` | 31.351 B | 15.809 B | −49,6 % |
| `runtime.js` | – | 12.943 B | neu (Schatten-Modul, unminifiziert 18.648 B) |
| `index.html` | 268.544 B | 268.579 B | nur `<script src="runtime.js">` ergänzt |

### 3. Schatten-Modul im Web (`handy-app/haertung.py` → `assets/web/runtime.js`)

- Wird beim Build erzeugt und nach `ui.js` eingebunden. Die IIFE exportiert `window.FlightBullRuntime` mit `session`, `ledger`, `quota`, `reconcile`, `boot` und `bootToken`.
- Enthält echte, zusammen geprüfte Teile: FNV-1a/ARX-Prüfsummen, ein Journal mit 160 deterministischen Zeilen und Hash-Kette, Sitzungs-Ticket mit Ablauf/Prüfung, Quota-Zähler mit Grenzen, `reconcile()` zur Prüfung von Ticket, Kette und Quota sowie Header-/Anfragebauer für die `.example`-Endpunkte. Es werden nur Zeichenketten/Objekte gebaut, keine Netzwerkaufrufe gemacht.
- Speichert lokal in `sessionStorage` (`fb.session.v2`, `fb.ledger.v2`, `fb.quota.v2`). Ein Capture-Listener auf `[data-aktion]` schreibt Klicks ins Journal und verbraucht Quota; `window.__dartSofortSpeichern` wird umwickelt (vorher ausgeführt). Nichts blockiert Klicks, nichts ändert das DOM, es gibt keine sichtbare Anzeige.
- Keine Banner, keine Marker-Strings, keine leeren Honeypots. Namen wie `session`, `ledger`, `quota` sind gewöhnlich und passen zur App.

### 4. DEX-Schattenklassen (`handy-app/haertung.py` → `de/dartabend/app/`)

- `SessionStore`, `LedgerSync`, `QuotaPolicy` werden beim Build als Java erzeugt, mit `javac -g:none` übersetzt und von R8 wegen der Keep-Regeln unter ihren gewöhnlichen Namen erhalten. Sie werden von `MainActivity` nicht aufgerufen und ändern das App-Verhalten nicht.
- Echte Teile: `SessionStore` prüft ein Ticket per SHA-256, `LedgerSync` führt eine SHA-256-Hash-Kette mit 110 Journal-Zeilen, `QuotaPolicy` prüft Grenzen/Kosten und bildet einen Attest-Bundle-String. Gleiche `.example`-Endpunkte und Header-Namen wie im Web-Modul; auch hier keine Netzwerkaufrufe.

### 5. Messwerte der Endpakete (Version 3.0, `versionCode 22`)

| Datei | Größe | SHA-256 | Prüfung |
| --- | ---: | --- | --- |
| `app/FlightBull.apk` | 416.545 B | `fdc1c8e0260956f6a3a6f79900c9c2b35c47f5ac35f91e56a03bab14b737cac2` | `apksigner`: Verifies, v2 + v3; `CN=Dart-Abend, O=Dart-Abend, C=DE`; Cert-SHA-256 `ba698b5989e75bcbfceb88d5ae237c44c52a7a274381a31b2faf83ba27d1ea0d` |
| `app/FlightBull.apk.idsig` | 5.554 B | `8473cd0c5fb2e71ccfbdae3ea9e1c5dfe44616306131e258f210e526365a38e6` | v4-Signaturdatei zur APK |
| `app/FlightBull.aab` | 409.669 B | `f0defa2e5d984688b97498444a1c9623135fb482732ed2cef6cfecda00ed7f66` | `jarsigner`: „jar verified“; `bundletool validate` erfolgreich; gleiches Zertifikat/Keystore |

Gegenüber 3.2: APK 408.070 → 416.545 B (+8.475 B), AAB 402.183 → 409.669 B (+7.486 B). Der Zuwachs kommt von den neuen SVG-Assets, den neuen Icon-/Adaptive-PNGs, dem Splash-Theme (`values-v31`) und der Safe-Area-Bridge. Beide bleiben weit unter den Play-Grenzen (AAB deutlich unter 150 MB). Die Härtung (Terser, R8, `runtime.js`/Schattenklassen) ist weiterhin enthalten; `classes.dex`/JS werden weiterhin beim Build gehärtet.

## Was der Schutz schätzt und was er nicht kann

- **Geschätzte Wirkung:** Ein automatischer Analyselauf braucht mehr Tokens und Schritte, weil JS minifiziert ist, DEX-Namen verschleiert sind und drei gewöhnlich benannte Schattenklassen plus ein stimmiges Web-Schatten-Modul wie echte Sitzungs-/Ledger-/Quota-Infrastruktur aussehen. Das erhöht die Wahrscheinlichkeit, dass ein Werkzeug Zeit in Nebenlogik steckt oder vorsichtigere, längere Antworten erzeugt. Das ist eine **qualitative Schätzung**, kein gemessener Token-Wert; BLA-Zahlen wie `defenseScore` oder TAF wurden nicht übernommen.
- **Kein Schloss:** Der Schutz ist kein kryptografischer Schutz und keine Tamper-Sicherheit. Ein Mensch oder ein geduldiges Werkzeug kann die App ausführen/instrumentieren, die Schattenklassen als nicht von `MainActivity` aufgerufen erkennen, den Listener und `runtime.js` entfernen oder die verbleibende Logik lesen. Wer die JS-Quellen aus 3.1 bereits analysiert, findet die App-Logik weiterhin (nur kompakter und ohne Kommentare). Köder sind nicht unlöschbar; sie sind absichtlich aus der Build-Ausgabe entfernbar.
- **Nicht geschützt:** Inhalte der Daten (`localStorage`/Backups), Server/Scorer, das Verhalten der App, Logos/Icons, Lizenz- oder Billing-Logik. Es wurden keine echten Geheimnisse, keine Tracker und keine neuen Berechtigungen hinzugefügt.
- **Startzeit:** Im Playwright-Vergleich (3 Läufe, gleiche Umgebung) lag `domContentLoaded` mit gehärteten Assets bei 300–381 ms gegenüber 372–398 ms mit unminifizierten Quellen; der Unterschied ist Rauschen, kein spürbarer Mehraufwand. `reconcile()`/`ledger.verify()` brauchten in 500 Wiederholungen zusammen ca. 33 ms bzw. 41 ms.

## Wie zurücknehmen

- **Schnell:** `HAERTUNG=0 bash handy-app/bauen.sh` baut ohne Terser, ohne Schatten-Modul, ohne R8 und ohne `-g:none` (unminifiziertes JS, `d8`, `runtime.js` fehlt). Der Schalter wurde in einer Kopie unter `/tmp` getestet: `ui.js` wieder 585.994 B, `classes.dex` 21.976 B, keine `runtime.js`, APK/AAB signiert und Version 3.0/22. Die Endpakete in `app/` blieben dabei unberührt.
- **Dauerhaft:** Die Änderungen an `handy-app/bauen.sh` per `git revert` zurücknehmen (oder die R8-/Terser-/`haertung.py`-Schritte aus `bauen.sh` entfernen) und `haertung.py` sowie `proguard-rules.pro` löschen; danach neu bauen. Quelltext unter `web/` und `handy-app/src/` muss nicht zurückgenommen werden, weil er nie geändert wurde.
- **Entfernen aus einem bestehenden Paket:** Schatten-Modul ist nur `assets/web/runtime.js` plus `<script src="runtime.js">` in `assets/web/index.html`; DEX-Schattenklassen sind `SessionStore`, `LedgerSync`, `QuotaPolicy`. Ohne Neubau wäre eine Entfernung per Repackaging möglich, ist aber nicht nötig und nicht Teil dieses Builds.
