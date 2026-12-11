#!/usr/bin/env bash
# Construit le dossier « Studio NURBS » pour Windows (lanceur à double-cliquer) et son ZIP.
# Usage : scripts/paquet-windows.sh DOSSIER_DE_SORTIE
set -euo pipefail
cd "$(dirname "$0")/.."
out="${1:?dossier de sortie}"
pkg="$out/Studio NURBS"
rm -rf "$pkg" "$out/Studio-NURBS-Windows.zip"
mkdir -p "$pkg/outils"
npx vite build --base ./ --outDir "$pkg/app" --emptyOutDir
cp "windows/Lancer le studio.bat" windows/LISEZ-MOI.txt "$pkg/"
# PowerShell 5.1 lit l'UTF-8 sans BOM comme de l'ANSI : on ajoute le BOM pour les accents.
printf '\xEF\xBB\xBF' > "$pkg/outils/serveur.ps1"
sed 's/$/\r/' windows/serveur.ps1 >> "$pkg/outils/serveur.ps1"
(cd "$out" && zip -qr -9 Studio-NURBS-Windows.zip "Studio NURBS")
echo "$out/Studio-NURBS-Windows.zip"
