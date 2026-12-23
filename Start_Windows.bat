@echo off
setlocal
cd /d "%~dp0"
set "PY=.venv315\Scripts\python.exe"
if exist "%PY%" goto install
py -3.15 -c "import sys; assert sys.version_info[:2]==(3,15)" >nul 2>&1
if errorlevel 1 goto trydefault
py -3.15 -m venv .venv315
if errorlevel 1 goto failed
goto install
:trydefault
python -c "import sys; assert sys.version_info[:2]==(3,15)" || goto failed
python -m venv .venv315 || goto failed
:install
"%PY%" -c "import sys;print(sys.version);assert sys.version_info[:2]==(3,15)" || goto failed
"%PY%" -m pip install --no-index --find-links wheels --only-binary=:all: -r requirements.txt || goto failed
echo Open http://127.0.0.1:5000 in your browser.
"%PY%" app.py
if errorlevel 1 goto failed
exit /b 0
:failed
echo Setup failed. See README.md for Windows instructions.
pause
exit /b 1
