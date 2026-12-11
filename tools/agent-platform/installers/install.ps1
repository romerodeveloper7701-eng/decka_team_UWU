$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$Plugin = Join-Path $Root "plugin"
$Target = Join-Path $HOME ".gemini\config\plugins\agent-platform"

Write-Host "Agent Platform 0.3.0"

if (-not (Get-Command agy -ErrorAction SilentlyContinue)) {
    throw "Antigravity CLI (agy) no está instalado."
}

agy plugin validate --strict $Plugin
if ($LASTEXITCODE -ne 0) {
    throw "La validación del plugin falló."
}

if (Test-Path $Target) {
    throw "Ya existe una instalación. No se modificó."
}

$Answer = Read-Host "¿Instalar Agent Platform 0.3.0? [y/N]"
if ($Answer -notin @("y", "Y")) {
    Write-Host "Instalación cancelada."
    exit 0
}

agy plugin install $Plugin
if ($LASTEXITCODE -ne 0) {
    throw "Falló la instalación."
}

Write-Host "Comprueba la instalación con: agy plugin list"
