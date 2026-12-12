# M-DESKA-MCP-BRIDGE-01 — Deska MCP Bridge sobre `deska.storage`

Rama `feat/owner-implementation` (desde `385337b`). Sin commit, sin push y sin tocar `master`. `public/panel.json` no se modificó (sdk 8, id `ascii-agent-realm`, `["agent"]`, las mismas 4 acciones y esquemas).

## Problema
El connector (página oculta que responde al MCP) y el panel visible son contextos separados. El estado de la misión vivía en memoria (bus + snapshot de `App`), así que el connector no veía la misión que lanzaba el panel. Además se perdía al navegar a `#/` o recargar.

## Diseño
- **Fuente única de verdad:** clave `ascii-agent-realm/mission` en `deska.storage`, con el tipo `Mission` de `src/contracts.ts`:
  `schemaVersion`, `revision`, `runId`, `prompt`, `running`, `lifecycle`, `roles[]` (`status`, `partial`, `note`, `output`, `final`, `updatedAt`), `output` final, `acks` por `callId` (máx. 200), `log` (máx. 60), `createdAt`/`updatedAt`/`deadlineAt`.
- **`src/deska/mission.ts` (puro, sin E/S):** `createMission`, `parseMission` (lo que no sea v1 válido se trata como ausente), `applyWrite`, `readWorldState`, `closeMission` y `expire`.
- **`src/deska/bridge.ts`:**
  - `agent.action` se registra antes de `ready()`. Cada acción es un read-modify-write serializado por página (cola de promesas).
  - Responde con `deska.agent.respond`. Si storage no contesta en 1,5 s, responde `{ok:false,error:'failed'}` (lectura: `running:false`).
  - Los errores de storage (`too_large`, `storage_full`…) se registran por `err.code` y se responden como `failed`. Nunca se registran datos.
- **Idempotencia:** solo las escrituras aceptadas guardan su respuesta en `acks[callId]`. Un `callId` repetido recibe la misma respuesta sin volver a aplicarse. Si una escritura llega tarde tras un `failed` por deadline, el reintento con el mismo `callId` devuelve `ok`. Los rechazos no escriben en storage.
- **M-2 corregido:**
  - `assign_role_status` sin `note` conserva la nota y los parciales previos.
  - `done` sin `note` usa como salida lo ya publicado (`output` o `partial`).
  - Los parciales (`publish_agent_output` sin `final`) se acumulan en `partial` y ningún cambio de estado los borra.
- **Resultado final real:** se eliminó `DeskaAdapter` y su `localSynthesis`. «Plan final del Rey» muestra únicamente el `text` que `hackathon-orchestrator` publica con `final:true`. Si no lo publica, no se muestra plan. Demo y BYOK no cambian.
- **Cierre:**
  - `completed` cuando todos los roles son terminales.
  - `cancelled` desde el panel (botón detener o cambio de modo/roles).
  - `timed_out` por `deadlineAt` guardado. Se aplica aunque no haya ningún panel abierto: el connector vence la misión al leerla.
- **Panel visible (`App.tsx`):**
  - Tras `await deska.ready()` se suscribe a la misión: evento `storage` de otros frames y sondeo de 1 s solo mientras está visible. Lo pausa con `deska.on('visibility')` en oculto.
  - Proyecta la misión en la UI: estados, parciales, feed desde `log` y hechizos nuevos por `seq`.
  - En modo Deska, el panel solo **abre** la misión en storage. No lanza agentes ni inventa una API para ello: los agentes la avanzan con `panel_action`.
- **Navegación y recarga:** `Root` desmonta `App` en `#/`, pero al volver (o al recargar) `App` se rehidrata desde storage. El connector ya no monta `App` (`Root` devuelve `null`).
- **Sin almacenamiento del navegador para la misión:** cero `localStorage`/`sessionStorage`/IndexedDB. Sin Deska (dev standalone) la misión vive solo en memoria. Solo los *ajustes* conservan su fallback previo a `localStorage` fuera de Deska.
- **Código eliminado:** `src/lib/bus.ts` y `src/lib/closed-run-ids.ts` quedaron sin uso. El rechazo de runIds viejos ahora es natural: storage solo guarda la misión actual y cualquier otro `runId` da `conflict`.

## Verificación (local, SDK simulado)
- `pnpm build` (`tsc --noEmit` + `vite build`): OK, con `dist/` regenerado. No hay script de lint en `package.json`.
- `python tests/deska_mcp.py`: **PASS**. Usa dos contextos de Chrome aislados (panel y connector) que solo comparten un `deska.storage` simulado en Python, con valores serializados como JSON. Cubre:
  - esquemas del manifiesto;
  - connector sin UI;
  - el connector lee la misión lanzada por el panel;
  - guardas (`runId` nulo o erróneo, rol inactivo, objetivo terminal);
  - M-2 (nota y parciales conservados; `done` sin nota usa el parcial);
  - `callId` duplicado aplicado una sola vez;
  - recarga y navegación `#/` → `#/realm` conservan la misión;
  - visibilidad oculta pausa la sincronización y al volver se pone al día;
  - finales concurrentes del mismo rol (1 `ok` / 1 `conflict`);
  - texto final real en el decreto, sin «Síntesis local»;
  - error terminal y aislamiento de `runId`;
  - cancelación;
  - timeout aplicado con el panel cerrado;
  - respuesta < 2 s en cada llamada;
  - `localStorage`, `sessionStorage` e IndexedDB vacíos en ambos contextos.

## Riesgos abiertos
- **Concurrencia entre páginas:** `deska.storage` no tiene CAS (last-write-wins). La serialización solo cubre una página. Puede perderse una escritura si en la misma ventana de milisegundos escriben dos páginas distintas: dos connectors, o el panel cancelando mientras el connector escribe. Lo normal es que todas las llamadas MCP entren por una sola página.
- **Documentación no explícita:** no se sabe si el connector recibe eventos `storage`/`visibility` (no los necesita) ni qué página recibe la llamada cuando el panel está visible. El diseño funciona en ambos casos.
- **No verificado en Deska real:** falta la prueba en vivo (panel cargado, MCP activado y una tarea supervisada usando `panels_connected` + `panel_action`).
