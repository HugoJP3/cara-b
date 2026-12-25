@echo off
cd /d "%~dp0"
where py >nul 2>nul && (py -3 abrir.py) || (python abrir.py)
pause
