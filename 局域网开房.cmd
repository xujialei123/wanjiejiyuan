@echo off
cd /d "%~dp0"
if exist server.cjs (
 node launch.cjs --lan
) else (
 node tools\launch.cjs --lan
)
if errorlevel 1 pause
