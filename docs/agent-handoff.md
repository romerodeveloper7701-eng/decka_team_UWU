# Agent Handoff — ASCII Agent Realm

> Documento persistente de continuidad entre sesiones y coordinación multiagente.
> Escritor único autorizado: **Orquestador principal** (`Antigravity · fabri`).
> Los agentes secundarios escriben únicamente en su reporte asignado dentro de `docs/handoffs/<missionId>/`.
> Prohibido almacenar tokens, API keys, `.env` o credenciales.

---

## 1. Estado actual del proyecto

- **Workspace:** `B:\Proyectos\Deskathon`
- **Repositorio principal:** `B:\Proyectos\Deskathon\ascii-agent-realm`
- **Rama actual:** `master` (siguiendo `origin/ascii-agent-realm`)
- **HEAD commit:** `385337b` (`feat(mcp): proteger estado terminal de roles, cancelacion, timeout y replay (T-30/T-31)`)
- **Árbol de trabajo:** limpio en archivos rastreados (`git diff --name-only` vacío); únicamente `?? docs/` sin seguimiento (`agent-handoff.md` + 3 reportes en `docs/handoffs/M-20261212-multiagent-pilot/`).
- **Estado de `dist/`:** compilado previamente (49 archivos); `dist/panel.json` coincide byte a byte por SHA-256 (`002F983D2D90D7D3FF0D9F988B50122C1CF06F29F3A98392D8BBE315637B702C`) con `public/panel.json` (verificado por `T-38` y `T-40`).
- **Autorización e integración MCP en Deska:** **PENDIENTE (BLOQUEADO)**. `panels_connected` devolvió `0` paneles instalados/autorizados tanto desde el orquestador (`T-32`) como desde la tarea hija `T-38`. El Tramo 4B requiere carga manual previa de `B:\Proyectos\Deskathon\ascii-agent-realm\dist`.

---

## 2. Última misión

- **mission_id:** `M-20261212-multiagent-pilot`
- **deska_panel_run_id:** `N/A` (Tramo 4B pendiente de carga manual del panel en Deska)
- **Fecha:** `2026-12-12`
- **Objetivo:** Ejecutar Tramo 4A: misión multiagente controlada con 3 roles independientes, `write_set` disjunto, auditoría empírica del árbol y prueba de continuidad en segunda sesión fresca sin memoria conversacional previa.
- **Estado:** `completed_tramo_4a` (Tramo 4B `pending_manual_panel_load`)

---

## 3. Matriz de agentes participantes (`M-20261212-multiagent-pilot`)

| Rol en arquitectura | Agente / Proveedor / Cuenta | Handle Deska | Disponible | Conectado (sesión ejecutada) | Tarea asignada | Ejecutando | Resultado publicado | Aportación validada |
|---|---|---|---|---|---|---|---|---|
| **Orquestador principal** | Antigravity · `fabri` (`gemini-pro-orchestrator-neon`) | `T-32` | Sí | Sí | Sí | En cierre Tramo 4A | Sí (consolida `agent-handoff.md`) | Sí (Tramo 4A verificado) |
| **Secundario 1 — Implementación / Runbook** | Claude Code · `Claude Code` (`claude-sonnet-5-5`) | `T-33` | Sí | Sí | Sí | No (completed) | Sí ([impl-report.md](file:///B:/Proyectos/Deskathon/ascii-agent-realm/docs/handoffs/M-20261212-multiagent-pilot/impl-report.md)) | Sí (write_set auditado) |
| **Secundario 2 — Investigación e integración** | Antigravity · `Dulio` (`gemini-4-hydrogen-medium`) | `T-38` *(tras fallo paralelo `T-35`, y `T-37` en `Sebas`)* | Sí | Sí (en solitario) | Sí | No (completed) | Sí ([integration-report.md](file:///B:/Proyectos/Deskathon/ascii-agent-realm/docs/handoffs/M-20261212-multiagent-pilot/integration-report.md)) | Sí (write_set auditado) |
| **Secundario 3 — QA / Gate D (titular previsto)** | Codex · `Codex` (`gpt-6-luna`) | `T-34`, `T-36`, `T-39` | Cuota sí (94%/93%), **runtime inestable** | Falló al conectar peer JSON-RPC (`stream closed`) | Sí (3 intentos) | No (error) | No | No |
| **Secundario 3 — QA / Gate D (respaldo ejecutado)** | Claude Code · `Claude Code` (`claude-sonnet-5-5`) | `T-40` | Sí | Sí (en solitario) | Sí | No (completed) | Sí ([qa-validation.md](file:///B:/Proyectos/Deskathon/ascii-agent-realm/docs/handoffs/M-20261212-multiagent-pilot/qa-validation.md)) | Sí (write_set auditado) |
| **Sesión 2 — Continuidad (lectura fresca)** | Claude Code · `Claude Code` (`claude-sonnet-5-5`, `plan: true`) | `T-41` | Sí | Sí (`plan: true`, sin historial) | Sí | No (completed) | Sí (respuesta de continuidad en `T-41`) | Sí |

> **Nota explícita de independencia:** El panel `ascii-agent-realm` en Deska sigue **no cargado ni autorizado** (`panels_connected` = 0). Haber coordinado tareas hijas mediante `deska_tasks` acredita orquestación de tareas en Deska, **no** ejecución en vivo del panel comunitario MCP (Tramo 4B).

---

## 4. Tareas asignadas, handles e incidentes de runtime

| Subtarea | Handles | Write-set exclusivo | Estado final |
|---|---|---|---|
| `M-20261212-multiagent-pilot-impl` | `T-33` (Claude Code) | `docs/handoffs/M-20261212-multiagent-pilot/impl-report.md` | **Completed** (`caveman-proxy` tuvo OOM puntual en una lectura de `closed-run-ids.ts`, pero completó el runbook) |
| `M-20261212-multiagent-pilot-integration` | `T-35` (`Dulio`, paralelo — error exit code 2), `T-37` (`Sebas`, paralelo — error exit code 2), `T-38` (`Dulio`, en solitario — **Completed**) | `docs/handoffs/M-20261212-multiagent-pilot/integration-report.md` | **Completed** vía `T-38` |
| `M-20261212-multiagent-pilot-qa` | `T-34`, `T-36`, `T-39` (Codex — error `JSON-RPC peer: stream closed before all requests settled`), `T-40` (respaldo Claude Code en solitario — **Completed**) | `docs/handoffs/M-20261212-multiagent-pilot/qa-validation.md` | **Completed** vía respaldo `T-40` |

---

## 5. Archivos modificados (verificados empíricamente)

- `git status --short`: únicamente `?? docs/`
- `git diff --name-only`: vacío (`0` archivos modificados en `src/`, `public/`, `dist/`, `tests/`, `package.json`).
- Archivos nuevos en `docs/`:
  1. `docs/agent-handoff.md` (5,357+ bytes — orquestador)
  2. `docs/handoffs/M-20261212-multiagent-pilot/impl-report.md` (13,992 bytes — `T-33`)
  3. `docs/handoffs/M-20261212-multiagent-pilot/integration-report.md` (10,499 bytes — `T-38`)
  4. `docs/handoffs/M-20261212-multiagent-pilot/qa-validation.md` (7,060 bytes — `T-40`)

---

## 6. Resultados y evidencias

1. **Commit limpio T-30/T-31:** `385337b` creado localmente sin `push` (7 archivos, `+411/-92`).
2. **Runbook Tramo 4B (`T-33`, `impl-report.md`):**
   - Documenta secuencia exacta para 3 roles (`software-engineer` → `independent-validator` → `hackathon-orchestrator`) y plantillas listas para copiar/pegar.
   - Advierte 4 puntos críticos de código: plazo fijo de 5 min no reiniciable por actividad; `assign_role_status: done` sin `note` sobrescribe/vacía salida parcial (usar `publish_agent_output` con `final: true`); activar solo los 3 roles en uso; cancelar/timeout no detienen las tareas hijas automáticamente.
3. **Integración técnica (`T-38`, `integration-report.md`):**
   - `panels_connected` desde `T-38` confirmó `0` paneles conectados.
   - SHA-256 idéntico (`002F983D2D90D7D3FF0D9F988B50122C1CF06F29F3A98392D8BBE315637B702C`) entre `public/panel.json` y `dist/panel.json`.
   - Contrastó esquemas de `panel.json` vs guardas reales de `src/deska/bridge.ts` (`active`, `runId` → `conflict`, `activeRoles`, `terminalRoles`, `target` en hechizos).
   - Documentó impacto de `panel_action` `read`: pasa el turno a `"Ask for approval"`, desactiva `preview_*` hasta fin de turno y puede responder `"deferred: ..."`. Recomienda lectura centralizada por el orquestador en 4B.
4. **QA y Gate D (`T-40`, `qa-validation.md`):**
   - **Veredicto Gate D:** **PASS** (limitado a verificación estática y SDK simulado; **no** prueba Deska real).
   - `pnpm exec tsc --noEmit`: **exit 0** (sin errores).
   - `python tests/deska_mcp.py` (**SDK `window.deska` mockeado**): 2 de 4 corridas válidas pasaron (`3` y `4`); corridas `1` y `2` fallaron bajo presión de RAM (`~690 MB` física / `~600 MB` virtual libre); corrida `5` inválida por Vite huérfano dejado por corrida `4` (limpiado).
   - Búsqueda de patrones de secretos en `docs/`, `dist/`, `public/` y archivos `.env*`/`*.key`/`*.pem`: sin hallazgos.
   - **Hallazgos no bloqueantes (`0` Critical / `0` High):**
     - `M-1 (Medium, pruebas)`: `tests/deska_mcp.py` con `server.terminate()` sobre `pnpm.cmd` puede dejar procesos `vite` huérfanos en Windows y colgar pipes/puertos.
     - `M-2 (Medium, datos)`: `assign_role_status` con `status: "done"` o `"error"` mapeado en `385337b` sobrescribe salidas parciales previas si no trae `note` (detectado por lectura de código).
     - `L-1 (Low, pruebas)`: timeouts ajustados (5 s) sensibles a carga de máquina.
     - **Nota de gobernanza:** `T-40` ejecutó QA Gate D; no se ejecutó una auditoría separada con el perfil `security-analyst` sobre el puente MCP en `385337b`.

---

## 7. Decisiones adoptadas

1. **Capacidad del host (`max_concurrent_children = 1`):** En este equipo Windows de 16 GB RAM (~1.0 GB RAM física / ~1.9 GB virtual libre durante la corrida), lanzar 3 tareas hijas en paralelo provocó fallos en serie (`exit code 2` en Antigravity, OOM en `caveman-proxy`, desconexión JSON-RPC). Se adopta ejecución secuencial estricta (1 tarea hija a la vez) hasta liberar memoria en el host.
2. **Contrato MCP y código congelados:** `src/**`, `public/panel.json`, `tests/deska_mcp.py` y `dist/**` no se modificaron en esta misión.
3. **Estrategia de lectura MCP para Tramo 4B:** El orquestador centralizará `read_world_state` (para evitar bloquear `preview_*` o activar `"Ask for approval"` en cada trabajador), o bien los agentes contemplarán `"deferred: ..."`.
4. **Respaldo de proveedores:** En Antigravity, usar modelos `gemini-4-hydrogen-*` en `Dulio` (rechaza `gemini-4-neon-medium`). Ante fallos repetidos del peer JSON-RPC de Codex en este equipo (`T-34`/`T-36`/`T-39`), `Claude Code` actuó como respaldo de QA en contexto fresco.

---

## 8. Bloqueos activos

1. **Panel MCP no cargado/autorizado en Deska (`panels_connected` = 0):** Impide ejecutar Tramo 4B. Requiere acción manual del usuario en Deska (*Marketplace → Yours → My panels → Create a panel → Load a folder* → `B:\Proyectos\Deskathon\ascii-agent-realm\dist` y autorizar MCP).
2. **Runtime de Codex (`gpt-6-luna`) en este host:** Falló en 3 intentos (`T-34`, `T-36`, `T-39`, incluso en solitario) con `JSON-RPC peer: stream closed before all requests settled`.
3. **Presión de RAM en el host Windows (~0.7–1.0 GB física libre):** Impide paralelismo de múltiples agentes hijos y vuelve intermitente el arranque de Vite + Chrome en `tests/deska_mcp.py`.
4. **Cuenta genérica `Antigravity`:** Cuota semanal Gemini en 0%.
5. **Proveedores sin verificar (`Cursor`, `OpenCode`, `Pi`, `Hermes`, `Mistral Vibe`, `Kimi Code`, `Deska Harness`):** Sin ejecuciones comprobadas.

---

## 9. Próxima acción recomendada

1. **Siguiente acción del usuario (para destrabar Tramo 4B):**
   - Cargar `B:\Proyectos\Deskathon\ascii-agent-realm\dist` en Deska (*Marketplace → Yours → My panels → Create a panel → Load a folder*) y autorizar su permiso MCP.
   - Cerrar aplicaciones pesadas innecesarias para liberar RAM antes de correr pruebas Chrome/Vite o agentes supervisados en secuencia/paralelo.
2. **Al reanudar con el orquestador (Tramo 4B):**
   - Confirmar con `panels_connected` que aparece `ascii-agent-realm`.
   - Confirmar que el bundle de `dist/` corresponde a `385337b` (si se requiere recompilación explícita, aprobarla antes).
   - Ejecutar el runbook de [impl-report.md](file:///B:/Proyectos/Deskathon/ascii-agent-realm/docs/handoffs/M-20261212-multiagent-pilot/impl-report.md) en vivo sobre `read_world_state` (centralizado en el orquestador), las 3 escrituras, cancelación, timeout y cierre del panel.
3. **Deuda técnica y gobernanza post-piloto (cuando se abra ciclo de código):**
   - Resolver `M-1` (terminar árbol de procesos Vite en `tests/deska_mcp.py`).
   - Resolver `M-2` (preservar salidas parciales ante `assign_role_status: done` sin `note`).
   - Evaluar revisión dedicada de `security-analyst` sobre el puente MCP de `385337b`.
   - Decidir si `docs/agent-handoff.md` y `docs/handoffs/` se versionan en `docs/` o si futuros artefactos de corrida ICM se enlazan también bajo `.icm/run/<run-id>/` según `AGENTS.md`.

---

## 10. Verificación de continuidad (Sesión 2)

- **Handle Deska:** `T-41` (`Claude Code · claude-sonnet-5-5`, `plan: true`, en solitario, `33s` de ejecución).
- **Aislamiento de contexto:** lanzado sin historial conversacional previo; instruido para leer únicamente `.agents/rules/AGENTS.md` y `docs/agent-handoff.md`.
- **Resultado observado:** reconstituyó con exactitud rama (`master`), HEAD (`385337b`), estado de `dist/` (aclarando que la coincidencia de hash de `panel.json` no prueba por sí sola que el bundle JS corresponda a `385337b`), misión `M-20261212-multiagent-pilot`, todos los handles/fallos (`T-32`..`T-40`), el alcance real de Gate D (`PASS` estático/simulado, no Deska real), la separación entre coordinación de tareas y bloqueo del panel MCP (`panels_connected = 0`), y los próximos pasos para Tramo 4B. Adicionalmente señaló dos observaciones de gobernanza válidas: falta de revisión `security-analyst` sobre `385337b` y convivencia entre `docs/handoffs/` y `.icm/run/<run-id>/`.
