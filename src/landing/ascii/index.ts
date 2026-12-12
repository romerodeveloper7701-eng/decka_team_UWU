import type { AsciiImage, AsciiImageOptions, AsciiIntro, AsciiIntroOptions, AsciiStyle } from './contract'

// Ordered from no ink to the densest glyph. A resolved cell's glyph depends only on luminance.
const RAMP = " .'`^,:;Il!i~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"
const DITHER = ' .:-=+*#%@'
const SPARK = ['*', '+', '·', '-', '|', '/', '\\']
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
const hash = (x: number, y: number, seed = 17) => {
  let v = Math.imul(x + seed, 374761393) + Math.imul(y + seed * 3, 668265263)
  v = Math.imul(v ^ (v >>> 13), 1274126177)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967295
}
const luminance = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
type Cell = { l: number; a: number; r: number; g: number; b: number; dots?: number; glyph?: string }
type Raster = { cells: Cell[]; visible: number[]; cols: number; rows: number }
const rasterCache = new WeakMap<HTMLImageElement, Map<string, Raster>>()
type FigureSource = { canvas: HTMLCanvasElement; aspect: number }
const figureSourceCache = new WeakMap<HTMLImageElement, FigureSource>()
type KingLayers = { ink: HTMLCanvasElement; accent: HTMLCanvasElement; width: number; height: number }
const kingLayersCache = new WeakMap<HTMLImageElement, Map<string, KingLayers>>()

// Remove only near-black pixels connected to the image edge. Deep shadows inside
// the sculpture stay part of the figure and therefore always receive a glyph.
function getFigureSource(img: HTMLImageElement): FigureSource {
  const cached = figureSourceCache.get(img)
  if (cached) return cached
  const width = img.naturalWidth || 1, height = img.naturalHeight || 1
  const source = document.createElement('canvas'); source.width = width; source.height = height
  const sourceCtx = source.getContext('2d', { willReadFrequently: true })!
  sourceCtx.drawImage(img, 0, 0)
  const frame = sourceCtx.getImageData(0, 0, width, height), pixels = frame.data
  const visited = new Uint8Array(width * height), queue = new Int32Array(width * height)
  let head = 0, tail = 0, minX = width, minY = height, maxX = -1, maxY = -1
  const isBackground = (index: number) => {
    const p = index * 4
    return pixels[p + 3] < 12 || luminance(pixels[p], pixels[p + 1], pixels[p + 2]) < 6 / 255
  }
  const add = (index: number) => {
    if (!visited[index] && isBackground(index)) { visited[index] = 1; queue[tail++] = index }
  }
  for (let x = 0; x < width; x++) { add(x); add((height - 1) * width + x) }
  for (let y = 1; y < height - 1; y++) { add(y * width); add(y * width + width - 1) }
  while (head < tail) {
    const index = queue[head++], x = index % width, y = Math.floor(index / width)
    if (x > 0) add(index - 1); if (x + 1 < width) add(index + 1)
    if (y > 0) add(index - width); if (y + 1 < height) add(index + width)
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const index = y * width + x, p = index * 4
    if (visited[index] || pixels[p + 3] < 12) pixels[p + 3] = 0
    else { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y) }
  }
  if (maxX < minX || maxY < minY) { minX = 0; minY = 0; maxX = width - 1; maxY = height - 1 }
  const cropWidth = maxX - minX + 1, cropHeight = maxY - minY + 1
  const cropped = document.createElement('canvas'); cropped.width = cropWidth; cropped.height = cropHeight
  const cropCtx = cropped.getContext('2d')!
  cropCtx.putImageData(frame, -minX, -minY)
  const result = { canvas: cropped, aspect: cropWidth / cropHeight }
  figureSourceCache.set(img, result)
  return result
}

function rasterize(img: HTMLImageElement, cols: number, rows: number, style: AsciiStyle = 'ramp', stepX = 1, stepY = 1): Raster {
  const subW = style === 'braille' ? 2 : 1, subH = style === 'braille' ? 4 : 1
  const key = `${cols}x${rows}:${style}:${stepX.toFixed(2)}x${stepY.toFixed(2)}`
  let cache = rasterCache.get(img)
  const hit = cache?.get(key)
  if (hit) return hit
  const pixelW = cols * subW, pixelH = rows * subH
  const off = document.createElement('canvas'); off.width = pixelW; off.height = pixelH
  const ctx = off.getContext('2d', { willReadFrequently: true })!
  const source = getFigureSource(img)
  const targetAspect = cols * stepX / Math.max(1, rows * stepY)
  const sw = source.aspect > targetAspect ? source.canvas.height * targetAspect : source.canvas.width
  const sh = source.aspect > targetAspect ? source.canvas.height : source.canvas.width / targetAspect
  ctx.drawImage(source.canvas, (source.canvas.width - sw) / 2, (source.canvas.height - sh) / 2, sw, sh, 0, 0, pixelW, pixelH)
  const data = ctx.getImageData(0, 0, pixelW, pixelH).data
  const dots = [0, 1, 2, 6, 3, 4, 5, 7]
  const samples: { raw: number; alpha: number; r: number; g: number; b: number; bits: number }[] = []
  const foreground: number[] = []
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let sum = 0, alphaSum = 0, red = 0, green = 0, blue = 0, count = 0, bits = 0
    for (let sy = 0; sy < subH; sy++) for (let sx = 0; sx < subW; sx++) {
      const i = ((y * subH + sy) * pixelW + x * subW + sx) * 4
      const a = data[i + 3] / 255, raw = luminance(data[i], data[i + 1], data[i + 2])
      sum += raw * a; alphaSum += a; red += data[i] * a; green += data[i + 1] * a; blue += data[i + 2] * a; count++
      if (style === 'braille' && raw > 0.34 && a > 0.08) bits |= 1 << dots[sy * 2 + sx]
    }
    const alpha = alphaSum / count, raw = alphaSum ? sum / alphaSum : 0
    if (alpha > 0.01) foreground.push(raw)
    samples.push({ raw, alpha, r: alphaSum ? red / alphaSum : 0, g: alphaSum ? green / alphaSum : 0, b: alphaSum ? blue / alphaSum : 0, bits })
  }
  // Contrast is estimated from the foreground only, so pure black remains empty.
  foreground.sort((a, b) => a - b)
  const lo = foreground[Math.floor((foreground.length - 1) * 0.01)] ?? 0
  const hi = foreground[Math.floor((foreground.length - 1) * 0.99)] ?? 1
  const span = Math.max(0.08, hi - lo)
  const normalizedSamples = samples.map(s => s.alpha > 0.01 ? clamp((s.raw - lo) / span) : 0)
  const cells = samples.map((s, index) => {
    const x = index % cols, y = Math.floor(index / cols)
    if (s.alpha <= 0.01) return { l: 0, a: 0, r: s.r, g: s.g, b: s.b, ...(style === 'braille' ? { dots: s.bits } : {}), glyph: '' }
    // Soft local unsharp mask restores eye, beard and mantle detail after downsampling.
    let neighborhood = 0, neighbors = 0
    for (let ny = Math.max(0, y - 1); ny <= Math.min(rows - 1, y + 1); ny++) for (let nx = Math.max(0, x - 1); nx <= Math.min(cols - 1, x + 1); nx++) {
      const sample = normalizedSamples[ny * cols + nx]
      if (samples[ny * cols + nx].alpha > 0.01) { neighborhood += sample; neighbors++ }
    }
    const local = normalizedSamples[index] + (neighbors ? (normalizedSamples[index] - neighborhood / neighbors) * 0.30 : 0)
    // Every figure cell remains visible; the faintest shadows use the lightest ink glyph.
    const l = 0.10 + 0.90 * clamp(Math.pow(local, 0.82))
    const cell = { l, a: s.alpha, r: s.r, g: s.g, b: s.b, ...(style === 'braille' ? { dots: s.bits } : {}) }
    return { ...cell, glyph: glyphFor(style, l, x, y, cell) }
  })
  const visible = cells.flatMap((cell, index) => cell.a > 0.01 ? [index] : [])
  const result = { cells, visible, cols, rows }
  if (!cache) { cache = new Map(); rasterCache.set(img, cache) }
  cache.set(key, result)
  return result
}

function fallbackRaster(cols: number, rows: number): Raster {
  return { cols, rows, visible: [], cells: Array.from({ length: cols * rows }, () => ({ l: 0, a: 0, r: 235, g: 232, b: 220 })) }
}
function glyphFor(style: AsciiStyle, l: number, x: number, y: number, cell?: Cell): string {
  if (l <= 0.025) return ''
  if (style === 'braille') return String.fromCharCode(0x2800 + (cell?.dots ?? 0))
  if (style === 'blocks') return l > 0.72 ? '█' : l > 0.42 ? '▀' : '▄'
  if (style === 'dither') {
    const level = Math.floor(clamp(l + ((bayer[y & 3][x & 3] + 0.5) / 16 - 0.5) * 0.12) * (DITHER.length - 1))
    return DITHER[level] ?? RAMP[1]!
  }
  return RAMP[Math.min(RAMP.length - 1, Math.floor(clamp(l) * (RAMP.length - 1)))] ?? RAMP[1]!
}
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image(); image.decoding = 'async'; image.onload = () => resolve(image); image.onerror = () => reject(new Error(`Could not load ${src}`)); image.src = src
    if (image.complete && image.naturalWidth) resolve(image)
  })
}
function setupCanvas(canvas: HTMLCanvasElement, palette: AsciiIntroOptions['palette']) {
  const ctx = canvas.getContext('2d', { alpha: true })!
  let w = 1, h = 1, dpr = 1
  const resize = () => {
    const rect = canvas.getBoundingClientRect(); w = Math.max(1, rect.width); h = Math.max(1, rect.height)
    dpr = Math.min(2, window.devicePixelRatio || 1)
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr)
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = palette.background; ctx.fillRect(0, 0, w, h)
  }
  return { ctx, resize, dims: () => [w, h, dpr] as const }
}
function fontMetrics(ctx: CanvasRenderingContext2D, width: number) {
  const small = width < 600
  const fontPx = small ? 8 : 9
  const requestedPitch = small ? 5 : 6
  ctx.font = `${fontPx}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
  return { fontPx, pitchX: Math.max(ctx.measureText('M').width, requestedPitch), pitchY: fontPx + (small ? 1 : 1.5) }
}
function smooth(t: number) { const x = clamp(t); return x * x * (3 - 2 * x) }

function getKingLayers(img: HTMLImageElement, raster: Raster, style: AsciiStyle, fontPx: number, pitchX: number, pitchY: number, ink: string, accent: string): KingLayers {
  let cache = kingLayersCache.get(img)
  if (!cache) { cache = new Map(); kingLayersCache.set(img, cache) }
  const key = `${raster.cols}x${raster.rows}:${style}:${fontPx}:${pitchX.toFixed(2)}:${pitchY.toFixed(2)}:${ink}:${accent}`
  const hit = cache.get(key)
  if (hit) return hit
  const width = Math.ceil(raster.cols * pitchX), height = Math.ceil(raster.rows * pitchY)
  const inkCanvas = document.createElement('canvas'), accentCanvas = document.createElement('canvas')
  inkCanvas.width = accentCanvas.width = width; inkCanvas.height = accentCanvas.height = height
  const inkCtx = inkCanvas.getContext('2d')!, accentCtx = accentCanvas.getContext('2d')!
  for (const ctx of [inkCtx, accentCtx]) { ctx.font = `${fontPx}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`; ctx.textBaseline = 'top'; ctx.textAlign = 'left' }
  for (const index of raster.visible) {
    const x = index % raster.cols, y = Math.floor(index / raster.cols), cell = raster.cells[index]
    const glyph = cell.glyph || glyphFor(style, cell.l, x, y, cell) || RAMP[1]!
    const alpha = 0.35 + cell.l * 0.65
    inkCtx.globalAlpha = alpha; inkCtx.fillStyle = ink
    inkCtx.fillText(glyph, x * pitchX, y * pitchY)
    if (y < raster.rows * 0.2 && cell.l > 0.76) {
      accentCtx.globalAlpha = alpha; accentCtx.fillStyle = accent
      accentCtx.fillText(glyph, x * pitchX, y * pitchY)
    }
  }
  const layers = { ink: inkCanvas, accent: accentCanvas, width, height }
  cache.set(key, layers)
  return layers
}

export function createAsciiIntro(opts: AsciiIntroOptions): AsciiIntro {
  const style = opts.style ?? 'ramp', canvas = opts.canvas
  const { ctx, resize: doResize, dims } = setupCanvas(canvas, opts.palette)
  let progress = opts.reducedMotion ? 1 : 0, destroyed = false, raf = 0
  let images: (HTMLImageElement | null)[] = [null, null, null]
  let fallbackWarned = false
  const warn = () => { if (!fallbackWarned) { fallbackWarned = true; console.warn('[ascii] Intro image unavailable; using empty fallback.') } }
  let ro: ResizeObserver | undefined
  const draw = () => {
    raf = 0; if (destroyed) return
    const [w, h] = dims(), { fontPx, pitchX, pitchY } = fontMetrics(ctx, w)
    const t = clamp(progress), touch = smooth(t / 0.42), disperse = smooth((t - 0.52) / 0.20)
    ctx.fillStyle = opts.palette.background; ctx.fillRect(0, 0, w, h)
    ctx.font = `${fontPx}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`; ctx.textBaseline = 'top'; ctx.textAlign = 'left'
    const [left, right, king] = images
    // Preserve the cropped aspect ratios and meet at the fingertips.
    const handCols = Math.max(1, Math.floor(w * 0.57 / pitchX))
    const handWidth = handCols * pitchX
    const handRaster = (img: HTMLImageElement | null) => {
      if (!img) return fallbackRaster(1, 1)
      const rows = Math.max(1, Math.round(handWidth / getFigureSource(img).aspect / pitchY))
      return rasterize(img, handCols, rows, style, pitchX, pitchY)
    }
    const gap = w * 0.055 * (1 - touch)
    const kingAspect = king ? getFigureSource(king).aspect : 0.72
    const kingHeight = h * 0.90, kingWidth = Math.min(w * 0.92, kingHeight * kingAspect)
    const kingCols = Math.max(1, Math.floor(kingWidth / pitchX)), kingRows = Math.max(1, Math.floor(kingHeight / pitchY))
    const kingW = kingCols * pitchX, kingH = kingRows * pitchY
    const kingX = (w - kingW) / 2, kingY = (h - kingH) / 2
    const hrasL = handRaster(left), hrasR = handRaster(right)
    const kras = king ? rasterize(king, kingCols, kingRows, style, pitchX, pitchY) : fallbackRaster(kingCols, kingRows)
    const kingCells = kras.visible
    const kingReveal = disperse
    const revealKing = () => {
      if (kingReveal > 0.999 && king) {
        const layers = getKingLayers(king, kras, style, fontPx, pitchX, pitchY, opts.palette.ink, opts.palette.accent)
        ctx.globalAlpha = 1; ctx.drawImage(layers.ink, kingX, kingY, kingW, kingH)
        if (t > 0.94) ctx.drawImage(layers.accent, kingX, kingY, kingW, kingH)
        return
      }
      for (const index of kras.visible) {
        const x = index % kras.cols, y = Math.floor(index / kras.cols), c = kras.cells[index]
        if (hash(index, 0, 83) > kingReveal) continue
        const glow = t > 0.94 && y < kras.rows * 0.2 && c.l > 0.76
        ctx.globalAlpha = 0.35 + c.l * 0.65
        ctx.fillStyle = glow ? opts.palette.accent : opts.palette.ink
        ctx.fillText(c.glyph || glyphFor(style, c.l, x, y, c) || RAMP[1]!, kingX + x * pitchX, kingY + y * pitchY)
      }
      ctx.globalAlpha = 1
    }
    const drawHand = (r: Raster, startX: number, tipY: number, seed: number) => {
      const handY = h / 2 - r.rows * pitchY * tipY
      ctx.globalAlpha = 1; ctx.fillStyle = opts.palette.ink
      for (const i of r.visible) {
        const x = i % r.cols, y = Math.floor(i / r.cols), c = r.cells[i]
        const sx = startX + x * pitchX, sy = handY + y * pitchY
        if (disperse > 0) {
          if (!kingCells.length) continue
          const targetIndex = kingCells[Math.floor(hash(i, seed, 337) * kingCells.length)]
          const tx = kingX + (targetIndex % kras.cols) * pitchX, ty = kingY + Math.floor(targetIndex / kras.cols) * pitchY
          const px = sx + (tx - sx) * disperse, py = sy + (ty - sy) * disperse
          ctx.globalAlpha = 0.35 + c.l * 0.65
          ctx.fillStyle = opts.palette.ink
          ctx.fillText(c.glyph || glyphFor(style, c.l, x, y, c) || RAMP[1]!, px, py)
          continue
        }
        const px = sx
        const contact = Math.hypot(px + pitchX / 2 - w / 2, sy + pitchY / 2 - h * 0.5)
        const sparkPulse = clamp(1 - Math.abs(t - 0.49) / 0.07)
        const glow = Math.max(0, 1 - contact / Math.max(28, Math.min(w, h) * 0.22)) * sparkPulse
        const lit = clamp(c.l + glow * 0.72)
        ctx.globalAlpha = 0.35 + c.l * 0.65
        if (glow > 0.12) ctx.fillStyle = opts.palette.accent
        else ctx.fillStyle = opts.palette.ink
        ctx.fillText((glow > 0 ? glyphFor(style, lit, x, y, c) : (c.glyph || glyphFor(style, lit, x, y, c))) || RAMP[1]!, px, sy)
      }
      ctx.globalAlpha = 1
    }
    if (t < 0.72) {
      drawHand(hrasL, w / 2 - gap - handWidth, 0.55, 31)
      drawHand(hrasR, w / 2 + gap, 0.49, 47)
    }
    if (disperse > 0) revealKing()
    if (gap > 10 && left && right) {
      const size = Math.min(gap * 0.55, 32)
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.fillStyle = ctx.shadowColor = opts.palette.accent
      ctx.shadowBlur = size
      ctx.beginPath()
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, radius = size * (i % 2 ? 0.24 : 1)
        ctx.lineTo(Math.cos(a) * radius * 0.7, Math.sin(a) * radius)
      }
      ctx.fill()
      ctx.restore()
    }
    // Radial ASCII burst, strongest just after contact, then gone before the hands disperse.
    const pulse = clamp(1 - Math.abs(t - 0.49) / 0.07)
    if (pulse > 0) {
      const cx = w * 0.5, cy = h * 0.5, reach = Math.min(w, h) * (0.08 + pulse * 0.2)
      const spokes = 20
      for (let ray = 0; ray < spokes; ray++) {
        const angle = ray / spokes * Math.PI * 2
        for (let step = 1; step <= 5; step++) {
          const dist = reach * step / 5, x = Math.round((cx + Math.cos(angle) * dist) / pitchX), y = Math.round((cy + Math.sin(angle) * dist) / pitchY)
          ctx.globalAlpha = pulse * (1 - step / 7) * 0.9; ctx.fillStyle = opts.palette.accent
          ctx.fillText(SPARK[(ray + step) % SPARK.length], x * pitchX, y * pitchY)
        }
      }
      ctx.globalAlpha = 1
    }
  }
  const requestDraw = () => { if (!destroyed && !raf) raf = requestAnimationFrame(draw) }
  doResize(); ro = new ResizeObserver(() => { doResize(); requestDraw() }); ro.observe(canvas)
  const sources = opts.reducedMotion ? [opts.images.king] : [opts.images.handLeft, opts.images.handRight, opts.images.king]
  const ready = Promise.all(sources.map(loadImage)).then(loaded => { images = opts.reducedMotion ? [null, null, loaded[0]] : loaded; requestDraw() })
    .catch(() => { warn(); images = [null, null, null]; requestDraw() })
    .then(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())))
  if (opts.reducedMotion) requestDraw()
  return { ready, setProgress(p) { const next = opts.reducedMotion ? 1 : clamp(p); if (next !== progress) { progress = next; requestDraw() } }, resize() { doResize(); requestDraw() }, destroy() { destroyed = true; ro?.disconnect(); if (raf) cancelAnimationFrame(raf) } }
}

export function createAsciiImage(opts: AsciiImageOptions): AsciiImage {
  const { canvas } = opts, style = opts.style ?? 'ramp', colsRequested = opts.cols ?? 64
  // Keep the drawing surface exactly inside its parent; the bitmap itself is letterboxed with contain.
  canvas.style.width = '100%'; canvas.style.height = '100%'; canvas.style.maxWidth = '100%'; canvas.style.maxHeight = '100%'; canvas.style.display = 'block'; canvas.style.boxSizing = 'border-box'
  const { ctx, resize: resizeCanvas, dims } = setupCanvas(canvas, opts.palette)
  let img: HTMLImageElement | null = null, reveal = 1, pointer: { x: number; y: number } | null = null, pointerAt = 0, raf = 0, destroyed = false, pointerTimer = 0, warned = false
  let ro: ResizeObserver | undefined
  const warn = () => { if (!warned) { warned = true; console.warn(`[ascii] Image unavailable (${opts.src}); using empty fallback.`) } }
  const draw = () => {
    raf = 0; if (destroyed) return
    const [w, h] = dims(), { fontPx, pitchX, pitchY } = fontMetrics(ctx, w)
    ctx.fillStyle = opts.palette.background; ctx.fillRect(0, 0, w, h)
    ctx.font = `${fontPx}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`; ctx.textBaseline = 'top'; ctx.textAlign = 'left'
    const maxCols = Math.max(4, Math.min(colsRequested, Math.floor(w / pitchX)))
    const aspect = img ? img.naturalWidth / Math.max(1, img.naturalHeight) : 1
    const maxRows = Math.max(4, Math.floor(h / pitchY))
    const fitCols = Math.min(maxCols, Math.floor(maxRows * pitchY * aspect / pitchX))
    const cols = Math.max(4, fitCols), rows = Math.max(4, Math.min(maxRows, Math.floor(cols * pitchX / (aspect * pitchY))))
    const drawW = cols * pitchX, drawH = rows * pitchY, ox = (w - drawW) / 2, oy = (h - drawH) / 2
    const r = img ? rasterize(img, cols, rows, style, pitchX, pitchY) : fallbackRaster(cols, rows)
    for (const i of r.visible) {
      const x = i % cols, y = Math.floor(i / cols), c = r.cells[i]
      const n = hash(x, y, 127)
      const amount = clamp(reveal * 1.22 - n * (1 - reveal) * 0.8)
      let lum = c.l * amount, color = opts.palette.ink
      if (pointer) {
        const dist = Math.hypot(ox + (x + 0.5) * pitchX - pointer.x, oy + (y + 0.5) * pitchY - pointer.y)
        const influence = clamp(1 - dist / 60) * 0.65 * clamp(1 - (performance.now() - pointerAt) / 900)
        if (influence > 0) { lum = clamp(lum + influence); if (influence > 0.15) color = opts.palette.accent }
      }
      const glyph = pointer ? glyphFor(style, lum, x, y, c) : (c.glyph || glyphFor(style, lum, x, y, c)); if (!glyph) continue
      ctx.globalAlpha = (0.5 + lum * 0.5) * amount
      ctx.fillStyle = opts.sourceColor ? `rgb(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)})` : color
      ctx.fillText(glyph, ox + x * pitchX, oy + y * pitchY)
    }
    ctx.globalAlpha = 1
  }
  const requestDraw = () => { if (!destroyed && !raf) raf = requestAnimationFrame(draw) }
  resizeCanvas(); ro = new ResizeObserver(() => { resizeCanvas(); requestDraw() }); ro.observe(canvas)
  const ready = loadImage(opts.src).then(image => { img = image; requestDraw() }).catch(() => { warn(); requestDraw() }).then(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())))
  return {
    ready,
    setReveal(p) { const next = clamp(p); if (next !== reveal) { reveal = next; requestDraw() } },
    setPointer(pt) {
      pointer = pt
      if (pointerTimer) clearTimeout(pointerTimer)
      if (pt) {
        pointerAt = performance.now()
        const fade = () => { if (destroyed || !pointer) return; if (performance.now() - pointerAt >= 900) { pointer = null; pointerTimer = 0; requestDraw(); return }; requestDraw(); pointerTimer = window.setTimeout(fade, 35) }
        pointerTimer = window.setTimeout(fade, 35)
      }
      requestDraw()
    },
    destroy() { destroyed = true; ro?.disconnect(); if (pointerTimer) clearTimeout(pointerTimer); if (raf) cancelAnimationFrame(raf) },
  }
}
