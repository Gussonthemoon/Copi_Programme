@echo off
REM Studio NURBS : double-cliquez sur ce fichier pour ouvrir le studio dans le navigateur.
REM Un petit serveur local (integre a Windows) sert les fichiers ; rien n est installe.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0outils\serveur.ps1"
if errorlevel 1 pause
