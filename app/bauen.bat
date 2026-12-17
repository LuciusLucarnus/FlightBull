@echo off
chcp 65001 >nul
set PYTHONUTF8=1
cd /d "%~dp0"
title FlightBull - exe bauen

if not exist ".venv\Scripts\python.exe" (
  echo  Bitte zuerst einmal "starten.bat" doppelklicken.
  pause
  exit /b 1
)

set ICON=
if exist "icon.ico" set ICON=--icon "%CD%\icon.ico"

".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -q pyinstaller
".venv\Scripts\python.exe" -m PyInstaller --noconfirm --clean --onefile --windowed ^
  --name "FlightBull" %ICON% ^
  --add-data "%CD%\web;web" ^
  --collect-all cv2 --collect-all webview ^
  --hidden-import webview.platforms.edgechromium ^
  --hidden-import webview.platforms.winforms ^
  --distpath "%CD%" --workpath "%CD%\build\work" --specpath "%CD%\build" ^
  "%CD%\app.py"

if errorlevel 1 (
  echo.
  echo  Das Bauen hat nicht geklappt. Siehe die Meldung oben.
  pause
  exit /b 1
)

echo.
echo  Fertig: "FlightBull.exe" liegt in diesem Ordner.
echo  Die Oberflaeche steckt in der Exe. Der Ordner "daten" entsteht beim ersten Start daneben.
pause
