---
name: bug-fix-validation
description: Reproduce, valida, corrige y verifica un bug concreto y falsificable en un repositorio local. Úsala para convertir un reporte o hipótesis específica en una corrección mínima con evidencia y pruebas de regresión.
---

# Bug Fix Validation

## Objetivo

Aplicar un flujo disciplinado para corregir un defecto conocido sin confundir síntomas con causas. Esta adaptación conserva la secuencia de evidencia de Trail of Bits, pero no depende de los workflows, agentes, esquemas ni scripts del plugin original.

## Cuándo usarla

- Existe un reporte concreto o una hipótesis falsificable.
- El código está disponible localmente.
- Se puede definir el comportamiento esperado y observar el actual.
- El usuario solicita diagnosticar o corregir ese defecto.

No la uses para auditorías generales, búsqueda indiscriminada de vulnerabilidades, despliegues remotos ni lotes de bugs sin alcance definido. Para diagnóstico general, combina esta skill con `systematic-debugging` de Superpowers cuando esté disponible.

## Flujo

### 1. Preflight y alcance

- Identifica repositorio, rama, commit, lenguaje, build y pruebas habituales.
- Inspecciona `git status` y diffs existentes. No sobrescribas cambios del usuario.
- Lee instrucciones del proyecto, como `AGENTS.md`, README y guías de contribución.
- Expresa un único defecto como: entrada/condición, comportamiento esperado, comportamiento observado e invariante violada.
- Define los archivos y comportamientos dentro y fuera del alcance.
- No hagas commits, pushes, despliegues ni cambios remotos automáticamente.

### 2. Reproducción en la línea base

- Ejecuta primero el build o la prueba normal del proyecto, si es seguro y está disponible.
- Reproduce el caso en el estado original, antes de editar.
- Conserva el comando, entorno relevante, salida, código de salida y observación concreta.
- Usa datos sintéticos o de prueba; no trabajes contra producción ni servicios externos sin autorización.
- Clasifica el resultado:
  - `reproduced`: la observación demuestra el defecto descrito.
  - `not_reproduced`: el comportamiento reportado no aparece bajo condiciones válidas.
  - `blocked`: entorno, build, permisos o evidencia impiden una conclusión fiable.
- Un crash de configuración o un comando que falla por una causa ajena no demuestra el bug.

Si no se reproduce, no inventes una corrección. Explica qué evidencia adicional sería necesaria.

### 3. Validación del contrato

- Comprueba el reporte contra especificaciones, documentación, tipos y pruebas existentes.
- Distingue comportamiento garantizado, precondiciones y comportamiento no especificado.
- Si el requisito es ambiguo, detente y plantea la decisión necesaria.
- Si hay un mecanismo de validación independiente realmente disponible, puede utilizarse. No afirmes independencia si el mismo agente solo vuelve a leer su propio razonamiento.

### 4. Prueba de regresión antes del arreglo

- Añade o prepara una prueba que represente el caso concreto.
- Siempre que sea viable, demuestra que falla en la línea base por la razón esperada.
- Incluye controles válidos para asegurar que no se rompe el comportamiento correcto.
- Si no es posible escribir una prueba reproducible, explica la limitación antes de modificar producción.

### 5. Corrección mínima

- Identifica la causa raíz y el invariante que debe restaurarse.
- Corrige el problema en el nivel adecuado; no te limites a ocultar el síntoma.
- Busca variantes cercanas del mismo defecto dentro del alcance acordado.
- Evita refactors ajenos, cambios de API no solicitados o nuevas dependencias innecesarias.
- Pide autorización antes de cambios destructivos, sensibles o que afecten datos, permisos, red o producción.

### 6. Verificación posterior

- Ejecuta primero la prueba de regresión.
- Ejecuta después las pruebas relacionadas y la suite relevante disponible.
- Comprueba que los controles siguen funcionando.
- Repite el caso original y compara esperado frente a observado.
- Revisa el diff, archivos nuevos, dependencias y posibles efectos colaterales.
- Si una prueba no se pudo ejecutar, indícalo; no la marques como aprobada.

### 7. Resultado

Usa uno de estos estados:

- `fixed_verified`: reproducción inicial demostrada, regresión añadida y verificación posterior satisfactoria.
- `fixed_partially_verified`: corrección aplicada, pero falta alguna comprobación relevante.
- `not_reproduced`: no se confirmó el defecto en condiciones válidas.
- `blocked`: no se pudo obtener evidencia fiable.
- `needs_specification`: el comportamiento esperado requiere una decisión.

## Reglas de seguridad

- No ejecutes PoC, scripts descargados ni herramientas desconocidas sin inspeccionarlos.
- No uses privilegios elevados automáticamente.
- No realices pruebas destructivas ni contra sistemas no autorizados.
- No extraigas secretos ni datos privados para reproducir el defecto.
- No cambies controles de seguridad para conseguir que una prueba pase.
- No hagas commit, push, publicación o despliegue salvo petición y autorización explícitas.

## Informe final

1. Bug y alcance.
2. Línea base y método de reproducción.
3. Evidencia y clasificación.
4. Causa raíz e invariante.
5. Archivos y cambios realizados.
6. Pruebas ejecutadas y resultados reales.
7. Riesgos, limitaciones y pasos pendientes.

Nunca declares el bug corregido y verificado si solo aplicaste un cambio sin ejecutar las comprobaciones pertinentes.
