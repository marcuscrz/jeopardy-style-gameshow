@echo off
title APU GDGoC Gameshow
cd /d "%~dp0"

if not exist node_modules (
  echo Installing dependencies for the first time...
  call npm install
  if errorlevel 1 (
    echo.
    echo npm install failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

echo Starting the gameshow. Keep this window open while you play.
echo The host window will open in your browser at http://localhost:5173
echo Close this window (or press Ctrl+C) to stop.
echo.
set OPEN_BROWSER=1
call npm start
pause
