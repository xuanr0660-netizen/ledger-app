@echo off
setlocal
set "NODEBIN=C:\Users\XuanRan\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin"
set "PATH=%NODEBIN%;%PATH%"
cd /d "%~dp0"
echo ==========================================
echo  Ledger App  -  Web Preview
echo  Opens http://localhost:8081 automatically
echo  Close this black window to stop
echo ==========================================
echo.
"%NODEBIN%\node.exe" "%~dp0node_modules\expo\bin\cli" start --web
pause
