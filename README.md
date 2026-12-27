# FlightBull

FlightBull is a dart scoring app for casual games with friends. It replaces the paper board: enter each throw, and the app counts the score, checks the checkout, and saves the game. You get stats, a heatmap, player records, a live lobby for a TV, and pro bots to play against. No account and no internet needed. Built as a web app and an Android app in one repo.

<img src="assets/brand/flightbull-logo-dark-bg.svg" alt="FlightBull" width="220">

## Landing page

The static landing page for FlightBull is in the repository root. Each topic has its own page:

- `index.html`: start page with the hero and the APK button
- `funktionen.html`: So funktioniert's (X01, Cricket, Trainingsspiele, Gruppenspiele, Online, Bots und Karten)
- `kamera.html`: Kamera-Scorer in drei Schritten
- `screenshots.html`: screenshot gallery with seven images
- `pro.html`: Kostenlos und Pro
- `download.html`: downloads for Windows, Android and Linux, plus the macOS build path
- `styles.css`, `app.js`: shared styles and scripts for all pages
- `assets/brand/`: the five official SVG logos, unaltered, including their c2pa metadata
- `assets/fonts/`: local Barlow Condensed files
- `assets/landing-vergleich/`: before and after screenshots of the redesign at 1440, 1280, 820, 390 and 360 px, plus round 2 at 390 and 1440 px (`runde2-390.jpg`, `runde2-1440.jpg`)
- The pages show the current store screenshots from `app/store/screenshots/` and use `app/store/feature-grafik.png` as their social preview image.
- The Download page (`download.html`) links to the install files for Windows, Android and Linux in this repository and points to the macOS build script.

## Downloads

The Download page (`download.html`) links to the install files in this repository:

- `app/FlightBull.apk`: the Android app, Version 4.15 (`versionCode 36`, 573,539 bytes, about 0.5 MB, SHA-256 `29c15bd2ba4658da4ab17c6e6a862589b29a45200e07932ec2bd288f5ae154ca`)
- `app/pc/FlightBull.exe`: the Windows desktop app, Version 4.17 (64-bit, 71,119,872 bytes, about 68 MB, SHA-256 `1e668f3629aca9000b2153dde930b6be4710f95c118fa4b51df7e3c8ac561c1b`). No installation and no Python needed. The EXE is unsigned, so Windows may ask at the first start. Details are in `app/pc/README.md`.
- `app/pc/FlightBull-linux-x86_64.tar.gz`: the Linux desktop app, Version 4.17 (x86_64, 83,229,944 bytes, about 79 MB, glibc 2.17 or newer, SHA-256 `e9c98dc9299d50bd93e906a93d50bc0e94d6fca8819c244e3743f4b9a02f63b5`). No installation, no Python and no FUSE needed. Unpack it, then open `FlightBull.sh` or `FlightBull.desktop`. Details are in `app/pc/README.md`.
- macOS: no finished package yet. On a Mac, double-click `app/pc/build_macos.command` to build `FlightBull.app` (Apple Silicon or Intel); the guide in `app/pc/README.md` covers the steps and the Gatekeeper hint.

No framework, no build step, no external resources. To preview locally, serve the repository root (this also makes the download links work):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` (or open `index.html` directly). To host the page, upload the repository root as a static site.

## App

The FlightBull app source lives in `app/`. It is the same web app for desktop and Android, with the local server, camera scorer, Android shell, docs, store material and tests. The built PC packages are Version 4.17; the Android packages in `app/` are Version 4.15 (`versionCode 36`) until the 4.17 Android build is added.

- `app/web/`: HTML, CSS, JavaScript, local fonts and logo SVGs
- `app/app.py`, `app/vision.py`, `app/scorer/`: local server and camera scorer
- `app/handy-app/`: Android manifest, Java sources, resources, icon builder and `bauen.sh`
- `app/designs/`, `app/store/`: screenshot gallery, brand files, store texts and screenshots
- `app/ANLEITUNG.md`, `app/HANDOFF.md`, `app/store/store-checkliste.md`: usage, development notes and release checklist
- `app/FlightBull.apk`, `app/FlightBull.aab`, `app/FlightBull.apk.idsig`: built Version 4.15 packages
- `app/pc/FlightBull.exe`: built Windows desktop app, Version 4.17
- `app/pc/FlightBull-linux-x86_64.tar.gz`: built Linux desktop app, Version 4.17
- `app/pc/build_macos.command`: macOS build script (builds `FlightBull.app` on a Mac, not tested yet)
- `app/test_logik.cjs`, `app/test_lokal.cjs`, `app/test_live.py`, `app/test_vision.py`, `app/scorer/test_*.py`: tests

Run the tests from `app/` with Node.js and Python 3 (see `app/requirements.txt`, `app/ANLEITUNG.md`):

```bash
cd app
node test_logik.cjs
node test_lokal.cjs
python3 test_live.py
python3 test_vision.py
python3 scorer/test_scorer.py
python3 scorer/test_client.py
```

Build the Android APK and AAB from `app/` on Linux with JDK 17, Android build-tools 36.0.0, Android Platform 36, bundletool and Terser (details in `app/ANLEITUNG.md`):

```bash
cd app
ANDROID_TOOLS=/path/to/android-tools bash handy-app/bauen.sh
```

The signing keystore and its password are not in this repository. The build reads `KEYSTORE` (path to the `.jks` file), `KEYSTORE_PASS`, and optionally `KEY_ALIAS` and `KEY_PASS` from environment variables, or from a gitignored `app/handy-app/keystore.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`). Without signing data, `bauen.sh` stops with a clear error message.

## Hardware

`hardware/` contains the FlightBull hardware work: the sensor-dart firmware for the ESP32-C3 (IMU speed estimate and BLE notifications) and the Python/OpenCV camera-scoring tool with a synthetic test-clip generator, docs and a project plan.

Current state: software only. The camera scorer passes its tests on synthetic videos, and the firmware builds with PlatformIO and passes its C++ host tests. It still needs real cameras, a real ESP32-C3 and IMU setup, and real throws to test and calibrate. There is no finished sensor dart yet.

See [`hardware/README.md`](hardware/README.md) for setup, commands and limits.

## Status (Version 4.17, December 2026)

FlightBull is not in the Play Store yet. FlightBull Pro is planned as a one-time unlock for the remaining coach lessons. Version 4.17 has no real payment flow, Pro can be enabled locally as a free test flag, and there is no price yet. Pro bots are approximations based on public statistics and are not affiliated with the named players. Version 4.17 adds a local K.o. tournament for 4 or 8 players (humans and bots mixed, results advance through the bracket, bot-only matches run automatically), a tournament card to share (black, white, `#E63E4A`), and locally saved tournament state. The Windows and Linux packages are Version 4.17; the Android packages in this repository are still Version 4.15.
