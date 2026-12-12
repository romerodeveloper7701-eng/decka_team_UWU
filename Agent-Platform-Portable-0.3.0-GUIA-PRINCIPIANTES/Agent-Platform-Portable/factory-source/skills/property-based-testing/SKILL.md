---
name: property-based-testing
description: Diseña, escribe, revisa y depura pruebas basadas en propiedades e invariantes para Python, JavaScript/TypeScript, Rust y otros lenguajes. Úsala cuando una regla debe cumplirse sobre un dominio amplio de entradas, no solo sobre ejemplos escogidos.
---

# Property-Based Testing

## Objetivo

Complementar las pruebas basadas en ejemplos con propiedades generales que permitan a un generador explorar entradas y encontrar contraejemplos. Una prueba basada en propiedades no es automáticamente mejor: úsala cuando exista una regla significativa y comprobable.

## Cuándo usarla

Especialmente útil para:
- Serialización/deserialización y codificación/decodificación.
- Parsers, validadores, normalizadores y canonicalizadores.
- Ordenamientos, comparadores y estructuras de datos.
- Operaciones numéricas, fechas, importes y tipos Decimal.
- Transformaciones con invariantes, idempotencia o monotonicidad.
- Revisar suites existentes que usan Hypothesis, fast-check, proptest u otra librería equivalente.

No la uses como sustituto automático de pruebas de integración, pruebas end-to-end, fuzzing guiado por cobertura, benchmarks o análisis estático.

## 1. Comprueba el contrato

Antes de escribir una propiedad:

1. Lee especificaciones, tipos, documentación y pruebas existentes.
2. Define el dominio válido y las precondiciones.
3. Escribe la garantía que debe cumplirse.
4. Comprueba que una implementación defectuosa podría hacer fallar la propiedad.
5. Si el comportamiento no está especificado, registra la ambigüedad en vez de inventar un contrato.

## 2. Busca propiedades fuertes

Considera, cuando sean pertinentes:

- **Round-trip**: `decode(encode(x)) == x`.
- **Inversa**: `f(g(x)) == x`.
- **Idempotencia**: `f(f(x)) == f(x)`.
- **Invariante**: una condición se mantiene antes y después de una operación.
- **Oráculo**: comparar con una implementación de referencia independiente.
- **Conservación**: longitud, elementos, suma o estado se preservan.
- **Orden**: el resultado está ordenado y respeta la relación esperada.
- **Conmutatividad, asociatividad o identidad**: solo cuando el contrato matemático lo garantiza.

Prefiere una propiedad fuerte y real. “No se cae” puede ser insuficiente para justificar una nueva dependencia.

## 3. Generadores de entradas

- Expresa restricciones en la estrategia/generador siempre que sea posible.
- Evita filtrar la mayoría de entradas con `assume()`; puede agotar intentos y ocultar que no se probaron casos útiles.
- Para entradas relacionadas, genera estructuras compuestas o dependientes en vez de generar valores independientes y descartar casi todos.
- Incluye ejemplos explícitos de fronteras conocidas: vacío, un elemento, duplicados, cero, negativos, límites y valores extremos del dominio.
- Evita generadores que solo producen casos triviales o que no alcanzan ramas importantes.

## 4. Evita pruebas engañosas

Revisa especialmente:

- **Tautología**: la aserción siempre es cierta o repite exactamente la implementación.
- **Vacuidad**: filtros o precondiciones dejan cero o muy pocos casos.
- **Sin aserción**: se ejecuta la función, pero no se verifica un contrato.
- **Reimplementación**: el test reproduce el mismo error que el código probado.
- **Propiedad débil**: se verifica longitud cuando también puede comprobarse orden o conservación.
- **Flakiness**: igualdad exacta de flotantes, tiempo, orden de sets/dicts o aleatoriedad no controlada.

No etiquetes `f(x) == f(x)` como tautología automáticamente: puede ser una propiedad real de determinismo cuando la función no es puramente determinista.

## 5. Elige la librería existente

Detecta primero el framework usado en el repositorio. Ejemplos habituales:

- Python: Hypothesis.
- JavaScript/TypeScript: fast-check.
- Rust: proptest o quickcheck.
- C++: RapidCheck.
- Java: jqwik.
- Go: rapid.

No introduzcas una segunda librería PBT en el mismo proyecto sin una razón clara. Añadir una dependencia es una decisión del usuario: explica la propiedad que permitiría probar y solicita autorización antes de instalarla o modificar lockfiles.

## 6. Analiza los contraejemplos

Cuando falle una prueba:

1. Conserva el contraejemplo reducido (*shrunk example*) y el comando ejecutado.
2. Contrástalo con el contrato real y las precondiciones.
3. Clasifica el resultado como propiedad incorrecta, especificación ambigua, estrategia inválida o posible defecto de implementación.
4. No reportes una violación de precondición como bug.
5. Si el contrato promete el comportamiento y el contraejemplo lo viola, crea un caso de regresión explícito.

## 7. Refactor para poder probar, con prudencia

Si la propiedad está oculta por I/O o estado global, puedes sugerir:

- Extraer un núcleo puro de cálculo.
- Separar construcción de un mensaje/consulta de su envío.
- Inyectar dependencias en vez de leer globals o entorno directamente.
- Separar representación estructurada de su renderizado.

Explica qué propiedad habilita el refactor y su impacto público. No cambies producción solo para poder escribir una prueba sin justificar el beneficio y obtener autorización.

## 8. Verificación y reporte

Indica framework, propiedad, dominio, estrategia, ejemplos explícitos, número/configuración de casos si aplica, comando ejecutado, contraejemplos y clasificación. Distingue pruebas diseñadas de pruebas realmente ejecutadas.

## Referencias incluidas

- `references/generating.md`: diseño de generadores y casos límite.
- `references/refactoring.md`: refactorizaciones para exponer propiedades.
- `references/reviewing.md`: revisión de calidad de pruebas.
- `references/interpreting-failures.md`: clasificación de fallos.
- `references/libraries.md`: librerías por lenguaje.

Estas referencias proceden de Trail of Bits y se conservan como material técnico auxiliar.
