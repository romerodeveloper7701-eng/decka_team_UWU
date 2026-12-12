# Plan — landing (orquestador)
## Dirección (design-taste-frontend, seed 87146956): "borrowed-category" → videojuego RPG retro
Categoría prestada: **videojuego** (lanzamiento de un RPG retro: pantalla de título, selección de personajes, "cómo se juega", "pulsa start").
Idea: En esta página, **la corte de seis roles de Agent Platform (Rey, Arquera, Cartógrafa, Paladina, Erudito, Bardo)** se convierte en **el grupo de héroes de la pantalla de título de un RPG, y tu consigna se convierte en su misión**.
Cosa viva: escribe una misión y la corte responde en vivo (DemoAdapter real, streaming); "Seguir en el reino" abre la herramienta con la consigna precargada (#/realm?q=...).

## Paleta (proporciones de "Olive on bone"; colores tomados del sujeto/referencias, no olivo)
--bg #0d0e0c (carbón, campo del hero y del ASCII) · --surface #181a16 · --ink #ecebe7 (hueso) · --muted #b8b6ad · --accent #f1c96b (oro de la corona; SOLO acción principal + chispa del intro) · --accent-ink #0d0e0c · --field-1 #8ea9a5 (cielo turquesa de las nubes pixel) con --field-1-ink #0d0e0c · --field-2 #e6d3a3 (crema de nube) con ink #0d0e0c.
Tipo: Epilogue 400/500/900 (Google Fonts), pasos: --step-small/body/lead/head del sheet + display del hero. Monospace SOLO dentro de bloques de código reales y en el ASCII dibujado en canvas.
Reglas de la casa: sin eyebrows, sin 01/02/03, sin líneas finas, sin degradados, sin sombras en reposo, sin glass, sin emoji, sin violeta, titulares ≤ 2 líneas, márgenes iguales, h1 en la primera pantalla.

## Estructura (argumento)
0. Intro + Hero (pinned, ~320svh de scroll): campo carbón; objeto ASCII centrado (~31% ancho, 4:5) que, según el scroll, pasa de dos manos que se acercan (vibecoder ↔ guantelete) → chispa al tocarse → dispersión → el Rey en ASCII. Debajo: h1 = wordmark ultra ancho "ASCII AGENT REALM" (una línea), frase de apoyo y fila [Seis agentes en paralelo · botón "Entrar al reino" · Gratis, sin claves]. Enlace "Saltar intro" visible al enfocar. Reduced motion: frame final estático.
1. how-it-works "Cómo se juega": acordeón horizontal de 5 paneles (oscuro→claro, tono turquesa): La misión · La corte se reparte · Hechizos en paralelo · La Arquera valida · El decreto del Rey. Cada panel abierto con una escena pixel-art.
2. showcase "La corte" + cosa viva: lista de 6 nombres (botones) a la izquierda; a la derecha un "pergamino" data-ui con la salida real de ese personaje para la misión actual; input de misión encima + "Convocar a la corte". Sprite pixel del personaje que se convierte a ASCII al pasar el cursor.
3. features "El reino por dentro": tablero de 8 teselas con elementos reales ampliados (modos Demo/BYOK/Deska, teclas WASD+Espacio, estado "Canalizando", FPS 60, Día/Noche, acciones MCP de panel.json, los 6 glifos R A C P E B, comando `pnpm build`).
4. cta: banda dorada entera es el enlace, palabra "Jugar" (→ #/realm); frase: "Abre el reino en modo Demo: sin claves, sin instalar nada."
5. footer: campo invertido (cielo turquesa con nubes pixel recortadas), invitación "Llévalo a tu Deska", botón "Cómo cargar el panel" (→ README/ancla), enlaces, wordmark "REALM" recortado.

## Slices y write_set
- L1 assets — Antigravity·Sebas (nano banana): public/landing/**, assets-src/**
- L2 motor ASCII de la landing — Codex: src/landing/ascii/** (excepto contract.ts congelado)
- L3 landing + routing — Claude Code (Opus, skill design-taste-frontend): src/landing/** (excepto ascii/), src/main.tsx, src/Root.tsx, index.html (solo fuentes/meta)
- L4 personas en la herramienta + a11y — Codex: src/components/**, src/styles.css, src/App.tsx, src/adapters/** (voz de cada persona en demo)
- Orquestador: src/contracts.ts, src/roles.ts, src/landing/ascii/contract.ts, src/lib/**, package.json, .icm/**
- Validación: Codex solo lectura (a11y + seguridad + rendimiento) + inspect.mjs del skill sobre el build
