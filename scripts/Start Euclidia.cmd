@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Euclidia needs Node.js. Install it from https://nodejs.org/ and reopen this file.
  pause
  exit /b 1
)
node start-player.mjs
if errorlevel 1 pause
