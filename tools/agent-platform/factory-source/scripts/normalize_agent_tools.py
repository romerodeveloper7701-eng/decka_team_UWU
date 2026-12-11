from pathlib import Path
from datetime import datetime
import re
import shutil

HOME = Path.home()

# Herramientas modernas: no usar los aliases obsoletos.
ORCHESTRATOR_TOOLS = [
    "invoke_subagent",
    "wait",
    "manage_subagents",
    "read_file",
    "search_web",
    "ask_question",
    "manage_task",
]

ENGINEER_TOOLS = [
    "read_file",
    "write_file",
    "edit_file",
    "run_command",
    "manage_task",
    "search_web",
]

SECURITY_TOOLS = [
    "read_file",
    "run_command",
    "manage_task",
    "search_web",
]

TEACHER_TOOLS = [
    "read_file",
    "run_command",
    "search_web",
    "ask_question",
]

GROUPS = {
    "personal-orchestrator": (
        ORCHESTRATOR_TOOLS,
        [
            Path("agents/personal-orchestrator/agent.md"),
            Path("deployment/agent-platform-plugin/agents/personal-orchestrator.md"),
            HOME / ".gemini/config/plugins/agent-platform/agents/personal-orchestrator.md",
        ],
    ),
    "hackathon-orchestrator": (
        ORCHESTRATOR_TOOLS,
        [
            Path("agents/hackathon-orchestrator/agent.md"),
            Path("deployment/agent-platform-plugin/agents/hackathon-orchestrator.md"),
            HOME / ".gemini/config/plugins/agent-platform/agents/hackathon-orchestrator.md",
        ],
    ),
    "platform-orchestrator": (
        ORCHESTRATOR_TOOLS,
        [
            Path("agents/platform-orchestrator/agent.md"),
        ],
    ),
    "software-engineer": (
        ENGINEER_TOOLS,
        [
            Path("agents/software-engineer/agent.md"),
            HOME / ".gemini/config/agents/software-engineer/agent.md",
        ],
    ),
    "security-analyst": (
        SECURITY_TOOLS,
        [
            Path("agents/security-analyst/agent.md"),
            HOME / ".gemini/config/agents/security-analyst/agent.md",
        ],
    ),
    "technical-teacher": (
        TEACHER_TOOLS,
        [
            Path("agents/technical-teacher/agent.md"),
            HOME / ".gemini/config/agents/technical-teacher/agent.md",
        ],
    ),
}

def read_frontmatter(path):
    content = path.read_text()
    match = re.match(
        r"\A---[ \t]*\n(?P<front>.*?)\n---(?P<body>.*)\Z",
        content,
        re.S,
    )
    if not match:
        raise ValueError(f"Frontmatter inválido: {path}")
    return content, match.group("front"), match.group("body")

def replace_tools(front, tools):
    # Elimina la lista tools anterior, si existe.
    front = re.sub(
        r"(?m)^tools:[ \t]*(?:\n[ \t]+-[^\n]*)*",
        "",
        front,
    ).strip()

    block = "tools:\n" + "\n".join(
        f"  - {tool}" for tool in tools
    )

    front = front + "\n\n" + block

    # Los agentes que ejecutan comandos conservan su política
    # explícita; si no tienen ninguna, se establece sandbox.
    if "run_command" in tools:
        if not re.search(r"(?m)^commandExecutionPolicy:", front):
            front += "\ncommandExecutionPolicy: sandbox"

    return front

# 1. Comprobar todos los archivos antes de modificar ninguno.
for name, (_, paths) in GROUPS.items():
    for path in paths:
        if not path.is_file():
            raise SystemExit(f"FALTA ARCHIVO: {path}")

        _, front, _ = read_frontmatter(path)
        declared_name = re.search(r"(?m)^name:\s*(.+)$", front)

        if not declared_name or declared_name.group(1).strip() != name:
            raise SystemExit(f"NOMBRE INCORRECTO: {path}")

# 2. Crear backup completo.
backup = Path("docs/backups") / (
    "tools-normalization-" +
    datetime.now().strftime("%Y%m%d-%H%M%S-%f")
)
backup.mkdir(parents=True, exist_ok=False)

for name, (_, paths) in GROUPS.items():
    for index, path in enumerate(paths):
        shutil.copy2(path, backup / f"{name}-{index}.md")

print(f"BACKUP: {backup}")

# 3. Normalizar las listas.
for name, (tools, paths) in GROUPS.items():
    for path in paths:
        _, front, body = read_frontmatter(path)
        new_front = replace_tools(front, tools)

        path.write_text(
            f"---\n{new_front}\n---{body}"
        )
        print(f"ACTUALIZADO: {name}: {path}")

# 4. Verificación de contenido y nombres.
print("\n=== VERIFICACIÓN ===")

for name, (expected, paths) in GROUPS.items():
    for path in paths:
        _, front, _ = read_frontmatter(path)

        block = re.search(
            r"(?ms)^tools:\s*\n((?:[ \t]+-[^\n]*\n?)*)",
            front,
        )
        actual = (
            re.findall(r"(?m)^[ \t]+-[ \t]*(.+)$", block.group(1))
            if block else []
        )

        if actual != expected:
            raise SystemExit(f"ERROR DE TOOLS: {path}")

        print(f"OK: {name}: {', '.join(actual)}")

# 5. Comparación de las copias desplegadas.
pairs = [
    (
        Path("agents/personal-orchestrator/agent.md"),
        Path("deployment/agent-platform-plugin/agents/personal-orchestrator.md"),
    ),
    (
        Path("deployment/agent-platform-plugin/agents/personal-orchestrator.md"),
        HOME / ".gemini/config/plugins/agent-platform/agents/personal-orchestrator.md",
    ),
    (
        Path("agents/hackathon-orchestrator/agent.md"),
        Path("deployment/agent-platform-plugin/agents/hackathon-orchestrator.md"),
    ),
    (
        Path("deployment/agent-platform-plugin/agents/hackathon-orchestrator.md"),
        HOME / ".gemini/config/plugins/agent-platform/agents/hackathon-orchestrator.md",
    ),
]

for a, b in pairs:
    if a.read_bytes() != b.read_bytes():
        raise SystemExit(f"COPIAS DIFERENTES: {a} <> {b}")

print("\nCOPIAS DE ORQUESTADORES: SINCRONIZADAS")
print("NORMALIZACIÓN COMPLETADA.")
print(f"BACKUP: {backup}")
