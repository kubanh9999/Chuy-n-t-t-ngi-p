@echo off
setlocal
cd /d "%~dp0"
set "USE_SQLITE=1"
set "PYTHONUTF8=1"
set "DEMO_PY=.runtime\env\Scripts\python.exe"
if not exist "%DEMO_PY%" (
    python -m venv .runtime\env
    if errorlevel 1 exit /b 1
)
"%DEMO_PY%" -m pip install -r eduspace-backend/requirements.txt
if errorlevel 1 exit /b 1
"%DEMO_PY%" eduspace-backend/manage.py setup_demo
if errorlevel 1 exit /b 1
call npm.cmd --prefix eduspace-frontend ci
if errorlevel 1 exit /b 1
echo EduSpace demo ready. See README.md to start both servers.
