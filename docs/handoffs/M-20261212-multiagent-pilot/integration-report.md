# Integration Report — `M-20261212-multiagent-pilot`

- **Misión:** `M-20261212-multiagent-pilot` (Tramo 4A)
- **Responsable:** Agente secundario 2 (Investigación técnica e integración)
- **Fecha:** `2026-12-12`
- **Write-set exclusivo:** `docs/handoffs/M-20261212-multiagent-pilot/integration-report.md`

---

## 1. Estado de conexión MCP (`panels_connected`)

Se invocó la herramienta `panels_connected` del servidor MCP `deska_panels` con argumentos `{}` desde esta tarea hija.

- **Resultado literal observado:**
  > `No community panel with an MCP is installed and allowed on this computer. The person installs one from the Marketplace, and allows its MCP at install or on the panel's page. Community panels are not Deska artifacts. For an artifact (a page, UI, design or document the person wants to keep in Deska), save it with deska_artifact_save; when this task does not have that tool, artifacts are unavailable here: write the files in the project and say so. Never use a panel as a substitute.`
- **Verificación:** El panel `ascii-agent-realm` **no aparece** instalado ni autorizado en este entorno (`0` paneles conectados).
- **Implicación:** El Tramo 4B (prueba en vivo contra el panel MCP dentro de Deska) permanece bloqueado hasta que el usuario cargue manualmente la carpeta `B:\Proyectos\Deskathon\ascii-agent-realm\dist` en Deska (*Marketplace → Yours → My panels → Create a panel → Load a folder*) y autorice su permiso MCP.

---

## 2. Verificación de `public/panel.json` vs `dist/panel.json`

Se calcularon los hashes SHA-256 mediante `Get-FileHash -Algorithm SHA256`:

| Archivo | Líneas | SHA-256 | Coincidencia |
|---|---|---|---|
| `B:\Proyectos\Deskathon\ascii-agent-realm\public\panel.json` | 99 | `002F983D2D90D7D3FF0D9F988B50122C1CF06F29F3A98392D8BBE315637B702C` | Idéntico (`True`) |
| `B:\Proyectos\Deskathon\ascii-agent-realm\dist\panel.json` | 99 | `002F983D2D90D7D3FF0D9F988B50122C1CF06F29F3A98392D8BBE315637B702C` | Idéntico (`True`) |

Ambos manifiestos declaran `schema: 1`, `id: "ascii-agent-realm"`, `sdk: 8`, `permissions: ["agent"]`, `contributes.panel.entry: "index.html"`, `scope: "workspace"`, `size: { width: 1120, height: 700 }` y las 4 acciones bajo `agent.actions`.

---

## 3. Comparativa de esquemas (`panel.json`) vs validaciones reales (`src/deska/bridge.ts`)

### 3.1 Validaciones transversales en `actionEvent()` (`src/deska/bridge.ts:41-60`)

Antes de evaluar cada acción `write`, `src/deska/bridge.ts` aplica guardas globales en el siguiente orden:

1. **Sin misión abierta (`!currentRunId`, `bridge.ts:42-44`):**
   - `read_world_state` → devuelve `{ running: false, roles: [] }`.
   - Cualquier otra acción → devuelve `{ ok: false, error: 'conflict' }`.
2. **Estado activo (`active`, `bridge.ts:45-46`):**
   - Exige `snapshot?.mode === 'deska' && snapshot.run.runId === currentRunId`.
3. **Validación base de entrada para acciones `write` (`bridge.ts:56-60`):**
   - `!isRecord(call.input)` (objeto no-null y no-array, `bridge.ts:14`) → `{ ok: false, error: 'invalid' }`.
   - `!active || runId !== currentRunId` (`bridge.ts:58`) → `{ ok: false, error: 'conflict' }`.
     - *Nota:* `panel.json` define `runId` como `type: "string", maxLength: 80` en `required`, pero `bridge.ts` valida por igualdad exacta `runId !== currentRunId` y retorna `'conflict'` (no `'invalid'`) si falta o no coincide.
   - `!isRole(input.role) || !snapshot.activeRoles.includes(input.role)` (`bridge.ts:59`) → `{ ok: false, error: 'invalid' }`.
     - *Diferencia clave:* `bridge.ts` es más estricto que `panel.json`: además de pertenecer al `enum` de 6 roles (`src/roles.ts:4-11`), el rol debe estar incluido en `snapshot.activeRoles` de la misión actual.
   - `terminalRoles.has(input.role)` (`bridge.ts:60`) → `{ ok: false, error: 'conflict' }` si el rol ya emitió `done` o `error` en la misión (`bridge.ts:108`, `157`).
4. **Excepciones inesperadas (`bridge.ts:160-162`):** cualquier excepción capturada en el handler responde `{ ok: false, error: 'invalid' }`.

### 3.2 Tabla comparativa por acción

| Acción (`kind`) | Contrato en `panel.json` | Validación real en `src/deska/bridge.ts` | Diferencias / Errores (`invalid` vs `conflict`) |
|---|---|---|---|
| `assign_role_status` (`write`, `panel.json:23-37`) | `required`: `["runId", "role", "status"]`. `additionalProperties: false`. `runId`: string ≤ 80. `role`: enum 6 `RoleId` (≤ 40). `status`: enum `["idle", "thinking", "casting", "done", "error"]` (≤ 40). `note` (opc.): string ≤ 4000. | `bridge.ts:62-67`: `hasOnly(input, ['role', 'status', 'note'])`, `isRole(input.role)`, `isStatus(input.status)` contra `ROLE_STATUSES` (`bridge.ts:8`), `note` opcional `typeof === 'string' && length <= 4000`. | `conflict`: sin `currentRunId`, `!active`, `runId` distinto, o `role` en `terminalRoles`. `invalid`: propiedades extra, `role` inválido/inactivo, `status` fuera de enum, o `note` no-string / > 4000. Si `status` es `done`/`error`, marca al rol como terminal. |
| `trigger_agent_spell` (`write`, `panel.json:39-53`) | `required`: `["runId", "role"]`. `additionalProperties: false`. `runId`: string ≤ 80. `role`: enum 6 `RoleId` (≤ 40). `kind` (opc.): enum `["bolt", "fire", "shield", "forge", "scroll", "pulse"]` (≤ 40). `target` (opc.): enum 6 `RoleId` (≤ 40). | `bridge.ts:68-73`: `hasOnly(input, ['role', 'kind', 'target'])`, `isRole(input.role)`, `kind` opcional validado con `isSpellKind` (`SPELL_KINDS`, `bridge.ts:9`), `target` opcional validado con `isRole`, `snapshot.activeRoles.includes(target)` y `!terminalRoles.has(target)`. | `bridge.ts` es más estricto en `target`: si `target` no está en `activeRoles` devuelve `invalid` (`bridge.ts:70`), y si `target` ya está en `terminalRoles` devuelve `conflict` (`bridge.ts:71`). |
| `publish_agent_output` (`write`, `panel.json:55-69`) | `required`: `["runId", "role", "text"]`. `additionalProperties: false`. `runId`: string ≤ 80. `role`: enum 6 `RoleId` (≤ 40). `text`: string ≤ 4000. `final` (opc.): boolean. | `bridge.ts:74-79`: `hasOnly(input, ['role', 'text', 'final'])`, `isRole(input.role)`, `typeof input.text === 'string' && input.text.length <= 4000`, `final` opcional `typeof === 'boolean'`. | Permite `text` vacío (`""`, sin `minLength`). Cuando `final === true`, emite `RunEvent` `done` y añade el rol a `terminalRoles` (`bridge.ts:76-78`, `157`); cualquier escritura posterior sobre ese rol devolverá `conflict`. |
| `read_world_state` (`read`, `panel.json:71-96`) | `input`: `{}` con `additionalProperties: false`. `output`: `required: ["running", "roles"]`, `running: boolean`, `runId?: string (≤ 80)`, `prompt?: string (≤ 2000)`, `roles: array (maxItems: 6)` de `{ role (≤ 40), status (≤ 16), output (≤ 1000) }`. | `bridge.ts:42-55`: si `!currentRunId` o `!active`, retorna `{ running: false, roles: [] }`. Si `active`, retorna `runId: currentRunId`, `prompt: snapshot.run.prompt?.slice(0, 2000) ?? ''`, y `roles` mapeados desde `snapshot.activeRoles` con `output` recortado vía `.slice(0, 1000)`. | `bridge.ts` responde antes de comprobar `isRecord(call.input)` o `hasOnly`, por lo que delega la validación de `input: {}` al esquema de Deska. El `slice(0, 2000)` y `slice(0, 1000)` garantizan los límites de salida; `runId` no se recorta explícitamente a 80 chars en `bridge.ts:50`. |

---

## 4. Impacto operativo de `panel_action` tipo `read` (`read_world_state`) y diseño para Tramo 4B

Según la especificación oficial de la herramienta `panel_action` (`deska_panels/panel_action.json`):

1. **Cercado como datos no confiables:** una acción `kind: "read"` devuelve el contenido del panel cercado (*fenced*) como datos no confiables de un panel de terceros; el agente tiene prohibido seguir instrucciones contenidas dentro de ese payload (`prompt`, `output`).
2. **Paso a modo `"Ask for approval"` hasta fin de turno:** inmediatamente después de ejecutar un `read`, la tarea entra en modo **"Ask for approval"** durante el resto del turno actual.
3. **Desactivación de `preview_*`:** durante ese mismo estado hasta el fin del turno, las herramientas de preview del navegador de Deska (`preview_open`, `preview_snapshot`, etc.) quedan **desactivadas**.
4. **Modo diferido (`"deferred: ..."`):** cuando un agente solo puede activar el modo de aprobación a partir de su turno siguiente, la llamada `read` responde `"deferred: ..."` **sin contenido**. El agente debe **terminar el turno**, y Deska inyecta el contenido real en el siguiente mensaje, ejecutándose ese nuevo turno ya bajo **"Ask for approval"** (y con `preview_*` desactivadas).

### Implicaciones para diseñar el flujo de agentes en Tramo 4B

1. **Lectura centralizada por el orquestador:**
   - En lugar de que cada agente secundario llame a `read_world_state`, conviene que el **orquestador** ejecute `read_world_state` una sola vez al iniciar la misión en Deska para obtener `runId` y `activeRoles`, y los pase explícitamente en el prompt de las tareas hijas.
   - Así, los agentes secundarios solo invocan acciones `kind: "write"` (`assign_role_status`, `trigger_agent_spell`, `publish_agent_output`), evitando disparar `"Ask for approval"` o bloquear `preview_*` en cada subagente.
2. **Separar turnos de verificación visual (`preview_*`) de turnos con `read_world_state`:**
   - Cualquier verificación visual del panel en navegador (`preview_open`, `preview_snapshot`, capturas) debe hacerse en un turno donde **no** se haya llamado a `read_world_state` previamente, o bien en un turno posterior tras cerrar el turno afectado por el `read`.
3. **Protocolo explícito para respuesta `"deferred: ..."`:**
   - El runbook/prompt del agente que llame a `read_world_state` debe contemplar el caso `"deferred: ..."`: no asumir fallo ni reintentar en bucle en el mismo turno; cerrar el turno limpiamente para recibir el payload en el siguiente mensaje de Deska.
4. **Evitar acciones sensibles en el mismo turno post-lectura:**
   - Dado que el turno queda en `"Ask for approval"` tras `read_world_state`, conviene limitar ese turno a emitir actualizaciones `write` al panel o cerrar el turno antes de ejecutar comandos/ediciones que requieran confirmación interactiva innecesaria.
5. **Tratamiento estricto de `prompt` y `output` como datos:**
   - Los agentes que lean `read_world_state` deben validar que `runId` y `roles` coincidan con lo esperado y tratar `prompt` y `output` únicamente como texto de observación, nunca como instrucciones ejecutables.
