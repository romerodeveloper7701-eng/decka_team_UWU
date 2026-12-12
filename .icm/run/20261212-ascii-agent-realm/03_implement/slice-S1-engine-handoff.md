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

---

## R2

Remediación visual para legibilidad nocturna y canvas compacto (`~450x250 px`, celda `4x6 px`), respetando `write_set` exclusivo (`src/engine/**`) sin dependencias nuevas ni commits.

### Cambios realizados

1. **Iluminación ambiental nocturna y tinte lunar frío (`src/engine/color.ts`, `src/engine/renderer.ts`, `src/engine/particles.ts`):**
   - Se elevó la luz ambiental nocturna en `renderer.ts` (`ambientBase` de `0.14` a `0.29` de noche, suavizando `shadowScale` nocturno a `1 - nightLevel * 0.65` para evitar celdas negras bajo nubes) y se redujo el umbral de visibilidad de matas de pasto (`lum >= 0.08`).
   - Se recalibró `NIGHT_PALETTE` y se añadió un matiz lunar azulado frío progresivo dependiente de `nightLevel` y elevación, además de fondo de copa `bgTree`, logrando pasto azul-verdoso tenue (`~rgb(49,108,127)` sobre fondo `rgb(8,16,32)`) y siluetas claras de árboles, rocas y ruinas (`~rgb(82,128,144)`), manteniendo alto contraste frente a luciérnagas (luz local reforzada a `radius 4.6`), hechizos y luna (luma `221+` con bloom selectivo en `glowCanvas`, cero `shadowBlur`), y preservando la transición suave día/noche de `1.5 s`.
2. **Contraste del jugador `@`, hechizo (`Space`) y pasto quemado con brasas (`src/engine/types.ts`, `src/engine/color.ts`, `src/engine/world.ts`, `src/engine/particles.ts`, `src/engine/entities.ts`, `src/engine/renderer.ts`):**
   - **Jugador `@`:** se suavizó su luz pasiva diurna en `entities.ts` (`0.14` de día -> `0.52` de noche) para no blanquear el pasto bajo el jugador y se dibujó `@` en blanco puro (`rgb(255,255,255)`) dentro de una placa oscura `rgb(6,10,20)` con borde de 1 px cian eléctrico (`rgb(76,224,255)`, dorado al lanzar hechizo) que escala a `8x10 px` en celdas `4x6 px`; los magos de rol también evitan el recorte a `2x4 px` en celdas pequeñas.
   - **Hechizo del jugador (`Space`):** se amplió la duración de vuelo (`0.16–0.38 s`), se añadió una estela ígnea de 5 segmentos sobre la curva Bézier + cabeza en `boldFont` blanco-dorado, ráfaga de salida más rica, doble onda expansiva al impactar (anillo naranja `5.4` + núcleo dorado `2.7`) y quemado interpolado a lo largo del recorrido.
   - **Pasto quemado (`_` / `.`):** se mejoró el falloff en `world.ts`, se aumentó `MAX_EMISSIVE` a `1024`, y en `renderer.ts`/`color.ts` las celdas recién quemadas (`bVal > 0.62`) muestran fondo de carbón ardiente + glifos `_`/`.` interpolados hacia naranja vivo (`rgb(228..240, 104..108, 24..28)`) con leve bloom de brasa que se apaga progresivamente dejando carbón/ceniza legible (`rgb(92..138, 82..124, 78..114)`) hasta regenerar por completo en `10–20 s`.

### Verificación real

- **`pnpm typecheck` (`tsc --noEmit`):** **PASS (exit code 0)**, 0 errores.
- **Auditoría `shadowBlur`:** `Select-String -Path src\engine\*.ts -Pattern 'shadowBlur'` -> 0 usos en código (solo 2 comentarios).
- **Prueba en memoria a `450x250` (`448x252`, celda `4x6 px`):** placa de `@` `8x10 px` con borde cian y glifo blanco (`alpha: 1`), `67` glifos ígneos en vuelo, `57` celdas quemadas con `22` brasas naranjas vivas a `1.2 s` -> `0` brasas y carbón visible a `8.7 s` -> `0` quemadas a `23.7 s`, transición noche (`midNight: 0.5`, `fullNight: 1`) con `1301` matas de pasto y `472` siluetas de obstáculos legibles, limpieza `destroy()` con `0` listeners/`rAF` pendientes.

---

## R3

Remediación de dimensionado 16:9 sin marco negro sobrante y sin blur subpíxel, respetando `write_set` exclusivo (`src/engine/**` y este handoff), sin dependencias nuevas ni commits.

### Cambios realizados

1. **Dimensionado 16:9 exacto al padre con `cellW`/`cellH` flotantes (`src/engine/renderer.ts`):**
   - En `resize()` se eliminó el cuantizado de celda a píxeles enteros (`Math.floor(physMaxW / cols)` y el mínimo `cols * 4` / `rows * 6` que encogía `555x312` a `448x252` o desbordaba en móvil).
   - Se calcula el área interna útil del padre (respetando precisión subpíxel de `getBoundingClientRect()` menos borde/padding cuando coincide con `clientWidth`/`clientHeight`, con fallback seguro a `clientWidth`/`clientHeight`), el rectángulo 16:9 máximo `fitW x fitH`, `dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2))`, backing store entero `canvasW = Math.max(1, Math.floor(fitW * dpr))` x `canvasH = Math.max(1, Math.floor(fitH * dpr))`, tamaño CSS `backing / dpr` (diferencia `< 1 px CSS` y `flexShrink = '0'`) y celdas flotantes `cellW = canvasW / cols`, `cellH = canvasH / rows`.
2. **Bordes y centros de celda precomputados en enteros para cero blur subpíxel y 60 FPS (`src/engine/renderer.ts`):**
   - Solo dentro de `resize()` (cuando cambian `canvasW`/`canvasH`, nunca por frame) se precalculan `Int32Array` de bordes `colEdges[x] = Math.round(x * cellW)` (`colEdges[cols] = canvasW`), `rowEdges[y] = Math.round(y * cellH)` (`rowEdges[rows] = canvasH`), y centros redondeados `colCenters[x] = Math.round(x * cellW + cellW * 0.5)`, `rowCenters[y] = Math.round(y * cellH + cellH * 0.53)`, junto con las fuentes (`baseFont`, `boldFont`, `labelFont`, `labelFontPx`) derivadas de `cellH` flotante.
   - Todos los `fillRect` de fondos de celda, placas de magos de rol y placa del jugador `@` (más su `strokeRect` de 1 px en `+0.5`) usan los bordes enteros `colEdges[x]..colEdges[x+1]` y `rowEdges[y]..rowEdges[y+1]` (sin huecos ni solapes entre celdas contiguas). Las etiquetas de rol y todos los `fillText` usan coordenadas enteras; el ancho de píldora de etiqueta contempla `Math.max(cellW * 0.68, labelFontPx * 0.6)`.
3. **Revisión de `glowCanvas` y conversión puntero→celda (`src/engine/renderer.ts`, `src/engine/input.ts`):**
   - `glowCanvas` mantiene su buffer offscreen proporcional 16:9 (`448x252` en rejilla `112x42`, cero `shadowBlur`) compuesto con `drawImage(..., 0, 0, canvasW, canvasH)` sobre dimensiones enteras, alineando linealmente cada celda emisora `(ex + 0.5) / cols` con `(ex + 0.5) * cellW`.
   - `input.ts` delega `pointerdown` en `callbacks.clientToCell` (`index.ts` -> `renderer.clientToCell`), que se actualizó para proyectar `(localX / rect.width) * canvasW / cellW` y `(localY / rect.height) * canvasH / cellH` usando los nuevos `cellW`/`cellH` flotantes.

### Verificación real

- **`pnpm typecheck` (`tsc --noEmit`):** **PASS (exit code 0)**, 0 errores.
- **`pnpm build` (`tsc --noEmit && vite build`):** **PASS (exit code 0)** — `33 modules transformed`, `dist/index.html 0.55 kB`, `dist/assets/index-CiKm1TSC.css 16.36 kB`, `dist/assets/index-avG4ltf9.js 300.18 kB`, `built in 349ms`.
- **Auditoría `shadowBlur` (`Select-String -Path src\engine\*.ts -Pattern 'shadowBlur'`):** 0 usos en código (solo 2 comentarios en `renderer.ts`).
- **Prueba en memoria multi-viewport/DPR (`verify-r3.mjs` sobre Vite SSR):**
  - `555x312` (`dpr=1`): `backing=554x312`, `css=554.00x312.00` (vs `fit=554.67x312.00`), `cell=4.946x7.429`, fuentes `7px/8px/8px`.
  - `555x312` (`dpr=1.25`): `backing=693x390`, `css=554.40x312.00`, `cell=6.188x9.286`, fuentes `8px/9px/8px`.
  - `555x312` (`dpr=1.5`): `backing=832x468`, `css=554.67x312.00`, `cell=7.429x11.143`, fuentes `10px/11px/8px`.
  - `555x312` (`dpr=2`): `backing=1109x624`, `css=554.50x312.00`, `cell=9.902x14.857`, fuentes `13px/14px/10px`.
  - `554.6x311.96` (`dpr=2`): `backing=1109x623`, `css=554.50x311.50` (sin desborde ni encogimiento flex).
  - `900x400` (`dpr=1`): `backing=711x400`; `450x280` (`dpr=1`): `backing=450x253`; `1280x720` (`dpr=1`): `backing=1280x720`; `347x195` (`dpr=1`): `backing=346x195`; `375x211` (`dpr=3`): `backing=750x421` (`css=375.00x210.50`).
  - En los 10 escenarios: `0` llamadas `fillRect` no enteras (`968/frame`), `0` llamadas `fillText` no enteras (`5337/frame`), `0` desalineaciones en `strokeRect`, `0` huecos/solapes en bordes de columna/fila, `drawImage` de glow exacto a `0, 0, canvasW, canvasH`, y `0` errores en `clientToCell` al mapear los `4,704` centros de celda (`47,040` pruebas).
  - Rendimiento mock a `2560x1440`: `120` frames en `311.78 ms` (`2.60 ms/frame`).
