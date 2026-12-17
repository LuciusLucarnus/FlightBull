@echo off
chcp 65001 >nul
set PYTHONUTF8=1
cd /d "%~dp0"
title FlightBull

if not exist ".venv\Scripts\python.exe" (
  echo.
  echo  Einmalige Einrichtung. Das dauert beim ersten Mal ein bis zwei Minuten.
  where py >nul 2>nul
  if %errorlevel%==0 (
    py -3 -m venv .venv
  ) else (
    python -m venv .venv
  )
  if not exist ".venv\Scripts\python.exe" (
    echo.
    echo  Python fehlt. Bitte von https://www.python.org/downloads/ installieren
    echo  und dabei "Add Python to PATH" anhaken.
    pause
    exit /b 1
  )
  ".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -q --upgrade pip
  ".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -q -r requirements.txt
)

".venv\Scripts\python.exe" app.py
if errorlevel 1 pause
