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
