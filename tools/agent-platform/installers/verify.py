#!/usr/bin/env python3
from pathlib import Path
import json
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
PLUGIN = ROOT / "plugin"
FACTORY = ROOT / "factory-source"

def count(pattern, base):
    return len(list(base.rglob(pattern)))

def require(condition, message):
    if not condition:
        raise SystemExit(f"FAIL: {message}")
    print(f"PASS: {message}")

manifest = json.loads((PLUGIN / "plugin.json").read_text())
require(manifest.get("version") == "0.3.0", "Versión 0.3.0")
require(count("*.md", PLUGIN / "agents") == 6, "6 agentes")
require(count("SKILL.md", PLUGIN / "skills") == 18, "18 skills")
require(count("*.md", PLUGIN / "core") == 6, "6 políticas del plugin")
require(count("agent.md", FACTORY / "agents") == 6, "6 agentes Factory")
require(count("SKILL.md", FACTORY / "skills") == 18, "18 skills Factory")
require(count("CONTEXT.md", FACTORY / "workflows") == 7, "7 workflows")
require(count("*.md", FACTORY / "core") == 6, "6 políticas Factory")

for path in [
    ROOT / "README.md",
    ROOT / "VERSION",
    ROOT / "manifest.json",
    ROOT / "SHA256SUMS",
]:
    require(path.is_file(), f"Existe {path.name}")

result = subprocess.run(
    ["agy", "plugin", "validate", "--strict", str(PLUGIN)],
    check=False,
)
require(result.returncode == 0, "Validación estricta de Antigravity")

print("\nVerificación completada.")
