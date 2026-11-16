@echo off
title CAD Trace Helper - port 8765
cd /d "%~dp0"

echo.
echo  CAD Trace helper (Python + OpenCV)
echo  Endpoint: http://127.0.0.1:8765
echo.

where python >nul 2>&1
if errorlevel 1 (
  echo  ERROR: Python not found on PATH.
  pause
  exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
  echo  Creating venv and installing dependencies...
  python -m venv .venv
  call ".venv\Scripts\activate.bat"
  python -m pip install --upgrade pip
  pip install -r requirements.txt
) else (
  call ".venv\Scripts\activate.bat"
)

echo  Starting server...
python server.py
pause
