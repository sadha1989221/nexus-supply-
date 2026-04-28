@echo off
echo Starting NexusFlow Supply Chain App...

echo Starting Backend...
cd "%~dp0supply-chain-app\backend"
start "NexusFlow Backend" cmd /k "pip install -r requirements.txt && python main.py"

echo Starting Frontend...
cd "%~dp0supply-chain-app\frontend"
start "NexusFlow Frontend" cmd /k "npm install && npm start"

echo App is starting in separate windows.
echo Frontend will be available at http://localhost:3000
echo Backend will be available at http://localhost:8000
echo You can close this window now.
pause
