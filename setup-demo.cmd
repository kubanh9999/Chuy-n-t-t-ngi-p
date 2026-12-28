@echo off
setlocal
cd /d "%~dp0"
set "USE_SQLITE=1"
set "PYTHONUTF8=1"
set "PYTHON=.runtimeenvScriptspython.exe"
if not exist "%PYTHON%" (
    python -m venv .runtimeenv
    if errorlevel 1 exit /b 1
)
"%PYTHON%" -m pip install -r eduspace-backendequirements.txt
if errorlevel 1 exit /b 1
"%PYTHON%" eduspace-backendmanage.py setup_demo
if errorlevel 1 exit /b 1
call npm.cmd --prefix eduspace-frontend ci
if errorlevel 1 exit /b 1
echo EduSpace demo ready. See README.md to start both servers.
