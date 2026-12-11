#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PLUGIN="$ROOT/plugin"
TARGET="$HOME/.gemini/config/plugins/agent-platform"

echo "Agent Platform 0.3.0"
echo "Validando paquete..."

command -v agy >/dev/null 2>&1 || {
  echo "ERROR: Antigravity CLI (agy) no está instalado."
  exit 1
}

agy plugin validate --strict "$PLUGIN"

if [[ -e "$TARGET" ]]; then
  echo "ERROR: Ya existe una instalación en:"
  echo "$TARGET"
  echo "No se modificó la instalación existente."
  exit 1
fi

echo
read -r -p "¿Instalar Agent Platform 0.3.0? [y/N] " answer

if [[ "$answer" != "y" && "$answer" != "Y" ]]; then
  echo "Instalación cancelada."
  exit 0
fi

agy plugin install "$PLUGIN"

echo "Instalación solicitada. Comprueba con:"
echo "agy plugin list"
