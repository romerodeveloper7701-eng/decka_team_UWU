# Slice S3-ui — handoff

## Archivos

- `src/App.tsx`
- `src/components/CanvasStage.tsx`
- `src/components/Hud.tsx`
- `src/components/ConnectModal.tsx`
- `src/components/CommandBar.tsx`
- `src/components/OutputPanel.tsx`
- `src/components/ui-preview.html` (vista autónoma para el artifact)
- `src/styles.css`
- `03_implement/slice-S3-ui-handoff.md`

## Cumplimiento

- `App({ bridge })` carga la configuración persistida, mantiene la API key BYOK solo en memoria y registra el snapshot del mundo en `bus`.
- En modo `connector`, no monta componentes visuales ni canvas; mantiene listeners de bus y snapshots con `world: null`.
- `CanvasStage` crea/inicia/destruye el motor desde `useEffect`, expone la instancia a `App`, aplica roles activos y muestra fallback si la creación falla.
- El HUD muestra modo, conexiones Deska y FPS consultados cada 500 ms; controla día/noche y hechizo táctil.
- El modal ofrece los seis roles, proveedores/modelos, modos Demo/BYOK/Deska, aviso de memoria para la key, cierre con Escape, foco atrapado y `aria-modal`.
- La barra acepta Enter, permite detener vía `AbortController`; el panel de salida presenta estados, streaming y síntesis.
- Los eventos actualizan el motor al recibirse y agrupan los cambios React con un flush de 50 ms.
- Estilos oscuros responsive, tipografía monoespaciada del sistema y proporción visual 16:9; no se cargan fuentes externas.
- Se guardó el artifact **ASCII Agent Realm — UI** con la vista HTML autónoma publicable.
- No se editaron `src/contracts.ts`, `src/engine/**`, `src/adapters/**` ni `src/deska/**` desde este slice; esos archivos los modifica el trabajo paralelo. No se instalaron dependencias ni se hicieron commits.

## Verificación

Comando: `pnpm typecheck`

Salida real:

```text
$ tsc --noEmit
EXIT_CODE=0
```

## Límites actuales

- Al cierre, `createWorldEngine` sigue siendo un stub que lanza `not implemented yet`; `CanvasStage` muestra su fallback y no inicia loop. `createAdapter`, `defaultSettings` e `initDeskaBridge` ya aparecen implementados por el trabajo paralelo en el checkout compartido; su comportamiento integrado requiere verificación al completar esos slices.
- No se ejecutó `pnpm build` ni una comprobación visual en navegador.
