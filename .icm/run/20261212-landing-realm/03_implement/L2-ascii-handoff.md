# L2 — Motor ASCII

## API entregada

- `createAsciiIntro({ canvas, images, palette, style?, reducedMotion? })` devuelve `ready`, `setProgress`, `resize` y `destroy`. El progreso se limita a `[0, 1]`; las llamadas repetidas se agrupan en un único `requestAnimationFrame`. `reducedMotion` carga y dibuja solo al Rey.
- `createAsciiImage({ canvas, src, palette, style?, cols?, sourceColor? })` devuelve `ready`, `setReveal`, `setPointer` y `destroy`. El puntero usa coordenadas CSS locales; su brillo/acento se desvanece y se apaga en unos 900 ms.
- `AsciiIntroCanvas` y `AsciiImageCanvas` crean y destruyen el motor en efectos, actualizan progreso/reveal sin reconstruirlo y exponen `role="img"` con `aria-label`. `interactive` conecta `pointermove` y `pointerleave`.

## Implementación y límites

- Render Canvas 2D sin dependencias. La superficie usa `alpha:false`, DPR limitado a 2 y `ResizeObserver`; el muestreo de cada imagen/tamaño se guarda en caché tras `getImageData`. Alfa transparente queda vacío, el contraste/gamma recorta negros y `sourceColor` conserva el color muestreado.
- Estilos disponibles: rampa, braille con muestreo real 2×4, half-blocks y Bayer 4×4. El intro interpola convergencia, chispa, dispersión determinista y formación del Rey; la corona toma el acento al final. Todo el ruido usa hash por celda, así que el mismo progreso siempre da el mismo frame.
- Si falla una imagen se resuelve `ready`, se muestra un patrón ASCII generado y se emite un único `console.warn` por motor. Al no haber assets reales todavía, la medición usó PNG creados en memoria.
- `blocks` usa luminancia para elegir `▀`, `▄` o `█`; el color puede ser de origen en el motor estático.

## Verificación y tiempo

- `pnpm typecheck` pasa. El tipado aislado de `index.ts` y `react.tsx` también pasó. Durante el trabajo hubo una corrida global transitoria con archivos L3/L4 aún incompletos; no se editaron esos archivos.
- Prueba temporal en Chromium con canvas de 1200×800 CSS, DPR 1.25 e imágenes sintéticas en memoria. Instrumenté el tiempo síncrono agregado de `fillText` durante 50 frames: mediana **3.9 ms**, p95 **7.7 ms**, máximo **8.3 ms**. El intervalo completo mediano entre actualizaciones y el siguiente RAF fue 16.9 ms y mezcla espera del refresco; no es tiempo puro de render. La medición varía según máquina y densidad del sprite; el p95 no alcanza el objetivo de 6 ms en esta corrida.


## R5 — Remediación ASCII y verificación real

- El canvas usa contexto con alfa y repinta el fondo en cada cuadro, eliminando el antialiasing LCD coloreado. La rampa de caracteres es ordenada por luminancia; el contraste se normaliza por imagen entre percentiles 2–98 del primer plano, con gamma y negros vacíos. La selección del glifo queda fija para cada celda resuelta; el hash se reserva para reveal y destinos deterministas.
- La rejilla se calcula en píxeles CSS por `ResizeObserver` y conserva celdas de ~6,9 px en escritorio / ~5 px en móvil. Las manos entran desde los bordes y convergen; entre 0,52–0,72 sus celdas viajan hacia celdas visibles del Rey. La chispa es una ráfaga radial ASCII dorada. El busto llega a ~90% del alto del canvas. `reducedMotion` dibuja el Rey final.
- `AsciiImageCanvas` fija el canvas al 100% de la caja padre, limita `cols`, centra el contenido con `contain` y conserva los colores de origen de los sprites transparentes.
- Verificación en Chromium con build de producción, fuentes WebP reales, viewport 1440×900: tiempo síncrono mediano de un callback de dibujo **5,1 ms** durante la dispersión; p95 **8,0 ms**. Se agruparon las solicitudes en un único RAF y se quitó el segundo dibujo al resolver `ready`.
- `pnpm typecheck` y `pnpm build` pasan. Capturas de Chromium a progreso 0, 0,3, 0,47, 0,6 y 1, en 1440×900 y 390×844: `.taste-skill/r5/hero-desktop-p0.png`, `hero-desktop-p0-3.png`, `hero-desktop-p0-47.png`, `hero-desktop-p0-6.png`, `hero-desktop-p1.png`; `hero-mobile-p0.png`, `hero-mobile-p0-3.png`, `hero-mobile-p0-47.png`, `hero-mobile-p0-6.png`, `hero-mobile-p1.png`.
## R7 — Figura, contraste y composición del Rey

- Se separa el fondo con una máscara de píxeles casi negros (<6/255) conectados al borde; la máscara y el recorte al bounding box se cachean por imagen. El remuestreo calcula percentiles 1–99 solo sobre figura, aplica un unsharp local suave y asigna glifo a cada celda de figura; la tinta mantiene alpha mínimo 0,35. Se cubren también las manos.
- El Rey se ajusta al 90% del alto disponible tras recortar márgenes. La rejilla usa pitch de 6 px en escritorio y 5 px en móvil. Al terminar la formación se reutilizan capas de tinta y corona; el cuadro final se compone con `drawImage` en lugar de volver a emitir cada glifo.
- `pnpm typecheck` y `pnpm build` pasan. Preview Chromium en 1440×900 y 390×844, con progreso 0,3, 0,47 y 1. Se comprobó que `fillText` no recibe `undefined` y la consola quedó limpia.
- Capturas: `.taste-skill/r7/hero-desktop-p0-3.png`, `hero-desktop-p0-47.png`, `hero-desktop-p1.png`; `.taste-skill/r7/hero-mobile-p0-3.png`, `hero-mobile-p0-47.png`, `hero-mobile-p1.png`.
