# Skill: artifact-preview (Agente: Claude / Open Claude)

## Proposito
Validar contratos tecnicos (esquemas de BD, payloads JSON de API, diagramas de flujo) antes de delegar implementacion a AGY.

## Reglas Estrictas
1. Guarda propuestas ligeras en `docs/artifacts/specs/<nombre>.md`.
2. Incluye ejemplos concretos de request/response (caso exitoso y errores 4xx/5xx) o DDL SQL limpio.
3. Mantente conciso: el objetivo es validar estructura con el menor consumo de tokens posible.
