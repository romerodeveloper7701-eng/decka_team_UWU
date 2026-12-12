import type { AgentStatus, RoleDef, RoleId, SpellKind } from '../contracts'

export const DEFAULT_COLS = 112
export const DEFAULT_ROWS = 42

export const LUMINANCE_RAMP = ' .:-=+*#%@'
export const RAMP_CHARS: readonly string[] = [' ', '.', ':', '-', '=', '+', '*', '#', '%', '@']
export const GRASS_CHARS: readonly string[] = [',', "'", '"', '/']
export const WATER_CHARS: readonly string[] = ['~', '=']
export const BURN_CHARS: readonly string[] = ['_', '.']
export const OBSTACLE_CHARS: readonly string[] = ['#', '@', '%', '&']
export const TREE_CANOPY_CHARS: readonly string[] = ['&', '%', '#', '@']
export const ROCK_CHARS: readonly string[] = ['#', '%', '&', '@']
export const RUIN_CHARS: readonly string[] = ['#', '%', '@', '&']
export const CLOUD_CHARS: readonly string[] = ['.', ':', '~', '-', 'o']
export const STAR_CHARS: readonly string[] = ['.', '+', '*', '.']
export const FIREFLY_CHARS: readonly string[] = ['.', '*', '+']

export const TileType = {
  GRASS: 0,
  PATH: 1,
  SHORE: 2,
  WATER: 3,
  TREE: 4,
  ROCK: 5,
  RUIN_WALL: 6,
  RUIN_FLOOR: 7,
  SANCTUARY_FLOOR: 8,
} as const

export type TileTypeValue = (typeof TileType)[keyof typeof TileType]

export const ReflectKind = {
  NONE: 0,
  TREE: 1,
  ROCK: 2,
  RUIN: 3,
} as const

export const MAX_PARTICLES = 320
export const MAX_PROJECTILES = 36
export const MAX_SHOCKWAVES = 28
export const MAX_LIGHTS = 128
export const MAX_EMISSIVE = 1024
export const NUM_FIREFLIES = 22
export const NUM_CLOUDS = 5
export const NUM_STARS = 44

export const DAY_NIGHT_TRANSITION_SEC = 1.5

export interface Rgb {
  readonly r: number
  readonly g: number
  readonly b: number
}

export interface AgentEntity {
  readonly role: RoleId
  readonly def: RoleDef
  readonly rgb: Rgb
  readonly homeX: number
  readonly homeY: number
  x: number
  y: number
  targetX: number
  targetY: number
  moveTimer: number
  phase: number
  status: AgentStatus
  active: boolean
  /** Positive when receiving a spell or actively pulsing */
  pulseTimer: number
  pulseR: number
  pulseG: number
  pulseB: number
}

export interface PlayerEntity {
  x: number
  y: number
  dirX: number
  dirY: number
  spellCooldown: number
  castFlash: number
  /** Active click-to-move marker */
  markerX: number
  markerY: number
  markerTimer: number
  /** Pathfinding waypoints stored in flat reusable arrays */
  pathLen: number
  pathIndex: number
}

export interface CloudEntity {
  x: number
  y: number
  rx: number
  ry: number
  speed: number
  density: number
  seed: number
}

export interface FireflyEntity {
  x: number
  y: number
  vx: number
  vy: number
  phase: number
  freq: number
  driftAngle: number
  driftTimer: number
  r: number
  g: number
  b: number
}

export interface StarEntity {
  x: number
  y: number
  /** Corresponding lake reflection coordinates (if over/mapped to lake) */
  inLake: boolean
  phase: number
  freq: number
  charIdx: number
  brightness: number
}

export interface Particle {
  active: boolean
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  char: string
  r: number
  g: number
  b: number
  emissive: boolean
  glowSize: number
  lightRadius: number
}

export interface Projectile {
  active: boolean
  isPlayer: boolean
  role: RoleId | null
  targetRole: RoleId | null
  kind: SpellKind
  startX: number
  startY: number
  ctrlX: number
  ctrlY: number
  endX: number
  endY: number
  x: number
  y: number
  prevX: number
  prevY: number
  t: number
  duration: number
  r: number
  g: number
  b: number
  trailTimer: number
  scorch: boolean
}

export interface Shockwave {
  active: boolean
  x: number
  y: number
  radius: number
  maxRadius: number
  life: number
  maxLife: number
  r: number
  g: number
  b: number
  scorch: boolean
  kind: SpellKind
}

export interface LightPool {
  count: number
  readonly x: Float32Array
  readonly y: Float32Array
  readonly radius: Float32Array
  readonly intensity: Float32Array
  readonly r: Float32Array
  readonly g: Float32Array
  readonly b: Float32Array
}

export interface EmissivePool {
  count: number
  readonly x: Int16Array
  readonly y: Int16Array
  readonly char: string[]
  readonly r: Uint8Array
  readonly g: Uint8Array
  readonly b: Uint8Array
  readonly glowSize: Float32Array
  readonly glowAlpha: Float32Array
  readonly drawGlyph: Uint8Array
}

export function createLightPool(): LightPool {
  return {
    count: 0,
    x: new Float32Array(MAX_LIGHTS),
    y: new Float32Array(MAX_LIGHTS),
    radius: new Float32Array(MAX_LIGHTS),
    intensity: new Float32Array(MAX_LIGHTS),
    r: new Float32Array(MAX_LIGHTS),
    g: new Float32Array(MAX_LIGHTS),
    b: new Float32Array(MAX_LIGHTS),
  }
}

export function pushLight(
  pool: LightPool,
  x: number,
  y: number,
  radius: number,
  intensity: number,
  r: number,
  g: number,
  b: number,
): void {
  const i = pool.count
  if (i >= MAX_LIGHTS) return
  pool.x[i] = x
  pool.y[i] = y
  pool.radius[i] = radius
  pool.intensity[i] = intensity
  pool.r[i] = r
  pool.g[i] = g
  pool.b[i] = b
  pool.count = i + 1
}

export function createEmissivePool(): EmissivePool {
  const char: string[] = new Array<string>(MAX_EMISSIVE)
  for (let i = 0; i < MAX_EMISSIVE; i++) char[i] = ' '
  return {
    count: 0,
    x: new Int16Array(MAX_EMISSIVE),
    y: new Int16Array(MAX_EMISSIVE),
    char,
    r: new Uint8Array(MAX_EMISSIVE),
    g: new Uint8Array(MAX_EMISSIVE),
    b: new Uint8Array(MAX_EMISSIVE),
    glowSize: new Float32Array(MAX_EMISSIVE),
    glowAlpha: new Float32Array(MAX_EMISSIVE),
    drawGlyph: new Uint8Array(MAX_EMISSIVE),
  }
}

export function pushEmissive(
  pool: EmissivePool,
  x: number,
  y: number,
  char: string,
  r: number,
  g: number,
  b: number,
  glowSize: number,
  glowAlpha: number,
  drawGlyph = 1,
): void {
  const i = pool.count
  if (i >= MAX_EMISSIVE) return
  pool.x[i] = x
  pool.y[i] = y
  pool.char[i] = char
  pool.r[i] = r < 0 ? 0 : r > 255 ? 255 : r | 0
  pool.g[i] = g < 0 ? 0 : g > 255 ? 255 : g | 0
  pool.b[i] = b < 0 ? 0 : b > 255 ? 255 : b | 0
  pool.glowSize[i] = glowSize
  pool.glowAlpha[i] = glowAlpha
  pool.drawGlyph[i] = drawGlyph
  pool.count = i + 1
}
