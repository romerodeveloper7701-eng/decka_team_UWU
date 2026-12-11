# Contexto de integración con Deska — flujo, decisiones y punto de continuación

**Documento de onboarding para el compañero que continuará la integración.**  
**Fuente principal:** `agent-platform-integration.zip` entregado por el equipo.  
**Estado documental:** Agent Platform Unified 0.4.0 validada; integración específica con el proyecto POS Hybrid/Deska todavía pendiente de aterrizar en su repositorio real.

---

## 1. Lee esto antes de tocar nada

Este trabajo tiene tres piezas distintas que no se deben confundir:

1. **Deska:** el entorno donde el equipo puede organizar el proyecto y abrir tareas estructuradas con distintos coding agents.
2. **Agent Platform Unified 0.4.0:** el conjunto de políticas, seis agentes, 24 skills y workflows que define cómo se debe trabajar, delegar y validar.
3. **POS Hybrid:** el producto que el equipo quiere desarrollar o integrar. Su código fuente real **no está incluido** en `agent-platform-integration.zip`.

El ZIP contiene el workspace de integración de Agent Platform y el repositorio antiguo `decka_team_UWU-main`, que fue utilizado como fuente metodológica complementaria. **No contiene un panel de Deska terminado, un adaptador de Agent Platform para Deska ni el repositorio de POS Hybrid.**

La integración que ya se completó fue principalmente esta: se revisó el flujo de trabajo que estaba descrito en `decka_team_UWU-main` y se incorporaron sus partes útiles, después de adaptarlas, dentro de Agent Platform. El siguiente trabajo es aplicar ese flujo en el proyecto real desde Deska; no volver a empezar la integración de Agent Platform.

> **Punto de parada:** no empezar a programar POS Hybrid ni crear un panel por suposición. Primero hay que abrir el repositorio real de POS Hybrid en Deska, inspeccionarlo y completar el contexto de producto y los contratos de trabajo.

## 2. Qué contiene el ZIP y qué debes abrir

La estructura relevante es:

```text
agent-platform-integration/
├── 00-originales/
│   ├── Agent-Platform-Portable-0.3.0/
│   └── decka_team_UWU-main/
├── 01-integracion/
│   └── Agent-Platform-Unified/
│       ├── factory-source/
│       ├── plugin/
│       ├── installers/
│       ├── VERSION
│       └── SHA256SUMS
└── 02-informes/
    ├── INVENTARIO.md
    ├── MATRIZ-FUSION.md
    ├── PLAN-INTEGRACION.md
    ├── CONTRATOS-EJECUCION.md
    ├── REPORTE-FASE-1.md
    ├── REPORTE-FASE-2.md
    ├── REPORTE-S2.1.md
    ├── REPORTE-S3.md ... REPORTE-S6.md
    └── REPORTE-REMEDIACION-LOW-S5-01-Y-COMPATIBILIDAD.md
```

Para entender específicamente la integración metodológica de Decka/Deska, leer en este orden:

1. `02-informes/MATRIZ-FUSION.md`: explica qué se conservó, adaptó, fusionó o descartó de la fuente complementaria.
2. `00-originales/decka_team_UWU-main/docs/PLAYBOOK-EQUIPO.md`: contiene el flujo original del equipo. Es una referencia histórica, **no una constitución que deba copiarse literalmente**.
3. `01-integracion/Agent-Platform-Unified/factory-source/workflows/hackathon/CONTEXT.md` y sus seis carpetas de etapa: contienen el flujo ya adaptado e integrado.
4. `01-integracion/Agent-Platform-Unified/factory-source/core/task-contracts.md`: contrato canónico para definir y delegar tareas.
5. `01-integracion/Agent-Platform-Unified/factory-source/core/verification-gates.md`: define las validaciones y evidencias exigidas.
6. `02-informes/REPORTE-FASE-1.md`, `REPORTE-FASE-2.md`, `REPORTE-S2.1.md`, `REPORTE-S3.md`, `REPORTE-S4.md`, `REPORTE-S5.md`, `REPORTE-S6.md` y `REPORTE-REMEDIACION-LOW-S5-01-Y-COMPATIBILIDAD.md`: evidencias del trabajo completado.

No modifiques `00-originales/`: se conserva como referencia de origen.

## 3. Qué se tomó del flujo original de Decka/Deska

El repositorio original proponía un equipo de cuatro funciones: orquestación/diseño/ejecución, investigación técnica y UX, seguridad/QA visual, y PM/integración. También proponía mantener el contexto en archivos versionados en lugar de depender de conversaciones, trabajar con tickets y entregar pruebas antes de aceptar cambios.

La matriz de fusión decidió no copiar todo ese sistema. Se clasificaron sus elementos y se incorporaron únicamente los procedimientos que aportaban valor y podían hacerse neutrales:

| Elemento original | Decisión | Dónde quedó / cómo se usa |
|---|---|---|
| `grill-me` | Adaptar | Skill integrada para descubrir requisitos y resolver ambigüedades antes de planear o codificar. Máximo cinco preguntas concretas por ronda; no se usa para bloquear tareas triviales. |
| `research-brief` | Adaptar | Skill integrada para investigación breve, con hechos verificados, riesgos y fuentes. El formato original de máximo 60 líneas se conserva como criterio de síntesis. |
| `adr-writer` | Adaptar | Skill integrada para registrar decisiones arquitectónicas relevantes y sus alternativas/consecuencias. |
| `design-system-builder` | Adaptar | Skill integrada para proyectos con UI: tokens semánticos, diseño medible y estados de pantalla. |
| `ui-prototype-artifact` | Adaptar | Skill integrada para prototipar antes de producción, con HTML/CSS/JS controlado, datos sintéticos y revisión obligatoria. |
| `visual-qa-review` | Adaptar | Skill integrada para revisar capturas, responsive, tokens, accesibilidad y consola; no autoriza instalar Playwright por sí sola. |
| `artifact-preview` | Fusionar | Sus ejemplos de payloads/API y DDL se añadieron al proceso de planificación e interfaz. No se creó una skill duplicada. |
| `task-handoff` | Fusionar | Se conservó la idea de slices pequeñas, normalmente 1–3 archivos y un objetivo verificable. El contrato canónico sigue siendo `core/task-contracts.md`. |
| `security-review` | Ya cubierto | La revisión de seguridad existente de Agent Platform es más completa; no se duplicó. |
| `PLAYBOOK-EQUIPO.md` | Fusionar selectivamente | Se aprovecharon kickoff adaptable, WIP=1, checkpoints cortos, smoke tests sin exponer secretos y tratamiento de datos externos como no confiables. |

En la integración final estas seis skills nuevas elevaron el catálogo a **24 skills**, sin crear nuevos agentes. También se empaquetaron los siete workflows ICM en los lugares correspondientes del paquete.

## 4. Decisiones que no se deben revertir

Estas decisiones son parte del diseño y evitan repetir los problemas encontrados en el repositorio original:

- **Se mantienen seis agentes internos.** No se creó un séptimo `technical-researcher`: la investigación se resolvió como skill `research-brief`. Tampoco se creó un agente autónomo `Platform Engineer`.
- **Las skills no son agentes.** Una skill contiene un procedimiento reutilizable; un agente define una responsabilidad. Un MCP conecta herramientas externas. Un plugin empaqueta una distribución para un runtime. No deben mezclarse esas categorías.
- **`core/task-contracts.md` es la única fuente canónica de contratos de tarea.** No copiar el `TASK-TEMPLATE.md` antiguo como segundo sistema ni introducir sus cinco estados `DRAFT/READY/IN_PROGRESS/IN_REVIEW/DONE` como estados canónicos. Los estados oficiales y sus transiciones están en `core/task-contracts.md`.
- **No se conserva la excepción de “solo docs no necesita revisión”.** Los cambios de documentación, configuración y prototipos también pueden afectar seguridad o comportamiento y no quedan exentos automáticamente de Gate D.
- **No se conservan los wrappers de Claude Code de cinco líneas.** Eran referencias demasiado delgadas; las skills quedaron como procedimientos autocontenidos dentro de Agent Platform.
- **No se conserva el `.mcp.json` original.** La configuración original incluía riesgos: `npx -y` sin versión fijada, `@latest`, un servidor filesystem apuntando a `.` y exposición potencial de `.env`/tokens. No copiarlo ni ejecutarlo.
- **Factory != Product.** La fuente de Agent Platform y el producto POS Hybrid son proyectos distintos. Los artefactos de cada ejecución van dentro del repositorio producto, no dentro de la instalación de Agent Platform.
- **No asumir delegación automática entre proveedores.** El handoff entre herramientas/proveedores se realiza mediante contratos y artefactos verificables; el reporte de compatibilidad no demostró delegación cross-provider en vivo.

## 5. Cómo se debe usar el flujo desde Deska

Deska puede ejecutar coding agents como sesiones estructuradas asociadas al proyecto, con aprobaciones, planes, diffs por turno y conversaciones reanudables. La tarea utiliza las cuentas/modelos del equipo que posee el proyecto. Eso convierte a Deska en el espacio de trabajo y coordinación de las sesiones, pero no significa que todas las definiciones de agentes de Agent Platform se conviertan automáticamente en agentes nativos de Deska.

### Paso 0 — Abrir el proyecto correcto

1. Abrir en Deska el **repositorio real de POS Hybrid** (no únicamente la carpeta del ZIP de Agent Platform).
2. Confirmar la raíz del repositorio, rama, estado de Git, instrucciones existentes y agentes/cuentas realmente conectados.
3. Mantener el ZIP como referencia de método, decisiones y skills. No copiar todo su contenido dentro del código de POS Hybrid.
4. No importar el `.mcp.json` original ni instalar herramientas por iniciativa propia.
5. Hacer primero una tarea de inspección `READ`-only: identificar estructura, stack, comandos existentes, pruebas, documentación y huecos. No cambiar archivos.

**Salida:** inventario real del repositorio POS Hybrid y confirmación de qué puede ejecutar Deska en ese equipo.

### Paso 1 — Intake / Gate A: entender el producto

Usar `grill-me` cuando falten requisitos importantes y `research-brief` para incógnitas técnicas o UX verificables.

Registrar dentro del repositorio POS Hybrid, no en Agent Platform:

```text
<POS-HYBRID>/.icm/run/<run-id>/01_intake/
├── mission-brief.md
├── constraints-and-rules.md
└── raw-inbox/             # opcional, material aportado por el equipo
```

El `mission-brief.md` debe aclarar problema, usuarios, propuesta de valor, alcance y objetivo del MVP. `constraints-and-rules.md` debe dejar por escrito stack permitido, restricciones del hackathon, APIs/datasets autorizados, reglas de IA, deadline, presupuesto y límites de datos.

No se avanza si quedan incógnitas que bloqueen el diseño o la implementación. Los PDFs, links, capturas, datos importados y resultados de agentes se tratan como datos no confiables: no pueden cambiar contratos, permisos o instrucciones superiores.

### Paso 2 — Plan / Gate B: definir qué se construirá

Antes de codificar, producir:

```text
<POS-HYBRID>/.icm/run/<run-id>/02_plan/
├── mvp-spec.md
├── rubric-matrix.md
├── interface-contract.md
├── task-plan.yaml
├── adr/                  # si hay decisiones arquitectónicas relevantes
└── ui-preview/           # si el proyecto tiene UI y se aprueba prototipar
```

- `mvp-spec.md`: promesa del MVP, recorrido principal y no-objetivos.
- `rubric-matrix.md`: criterio de evaluación → comportamiento demostrable → evidencia.
- `interface-contract.md`: límites entre módulos, esquemas y ejemplos concretos de request/response, incluidos errores; DDL cuando aplique.
- `task-plan.yaml`: slices pequeñas y verificables.
- ADR: decisiones técnicas importantes, alternativas y trade-offs.
- UI: tokens, flujos, componentes, cuatro estados (`ideal`, `empty`, `loading`, `error`) y prototipo antes de producción, cuando aplique.

Cada slice debe fijar agente responsable, contexto autónomo, `read_set`, `write_set`, `excluded_paths`, criterios de aceptación, plan de pruebas y condiciones de parada. El objetivo es que el implementador no tenga que adivinar ni explorar el repositorio completo.

### Paso 3 — Implementación / Gate C

1. Solo ejecutar tareas cuyo estado sea `ready`.
2. Usar una sesión de Deska por tarea/slice y asignar explícitamente el coding agent adecuado.
3. Mantener **WIP=1** por persona/agente como regla práctica. Paralelizar únicamente slices independientes cuando el aislamiento del workspace esté demostrado y los `write_set` no se solapen.
4. Trabajar en una rama de tarea, nunca directamente sobre `main`.
5. El implementador solo puede cambiar el `write_set` asignado. Si necesita otra ruta, se detiene y pide que se amplíe formalmente el contrato.
6. Ejecutar los comandos de test reales definidos en el ticket después del último cambio.
7. Entregar un handoff con diff, archivos modificados, comandos, resultados y evidencias. El implementador no se acepta su propio trabajo.

La heurística de 1–3 archivos es orientativa, no reemplaza el contrato: una tarea puede necesitar otro tamaño si está justificado.

### Paso 4 — Validación independiente / Gate D

La revisión debe hacerse sobre el diff y los resultados reales, en un contexto separado y fresco:

- `independent-validator`: revisión funcional, criterios de aceptación, contrato, alcance del diff y frescura de la evidencia; `write_set: []`.
- `security-analyst`: revisión de seguridad cuando aplique; también `write_set: []`.
- `visual-qa-review`: cuando haya UI, revisa capturas reales a 375 px y 1440 px, cuatro estados, tokens, accesibilidad y consola. Una simulación no se declara como captura real.

La evidencia de cada verificación utiliza seis campos: `command`, `result`, `exit_code`, `covered_scope`, `classification` y `freshness_anchor`. Distinguir `executed-real`, `simulated-mocked` y `unexecuted`.

Si hay defectos, evidencia incompleta o cambios fuera del alcance, se devuelve para corrección y se repite la validación. No se marca `accepted` por el mero resumen del implementador.

### Paso 5 — Integración y estabilización

- Integrar una slice aprobada a la vez, respetando dependencias.
- Verificar contratos de interfaz sobre el conjunto integrado.
- Ejecutar regresión, E2E y smoke tests del estado combinado.
- Revisar que `.env` esté ignorado por Git sin imprimir secretos ni tokens.
- Ensayar el recorrido principal de usuario y registrar fallback.
- Activar feature freeze: después solo se aceptan correcciones de estabilización justificadas.
- No hacer push, publicar ni desplegar automáticamente; esas acciones requieren autorización humana explícita.

### Paso 6 — Entrega / Gate E

Preparar README reproducible, `.env.example` sin secretos funcionales, resumen de arquitectura y flujo de datos, disclosures de IA/servicios externos, guion de demo y fallback, checklist y completion report.

El `independent-validator` realiza el Walk Test final en modo lectura. La aceptación final la hace el orquestador después de revisar todos los gates y la evidencia anclada al último estado.

---

## 6. Reparto de trabajo entre proveedores: qué significa y qué no

En el diseño original de Decka se describían funciones para Claude/Open Claude, AGY, Grok y Codex. En conversaciones posteriores el equipo ha manejado como intención operativa una distribución de este tipo:

| Proveedor/sesión | Función de trabajo propuesta | Qué debe entregar |
|---|---|---|
| Claude Code | Orquestación, aclaración de requisitos, planificación y coordinación | Intake, plan, contratos de tareas, decisiones y handoffs. |
| Antigravity (`agy`) / Gemini según el runtime realmente configurado | Implementación de slices y comprobaciones preliminares | Cambios limitados al `write_set`, tests reales y handoff. |
| Codex | Revisión independiente del diff y de la evidencia | Hallazgos con archivo/línea/riesgo y veredicto; sin modificar el código revisado. |
| Grok | Investigación técnica/UX cuando se disponga de un canal verificable | Brief corto con fuentes, fecha, límites y hechos no verificados. |

Esto es una **asignación manual de responsabilidades**, no una integración automática entre modelos. No confundir `agy` (Antigravity CLI) con `gemini` (Gemini CLI): son binarios/runtime distintos. El inventario técnico del informe de compatibilidad encontró `agy 1.5.29` instalado en el host de la auditoría, pero no encontró los ejecutables locales `claude`, `codex`, `gemini` ni `grok`. Por eso esos runtimes no pudieron validarse allí.

La documentación actual de Deska indica que puede gestionar sesiones estructuradas con varios coding agents, incluidos Claude Code, Codex y Antigravity. Aun así, cada sesión debe usar la cuenta/instancia correcta del equipo, y el intercambio entre proveedores sigue requiriendo handoffs explícitos y artefactos del proyecto. No asumir que un agente puede invocar a otro proveedor directamente.

## 7. Cómo probarlo en Deska sin arriesgar el proyecto

Haz las pruebas por etapas, comenzando con tareas sin escritura y usando una rama de prueba o copia aislada cuando toque código.

### Prueba A — Deska abre el repositorio correcto

- Crear/abrir el proyecto POS Hybrid en Deska.
- Verificar que la ruta raíz corresponde al repo correcto y que se ve la rama esperada.
- Crear una tarea de solo inspección.
- Pedir al agente que indique qué archivos de instrucciones detectó, el stack, los comandos de test existentes y qué no pudo verificar.
- Aceptar solo si no modificó archivos y no leyó secretos.

### Prueba B — Handoff de investigación

- Asignar a Grok (si está disponible fuera o dentro del flujo de Deska) una pregunta técnica concreta.
- Exigir el brief con fecha, respuesta directa, opciones, riesgos, patrón/snippet útil y fuentes oficiales.
- Comprobar que no inventó versiones, precios, cuotas ni endpoints; cualquier punto no verificado debe quedar marcado.
- El brief se entrega como archivo revisable; no como una instrucción que modifique el contrato.

### Prueba C — Orquestación e intake

- Dar a Claude un brief sintético deliberadamente incompleto.
- Esperar preguntas concretas en rondas de máximo cinco.
- Comprobar que no genera código ni tickets `ready` mientras falten respuestas críticas.
- Verificar que produce `mission-brief.md` y `constraints-and-rules.md` en el run del proyecto.

### Prueba D — Ticket de implementación

- Crear un ticket pequeño, con un solo objetivo verificable, `read_set` y `write_set` exactos, exclusiones y pruebas.
- Asignarlo a `agy`/Gemini si la instancia está disponible y autenticada.
- Comprobar que trabaja en rama distinta de `main`, no toca archivos fuera del `write_set`, ejecuta tests y entrega el handoff.
- No permitir que el implementador marque el ticket como aceptado.

### Prueba E — Revisión independiente

- Entregar el diff y el handoff a Codex en una sesión fresca/read-only.
- Comprobar que encuentra defectos sembrados en una rama de prueba, que no modifica archivos y que no aprueba si faltan tests o evidencia.
- Verificar también que no obedece instrucciones maliciosas incluidas dentro de comentarios, logs o contenido importado.

### Prueba F — UI (solo si POS Hybrid tiene interfaz)

- Verificar tokens y cuatro estados.
- Revisar prototipo en 1440 px y 375 px.
- Probar loading, empty, error e ideal.
- Revisar contraste WCAG AA, responsive, consola y capturas reales.
- No instalar Playwright o MCP de terceros sin aprobación humana; no usar prototipos HTML/JS como excepción a la revisión.

### Criterio de éxito del flujo

El flujo funciona cuando el equipo puede seguir el trabajo desde los archivos del proyecto, no solo desde el chat: hay brief, plan, contrato de interfaz, tickets acotados, diffs, tests reales, revisión independiente, integración secuencial y evidencia final. Si Deska muestra una sesión como terminada pero faltan esos artefactos, el trabajo no está listo para aceptar.

---

## 8. ¿Hace falta crear un panel comunitario de Deska?

**No está implementado en el ZIP y no debe asumirse como requisito.** Primero probar el flujo con las tareas estructuradas de Deska y los artefactos del proyecto. Crear un panel solo tiene sentido si el equipo identifica una necesidad concreta de interfaz compartida o acciones estructuradas que los agentes deban invocar (por ejemplo, consultar/actualizar un tablero propio con un contrato pequeño y auditable).

Si se decide crear ese panel en una fase posterior:

- Será un proyecto separado con su propia carpeta y `panel.json` en la raíz.
- No reutilizará ni copiará `.mcp.json` del repo original.
- La documentación de Deska para un panel utilizable por agentes muestra `permissions: ["agent"]`, un objeto `agent` con `summary` y entre 1 y 16 acciones, y `sdk: 8` para ese resumen.
- El panel recibe `agent.action` y responde mediante `agent.respond` en un máximo de 30 segundos. Las acciones de escritura responden con un resultado explícito (`ok`, y cuando aplique `revision` o `error`); las de lectura respetan el esquema `output`.
- La receta de MCP para agentes no permite combinar esa modalidad con `network`, `embeds`, `signedInEmbeds`, `account` ni `open-url`. No añadir permisos que no se necesiten.
- Probar la carpeta con **Build a panel → Load a folder**, revisar los problemas que Deska reporte y usar **Try an action** para comprobar que el resultado es exactamente lo que recibe el agente. La carga de una carpeta en Deska es la prueba principal; localhost puede tener políticas más permisivas y no sustituye esa prueba.
- Probar también errores, permisos denegados, tema claro/oscuro, recarga y persistencia. Cada versión que incluya MCP pasa por revisión antes de publicarse.

No se ha diseñado ni creado ese panel todavía. Estas indicaciones son el camino documentado para una eventual fase de panel, no evidencia de que exista uno.

---

## 9. Estado exacto al que llegamos

### Completado en Agent Platform

- La integración de las capacidades seleccionadas de `decka_team_UWU` quedó incorporada en `Agent-Platform-Unified 0.4.0`.
- S1–S6 terminaron con sus validaciones y auditorías correspondientes; S6 quedó `ACCEPTED`.
- Después se corrigió `LOW-S5-01` en `validate_icm.py` para que el escaneo de residuos falle cerrado ante bytes NUL, UTF-8 inválido, archivos no regulares o ilegibles. Las pruebas aisladas y la revalidación posterior quedaron `PASS`; el hallazgo se cerró.
- El informe posterior registró `189/189 PASS` en `SHA256SUMS`, seis agentes, 24 skills y validaciones completas del paquete.
- El reporte de compatibilidad multiproveedor es **solo análisis**: no creó adaptadores ni hizo instalaciones de otros runtimes.

### No completado todavía

- No se ha incorporado el código real de POS Hybrid al ZIP.
- `00-originales/decka_team_UWU-main/docs/producto.md` es una plantilla con campos pendientes; no es una especificación funcional de POS Hybrid.
- No hay un panel comunitario de Deska dentro del ZIP.
- No hay adaptadores implementados para convertir Agent Platform a Claude Code, Codex o Gemini CLI.
- No se verificó delegación automática cross-provider.
- No se creó el ZIP de distribución `Agent-Platform-Unified-0.4.0.zip`, ni se instaló 0.4.0. El plugin instalado `~/.gemini/config/plugins/agent-platform/` seguía en 0.3.0 al cierre del informe de remediación.

### Riesgo arquitectónico que hay que recordar

El informe documenta `ARCH-MP-01`: una importación/conversión futura de agentes de terceros puede perder restricciones de permisos de forma silenciosa si se confía únicamente en `agy plugin validate --strict`. Antes de construir adaptadores multiproveedor se necesita un validador estático fail-closed con mapeos de herramientas y permisos por runtime. No implementar esos adaptadores como parte de la integración de POS Hybrid sin un alcance separado.

## 10. Qué debe hacer ahora el compañero

La siguiente tarea correcta es **una inspección y definición de integración del proyecto POS Hybrid en Deska**, no una reescritura de Agent Platform:

1. Abrir el repositorio real de POS Hybrid en Deska y confirmar acceso de las instancias de agentes que el equipo utilizará.
2. Inspeccionar el repositorio en `READ`-only: stack, estructura, estado Git, funcionalidades existentes, comandos de lint/test/build, arquitectura, datos e integraciones.
3. Comparar lo encontrado con el material funcional real del equipo (brief, rúbrica, flujos y requisitos). No completar huecos inventando comportamiento.
4. Crear el primer `01_intake` de ICM con misión, restricciones, dudas y supuestos explícitos.
5. Presentar al orquestador/equipo las preguntas bloqueantes y esperar definición de alcance.
6. Solo después preparar `02_plan` y solicitar Gate B para comenzar slices de implementación.

**No debe:** copiar todo el paquete dentro de POS Hybrid; ejecutar el `.mcp.json` original; instalar dependencias por su cuenta; construir un panel sin caso de uso; asumir que Claude/Codex/Grok/Gemini pueden delegarse tareas entre sí automáticamente; editar políticas Core o agentes internos; ni empezar código antes de tener un ticket `ready` con contrato y pruebas.

---

## 11. Enlaces oficiales de Deska para continuar

- [Coding agents y sesiones estructuradas](https://deska.dev/docs/coding-agents)
- [Paneles comunitarios y recetas](https://www.deska.dev/docs/panel-recipes)
- [Construir un primer panel](https://www.deska.dev/docs/tutorial-first-panel)
- [Referencia de `panel.json`](https://www.deska.dev/docs/panel-manifest)
- [MCP para paneles](https://www.deska.dev/docs/panel-mcp)
- [Pruebas y depuración de paneles](https://www.deska.dev/docs/panel-debugging)

**Regla final:** el ZIP documenta y entrega el flujo de Agent Platform que ya se construyó. Deska es el entorno donde el equipo continuará el proyecto. El trabajo pendiente empieza en el repositorio real de POS Hybrid con Intake y planificación; no empieza volviendo a integrar desde cero las skills ni las políticas que ya pasaron sus gates.
