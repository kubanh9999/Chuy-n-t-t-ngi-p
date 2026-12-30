@echo off
setlocal
cd /d "%~dp0"
set "USE_SQLITE=1"
set "EDUSPACE_ISOLATED_DEMO=1"
set "PYTHONUTF8=1"
set "DEMO_PY=.runtime\env\Scripts\python.exe"
if not exist "%DEMO_PY%" goto install
if not exist "eduspace-frontend\node_modules\.bin\vite.cmd" goto install
"%DEMO_PY%" -c "import django, rest_framework, corsheaders, dotenv, pypdf" >nul 2>&1
if errorlevel 1 goto install
"%DEMO_PY%" eduspace-backend/manage.py setup_demo
if errorlevel 1 exit /b 1
goto serve
:install
    call setup-demo.cmd
    if errorlevel 1 exit /b 1
:serve
"%DEMO_PY%" eduspace-backend/manage.py runserver 127.0.0.1:8000
