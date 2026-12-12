# QA y revisión independiente Gate D — M-20261212-multiagent-pilot

- **Revisor:** agente secundario 3, Claude Code (`claude-sonnet-5-5`), en sesión sin historial del autor del commit.
- **Respaldo:** según el orquestador, este QA sustituye a Codex tras un fallo de runtime JSON-RPC en `T-34` / `T-36` / `T-39`. Ese fallo no lo verifiqué yo.
- **Alcance:** commit `385337b8deecf74cbc037f9123047822dfde259f`, `tests/deska_mcp.py` y `dist/`.
- **Escritura:** solo este archivo.

## Veredicto Gate D: **PASS** (limitado a verificación estática y con SDK simulado)

No encontré hallazgos `Critical` ni `High`. Hay dos hallazgos `Medium` que deben corregirse o aceptarse como riesgo residual.

Este PASS **no** acredita que el panel funcione en Deska real (Tramo 4B pendiente). La prueba simulada no fue estable: pasó 2 de 4 intentos válidos.

## Evidencia

Ancla común: `git_rev 385337b`, `2026-12-12T15:21:56Z`. `git status --short` muestra solo `?? docs/`. Los hashes de `src/`, `public/`, `dist/`, `tests/`, `docs/`, `package.json` y `pnpm-lock.yaml` no cambiaron entre antes y después de las pruebas (comparados antes de escribir este reporte).

SHA-256 de referencia:
- `tests/deska_mcp.py`: `2861253fe08bf37badff691ec5c7d9ca2d67981812cdcf7f3b43a1a57681dfd6`
- `dist/index.html`: `94192c5a15bab9e7a688b8be8367a79ab806d6228531a5b54e145501d4fff90f`

| # | command | result | exit_code | covered_scope | classification |
|---|---|---|---|---|---|
| 1 | `pnpm exec tsc --noEmit` | Sin errores | 0 | Tipos del proyecto según `tsconfig` | executed-real |
| 2 | `python tests/deska_mcp.py` (corridas 1–5) | Ver tabla siguiente | 1, 1, 0, 0, 1 | Código fuente servido por Vite en Chrome, con `window.deska` simulado | simulated-mocked |
| 3 | `sha256sum public/panel.json dist/panel.json` | Idénticos: `002f983d2d90d7d3ff0d9f988b50122c1cf06f29f3a98392d8bbe315637b702c` | 0 | Manifiesto; `icon.svg` también coincide | executed-real |
| 4 | `grep -rIE` de patrones de claves/tokens en `docs/ dist/ public/`; `find` de `.env*`, `*.pem`, `*.key`, `*.p12`, `*credential*`, `*secret*` en el proyecto (sin `node_modules`, `.git`) | Sin coincidencias | grep sin salida; find sin salida | Búsqueda por patrones; no es un escáner de secretos completo; no revisa historial Git | executed-real |
| 5 | `git show --stat 385337b` y `git show 385337b -- src` | 7 archivos, +411/−92 | 0 | Revisión manual del diff de `src/`; el test se leyó completo | executed-real |
| 6 | Prueba dentro de Deska | No ejecutada: panel no cargado ni autorizado | null | Ninguno | unexecuted |

### Corridas de la prueba MCP

| Corrida | Resultado |
|---|---|
| 1 | FALLO: Vite murió con `JavaScript heap out of memory`; `page.goto` agotó 5 s |
| 2 | FALLO: `#rl-prompt` no apareció en 5 s |
| 3 | PASS |
| 4 | PASS; dejó Vite vivo (ver M-1) |
| 5 | FALLO, no válida como prueba del código: Vite rechazó arrancar por el proceso huérfano de la corrida 4 |

En el momento de las corridas 2 y 3 la máquina tenía unos 690 MB de RAM libre y 600 MB de memoria virtual libre. Atribuyo los fallos 1 y 2 a presión de memoria; es una inferencia, no está probada.

**Limpieza:** terminé el árbol huérfano de la corrida 4 (PID 27980, 65056, 62272; puerto 4612). Después no quedaban puertos de mis corridas escuchando.

## Qué cubre la prueba simulada

El SDK es un objeto JavaScript inyectado por el propio test. Verifica:

- Forma de los esquemas del manifiesto, 4 acciones y bloque `agent` menor de 8 KB.
- `runId` nulo o incorrecto, rol no activo y destino de hechizo inválido.
- Dos finales simultáneos del mismo rol: solo uno gana. Dos roles distintos pueden terminar a la vez.
- Rechazo de escrituras tardías tras final, error, cierre, cancelación y timeout.
- `run-ended` emitido una sola vez (finalización y cancelación), incluido doble clic en cancelar.
- Aislamiento entre misiones: repetición de eventos viejos, arranques obsoletos o ya cerrados, eventos con `runId` nulo.
- Temporizador obsoleto y filtro de IDs cerrados sin falsos negativos con 5000 IDs.
- Timeout real de misión, acortado a 12 s con `VITE_MISSION_TIMEOUT_MS`.

## Hallazgos

### M-1 (Medium, pruebas): el test puede dejar Vite huérfano en Windows
`tests/deska_mcp.py:97` y `:292`. `server.terminate()` actúa sobre el envoltorio `pnpm.cmd`, no sobre todo el árbol. Observado tras la corrida 4 (salida redirigida a archivo): quedaron vivos `pnpm`, `cmd` y `node vite.js`, y la corrida 5 falló por ello. Tras la corrida 3 no observé procesos vivos, así que no ocurre siempre.
**Sugerencia:** cerrar el árbol completo (`taskkill /T /F /PID` en Windows) o lanzar `node node_modules/vite/bin/vite.js` directamente.

### M-2 (Medium, datos): `done` o `error` vía `assign_role_status` reemplaza la salida parcial
`src/deska/bridge.ts:64-65` y `src/App.tsx:108-109`. Si un rol publicó parciales y luego recibe `status: "done"` sin `note`, la salida pasa a `''`. Con `error`, se reemplaza por el mensaje. El rol queda terminal, así que no puede republicarse. El mapeo a `done`/`error` lo introduce `385337b`.
**Evidencia:** lectura de código; **no reproducido en ejecución** y el test no lo cubre.
**Sugerencia:** conservar la salida acumulada cuando no haya `note`.

### L-1 (Low, pruebas): esperas ajustadas
Con 5 s por operación y unos 10 s para el arranque de Vite, el resultado depende de la carga de la máquina.

## Cobertura faltante

**En Deska real (nada de esto está probado):**
- Carga de `dist/` e instalación y autorización del panel MCP.
- SDK real: `ready`, `agent.connected`, `agent.action`, `agent.respond`, incluidos orden, reintentos y tiempos de espera del host.
- Validación de esquemas por el host, permisos y `storage`.
- Modo `connector`, recarga del panel a mitad de misión y varias instancias. El registro de IDs cerrados vive solo en memoria.
- Agentes reales llamando a las 4 acciones.
- Timeout por defecto de 5 minutos.

**Fuera del test incluso con SDK simulado:**
- El bundle `dist/`: el test usa el código fuente. `dist/index.html` es anterior al commit (08:48 frente a 09:04) y no vi fuentes más nuevas que él, pero no recompilé ni demostré que el bundle corresponda a `385337b`.
- Cancelación por cambio de ajustes durante una misión.
- Parciales acumulados seguidos de `done`/`error` sin `note`.
- Entradas con texto de más de 4000 caracteres o claves extra.
- Modos `demo` y `byok` con el nuevo ciclo de vida.

## Notas para el orquestador

- El commit toca un puente MCP e input no confiable, que son disparadores de seguridad en `verification-gates.md`. Este es un QA de Gate D, **no** una auditoría de `security-analyst`. Decidan si esta revisión basta como revisor de seguridad designado.
- `docs/` está sin seguimiento en Git (`?? docs/`), así que el handoff y los reportes aún no están versionados.
- La búsqueda de secretos refleja `docs/` en el momento de ejecutarla; si otros agentes escriben después, conviene repetirla.
- La aceptación final y la verificación post-integración corresponden al orquestador.
