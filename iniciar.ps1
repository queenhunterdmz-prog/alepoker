# ALEPOKER · Póker en línea — arranca el servidor y crea el link público
$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$cf  = 'D:\APPS\herramientas\cloudflared.exe'
$log = Join-Path $env:TEMP 'alepoker_tunel.log'
$Host.UI.RawUI.WindowTitle = 'ALEPOKER - Poker en linea (NO CIERRES ESTA VENTANA)'

Write-Host ''
Write-Host '   ♠ ♥  ALEPOKER · Póker con amigos  ♣ ♦' -ForegroundColor Yellow
Write-Host ''

# 0) Cerrar lo que haya quedado abierto de una vez anterior
$pidFile = Join-Path $dir '.procesos'
if (Test-Path $pidFile) {
  foreach ($id in (Get-Content $pidFile)) { try { Stop-Process -Id ([int]$id) -Force -ErrorAction Stop } catch {} }
  Remove-Item $pidFile -Force
}

# 1) Servidor del juego
$node = Start-Process node -ArgumentList "`"$dir\server.js`"" -WorkingDirectory $dir -WindowStyle Hidden -PassThru
Start-Sleep -Seconds 1
if ($node.HasExited) { Write-Host 'No pude arrancar el servidor (¿ya hay otro abierto?).' -ForegroundColor Red; Read-Host 'Enter para salir'; exit 1 }
Write-Host '  ✓ Servidor del juego listo' -ForegroundColor Green

# 2) Túnel público de Cloudflare (gratis, sin cuenta)
if (Test-Path $log) { Remove-Item $log -Force }
$tun = Start-Process $cf -ArgumentList 'tunnel','--no-autoupdate','--url','http://localhost:3777' -WindowStyle Hidden -RedirectStandardError $log -PassThru
Set-Content -Path $pidFile -Value @($node.Id, $tun.Id)
Write-Host '  … Creando el link público (tarda unos segundos)'
$url = $null
for ($i = 0; $i -lt 60 -and -not $url; $i++) {
  Start-Sleep -Seconds 1
  if (Test-Path $log) {
    $m = Select-String -Path $log -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -AllMatches | Select-Object -First 1
    if ($m) { $url = $m.Matches[0].Value }
  }
}

if ($url) {
  Set-Clipboard -Value $url
  Write-Host ''
  Write-Host '  ===================================================' -ForegroundColor Yellow
  Write-Host "    LINK PARA TUS AMIGOS:  $url" -ForegroundColor Cyan
  Write-Host '  ===================================================' -ForegroundColor Yellow
  Write-Host '  (Ya quedó copiado: pégalo en WhatsApp)'
  Write-Host '  Crea tu mesa y comparte el link con el botón "Invitar".'
  Start-Sleep -Seconds 3
  Start-Process $url
} else {
  Write-Host '  No se pudo crear el link público. Revisa tu internet.' -ForegroundColor Red
  Write-Host '  Mientras tanto se puede jugar en tu misma red: http://localhost:3777'
  Start-Process 'http://localhost:3777'
}

Write-Host ''
Write-Host '  Mientras quieran jugar, deja esta ventana abierta y la compu prendida.' -ForegroundColor Yellow
Write-Host '  Para terminar, cierra esta ventana o presiona Enter.'
try { Read-Host | Out-Null } finally {
  foreach ($p in @($node, $tun)) { if ($p -and -not $p.HasExited) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue } }
}
