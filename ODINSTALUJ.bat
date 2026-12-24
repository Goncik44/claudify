@echo off
title Claudify - odinstalowanie
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0spotmod.ps1" restore
echo.
pause
