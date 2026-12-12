# L3 — Landing y routing

## Idea y cosa viva
- Idea: la corte de seis roles es el grupo de héroes de la pantalla de título de un RPG, y tu consigna es su misión.
- Cosa viva: «Convoca a la corte». Las seis personas responden en streaming con `runDemoPreview`, y «Seguir esta misión en el reino» abre `#/realm?q=...`.
- Dirección: seed 87146956 («Dressed as something else»), con la paleta ajustada de plan.md. Sin redraws nuevos.

## Cambios de esta pasada
- `shared.tsx`: `Pic` pone `width`/`height`. Usa WebP solo en `scenes`, porque en sprites y cielos el WebP pesa más que el PNG.
- `Hero.tsx`: intro con los WebP. Los medios tonos se aclaran en un canvas antes de pasarlos al motor, que recortaba las sombras. Chispa dorada en SVG alrededor del contacto. Arranque en 0,30.
- `Court.tsx` y CSS: el retrato ASCII se despliega sobre el pergamino, porque en la caja de 168 px el motor solo tenía 21 columnas.
- CSS: hero de 225svh, lienzo a todo el ancho y pergamino de 540 px en tablet y móvil.
- Sin cambios en `Root.tsx`, `main.tsx`, `index.html`, `public/**` ni `ascii/**`. Sin dependencias ni commits.

## Gate (build de producción, localhost:4318)
- `pnpm build` (incluye `tsc --noEmit`): pasa. Solo sale el aviso previo sobre `/__deska/sdk.js`.
- `inspect.mjs` a 1440/768/390: **0 FAIL, 3 WARN**.
  - `no-footage`: no hay un clip honesto del producto; el movimiento es el intro ASCII ligado al scroll.
  - `ragged-edges`: las líneas de inicio extra salen de la columna interior del pergamino, el acordeón y el pie, que son objetos con su propio margen.
  - `pinned-over-picture`: es la escena fija que pide el plan; el título queda debajo del lienzo y en las capturas no tapa el dibujo.
- `lint.mjs src/landing`: **1 FAIL sin resolver**, fuera del write set: `src/landing/ascii/index.ts:163` usa el glifo `✦`, que el lint toma por emoji. Se dibuja en canvas como chispa. Si L2 quiere 0 FAIL, basta cambiarlo por `*`.
- `scenes.mjs`: no aplica (no hay escenas del skill).

## Verificación manual (`node .taste-skill/verify.mjs`, Chrome headless; salida en `.taste-skill/verify.json`)
- Scroll: 6 fotogramas distintos, idénticos de ida y de vuelta, en escritorio y móvil.
- Convocar: el texto crece en vivo (8, 25, 37, 49, 68, 83 caracteres) y las 6 personas terminan en «Completado», con alt «Nombre, clase».
- «Seguir esta misión»: abre `#/realm?q=...` con la consigna precargada y sin modal.
- «Entrar al reino», «Jugar» del menú y banda «Jugar»: abren `#/realm` con el modal de conexión.
- Teclado: 29 paradas con Tab, todas con foco visible y dentro de la pantalla. El acordeón responde a flechas, Home y End.
- Semántica: un `h1`, un `main`, cabecera y pie. Todas las imágenes tienen dimensiones. `inspect.mjs` no marca contraste.
- Movimiento reducido: hero de una pantalla, frame final estable, 0 animaciones y nada oculto.
- Consola: sin errores ni avisos. No se probó con lector de pantalla ni en un teléfono real.

## Crítica final (ronda 3)
- Visto en un segundo: el nombre ASCII AGENT REALM.
- Layouts: hero = escena fija / cómo = acordeón / corte = índice con hoja / reino = mosaico / jugar = banda / pie = declaración.
- Puntuación: diseño 7,0 · usabilidad 8,0 · creatividad 8,0 · contenido 7,5 → **7,5**. Sin topes del skill; el FAIL de lint no es de `inspect.mjs`.
- Lo que sigue flojo:
  1. El Rey en ASCII se reconoce, pero es menos denso que la referencia 4, y las manos más pequeñas que en la 3. El motor fija el tamaño de celda y de las figuras (L2).
  2. En móvil el intro deja aire sobre las figuras y algunas teselas del mosaico quedan medio vacías.
  3. El retrato ASCII es una silueta sin rasgos y, mientras está abierto, tapa parte del pergamino.

## Capturas (`.taste-skill/inspect/`)
- Claves: `hero-desktop-2.png` (chispa), `reduced-fold.png` (Rey formado), `court-streaming.png`.
- Página completa: `desktop-fold.jpg`, `desktop-page-01/02.jpg`, `tablet-page-01/02.jpg`, `mobile-fold.jpg`, `mobile-page-01/02.jpg`.
- Estados: `hero-desktop-0..5.png`, `hero-mobile-0..5.png`, `howto-0..3.png`, `howto-decreto.png`, `court-ascii.png`, `route-seguir.png`.

## Falta
- L2: el glifo `✦` y, si se quiere más densidad, celdas y figuras configurables.
- L2: el p95 de render del intro ya estaba por encima de 6 ms; no lo medí de nuevo.
