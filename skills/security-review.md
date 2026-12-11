# Skill: security-review (Agente: Codex)

## Proposito
Auditar exclusivamente el `git diff` generado por AGY para detectar vulnerabilidades, deuda critica o desvios arquitectonicos.

## Checklist Obligatoria
1. **Secretos y credenciales:** Cero API keys, tokens o passwords hardcodeados.
2. **Validacion y sanitizacion:** Entradas de usuario validadas; proteccion contra SQLi, XSS, CSRF y path traversal.
3. **Auth y permisos:** Verificacion de autenticacion y autorizacion en rutas sensibles.
4. **Manejo de errores:** Sin filtrar stack traces o datos internos al cliente.
5. **Cumplimiento de ADRs:** El cambio respeta las decisiones en `docs/adr/` y no modifica archivos prohibidos del ticket.

## Formato de Salida
Devuelve un reporte corto dividido en:
- **BLOQUEANTES (Impiden merge):** archivo, linea, riesgo y correccion exacta.
- **MEJORAS (No bloqueantes):** sugerencias breves.
- **VEREDICTO:** `APROBADO` o `RECHAZADO`.
