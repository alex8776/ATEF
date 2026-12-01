@echo off
REM Double-clic : cree (ou reinitialise) un compte admin de l'API ATEF.
REM Le script demande l'email puis le mot de passe (rien ne s'affiche pendant la frappe : normal).
chcp 65001 >nul
cd /d "%~dp0"
"%~dp0venv\Scripts\python.exe" -m scripts.creer_admin
echo.
pause
