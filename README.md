# FlightBull

FlightBull is a dart scoring app for casual games with friends. It replaces the paper board: enter each throw, and the app counts the score, checks the checkout, and saves the game. Scoring, one leg, average, normal bots, basic stats and the 5 free coach lessons stay free. Pro adds pro bots with real stats (Luke Littler is free to try), the throw map with single, double and triple per number, deeper stats, unlimited coach lessons, custom bots, the full yearly review and PDF/CSV export. Every bot and the coach has an avatar; free coach lessons refill by one per week while below 5. No account and no internet needed. Built as a web app and an Android app in one repo.

<img src="assets/brand/flightbull-logo-dark-bg.svg" alt="FlightBull" width="220">

## Landing page

The static landing page for FlightBull is in the repository root. Each topic has its own page:

- `index.html`: start page with the hero and the APK button
- `funktionen.html`: So funktioniert's (X01, Cricket, Trainingsspiele, Gruppenspiele, Online, Bots und Karten)
- `kamera.html`: Kamera-Scorer in drei Schritten
- `screenshots.html`: screenshot gallery with ten images from the current source state
- `pro.html`: Kostenlos oder Pro with a Free/Pro switch, the Pro feature tabs, the weekly coach refill and the avatars
- `download.html`: downloads for Windows, Android and Linux, plus the macOS build path
- `styles.css`, `app.js`: shared styles and scripts for all pages
- `assets/brand/`: the five official SVG logos, unaltered, including their c2pa metadata
- `assets/fonts/`: local Barlow Condensed files
- `assets/landing-vergleich/`: before and after screenshots of the redesign at 1440, 1280, 820, 390 and 360 px, plus round 2 at 390 and 1440 px (`runde2-390.jpg`, `runde2-1440.jpg`)
- The pages show the current store screenshots from `app/store/screenshots/` (14 images, 1080 × 1920, retaken for the Free/Pro round) and use `app/store/feature-grafik.png` as their social preview image.
- `index.html` has a Free/Pro switch and a showcase of the 29 local avatar SVGs from `app/web/avatars/`.
- The Download page (`download.html`) links to the install files for Windows, Android and Linux in this repository and points to the macOS build script.

## Downloads

The Download page (`download.html`) links to the install files in this repository:

- `app/FlightBull.apk`: the Android app, Version 4.18 (`versionCode 38`, 585,827 bytes, about 0.6 MB, SHA-256 `299b65b60df1a3c25a8f384976165ab15f995131e7b3ea68aad4357e14b58ac8`)
- `app/pc/FlightBull.exe`: the Windows desktop app, Version 4.18 (64-bit, 71,123,968 bytes, about 68 MB, SHA-256 `394e3aee97228c49ee4f9333d68970f14d67465f9a458c873aa8481395297cec`). No installation and no Python needed. The EXE is unsigned, so Windows may ask at the first start. Details are in `app/pc/README.md`.
- `app/pc/FlightBull-linux-x86_64.tar.gz`: the Linux desktop app, rebuilt from the current source with version label 4.18 (x86_64, 94,109,105 bytes, about 90 MB, glibc 2.17 or newer, SHA-256 `cc7733f6ff91e47da017c04d3d8d61d7edc3a1ee23b47461ba0b2b3696a4161a`). It includes the camera throw analysis ("Wurf-Analyse"): pose detection bundled locally with MediaPipe Pose, skeleton and wrist path, comparison of two throws and tips, rolling score digits on every score display, and one real sliding switch for every on/off option. No installation, no Python and no FUSE needed. Unpack it, then open `FlightBull.sh` or `FlightBull.desktop`. Details are in `app/pc/README.md`.
- macOS: no finished package yet. The build script `app/pc/build_macos.command` is on 4.18 (no macOS package in the repo, it needs a Mac). On a Mac, double-click it or run `cd app && bash pc/build_macos.command` to build `FlightBull.app` (Apple Silicon or Intel); the guide in `app/pc/README.md` covers the steps and the Gatekeeper hint.

**Source and packages:** the source in this repo has the next rounds (after a match win a choice appears: keep playing the next leg, start a new round with the same players, or finish the game and open the end screen with statistics; plus player cards as a stack at the top right, the active player's card pulled to the front bottom left with a soft animation, the Free/Pro split, avatars, weekly coach refill, the landing update, and the free camera throw analysis "Wurf-Analyse" with locally bundled pose detection, skeleton, hand path, throw comparison and tips, rolling score digits when a score changes, and real sliding switches for all on/off options). The Linux package was rebuilt from this source and keeps the 4.18 version label. The checked-in APK, AAB and EXE are still the earlier 4.18 build and do not contain these changes yet. Rebuild and set the next version before the next store upload.

No framework, no build step, no external resources. To preview locally, serve the repository root (this also makes the download links work):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` (or open `index.html` directly). To host the page, upload the repository root as a static site.

## App

The FlightBull app source lives in `app/`. It is the same web app for desktop and Android, with the local server, camera scorer, Android shell, docs, store material, tests and the built packages for Version 4.18 (`versionCode 38`; Android, Windows and Linux are 4.18, the macOS build script is on 4.18 but has no package yet).

- `app/web/`: HTML, CSS, JavaScript, local fonts, logo SVGs and 29 avatar SVGs in `app/web/avatars/`
- `app/app.py`, `app/vision.py`, `app/scorer/`: local server and camera scorer
- `app/handy-app/`: Android manifest, Java sources, resources, icon builder and `bauen.sh`
- `app/designs/`, `app/store/`: screenshot gallery, brand files, store texts and screenshots
- `store/closed-test-plan.md`: plan for the Google Play closed test (12+ testers, 14 days, release notes 4.18, checklist)
- `app/ANLEITUNG.md`, `app/HANDOFF.md`, `app/store/store-checkliste.md`: usage, development notes and release checklist
- `app/FlightBull.apk`, `app/FlightBull.aab`, `app/FlightBull.apk.idsig`: built Version 4.18 packages
- `app/pc/FlightBull.exe`: built Windows desktop app, Version 4.18
- `app/pc/FlightBull-linux-x86_64.tar.gz`: built Linux desktop app, Version 4.18
- `app/pc/build_macos.command`: macOS build script on 4.18 (builds `FlightBull.app` on a Mac only, no macOS package in the repo, not tested yet)
- `app/test_logik.cjs`, `app/test_lokal.cjs`, `app/test_live.py`, `app/test_vision.py`, `app/scorer/test_*.py`: tests

From the repository root, `npm run check` runs the syntax checks and the three Node test suites (`test_logik.cjs`, `test_lokal.cjs`, `test_ui_texte.cjs`); `npm test` runs the suites alone. Run all tests from `app/` with Node.js and Python 3 (see `app/requirements.txt`, `app/ANLEITUNG.md`):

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

## Status (Version 4.18, December 2026)

FlightBull is not in the Play Store yet. FlightBull Pro is planned as a one-time unlock for the remaining coach lessons. Version 4.18 has no real payment flow: the five basic coach lessons are free, Pro can be enabled locally as a free test flag, and there is no price yet. Pro bots are approximations based on public statistics and are not affiliated with the named players. Version 4.18 completes the local year in review (Wrapped): up to 9 slides with legs, average, best leg, most played mode, longest streak, favourite double, double hit rate, best month and a year motto, in German or English, shared as a 1080 x 1350 PNG card through the system share sheet (fallback preview with a save button). All data stays on the device. The 10 store screenshots and the updated gallery images show 4.18 (Wrapped slides, shared card, records, coach with the free lessons and the Pro barrier). The Android, Windows and Linux packages are Version 4.18 (`versionCode 38`); no macOS package exists yet. The Google Play closed test is prepared in `store/closed-test-plan.md`.
