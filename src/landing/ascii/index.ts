import type { AsciiImage, AsciiImageOptions, AsciiIntro, AsciiIntroOptions, AsciiStyle } from './contract'

const RAMP = " .'`^,:;Il!i~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"
const DITHER = ' .:-=+*#%@'
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
const hash = (x: number, y: number, seed = 17) => {
  let v = Math.imul(x + seed, 374761393) + Math.imul(y + seed * 3, 668265263)
  v = Math.imul(v ^ (v >>> 13), 1274126177)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967295
}
const luminance = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
type Cell = { l: number; a: number; r: number; g: number; b: number; dots?: number }
type Raster = { cells: Cell[]; cols: number; rows: number }
const rasterCache = new WeakMap<HTMLImageElement, Map<string, Raster>>()

function rasterize(img: HTMLImageElement, cols: number, rows: number, style: AsciiStyle = 'ramp'): Raster {
  const subW = style === 'braille' ? 2 : 1, subH = style === 'braille' ? 4 : 1
  const key = `${cols}x${rows}:${style}`
  let cache = rasterCache.get(img)
  const hit = cache?.get(key)
  if (hit) return hit
  const off = document.createElement('canvas'); off.width = cols * subW; off.height = rows * subH
  const ctx = off.getContext('2d', { willReadFrequently: true })!
  ctx.clearRect(0, 0, cols * subW, rows * subH)
  const iw = img.naturalWidth || cols, ih = img.naturalHeight || rows
  const pixelW = cols * subW, pixelH = rows * subH
  const scale = Math.max(pixelW / iw, pixelH / ih), sw = pixelW / scale, sh = pixelH / scale
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, pixelW, pixelH)
  const data = ctx.getImageData(0, 0, pixelW, pixelH).data
  const cells: Cell[] = []
  const dots = [0, 1, 2, 6, 3, 4, 5, 7]
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let sum = 0, alphaSum = 0, red = 0, green = 0, blue = 0, count = 0, bits = 0
    for (let sy = 0; sy < subH; sy++) for (let sx = 0; sx < subW; sx++) {
      const i = ((y * subH + sy) * pixelW + x * subW + sx) * 4, a = data[i + 3] / 255
      const raw = luminance(data[i], data[i + 1], data[i + 2])
      const light = a < 0.08 ? 0 : clamp(Math.pow(clamp((raw - 0.12) / 0.78), 0.82) * a)
      sum += light; alphaSum += a; red += data[i] * a; green += data[i + 1] * a; blue += data[i + 2] * a; count++
      if (style === 'braille' && light > 0.34) bits |= 1 << dots[sy * 2 + sx]
    }
    const a = alphaSum / count, l = sum / count
    cells.push({ l, a, r: a ? red / alphaSum : 0, g: a ? green / alphaSum : 0, b: a ? blue / alphaSum : 0, ...(style === 'braille' ? { dots: bits } : {}) })
  }
  const result = { cells, cols, rows }
  if (!cache) { cache = new Map(); rasterCache.set(img, cache) }
  cache.set(key, result)
  return result
}
function fallbackRaster(cols: number, rows: number, seed: number): Raster {
  const cells: Cell[] = []
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const nx = (x / cols - 0.5) * 2, ny = (y / rows - 0.5) * 2
    const form = Math.max(0, 1 - nx * nx * 0.7 - ny * ny) * (0.35 + hash(x, y, seed) * 0.65)
    const l = form > 0.25 ? form : 0
    cells.push({ l, a: 1, r: 230, g: 229, b: 220 })
  }
  return { cells, cols, rows }
}
function glyphFor(style: AsciiStyle, l: number, x: number, y: number, cell?: Cell): string {
  if (l <= 0.015) return ''
  if (style === 'braille') {
    let bits = cell?.dots
    if (bits === undefined) {
      bits = 0; const map = [0, 1, 2, 6, 3, 4, 5, 7]
      for (let i = 0; i < Math.max(1, Math.round(l * 8)); i++) bits |= 1 << map[i]
    }
    return String.fromCharCode(0x2800 + bits)
  }
  if (style === 'blocks') return l > 0.72 ? '█' : l > 0.42 ? '▀' : '▄'
  if (style === 'dither') {
    const threshold = (bayer[y & 3][x & 3] + 0.5) / 16
    const level = Math.floor(clamp(l + (threshold - 0.5) * 0.14) * (DITHER.length - 1))
    return DITHER[level]
  }
  return RAMP[Math.min(RAMP.length - 1, Math.floor(clamp(l) * RAMP.length))]
}
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image(); image.decoding = 'async'; image.onload = () => resolve(image); image.onerror = () => reject(new Error(`Could not load ${src}`)); image.src = src
    if (image.complete && image.naturalWidth) resolve(image)
  })
}
function setupCanvas(canvas: HTMLCanvasElement, palette: AsciiIntroOptions['palette']): { ctx: CanvasRenderingContext2D; resize: () => void; dims: () => [number, number, number] } {
  const ctx = canvas.getContext('2d', { alpha: false })!
  let w = 1, h = 1, dpr = 1
  const resize = () => {
    const rect = canvas.getBoundingClientRect(); w = Math.max(1, rect.width); h = Math.max(1, rect.height)
    dpr = Math.min(2, window.devicePixelRatio || 1)
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr)
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = palette.background; ctx.fillRect(0, 0, w, h)
  }
  return { ctx, resize, dims: () => [w, h, dpr] }
}
function fitCellSize(ctx: CanvasRenderingContext2D, style: AsciiStyle): number {
  ctx.font = '8px monospace'
  return style === 'braille' ? 8 : Math.max(7, Math.min(9, ctx.measureText('M').width + 1))
}

export function createAsciiIntro(opts: AsciiIntroOptions): AsciiIntro {
  const style = opts.style ?? 'ramp', canvas = opts.canvas
  const { ctx, resize: doResize, dims } = setupCanvas(canvas, opts.palette)
  let progress = opts.reducedMotion ? 1 : 0, destroyed = false, raf = 0, images: (HTMLImageElement | null)[] = [null, null, null]
  let fallbackWarned = false
  const warn = () => { if (!fallbackWarned) { fallbackWarned = true; console.warn('[ascii] Intro image unavailable; using generated ASCII fallback.') } }
  let ro: ResizeObserver | undefined
  const draw = () => {
    raf = 0; if (destroyed) return
    const [w, h] = dims(), cell = fitCellSize(ctx, style), cols = Math.ceil(w / cell), rows = Math.ceil(h / cell)
    ctx.fillStyle = opts.palette.background; ctx.fillRect(0, 0, w, h); ctx.font = `${cell}px monospace`; ctx.textBaseline = 'top'; ctx.textAlign = 'left'
    const handW = Math.max(12, Math.round(cols * 0.31)), handH = Math.max(12, Math.round(rows * 0.38))
    const kingW = Math.max(12, Math.round(cols * 0.34)), kingH = Math.max(12, Math.round(rows * 0.56))
    const [left, right, king] = images
    const lras = left ? rasterize(left, handW, handH, style) : fallbackRaster(handW, handH, 23)
    const rras = right ? rasterize(right, handW, handH, style) : fallbackRaster(handW, handH, 71)
    const kras = king ? rasterize(king, kingW, kingH, style) : fallbackRaster(kingW, kingH, 119)
    const t = clamp(progress)
    const drawRaster = (r: Raster, ox: number, oy: number, sx: number, sy: number, alpha = 1, seed = 3, spark = false) => {
      for (let y = 0; y < r.rows; y++) for (let x = 0; x < r.cols; x++) {
        const c = r.cells[y * r.cols + x]; if (!c.l) continue
        const px = ox + x * cell * sx, py = oy + y * cell * sy
        const noise = hash(x, y, seed)
        const settle = clamp(t / 0.42)
        const reveal = clamp(alpha * (0.15 + settle * 0.85) * (noise < 0.25 + settle * 0.75 ? 1 : 0))
        if (reveal <= 0.08) continue
        let lum = (c.l * (0.25 + settle * 0.75) + noise * (1 - settle) * 0.35) * reveal
        if (spark) {
          const d = Math.hypot(px + cell / 2 - w / 2, py + cell / 2 - h * 0.47) / Math.max(1, Math.min(w, h) * 0.34)
          lum = clamp(lum + Math.max(0, 1 - d * 3) * Math.max(0, 1 - Math.abs(t - 0.47) / 0.06) * 0.8)
        }
        const glyph = glyphFor(style, lum, x, y, c); if (!glyph) continue
        const color = opts.palette.ink
        ctx.globalAlpha = clamp(reveal); ctx.fillStyle = spark && lum > 0.92 ? opts.palette.accent : color
        ctx.fillText(glyph, px, py)
      }
      ctx.globalAlpha = 1
    }
    // Hands converge from both sides, then their cells travel toward the King's silhouette.
    const approach = clamp(t / 0.42), dissolve = clamp((t - 0.52) / 0.2)
    const handY = h * 0.32, scale = 0.88 + approach * 0.12
    let lx = w * (0.08 + approach * 0.22), rx = w * (0.92 - approach * 0.22) - handW * cell * scale
    let ly = handY, ry = handY
    if (dissolve > 0) {
      // Deterministic particle displacement; converge into the center bust.
      const targetX = w / 2 - kingW * cell / 2, targetY = h * 0.19
      drawRaster(lras, lx + (targetX - lx) * dissolve, ly + (targetY - ly) * dissolve, scale, scale, 1 - dissolve, 31, t > 0.42 && t < 0.52)
      drawRaster(rras, rx + (targetX - rx) * dissolve, ry + (targetY - ry) * dissolve, scale, scale, 1 - dissolve, 47, t > 0.42 && t < 0.52)
      // A fine stream of sampled character particles bridges to the crown/bust.
      if (dissolve < 1) {
        for (let i = 0; i < 180; i++) {
          const px0 = w * (0.2 + hash(i, 2, 9) * 0.6), py0 = h * (0.36 + hash(i, 4, 13) * 0.31)
          const tx = targetX + hash(i, 6, 19) * kingW * cell, ty = targetY + hash(i, 8, 29) * kingH * cell
          const q = dissolve, g = DITHER[Math.floor(hash(i, 5, 43) * DITHER.length)]
          ctx.globalAlpha = 0.75 * Math.sin(Math.PI * q); ctx.fillStyle = opts.palette.ink
          ctx.fillText(g, px0 + (tx - px0) * q, py0 + (ty - py0) * q)
        }
        ctx.globalAlpha = 1
      }
    } else {
      const spark = t >= 0.42 && t <= 0.52
      drawRaster(lras, lx, ly, scale, scale, 1, 31, spark); drawRaster(rras, rx, ry, scale, scale, 1, 47, spark)
      if (spark) { ctx.fillStyle = opts.palette.accent; ctx.globalAlpha = (1 - Math.abs(t - 0.47) / 0.05); ctx.fillText('✦', w / 2 - cell * 0.5, h * 0.47); ctx.globalAlpha = 1 }
    }
    const kingReveal = clamp((t - 0.62) / 0.38)
    if (kingReveal > 0) {
      const kx = w / 2 - kingW * cell / 2, ky = h * 0.18
      for (let y = 0; y < kras.rows; y++) for (let x = 0; x < kras.cols; x++) {
        const c = kras.cells[y * kras.cols + x]; if (!c.l || hash(x, y, 83) > kingReveal) continue
        const crown = y < kras.rows * 0.22 && t > 0.94
        ctx.globalAlpha = Math.min(1, c.l * 1.5); ctx.fillStyle = crown ? opts.palette.accent : opts.palette.ink
        ctx.fillText(glyphFor(style, c.l, x, y, c), kx + x * cell, ky + y * cell)
      }
      ctx.globalAlpha = 1
    }
  }
  const requestDraw = () => { if (!destroyed && !raf) raf = requestAnimationFrame(draw) }
  doResize(); ro = new ResizeObserver(() => { doResize(); requestDraw() }); ro.observe(canvas)
  const ready = Promise.all(opts.reducedMotion ? [loadImage(opts.images.king)] : [loadImage(opts.images.handLeft), loadImage(opts.images.handRight), loadImage(opts.images.king)])
    .then(loaded => { images = opts.reducedMotion ? [null, null, loaded[0]] : loaded; requestDraw() })
    .catch(() => { warn(); images = [null, null, null]; requestDraw() })
    .then(() => new Promise<void>(resolve => requestAnimationFrame(() => { draw(); resolve() })))
  if (opts.reducedMotion) requestDraw()
  return { ready, setProgress(p) { const next = opts.reducedMotion ? 1 : clamp(p); if (next !== progress) { progress = next; requestDraw() } }, resize() { doResize(); requestDraw() }, destroy() { destroyed = true; ro?.disconnect(); if (raf) cancelAnimationFrame(raf) } }
}

export function createAsciiImage(opts: AsciiImageOptions): AsciiImage {
  const { canvas } = opts, style = opts.style ?? 'ramp', colsRequested = opts.cols ?? 64
  const { ctx, resize: resizeCanvas, dims } = setupCanvas(canvas, opts.palette)
  let img: HTMLImageElement | null = null, reveal = 1, pointer: { x: number; y: number } | null = null, pointerAt = 0, raf = 0, destroyed = false, pointerTimer = 0, warned = false
  let ro: ResizeObserver | undefined
  const warn = () => { if (!warned) { warned = true; console.warn(`[ascii] Image unavailable (${opts.src}); using generated ASCII fallback.`) } }
  const draw = () => {
    raf = 0; if (destroyed) return
    const [w, h] = dims(), cell = fitCellSize(ctx, style), aspect = w / Math.max(1, h)
    const cols = Math.max(4, Math.min(colsRequested, Math.floor(w / cell))), rows = Math.max(4, Math.round(cols / aspect * 0.52))
    const r = img ? rasterize(img, cols, rows, style) : fallbackRaster(cols, rows, 109)
    ctx.fillStyle = opts.palette.background; ctx.fillRect(0, 0, w, h); ctx.font = `${cell}px monospace`; ctx.textBaseline = 'top'
    const cw = w / cols, ch = h / rows, ox = (w - cols * cw) / 2, oy = (h - rows * ch) / 2
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const c = r.cells[y * cols + x]; if (!c.l) continue
      const n = hash(x, y, 127)
      let amount = clamp(reveal * 1.22 - n * (1 - reveal) * 0.8)
      let lum = c.l * amount, color = opts.palette.ink
      if (pointer) {
        const dist = Math.hypot(ox + (x + 0.5) * cw - pointer.x, oy + (y + 0.5) * ch - pointer.y)
        const influence = clamp(1 - dist / 60) * 0.65 * clamp(1 - (performance.now() - pointerAt) / 900)
        if (influence > 0) { lum = clamp(lum + influence); amount = clamp(amount + influence); if (influence > 0.15) color = opts.palette.accent }
      }
      const glyph = glyphFor(style, lum, x, y, c); if (!glyph) continue
      ctx.globalAlpha = amount
      if (opts.sourceColor) color = `rgb(${c.r},${c.g},${c.b})`
      ctx.fillStyle = color
      if (style === 'blocks' && opts.sourceColor) { ctx.fillText(glyph, x * cw, y * ch) } else ctx.fillText(glyph, x * cw, y * ch)
    }
    ctx.globalAlpha = 1
  }
  const requestDraw = () => { if (!destroyed && !raf) raf = requestAnimationFrame(draw) }
  resizeCanvas(); ro = new ResizeObserver(() => { resizeCanvas(); requestDraw() }); ro.observe(canvas)
  const ready = loadImage(opts.src).then(image => { img = image; requestDraw() }).catch(() => { warn(); requestDraw() }).then(() => new Promise<void>(resolve => requestAnimationFrame(() => { draw(); resolve() })))
  return {
    ready,
    setReveal(p) { const next = clamp(p); if (next !== reveal) { reveal = next; requestDraw() } },
    setPointer(pt) {
      pointer = pt
      if (pointerTimer) clearTimeout(pointerTimer)
      if (pt) {
        pointerAt = performance.now()
        const fade = () => {
          if (destroyed || !pointer) return
          if (performance.now() - pointerAt >= 900) { pointer = null; pointerTimer = 0; requestDraw(); return }
          requestDraw(); pointerTimer = window.setTimeout(fade, 35)
        }
        pointerTimer = window.setTimeout(fade, 35)
      }
      requestDraw()
    },
    destroy() { destroyed = true; ro?.disconnect(); if (pointerTimer) clearTimeout(pointerTimer); if (raf) cancelAnimationFrame(raf) },
  }
}
