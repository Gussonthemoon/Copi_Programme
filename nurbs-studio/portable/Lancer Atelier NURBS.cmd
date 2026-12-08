@echo off
rem Atelier NURBS : lance l'atelier depuis ce dossier (disque externe, cle USB...), sans installation ni droits admin.
rem Les reglages et la sauvegarde automatique restent dans le sous-dossier "profil", a cote : ils suivent le disque.
setlocal
set "D=%~dp0"
if not exist "%D%atelier-nurbs.html" (
  echo.
  echo  Le dossier n'est pas decompresse : Windows a lance ce fichier depuis le zip.
  echo  Clic droit sur AtelierNURBS.zip, "Extraire tout...", choisissez le disque externe,
  echo  puis relancez "Lancer Atelier NURBS.cmd" depuis le dossier extrait.
  echo.
  pause
  exit /b 1
)
set "U=%D:\=/%"
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if exist "%EDGE%" (
  start "" "%EDGE%" --app="file:///%U%atelier-nurbs.html" --user-data-dir="%D%profil" --no-first-run --no-default-browser-check
) else (
  start "" "%D%atelier-nurbs.html"
)
