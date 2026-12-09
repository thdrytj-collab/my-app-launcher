@echo off
chcp 65001 > nul
cd /d "%~dp0"
node lock.mjs
echo.
pause
