# ASCII Agent Realm

Demo MVP: un ecosistema de 6 agentes de IA trabajando en paralelo, visualizado como un mundo de fantasía ASCII top-down 16:9 en Canvas 2D puro (sin imágenes ni librerías gráficas). React + TypeScript + Vite, empaquetable como **Deska Community Panel** (SDK v8).

## Uso
```bash
pnpm install
pnpm dev        # desarrollo
pnpm build      # genera dist/ (tsc + vite, base './')
pnpm preview    # sirve dist/ en local
```
**En Deska:** Biblioteca de paneles → *Build a panel* → *Load a folder* → elige `dist/`, y autoriza el MCP del panel.

## Probar el MCP con una tarea supervisada

1. Carga la carpeta compilada y permite el MCP. Abre el mapa, elige **Modelos → Deska MCP**, deja activo solo **El Rey** y envía una misión de prueba. Mantén el mapa abierto.
2. En una tarea supervisada de Deska en este equipo, usa **Vincular** y copia la instrucción para El Rey. Comprueba que `panels_connected` incluya `ascii-agent-realm` y que la lectura `read_world_state` devuelva `running: true` y el texto correcto. Deska puede pedir autorización para leer.
3. Usa el `runId` devuelto y `role: "hackathon-orchestrator"` en cada escritura. Prueba `assign_role_status` con `status: "thinking"`, luego `trigger_agent_spell` y finalmente `publish_agent_output` con un texto único y `final: true`. Verifica el registro, la respuesta y el cierre de la misión en pantalla.

El permiso indica disponibilidad del MCP del panel. Cada tarea debe invocar las acciones, y el panel espera una respuesta final por rol activo. El botón de envío no inicia agentes. La síntesis es local. Los roles son declarados por quien llama y no verifican la identidad del proveedor. Cerrar el mapa termina la misión en memoria. Fuera de una misión MCP las lecturas devuelven `running: false` y las escrituras se rechazan.

Para la prueba local, compila y ejecuta `python tests/deska_mcp.py` con Playwright para Python y Chrome instalados. Simula el SDK, sin establecer una conexión a Deska. Consulta [MCP para paneles](https://www.deska.dev/docs/panel-mcp) para la prueba en vivo.

## Estructura
- `src/engine/`: motor ASCII en Vanilla TS (rejilla 112x42, viento, lago reflectante, nubes, día/noche, luciérnagas, hechizos, pasto quemado).
- `src/adapters/`: `ModelAdapter` con los modos Demo (por defecto), BYOK (OpenAI-compatible, key solo en memoria) y Deska MCP.
- `src/deska/`: puente con `window.deska` (acciones MCP, storage con fallback, modo connector).
- `src/components/`: HUD, modal de modelos, barra de comando y panel de Salida Completa.
- `src/contracts.ts`: contrato de interfaces congelado entre slices.
- `public/panel.json`: manifiesto Deska (`schema 1`, `sdk 8`) con las acciones `assign_role_status`, `trigger_agent_spell`, `publish_agent_output` y `read_world_state`.

## Guion de demo (<10 s)
1. Pulsa **Probar el mapa** (o configura los modelos desde el mapa) → WASD/flechas o click para mover el `@`, **Espacio** lanza el hechizo (quema e ilumina el pasto).
2. **Noche** → luna reflejada en el lago, estrellas y luciérnagas.
3. Escribe una consigna y pulsa **Enviar** → los 6 magos piensan, lanzan hechizos al orquestador y la síntesis aparece en *Salida Completa*.

## Iconos de proveedores

Los SVG de `public/logos` se sirven localmente. La portada usa los iconos de [Deska](https://www.deska.dev/icon.svg), [Claude](https://claude.com/icon.svg), [OpenAI](https://openai.com/favicon.svg) para Codex, [Antigravity](https://antigravity.google/favicon.svg) y [Cursor](https://cursor.com/marketing-static/favicon.svg). El mapa también usa [Gemini](https://www.gstatic.com/lamda/images/gemini_sparkle_aurora_33f86dc0c0257da337c63.svg) y [Meta vía Simple Icons](https://cdn.simpleicons.org/meta/0081FB) para Llama. Los iconos identifican al proveedor configurado, independientemente del estado de conexión.
