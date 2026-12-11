---
name: modern-python
description: Diseña, configura, mantiene y mejora proyectos Python con herramientas modernas, tipado, linting, gestión de dependencias, empaquetado y pruebas. Úsala al crear proyectos Python, revisar su configuración o mejorar su calidad sin romper el flujo existente.
---

# Modern Python Engineering

## Objetivo

Ayudar a construir y mantener proyectos Python claros, reproducibles, comprobables y fáciles de mantener. Esta skill adapta prácticas de Trail of Bits a Antigravity; sus recomendaciones son opciones técnicas, no órdenes de migración.

## Cuándo usarla

- Crear un proyecto o paquete Python.
- Revisar o diseñar `pyproject.toml`.
- Mejorar organización, dependencias, tipado, linting, formato o pruebas.
- Evaluar una migración de herramientas cuando el usuario la solicite.
- Preparar un proyecto para desarrollo, distribución o CI.

## 1. Inspección obligatoria

Antes de recomendar cambios, inspecciona lo que exista:

- Versión de Python requerida y disponible.
- `pyproject.toml`, `setup.cfg`, `setup.py`, `requirements*.txt`, `Pipfile` y archivos lock.
- Entorno virtual y convenciones de ejecución.
- Herramientas presentes: `uv`, `pip`, Poetry, Hatch, Ruff, Black, mypy, Pyright, ty, pytest, unittest, tox o nox.
- Estructura del proyecto (`src/`, paquete plano, scripts, tests).
- CI y comandos documentados en el README.

No presupongas que un archivo ausente equivale a permiso para crear una configuración nueva.

## 2. Respeta el proyecto existente

- No migres automáticamente entre `pip`, `venv`, `uv`, Poetry u otros gestores.
- No reemplaces herramientas que ya funcionan solo por preferencia personal.
- No cambies la versión mínima de Python sin comprobar compatibilidad y necesidad.
- No impongas `src/`, una cobertura del 80 %, `select = ["ALL"]` ni un backend de build universalmente.
- Evita cambios masivos de formato o estilo no relacionados con la tarea.
- Si una migración aporta valor, presenta beneficios, riesgos, archivos afectados y pasos reversibles; espera autorización antes de ejecutarla.

## 3. Selección de herramientas

Considera estas opciones según el contexto:

- **uv**: gestión de proyectos, dependencias, entornos y ejecución reproducible.
- **venv + pip**: alternativa estándar y válida, especialmente en proyectos existentes o académicos.
- **Ruff**: linting y formato rápido; úsalo si encaja con las convenciones del repositorio.
- **ty, mypy o Pyright**: análisis de tipos. Respeta el verificador ya adoptado.
- **pytest o unittest**: pruebas. Conserva el framework existente.
- **PEP 621 / PEP 735**: metadatos y grupos de dependencias cuando el proyecto los necesita.

No afirmes que una herramienta es la única opción correcta. Verifica versiones y compatibilidad antes de proponer configuración dependiente de versión.

## 4. Dependencias y comandos

- Inspecciona primero los archivos de dependencias y el estado de Git.
- Explica por qué hace falta cada dependencia nueva.
- No instales, actualices, elimines ni migres paquetes sin autorización explícita.
- No ejecutes instaladores remotos ni patrones como `curl ... | sh` o `wget ... | bash`.
- No publiques paquetes ni ejecutes `uv publish`, `twine upload` u operaciones equivalentes sin autorización explícita.
- Distingue comandos de inspección de comandos que modifican archivos, entornos o lockfiles.
- Utiliza el entorno virtual del proyecto y los comandos definidos por el propio proyecto.

## 5. Diseño y estructura

- Separa lógica de negocio, entrada/salida, persistencia y presentación cuando la escala lo justifique.
- Prefiere funciones pequeñas con responsabilidades claras y dependencias explícitas.
- Usa tipado donde aporte claridad; no persigas anotaciones por volumen.
- Maneja errores de forma explícita y valida entradas en los límites del sistema.
- Evita abstracciones, patrones y capas innecesarias para proyectos pequeños.
- Documenta decisiones no obvias, contratos públicos y configuración necesaria.

## 6. Pruebas y calidad

- Identifica cómo se ejecuta la suite actual antes de añadir herramientas.
- Añade pruebas para comportamiento esperado, límites, errores y regresiones.
- Ejecuta primero pruebas focalizadas y después la suite pertinente.
- Usa cobertura como indicador, no como sustituto de calidad.
- No declares que una prueba pasó si no ejecutaste el comando y examinaste su resultado.
- Para propiedades generales, utiliza la skill `property-based-testing` cuando sea pertinente.

## 7. Migraciones

Solo cuando el usuario las solicite o autorice:

1. Registra el estado inicial y confirma que el árbol de trabajo está entendido.
2. Identifica configuración, dependencias, scripts y CI afectados.
3. Propón una migración por etapas y con posibilidad de reversión.
4. Cambia una dimensión cada vez.
5. Ejecuta pruebas, lint, tipado y build disponibles.
6. Compara lockfiles, diffs y comportamiento.
7. No borres configuraciones antiguas hasta demostrar que ya no se necesitan y obtener aprobación para eliminarlas.

## Referencias incluidas

- `references/pyproject-upstream.md`: ejemplos y opciones de `pyproject.toml`.
- `references/testing-upstream.md`: pytest, fixtures, parametrización y cobertura.
- `references/ruff-config-upstream.md`: configuración y reglas de Ruff.

Son referencias heredadas del repositorio original, no políticas obligatorias. Comprueba la vigencia de las opciones según las versiones reales del proyecto antes de aplicarlas.

## Entrega

Resume el estado encontrado, la decisión técnica, los archivos modificados, los comandos realmente ejecutados, resultados y riesgos pendientes. Separa recomendaciones de cambios realizados.
