# Handoff — S2 adapters y Deska

## Archivos

- `src/adapters/index.ts`: exports `createAdapter` y `defaultSettings`; adapters Demo, BYOK OpenAI compatible y Deska.
- `src/deska/bridge.ts`: bridge SDK v8, acciones MCP, storage filtrado y modo standalone.
- `src/deska/types.ts`: declaración global tipada de `window.deska`.
- `public/panel.json`: manifiesto SDK 8 con las cuatro acciones MCP y esquemas de entrada/salida.

## Cumplimiento

- Demo activa los seis roles por defecto, emite eventos paralelos de estado, hechizo, streaming por palabras, finalización y síntesis en español contextualizada con el prompt. Cada rol tiene función y ritmo distintos, y el stream se detiene con `AbortSignal`.
- BYOK hace requests SSE a `/chat/completions` con el modelo de cada `RoleConfig`; solo envía `Authorization` cuando hay API key. Los errores se aíslan por rol y los aportes disponibles se sintetizan al final. La clave permanece en `ByokSession` en memoria y no forma parte de persistencia ni mensajes de error construidos por la app.
- Deska publica el inicio y fin de ejecución, acepta eventos de bridge asociados al `runId`, sintetiza localmente si no recibió síntesis y reporta una espera informativa tras 20 segundos sin eventos.
- El bridge registra `agent.action` antes de `ready()`, responde todas las llamadas, valida roles y enums, limita texto a 4000 caracteres y proyecta settings a una lista blanca antes de guardar. Sin SDK usa `localStorage` bajo `ascii-agent-realm/settings`.
- El manifiesto tiene `network: []`; habilitar endpoints BYOK mediante permisos de red deberá configurarse al empaquetar/publicar el panel.

## Verificación ejecutada

Comando, desde `ascii-agent-realm`:

```text
pnpm typecheck
```

Salida real:

```text
$ tsc --noEmit
```

Validación ejecutada con PowerShell:

```text
Get-Content 'public\panel.json' -Raw | ConvertFrom-Json | Out-Null
```

Salida real:

```text
panel.json: JSON válido
```

## Límites

- No se probó contra un servidor BYOK real ni una sesión SDK de Deska; la comprobación ejecutada fue de tipos y sintaxis JSON.
- Un endpoint debe soportar el protocolo de streaming SSE de Chat Completions. El soporte de CORS y permisos de red depende de la configuración del panel en Deska.
- En modo connector el snapshot puede ser `null` si la UI no registró un proveedor de estado, conforme al contrato `WorldSnapshot`.
