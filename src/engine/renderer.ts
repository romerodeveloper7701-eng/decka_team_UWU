import {
  DONE_COLOR,
  ERROR_COLOR,
  MOON_COLOR,
  PLAYER_AURA_COLOR,
  PLAYER_COLOR,
  STAR_COLOR,
  createBlendedPalette,
  cssFromKey,
  cssFromRgb,
  quantizeRgbKey,
  updateBlendedPalette,
} from './color'
import type { EntitiesSystem } from './entities'
import { SPELL_HEAD_CHAR, type EffectsSystem } from './particles'
import {
  BURN_CHARS,
  CLOUD_CHARS,
  FIREFLY_CHARS,
  GRASS_CHARS,
  MAX_PARTICLES,
  MAX_PROJECTILES,
  MAX_SHOCKWAVES,
  RAMP_CHARS,
  ROCK_CHARS,
  RUIN_CHARS,
  ReflectKind,
  STAR_CHARS,
  TREE_CANOPY_CHARS,
  TileType,
  WATER_CHARS,
  createEmissivePool,
  createLightPool,
  pushEmissive,
} from './types'
import type { WorldMap } from './world'

const THINKING_DOTS: readonly string[] = ['.', '..', '...']
const AURA_IDLE_CHARS: readonly string[] = ['.', ':']
const AURA_THINK_CHARS: readonly string[] = [':', '*', 'o', '.']
const AURA_CAST_CHARS: readonly string[] = ['*', '+', '~', '#']
const SHOCK_CHARS: readonly string[] = ['@', '#', '*', '+', 'o', ':', '.']
const PLAYER_BOLT_TAIL: readonly string[] = ['#', '*', '+', '~', ':']

// 8-neighbor ring offsets for agent/player auras
const RING8_X: readonly number[] = [1, -1, 0, 0, 1, -1, 1, -1]
const RING8_Y: readonly number[] = [0, 0, 1, -1, 1, 1, -1, -1]

const FONT_STACK =
  'ui-monospace, "Cascadia Mono", "JetBrains Mono", "Fira Code", Consolas, Menlo, Monaco, monospace'

export interface RendererMetrics {
  readonly cols: number
  readonly rows: number
  readonly cellW: number
  readonly cellH: number
  readonly canvasW: number
  readonly canvasH: number
  readonly dpr: number
}

export interface WorldRenderer {
  resize(): void
  render(
    world: WorldMap,
    entities: EntitiesSystem,
    effects: EffectsSystem,
    nightLevel: number,
    time: number,
  ): void
  clientToCell(clientX: number, clientY: number): { x: number; y: number } | null
  getMetrics(): RendererMetrics
  destroy(): void
}

export function createWorldRenderer(
  canvas: HTMLCanvasElement,
  cols: number,
  rows: number,
): WorldRenderer {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) {
    throw new Error('Failed to initialize 2D canvas context')
  }

  // Dedicated low-res offscreen buffer for selective bloom on emissive cells (NO shadowBlur!)
  // 4x6 per cell preserves exact 16:9 square-pixel aspect ratio on a 112x42 grid
  const glowScaleX = 4
  const glowScaleY = Math.max(4, Math.round((glowScaleX * cols * 9) / (rows * 16)))
  const glowW = cols * glowScaleX
  const glowH = rows * glowScaleY
  const glowCanvas = document.createElement('canvas')
  glowCanvas.width = glowW
  glowCanvas.height = glowH
  const glowCtx = glowCanvas.getContext('2d')

  const palette = createBlendedPalette()
  const lights = createLightPool()
  const emissives = createEmissivePool()

  const colEdges = new Int32Array(cols + 1)
  const rowEdges = new Int32Array(rows + 1)
  const colCenters = new Int32Array(cols)
  const rowCenters = new Int32Array(rows)

  let cellW = 0
  let cellH = 0
  let canvasW = 0
  let canvasH = 0
  let dpr = 1
  let labelFontPx = 10
  let baseFont = `600 13px ${FONT_STACK}`
  let boldFont = `700 14px ${FONT_STACK}`
  let labelFont = `600 10px ${FONT_STACK}`

  const resize = (): void => {
    const parent = canvas.parentElement
    let availW = 0
    let availH = 0
    if (parent) {
      const style = window.getComputedStyle(parent)
      const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0)
      const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0)
      const rect =
        typeof parent.getBoundingClientRect === 'function'
          ? parent.getBoundingClientRect()
          : null
      if (rect && rect.width > 0 && rect.height > 0) {
        const borderX =
          (parseFloat(style.borderLeftWidth) || 0) + (parseFloat(style.borderRightWidth) || 0)
        const borderY =
          (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.borderBottomWidth) || 0)
        const innerW = rect.width - borderX
        const innerH = rect.height - borderY
        availW = Math.max(
          0,
          (Math.abs(innerW - parent.clientWidth) <= 1 ? innerW : parent.clientWidth) - padX,
        )
        availH = Math.max(
          0,
          (Math.abs(innerH - parent.clientHeight) <= 1 ? innerH : parent.clientHeight) - padY,
        )
      } else {
        availW = Math.max(0, parent.clientWidth - padX)
        availH = Math.max(0, parent.clientHeight - padY)
      }
    } else {
      availW = canvas.clientWidth
      availH = canvas.clientHeight
    }

    if (availW <= 0 || availH <= 0) {
      availW = canvas.clientWidth || 896
      availH = canvas.clientHeight || 504
    }

    // Fit largest 16:9 viewport inside parent (<= 1 CSS px difference)
    let fitW = availW
    let fitH = (availW * 9) / 16
    if (fitH > availH) {
      fitH = availH
      fitW = (availH * 16) / 9
    }

    const nextDpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2))
    const nextCanvasW = Math.max(1, Math.floor(fitW * nextDpr))
    const nextCanvasH = Math.max(1, Math.floor(fitH * nextDpr))
    const nextCellW = nextCanvasW / cols
    const nextCellH = nextCanvasH / rows
    const cssW = nextCanvasW / nextDpr
    const cssH = nextCanvasH / nextDpr

    dpr = nextDpr

    if (
      nextCanvasW !== canvasW ||
      nextCanvasH !== canvasH ||
      nextCanvasW !== canvas.width ||
      nextCanvasH !== canvas.height
    ) {
      cellW = nextCellW
      cellH = nextCellH
      canvasW = nextCanvasW
      canvasH = nextCanvasH
      canvas.width = canvasW
      canvas.height = canvasH

      // Precompute exact integer pixel cell edges (no gaps, no overlaps, no subpixel blur)
      for (let x = 0; x <= cols; x++) {
        colEdges[x] = Math.round(x * cellW)
      }
      colEdges[cols] = canvasW
      for (let y = 0; y <= rows; y++) {
        rowEdges[y] = Math.round(y * cellH)
      }
      rowEdges[rows] = canvasH

      // Precompute rounded glyph centers matching Math.round(x * cellW + halfW)
      const halfW = cellW * 0.5
      const halfH = cellH * 0.53
      for (let x = 0; x < cols; x++) {
        colCenters[x] = Math.round(x * cellW + halfW)
      }
      for (let y = 0; y < rows; y++) {
        rowCenters[y] = Math.round(y * cellH + halfH)
      }

      // Compute font sizes once per resize from floating-point cellH (never per frame)
      const basePx = Math.max(7, Math.round(cellH * 0.88))
      const boldPx = Math.max(8, Math.round(cellH * 0.96))
      labelFontPx = Math.max(8, Math.round(cellH * 0.66))
      baseFont = `600 ${basePx}px ${FONT_STACK}`
      boldFont = `700 ${boldPx}px ${FONT_STACK}`
      labelFont = `600 ${labelFontPx}px ${FONT_STACK}`
    }

    const nextStyleW = `${cssW}px`
    const nextStyleH = `${cssH}px`
    if (canvas.style.width !== nextStyleW) {
      canvas.style.width = nextStyleW
    }
    if (canvas.style.height !== nextStyleH) {
      canvas.style.height = nextStyleH
    }
    if (canvas.style.display !== 'block') {
      canvas.style.display = 'block'
    }
    if (canvas.style.flexShrink !== '0') {
      canvas.style.flexShrink = '0'
    }
  }

  resize()

  const computeDynamicLighting = (world: WorldMap): void => {
    const { dynLum, lightR, lightG, lightB, aspectY } = world
    dynLum.fill(0)
    lightR.fill(0)
    lightG.fill(0)
    lightB.fill(0)

    const count = lights.count
    const lxArr = lights.x
    const lyArr = lights.y
    const radArr = lights.radius
    const intArr = lights.intensity
    const rArr = lights.r
    const gArr = lights.g
    const bArr = lights.b

    for (let i = 0; i < count; i++) {
      const lx = lxArr[i]
      const ly = lyArr[i]
      const rad = radArr[i]
      const intensity = intArr[i]
      if (rad <= 0 || intensity <= 0.005) continue

      const lr = rArr[i]
      const lg = gArr[i]
      const lb = bArr[i]
      const invRad = 1 / rad

      const rX = Math.ceil(rad)
      const rY = Math.ceil(rad / aspectY)
      const minX = Math.max(0, Math.floor(lx) - rX)
      const maxX = Math.min(cols - 1, Math.ceil(lx) + rX)
      const minY = Math.max(0, Math.floor(ly) - rY)
      const maxY = Math.min(rows - 1, Math.ceil(ly) + rY)

      for (let y = minY; y <= maxY; y++) {
        const dy = (y - ly) * aspectY
        const dy2 = dy * dy
        const rowOff = y * cols
        for (let x = minX; x <= maxX; x++) {
          const dx = x - lx
          const d2 = dx * dx + dy2
          if (d2 >= rad * rad) continue
          const f = 1 - Math.sqrt(d2) * invRad
          const atten = f * f * intensity
          const cell = rowOff + x
          dynLum[cell] += atten
          lightR[cell] += lr * atten
          lightG[cell] += lg * atten
          lightB[cell] += lb * atten
        }
      }
    }
  }

  const drawWaterReflection = (
    tiles: Uint8Array,
    ex: number,
    ey: number,
    glyph: string,
    rr: number,
    rg: number,
    rb: number,
    time: number,
  ): void => {
    const col = Math.round(ex)
    const row = Math.round(ey)
    // Look 1..5 rows south for water surface to mirror into
    for (let d = 1; d <= 5; d++) {
      const wy = row + d
      if (wy >= rows) break
      if (tiles[wy * cols + col] === TileType.WATER) {
        const refY = wy + (d > 2 ? d - 2 : 0)
        const refX = Math.round(col + Math.sin(time * 3.1 + refY) * 0.75)
        if (
          refY >= 0 &&
          refY < rows &&
          refX >= 0 &&
          refX < cols &&
          tiles[refY * cols + refX] === TileType.WATER
        ) {
          ctx.globalAlpha = Math.max(0.28, 0.62 - d * 0.07)
          ctx.fillStyle = cssFromRgb(rr, rg, rb)
          ctx.fillText(
            Math.sin(time * 4 + refX) > 0.1 ? glyph : '~',
            colCenters[refX],
            rowCenters[refY],
          )
          ctx.globalAlpha = 1
        }
        return
      }
    }
    // Also shimmer onto adjacent water shoreline when standing east/west of the lake
    for (let ox = -2; ox <= 2; ox++) {
      if (ox === 0) continue
      const wx = col + ox
      if (
        wx >= 0 &&
        wx < cols &&
        row >= 0 &&
        row < rows &&
        tiles[row * cols + wx] === TileType.WATER
      ) {
        ctx.globalAlpha = 0.42
        ctx.fillStyle = cssFromRgb(rr, rg, rb)
        ctx.fillText('~', colCenters[wx], rowCenters[row])
        ctx.globalAlpha = 1
        return
      }
    }
  }

  const render: WorldRenderer['render'] = (world, entities, effects, nightLevel, time) => {
    updateBlendedPalette(palette, nightLevel)

    // 1. Collect all dynamic light sources & compute per-cell lighting grid
    lights.count = 0
    emissives.count = 0
    entities.collectLights(lights, nightLevel, time)
    effects.collectLights(lights, nightLevel, time)
    computeDynamicLighting(world)

    const {
      tiles,
      variant,
      grassTuft,
      elevation,
      burn,
      cloudShadow,
      dynLum,
      lightR,
      lightG,
      lightB,
      lakeReflectKind,
      lakeReflectDist,
      lakeCenterX,
      lakeCenterY,
      moonX,
      moonY,
    } = world

    // 2. Fill base canvas background once (eliminates ~3,800 fillRect calls per frame!)
    const bgGroundKey = quantizeRgbKey(palette.bgGround.r, palette.bgGround.g, palette.bgGround.b)
    ctx.fillStyle = cssFromKey(bgGroundKey)
    ctx.fillRect(0, 0, canvasW, canvasH)

    // 3. Draw non-default cell backgrounds (lake water, trees, sanctuary, ruins, scorched & brightly lit cells)
    let lastBgKey = bgGroundKey
    const ambientBase = 0.52 * (1 - nightLevel) + 0.29 * nightLevel
    const shadowScale = 1 - nightLevel * 0.65

    for (let y = 0; y < rows; y++) {
      const py0 = rowEdges[y]
      const ph = rowEdges[y + 1] - py0
      const rowOff = y * cols
      for (let x = 0; x < cols; x++) {
        const i = rowOff + x
        const tile = tiles[i]
        const dl = dynLum[i]
        const bVal = burn[i]

        let br = palette.bgGround.r
        let bg = palette.bgGround.g
        let bb = palette.bgGround.b
        let needsBg = false

        if (tile === TileType.WATER) {
          needsBg = true
          const wave = Math.sin(x * 0.34 + time * 1.9 + y * 0.55)
          const mix = 0.5 + 0.5 * wave
          br = palette.bgWaterDeep.r + (palette.bgWater.r - palette.bgWaterDeep.r) * mix
          bg = palette.bgWaterDeep.g + (palette.bgWater.g - palette.bgWaterDeep.g) * mix
          bb = palette.bgWaterDeep.b + (palette.bgWater.b - palette.bgWaterDeep.b) * mix
          const sh = cloudShadow[i] * shadowScale
          if (sh > 0) {
            const dim = 1 - sh * 0.65
            br *= dim
            bg *= dim
            bb *= dim
          }
        } else if (tile === TileType.TREE) {
          needsBg = true
          br = palette.bgTree.r
          bg = palette.bgTree.g
          bb = palette.bgTree.b
        } else if (tile === TileType.SANCTUARY_FLOOR) {
          needsBg = true
          br = palette.bgSanctuary.r
          bg = palette.bgSanctuary.g
          bb = palette.bgSanctuary.b
        } else if (tile === TileType.RUIN_FLOOR) {
          needsBg = true
          br = palette.bgRuin.r
          bg = palette.bgRuin.g
          bb = palette.bgRuin.b
        } else if (bVal > 0.25) {
          needsBg = true
          const burnBgMix = bVal >= 0.45 ? 1 : (bVal - 0.25) / 0.2
          br = palette.bgGround.r + (palette.bgBurn.r - palette.bgGround.r) * burnBgMix
          bg = palette.bgGround.g + (palette.bgBurn.g - palette.bgGround.g) * burnBgMix
          bb = palette.bgGround.b + (palette.bgBurn.b - palette.bgGround.b) * burnBgMix
          // Smoldering dark-coal underglow while embers are hot
          if (bVal > 0.62) {
            const ember = (bVal - 0.62) / 0.38
            const flick = 0.65 + 0.35 * Math.sin(time * 10 + variant[i] * 0.7)
            br += 56 * ember * flick
            bg += 18 * ember * flick
            bb += 3 * ember * flick
          }
        }

        // Subtle colored floor bounce light under spells, fireflies & bright auras
        if (dl > 0.22) {
          needsBg = true
          const boost = dl > 1.2 ? 0.36 : dl * 0.3
          br += lightR[i] * boost * 0.48
          bg += lightG[i] * boost * 0.48
          bb += lightB[i] * boost * 0.48
        }

        if (needsBg) {
          const key = quantizeRgbKey(br, bg, bb)
          if (key !== bgGroundKey) {
            if (key !== lastBgKey) {
              ctx.fillStyle = cssFromKey(key)
              lastBgKey = key
            }
            const px0 = colEdges[x]
            ctx.fillRect(px0, py0, colEdges[x + 1] - px0, ph)
          }
        }
      }
    }

    // 4. Main ASCII terrain pass (luminance ramp " .:-=+*#%@", wind-swaying grass, lake reflections, obstacles)
    ctx.font = baseFont
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    let lastFgKey = -1

    for (let y = 0; y < rows; y++) {
      const cy = rowCenters[y]
      const rowOff = y * cols
      for (let x = 0; x < cols; x++) {
        const i = rowOff + x
        const tile = tiles[i]
        const v = variant[i]
        const dl = dynLum[i]
        const sh = cloudShadow[i] * shadowScale
        const elevBias = (elevation[i] - 0.5) * 0.14
        const rawLum = ambientBase + elevBias - sh + dl
        const lum = rawLum < 0 ? 0 : rawLum > 1 ? 1 : rawLum
        world.lumBuf[i] = lum

        let ch = ' '
        let fr = 0
        let fg = 0
        let fb = 0

        if (tile === TileType.WATER) {
          // Animated waves ~ and =
          const ripple = Math.sin(x * 0.45 + time * 2.3 + Math.sin(y * 0.72 - time * 1.2))
          const ripple2 = Math.cos(x * 0.22 - time * 1.4 + y * 0.48)
          const waveVal = ripple * 0.65 + ripple2 * 0.35
          ch = waveVal > 0.08 ? WATER_CHARS[0] : WATER_CHARS[1]

          // Sky + wave base reflection
          const skyMix = 0.35 + 0.65 * lum
          fr = palette.waterSky.r * (1 - skyMix * 0.4) + palette.waterWave.r * (skyMix * 0.4)
          fg = palette.waterSky.g * (1 - skyMix * 0.4) + palette.waterWave.g * (skyMix * 0.4)
          fb = palette.waterSky.b * (1 - skyMix * 0.4) + palette.waterWave.b * (skyMix * 0.4)

          if (waveVal > 0.68) {
            fr = fr * 0.55 + palette.waterFoam.r * 0.45
            fg = fg * 0.55 + palette.waterFoam.g * 0.45
            fb = fb * 0.55 + palette.waterFoam.b * 0.45
          }

          // Reflected nearby trees / rocks / ruins from north shore with horizontal water undulation
          const shiftX = Math.round(Math.sin(time * 2.6 + y * 0.85) * 0.85)
          const sx = x + shiftX
          if (sx >= 0 && sx < cols) {
            const refKind = lakeReflectKind[rowOff + sx]
            if (refKind !== ReflectKind.NONE) {
              const refFade = Math.max(0.25, 1 - lakeReflectDist[rowOff + sx] * 0.12)
              if (refKind === ReflectKind.TREE) {
                fr = fr * (1 - refFade * 0.65) + palette.treeDark.r * (refFade * 0.75)
                fg = fg * (1 - refFade * 0.65) + palette.treeLight.g * (refFade * 0.58)
                fb = fb * (1 - refFade * 0.65) + palette.treeDark.b * (refFade * 0.65)
                if (waveVal < -0.15) ch = '='
              } else {
                fr = fr * (1 - refFade * 0.55) + palette.ruinWall.r * (refFade * 0.55)
                fg = fg * (1 - refFade * 0.55) + palette.ruinWall.g * (refFade * 0.55)
                fb = fb * (1 - refFade * 0.55) + palette.ruinWall.b * (refFade * 0.55)
              }
            }
          }

          // Night moon reflection & shimmering moonbeam across lake surface
          if (nightLevel > 0.1) {
            const moonRefX = lakeCenterX + Math.sin(time * 1.9 + y * 0.7) * 0.75
            const moonRefY = lakeCenterY - 1.2
            const mdx = x - moonRefX
            const mdy = (y - moonRefY) * world.aspectY
            const mDist = Math.hypot(mdx, mdy)
            if (mDist < 2.2) {
              const mStrength = (1 - mDist / 2.2) * nightLevel
              fr += (MOON_COLOR.r - fr) * mStrength * 0.92
              fg += (MOON_COLOR.g - fg) * mStrength * 0.92
              fb += (MOON_COLOR.b - fb) * mStrength * 0.92
              if (mDist < 1.05) {
                ch = waveVal > 0 ? 'O' : '='
                pushEmissive(
                  emissives,
                  x,
                  y,
                  ch,
                  MOON_COLOR.r,
                  MOON_COLOR.g,
                  MOON_COLOR.b,
                  1.55,
                  0.6 * nightLevel,
                  1,
                )
              } else if (mDist < 1.85 && Math.abs(mdx) < 1.35) {
                pushEmissive(
                  emissives,
                  x,
                  y,
                  '~',
                  MOON_COLOR.r,
                  MOON_COLOR.g,
                  MOON_COLOR.b,
                  1.15,
                  0.35 * nightLevel,
                  0,
                )
              }
            } else if (y > moonRefY && y < moonRefY + 4.8 && Math.abs(mdx) < 1.65) {
              // Shimmering vertical moonbeam tail on water ripples
              const tail = (1 - (y - moonRefY) / 4.8) * (1 - Math.abs(mdx) / 1.65) * nightLevel
              if (tail > 0.15 && waveVal > -0.2) {
                fr += (MOON_COLOR.r - fr) * tail * 0.65
                fg += (MOON_COLOR.g - fg) * tail * 0.65
                fb += (MOON_COLOR.b - fb) * tail * 0.65
                ch = waveVal > 0.25 ? '=' : '~'
              }
            }
          }

          // Cloud shadow dims water reflection
          if (sh > 0) {
            const dim = 1 - sh * 0.55
            fr *= dim
            fg *= dim
            fb *= dim
          }

          // Specular dynamic light glint (spells, auras, fireflies)
          if (dl > 0.01) {
            fr += lightR[i] * 0.92
            fg += lightG[i] * 0.92
            fb += lightB[i] * 0.92
          }
        } else if (tile === TileType.TREE) {
          // Tree clusters of # @ % & with subtle wind rustle on outer foliage
          const rustle =
            (v & 3) === 0 && Math.sin(time * 2.4 + x * 0.5 + y * 0.3) > 0.72 ? 1 : 0
          ch = TREE_CANOPY_CHARS[(v + rustle) & 3]
          const shade = Math.min(1, 0.26 + lum * 0.82 + ((v & 7) / 7) * 0.22)
          fr = palette.treeDark.r + (palette.treeLight.r - palette.treeDark.r) * shade
          fg = palette.treeDark.g + (palette.treeLight.g - palette.treeDark.g) * shade + nightLevel * (1 + elevation[i] * 3)
          fb = palette.treeDark.b + (palette.treeLight.b - palette.treeDark.b) * shade + nightLevel * (4 + elevation[i] * 8)
          if (dl > 0.01) {
            fr += lightR[i] * 0.72
            fg += lightG[i] * 0.72
            fb += lightB[i] * 0.72
          }
        } else if (tile === TileType.ROCK) {
          ch = ROCK_CHARS[v & 3]
          const shade = Math.min(1, 0.24 + lum * 0.82)
          fr = palette.rockDark.r + (palette.rockLight.r - palette.rockDark.r) * shade
          fg = palette.rockDark.g + (palette.rockLight.g - palette.rockDark.g) * shade + nightLevel * (1 + elevation[i] * 3)
          fb = palette.rockDark.b + (palette.rockLight.b - palette.rockDark.b) * shade + nightLevel * (4 + elevation[i] * 8)
          if (dl > 0.01) {
            fr += lightR[i] * 0.75
            fg += lightG[i] * 0.75
            fb += lightB[i] * 0.75
          }
        } else if (tile === TileType.RUIN_WALL) {
          ch = RUIN_CHARS[v & 3]
          const mossy = (v & 3) === 0
          const base = mossy ? palette.ruinMoss : palette.ruinWall
          const shade = 0.42 + lum * 0.68
          fr = base.r * shade
          fg = base.g * shade + nightLevel * (1 + elevation[i] * 3)
          fb = base.b * shade + nightLevel * (4 + elevation[i] * 8)
          if (dl > 0.01) {
            fr += lightR[i] * 0.78
            fg += lightG[i] * 0.78
            fb += lightB[i] * 0.78
          }
        } else {
          // Walkable ground: GRASS, PATH, SHORE, SANCTUARY_FLOOR, RUIN_FLOOR
          const bVal = burn[i]
          if (bVal > 0.04) {
            // Burned earth (_ / . charcoal) with orange embers at start that die down & regenerate
            if (bVal > 0.38) {
              ch = BURN_CHARS[v & 1]
              const ashMix = Math.min(1, Math.max(0, (0.76 - bVal) / 0.38))
              fr = palette.burnChar.r + (palette.burnAsh.r - palette.burnChar.r) * ashMix
              fg = palette.burnChar.g + (palette.burnAsh.g - palette.burnChar.g) * ashMix
              fb = palette.burnChar.b + (palette.burnAsh.b - palette.burnChar.b) * ashMix
              // Freshly scorched orange embers glow brightly right after impact and cool down
              if (bVal > 0.62) {
                const ember = (bVal - 0.62) / 0.38
                const flick = 0.58 + 0.42 * Math.sin(time * 12 + v * 0.8)
                const eStr = Math.min(1, ember * flick * 1.1)
                fr = fr + (255 - fr) * eStr
                fg = fg + (112 - fg) * eStr
                fb = fb + (22 - fb) * eStr
                if (ember > 0.22) {
                  pushEmissive(
                    emissives,
                    x,
                    y,
                    ch,
                    Math.min(255, 228 + 27 * flick),
                    Math.min(255, 86 + 56 * ember * flick),
                    20,
                    0.75 + ember * 0.55,
                    ember * (0.28 + 0.28 * flick),
                    ember > 0.38 ? 1 : 0,
                  )
                }
              }
            } else {
              // Regenerating phase (charcoal ash -> tender grass sprout)
              const regrow = 1 - bVal / 0.38
              ch = regrow < 0.5 ? '.' : ','
              fr = palette.burnAsh.r + (palette.grassLow.r - palette.burnAsh.r) * regrow
              fg = palette.burnAsh.g + (palette.grassLow.g - palette.burnAsh.g) * regrow
              fb = palette.burnAsh.b + (palette.grassLow.b - palette.burnAsh.b) * regrow
            }
            if (dl > 0.01) {
              fr += lightR[i] * 0.65
              fg += lightG[i] * 0.65
              fb += lightB[i] * 0.65
            }
          } else if (
            tile === TileType.GRASS &&
            grassTuft[i] === 1 &&
            lum >= 0.08 &&
            dl < 0.34
          ) {
            // Living wind-swaying grass blades: , ' " /
            const wind =
              Math.sin(x * 0.15 - time * 2.5 + y * 0.08) +
              0.55 * Math.sin(x * 0.07 + y * 0.19 - time * 1.35)
            const wNorm = (wind + 1.55) / 3.1
            const gIdx = wNorm <= 0 ? 0 : wNorm >= 1 ? 3 : (wNorm * 4) | 0
            ch = GRASS_CHARS[gIdx]
            const shade = Math.min(1, 0.2 + lum * 1.15)
            fr = palette.grassLow.r + (palette.grassTuft.r - palette.grassLow.r) * shade
            fg = palette.grassLow.g + (palette.grassTuft.g - palette.grassLow.g) * shade + nightLevel * (1 + elevation[i] * 3)
            fb = palette.grassLow.b + (palette.grassTuft.b - palette.grassLow.b) * shade + nightLevel * (4 + elevation[i] * 8)
            if (dl > 0.01) {
              fr += lightR[i] * 0.85
              fg += lightG[i] * 0.85
              fb += lightB[i] * 0.85
            }
          } else {
            // Luminance-ramped background terrain using exact ramp " .:-=+*#%@"
            const rampIdx = lum <= 0.04 ? 0 : lum >= 0.99 ? 9 : (lum * 9.99) | 0
            ch = RAMP_CHARS[rampIdx]

            if (tile === TileType.PATH) {
              fr = palette.pathLow.r + (palette.pathHigh.r - palette.pathLow.r) * lum
              fg = palette.pathLow.g + (palette.pathHigh.g - palette.pathLow.g) * lum
              fb = palette.pathLow.b + (palette.pathHigh.b - palette.pathLow.b) * lum
            } else if (tile === TileType.SHORE) {
              const s = 0.4 + lum * 0.7
              fr = palette.shore.r * s
              fg = palette.shore.g * s
              fb = palette.shore.b * s
            } else if (tile === TileType.SANCTUARY_FLOOR) {
              const s = 0.4 + lum * 0.72
              fr = palette.sanctuary.r * s
              fg = palette.sanctuary.g * s
              fb = palette.sanctuary.b * s
            } else if (tile === TileType.RUIN_FLOOR) {
              const s = 0.4 + lum * 0.72
              fr = palette.ruinFloor.r * s
              fg = palette.ruinFloor.g * s
              fb = palette.ruinFloor.b * s
            } else {
              fr = palette.grassLow.r + (palette.grassHigh.r - palette.grassLow.r) * lum
              fg = palette.grassLow.g + (palette.grassHigh.g - palette.grassLow.g) * lum
              fb = palette.grassLow.b + (palette.grassHigh.b - palette.grassLow.b) * lum
            }

            if (nightLevel > 0.01) {
              fg += nightLevel * (1 + elevation[i] * 3)
              fb += nightLevel * (4 + elevation[i] * 8)
            }

            if (dl > 0.01) {
              fr += lightR[i] * 0.88
              fg += lightG[i] * 0.88
              fb += lightB[i] * 0.88
            }
          }
        }

        if (ch !== ' ') {
          const key = quantizeRgbKey(fr, fg, fb)
          if (key !== lastFgKey) {
            ctx.fillStyle = cssFromKey(key)
            lastFgKey = key
          }
          ctx.fillText(ch, colCenters[x], cy)
        }
      }
    }

    // 5. Lake reflections of nearby agents & player (O(entities), zero allocations!)
    drawWaterReflection(
      tiles,
      entities.player.x,
      entities.player.y,
      '@',
      PLAYER_AURA_COLOR.r,
      PLAYER_AURA_COLOR.g,
      PLAYER_AURA_COLOR.b,
      time,
    )
    for (let i = 0; i < entities.agents.length; i++) {
      const ag = entities.agents[i]
      if (!ag.active) continue
      drawWaterReflection(
        tiles,
        ag.x,
        ag.y,
        ag.def.glyph,
        ag.rgb.r,
        ag.rgb.g,
        ag.rgb.b,
        time,
      )
    }

    // 6. Night stars (reflected in lake + subtle northern horizon twinkle) & luminous Moon
    if (nightLevel > 0.1) {
      const stars = effects.stars
      ctx.save()
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * s.freq + s.phase))
        const alpha = twinkle * s.brightness * nightLevel
        if (alpha < 0.08) continue

        let sx = s.x
        const sy = s.y
        if (s.inLake) {
          sx = Math.round(s.x + Math.sin(time * 2.2 + sy * 0.9 + s.phase) * 0.6)
          if (sx < 0 || sx >= cols || tiles[sy * cols + sx] !== TileType.WATER) continue
          // Don't draw star inside moon reflection core
          if (Math.hypot(sx - lakeCenterX, (sy - (lakeCenterY - 1.2)) * world.aspectY) < 2.2) {
            continue
          }
        } else {
          if (world.solid[sy * cols + sx] !== 0) continue
          if (Math.hypot(sx - moonX, (sy - moonY) * world.aspectY) < 2.5) continue
        }

        ctx.globalAlpha = s.inLake ? alpha * 0.85 : alpha * 0.72
        ctx.fillStyle = cssFromRgb(STAR_COLOR.r, STAR_COLOR.g, STAR_COLOR.b)
        ctx.fillText(STAR_CHARS[s.charIdx], colCenters[sx], rowCenters[sy])
      }
      ctx.restore()

      // Luminous crescent/full moon emblem on the northern sky horizon above the lake
      pushEmissive(
        emissives,
        moonX,
        moonY,
        'O',
        MOON_COLOR.r,
        MOON_COLOR.g,
        MOON_COLOR.b,
        2.1,
        0.95 * nightLevel,
        1,
      )
      if (moonX > 0) {
        pushEmissive(
          emissives,
          moonX - 1,
          moonY,
          '(',
          MOON_COLOR.r - 20,
          MOON_COLOR.g - 10,
          MOON_COLOR.b,
          1.35,
          0.6 * nightLevel,
          1,
        )
      }
      if (moonX < cols - 1) {
        pushEmissive(
          emissives,
          moonX + 1,
          moonY,
          ')',
          MOON_COLOR.r - 20,
          MOON_COLOR.g - 10,
          MOON_COLOR.b,
          1.35,
          0.6 * nightLevel,
          1,
        )
      }
    }

    // 7. Translucent drifting ASCII clouds overhead (soft canopy above terrain, shadows below)
    ctx.save()
    ctx.fillStyle = cssFromRgb(palette.cloud.r, palette.cloud.g, palette.cloud.b)
    const cloudBaseAlpha = 0.24 * (1 - nightLevel * 0.45)
    for (let ci = 0; ci < effects.clouds.length; ci++) {
      const c = effects.clouds[ci]
      const minX = Math.max(0, Math.floor(c.x - c.rx * 1.1))
      const maxX = Math.min(cols - 1, Math.ceil(c.x + c.rx * 1.45))
      const minY = Math.max(0, Math.floor(c.y - c.ry * 1.1))
      const maxY = Math.min(rows - 1, Math.ceil(c.y + c.ry * 1.1))
      const invRx = 1 / c.rx
      const invRy = 1 / c.ry

      for (let y = minY; y <= maxY; y++) {
        const ndy = (y - c.y) * invRy
        const ndy2 = ndy * ndy
        const py = rowCenters[y]
        for (let x = minX; x <= maxX; x++) {
          const ndx = (x - c.x) * invRx
          const d1 = ndx * ndx + ndy2
          const ndx2 = (x - (c.x + c.rx * 0.42)) * invRx * 1.25
          const ndy2b = (y - (c.y - c.ry * 0.2)) * invRy * 1.2
          const d2 = ndx2 * ndx2 + ndy2b * ndy2b
          const dMin = d1 < d2 ? d1 : d2
          if (dMin < 0.92) {
            const strength = 1 - dMin / 0.92
            ctx.globalAlpha = cloudBaseAlpha * strength
            const cIdx = (x + y + (ci * 2)) % CLOUD_CHARS.length
            ctx.fillText(CLOUD_CHARS[cIdx], colCenters[x], py)
          }
        }
      }
    }
    ctx.restore()

    // 8. Click-to-move destination marker
    if (entities.player.markerTimer > 0) {
      const mt = entities.player.markerTimer / 0.65
      const mx = Math.max(0, Math.min(cols - 1, Math.round(entities.player.markerX)))
      const my = Math.max(0, Math.min(rows - 1, Math.round(entities.player.markerY)))
      ctx.save()
      ctx.globalAlpha = mt * 0.8
      ctx.fillStyle = cssFromRgb(PLAYER_AURA_COLOR.r, PLAYER_AURA_COLOR.g, PLAYER_AURA_COLOR.b)
      ctx.fillText(mt > 0.35 ? '+' : '·', colCenters[mx], rowCenters[my])
      ctx.restore()
    }

    // 9. Collect emissive elements: Fireflies, Shockwaves, Projectiles, Particles, Auras, Wizards
    if (nightLevel > 0.12) {
      for (let i = 0; i < effects.fireflies.length; i++) {
        const f = effects.fireflies[i]
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(f.phase))
        const fx = Math.round(f.x)
        const fy = Math.round(f.y)
        if (fx >= 0 && fx < cols && fy >= 0 && fy < rows) {
          const fCh = pulse > 0.72 ? FIREFLY_CHARS[1] : pulse > 0.48 ? FIREFLY_CHARS[2] : FIREFLY_CHARS[0]
          pushEmissive(
            emissives,
            fx,
            fy,
            fCh,
            f.r,
            f.g,
            f.b,
            1.15 + pulse * 0.65,
            (0.45 + pulse * 0.5) * nightLevel,
            1,
          )
        }
      }
    }

    // Expanding ASCII shockwave rings
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const sw = effects.shockwaves[i]
      if (!sw.active) continue
      const fade = sw.life / sw.maxLife
      const chIdx = Math.min(
        SHOCK_CHARS.length - 1,
        Math.floor((1 - fade) * SHOCK_CHARS.length),
      )
      const ch = SHOCK_CHARS[chIdx]
      const steps = Math.max(12, Math.min(36, Math.round(sw.radius * 7)))
      for (let s = 0; s < steps; s++) {
        const ang = (s / steps) * Math.PI * 2 + time * 1.4
        const rx = Math.round(sw.x + Math.cos(ang) * sw.radius)
        const ry = Math.round(sw.y + (Math.sin(ang) * sw.radius) / world.aspectY)
        if (rx >= 0 && rx < cols && ry >= 0 && ry < rows) {
          pushEmissive(
            emissives,
            rx,
            ry,
            ch,
            sw.r,
            sw.g,
            sw.b,
            1.2 + fade * 0.6,
            0.35 + fade * 0.55,
            1,
          )
        }
      }
    }

    // Active particles
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = effects.particles[i]
      if (!p.active) continue
      const px = Math.round(p.x)
      const py = Math.round(p.y)
      if (px < 0 || px >= cols || py < 0 || py >= rows) continue
      const fade = p.life / p.maxLife
      if (p.emissive) {
        pushEmissive(
          emissives,
          px,
          py,
          p.char,
          p.r * (0.4 + 0.6 * fade),
          p.g * (0.4 + 0.6 * fade),
          p.b * (0.4 + 0.6 * fade),
          p.glowSize * (0.65 + 0.45 * fade),
          fade * 0.85,
          1,
        )
      }
    }

    // Active spell projectiles
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const pr = effects.projectiles[i]
      if (!pr.active) continue
      const px = Math.round(pr.x)
      const py = Math.round(pr.y)

      // Trailing fiery comet ribbon for player spell so bolt stays unmistakable on small canvases
      if (pr.isPlayer) {
        let lastTx = px
        let lastTy = py
        for (let k = 1; k <= 5; k++) {
          const tu = pr.t - k * 0.075
          if (tu < 0) break
          const omt = 1 - tu
          const tx = Math.round(omt * omt * pr.startX + 2 * omt * tu * pr.ctrlX + tu * tu * pr.endX)
          const ty = Math.round(omt * omt * pr.startY + 2 * omt * tu * pr.ctrlY + tu * tu * pr.endY)
          if (tx === lastTx && ty === lastTy) continue
          lastTx = tx
          lastTy = ty
          if (tx >= 0 && tx < cols && ty >= 0 && ty < rows) {
            const fade = 1 - k * 0.16
            pushEmissive(
              emissives,
              tx,
              ty,
              PLAYER_BOLT_TAIL[k - 1],
              255,
              Math.round(92 + 140 * fade),
              Math.round(20 + 95 * fade * fade),
              1.15 + fade * 0.95,
              0.48 + fade * 0.44,
              1,
            )
          }
        }
      }

      if (px >= 0 && px < cols && py >= 0 && py < rows) {
        pushEmissive(
          emissives,
          px,
          py,
          pr.isPlayer ? '@' : SPELL_HEAD_CHAR[pr.kind],
          pr.isPlayer ? 255 : Math.min(255, pr.r + 60),
          pr.isPlayer ? 248 : Math.min(255, pr.g + 60),
          pr.isPlayer ? 208 : Math.min(255, pr.b + 60),
          pr.isPlayer ? 2.75 : 1.75,
          1.0,
          1,
        )
      }
    }

    // Active role wizards & status-dependent auras
    for (let i = 0; i < entities.agents.length; i++) {
      const ag = entities.agents[i]
      if (!ag.active) continue
      const ax = Math.round(ag.x)
      const ay = Math.round(ag.y)
      const pulse = 0.5 + 0.5 * Math.sin(time * 4.6 + ag.phase)

      let auraR = ag.rgb.r
      let auraG = ag.rgb.g
      let auraB = ag.rgb.b
      let ringCount = 4
      let auraAlpha = 0.25
      let auraGlow = 0.9
      let auraChars = AURA_IDLE_CHARS

      switch (ag.status) {
        case 'idle':
          ringCount = 4
          auraAlpha = 0.22 + pulse * 0.08
          auraGlow = 0.85
          auraChars = AURA_IDLE_CHARS
          break
        case 'thinking':
          ringCount = 6
          auraAlpha = 0.42 + pulse * 0.32
          auraGlow = 1.2 + pulse * 0.35
          auraChars = AURA_THINK_CHARS
          break
        case 'casting':
          ringCount = 8
          auraAlpha = 0.72 + pulse * 0.28
          auraGlow = 1.65 + pulse * 0.35
          auraChars = AURA_CAST_CHARS
          break
        case 'done':
          ringCount = 4
          auraAlpha = 0.45 + pulse * 0.12
          auraGlow = 1.15
          auraChars = AURA_IDLE_CHARS
          break
        case 'error':
          ringCount = 8
          auraR = ERROR_COLOR.r
          auraG = ERROR_COLOR.g
          auraB = ERROR_COLOR.b
          auraAlpha = 0.65 + pulse * 0.35
          auraGlow = 1.5
          auraChars = AURA_CAST_CHARS
          break
      }

      if (ag.pulseTimer > 0) {
        ringCount = 8
        const pb = ag.pulseTimer / 0.7
        auraAlpha = Math.min(1, auraAlpha + pb * 0.5)
        auraGlow += pb * 0.7
        auraR = auraR * 0.45 + ag.pulseR * 0.55
        auraG = auraG * 0.45 + ag.pulseG * 0.55
        auraB = auraB * 0.45 + ag.pulseB * 0.55
      }

      // Surround aura ring
      const spinOffset = ag.status === 'casting' || ag.status === 'thinking' ? Math.floor(time * 5 + i) : 0
      for (let r = 0; r < ringCount; r++) {
        const nx = ax + RING8_X[r]
        const ny = ay + RING8_Y[r]
        if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue
        // Avoid colliding with status badge directly above wizard
        if (nx === ax && ny === ay - 1 && ag.status !== 'idle') continue
        const ch = auraChars[(r + spinOffset) % auraChars.length]
        pushEmissive(emissives, nx, ny, ch, auraR, auraG, auraB, auraGlow, auraAlpha, 1)
      }

      // Wizard center glow halo (glyph itself drawn crisply on top in boldFont)
      pushEmissive(
        emissives,
        ax,
        ay,
        ag.def.glyph,
        ag.status === 'error' ? ERROR_COLOR.r : ag.rgb.r,
        ag.status === 'error' ? ERROR_COLOR.g : ag.rgb.g,
        ag.status === 'error' ? ERROR_COLOR.b : ag.rgb.b,
        ag.status === 'casting' || ag.pulseTimer > 0 ? 1.95 : 1.35,
        ag.status === 'idle' ? 0.55 : 0.88,
        0,
      )
    }

    // Player wizard glow halo (subtle by day for crisp '@' contrast, vibrant by night & on cast)
    const playerCol = Math.round(entities.player.x)
    const playerRow = Math.round(entities.player.y)
    const castBoost = entities.player.castFlash > 0 ? entities.player.castFlash * 2.5 : 0
    pushEmissive(
      emissives,
      playerCol,
      playerRow,
      '@',
      Math.min(255, PLAYER_AURA_COLOR.r + castBoost * 175),
      Math.min(255, PLAYER_AURA_COLOR.g + castBoost * 24),
      Math.max(72, PLAYER_AURA_COLOR.b - castBoost * 140),
      1.15 + nightLevel * 0.45 + castBoost * 0.85,
      0.26 + nightLevel * 0.52 + castBoost * 0.35,
      0,
    )

    // 10. Selective Glow Pass on low-res offscreen canvas (NO shadowBlur!)
    if (glowCtx && emissives.count > 0) {
      glowCtx.clearRect(0, 0, glowW, glowH)
      glowCtx.globalCompositeOperation = 'lighter'

      const eCount = emissives.count
      for (let i = 0; i < eCount; i++) {
        const gx = emissives.x[i] * glowScaleX + glowScaleX * 0.5
        const gy = emissives.y[i] * glowScaleY + glowScaleY * 0.5
        const size = emissives.glowSize[i] * glowScaleX
        const alpha = emissives.glowAlpha[i]
        if (alpha <= 0.02 || size <= 0.5) continue

        glowCtx.fillStyle = cssFromRgb(emissives.r[i], emissives.g[i], emissives.b[i])

        // Soft outer bloom disc
        glowCtx.globalAlpha = alpha * 0.22
        glowCtx.beginPath()
        glowCtx.arc(gx, gy, size * 1.65, 0, Math.PI * 2)
        glowCtx.fill()

        // Brighter inner bloom core
        glowCtx.globalAlpha = alpha * 0.44
        glowCtx.beginPath()
        glowCtx.arc(gx, gy, size * 0.78, 0, Math.PI * 2)
        glowCtx.fill()
      }

      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.imageSmoothingEnabled = true
      ctx.globalAlpha = 0.68 + nightLevel * 0.24
      ctx.drawImage(glowCanvas, 0, 0, glowW, glowH, 0, 0, canvasW, canvasH)
      ctx.restore()
    }

    // 11. Draw crisp emissive ASCII characters on top of bloom
    ctx.font = baseFont
    lastFgKey = -1
    for (let i = 0; i < emissives.count; i++) {
      if (emissives.drawGlyph[i] === 0) continue
      const ex = emissives.x[i]
      const ey = emissives.y[i]
      if (ex < 0 || ex >= cols || ey < 0 || ey >= rows) continue
      const key = quantizeRgbKey(emissives.r[i], emissives.g[i], emissives.b[i])
      if (key !== lastFgKey) {
        ctx.fillStyle = cssFromKey(key)
        lastFgKey = key
      }
      ctx.fillText(emissives.char[i], colCenters[ex], rowCenters[ey])
    }

    // 11b. Emphasize active player fireball head in boldFont for clear visibility on small canvases
    ctx.font = boldFont
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const pr = effects.projectiles[i]
      if (!pr.active || !pr.isPlayer) continue
      const px = Math.round(pr.x)
      const py = Math.round(pr.y)
      if (px >= 0 && px < cols && py >= 0 && py < rows) {
        ctx.fillStyle = cssFromRgb(255, 252, 224)
        ctx.fillText('@', colCenters[px], rowCenters[py])
      }
    }

    // 12. Draw Wizard Glyphs (bold & high-contrast) + Status Badges ("...", ✓, !)
    ctx.font = boldFont
    const agentPad = cellW <= 6 ? 1 : 0
    for (let i = 0; i < entities.agents.length; i++) {
      const ag = entities.agents[i]
      if (!ag.active) continue
      const ax = Math.max(0, Math.min(cols - 1, Math.round(ag.x)))
      const ay = Math.max(0, Math.min(rows - 1, Math.round(ag.y)))
      const px = colCenters[ax]
      const py = rowCenters[ay]

      // Subtle dark backing plate snapped to exact integer pixel cell edges
      const ax0 = colEdges[ax] - agentPad
      const ay0 = rowEdges[ay] - agentPad
      const aw = colEdges[ax + 1] - colEdges[ax] + agentPad * 2
      const ah = rowEdges[ay + 1] - rowEdges[ay] + agentPad * 2
      ctx.fillStyle = cssFromRgb(8, 12, 20)
      ctx.fillRect(ax0, ay0, aw, ah)

      const isErr = ag.status === 'error'
      ctx.fillStyle = isErr
        ? cssFromRgb(ERROR_COLOR.r, ERROR_COLOR.g, ERROR_COLOR.b)
        : cssFromRgb(ag.rgb.r, ag.rgb.g, ag.rgb.b)
      ctx.fillText(ag.def.glyph, px, py)

      // Status indicator directly above wizard
      const badgeRow = Math.max(0, ay - 1)
      const badgeY = rowCenters[badgeRow]
      if (ag.status === 'thinking') {
        const dotIdx = Math.floor(time * 3.2 + i) % 3
        ctx.fillStyle = cssFromRgb(ag.rgb.r, ag.rgb.g, ag.rgb.b)
        ctx.fillText(THINKING_DOTS[dotIdx], px, badgeY)
      } else if (ag.status === 'done') {
        ctx.fillStyle = cssFromRgb(DONE_COLOR.r, DONE_COLOR.g, DONE_COLOR.b)
        ctx.fillText('✓', px, badgeY)
      } else if (ag.status === 'error') {
        ctx.fillStyle = cssFromRgb(ERROR_COLOR.r, ERROR_COLOR.g, ERROR_COLOR.b)
        ctx.fillText('!', px, badgeY)
      }
    }

    // Draw Player Wizard '@' inside a crisp framed obsidian badge snapped to exact integer pixel edges
    const clampedPlayerCol = Math.max(0, Math.min(cols - 1, playerCol))
    const clampedPlayerRow = Math.max(0, Math.min(rows - 1, playerRow))
    const ppx = colCenters[clampedPlayerCol]
    const ppy = rowCenters[clampedPlayerRow]
    const pPad = cellW <= 6 ? 2 : Math.max(1, Math.round(cellW * 0.16))
    const pbx = colEdges[clampedPlayerCol] - pPad
    const pby = rowEdges[clampedPlayerRow] - pPad
    const pbw = colEdges[clampedPlayerCol + 1] - colEdges[clampedPlayerCol] + pPad * 2
    const pbh = rowEdges[clampedPlayerRow + 1] - rowEdges[clampedPlayerRow] + pPad * 2
    ctx.fillStyle = cssFromRgb(6, 10, 20)
    ctx.fillRect(pbx, pby, pbw, pbh)
    ctx.strokeStyle =
      entities.player.castFlash > 0
        ? cssFromRgb(255, 196, 72)
        : cssFromRgb(PLAYER_AURA_COLOR.r, PLAYER_AURA_COLOR.g, PLAYER_AURA_COLOR.b)
    ctx.lineWidth = 1
    ctx.strokeRect(pbx + 0.5, pby + 0.5, pbw - 1, pbh - 1)
    ctx.fillStyle = cssFromRgb(PLAYER_COLOR.r, PLAYER_COLOR.g, PLAYER_COLOR.b)
    ctx.fillText('@', ppx, ppy)

    // 13. Short crisp role labels beneath each active wizard
    ctx.font = labelFont
    const padX = Math.max(3, Math.round(cellW * 0.35))
    const pillH = Math.max(10, Math.round(cellH * 0.85))
    const charEstW = Math.max(cellW * 0.68, labelFontPx * 0.6)
    for (let i = 0; i < entities.agents.length; i++) {
      const ag = entities.agents[i]
      if (!ag.active) continue
      const ax = Math.max(0, Math.min(cols - 1, Math.round(ag.x)))
      const ay = Math.max(0, Math.min(rows - 1, Math.round(ag.y)))
      const label = ag.def.label
      const estW = Math.round(label.length * charEstW) + padX * 2
      const rawLx = colCenters[ax]
      const rawLy =
        (ay + 1 < rows ? rowCenters[ay + 1] : Math.round((ay + 1) * cellH + cellH * 0.53)) + 2
      const lx = Math.round(
        Math.max(estW * 0.5 + 2, Math.min(canvasW - estW * 0.5 - 2, rawLx)),
      )
      const ly = Math.round(Math.min(canvasH - pillH * 0.5 - 2, rawLy))

      ctx.globalAlpha = 0.72
      ctx.fillStyle = cssFromRgb(6, 10, 18)
      ctx.fillRect(Math.round(lx - estW * 0.5), Math.round(ly - pillH * 0.5), estW, pillH)
      ctx.globalAlpha = 1

      const isErr = ag.status === 'error'
      ctx.fillStyle = isErr
        ? cssFromRgb(ERROR_COLOR.r, ERROR_COLOR.g, ERROR_COLOR.b)
        : cssFromRgb(
            Math.min(255, ag.rgb.r + 30),
            Math.min(255, ag.rgb.g + 30),
            Math.min(255, ag.rgb.b + 30),
          )
      ctx.fillText(label, lx, ly)
    }
  }

  const clientToCell: WorldRenderer['clientToCell'] = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0 || cellW <= 0 || cellH <= 0) return null
    const localX = clientX - rect.left
    const localY = clientY - rect.top
    if (localX < 0 || localX > rect.width || localY < 0 || localY > rect.height) return null
    const physX = (localX / rect.width) * canvasW
    const physY = (localY / rect.height) * canvasH
    const x = Math.max(0, Math.min(cols - 1, Math.floor(physX / cellW)))
    const y = Math.max(0, Math.min(rows - 1, Math.floor(physY / cellH)))
    return { x, y }
  }

  return {
    resize,
    render,
    clientToCell,
    getMetrics(): RendererMetrics {
      return { cols, rows, cellW, cellH, canvasW, canvasH, dpr }
    },
    destroy(): void {
      glowCanvas.width = 0
      glowCanvas.height = 0
    },
  }
}
