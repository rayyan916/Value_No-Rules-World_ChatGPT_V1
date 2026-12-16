@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
 echo Install Python 3.12 with the Windows Python launcher first.
 pause
 exit /b 1
)
if not exist .venv\Scripts\python.exe py -3 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 (
 pause
 exit /b 1
)
echo Use the school LAN IPv4 address below. Open http://YOUR-IP:8765 on all devices.
ipconfig | findstr /i "IPv4"
echo Keep this window open. Ctrl+C stops the server.
.venv\Scripts\python.exe server.py
pause
