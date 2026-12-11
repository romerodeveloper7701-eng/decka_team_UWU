# Skill: task-handoff (Agente: Claude / Open Claude)

## Proposito
Dividir los artefactos aprobados en tickets atomicos listos para que AGY ejecute sin adivinar ni leer el repositorio completo.

## Reglas Estrictas
1. Usa exactamente la plantilla `docs/plans/TASK-TEMPLATE.md`.
2. Guarda los tickets numerados en `docs/plans/sprint-XX/NNN-nombre.md`.
3. **Regla de atomicidad:** cada ticket debe tocar idealmente de 1 a 3 archivos y tener un solo objetivo verificable.
4. Lista explicitamente los archivos exactos que AGY debe leer, los que puede modificar y los que tiene PROHIBIDO tocar.
5. Marca el ticket como `READY` solo cuando sus dependencias esten cubiertas.
