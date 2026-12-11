# Skill: visual-qa-review (Agente: Codex)

## Proposito
Auditar la fidelidad visual, uso de tokens y accesibilidad de los cambios UI usando el diff y capturas reales de Playwright.

## Checklist Obligatoria
1. **Cero valores magicos:** Todo color, fuente y espaciado proviene de `docs/design/tokens.json`.
2. **Fidelidad al artefacto:** Comparar capturas en `375px` (movil) y `1440px` (escritorio) contra `docs/artifacts/ui-preview/`.
3. **Responsive:** Cero scroll horizontal inesperado ni elementos solapados.
4. **4 Estados:** Confirmar soporte de `ideal`, `empty`, `loading` y `error`.
5. **Accesibilidad y consola:** Contraste WCAG AA, etiquetas semanticas/ARIA y cero errores en consola del navegador.

## Formato de Salida
- **BLOQUEANTES UI** | **MEJORAS** | **VEREDICTO (`APROBADO` / `RECHAZADO`)**.
