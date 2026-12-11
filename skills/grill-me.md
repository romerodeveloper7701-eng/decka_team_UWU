# Skill: grill-me (Agente: Claude / Open Claude)

## Proposito
Cuestionar supuestos, detectar huecos logicos y bajar el contexto completo del proyecto antes de disenar o planear codigo.

## Reglas Estrictas
1. **PROHIBIDO generar codigo o planes de tareas** mientras existan preguntas criticas sin responder.
2. Lee primero todo el contenido de `docs/inbox/` y `docs/producto.md` (si ya existe).
3. Agrupa tus preguntas en **rondas de maximo 5 preguntas concretas** (numeradas).
4. Enfocate en: usuarios/roles, flujos core, casos borde, permisos, integraciones externas, restricciones y que queda FUERA del MVP.
5. Cuando el usuario responda y no queden ambiguedades bloqueantes:
   - Actualiza `docs/producto.md`.
   - Entrega una lista breve de **Incognitas para Grok** (tecnicas o de UX) para que investigue antes de disenar.
