@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 24 or newer from https://nodejs.org to run Najda.
 pause
 exit /b 1
)
echo Open http://127.0.0.1:4317 in your browser.
node local.mjs
if errorlevel 1 pause
