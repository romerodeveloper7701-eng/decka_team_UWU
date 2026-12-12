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

## Estructura
- `src/engine/`: motor ASCII en Vanilla TS (rejilla 112x42, viento, lago reflectante, nubes, día/noche, luciérnagas, hechizos, pasto quemado).
- `src/adapters/`: `ModelAdapter` con los modos Demo (por defecto), BYOK (OpenAI-compatible, key solo en memoria) y Deska MCP.
- `src/deska/`: puente con `window.deska` (acciones MCP, storage con fallback, modo connector).
- `src/components/`: HUD, modal de modelos, barra de comando y panel de Salida Completa.
- `src/contracts.ts`: contrato de interfaces congelado entre slices.
- `public/panel.json`: manifiesto Deska (`schema 1`, `sdk 8`) con las acciones `assign_role_status`, `trigger_agent_spell`, `publish_agent_output` y `read_world_state`.

## Guion de demo (<10 s)
1. Cierra el modal (o configura los modelos) → WASD/flechas o click para mover el `@`, **Espacio** lanza el hechizo (quema e ilumina el pasto).
2. **Noche** → luna reflejada en el lago, estrellas y luciérnagas.
3. Escribe una consigna y pulsa **Lanzar** → los 6 magos piensan, lanzan hechizos al orquestador y la síntesis aparece en *Salida Completa*.
