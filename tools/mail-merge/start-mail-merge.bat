@echo off
title Mail Merge Helper - port 8766
cd /d "%~dp0"

echo.
echo  Mail Merge Studio helper (.NET + Word COM for PDF)
echo  Endpoint: http://127.0.0.1:8766
echo.

where dotnet >nul 2>&1
if errorlevel 1 (
  echo  ERROR: .NET SDK not found on PATH.
  echo  Install .NET 8+ from https://dotnet.microsoft.com/download
  pause
  exit /b 1
)

echo  Starting helper...
echo  Keep this window open while using Mail Merge Studio.
echo.
dotnet run --project "%~dp0MailMergeHelper.csproj" --no-launch-profile
echo.
echo  Helper stopped.
pause
