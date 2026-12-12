# Nueva idea — contexto compartido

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
