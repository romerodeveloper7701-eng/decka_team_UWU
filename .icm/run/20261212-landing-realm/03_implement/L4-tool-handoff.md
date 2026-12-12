# L4 — Personas y accesibilidad de la herramienta

## Implementado

- ConnectModal y OutputPanel presentan sprite pixelado, nombre, clase, epíteto e ID técnico del rol. Si el sprite falla, aparece el glifo coloreado.
- Demo conserva sus propuestas técnicas y añade títulos y voz para los seis personajes. BYOK usa identidad RPG en sus instrucciones y las síntesis locales mantienen `ROLES.label`.
- `runDemoPreview(prompt, signal, emit)` ejecuta el adaptador Demo con los seis roles y modelos predeterminados.
- Añadidos anuncios de estado por personaje, anuncio de síntesis, descripción textual del canvas, foco visible, foco atrapado/restaurado en el modal, soporte de movimiento reducido y enlace a `#/`.
- `#/realm?q=...` precarga la consigna y omite el modal inicial.

## Archivos

`src/App.tsx`, `src/components/RolePersona.tsx`, `src/components/ConnectModal.tsx`, `src/components/OutputPanel.tsx`, `src/components/CommandBar.tsx`, `src/components/CanvasStage.tsx`, `src/components/Hud.tsx`, `src/styles.css`, `src/adapters/index.ts`.

## Verificación

- `pnpm typecheck`: pasó.
- `pnpm build`: pasó. Vite mostró la advertencia ya existente sobre `/__deska/sdk.js` sin `type="module"`.
- Durante la actualización en paralelo de la landing hubo fallos transitorios fuera del write set; se resolvieron antes de esta verificación final.
- Sin dependencias nuevas ni artifacts guardados.

## Fuera de alcance

L4 no modificó archivos de landing, routing, contratos, roles ni motor.
