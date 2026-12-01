@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Node.js not found. Install Node.js LTS and reopen this file.
 pause
 exit /b 1
)
set PORT=0
set EZAM_OPEN=1
echo Starting EZAM... Keep this window open.
node server.js
echo Server stopped. Check any error above.
pause
