# Auditoría Integral: Flujo de OWNER, Propiedad/Permisos y Lógica de Negocio

- **ID de misión:** `M-20261213-owner-implementation-business-logic-audit`
- **Repositorio:** `B:\Proyectos\Deskathon\ascii-agent-realm`
- **Rama de auditoría:** `audit/owner-business-logic` (creada desde `master` en `385337b`, sin push ni alteración de `master`)
- **Commit base inspeccionado:** `385337b` (`feat(mcp): proteger estado terminal de roles, cancelacion, timeout y replay (T-30/T-31)`)
- **Modalidad:** READ-ONLY respecto al código fuente, `public/`, `dist/`, `tests/` y `package.json`.
- **Metodología multiagente secuencial (`max_concurrent_children = 1`):**
  - **Orquestador / Auditor primario:** Antigravity (`fabri`, sesión `T-32`)
  - **Investigador independiente de contraste (`plan: true`, `write_set: []`):** Claude Code (`claude-sonnet-5-5`, sesión `T-42`)
- **Estado de integración real en Deska al momento de la auditoría:** `panels_connected` devolvió `0` paneles instalados/autorizados tanto en `T-32` como en `T-38` y `T-42`. Toda prueba de protocolo ejecutada hasta hoy (`tests/deska_mcp.py`) utilizó un SDK `window.deska` simulado en Playwright.

> **Convención de trazabilidad en este documento:**
> - **`[E]` Evidencia:** código leído o salida de herramienta observada directamente en esta auditoría.
> - **`[H]` Hipótesis:** comportamiento probable pendiente de comprobar en el host Deska real (Tramo 4B).
> - **`[R]` Recomendación:** cambio o control propuesto para futuras misiones.

---

## A. Diagnóstico del OWNER y Flujo de Implementación

### A.1 Qué significa `OWNER` en este ecosistema (desambiguación obligatoria)

**`[E]` No existe un concepto técnico de `OWNER` en el código fuente del producto.** Búsquedas sobre `src/` (`owner|auth|admin|user|account|permission`) confirman que el producto no modela usuarios, propietarios, cuentas, roles administrativos ni control de acceso. En la práctica, el término `OWNER` aparece repartido en cuatro capas disjuntas:

| Capa | Qué significa realmente | Evidencia en repositorio / entorno |
|---|---|---|
| **1. Propietario de cuenta / host Deska** | La persona humana dueña de la sesión de Deska en su computadora, que instala paneles, autoriza MCP y posee las cuentas de agentes (`Claude Code`, `Antigravity`, `Codex`). | **Externo al código.** `src/deska/types.ts:1-18` no expone identidad de usuario ni cuenta. `src/components/LinkModal.tsx:146-147` solo lo menciona en texto informativo (*"de esta computadora y de tu cuenta"*). |
| **2. Operador de la UI del panel** | Cualquier contexto/ventana que abra `#/` o `#/realm`. Puede cambiar modo (`demo`/`byok`/`deska`), activar/desactivar roles, inyectar API key BYOK, lanzar y parar misiones sin autenticación. | `src/App.tsx:187-278`, `src/components/ConnectModal.tsx:47-109`, `src/components/RealmUi.tsx:144-172`, `src/components/FlowView.tsx:75`. |
| **3. Propietario de gobernanza (`Agent Platform`)** | El **"authorized human principal"** que aprueba riesgos/excepciones y autoriza alcances (`approval_scope`), distinto del **`orchestrator`** (que planifica, delega y acepta entregables `ready_for_review -> accepted`) y del **`Owner`** por etapa en workflows (`01_intake`..`06_deliver`). | `.agents/rules/AGENTS.md:25-36`, `nueva-idea-base/core/verification-gates.md:56-68`, `nueva-idea-base/core/security-boundaries.md:27-47`, `nueva-idea-base/core/task-contracts.md:125-128`. |
| **4. Identidad de rol en el protocolo MCP** | El rol `hackathon-orchestrator` (*"El Rey"*, `Orquestador`), que en el mapa representa al coordinador del equipo. | `src/roles.ts:16-20`, `public/panel.json:30`, `src/deska/bridge.ts:59`. |

### A.2 Comportamiento actual del OWNER

**`[E]` Lo que el OWNER sí puede hacer hoy:**
1. Probar en **Modo Demo** (`src/adapters/index.ts:170-201`) y **Modo BYOK** contra un endpoint OpenAI-compatible desde navegador (`src/adapters/index.ts:203-299`).
2. Alternar entre landing (`#/`) y mapa/flujo (`#/realm`, `#/realm?view=flujo`) (`src/Root.tsx:8-32`, `src/App.tsx:45`).
3. Configurar modo, proveedor/modelo decorativo y roles activos en `ConnectModal` y `FlowView`, guardando esa preferencia no sensible en `deska.storage` o `localStorage` (`src/deska/bridge.ts:119-146`).
4. Lanzar o detener una misión en modo `deska` **solo si** `bridge.connectedTasks() > 0` (`src/App.tsx:208`, `src/components/RealmUi.tsx:164-169`).
5. Copiar manualmente prompts de vinculación por agente desde `LinkModal` (`src/components/LinkModal.tsx:25-36`, `:74-76`) para pegarlos en tareas supervisadas de Deska.

**`[E]` Lo que el OWNER NO puede hacer hoy (flujo de implementación bloqueado):**
1. **No puede ejecutar tareas ni implementar código desde el panel:** `DeskaAdapter` (`src/adapters/index.ts:301-339`) es un receptor pasivo; solo emite `bus.emit({ type: 'run-started', ... })` en memoria y espera que tareas externas abiertas a mano lean y escriban vía MCP. El botón `[ ENVIAR ]` **no crea tareas en Deska ni asigna cuentas/modelos**.
2. **No puede verificar conexión real ni disponibilidad de agentes antes de lanzar:** `bridge.connectedTasks()` (`src/deska/bridge.ts:89`, `:165-176`) lee `agent.tasks` del SDK, que según `src/contracts.ts:185-186` y `src/components/RealmUi.tsx:39` representa únicamente permiso MCP del panel (`0` o `1`), no cuántos agentes reales están escuchando o ejecutando.
3. **No puede conectar el panel en Deska actualmente:** `panels_connected` devolvió `0` paneles; mientras el bundle `dist/` no se cargue manualmente en Deska y se autorice su MCP, el botón de envío en modo `deska` permanece bloqueado (`blocked = true`, `src/App.tsx:286`, `src/components/RealmUi.tsx:165`).
4. **No puede impedir que un agente suplante a otro o modifique/cierre un rol ajeno:** `bridge.ts:56-79` acepta cualquier escritura con `runId` vigente y un `role` activo; no autentica qué tarea/agente invoca `panel_action` ni vincula cuenta/proveedor real.
5. **No puede aprobar, rechazar, reabrir, reasignar ni reintentar aportes individuales:** cuando un rol falla (`status: 'error'`) o termina (`done`), `terminalRoles.add(role)` (`bridge.ts:108`, `:157`) lo bloquea para el resto de la misión. No hay revisión/aprobación humana en UI antes del cierre.
6. **No puede depender del "Plan final del Rey" como síntesis real en modo Deska:** al terminar los roles activos, `DeskaAdapter` (`src/adapters/index.ts:334-336`) **no** espera síntesis del rol `hackathon-orchestrator` salvo que llegue un `RunEvent` `'synthesis'` (que **ninguna acción MCP de `panel.json` puede emitir**). En su lugar genera `localSynthesis()` (`adapters/index.ts:139-145`), recortando únicamente la primera oración (`<=150` chars) de cada rol.
7. **No puede conservar ni recuperar el historial o resultado de una misión tras navegar o recargar:** la misión vive exclusivamente en React/memoria (`App.tsx:50-55`, `bridge.ts:86-88`). Salir de `#/realm` a `#/` desmonta `App` (`Root.tsx:27-31`) y ejecuta la limpieza de `useEffect` (`App.tsx:280`), abortando la misión sin aviso al usuario ni persistencia de outputs.
8. **No puede detener las tareas hijas al cancelar o expirar una misión:** `stop()` y `startMissionDeadline()` (`App.tsx:227-233`, `:264-273`) cierran la misión local en el panel, pero Deska SDK (`src/deska/types.ts`) no tiene API para cancelar/detener tareas hijas externas, que siguen consumiendo cuota hasta que intentan escribir y reciben `conflict`.

### A.3 Comportamiento esperado según el producto

Según los documentos de visión (`docs/agent-handoff.md`, `LinkModal.tsx`, `AGENTS.md`, `nueva-idea-base/core/verification-gates.md`):
- El OWNER (humano / operador autorizado) debe poder distinguir claramente entre permiso MCP, agentes realmente vinculados por rol, tareas asignadas, ejecución en curso y resultados validados.
- Debe poder lanzar una misión con trazabilidad real por rol, recibir aportes completos (sin truncado silencioso ni pérdida de parciales), contar con una síntesis real del orquestador (o explícitamente etiquetada si es local), y gestionar aprobaciones, reintentos/reemplazos y persistencia de resultados sin perder el trabajo al cambiar de vista o recargar.
- En la arquitectura de gobernanza, debe existir separación estricta entre **Propiedad (OWNER)**, **Administración/Orquestación (Orchestrator)** y **Ejecución (Workers/Subagents)**.

### A.4 Causas raíz (clasificadas por capa)

| Causa raíz | Capa | Explicación técnica |
|---|---|---|
| **1. Panel pensado como visor pasivo, no como control-plane** | Arquitectura / SDK | `DeskaSdk` (`src/deska/types.ts`) solo ofrece `ready`, `storage`, `agent.action` y `agent.respond`. No existe backend ni API desde el panel para lanzar/detener tareas de Deska ni listar cuentas/cuotas. |
| **2. Ausencia de modelo de identidad, propiedad y autorización** | Contratos / Lógica de negocio | `contracts.ts` y `bridge.ts` no definen `ownerId`, `sessionToken`, `roleToken`, `actor` ni flujo de aprobación humana (`approval_scope`). Cualquier llamador con permiso MCP escribe como cualquier rol activo. |
| **3. Fragilidad de estado en memoria única y riesgo `connector` vs `panel`** | Integración / Persistencia | `Root.tsx:27-31` desmonta `App` al ir a `#/`; `bridge.ts:86-88` y `bus.ts` viven en memoria de un solo iframe. **`[H]` Si Deska despacha `agent.action` en un iframe `connector` oculto separado del `panel` visible, la UI nunca verá las escrituras ni `connector` verá la misión lanzada en la UI.** |
| **4. Semántica defectuosa de cierre y síntesis en `bridge.ts` / `adapters/index.ts`** | Lógica de negocio | `bridge.ts:64-65` convierte `assign_role_status(done/error)` en eventos terminales destructivos (`M-2`); `DeskaAdapter:334-336` sustituye la síntesis del Rey por `localSynthesis()` porque `panel.json` no expone publicación de síntesis ni aprobación. |
| **5. Metadatos de proveedor/modelo desconectados del modo Deska** | UI / Modelo de datos | `ConnectModal` y `FlowView` muestran `Claude/GPT/Gemini/Llama` en modo Deska aunque allí son meramente informativos; el panel no autentica ni enruta al proveedor elegido. |
| **6. Bloqueo operativo externo + entorno Windows** | Entorno Deska / Host | `panels_connected = 0` impide cualquier prueba en vivo; en el host Windows de 16 GB la RAM libre (~0.7–1.0 GB) limita concurrencia (`max_concurrent_children = 1`) y `Codex` falla por transporte JSON-RPC (`T-34`, `T-36`, `T-39`). |

### A.5 Solución recomendada mínima y segura (mínimo privilegio)

**`[R]` Principio rector:** No conceder privilegios globales al panel ni a los agentes. Separar explícitamente **Propiedad (OWNER)**, **Administración/Orquestación** y **Ejecución**, manteniendo las credenciales fuera del panel y de `deska.storage`.

1. **Separación de 3 planos sin privilegios globales:**
   - **OWNER (Propietario humano en Deska):** único autorizado para instalar/cargar el panel, aprobar MCP en Deska, abrir/cancelar misiones, aprobar excepciones de seguridad/Gate D y aceptar resultados finales en la UI. No delega su autoridad global al panel.
   - **Administración / Orquestador (`hackathon-orchestrator` o coordinador):** único rol autorizado a leer el estado agregado de la misión y publicar la síntesis oficial (o marcar cierre global tras Gate D). No puede falsificar la autoría de otro rol ni expandir `write_set` de workers.
   - **Ejecutores (`software-engineer`, `security-analyst`, `independent-validator`, etc.):** solo operan dentro de su `role`, su `write_set` asignado y su **token efímero de rol por misión** (`claimToken` / `roleSecret` generado por misión al emitir instrucciones en `LinkModal`, nunca persistido en `panel.json` ni `localStorage`).
2. **Aislamiento mínimo de escritura en `bridge.ts` (compatibilidad incremental):**
   - Exigir un `roleToken` opcional/por-misión o firma de sesión generada por el OWNER en `LinkModal` para cada rol activo, de modo que una tarea vinculada como `software-engineer` reciba `conflict`/`unauthorized` si intenta escribir como `security-analyst` o cerrar `hackathon-orchestrator`.
   - Mantener intacto el rechazo de roles inactivos, `runId` erróneo y estados terminales.
3. **Corrección inmediata de integridad de datos y estado (`M-2`, navegación, síntesis y persistencia):**
   - Corregir `M-2`: en `bridge.ts:64-65` / `App.tsx:108-109`, si `assign_role_status` llega con `done` sin `note`, conservar la salida parcial acumulada; diferenciar errores recuperables vs terminales o permitir reabrir/reemplazar un rol `error` únicamente por acción explícita del OWNER en UI.
   - Proteger la misión contra pérdida accidental: avisar/confirmar antes de desmontar una misión `running` al navegar a `#/`, persistir snapshot de la última misión en `deska.storage` (sin API keys ni secretos) para recuperación tras recarga, y probar en Tramo 4B cómo enruta Deska `place === 'connector'` vs `place === 'panel'`.
   - Etiquetar claramente `"Síntesis local automática"` vs `"Decreto oficial del Orquestador"` (y permitir que `hackathon-orchestrator` publique la síntesis real o la apruebe el OWNER antes de cerrar).
4. **Protocolo de continuidad y gobernanza:**
   - Completar la revisión independiente pendiente de **`security-analyst`** sobre el commit `385337b` (`verification-gates.md:41-49`).
   - Reconciliar la ubicación de artefactos (`docs/handoffs/` vs `.icm/run/<run-id>/`) según `AGENTS.md:20-21`.

### A.6 Permisos requeridos por capa

| Actor | Permisos necesarios (mínimo privilegio) | Qué NO debe tener |
|---|---|---|
| **OWNER (Humano)** | Aprobar panel/MCP en Deska; iniciar/cancelar/reintentar misiones en UI; aprobar cierre/síntesis; aprobar excepciones `approval_scope`. | No compartir su sesión/credenciales con el navegador ni guardar API keys en `storage`. |
| **Panel (`ASCII Agent Realm`)** | `permissions: ["agent"]` en `panel.json`; `deska.storage` solo para configuración no sensible y snapshot de misión no secreto; `network` limitado al endpoint BYOK elegido si aplica. | Sin permisos de filesystem arbitrario, sin ejecución de comandos del sistema, sin inicio autónomo de agentes. |
| **Orquestador (`hackathon-orchestrator`)** | Leer estado de misión (`read_world_state`), actualizar su propio rol, emitir síntesis consolidada y coordinar tareas en Deska. | No sobrescribir aportes de otros roles ni autoaprobar sus propios cambios de código. |
| **Agente Ejecutor (p. ej. `software-engineer`)** | Escribir su estado/hechizos/output únicamente para su `role` y `runId` con su token de misión; escribir solo en su `write_set` contractual. | Prohibido escribir como otro rol, modificar `src/**` fuera de `write_set`, o hacer `commit`/`push` sin autorización. |
| **Validador / Seguridad (`independent-validator`, `security-analyst`)** | Solo lectura (`write_set: []`) sobre código/artefactos revisados; escritura MCP limitada a su propio `role` para publicar veredicto. | Prohibido modificar el código que audita o rebajar severidades `Critical`/`High`. |

### A.7 Criterios de aceptación para considerar desbloqueado el flujo de OWNER

1. **En Deska real (Tramo 4B):** `panels_connected` lista `ascii-agent-realm`; `panel.json` es aceptado por el validador real del host; una misión completa (`read_world_state` → escrituras de roles → cierre normal, además de cancelación y timeout) funciona en vivo verificando si `connector` y `panel` comparten o aíslan estado.
2. **Propiedad y no suplantación:** un rol no puede escribir ni cerrar otro `role` distinto al asignado por el OWNER en la misión (verificado con prueba negativa automatizada).
3. **Integridad de resultados:** `assign_role_status(done)` sin `note` preserva salidas parciales (`M-2` resuelto); una síntesis automática local nunca se presenta como redactada por el agente Orquestador; recargar o cambiar de vista no destruye silenciosamente una misión activa o completada.
4. **Gobernanza cerrada:** revisión independiente de `security-analyst` en contexto fresco sobre `385337b` y los cambios posteriores con veredicto explícito y ancla `git_rev`.

---

## B. Matriz de Lógica de Negocio

Clasificaciones estrictas utilizadas: `Implementada y verificada` | `Implementada parcialmente` | `No implementada` | `No verificable por falta de integración real`.

### B.1 Usuarios, propiedad y permisos

| Área | Regla | Estado | Evidencia | Riesgo | Acción propuesta |
|---|---|---|---|---|---|
| Usuarios, propiedad y permisos | Reconocimiento de identidad de usuario / propietario (`OWNER`) en la app y SDK | No implementada | `src/deska/types.ts:1-18`, `src/contracts.ts:129-218` no tienen campos de usuario ni cuenta. | Alto: imposible atribuir autoría real o restringir acciones administrativas al OWNER. | Modelar separación operativa OWNER / Orquestador / Ejecutor con tokens de misión por rol (sin exponer credenciales Deska). |
| Usuarios, propiedad y permisos | Permiso MCP del panel (`permissions: ["agent"]`, `agent.connected`) | No verificable por falta de integración real | `public/panel.json:10`, `src/deska/bridge.ts:165-169`; `panels_connected` = 0. Solo probado con mock en `tests/deska_mcp.py:57-71`. | Alto: no consta que Deska real autorice y entregue eventos al panel compilado. | Cargar `dist/` en Deska, autorizar MCP y ejecutar Tramo 4B. |
| Usuarios, propiedad y permisos | Control de autorización por rol en escrituras MCP (evitar suplantación entre roles) | No implementada | `src/deska/bridge.ts:59-60` valida que `role` esté activo, pero no quién llama. `README.md:20` lo admite (*"no verifican la identidad"*). | Alto: cualquier agente con permiso MCP puede publicar, cerrar o marcar `error` a nombre de otro rol. | Emitir un `roleToken` por misión/rol en `LinkModal` y validarlo en `bridge.ts` (o documentar explícitamente la confianza mutua si Deska provee `callerId`). |
| Usuarios, propiedad y permisos | Límites de acciones sensibles: no persistir API key BYOK ni secretos en ajustes | Implementada parcialmente | `src/App.tsx:41,63,205` mantiene `apiKey` solo en memoria; pero `bridge.ts:20-37` persiste `byokBaseUrl` sin ejecutar `validateByokBaseUrl`, pudiendo guardar `user:pass@` en `storage`. | Medio: contradice `contracts.ts:128`; cambiar de URL en `ConnectModal` tampoco borra `apiKey` en memoria. | Validar `byokBaseUrl` con `validateByokBaseUrl()` dentro de `settingsOnly()` y limpiar `apiKey` al cambiar origen/host. |
| Usuarios, propiedad y permisos | Validación BYOK de destino (HTTPS/loopback, sin credenciales en URL) | Implementada y verificada | `src/adapters/index.ts:104-120` exige `https:` o `http:` loopback y bloquea `@`, `?`, `#` (revisado por inspección; sin allowlist de hosts). | Medio-Alto: permite exfiltración de `apiKey` a cualquier dominio HTTPS si la URL es alterada. | Mostrar dominio destino de forma prominente y limpiar `apiKey` cuando cambie `byokBaseUrl`. |

### B.2 Misiones y tareas

| Área | Regla | Estado | Evidencia | Riesgo | Acción propuesta |
|---|---|---|---|---|---|
| Misiones y tareas | Creación de misión con `runId` único e inyección de roles activos | Implementada parcialmente | `src/App.tsx:214-222` crea UUID y mapa de `statuses` para `activeRoles`; pero no hay acción MCP para iniciar misiones ni creación automática de tareas Deska. | Medio: fricción manual de coordinación y ventana de carrera de 5 min si el humano tarda en pegar prompts. | Mantener creación en UI (mínimo privilegio) con aviso claro de pasos previos y timeout configurable en UI. |
| Misiones y tareas | Estados válidos de misión (`idle`, `running`, `completed`, `cancelled`, `timed_out`) y de rol | Implementada y verificada | `src/App.tsx:16,149,164,189,249,268`; `src/deska/bridge.ts:8` (`ROLE_STATUSES`); probado en mock por `tests/deska_mcp.py`. | Bajo: los estados base funcionan en memoria mientras `App` siga montado. | Añadir estado `failed` a nivel misión si todos los roles o el orquestador terminan en `error`. |
| Misiones y tareas | Dependencias y orden entre tareas (p. ej. Ingeniero → Validador → Orquestador) | No implementada | `src/adapters/index.ts:301-339` acepta eventos de cualquier rol activo sin orden ni dependencias; el orden solo existe como texto en `impl-report.md`. | Medio: un validador u orquestador puede cerrar prematuramente antes que el ingeniero. | Introducir estado opcional `blocked`/`waiting_for` o coordinación explícita en UI/runbook sin romper compatibilidad MCP. |
| Misiones y tareas | Ejecución paralela por rol | Implementada parcialmente | `DemoAdapter` y `ByokAdapter` corren `Promise.all` (`adapters/index.ts:178,263`); `DeskaAdapter` escucha en paralelo (`:316-330`), aunque en el host local RAM actual obliga a `max_concurrent_children = 1`. | Medio: en local con poca RAM los procesos paralelos de Deska sufren OOM/exit code 2. | Documentar límite de concurrencia por entorno y permitir ejecución escalonada sin vencer el timeout. |
| Misiones y tareas | Reintentos, fallos y sustitución de agentes fallidos dentro de una misión | No implementada | `src/deska/bridge.ts:60,108,157` añade roles con `error` a `terminalRoles` de forma irreversible hasta fin de misión. | Alto: un fallo transitorio de un agente (ej. OOM o `JSON-RPC stream closed`) deja al rol muerto en esa misión sin reasignación ni reintento. | Permitir que el OWNER en UI reabra un rol específico en estado `error` (o lo reasigne) generando nuevo intento trazable. |
| Misiones y tareas | Cancelación y expiración (`timeout` de 5 min) | Implementada parcialmente | `src/App.tsx:227-233,264-273`, `src/lib/mission-deadline.ts:1-29` funcionan en el panel (verificado con mock en `tests/deska_mcp.py`); **pero no detienen tareas hijas externas en Deska**. | Medio-Alto: las tareas hijas huérfanas siguen consumiendo cuota tras cancelar o expirar. | Instruir parada ante `conflict` en `LinkModal.tsx` y alertar al usuario en UI que debe detener las tareas en Deska si cancela. |
| Misiones y tareas | Prevención de duplicados, escrituras tardías y replay de `runId` | Implementada y verificada | `src/deska/bridge.ts:41-60,88,97-115,157`; `src/lib/closed-run-ids.ts:1-26`; verificado con mock en `tests/deska_mcp.py:166-288`. | Bajo-Medio: en `publish_agent_output` con `final: false`, un reintento de red puede duplicar fragmentos (`chunk`). | Añadir soporte opcional de `seq`/`idempotencyKey` en futuros ajustes o mantener advertencia explícita en runbook. |

### B.3 Agentes

| Área | Regla | Estado | Evidencia | Riesgo | Acción propuesta |
|---|---|---|---|---|---|
| Agentes | Diferenciación entre disponibilidad real, conexión al panel y participación | Implementada parcialmente | `RealmUi.tsx:39` y `LinkModal.tsx:89-91` ya dicen *"MCP permitido / sin confirmar"* (no "agentes conectados"); sin embargo `App.tsx:208,286` usa `connectedTasks` (0/1) para desbloquear el envío. | Medio: el usuario puede creer que un permiso activo significa que hay agentes listos escuchando. | Mostrar por rol en `Party`/`FlowView` si ha habido actividad real (`heartbeat`/`read`/`status`) en la misión actual. |
| Agentes | Selección de proveedor, cuenta y modelo con efecto real en modo Deska | No implementada | `ConnectModal.tsx:16-19,98-105` y `FlowView.tsx:14,146-167` muestran proveedor y modelo por rol; en `DeskaAdapter` (`adapters/index.ts:301-339`) estos campos se ignoran por completo. | Medio-Alto: induce a error al usuario haciéndole creer que asignó Claude/GPT/Gemini reales desde el modal en modo Deska. | Aclarar explícitamente en `ConnectModal` y `FlowView` que en modo Deska los proveedores/modelos son etiquetas de referencia y quien ejecuta es la tarea vinculada. |
| Agentes | Trazabilidad real de qué tarea o proveedor ejecutó cada aportación | No implementada | Ni `panel.json` ni `bridge.ts` registran `taskId`, `account` ni `provider` real del invocador de `panel_action`. | Alto: imposible auditar procedencia si un agente escribe fuera de su rol o se sustituye un proveedor (p. ej. respaldo Claude por fallo de Codex). | Añadir campo opcional `authorHint`/`taskHandle` en metadatos de salida o registrar trazabilidad en handoff/log cuando la arquitectura lo permita. |
| Agentes | Asignación automática por capacidades | No implementada | Los 6 roles tienen estaciones/personas fijas en `src/roles.ts:15-46`; la correspondencia agente↔rol es sugerida manualmente en `LinkModal.tsx:7-13`. | Bajo: aceptable para MVP si el usuario conoce qué hace cada rol. | Mantener sugerencias y mejorar guía de asignación según capacidades reales disponibles. |

### B.4 Resultados

| Área | Regla | Estado | Evidencia | Riesgo | Acción propuesta |
|---|---|---|---|---|---|
| Resultados | Salidas parciales (`chunk`) y cierre final (`done`) vía `publish_agent_output` | Implementada parcialmente | `adapters/index.ts:325-326`, `App.tsx:107-108` acumulan `chunk` y reemplazan con `event.output` en `final: true`; **truncado en lectura `read_world_state` a 1000 chars (`bridge.ts:52`)**. | Medio: un agente que lee a otro vía MCP pierde todo texto más allá de 1000 caracteres sin indicador de truncado; `final: true` corto borra parciales largos. | Añadir `truncated: boolean` o longitud total en lecturas futuras; advertir que `final: true` reemplaza el buffer. |
| Resultados | Conservación de resultados al usar `assign_role_status` (`done` / `error`) — **Hallazgo M-2** | Implementada parcialmente | `src/deska/bridge.ts:64-65` emite `{ type: 'done', output: input.note ?? '' }` y `{ type: 'error', message: input.note ?? '...' }`; `App.tsx:108-109` sobrescribe `next.outputs[role]`. | Alto (pérdida de datos): cerrar con `assign_role_status(done)` sin `note` borra todo el texto parcial acumulado por ese rol. | Conservar salida acumulada cuando `note` venga vacío/omitido; separar mensaje de error del output previo. |
| Resultados | Síntesis final por el Orquestador vs síntesis local en modo Deska | Implementada parcialmente | `adapters/index.ts:334-336` llama a `localSynthesis()` (`:139-145`) si no llega `RunEvent` `'synthesis'`; pero `panel.json` no ofrece ninguna acción MCP para emitir `'synthesis'`. | Alto (engaño de producto): la UI titula *"✦ PLAN FINAL DEL REY"* (`RealmUi.tsx:107`) aunque es solo un recorte mecánico de la primera oración de cada aporte. | Permitir que `hackathon-orchestrator` publique la síntesis oficial o cambiar el título/badge a *"Síntesis automática local"* cuando no venga del orquestador. |
| Resultados | Validación formal / aprobación de resultados y trazabilidad de cambios | No implementada | `RealmUi.tsx:104-139` muestra últimas 80 líneas de log y último output por rol; no hay diff, historial de versiones, ni botón de aprobar/rechazar aporte. | Medio: un cambio o sobrescritura no deja rastro auditable de revisiones en la UI. | Conservar historial de entregas por rol en el run y añadir estado de validación por `independent-validator` / OWNER. |
| Resultados | Recuperación de resultados tras recargar o iniciar una sesión nueva | No implementada | `App.tsx:50-55` guarda misiones en React state/refs; `deska.storage` solo guarda `PersistedSettings` (`bridge.ts:20-37,136-146`). | Alto: recargar el panel o abrir una nueva sesión borra por completo los aportes y la síntesis de la misión. | Guardar snapshot acotado de la última misión completada (sin secretos) en `deska.storage` o exportar resumen Markdown desde UI. |

### B.5 Integración y persistencia

| Área | Regla | Estado | Evidencia | Riesgo | Acción propuesta |
|---|---|---|---|---|---|
| Integración y persistencia | Fuente de verdad del estado durante una misión | Implementada parcialmente | `App.tsx:54,178-184` expone `WorldSnapshot` vía `bus.setSnapshotProvider`; `bridge.ts:45` la lee. No existe store persistente ni sincronización multi-instancia. | Crítico (`[H]`): si en Deska real existe un iframe `connector` oculto distinto al `panel` visible, ambos tendrán `bus` y `currentRunId` separados y no se verán entre sí. | Probar inmediatamente en Tramo 4B cómo enruta Deska `connector` vs `panel` (`Root.tsx:10-32`, `App.tsx:283`). |
| Integración y persistencia | Desmontaje de `App` al volver de `#/realm` a la landing `#/` | Implementada parcialmente | `Root.tsx:27-31` desmonta `App` cuando `!realm`; `App.tsx:280` dispara cleanup que aborta `abortRef`, matando la misión activa en silencio. | Alto: un clic accidental en el enlace superior `[ ASCII AGENT REALM ]` (`RealmUi.tsx:33`) destruye la misión en curso sin confirmación. | Confirmar antes de salir si `running === true` o mantener estado del reino elevado en `Root` / store persistente. |
| Integración y persistencia | Manejo de eventos duplicados, atrasados o sin `runId` | Implementada y verificada | `App.tsx:136-170`, `bridge.ts:58,98-115`, `mission-deadline.ts:6-29` filtran por `runId` exacto y `closedRunIds`. Probado en mock (`tests/deska_mcp.py`). | Bajo: lógica sólida dentro de una misma sesión en memoria (sujeta a la rareza teórica de colisión Bloom y sin persistencia tras recarga). | Reemplazar `ClosedRunIds` Bloom por `Set` acotado (LRU) si se prefiere determinismo 100%, o mantener con tamaño documentado. |
| Integración y persistencia | Sincronización de `public/panel.json` con `dist/panel.json` y contrato SDK v8 | Implementada parcialmente | Hash SHA-256 idéntico (`002F983D...702C`) entre `public/` y `dist/`; `tests/deska_mcp.py:16-55` verifica un subconjunto propio en Python, **no el validador oficial de Deska**. | Medio-Alto: `tests/deska_mcp.py` corre contra Vite dev (`src/`), no contra `dist/`; además `dist/index.html` se compiló el `08:48` (previo al commit `385337b`, aunque `App.tsx` ya tenía los cambios antes del commit). | Ejecutar prueba en Deska real cargando `dist/` y añadir verificación de `dist/` en pruebas automatizadas. |

### B.6 Experiencia de usuario (UX)

| Área | Regla | Estado | Evidencia | Riesgo | Acción propuesta |
|---|---|---|---|---|---|
| Experiencia de usuario | Uso sin detalles técnicos (Modo Demo y flujo visual) | Implementada parcialmente | Landing (`Landing.tsx`) y `FlowView.tsx` guían bien en Demo; pero en Modo Deska exige abrir manualmente N tareas supervisadas, activar exactamente esos roles y pegar instrucciones con un límite estricto de 5 minutos. | Alto: alta fricción operativa; si el usuario deja activo un rol sin agente, la misión queda colgada hasta el timeout de 5 min. | Mostrar temporizador visible de cuenta regresiva en UI y advertir si hay roles activos sin actividad tras N segundos. |
| Experiencia de usuario | Visibilidad de operaciones que requieren aprobación humana (`Ask for approval`) | No implementada | `deska_panels/panel_action.json` especifica que toda lectura (`read_world_state`) pasa al agente a modo *"Ask for approval"* (y puede devolver `"deferred: ..."`), pero ni la UI ni `LinkModal.tsx:25-36` lo advierten al usuario ni a los agentes. | Medio-Alto: el usuario puede no saber por qué una tarea se detuvo esperando aprobación o respondió diferido. | Actualizar instrucciones en `LinkModal` (o centralizar `read_world_state` en el orquestador) y explicar aprobaciones en UX. |
| Experiencia de usuario | Explicación clara de errores, bloqueos y estados | Implementada parcialmente | `RealmUi.tsx:100,164` traduce estados (`Misión cancelada`, `Tiempo agotado`); pero no explica el motivo si falla un agente por timeout, si falta un rol, si hubo `conflict` o si cancelar no detuvo las tareas hijas. | Medio: el usuario no sabe cómo recuperarse cuando algo falla a mitad de misión. | Añadir banners/mensajes accionables en `Log` y `Command` (incluyendo guía al cancelar o expirar). |
| Experiencia de usuario | Elementos que inducen a error en la interfaz | Implementada parcialmente | `RealmUi.tsx:107` (*"PLAN FINAL DEL REY"* en síntesis local); `FlowView.tsx:165-166` / `ConnectModal.tsx` (muestra proveedor/modelo elegido aunque en modo Deska no aplique); `Landing.tsx:336` vs `RealmUi.tsx:161` (`maxLength` 400 vs 2000, y `?q=` sin límite en `App.tsx:36-39`). | Medio: expectativas falsas sobre autoría de síntesis y sobre qué modelo ejecutó realmente. | Alinear copy de UI con la realidad técnica de cada modo y recortar `queryPrompt` a 2000 chars. |

---

## C. Matriz de Riesgos y Deuda Técnica con Impacto de Negocio

| ID | Riesgo / Deuda | Severidad | Tipo de impacto | Impacto técnico | Impacto de negocio / usuario | Probabilidad / condiciones | Mitigación recomendada |
|---|---|---|---|---|---|---|---|
| **R-1** | Ausencia de revisión `security-analyst` sobre `385337b` (`AGENTS.md` / `verification-gates.md`) | **Critical** *(gobernanza)* | Gobernanza + Seguridad | `385337b` modifica `bridge.ts` (entrada no confiable, MCP, comunicación entre agentes), activando revisión obligatoria de `security-analyst`. `T-40` declaró explícitamente no sustituirla. | El estado `385337b` no cumple Gate D completo según las reglas del repositorio; posibles fallos de seguridad no auditados antes de producción/demo. | **Segura** (100%, aún no ejecutada). | Ejecutar auditoría dedicada read-only con perfil `security-analyst` sobre `385337b` antes de aceptar o continuar implementando encima. |
| **R-2** | Desconexión potencial `connector` vs `panel` en Deska real (`[H]`) | **High** | Negocio + Integración | `Root.tsx:10-32` y `App.tsx:283` montan instancia headless en `place === 'connector'` con su propia memoria JS (`bus`, `currentRunId`), aislada del iframe visible `place === 'panel'`. | Si Deska enruta `agent.action` a la instancia `connector` mientras el usuario mira `panel`, el mapa no mostrará nada y MCP responderá `running: false` / `conflict`. | **Alta** si Deska usa el patrón estándar de `connector` oculto (`deskathon-checklist-mcp` usaba `deska.storage` compartido, no RAM). | Verificar en vivo en Tramo 4B; si están separados, sincronizar estado vía `deska.storage` / canal de host o ajustar arquitectura de `connector`. |
| **R-3** | Pérdida de estado al navegar a `#/` o recargar (`Root.tsx:27-31`, `App.tsx:280`) | **High** | Negocio + UX | Un clic en `[ ASCII AGENT REALM ]` desmonta `App` y ejecuta `abortRef.current?.abort()`; no hay persistencia de resultados. | Pérdida total e irrecuperable de misión en curso y respuestas ya generadas, sin confirmación previa. | **Alta** ante cualquier navegación o recarga del panel. | Confirmar antes de abortar misión activa; persistir último resultado no secreto en `deska.storage`. |
| **R-4** | Suplantación de `role` entre agentes conectados (`bridge.ts:56-60`) | **High** | Seguridad + Integridad | Cualquier tarea con permiso MCP y `runId` leído puede escribir estado, hechizos o `final: true` de otro rol activo. | Un agente con error o prompt malicioso puede corromper o cerrar el trabajo de otro rol, falsificando autoría. | **Media-Alta** cuando múltiples agentes colaboran en paralelo. | Asignar token efímero por rol en cada misión (validado en `bridge.ts`), o exigir identificación por invocador si el host la provee. |
| **R-5** | Sobrescritura de salidas parciales (`M-2`) y síntesis local disfrazada de decreto del Rey | **High** | Negocio + Integridad de datos | `bridge.ts:64-65` + `App.tsx:108-109` reemplazan `outputs[role]` con `note ?? ''` en `done`/`error`; `DeskaAdapter:334-336` usa `localSynthesis()`. | Pérdida silenciosa de trabajo ya escrito por el agente y entrega de un resumen mecánico truncado atribuido falsamente al Orquestador. | **Alta** (`M-2` ocurre si cualquier agente sigue un flujo natural `chunk` → `assign_role_status(done)`; `localSynthesis` ocurre en el 100% de misiones Deska). | Corregir `M-2` preservando `outputs[role]` si `note` está vacío; habilitar síntesis explícita del orquestador y rotular la síntesis local honestamente. |
| **R-6** | Panel no cargado en Deska (`panels_connected = 0`) + ausencia de verificación real | **High** | Negocio + Validación | Ninguna acción del SDK real (`ready`, `agent.action`, `agent.respond`, `storage`) ni validación de `panel.json` por Deska ha sido probada. | El producto en modo Deska MCP no es demostrable todavía y pueden aparecer incompatibilidades de esquema o timeout de SDK en vivo. | **Segura** hasta que el usuario cargue `dist/`. | Ejecutar Tramo 4B inmediatamente tras carga manual de `dist/` por el OWNER. |
| **R-7** | Tareas hijas huérfanas al cancelar o expirar misión (`App.tsx:227-273`) | **Medium-High** | Negocio + Recursos | Cancelar o llegar al timeout de 5 min cierra la misión local, pero las tareas de agentes en Deska siguen ejecutándose y consumiendo cuota. | Desperdicio de tokens/cuota del usuario y confusión hasta que la tarea intenta escribir y recibe `conflict`. | **Alta** en cancelaciones o timeouts manuales. | Añadir manejo obligatorio de `conflict` en prompts (`LinkModal`) y aviso al usuario para detener tareas en Deska. |
| **R-8** | Endpoint BYOK sin restricción de host y persistencia sin validar URL (`bridge.ts:20-37`, `App.tsx:205`) | **Medium-High** | Seguridad | `settingsOnly()` persiste `byokBaseUrl` sin `validateByokBaseUrl()` (permite `user:pass@` en storage) y cambiar la URL en UI no borra `apiKey` en memoria. | Riesgo de fuga de `apiKey` hacia un endpoint inesperado o almacenamiento inadvertido de credenciales en URL dentro de `deska.storage`. | **Media** en uso de modo BYOK. | Llamar `validateByokBaseUrl()` en `settingsOnly()` y limpiar `apiKey` cuando cambie el origen de `byokBaseUrl`. |
| **R-9** | Truncado silencioso (`1000`/`2000` chars) en `read_world_state` e inyección indirecta entre agentes | **Medium** | Negocio + Seguridad | `bridge.ts:50-52` corta `output` a 1000 chars y `prompt` a 2000 sin avisar; `?q=` en URL (`App.tsx:36-39`) no está acotado a 2000 chars en entrada; `outputs` pasan entre agentes. | Un validador/orquestador que lee vía MCP evalúa respuestas incompletas; riesgo de prompt injection cruzada entre roles. | **Alta** en salidas >1000 chars. | Indicar truncado (`truncated` / longitud) si aplica y limitar `queryPrompt` a 2000 chars; reforzar cercado de datos no confiables. |
| **R-10** | Sin reintento ni reemplazo de rol en `error`, y sin UI de plazo/estado `"Ask for approval"` | **Medium** | Negocio + UX | `terminalRoles` bloquea un rol tras `error`; no hay reloj visible para los 5 minutos ni aviso de `read_world_state` diferido/aprobación. | Un fallo puntual de un agente obliga a reiniciar toda la misión; timeouts inesperados en demos manuales. | **Media-Alta** en misiones multiagente reales. | Permitir reabrir rol fallido por el OWNER, mostrar cuenta regresiva en HUD y documentar `Ask for approval`. |
| **R-11** | Inestabilidad operativa en entorno Windows (`Codex` JSON-RPC, presión RAM, `M-1`, `L-1`) | **Medium** *(M-1)* / **Low** *(L-1)* | **Solo ingeniería / QA** *(salvo que colapse el host)* | `M-1`: `tests/deska_mcp.py:97,292` usa `server.terminate()` sobre `pnpm.cmd` y deja `node vite` huérfano en Windows. `L-1`: timeouts de 5 s sensibles a poca RAM (~0.7 GB libre). `Codex` falló 3 veces (`T-34/36/39`). | No afecta al usuario final del panel compilado, pero bloquea el pipeline de pruebas automáticas y el paralelismo de desarrollo en este equipo. | **Alta** en Windows con poca RAM libre. | Matar el árbol de procesos (`taskkill /T /F` o invocar `vite.js` directo en test), mantener `max_concurrent_children = 1` con poca RAM y evitar Codex hasta reparar su transporte. |
| **R-12** | Filtro Bloom `ClosedRunIds` (falsos positivos teóricos) | **Low** | Ingeniería / Fiabilidad | `closed-run-ids.ts:1-26` tiene memoria fija (128 KiB); si ocurriera un falso positivo, el bridge ignoraría un `run-started` legítimo sin avisar (`bridge.ts:99`). | Probabilidad despreciable (~1e-7 a 5000 IDs), pero silenciosa si ocurre. | **Muy baja**. | Sustituir por `Set` acotado (FIFO/LRU de últimos 1000 IDs) para 0 falsos positivos. |

---

## D. Roadmap de Implementación (Priorizado por Dependencias)

### P0 — Bloqueos funcionales, de seguridad o verificación crítica
1. **Verificación en vivo en Deska (Tramo 4B — paso humano + comprobación `connector` vs `panel`):** Cargar `dist/` en Deska, autorizar MCP, confirmar `panels_connected`, probar `read_world_state` y validar si el estado sobrevive o se aísla entre `connector` y `panel`. *(Bloquea todo diseño posterior de persistencia/sincronización).*
2. **Auditoría independiente `security-analyst` sobre `385337b`:** Saldar el trigger de seguridad pendiente de `verification-gates.md` antes de acumular nuevas ediciones sobre `bridge.ts`.

### P1 — Flujos esenciales del producto e integridad de datos
3. **Corregir `M-2` y síntesis del Orquestador:** Conservar salidas parciales cuando `assign_role_status` llega con `done`/`error` sin `note`; diferenciar visualmente síntesis local automática vs síntesis oficial publicada por el rol `hackathon-orchestrator` (y evaluar acción/soporte para publicarla).
4. **Proteger misión activa y resultados contra pérdida:** Confirmar antes de desmontar una misión activa al navegar a `#/`; persistir snapshot no secreto de la última misión en `deska.storage` (respetando la arquitectura que revele Tramo 4B sobre `connector`).
5. **Control mínimo de autoría / no suplantación por rol (flujo OWNER):** Generar token de rol por misión en `LinkModal` y validarlo en `bridge.ts` (bajo mínimo privilegio), más permitir al OWNER en UI reintentar/reabrir un rol terminado en `error`.

### P2 — Consistencia, seguridad BYOK, higiene de pruebas y gobernanza
6. **Endurecimiento BYOK y límites de entrada:** Aplicar `validateByokBaseUrl` en `settingsOnly()`, limpiar `apiKey` al cambiar de host en `ConnectModal`, acotar `queryPrompt` (`?q=`) a 2000 chars y alinear `ClosedRunIds` (LRU `Set` determinista).
7. **Estabilizar suite automatizada en Windows (`M-1`, `L-1`) y cobertura real de `dist/`:** Matar el árbol completo de Vite en `tests/deska_mcp.py`, aumentar tolerancia de arranque y añadir pruebas para `M-2`, recarga/navegación, token por rol y compilado `dist/`.
8. **Alineación documental y gobernanza:** Sincronizar `.icm/run/` con `docs/handoffs/` y actualizar `README.md` / `LinkModal.tsx` con reglas de `conflict`, `"Ask for approval"` y `"deferred: ..."`.

### P3 — Mejoras de UX y control operativo
9. **Transparencia operativa en UI:** Reloj de cuenta regresiva del timeout (5 min) en `TopBar`/`Command`, indicador por rol en `Party`/`FlowView` de actividad real vs solo permiso MCP, aviso explícito en `ConnectModal`/`FlowView` de que proveedor/modelo son referenciales en modo Deska, e indicador cuando un output MCP supere 1000 caracteres al leerse.

---

## E. Plan de Pruebas

1. **Pruebas unitarias y de lógica pura (sin navegador):**
   - `bridge.ts` / `settingsOnly`: rechazar `byokBaseUrl` con credenciales (`user:pass@`), query, hash o esquema inseguro antes de persistir; validar `M-2` conservando `outputs[role]` ante `done` sin `note`.
   - Autorización por rol: verificar que un payload de `role: software-engineer` con token de otro rol o sin token (cuando esté activado) devuelva `conflict`/`unauthorized`.
   - `ClosedRunIds` / LRU `Set`: garantizar 0 falsos negativos y 0 falsos positivos en rango operativo acotado.
2. **Pruebas de integración UI + Bridge (Playwright con limpieza de árbol `M-1`):**
   - Ciclo de vida al navegar `#/realm` → `#/` durante misión `running` (debe pedir confirmación o preservar estado) y tras `completed` (debe conservar resultados al recargar desde `storage`).
   - `ConnectModal`: verificar que cambiar `byokBaseUrl` limpia `apiKey` en memoria.
   - `FlowView` y `Log`: verificar distinción entre permiso MCP activo, actividad real por rol y síntesis local vs del Orquestador.
   - Reapertura/reintento por el OWNER de un rol en `error` sin perder los aportes de los demás roles `done`.
3. **Pruebas de seguridad y autorización:**
   - Revisión `security-analyst` en contexto fresco sobre `385337b` y futuros commits en `feat/owner-implementation`.
   - Escaneo de `dist/`, `storage` y URLs para verificar cero persistencia de `apiKey` o credenciales en URL.
4. **Pruebas reales en Deska host (Tramo 4B, no sustituibles por mock):**
   - Verificar `panels_connected` tras carga manual de `dist/`.
   - Confirmar comportamiento real de `place === 'connector'` frente a `place === 'panel'` durante `read_world_state` y escrituras `panel_action`.
   - Ejecutar flujo completo con 3 agentes supervisados: lectura (`Ask for approval` / posible `deferred`), progreso, hechizos, cierre `final: true`, escritura tardía (`conflict`), cancelación y timeout real.

---

## F. Siguientes Misiones Propuestas (pequeñas, independientes y secuenciales)

> **Regla operativa vigente en este host:** ejecutar `max_concurrent_children = 1`, asignar implementación a `Claude Code` o `Antigravity (Dulio/Sebas)` y evitar depender de `Codex` mientras persista su error de transporte JSON-RPC. **Solo iniciar tras autorización explícita del OWNER y creación de `feat/owner-implementation`.**

### Misión 1 — `M-SEC-385337b`: Auditoría `security-analyst` pendiente sobre `385337b`
- **Objetivo:** Emitir veredicto independiente de seguridad (`write_set: []`) sobre el commit `385337b` para cerrar formalmente Gate D de T-30/T-31.
- **Archivos afectados:** Ninguno de producto (solo reporte de auditoría).
- **Write-set tentativo:** `docs/handoffs/M-SEC-385337b/security-review.md` (o `.icm/run/` según acuerde el OWNER).
- **Dependencias:** Ninguna (puede ejecutarse de inmediato).
- **Responsable recomendado:** `Claude Code` (`claude-sonnet-5-5`, `plan: true` / perfil `security-analyst`).
- **Criterios de aceptación:** Inspección directa de `git show 385337b`, evaluación de entradas MCP/BYOK y veredicto explícito (`PASS` / `FAIL` con severidades).
- **Riesgo de regresión:** Nulo (solo lectura).

### Misión 2 — `M-4B-LIVE`: Prueba en vivo en Deska y diagnóstico `connector` vs `panel` (Tramo 4B)
- **Objetivo:** Verificar `panels_connected`, validar `panel.json` en el host real y determinar empíricamente si `connector` y `panel` comparten estado o requieren puente vía `deska.storage`.
- **Archivos afectados:** Ninguno de producto; actualización de reporte operativo.
- **Write-set tentativo:** `docs/handoffs/M-20261212-multiagent-pilot/4b-live-evidence.md` + `docs/agent-handoff.md`.
- **Dependencias:** Acción manual previa del OWNER cargando `dist/` en Deska y autorizando MCP.
- **Responsable recomendado:** Orquestador (`Antigravity · fabri`) + 1 tarea supervisada secuencial por rol siguiendo `impl-report.md` / `integration-report.md`.
- **Criterios de aceptación:** Evidencia real de `panels_connected`, `read_world_state`, 3 escrituras, rechazo tardío `conflict`, cancelación, timeout y resultado observado de `connector`.
- **Riesgo de regresión:** Nulo en código.

### Misión 3 — `M-FIX-DATA-INTEGRITY`: Corrección de `M-2`, preservación de estado y rotulación de síntesis
- **Objetivo:** Evitar pérdida de salidas parciales ante `assign_role_status(done/error)` sin `note`, evitar pérdida silenciosa de misión al navegar a `#/`, persistir último resultado no secreto en `deska.storage` (y sincronización `connector` si Tramo 4B lo requiere), y rotular la síntesis local vs oficial.
- **Archivos probablemente afectados:** `src/deska/bridge.ts`, `src/adapters/index.ts`, `src/App.tsx`, `src/Root.tsx`, `src/components/RealmUi.tsx`.
- **Write-set tentativo:** `src/deska/bridge.ts`, `src/adapters/index.ts`, `src/App.tsx`, `src/Root.tsx`, `src/components/RealmUi.tsx` (en rama `feat/owner-implementation`).
- **Dependencias:** Resultados de Misión 2 (`M-4B-LIVE`) para saber si `connector` exige persistencia/sincronización compartida.
- **Responsable recomendado:** `Claude Code` (`claude-sonnet-5-5`) en `feat/owner-implementation`.
- **Criterios de aceptación:** `tsc --noEmit` verde, `pnpm build` verde, prueba unitaria/Playwright probando `chunk` + `assign_role_status(done)` sin pérdida, confirmación al salir de misión activa y recuperación tras recarga.
- **Riesgo de regresión:** Medio (toca ciclo de vida en `App.tsx` y `bridge.ts`; requiere Gate D + prueba de regresión).

### Misión 4 — `M-OWNER-AUTH-UX`: Flujo de OWNER (token por rol, reintento de rol fallido, endurecimiento BYOK y UX de plazo)
- **Objetivo:** Impedir suplantación de rol en MCP mediante token efímero por misión, permitir al OWNER reabrir un rol en `error` en UI, validar `byokBaseUrl` al guardar en `settingsOnly()` + limpiar `apiKey` al cambiar host, mostrar cuenta regresiva de timeout y actualizar `LinkModal.tsx`.
- **Archivos probablemente afectados:** `src/deska/bridge.ts`, `src/App.tsx`, `src/components/LinkModal.tsx`, `src/components/ConnectModal.tsx`, `src/components/RealmUi.tsx`, `src/components/FlowView.tsx` (y `public/panel.json` solo si se añade campo de token opcional aceptado por el subconjunto de esquema Deska).
- **Write-set tentativo:** Mismos archivos anteriores (sin tocar `src/engine/**`).
- **Dependencias:** Misión 3 completada e integrada.
- **Responsable recomendado:** `Claude Code` o `Antigravity (Dulio)` en secuencia + `security-analyst` Gate D independiente.
- **Criterios de aceptación:** Escritura MCP con token de otro rol rechazada; reapertura de rol `error` funcional; `settingsOnly()` rechaza URLs con credenciales; `ConnectModal` borra `apiKey` al cambiar host; aviso claro de modo Deska y reloj visible.
- **Riesgo de regresión:** Medio-Alto si se toca `public/panel.json` (requiere revalidación del subconjunto JSON Schema de Deska).

### Misión 5 — `M-TEST-CLEANUP`: Estabilización de `tests/deska_mcp.py` (`M-1`, `L-1`) y cobertura de regresión
- **Objetivo:** Cerrar el árbol completo de Vite en Windows dentro de `tests/deska_mcp.py`, eliminar procesos huérfanos, ampliar casos (M-2, recarga, navegación, token por rol, `settingsOnly`) y añadir verificación contra `dist/`.
- **Archivos probablemente afectados:** `tests/deska_mcp.py` (y nuevo test unitario ligero si aplica).
- **Write-set tentativo:** `tests/deska_mcp.py`.
- **Dependencias:** Misiones 3 y 4.
- **Responsable recomendado:** `Antigravity (Dulio)` o `Claude Code`.
- **Criterios de aceptación:** Múltiples ejecuciones seguidas de `python tests/deska_mcp.py` sin dejar procesos `node`/`vite` vivos en Windows y 100% de nuevas aserciones en verde.
- **Riesgo de regresión:** Bajo (solo suite de pruebas).

---

## G. Consolidación de Contraste Multiagente (Antigravity `fabri` vs Claude Code `T-42`)

1. **Acuerdos confirmados contra el código fuente:**
   - No existe `OWNER` ni modelo de usuarios/cuentas/autorización en el código (`src/deska/types.ts`, `src/contracts.ts`, `src/App.tsx`, `src/deska/bridge.ts`).
   - `DeskaAdapter` es pasivo; el botón `[ ENVIAR ]` no inicia tareas en Deska ni asigna modelos reales; `connectedTasks` mide permiso (0/1), no agentes escuchando.
   - `M-2` confirmado por lectura en ambos análisis (`bridge.ts:64-65`, `App.tsx:108-109`).
   - `385337b` activó disparadores obligatorios de `security-analyst` (`nueva-idea-base/core/verification-gates.md:41-49`) y carece de esa auditoría.
   - `panels_connected` = 0 comprobado independientemente en `T-32`, `T-38` y `T-42`.
2. **Aportes clave del contraste (`T-42`) verificados en código:**
   - **Síntesis local en modo Deska (`adapters/index.ts:334-336`):** ninguna acción MCP emite `'synthesis'`; el "PLAN FINAL DEL REY" mostrado en UI (`RealmUi.tsx:107`) proviene siempre de `localSynthesis()`.
   - **Desmontaje al volver a `#/` (`Root.tsx:27-31`, `App.tsx:280`):** salir de `#/realm` aborta silenciosamente la misión activa.
   - **Persistencia de `byokBaseUrl` sin validar en `bridge.ts:20-37` y conservación de `apiKey` al cambiar de URL en `App.tsx:205`.**
   - **Query `?q=` sin límite de 2000 caracteres en `App.tsx:36-39` y `tests/deska_mcp.py:146-151` usando validador Python propio en vez de Deska.**
3. **Hipótesis abierta prioritaria para Deska real (Tramo 4B):**
   - Comprobar el comportamiento real de `place === 'connector'` vs `place === 'panel'` (`Root.tsx:10-32`, `App.tsx:283`) para confirmar si las acciones MCP llegan al mismo contexto de memoria o a una instancia separada.
