# Remediación R4

Fecha: 2026-12-12

## Cambios

- `src/adapters/index.ts`: exporta `validateByokBaseUrl`, que parsea la URL, permite HTTPS o HTTP solo para `localhost`, `127.0.0.1` y `[::1]`, rechaza credenciales, query y hash, y normaliza la barra final. BYOK valida antes de llamar a `fetch`; si la URL es inválida, emite un error genérico por rol y síntesis local sin peticiones.
- `src/adapters/index.ts`: los errores BYOK se traducen a mensajes fijos en español: HTTP con código y sin cuerpo, red/CORS, stream ausente, endpoint inválido y genérico. No se reenvía `error.message`, cabeceras ni cuerpos.
- `src/components/ConnectModal.tsx`: muestra el error de URL en vivo con `aria-describedby` y `aria-invalid`; límites de 120 caracteres para modelo y 300 para base URL; API key con `autoComplete="off"` y `spellCheck={false}`.
- `src/lib/bus.ts`: el fallo de listener solo produce `console.warn('[bus] listener failed')`, sin incluir el objeto de error.

## Verificación

Se ejecutó `pnpm typecheck` tres veces, incluida una ejecución posterior al último ajuste. Todas finalizaron con código 0. Salida literal de la tercera ejecución:

```text
$ tsc --noEmit
```
