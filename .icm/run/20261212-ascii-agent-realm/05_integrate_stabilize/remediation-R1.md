# Remediación R1 — Integración y estabilización

## Cambios

- `src/contracts.ts` se mantuvo congelado. En `src/adapters/index.ts`, la demo ahora identifica temas por palabras clave (reservas, pagos, identidad y datos/IA) y devuelve aportes en español distintos por rol: plan por hitos, aceptación y consistencia, tres riesgos con mitigaciones, arquitectura y explicación didáctica. El Orquestador aporta un encuadre corto.
- El streaming se conserva palabra a palabra con pausas diferenciadas por rol y cancelación con `AbortSignal`; para seis roles activos, la cadencia queda en torno a 6–9 segundos.
- La síntesis demo consolida objetivo, arquitectura, cuatro pasos priorizados, riesgos y criterio de aceptación. Las síntesis locales de BYOK/Deska usan las etiquetas de `ROLES` y extractos breves, no IDs ni respuestas completas repetidas. La síntesis BYOK remota también pide consolidar y resumir usando etiquetas humanas.
- En `src/styles.css`, `.canvas-stage` centra su canvas en ambos ejes; no se modificó el resto del layout.

## Ejemplo para «Diseña una app de reservas para un coworking con pagos»

`pnpm exec vite-node` no está disponible en el proyecto (`Command "vite-node" not found`), y no se instalaron dependencias. Por eso no se ejecutó el adapter directamente; a continuación se describe el contenido emitido por las ramas de demo para esa consigna (reservas + pagos):

- **Planificador:** cuatro hitos: acordar estados y alcance; construir el flujo y persistencia; implementar disponibilidad, retención temporal, Stripe Checkout y webhooks idempotentes; probar concurrencia y fallos antes de la demo.
- **Validador:** exige persistencia de operaciones válidas, errores sin mutaciones y reintentos sin duplicados; prueba que dos solicitudes simultáneas de un horario dejan una sola reserva y que repetir un webhook produce un solo cobro. Señala la desincronización entre interfaz y base como riesgo.
- **Seguridad:** tres riesgos: acceso indebido, abuso o duplicación de operaciones y exposición de información. Mitigaciones: autorización en servidor, validación y límites, transacciones para conflictos, verificación de firmas y deduplicación de webhooks, minimización de datos y pruebas negativas.
- **Ingeniero:** React consume una API TypeScript con reglas de dominio y PostgreSQL. La reserva se guarda con recurso, intervalo y estado en una transacción; `POST /checkout` y `POST /webhooks/stripe` enlazan pagos mediante identificadores únicos e idempotencia.
- **Maestro:** compara el horario con una ficha única que se retiene temporalmente y se confirma o libera; Stripe actúa como recibo y sus avisos repetidos no duplican el cargo. Si otra persona tomó el horario, se explica y ofrecen alternativas.
- **Orquestador:** «Objetivo: resolver reservas y disponibilidad con un flujo simple y confiable. Éxito significa completar la tarea sin duplicados, cobros inciertos ni exposición de datos.»

La síntesis reúne ese objetivo, React + API TypeScript + PostgreSQL transaccional y Stripe Checkout, y prioriza acordar reglas, construir persistencia segura, conectar la interfaz y probar concurrencia, reintentos, permisos y fallos. Destaca doble reserva y eventos de pago duplicados; cierra cuando cada operación válida termina una sola vez en el estado correcto y las inválidas no producen efectos.

## Build

Comando ejecutado: `pnpm build` (incluye `tsc --noEmit` y `vite build`). Resultado: código de salida 0.

```text
$ tsc --noEmit && vite build
vite v8.4.2 building client environment for production...
transforming...
<script src="/__deska/sdk.js"> in "/index.html" can't be bundled without type="module" attribute
✓ 33 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.55 kB │ gzip:  0.32 kB
dist/assets/index-CiKm1TSC.css   16.36 kB │ gzip:  4.79 kB
dist/assets/index-BWNXZuJi.js   296.13 kB │ gzip: 97.16 kB

✓ built in 612ms
```
