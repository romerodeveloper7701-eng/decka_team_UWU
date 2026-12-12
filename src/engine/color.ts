import type { Rgb } from './types'

export interface BiomePalette {
  readonly bgGround: Rgb
  readonly bgTree: Rgb
  readonly bgWater: Rgb
  readonly bgWaterDeep: Rgb
  readonly bgSanctuary: Rgb
  readonly bgRuin: Rgb
  readonly bgBurn: Rgb
  readonly grassLow: Rgb
  readonly grassHigh: Rgb
  readonly grassTuft: Rgb
  readonly pathLow: Rgb
  readonly pathHigh: Rgb
  readonly shore: Rgb
  readonly sanctuary: Rgb
  readonly ruinFloor: Rgb
  readonly treeDark: Rgb
  readonly treeLight: Rgb
  readonly rockDark: Rgb
  readonly rockLight: Rgb
  readonly ruinWall: Rgb
  readonly ruinMoss: Rgb
  readonly waterWave: Rgb
  readonly waterSky: Rgb
  readonly waterFoam: Rgb
  readonly cloud: Rgb
  readonly burnAsh: Rgb
  readonly burnChar: Rgb
}

export const DAY_PALETTE: BiomePalette = {
  bgGround: { r: 12, g: 24, b: 17 },
  bgTree: { r: 8, g: 19, b: 13 },
  bgWater: { r: 14, g: 46, b: 74 },
  bgWaterDeep: { r: 10, g: 34, b: 58 },
  bgSanctuary: { r: 24, g: 29, b: 24 },
  bgRuin: { r: 21, g: 27, b: 31 },
  bgBurn: { r: 22, g: 18, b: 17 },
  grassLow: { r: 30, g: 76, b: 44 },
  grassHigh: { r: 126, g: 212, b: 112 },
  grassTuft: { r: 94, g: 196, b: 96 },
  pathLow: { r: 112, g: 98, b: 70 },
  pathHigh: { r: 198, g: 178, b: 132 },
  shore: { r: 188, g: 174, b: 126 },
  sanctuary: { r: 196, g: 176, b: 124 },
  ruinFloor: { r: 122, g: 138, b: 148 },
  treeDark: { r: 26, g: 88, b: 48 },
  treeLight: { r: 78, g: 172, b: 86 },
  rockDark: { r: 108, g: 120, b: 132 },
  rockLight: { r: 176, g: 190, b: 202 },
  ruinWall: { r: 168, g: 178, b: 186 },
  ruinMoss: { r: 112, g: 164, b: 124 },
  waterWave: { r: 94, g: 196, b: 234 },
  waterSky: { r: 122, g: 206, b: 244 },
  waterFoam: { r: 196, g: 240, b: 255 },
  cloud: { r: 226, g: 240, b: 255 },
  burnAsh: { r: 138, g: 124, b: 114 },
  burnChar: { r: 92, g: 82, b: 78 },
}

export const NIGHT_PALETTE: BiomePalette = {
  bgGround: { r: 10, g: 18, b: 32 },
  bgTree: { r: 6, g: 13, b: 24 },
  bgWater: { r: 13, g: 32, b: 64 },
  bgWaterDeep: { r: 8, g: 20, b: 44 },
  bgSanctuary: { r: 18, g: 26, b: 46 },
  bgRuin: { r: 16, g: 24, b: 42 },
  bgBurn: { r: 14, g: 12, b: 16 },
  grassLow: { r: 28, g: 66, b: 82 },
  grassHigh: { r: 84, g: 148, b: 164 },
  grassTuft: { r: 62, g: 130, b: 144 },
  pathLow: { r: 64, g: 78, b: 104 },
  pathHigh: { r: 132, g: 152, b: 186 },
  shore: { r: 118, g: 140, b: 172 },
  sanctuary: { r: 146, g: 164, b: 204 },
  ruinFloor: { r: 112, g: 136, b: 174 },
  treeDark: { r: 24, g: 64, b: 70 },
  treeLight: { r: 84, g: 146, b: 154 },
  rockDark: { r: 84, g: 102, b: 134 },
  rockLight: { r: 158, g: 182, b: 218 },
  ruinWall: { r: 178, g: 202, b: 238 },
  ruinMoss: { r: 96, g: 168, b: 172 },
  waterWave: { r: 88, g: 148, b: 208 },
  waterSky: { r: 66, g: 112, b: 176 },
  waterFoam: { r: 172, g: 218, b: 255 },
  cloud: { r: 110, g: 132, b: 180 },
  burnAsh: { r: 110, g: 104, b: 114 },
  burnChar: { r: 76, g: 70, b: 78 },
}

export const PLAYER_COLOR: Rgb = { r: 255, g: 255, b: 255 }
export const PLAYER_AURA_COLOR: Rgb = { r: 76, g: 224, b: 255 }
export const MOON_COLOR: Rgb = { r: 232, g: 244, b: 255 }
export const STAR_COLOR: Rgb = { r: 196, g: 222, b: 255 }
export const ERROR_COLOR: Rgb = { r: 255, g: 72, b: 72 }
export const DONE_COLOR: Rgb = { r: 110, g: 245, b: 170 }

export function parseHexColor(hex: string): Rgb {
  const clean = hex.trim().replace(/^#/, '')
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return { r, g, b }
    }
  } else if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return { r, g, b }
    }
  }
  return { r: 255, g: 255, b: 255 }
}

/** Mutable RGB scratch slot to avoid per-frame object allocations */
export interface MutableRgb {
  r: number
  g: number
  b: number
}

export interface BlendedPalette {
  bgGround: MutableRgb
  bgTree: MutableRgb
  bgWater: MutableRgb
  bgWaterDeep: MutableRgb
  bgSanctuary: MutableRgb
  bgRuin: MutableRgb
  bgBurn: MutableRgb
  grassLow: MutableRgb
  grassHigh: MutableRgb
  grassTuft: MutableRgb
  pathLow: MutableRgb
  pathHigh: MutableRgb
  shore: MutableRgb
  sanctuary: MutableRgb
  ruinFloor: MutableRgb
  treeDark: MutableRgb
  treeLight: MutableRgb
  rockDark: MutableRgb
  rockLight: MutableRgb
  ruinWall: MutableRgb
  ruinMoss: MutableRgb
  waterWave: MutableRgb
  waterSky: MutableRgb
  waterFoam: MutableRgb
  cloud: MutableRgb
  burnAsh: MutableRgb
  burnChar: MutableRgb
}

function makeMutable(src: Rgb): MutableRgb {
  return { r: src.r, g: src.g, b: src.b }
}

export function createBlendedPalette(): BlendedPalette {
  return {
    bgGround: makeMutable(DAY_PALETTE.bgGround),
    bgTree: makeMutable(DAY_PALETTE.bgTree),
    bgWater: makeMutable(DAY_PALETTE.bgWater),
    bgWaterDeep: makeMutable(DAY_PALETTE.bgWaterDeep),
    bgSanctuary: makeMutable(DAY_PALETTE.bgSanctuary),
    bgRuin: makeMutable(DAY_PALETTE.bgRuin),
    bgBurn: makeMutable(DAY_PALETTE.bgBurn),
    grassLow: makeMutable(DAY_PALETTE.grassLow),
    grassHigh: makeMutable(DAY_PALETTE.grassHigh),
    grassTuft: makeMutable(DAY_PALETTE.grassTuft),
    pathLow: makeMutable(DAY_PALETTE.pathLow),
    pathHigh: makeMutable(DAY_PALETTE.pathHigh),
    shore: makeMutable(DAY_PALETTE.shore),
    sanctuary: makeMutable(DAY_PALETTE.sanctuary),
    ruinFloor: makeMutable(DAY_PALETTE.ruinFloor),
    treeDark: makeMutable(DAY_PALETTE.treeDark),
    treeLight: makeMutable(DAY_PALETTE.treeLight),
    rockDark: makeMutable(DAY_PALETTE.rockDark),
    rockLight: makeMutable(DAY_PALETTE.rockLight),
    ruinWall: makeMutable(DAY_PALETTE.ruinWall),
    ruinMoss: makeMutable(DAY_PALETTE.ruinMoss),
    waterWave: makeMutable(DAY_PALETTE.waterWave),
    waterSky: makeMutable(DAY_PALETTE.waterSky),
    waterFoam: makeMutable(DAY_PALETTE.waterFoam),
    cloud: makeMutable(DAY_PALETTE.cloud),
    burnAsh: makeMutable(DAY_PALETTE.burnAsh),
    burnChar: makeMutable(DAY_PALETTE.burnChar),
  }
}

function lerpInto(out: MutableRgb, a: Rgb, b: Rgb, t: number, duskBoostR = 0, duskBoostG = 0, duskBoostB = 0): void {
  const inv = 1 - t
  const r = a.r * inv + b.r * t + duskBoostR
  const g = a.g * inv + b.g * t + duskBoostG
  const bl = a.b * inv + b.b * t + duskBoostB
  out.r = r < 0 ? 0 : r > 255 ? 255 : r
  out.g = g < 0 ? 0 : g > 255 ? 255 : g
  out.b = bl < 0 ? 0 : bl > 255 ? 255 : bl
}

/** Updates BlendedPalette in place with a subtle sunset/twilight warmth around nightLevel = 0.5 */
export function updateBlendedPalette(out: BlendedPalette, nightLevel: number): void {
  const dusk = Math.sin(nightLevel * Math.PI)
  const warmR = dusk * 18
  const warmG = dusk * 5
  const warmB = dusk * 12

  lerpInto(out.bgGround, DAY_PALETTE.bgGround, NIGHT_PALETTE.bgGround, nightLevel, dusk * 5, 0, dusk * 4)
  lerpInto(out.bgTree, DAY_PALETTE.bgTree, NIGHT_PALETTE.bgTree, nightLevel, dusk * 3, 0, dusk * 3)
  lerpInto(out.bgWater, DAY_PALETTE.bgWater, NIGHT_PALETTE.bgWater, nightLevel, dusk * 10, dusk * 2, dusk * 10)
  lerpInto(out.bgWaterDeep, DAY_PALETTE.bgWaterDeep, NIGHT_PALETTE.bgWaterDeep, nightLevel, dusk * 6, 0, dusk * 8)
  lerpInto(out.bgSanctuary, DAY_PALETTE.bgSanctuary, NIGHT_PALETTE.bgSanctuary, nightLevel, dusk * 6, dusk * 2, dusk * 4)
  lerpInto(out.bgRuin, DAY_PALETTE.bgRuin, NIGHT_PALETTE.bgRuin, nightLevel, dusk * 4, 0, dusk * 6)
  lerpInto(out.bgBurn, DAY_PALETTE.bgBurn, NIGHT_PALETTE.bgBurn, nightLevel)

  lerpInto(out.grassLow, DAY_PALETTE.grassLow, NIGHT_PALETTE.grassLow, nightLevel, warmR * 0.4, 0, warmB * 0.3)
  lerpInto(out.grassHigh, DAY_PALETTE.grassHigh, NIGHT_PALETTE.grassHigh, nightLevel, warmR * 0.7, warmG * 0.4, warmB * 0.2)
  lerpInto(out.grassTuft, DAY_PALETTE.grassTuft, NIGHT_PALETTE.grassTuft, nightLevel, warmR * 0.5, warmG * 0.3, warmB * 0.2)
  lerpInto(out.pathLow, DAY_PALETTE.pathLow, NIGHT_PALETTE.pathLow, nightLevel, warmR * 0.5, warmG * 0.3, 0)
  lerpInto(out.pathHigh, DAY_PALETTE.pathHigh, NIGHT_PALETTE.pathHigh, nightLevel, warmR * 0.6, warmG * 0.3, 0)
  lerpInto(out.shore, DAY_PALETTE.shore, NIGHT_PALETTE.shore, nightLevel, warmR * 0.6, warmG * 0.3, 0)
  lerpInto(out.sanctuary, DAY_PALETTE.sanctuary, NIGHT_PALETTE.sanctuary, nightLevel, warmR * 0.5, warmG * 0.3, 0)
  lerpInto(out.ruinFloor, DAY_PALETTE.ruinFloor, NIGHT_PALETTE.ruinFloor, nightLevel, warmR * 0.3, 0, warmB * 0.4)
  lerpInto(out.treeDark, DAY_PALETTE.treeDark, NIGHT_PALETTE.treeDark, nightLevel, warmR * 0.3, 0, warmB * 0.3)
  lerpInto(out.treeLight, DAY_PALETTE.treeLight, NIGHT_PALETTE.treeLight, nightLevel, warmR * 0.5, warmG * 0.2, warmB * 0.2)
  lerpInto(out.rockDark, DAY_PALETTE.rockDark, NIGHT_PALETTE.rockDark, nightLevel, warmR * 0.3, 0, warmB * 0.4)
  lerpInto(out.rockLight, DAY_PALETTE.rockLight, NIGHT_PALETTE.rockLight, nightLevel, warmR * 0.4, 0, warmB * 0.4)
  lerpInto(out.ruinWall, DAY_PALETTE.ruinWall, NIGHT_PALETTE.ruinWall, nightLevel, warmR * 0.4, warmG * 0.2, warmB * 0.4)
  lerpInto(out.ruinMoss, DAY_PALETTE.ruinMoss, NIGHT_PALETTE.ruinMoss, nightLevel, warmR * 0.2, 0, warmB * 0.2)
  lerpInto(out.waterWave, DAY_PALETTE.waterWave, NIGHT_PALETTE.waterWave, nightLevel, warmR * 0.9, warmG * 0.4, warmB * 0.6)
  lerpInto(out.waterSky, DAY_PALETTE.waterSky, NIGHT_PALETTE.waterSky, nightLevel, warmR * 1.1, warmG * 0.4, warmB * 0.8)
  lerpInto(out.waterFoam, DAY_PALETTE.waterFoam, NIGHT_PALETTE.waterFoam, nightLevel, warmR * 0.8, warmG * 0.4, warmB * 0.5)
  lerpInto(out.cloud, DAY_PALETTE.cloud, NIGHT_PALETTE.cloud, nightLevel, warmR * 1.2, warmG * 0.3, warmB * 0.6)
  lerpInto(out.burnAsh, DAY_PALETTE.burnAsh, NIGHT_PALETTE.burnAsh, nightLevel)
  lerpInto(out.burnChar, DAY_PALETTE.burnChar, NIGHT_PALETTE.burnChar, nightLevel)
}

const colorCache = new Map<number, string>()
const MAX_CACHE_SIZE = 16384

/** Quantizes RGB to 6 bits per channel (step 4) and returns an integer key + cached CSS color string */
export function quantizeRgbKey(r: number, g: number, b: number): number {
  const ri = r <= 0 ? 0 : r >= 255 ? 252 : (r | 0) & 0xfc
  const gi = g <= 0 ? 0 : g >= 255 ? 252 : (g | 0) & 0xfc
  const bi = b <= 0 ? 0 : b >= 255 ? 252 : (b | 0) & 0xfc
  return (ri << 10) | (gi << 4) | (bi >> 2)
}

export function cssFromKey(key: number): string {
  const cached = colorCache.get(key)
  if (cached !== undefined) return cached
  if (colorCache.size >= MAX_CACHE_SIZE) {
    colorCache.clear()
  }
  const r = (key >> 10) & 0xfc
  const g = (key >> 4) & 0xfc
  const b = (key << 2) & 0xfc
  const str = `rgb(${r},${g},${b})`
  colorCache.set(key, str)
  return str
}

export function cssFromRgb(r: number, g: number, b: number): string {
  return cssFromKey(quantizeRgbKey(r, g, b))
}
