# Studio NURBS : petit serveur local pour Windows, sans rien installer.
# Sert le dossier « app » à l'adresse http://localhost:PORT/ (cet ordinateur seulement),
# puis ouvre le studio dans le navigateur. Fermer cette fenêtre arrête le studio.
# Compatible Windows PowerShell 5.1 (fourni avec Windows 10 et 11).

$ErrorActionPreference = 'Stop'
$racine = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\app'))
if (-not (Test-Path (Join-Path $racine 'index.html'))) {
  Write-Host "Dossier « app » introuvable à côté du lanceur : décompressez tout le dossier Studio NURBS."
  exit 1
}

$types = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json'; '.wasm' = 'application/wasm'
  '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.ico' = 'image/x-icon'
}

# Premier port libre à partir de 5173 (toujours le même en temps normal : le navigateur
# retrouve ainsi le dossier projet choisi la fois précédente).
$ecoute = $null
foreach ($port in 5173..5183) {
  $essai = New-Object System.Net.HttpListener
  $essai.Prefixes.Add("http://localhost:$port/")
  try { $essai.Start(); $ecoute = $essai; break } catch { $essai.Close() }
}
if (-not $ecoute) { Write-Host 'Aucun port libre entre 5173 et 5183.'; exit 1 }
$adresse = $ecoute.Prefixes | Select-Object -First 1

Write-Host ''
Write-Host '  Studio NURBS est ouvert dans votre navigateur.'
Write-Host "  Adresse : $adresse"
Write-Host '  Laissez cette fenêtre ouverte pendant que vous travaillez ; fermez-la pour arrêter.'
Write-Host ''
if ($env:STUDIO_SANS_NAVIGATEUR -ne '1') { Start-Process $adresse }

while ($ecoute.IsListening) {
  $ctx = $ecoute.GetContext()
  $rep = $ctx.Response
  try {
    $chemin = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
    if ($chemin -eq '') { $chemin = 'index.html' }
    $fichier = [System.IO.Path]::GetFullPath((Join-Path $racine $chemin))
    # Jamais en dehors du dossier de l'application.
    $dedans = $fichier.StartsWith($racine + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)
    if (-not $dedans -or -not (Test-Path $fichier -PathType Leaf)) {
      $rep.StatusCode = 404
    } else {
      $ext = [System.IO.Path]::GetExtension($fichier).ToLowerInvariant()
      $rep.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
      # Isolation d'origine, comme en développement (calculs multi-fils de la transcription vocale).
      $rep.Headers['Cross-Origin-Opener-Policy'] = 'same-origin'
      $rep.Headers['Cross-Origin-Embedder-Policy'] = 'require-corp'
      $rep.Headers['Cache-Control'] = 'no-cache'
      $flux = [System.IO.File]::OpenRead($fichier)
      try {
        $rep.ContentLength64 = $flux.Length
        $flux.CopyTo($rep.OutputStream)
      } finally { $flux.Dispose() }
    }
  } catch {
    # Requête interrompue par le navigateur (rechargement…) : on passe à la suivante.
  } finally {
    try { $rep.Close() } catch {}
  }
}
