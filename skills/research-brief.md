# Skill: research-brief (Agente: Grok)

## Proposito
Investigar librerias, APIs, patrones de arquitectura o benchmarks UX y comprimir los hallazgos para ahorrar tokens al resto de los agentes.

## Reglas Estrictas
1. Extension maxima por brief: **60 lineas**. Cero relleno conversacional.
2. Guarda cada archivo en `docs/references/tech/<tema>.md` o `docs/references/ui/<tema>.md`.
3. Usa obligatoriamente esta estructura:

    # Brief: <Tema>
    - **Fecha:** YYYY-MM-DD
    - **Respuesta directa:** <Recomendacion en 2-3 lineas>
    - **Opciones evaluadas:**
      1. <Opcion A>: Pros / Contras
      2. <Opcion B>: Pros / Contras
    - **Riesgos / Limites:** <Versiones, cuotas, breaking changes>
    - **Snippet / Patron clave:** <Solo si aporta valor directo>
    - **Fuentes:** <URLs oficiales>
