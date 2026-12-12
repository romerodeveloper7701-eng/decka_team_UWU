# L3a — Landing (T-21), relevado por T-22 (L3b)

T-22 sigue editando `src/landing/**` y firma el handoff final `L3-landing-handoff.md`. T-21 dejó de editar al detectarlo (ambas tareas tenían el mismo write_set).

## Hecho por T-21
- `src/Root.tsx` (hash routing, `App` lazy, connector sin landing), `src/main.tsx`, `index.html`, `src/landing/*`: hero fijado con intro por scroll, acordeón, cosa viva con `runDemoPreview`, tablero, banda "Jugar", footer.
- Idea: la corte de seis roles es el grupo de héroes de un RPG y tu consigna es su misión. Cosa viva: convocar a la corte.
- Adaptaciones: lienzo apaisado en el hero (no 4:5), para que quepan las dos manos; `progress` empieza por encima de 0.

## Medido (build de producción, antes de los cambios posteriores de T-22)
- `pnpm typecheck` y `pnpm build`: correctos.
- `inspect.mjs`: 0 FAIL, 5 WARN:
  - no-footage: no se buscó ningún clip.
  - ragged-edges: en parte por el hero centrado.
  - long-pin y pinned-over-picture: vienen de la intro fijada que pidió el usuario.
  - blank-gap a 768px: sin revisar.
- `lint.mjs src/landing`: 1 FAIL, el carácter de chispa en `src/landing/ascii/index.ts:154` (módulo de L2).

## Para L2
- El motor no pinta nada con `progress=0`.
- Las manos y el Rey salen pequeños y tenues; las manos ocupan solo el 31% x 38% de la rejilla.

## Sin verificar por T-21
Interacciones en navegador (Convocar, teclado, rutas, movimiento reducido) y crítica final puntuada. T-22 las está haciendo.

## Servidor
`pnpm preview --port 4318` se dejó activo porque `.taste-skill/verify.mjs` de T-22 lo usa. Lo lanzó la sesión de T-21 (límite: 1 h); hay que detenerlo al terminar.
