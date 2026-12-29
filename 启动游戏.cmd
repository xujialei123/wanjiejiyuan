@echo off
cd /d "%~dp0"
if exist server.cjs (
 node launch.cjs
) else (
 node tools\launch.cjs
)
if errorlevel 1 pause
