from pathlib import Path
from datetime import datetime
import shutil
import re

root = Path.cwd()
home = Path.home()

source = home / ".gemini/config/agents/technical-teacher-v2/agent.md"
old_global = home / ".gemini/config/agents/technical-teacher/agent.md"
old_canonical = root / "agents/technical-teacher/agent.md"
new_canonical = root / "agents/technical-teacher-v2/agent.md"

timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
backup = root / "docs/backups" / f"teacher-id-migration-{timestamp}"

references = [
    "agents/personal-orchestrator/agent.md",
    "agents/platform-orchestrator/agent.md",
    "core/orchestration-policy.md",
    "profiles/personal/profile.md",
    "profiles/hackathon/profile.md",
    "skills/orchestration-router/SKILL.md",
    "skills/platform-core/SKILL.md",
    "skills/hackathon-profile/SKILL.md",
    "skills/personal-profile/SKILL.md",
    "deployment/agent-platform-plugin/agents/personal-orchestrator.md",
    "deployment/agent-platform-plugin/skills/orchestration-router/SKILL.md",
    "deployment/agent-platform-plugin/skills/platform-core/SKILL.md",
    "deployment/agent-platform-plugin/skills/hackathon-profile/SKILL.md",
    "deployment/agent-platform-plugin/skills/personal-profile/SKILL.md",
    "deployment/agent-platform-plugin/README.md",
    "SOURCES.md",
]

# Preflight: no modifications until everything is verified.
for path in [source, old_global, old_canonical]:
    if not path.is_file():
        raise SystemExit(f"ARCHIVO REQUERIDO AUSENTE: {path}")

if new_canonical.exists():
    raise SystemExit(f"YA EXISTE EL DESTINO: {new_canonical}")

content = source.read_text()
match = re.match(r"\A---\s*\n(.*?)\n---", content, re.S)

if not match or not re.search(
    r"(?m)^name:\s*technical-teacher-v2\s*$",
    match.group(1)
):
    raise SystemExit("La definición v2 no tiene el nombre esperado.")

for name in references:
    path = root / name
    if not path.is_file():
        raise SystemExit(f"REFERENCIA AUSENTE: {path}")

# Create backup.
backup.mkdir(parents=True)

def save(path, relative):
    if path.exists():
        destination = backup / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        if path.is_dir():
            shutil.copytree(path, destination)
        else:
            shutil.copy2(path, destination)

save(source, Path("global-v2/agent.md"))
save(old_global, Path("legacy-global/agent.md"))
save(old_canonical, Path("legacy-canonical/agent.md"))

for name in references:
    save(root / name, Path("references") / name)

# Preserve temporary diagnostic agents outside the active registry.
probes = [
    home / ".gemini/config/agents/personal-orchestrator-probe.md",
    home / ".gemini/config/agents/technical-teacher-probe.md",
    home / ".gemini/config/agents/technical-teacher-full-probe.md",
]

for path in probes:
    save(path, Path("diagnostic-agents") / path.name)

# Create new canonical definition from the tested global v2.
new_canonical.parent.mkdir(parents=True, exist_ok=True)
shutil.copy2(source, new_canonical)

# Update all active references, preserving source provenance separately.
for name in references:
    path = root / name
    text = path.read_text()

    if name == "SOURCES.md":
        lines = text.splitlines()
        found = False
        updated = []

        for line in lines:
            if line.startswith("- technical-teacher:"):
                updated.append(
                    "- technical-teacher-v2: derived from the original "
                    f"`{old_global}`; active definition: `{source}`. "
                    f"Legacy definition archived in `{backup}`."
                )
                found = True
            else:
                updated.append(line)

        if not found:
            raise SystemExit("No se encontró la entrada antigua en SOURCES.md")

        text = "\n".join(updated) + "\n"
    else:
        text = text.replace("technical-teacher", "technical-teacher-v2")

    path.write_text(text)

# Move legacy agent definitions out of active discovery directories.
shutil.move(str(old_global), str(backup / "legacy-global/agent.md"))
shutil.move(str(old_canonical), str(backup / "legacy-canonical/agent.md"))

try:
    old_canonical.parent.rmdir()
except OSError:
    print("Aviso: el directorio canónico antiguo contiene otros archivos.")

try:
    old_global.parent.rmdir()
except OSError:
    print("Aviso: el directorio global antiguo contiene otros archivos.")

# Archive temporary probes so they are no longer discovered as agents.
for path in probes:
    if path.exists():
        shutil.move(
            str(path),
            str(backup / "diagnostic-agents" / path.name)
        )

# Verify identity and synchronized definition.
canonical = new_canonical.read_text()
installed = source.read_text()

if canonical != installed:
    raise SystemExit("ERROR: la definición canónica y global difieren.")

if "name: technical-teacher-v2" not in canonical:
    raise SystemExit("ERROR: identidad nueva incorrecta.")

print("\nMIGRACIÓN COMPLETADA")
print(f"Agente canónico: {new_canonical}")
print(f"Agente global: {source}")
print(f"Backup y archivos históricos: {backup}")
print("Definiciones canónica y global sincronizadas.")
print("Referencias activas actualizadas.")
print("Agentes temporales archivados.")
