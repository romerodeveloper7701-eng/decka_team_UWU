Actúa como un Senior Creative Technologist y Arquitecto Frontend especializado en React, HTML5 Canvas de alto       
    rendimiento y sistemas multi-agente.

    ## Objetivo del Demo MVP
    Construye una aplicación web interactiva en **React + TypeScript + Vite** (empaquetable como **Deska Community      
    Panel** usando el Deska SDK v8) que visualice un **ecosistema de agentes de IA trabajando en paralelo** dentro de   
    un mundo de fantasía top-down 16:9 renderizado **exclusivamente con caracteres ASCII a color sobre HTML5
    Canvas**, sin imágenes, sprites ni librerías gráficas externas.

    ---

    ## 1. Motor Visual ASCII (Canvas 2D puro, aislado de React)
    Encapsula el motor en un módulo Vanilla TS montado vía `useRef` (cero `setState` dentro del loop) animado con       
    `requestAnimationFrame` basado en delta-time (`dt`):
    - **Rejilla y formato:** Proporción 16:9 (p. ej. `112 x 42` celdas monoespaciadas escaladas responsivamente sin     
    blur subpíxel, `getContext('2d', { alpha: false })`).
    - **Bioma vivo:**
      - **Pasto:** caracteres `, ' "` y `/` que se mecen con una función de viento por ondas.
      - **Obstáculos y puntos de interés:** árboles, rocas y ruinas de piedra compuestos por clusters de `# @ % &`      
      con colisión simple.
      - **Lago reflectante:** ondas animadas de `~` y `=` que reflejan dinámicamente el cielo, los árboles, los
      agentes cercanos y, de noche, la luna y las estrellas.
      - **Nubes:** masas translúcidas de caracteres que cruzan lentamente y oscurecen la luminancia del suelo que       
      cubren.
    - **Iluminación y rampa ASCII:** Calcula la luminancia final de cada celda (luz ambiental día/noche − sombra de     
    nubes + fuentes dinámicas de luz) y elige el carácter según la rampa `" .:-=+*#%@"`.
    - **Ciclo Día / Noche:** Botón HUD con transición suave (interpolación de paleta e intensidad). De noche aparecen   
    estrellas/luna reflejadas en el lago y **luciérnagas** errantes que emiten luz local.
    - **Resplandor optimizado:** Aplica un leve resplandor únicamente a celdas emisoras (hechizos, auras activas,       
    luciérnagas, luna) mediante capa auxiliar o paso selectivo, sin `shadowBlur` global por celda para mantener 60      
    FPS.

    ---

    ## 2. Controles y Mecánica de Hechizos = Ejecución de Agentes
    - **Mago controlado por el usuario:** Se desplaza con **Flechas / WASD** o **click/touch** en el canvas. Con        
    **Barra Espaciadora** (o botón táctil) lanza un hechizo (rayo o explosión de fuego ASCII brillante) que ilumina     
    el entorno radialmente y deja **pasto quemado** (`_` / `.` carbón) que se regenera progresivamente.
    - **Ecosistema de los 6 roles predefinidos:** Cada rol existe en el mapa como un mago ASCII con símbolo/color       
    distintivo y estación propia:
      1. `hackathon-orchestrator` (coordina y sintetiza en el centro)
      2. `independent-validator` (verifica consistencia en las ruinas)
      3. `personal-orchestrator` (planifica tareas)
      4. `security-analyst` (audita riesgos con escudo arcano)
      5. `software-engineer` (forja código y arquitectura)
      6. `technical-teacher-v2` (traduce y documenta con claridad)
    - **Trabajo en paralelo visible:** Al enviar una consigna desde la barra de comando inferior, los agentes
    conectados entran en estado `thinking → casting → done` en paralelo: se mueven hacia sus nodos, lanzan hechizos     
    ASCII con su color hacia el orquestador central iluminando el mapa, y sus aportes parciales se consolidan en un     
    **panel colapsable de Salida Completa**.

    ---

    ## 3. UI React: Modal de Conexión de Modelos
    Al iniciar (y accesible desde el HUD), abre un **Modal "Conectar Ecosistema de Modelos"** que permita:
    - Asignar a cada uno de los 6 roles un proveedor/modelo distinto (ej. Claude, Gemini, GPT, Llama/Ollama local, o    
    Deska Agent) y activar/desactivar roles en el equipo.
    - Elegir entre **3 modos de ejecución** mediante un patrón `ModelAdapter`:
      1. **Modo Demo (activo por defecto, cero fricción):** Simula streaming paralelo realista y diferenciado por rol   
      para demos en vivo sin depender de API keys.
      2. **Modo BYOK / Endpoint OpenAI-compatible:** Permite conectar un endpoint (p. ej. OpenRouter o Ollama local)    
      manteniendo credenciales solo en memoria de sesión (nunca en código ni commits).
      3. **Modo Deska MCP:** Escucha eventos reales provenientes de agentes del workspace de Deska.

    ---

    ## 4. Integración con Deska SDK v8 (Ecosistema de 3ª parte)
    Prepara el proyecto para funcionar **tanto standalone en navegador como cargado en Deska** (`Build a panel → Load   
    a folder` sobre el build estático `dist/` con `base: './'`):
    - Incluye `panel.json` (`schema: 1`, `sdk: 8`, `permissions: ["agent"]`, `network: []` editable para endpoints      
    BYOK) y `<script src="/__deska/sdk.js"></script>` en `index.html`.
    - Implementa un bridge seguro sobre `window.deska`:
      - Registrar `deska.on('agent.action', ...)` **antes** de `await deska.ready()` y responder vía
      `deska.agent.respond(callId, result)`.
      - Exponer acciones MCP en `panel.json -> agent.actions`: `assign_role_status`, `trigger_agent_spell`,
      `publish_agent_output` y `read_world_state` para que agentes externos de Deska controlen visualmente a su mago    
      en tiempo real.
      - Persistir configuración no sensible (roles activos, tema día/noche, modelos seleccionados sin secrets) en       
      `deska.storage` con fallback a estado local fuera de Deska.
      - Si `window.deska?.place === 'connector'`, omitir el loop de Canvas y solo atender acciones MCP.

    ---

    ## 5. Entregables y Criterios de Aceptación del MVP
    1. Estructura modular limpia (`src/engine/`, `src/adapters/`, `src/deska/`, `src/components/`,
    `public/panel.json`).
    2. `npm run build` produce una carpeta lista para cargar en Deska y abrir en navegador sin errores de consola.      
    3. En menos de 10 segundos de demo se puede: (a) mover al mago y lanzar un hechizo que quema e ilumina el pasto,    
    (b) alternar Día/Noche viendo el reflejo lunar y luciérnagas, (c) configurar modelos en el modal, y (d) lanzar      
    una tarea paralela donde los 6 roles colaboran visualmente y generan una salida unificada.