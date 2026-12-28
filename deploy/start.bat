@echo off
rem Windows blocks downloaded PowerShell scripts by default; this allows just this one run.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1"
pause
