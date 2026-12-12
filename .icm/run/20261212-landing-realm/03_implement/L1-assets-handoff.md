# L1 Assets Handoff — Landing "ASCII Agent Realm"

- **Run**: `20261212-landing-realm`
- **Slice**: `L1` (Assets)
- **Write set utilizado**: exclusivamente `public/landing/**`, `assets-src/**` y este handoff. No se tocó ningún archivo de código ni se hicieron commits.
- **Generación**: 12/15 activos base generados con **Nano Banana** (`image-generator`) y post-procesados con Python 3.11 + Pillow 12.2 + NumPy 2.4.5. Los 3 restantes (`scenes/mision`, `scenes/hechizos`, `scenes/corte`) alcanzaron el límite de cuota `HTTP 429 RESOURCE_EXHAUSTED` de Nano Banana (reinicio en ~5h), por lo que se construyeron en pixel-art limpio y coherente (reutilizando los 6 sprites reales y el cielo nocturno generados por Nano Banana + dithering Bayer ordenado en Pillow) para entregar **15/15 PNG + 15/15 WebP** sin enlaces rotos.

---

## 1. Inventario final (`public/landing/`)

Todos los `.webp` fueron exportados a **calidad 85** (`method=6`, con canal alfa en los 6 sprites) y pesan estrictamente **< 160 KB** (muy por debajo del tope de ~350 KB).

| Archivo final (PNG + WebP) | Dimensiones | Modo | PNG | WebP (q=85) | Origen | Notas técnicas |
| --- | --- | --- | ---: | ---: | --- | --- |
| `public/landing/personas/hackathon-orchestrator.{png,webp}` | 512×512 | RGBA | 4.4 KB | 8.0 KB | Nano Banana + Pillow | El Rey (`#f1c96b`), grid nativo `25×32` @ 15× nearest-neighbor, baseline `y=504`, alfa binario sin halo |
| `public/landing/personas/independent-validator.{png,webp}` | 512×512 | RGBA | 4.7 KB | 9.1 KB | Nano Banana + Pillow | La Arquera (`#7fd4ff`), grid nativo `30×31` @ 15× nearest-neighbor (interior del arco limpio), baseline `y=504`, alfa binario sin halo |
| `public/landing/personas/personal-orchestrator.{png,webp}` | 512×512 | RGBA | 4.6 KB | 8.6 KB | Nano Banana + Pillow | La Cartógrafa (`#c9a2ef`), grid nativo `29×32` @ 15× nearest-neighbor, baseline `y=504`, alfa binario sin halo |
| `public/landing/personas/security-analyst.{png,webp}` | 512×512 | RGBA | 4.7 KB | 8.0 KB | Nano Banana + Pillow | La Paladina (`#ff7b72`), grid nativo `27×33` @ 15× nearest-neighbor, baseline `y=504`, alfa binario sin halo |
| `public/landing/personas/software-engineer.{png,webp}` | 512×512 | RGBA | 4.3 KB | 8.2 KB | Nano Banana + Pillow | El Erudito (`#5fd38d`), grid nativo `29×31` @ 15× nearest-neighbor, baseline `y=504`, alfa binario sin halo |
| `public/landing/personas/technical-teacher-v2.{png,webp}` | 512×512 | RGBA | 4.3 KB | 8.4 KB | Nano Banana + Pillow | El Bardo (`#f7a8d8`), grid nativo `27×32` @ 15× nearest-neighbor, baseline `y=504`, alfa binario sin halo |
| `public/landing/intro/hand-left.{png,webp}` | 1600×1000 | RGB (gris) | 214.9 KB | 21.4 KB | Nano Banana + Pillow | Mano humana desde borde izquierdo, punta del índice alineada en `y=460` (`x≈74%`), fondo `#000000` puro (80.7%) |
| `public/landing/intro/hand-right.{png,webp}` | 1600×1000 | RGB (gris) | 321.2 KB | 45.8 KB | Nano Banana + Pillow | Guantelete desde borde derecho, punta del índice alineada en `y=460` (`x≈26%`), fondo `#000000` puro (83.3%) |
| `public/landing/intro/king.{png,webp}` | 1200×1500 | RGB (gris) | 706.6 KB | 124.1 KB | Nano Banana + Pillow | Busto escultórico 4:5, luz cenital, fondo `#000000` puro (70.0%); corona ubicada en el 4–23% superior para empatar con el resaltado dorado `y < 0.22` de L2 |
| `public/landing/sky-day.{png,webp}` | 2400×1350 | RGB | 135.2 KB | 156.5 KB | Nano Banana + Pillow | Cielo turquesa exacto `#8ea9a5` (`RGB(142,169,165)`) con nubes crema `#e6d3a3` y dithering ordenado, nearest-neighbor |
| `public/landing/sky-night.{png,webp}` | 2400×1350 | RGB | 80.4 KB | 128.2 KB | Nano Banana + Pillow | Cielo nocturno azul con estrellas, luna con cráteres cálidos y nubes tenues con dithering Bayer, nearest-neighbor |
| `public/landing/scenes/mision.{png,webp}` | 1600×1000 | RGB | 26.0 KB | 24.9 KB | Fallback pixel-art Pillow* | Grid nativo `200×125` @ 8× nearest-neighbor; mano con pluma escribiendo trazos abstractos en pergamino a la luz de una vela |
| `public/landing/scenes/corte.{png,webp}` | 1600×1000 | RGB | 70.6 KB | 59.9 KB | Composición Nano Banana + Pillow* | Grid nativo `400×250` @ 4× nearest-neighbor; los 6 sprites reales de Nano Banana alrededor de la mesa con mapa + cielo diurno en ventanal gótico |
| `public/landing/scenes/hechizos.{png,webp}` | 1600×1000 | RGB | 149.1 KB | 62.9 KB | Composición Nano Banana + Pillow* | Grid nativo `400×250` @ 4× nearest-neighbor; cielo nocturno real de Nano Banana + castillo en lago reflectante + 6 haces en los 6 colores exactos de los roles |
| `public/landing/scenes/decreto.{png,webp}` | 1600×1000 | RGB | 155.9 KB | 83.0 KB | Nano Banana + Pillow | Grid nativo `400×250` @ 4× nearest-neighbor; El Rey sosteniendo pergamino con sello de cera dorada en salón del trono |

---

## 2. Originales archivados (`assets-src/`)

| Archivo fuente | Dimensiones | Peso | Tipo |
| --- | --- | ---: | --- |
| `assets-src/personas/hackathon-orchestrator-raw.png` | 1024×1024 | 442.0 KB | Original Nano Banana (fondo chroma `#00FF00`) |
| `assets-src/personas/independent-validator-raw.png` | 1024×1024 | 658.1 KB | Original Nano Banana (fondo chroma `#FF00FF`) |
| `assets-src/personas/personal-orchestrator-raw.png` | 1024×1024 | 501.0 KB | Original Nano Banana (fondo chroma `#00FF00`) |
| `assets-src/personas/security-analyst-raw.png` | 1024×1024 | 543.5 KB | Original Nano Banana (fondo chroma `#00FF00`) |
| `assets-src/personas/software-engineer-raw.png` | 1024×1024 | 678.4 KB | Original Nano Banana (fondo chroma `#FF00FF`) |
| `assets-src/personas/technical-teacher-v2-raw.png` | 1024×1024 | 509.1 KB | Original Nano Banana (fondo chroma `#00FF00`) |
| `assets-src/intro/hand-left-raw.png` | 1344×756 | 583.0 KB | Original Nano Banana |
| `assets-src/intro/hand-right-raw.png` | 1344×756 | 736.6 KB | Original Nano Banana |
| `assets-src/intro/king-raw.png` | 864×1152 | 824.1 KB | Original Nano Banana |
| `assets-src/sky-day-raw.png` | 1344×756 | 1086.4 KB | Original Nano Banana |
| `assets-src/sky-night-raw.png` | 1344×756 | 1048.3 KB | Original Nano Banana |
| `assets-src/scenes/decreto-raw.png` | 1344×756 | 1273.3 KB | Original Nano Banana |
| `assets-src/scenes/mision-raw.png` | 200×125 | 8.1 KB | Original nativo pixel-art (fallback por 429) |
| `assets-src/scenes/corte-raw.png` | 400×250 | 41.0 KB | Original nativo pixel-art compositado con los 6 sprites Nano Banana (fallback por 429) |
| `assets-src/scenes/hechizos-raw.png` | 400×250 | 102.1 KB | Original nativo pixel-art compositado con `sky-night` Nano Banana (fallback por 429) |

---

## 3. Verificación realizada

1. **Inspección visual directa**: se abrieron las 15 imágenes finales (más una hoja de contraste con los 6 sprites sobre mitad carbón `#0d0e0c` y mitad hueso `#ecebe7`) para confirmar estética coherente, ausencia de texto/marcas de agua y cero blur en pixel-art.
2. **Auditoría programática (0 errores)**:
   - **Sprites (6)**: `512×512`, modo `RGBA` en PNG y WebP, alfa estrictamente binario (`{0, 255}`), 4 esquinas transparentes, **0 píxeles** de halo verde/magenta en todo el cuerpo y en huecos internos (como el arco de La Arquera). Todos comparten el mismo tamaño real de píxel (`15×15 px`) y la misma línea base de pies (`y = 504`).
   - **Intro (3)**: escala de grises estricta (`R == G == B`), esquinas y fondos en negro puro `#000000` (`max_bg = 0`), picos de luz en `255` para máximo contraste en `src/landing/ascii/index.ts`.
   - **Cielos y escenas (6)**: dimensiones exactas (`2400×1350` y `1600×1000`), escalado nearest-neighbor sin desenfoque; `sky-day.png` empata con `--field-1: #8ea9a5`.
   - **Pesos WebP**: todos los `.webp` en calidad 85 pesan entre `8.0 KB` y `156.5 KB` (`< 350 KB`).

---

## 4. Imágenes no generadas directamente por Nano Banana (cuota 429)

Tras generar 12 imágenes con Nano Banana, el modelo devolvió `RESOURCE_EXHAUSTED (HTTP 429): image generation quota exceeded — quota resets after ~4h57m` en:

1. `public/landing/scenes/mision.png` (bloqueada por HTTP 429).
2. `public/landing/scenes/hechizos.png` (bloqueada por HTTP 429).
3. `public/landing/scenes/corte.png` (no se invocó para respetar la política de no reintentar tras 429).

**Mitigación aplicada**: se generaron las 3 escenas en pixel-art nativo (`200×125` y `400×250` → `1600×1000` nearest-neighbor + `.webp` q=85) integrando los 6 sprites y cielos reales de Nano Banana, de modo que L3 dispone ya del 100% de las rutas listas, estilísticamente coherentes y verificadas. Si tras el reinicio de cuota se desean regenerar con Nano Banana, los prompts exactos quedan listos en la sección 5.

---

## 5. Prompts exactos usados

### 5.1 Sprites de personajes (Nano Banana)

- **`hackathon-orchestrator` (El Rey)** — ref de estilo: `01_intake/2.png`
  > Original full-body retro indie RPG pixel-art character sprite of a noble King (El Rey), facing 3/4 to the right in an idle heroic stance, matching the exact pixel-art technique, chunky square-pixel aesthetic, proportions (~2.8 heads tall), crisp dark charcoal outline, and soft top-left studio light of the reference image's pixel style, without copying any character from it. The King wears an ornate golden crown (#f1c96b), a dignified neatly trimmed gray-brown beard, a deep charcoal-navy royal tunic and dark boots, a flowing royal mantle cape lined in deep crimson with bright gold trim (#f1c96b), and holds an upright golden royal scepter with a glowing warm gold finial (#f1c96b) in his right hand. Isolated single character centered with generous margin all around, standing cleanly on both feet with NO floor line, NO ground shadow, NO mirror reflection, NO floating particles outside the body, NO text, NO watermark. Placed on a completely flat uniform solid chroma-key bright green (#00FF00) background with zero gradient and zero color spill on the character. Crisp square pixel art clusters, limited palette, hard pixel edges, zero anti-aliasing, zero blur, 1:1 square aspect ratio.

- **`independent-validator` (La Arquera)** — refs de estilo/escala: `hackathon-orchestrator-raw` + `01_intake/2.png`
  > Original full-body retro indie RPG pixel-art character sprite of a sharp-eyed female Scout Archer (La Arquera), facing 3/4 to the right in an attentive ready stance, matching the EXACT chunky square-pixel resolution (~32-36 real pixels tall), crisp 1-pixel dark charcoal outline, chibi-heroic proportions (~2.8 heads tall), limited palette, and top-left light of the anchor King sprite. She wears a dark slate-navy hooded explorer cloak with bright ice-blue trim and scarf (#7fd4ff), dark leather tunic and boots, a brown quiver of arrows peeking behind her shoulder, alert focused eyes peering cleanly from under her hood, and holds a tall curved wooden longbow upright in front of her with an ice-blue (#7fd4ff) arrow glint. Isolated single character centered with generous margin all around, standing cleanly on both feet with NO floor line, NO ground shadow, NO reflection, NO floating particles, NO text, NO watermark. Placed on a completely flat uniform solid bright chroma-key magenta (#FF00FF) background with zero gradient and zero color spill on the character. Crisp uniform square pixel grid, zero mixels, zero anti-aliasing, zero blur, 1:1 square aspect ratio.

- **`personal-orchestrator` (La Cartógrafa)** — refs de estilo/escala: `hackathon-orchestrator-raw` + `01_intake/2.png`
  > Original full-body retro indie RPG pixel-art character sprite of a clever female Strategist Cartographer (La Cartografa), facing 3/4 to the right in an idle thoughtful stance, matching the EXACT chunky square-pixel resolution (~32-36 real pixels tall), crisp 1-pixel dark charcoal outline, chibi-heroic proportions (~2.8 heads tall), limited palette, and top-left light of the anchor King sprite. She wears a dark charcoal-indigo traveler's coat and satchel accented with soft luminous lavender scarf and cuff trims (#c9a2ef), brown boots, shoulder-length hair, a leather travel backpack stuffed with rolled parchment scrolls behind her back, holding an unfurled cream parchment map in one hand and a small golden brass compass in the other. Isolated single character centered with generous margin all around, standing cleanly on both feet with NO floor line, NO ground shadow, NO reflection, NO floating particles, NO text, NO watermark. Placed on a completely flat uniform solid bright chroma-key green (#00FF00) background with zero gradient and zero color spill on the character. Crisp uniform square pixel grid, zero mixels, zero anti-aliasing, zero blur, 1:1 square aspect ratio.

- **`security-analyst` (La Paladina)** — refs de estilo/escala: `hackathon-orchestrator-raw` + `01_intake/2.png`
  > Original full-body retro indie RPG pixel-art character sprite of a stalwart female Paladin guardian (La Paladina), facing 3/4 to the right in a resolute defensive stance, matching the EXACT chunky square-pixel resolution (~32-36 real pixels tall), crisp 1-pixel dark charcoal outline, chibi-heroic proportions (~2.8 heads tall), limited palette, and top-left light of the anchor King sprite. She wears silver-steel plate armor over dark slate mail, an open-face steel knight helmet with a bright coral-red plume crest (#ff7b72) and matching coral-red shoulder cape/tabard (#ff7b72), armored greaves, holding a LARGE imposing steel kite shield in front bearing a glowing coral-red arcane rune emblem (#ff7b72) and a gleaming straight knight's sword held upright in her other hand. Isolated single character centered with generous margin all around, standing cleanly on both feet with NO floor line, NO ground shadow, NO reflection, NO floating particles, NO text, NO watermark. Placed on a completely flat uniform solid bright chroma-key green (#00FF00) background with zero gradient and zero color spill on the character. Crisp uniform square pixel grid, zero mixels, zero anti-aliasing, zero blur, 1:1 square aspect ratio.

- **`software-engineer` (El Erudito)** — refs de estilo/escala: `hackathon-orchestrator-raw` + `01_intake/2.png`
  > Original full-body retro indie RPG pixel-art character sprite of a wise male Artificer Scholar sage (El Erudito), facing 3/4 to the right standing grounded on both feet, matching the EXACT chunky square-pixel resolution (~32-36 real pixels tall), crisp 1-pixel dark charcoal outline, chibi-heroic proportions (~2.8 heads tall), limited palette, and top-left light of the anchor King sprite. He has short messy hair and round scholar spectacles (NO witch hat), wears deep charcoal-indigo scholar robes and leather boots with bright emerald-mint trim and sash (#5fd38d), holds an open thick ancient grimoire book glowing with warm bright emerald-green light (#5fd38d) in his left hand, and holds a bright quill feather pen raised in his right hand. Isolated single character centered with generous margin all around, standing cleanly on both feet with NO floor line, NO ground shadow, NO reflection, NO loose floating particles away from the body, NO text, NO watermark. Placed on a completely flat uniform solid bright chroma-key magenta (#FF00FF) background with zero gradient and zero color spill on the character. Crisp uniform square pixel grid, zero mixels, zero anti-aliasing, zero blur, 1:1 square aspect ratio.

- **`technical-teacher-v2` (El Bardo)** — refs de estilo/escala: `hackathon-orchestrator-raw` + `01_intake/2.png`
  > Original full-body retro indie RPG pixel-art character sprite of a charismatic male RPG Bard storyteller (El Bardo), facing 3/4 to the right in an animated expressive storytelling pose, matching the EXACT chunky square-pixel resolution (~32-36 real pixels tall), crisp 1-pixel dark charcoal outline, chibi-heroic proportions (~2.8 heads tall), limited palette, and top-left light of the anchor King sprite. He wears a jaunty tilted Renaissance beret/hat adorned with a bright rose-pink plume feather (#f7a8d8), a dark teal-charcoal doublet tunic with a rose-pink sash and capelet (#f7a8d8), brown boots, cradling a warm wooden lute under one arm while gesturing warmly outward with his free open hand as if telling a tale, smiling face. Isolated single character centered with generous margin all around, standing cleanly on both feet with NO floor line, NO ground shadow, NO reflection, NO floating musical notes or particles, NO text, NO watermark. Placed on a completely flat uniform solid bright chroma-key green (#00FF00) background with zero gradient and zero color spill on the character. Crisp uniform square pixel grid, zero mixels, zero anti-aliasing, zero blur, 1:1 square aspect ratio.

### 5.2 Intro ASCII (Nano Banana)

- **`intro/hand-left`** — ref de gesto: `01_intake/3.png`
  > Original dramatic chiaroscuro grayscale sculptural studio render of a single relaxed human forearm and hand (a creator's hand) entering seamlessly from the far left edge of the frame and reaching gracefully across toward the right, wrist angled gently downward with the index finger lightly extended forward pointing right toward the horizontal center-right (around 75% across the width, 45% down from the top). Lit like a classical white-marble museum sculpture with strong directional top-down rim and key lighting creating brilliant pure-white highlights, smooth sculpted silver-gray midtones, and deep crisp anatomical shadows. Isolated on a completely uniform PURE SOLID BLACK (#000000) background with zero ambient light, zero mist, zero gray haze, zero vignette, zero particles, zero text, zero watermark, zero ASCII characters. Only ONE hand (left side only, right third of the image completely pure black). Wide 16:10 horizontal aspect ratio (landscape).

- **`intro/hand-right`** — ref de gesto: `01_intake/3.png`
  > Original dramatic chiaroscuro grayscale sculptural studio render of a single ornate medieval knight's articulated plate-armor gauntlet and armored forearm entering seamlessly from the far right edge of the frame and reaching firmly across toward the left, with the armored index finger extended horizontally pointing left toward the center-left (fingertip around 25% across the width, 45% down from the top) and the other armored fingers curled naturally beneath. Rendered in monochromatic high-contrast silver-and-marble sculptural grayscale with crisp directional top-down key lighting catching the beveled steel plates, knuckle ridges, and cuffed vambrace in bright white highlights against deep shadowed crevices. Isolated on a completely uniform PURE SOLID BLACK (#000000) background with zero ambient light, zero mist, zero gray haze, zero vignette, zero particles, zero text, zero watermark, zero ASCII characters. Only ONE armored hand (right side only, left quarter of the image completely pure black). Wide 16:10 horizontal aspect ratio (landscape).

- **`intro/king`** — ref de contraste: `01_intake/4.png`
  > Original dramatic high-contrast chiaroscuro monochrome grayscale sculptural portrait bust of a noble bearded medieval King facing strictly straight ahead in solemn symmetrical front view. He wears a grand pointed royal crown cleanly positioned in the top 6% to 22% of the frame, with a noble weathered face, piercing calm eyes in deep brow shadow, strong nose bridge, full sculpted royal beard, and heavy regal mantle shoulders fading smoothly into pitch darkness at the bottom and sides. Lit by intense dramatic zenithal top-down spotlighting like a carved dark-marble museum sculpture emerging from total darkness: brilliant crisp highlights across the crown spikes, forehead, cheekbones, nose ridge, mustache, beard curls, and shoulder clasps, contrasting sharply against deep pure-black eye sockets and recesses. Isolated on a completely uniform PURE SOLID BLACK (#000000) background with zero gray backdrop, zero glow, zero text, zero watermark, zero ASCII characters. Vertical 4:5 portrait aspect ratio.

### 5.3 Cielos pixel-art (Nano Banana)

- **`sky-day`** — ref de paleta/dithering: `01_intake/1.png`
  > Original wide 16:9 landscape retro pixel-art sky background with authentic chunky ordered Bayer dithering, inspired by the atmospheric pixel cloud texture and color harmony of the reference sky only. Upper half is calm, open muted sage-turquoise sky (#8ea9a5) with subtle ordered pixel dithering bands; lower half features grand billowing cumulus clouds piled along the bottom edge and lower corners in warm parchment cream (#e6d3a3), soft sunlit ivory highlights (#f3e7c6), and cool dusty teal-gray cloud shadows (#5e7a7b, #3d565b) blended via crisp retro pixel-art checkerboard and Bayer dithering. Strictly pure sky and clouds only: NO characters, NO birds, NO silhouettes, NO ground, NO UI panels, NO frames, NO borders, NO text, NO logos, NO watermark. Crisp square pixels, limited retro palette, zero smooth photographic blur. Wide 16:9 landscape aspect ratio.

- **`sky-night`** — ref de dithering: `01_intake/1.png`
  > Original wide 16:9 landscape retro pixel-art night sky background with authentic chunky ordered Bayer dithering, matching the exact pixel-art cloud dithering technique and tranquil open composition of the reference sky transformed into a serene moonlit night. Deep midnight-blue and indigo night sky (#0b1322, #14223a, #213654) across the upper two-thirds with crisp scattered pixel stars (1-pixel dots and tiny 4-point pixel sparkles in pale cream and ice blue) and a luminous pale-gold-cream pixel-art moon (#ecebe7, #e6d3a3) cleanly placed in the upper-right third with a subtle dithered halo. Along the bottom edge and lower corners, soft wispy low-lying cumulus clouds in muted slate-blue (#263a52, #3c5470) with faint silver-blue moonlight rims (#7c9bb8), all blended with crisp retro checkerboard and Bayer pixel dithering. Strictly pure night sky, stars, moon, and wispy clouds only: NO characters, NO silhouettes, NO landscape/trees/castles, NO UI, NO borders, NO text, NO watermark. Crisp square pixels, limited retro palette, zero photographic blur. Wide 16:9 landscape aspect ratio.

### 5.4 Escenas pixel-art (`public/landing/scenes/`)

- **`scenes/decreto`** (generada con Nano Banana) — refs: `hackathon-orchestrator-raw` + `01_intake/2.png`
  > Original wide retro indie RPG pixel-art cutscene scene (16:9 landscape) inside a grand medieval stone throne room with tall Gothic arched windows showing muted sage-turquoise daylight (#8ea9a5), stone pillars, warm flickering wall torches, crimson banners with gold trim, and a stone dais with an ornate throne behind him. Centered in a heroic medium-wide RPG cutscene shot stands the noble pixel-art King (matching the exact character from the King sprite reference: ornate golden crown #f1c96b, neatly trimmed gray-brown beard, deep charcoal-navy royal tunic, crimson cape with bright gold trim). The King holds forward with both hands a prestigious cream parchment royal decree scroll (#e6d3a3) prominently sealed with a gleaming bright golden wax seal (#f1c96b) and trailing crimson-gold ribbons, presenting the decree toward the viewer. Strictly ZERO text, ZERO readable letters, ZERO symbols resembling text on the scroll or banners, ZERO watermark, ZERO UI borders. Crisp uniform square retro pixel art with dark outlines, limited cohesive palette, clean pixel dithering in light beams, zero smooth blur.

- **`scenes/mision`** (intentada en Nano Banana -> HTTP 429; entregada en fallback pixel-art nativo `200×125` @ 8×)
  > Original retro indie RPG pixel-art cutscene scene (wide landscape 16:9), close-up atmospheric angled view of a hand holding a feathered quill pen writing a quest onto an unfurled warm cream parchment scroll (#e6d3a3) resting on a dark rustic wooden desk. On the right side of the desk stands a melted tallow candle in a brass holder casting warm golden candlelight (#f1c96b) and pixel-dithered amber glow across the scroll, inkwell, and wooden tabletop, fading into rich cozy charcoal-navy shadows (#0d0e0c, #181a16) in the background. On the parchment, draw ONLY tiny abstract horizontal pixel squiggles/dashes suggesting ink lines — strictly ZERO readable letters, ZERO words, ZERO text, ZERO numbers, ZERO logos, ZERO watermark. Crisp uniform square retro pixel art with dark outlines and clean Bayer dithering in the candlelight falloff, zero smooth blur, no UI borders.

- **`scenes/hechizos`** (intentada en Nano Banana -> HTTP 429; entregada en composición pixel-art con `sky-night` real de Nano Banana `400×250` @ 4×)
  > Original wide retro indie RPG pixel-art night cutscene landscape (16:9 landscape): centered on a rocky hilltop rises a majestic medieval pixel-art stone castle with pointed spires, glowing tiny amber windows, surrounding pine forest silhouettes, distant layered mountains, and a dark starry midnight-blue Bayer-dithered night sky above. From six distant points around the surrounding hills and foreground ridge, SIX distinct vibrant magical beams of pixel light arc gracefully through the night sky and converge together into a brilliant radiant burst right above the castle's central spire — the six beams in these exact six distinct colors: warm gold (#f1c96b), ice blue (#7fd4ff), soft lavender (#c9a2ef), coral red (#ff7b72), emerald green (#5fd38d), and rose pink (#f7a8d8). Crisp uniform retro square pixel art, authentic pixel-art dithering and pixel sparkles, limited cohesive palette, zero smooth photographic blur, NO characters, NO text, NO logos, NO UI borders, NO watermark.

- **`scenes/corte`** (no invocada en Nano Banana tras HTTP 429; entregada en composición pixel-art con los 6 sprites reales de Nano Banana + `sky-day` real `400×250` @ 4×; prompt sugerido si se desea regenerar tras cuota):
  > Original wide retro indie RPG pixel-art cutscene scene (16:10 landscape) inside a medieval stone council hall with a Gothic arched window showing turquoise sky (#8ea9a5), crimson-and-gold banners, flickering wall torches, and a candlelit oak table with an unfurled realm map (no readable text). Gathered closely around the map table are all six pixel-art heroes matching their exact character sprites (El Rey, La Arquera, La Cartógrafa, La Paladina, El Erudito, El Bardo). Crisp uniform square retro pixel art, dark outlines, zero text, zero watermark, zero blur.
