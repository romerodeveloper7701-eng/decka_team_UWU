# Base para una nueva idea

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
