# AGENTS.md - Constitucion del Proyecto

## 1. Fuentes de Verdad (Leer solo lo necesario por tarea)
- Producto y alcance: `docs/producto.md`
- Diseno y estados UI: `docs/design/design.md`, `docs/design/flows.md`, `docs/design/components.md`
- Tokens visuales (obligatorio): `docs/design/tokens.json`
- Decisiones tecnicas (ADRs): `docs/adr/`
- Artefactos aprobados: `docs/artifacts/`
- Planes ejecutables: `docs/plans/`

## 2. Division de Roles (Orquestacion Deska)
- **Grok:** Investigacion tecnica y UX. Escribe exclusivamente en `docs/references/`.
- **Claude / Open Claude:** Orquestacion, `grill-me`, sistema de diseno, artefactos, tickets y ADRs.
- **AGY:** Ejecucion estricta de tickets `READY` en `docs/plans/`.
- **Codex:** Auditoria de seguridad (`git diff`) y QA visual (Playwright).

## 3. Reglas No Negociables
1. **Ningun codigo sin plan aprobado:** AGY solo ejecuta tickets con estado `READY`.
2. **Ninguna UI sin artefacto:** Toda vista nueva se valida primero en `docs/artifacts/ui-preview/`.
3. **Cero valores magicos en UI:** Prohibido hardcodear hexadecimales, fuentes o espaciados fuera de `docs/design/tokens.json`.
4. **4 estados obligatorios:** Toda pantalla/componente con datos implementa `ideal`, `empty`, `loading` y `error`.
5. **Economia de tokens:** Lee unicamente los archivos listados en tu ticket. No explores todo el repo sin necesidad.
6. **Seguridad por defecto:** Cero secretos en codigo, validacion de entradas y principio de minimo privilegio.

## 4. Comandos de Verificacion (Completar al definir stack)
- Instalar: `<pendiente>`
- Desarrollo: `<pendiente>`
- Lint / Typecheck: `<pendiente>`
- Tests: `<pendiente>`
- Build: `<pendiente>`

## 5. Protocolo de Trabajo en Equipo (Multi-laptop)
- **Sync obligatorio:** Ejecuta `git pull` antes de iniciar cualquier sesion con un agente.
- **Claude -> Grok:** Claude anota dudas en `docs/references/REQUESTS.md`; Grok sube briefs a `docs/references/` y marca `LISTO`.
- **AGY -> Codex:** AGY trabaja siempre en rama `feat/task-XXX-...` y abre Pull Request usando `.github/PULL_REQUEST_TEMPLATE.md`.
- **Aprobacion (codigo):** Todo PR con cambios de codigo (`feat/*`, `fix/*`) o que toque cualquier archivo fuera de `docs/` no se mergea sin veredicto `APROBADO` de Codex en el Pull Request.
- **Aprobacion (documentacion):** Un PR que solo modifique archivos dentro de `docs/` queda exento del veto de Codex; requiere aprobacion rapida del Integrante 1 o 4.
