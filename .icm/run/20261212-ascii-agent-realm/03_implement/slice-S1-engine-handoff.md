# Slice S1 — Engine (`src/engine/**`) Handoff

- **Slice:** `S1-engine`
- **Rol:** `software-engineer`
- **Contrato congelado respetado:** `src/contracts.ts` (sin modificar) y `src/roles.ts` (sin modificar)
- **Write set exclusivo cumplido:** únicamente `src/engine/**` y este documento de handoff. No se instalaron dependencias ni se realizaron commits.

---

## 1. Archivos creados / modificados

- `src/engine/index.ts` *(modificado)* — Reemplaza el stub por la implementación completa de `export function createWorldEngine(canvas: HTMLCanvasElement, opts: EngineOptions): WorldEngine`, manejando el loop `requestAnimationFrame` con delta-time acotado (`<= 50 ms`), transición suave Día/Noche (`~1.5 s` con smoothstep), medición de FPS, eventos (`player-cast`, `agent-cast`, `time-changed`), `ResizeObserver` y limpieza total en `destroy()`.
- `src/engine/types.ts` *(creado)* — Constantes de rejilla (`112x42`), rampas y sets de caracteres ASCII (`" .:-=+*#%@"`, pasto `, ' " /`, agua `~ =`, carbón `_ .`, obstáculos `# @ % &`), enums de tiles y pools pre-asignados de luces (`LightPool`) y emisores (`EmissivePool`).
- `src/engine/color.ts` *(creado)* — Paletas Día/Noche con interpolación in-place (con leve matiz crepuscular a mitad de transición), parser de hex CSS para colores de `ROLES`, y caché cuantizada de 6 bits por canal (`quantizeRgbKey` + `Map<number, string>`) para minimizar cambios de `fillStyle` y asignaciones de strings por frame.
- `src/engine/world.ts` *(creado)* — Generación determinística del mapa top-down en TypedArrays (`Uint8Array` / `Float32Array`), lago reflectante orgánico en columnas `27..45` y filas `16..27` con precomputación O(1) de reflejos de la orilla norte, ruinas de piedra rodeando `(93, 9)` con portales abiertos al oeste y sur, santuario central en `(56, 20)`, garantía explícita de transitabilidad para todas las estaciones de `ROLES` y centro, quemado de pasto con regeneración progresiva (`10–20 s`) y pathfinding BFS 8-direccional sin asignaciones por llamada.
- `src/engine/particles.ts` *(creado)* — Pools fijos pre-asignados para partículas (`MAX_PARTICLES = 320`), proyectiles (`MAX_PROJECTILES = 36`), ondas expansivas (`MAX_SHOCKWAVES = 28`), nubes translúcidas con proyección de sombra (`NUM_CLOUDS = 5`), luciérnagas nocturnas errantes con luz local (`NUM_FIREFLIES = 22`) y estrellas (`NUM_STARS = 44`).
- `src/engine/entities.ts` *(creado)* — Lógica del mago jugador (`@`) con colisión deslizante por ejes y seguimiento de ruta BFS, más los 6 magos de rol con colores/glifos de `ROLES`, patrullaje suave alrededor de su estación durante `thinking`/`casting` y emisión de luces de aura según estado.
- `src/engine/renderer.ts` *(creado)* — Renderizado Canvas 2D (`getContext('2d', { alpha: false })`), escalado 16:9 con `devicePixelRatio` y tamaño de celda entero en píxeles físicos (cero blur subpíxel), iluminación dinámica por celda, reflejos en lago (cielo, árboles, agentes/jugador, luna y estrellas), y resplandor selectivo mediante canvas auxiliar offscreen (`glowCanvas` proporcional 16:9) compuesto con `globalCompositeOperation = 'lighter'` (cero uso de `shadowBlur`).
- `src/engine/input.ts` *(creado)* — Control de teclado en `window` (`Arrow*` / `WASD` / `Space`, ignorado cuando el foco o target está en `input`, `textarea`, `select` o `[contenteditable]`, con `preventDefault()` en `Space` y flechas solo fuera de campos editables) y `pointerdown` en canvas (mouse/touch -> `movePlayerTo`).

---

## 2. Cumplimiento de requisitos

| Requisito | Estado | Implementación |
|---|---|---|
| Firma exacta `createWorldEngine(canvas, opts): WorldEngine` | Cumplido | Exportado en `src/engine/index.ts`; implementa todos los métodos de `WorldEngine` del contrato congelado. |
| Rejilla 16:9 `112x42`, `alpha: false`, `ResizeObserver` + DPR sin blur | Cumplido | `createWorldRenderer` calcula `cellW` y `cellH` enteros en píxeles físicos manteniendo relación 16:9 dentro del padre (descontando padding) y mapeando `style.width/height = phys / dpr`. |
| Loop `rAF` con delta-time, cero asignaciones pesadas por frame, objetivo 60 FPS | Cumplido | Buffers `Float32Array`/`Uint8Array`/`Int16Array`, pools fijos de partículas/proyectiles/shockwaves/luces/emisores, caché de colores CSS cuantizada y cierre hoisted sin closures por frame. |
| Pasto con `, ' " /` meciéndose por ondas de viento | Cumplido | Función de viento sinusoidal 2D sobre matas de pasto en `renderer.ts`. |
| Árboles, rocas y ruinas `# @ % &` con colisión; ruinas rodean `(93, 9)` | Cumplido | Clusters de `# @ % &` sólidos en `world.ts`; 50 celdas de muro en ruinas rodean `(93, 9)` con entradas abiertas al oeste y sur. |
| Estaciones de `ROLES` y centro transitables fuera del lago | Cumplido | Verificado en runtime: todas las 6 estaciones, el centro `(56, 20)` y el inicio del jugador `(56, 28)` son transitables y alcanzables vía BFS; el lago ocupa `x: 27..45, y: 16..27`. |
| Lago con ondas `~ =` y reflejos (cielo, árboles, agentes, luna y estrellas) | Cumplido | Ondas animadas `~ =`, reflejo ondulado de arboleda norte precomputado, reflejo dinámico de jugador/agentes cercanos y, de noche, reflejo de luna con estela luminosa y estrellas parpadeantes. |
| Nubes translúcidas con sombra sobre el suelo | Cumplido | 5 nubes derivan lentamente en `particles.ts`, estampar sombra desplazada al sudeste en `world.cloudShadow` y se dibujan translúcidas en `renderer.ts`. |
| Iluminación por celda + rampa `" .:-=+*#%@"` + paletas día/noche | Cumplido | `lum = ambient - cloudShadow + dynLum`, selecciona caracteres de `LUMINANCE_RAMP = " .:-=+*#%@"` e interpola `DAY_PALETTE`/`NIGHT_PALETTE`. |
| Día/Noche suave (`~1.5 s`), estrellas, luna y luciérnagas con luz local | Cumplido | Transición smoothstep de `1.5 s` en `index.ts`; de noche emergen luna en horizonte norte, reflejo lunar, estrellas y 22 luciérnagas errantes que inyectan luz puntual cálida. |
| Glow selectivo solo en emisores sin `shadowBlur` | Cumplido | `glowCanvas` auxiliar (4x6 por celda = 16:9 exacto) pintando únicamente `emissives` (hechizos, auras, luciérnagas, luna) con `lighter`. Verificado con `Select-String`: cero asignaciones a `shadowBlur`. |
| Jugador `@`: WASD/Flechas, click/touch (`movePlayerTo`), Space/`castPlayerSpell` con pasto quemado (`_` / `.`) que regenera en 10–20 s | Cumplido | Movimiento por teclado deslizante con colisión y BFS al hacer click/touch (si se hace click dentro del lago/obstáculo, camina a la orilla transitable más cercana). El hechizo lanza rayo/bola ígnea que ilumina radialmente y quema el pasto (`burnDuration` determinístico entre 10 y 20 s). |
| 6 magos de rol, auras por estado, `setRoleActive`, `castAgentSpell` hacia orquestador con pulso receptor, etiquetas | Cumplido | Dibuja `glyph`, `color`, aura según estado (`idle`, `thinking` + `...`, `casting`, `done` + `✓`, `error` rojo + `!`), oculta inactivos, patrulla leve en `thinking`/`casting`, dispara proyectil curvo al orquestador (o pulso radial si el orquestador es el objetivo) y muestra etiquetas cortas bajo cada mago. |
| `getState()`, `onEvent()`, `destroy()` | Cumplido | Devuelve `WorldState` con `fps` medido y `burnedCells`; emite `player-cast`, `agent-cast`, `time-changed`; `destroy()` cancela `rAF`, desconecta `ResizeObserver` y remueve listeners de `window` y `canvas`. |

---

## 3. Verificación ejecutada

1. **Typecheck (`pnpm typecheck` -> `tsc --noEmit`):**
   - Resultado: **PASS (exit code 0)**, 0 errores en `src/engine/**` y en todo el proyecto.
2. **Auditoría de `shadowBlur`:**
   - `Select-String -Path src\engine\*.ts -Pattern 'shadowBlur'` -> solo comentarios documentando la ausencia de `shadowBlur`; cero llamadas o asignaciones en código.
3. **Verificación de invariantes de mapa (Vite SSR en memoria, sin modificar archivos):**
   - Todas las 6 estaciones de `ROLES` son transitables y alcanzables por BFS desde `(56, 28)` (`path = 8, 37, 39, 37, 38, 9`).
   - Lago: `167` celdas de agua en `cols [27..45]`, `rows [16..27]`, con `26` celdas de reflejo de arboleda norte.
   - Obstáculos: `311` celdas de árbol, `74` de roca, `64` de muros de ruina (`50` rodeando `(93, 9)`).
   - Regeneración de quemado: `27` celdas quemadas tras impacto -> `3` a los `11 s` -> `0` a los `22 s`.
4. **Prueba de ciclo de vida del motor (Vite SSR + Canvas2D/DOM mock en memoria):**
   - `getContext('2d', { alpha: false })` verificado.
   - Dimensiones calculadas para contenedor `1280x720` (`dpr=1`): `1232x714` (celda exacta `11x17`).
   - Transición Día -> Noche: `midNight = 0.500` a `~0.75 s`, `fullNight = 1.0` a `~1.5 s`.
   - Eventos emitidos correctamente: `time-changed`, `player-cast`, `agent-cast`.
   - `castPlayerSpell()` quemó `43` celdas; `movePlayerTo({ x: 36, y: 21 })` (interior del lago) llevó al jugador a la orilla `(49, 20)`.
   - `destroy()` desconectó `ResizeObserver`, canceló el `rAF` pendiente y dejó `0` listeners en `window` y `0` en `canvas`.

---

## 4. Límites conocidos / notas para integración

- **Renderizado visual en navegador real:** la verificación se ejecutó mediante `tsc --noEmit` y harness headless en Node/Vite SSR (sin navegador gráfico). En el navegador real, el rendimiento 60 FPS y las fuentes monoespaciadas pueden validarse visualmente en Gate D/E.
- **Dimensiones personalizadas (`opts.cols` / `opts.rows`):** el mapa escala los landmarks proporcionalmente respecto a `112x42`, aunque las estaciones definidas en `src/roles.ts` vienen en coordenadas fijas para `112x42` (el motor las acota a los límites y garantiza claros transitables alrededor de cada estación).
- **Eventos de `castAgentSpell` en roles inactivos:** si un rol está desactivado vía `setRoleActive(role, false)`, `castAgentSpell(role)` se ignora silenciosamente para mantenerse coherente con que los roles inactivos no existen visualmente en el mapa.
