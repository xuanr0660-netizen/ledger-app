@echo off
setlocal
set "NODEBIN=C:\Users\XuanRan\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin"
set "PATH=%NODEBIN%;%PATH%"
cd /d "%~dp0"
echo ==========================================
echo  Ledger App  -  Phone (Expo Go)
echo  1. Install Expo Go on your phone
echo  2. Phone and PC on the same Wi-Fi
echo  3. Scan the QR code below with your phone
echo ==========================================
echo.
"%NODEBIN%\node.exe" "%~dp0node_modules\expo\bin\cli" start
pause
