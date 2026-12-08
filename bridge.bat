@echo off
start "Bridge" cmd /k "cd /d %~dp0hardware && call .venv\Scripts\activate.bat && python hardware_bridge.py"