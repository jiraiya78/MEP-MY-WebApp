@echo off
setlocal
title WebApp Utility - Local Server
cd /d "%~dp0"

REM Prefer python, then Windows py launcher (works on Win7 + Python 3.8)
set "PYEXE="
where python >nul 2>&1 && set "PYEXE=python"
if not defined PYEXE (
  where py >nul 2>&1 && set "PYEXE=py -3"
)
if not defined PYEXE (
  echo.
  echo  Python was not found on PATH.
  echo  Install Python 3.8+ and tick "Add python.exe to PATH", then retry.
  echo.
  pause
  exit /b 1
)

echo.
echo  WebApp Utility - starting local server...
echo  Browser will open at http://127.0.0.1:8080/
echo  Press Ctrl+C to stop.
echo.

REM start.py opens the browser after the server is listening (no timeout.exe)
%PYEXE% "%~dp0start.py"
set "ERR=%ERRORLEVEL%"
if not "%ERR%"=="0" (
  echo.
  echo  Server failed to start. See the message above.
  echo.
  pause
)
endlocal & exit /b %ERR%
