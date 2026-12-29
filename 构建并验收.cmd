@echo off
cd /d "%~dp0"
call npm.cmd test || goto bad
call npm.cmd run build || goto bad
call npm.cmd run smoke || goto bad
call npm.cmd run mobile || goto bad
echo PASS
pause
exit /b 0
:bad
echo FAILED
pause
exit /b 1
