# Skill: ui-prototype-artifact (Agente: Claude / Open Claude)

## Proposito
Crear prototipos visuales ligeros y navegables antes de escribir codigo de produccion para validar UX/UI gastando minimos tokens.

## Reglas Estrictas
1. Genera un **unico archivo HTML autocontenido** (HTML + CSS + JS vanilla minimo, sin frameworks pesados) en `docs/artifacts/ui-preview/<pantalla>.html`.
2. Consume exactamente los valores definidos en `docs/design/tokens.json` mediante variables CSS (`:root`).
3. Incluye una barra flotante de control en la parte superior que permita alternar en vivo:
   - **Viewport:** Escritorio (1440px) vs Movil (375px).
   - **Estado:** Ideal | Vacio | Cargando | Error.
4. Espera aprobacion explicita del usuario antes de pasar a `task-handoff`.
