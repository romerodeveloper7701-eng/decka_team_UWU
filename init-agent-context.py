"""Materialize repository-scoped agent customizations. No global config or CLI calls."""
from pathlib import Path
import json
import re
import shutil

ROOT = Path(__file__).resolve().parent
PACKAGE = ROOT / 'Agent-Platform-Portable-0.3.0-GUIA-PRINCIPIANTES' / 'Agent-Platform-Portable'
PLUGIN = PACKAGE / 'plugin'


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding='utf-8')


def copy(source, target):
    shutil.copytree(source, target, dirs_exist_ok=True)


def skill(name, description, body):
    write(ROOT / '.agents' / 'skills' / name / 'SKILL.md',
          f'---\nname: {name}\ndescription: {json.dumps(description, ensure_ascii=False)}\n---\n\n{body}\n')


def main():
    copy(PLUGIN / 'skills', ROOT / '.agents' / 'skills')
    copy(PLUGIN / 'agents', ROOT / '.agents' / 'agents')
    copy(PLUGIN / 'core', ROOT / 'core')
    copy(PACKAGE / 'factory-source' / 'profiles', ROOT / 'profiles')
    copy(PACKAGE / 'factory-source' / 'workflows', ROOT / 'workflows')
    agents = sorted((PLUGIN / 'agents').glob('*.md'))
    skills = sorted(p.name for p in (PLUGIN / 'skills').iterdir() if p.is_dir())
    skill('skills', 'Consultar el catálogo de skills de Agent Platform de este proyecto.',
          '# Catálogo de skills\n\nLista las siguientes skills con una breve explicación tomada de su frontmatter. '
          'Carga únicamente la elegida o relevante para la petición.\n\n' +
          '\n'.join(f'- `{name}`: `.agents/skills/{name}/SKILL.md`' for name in skills))
    skill('agents', 'Consultar los seis perfiles de Agent Platform y elegir un rol para una tarea.',
          '# Catálogo de agentes\n\n' +
          '\n'.join(f'- `{p.stem}`: `.agents/agents/{p.name}`' for p in agents) +
          '\n\nLee solo el perfil solicitado. Un perfil no equivale a una cuenta o modelo conectado. '
          'En Deska, cualquier delegación se realiza con tasks_list/task_start/task_wait y cuentas disponibles; '
          'no ejecutes CLIs de agentes para delegar. Consultar este catálogo no inicia tareas. '
          'Si no hay herramientas de delegación, informa la limitación y usa el perfil en la sesión actual '
          'solo cuando el usuario lo solicite; no afirmes haber obtenido una revisión independiente.')
    for path in agents:
        skill(path.stem, f'Aplicar el perfil {path.stem} de Agent Platform a la petición del usuario.',
              f'# Perfil {path.stem}\n\nLee `AGENTS.md` y `.agents/agents/{path.name}`. '
              'Aplica las responsabilidades del perfil a esta petición y carga sus políticas y skills de forma progresiva. '
              'No inicia una sesión o un proveedor automáticamente. Para delegar en Deska, usa exclusivamente '
              'sus herramientas de tareas; confirma las cuentas disponibles y respeta el contrato de trabajo. '
              'No presentes la adopción de un rol en la misma sesión como revisión independiente.')
        text = path.read_text(encoding='utf-8')
        front, body = text.split('---', 2)[1:]
        # Provider-specific tool names from Antigravity do not map to Claude tools.
        # Omit tool grants: the parent session retains control of actual permissions.
        readonly = path.stem in ('independent-validator', 'security-analyst')
        header = f'---\nname: {path.stem}\ndescription: "Perfil {path.stem} de Agent Platform."\n'
        if readonly:
            header += 'tools: Read, Glob, Grep\n'
        write(ROOT / '.claude' / 'agents' / path.name, header + '---\n' + body)
    copy(ROOT / '.agents' / 'skills', ROOT / '.claude' / 'skills')
    write(ROOT / 'AGENTS.md', '''# Nueva idea — contexto compartido

Este checkout es una base sin producto definido, en la rama huérfana `idea/nueva-base`.
No heredar requisitos de POS Hybrid ni de otros productos mencionados en los documentos históricos.
La carpeta y el ZIP de Agent Platform 0.3.0 son fuentes originales. No editarlos para desarrollar producto.
El documento CONTEXTO-INTEGRACION dentro de la carpeta es histórico: menciona Unified 0.4.0 y 24 skills,
pero esta base contiene realmente Portable 0.3.0, 18 skills originales y seis perfiles.

## Entrada para todos los proveedores

- Skills compartidas: `.agents/skills/<nombre>/SKILL.md` (Codex y Antigravity).
- Claude Code: `.claude/skills/` y `.claude/agents/`; `CLAUDE.md` carga este contexto.
- Antigravity: agentes nativos en `.agents/agents/`; `GEMINI.md` apunta a este contexto.
- Catálogos: skills `skills` y `agents`. También existen seis skills de acceso a perfiles.
- Codex: usa `/skills` o `$nombre`; un perfil de Antigravity no registra por sí solo un agente nativo Codex.
- Claude/Antigravity: usa `/<nombre>` para skills. `/agents` nativo, si existe, tiene prioridad sobre la skill del catálogo.
- Para cualquier otro proveedor, leer este archivo y los SKILL.md o perfiles indicados antes de trabajar.

## Método

Lee progresivamente `core/`, el perfil elegido, la skill relevante y el workflow activo.
Políticas canónicas: `core/operating-principles.md`, `orchestration-policy.md`, `security-boundaries.md`,
`skill-routing.md`, `task-contracts.md` y `verification-gates.md`.
Perfiles personal/hackathon en `profiles/`; flujo ICM en `workflows/hackathon/`.
Salidas de ejecución en `.icm/run/<run-id>/`, fuera de los paquetes originales.
Los implementadores no se autoaceptan; revisiones independientes requieren contexto separado y evidencia.

## Proveedores y delegación en Deska

Claude/Open Claude pueden coordinar; Grok investigar; Antigravity implementar; Codex revisar seguridad y QA.
Son funciones disponibles según la cuenta real, no agentes ficticios ni restricciones que sustituyan la petición del usuario.
Consulta `tasks_list` antes de delegar; usa `task_start` y `task_wait`. No lances CLIs de otros agentes para delegar.
Los seis perfiles del paquete son roles reutilizables, no instalaciones de proveedores ni cuentas.
Las instrucciones de skills no habilitan herramientas, MCPs, permisos ni credenciales.
El panel `deskathon-checklist-mcp/` necesita cargarse y autorizarse en Deska para exponer su MCP.

## Sincronización de configuración

Tras editar la fuente original deliberadamente, ejecuta `python init-agent-context.py` para regenerar
las copias locales y adaptadores. No ejecutes el generador si tienes ediciones sin guardar en esos destinos.
Abre una sesión nueva desde este checkout para que cada cliente descubra sus configuraciones.
''')
    write(ROOT / 'CLAUDE.md', '@AGENTS.md\n')
    write(ROOT / 'GEMINI.md', '@AGENTS.md\n')
    write(ROOT / '.gitignore', '.env\n.env.*\n!.env.example\n__pycache__/\n*.pyc\n.icm/run/\n')
    write(ROOT / 'README.md', '''# Base para una nueva idea

Rama huérfana `idea/nueva-base`: su primer commit no tiene padres ni historial de main.
Incluye los tres paquetes solicitados y configuración local de agentes, sin aplicación de producto.

## Empezar

Abre esta carpeta como proyecto o checkout en Deska y crea una sesión nueva del proveedor elegido.
No basta con continuar una conversación cuyo directorio todavía es el checkout de main.

- Codex: `/skills`, `$skills`, `$agents`, `$software-engineer` o `$hackathon-profile`.
- Antigravity: `/skills`, `/skills reload`, `/agents` para perfiles nativos y `/hackathon-profile`.
- Claude Code: `/skills` para el catálogo, `/agents` para perfiles nativos y `/hackathon-profile`.
- Otros agentes: pide leer `AGENTS.md` y después el SKILL.md/perfil requerido.

Hay 18 skills originales, dos catálogos y seis accesos a perfiles: 26 skills locales por cliente.
Los seis perfiles se registran de forma nativa en Antigravity y Claude; en Codex son accesibles como skills.
Los comandos nativos de cada cliente pueden tener prioridad sobre un catálogo del mismo nombre.
Disponibilidad real en el menú requiere una sesión nueva; no se ha simulado ni ejecutado una sesión de cada proveedor.

`python init-agent-context.py` regenera los adaptadores desde el paquete local, sin instalar herramientas,
modificar configuración global, leer secretos ni conectar servidores MCP.

El contexto histórico adjunto menciona otro producto y una versión Unified que no viene en este paquete.
Antes de programar, define la nueva idea con `hackathon-profile` o `personal-profile`.

## Documentación de descubrimiento

- Codex: https://developers.openai.com/api/reference/cli
- Antigravity: https://antigravity.google/docs/customization-discovery/
- Claude: https://code.claude.com/docs/en/skills y https://code.claude.com/docs/en/sub-agents
''')
    print(f'Configured {len(skills)} original skills, 2 catalogs, {len(agents)} role skills and {len(agents)} native profiles per supported client.')


if __name__ == '__main__':
    main()
