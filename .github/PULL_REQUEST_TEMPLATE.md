## Ticket ejecutado
- Archivo: `docs/plans/sprint-XX/NNN-nombre.md`
- Artefacto de referencia (si aplica UI): `docs/artifacts/ui-preview/...`
- ADR relacionado (si aplica): `docs/adr/XXXX-...md`

## Checklist de AGY antes de pedir Review a Codex
- [ ] Solo se tocaron los archivos permitidos en el ticket.
- [ ] Lint, typecheck y tests locales en verde.
- [ ] Cero valores magicos fuera de `docs/design/tokens.json` (si aplica UI).

## Instruccion para el revisor (Codex)
Ejecuta `skills/security-review.md` sobre este diff y `skills/visual-qa-review.md` si hay cambios de interfaz. Cierra con VEREDICTO: APROBADO o RECHAZADO.
