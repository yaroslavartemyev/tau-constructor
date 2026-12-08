@echo off
start "Backend" cmd /k "cd /d %~dp0backend && call .venv\Scripts\activate.bat && python -m uvicorn main:app --reload"
start "Frontend" cmd /k "cd /d %~dp0tau-frontend && npm run dev"
timeout /t 5 >nul
start http://localhost:5173