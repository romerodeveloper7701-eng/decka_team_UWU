import type { RoleDef } from '../contracts'
import { DEFAULT_COLS, DEFAULT_ROWS, ReflectKind, TileType } from './types'

/** Deterministic fast PRNG (Mulberry32) */
function createRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Deterministic integer hash in [0, 255] */
function cellHash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0
  h = ((h ^ (h >>> 13)) * 1274126177) | 0
  return (h ^ (h >>> 16)) & 0xff
}

/** Smooth pseudo-noise in [0, 1] for organic clusters and terrain tinting */
function valueNoise2D(x: number, y: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const aa = cellHash(xi, yi) / 255
  const ba = cellHash(xi + 1, yi) / 255
  const ab = cellHash(xi, yi + 1) / 255
  const bb = cellHash(xi + 1, yi + 1) / 255
  const x1 = aa + (ba - aa) * u
  const x2 = ab + (bb - ab) * u
  return x1 + (x2 - x1) * v
}

export interface WorldMap {
  readonly cols: number
  readonly rows: number
  readonly size: number
  /** Visual Y-to-X aspect ratio of a cell (~1.5 on 112x42 in 16:9) */
  readonly aspectY: number
  readonly tiles: Uint8Array
  readonly solid: Uint8Array
  readonly variant: Uint8Array
  readonly grassTuft: Uint8Array
  readonly elevation: Float32Array
  /** Burn level per cell: 0 = healthy, 1 = freshly charred */
  readonly burn: Float32Array
  /** Regeneration time in seconds (10..20 s per cell) */
  readonly burnDuration: Float32Array
  /** Precomputed vertical reflection from north of the lake */
  readonly lakeReflectKind: Uint8Array
  readonly lakeReflectDist: Uint8Array
  /** Center of the lake for moon/sky reflection */
  readonly lakeCenterX: number
  readonly lakeCenterY: number
  readonly lakeRx: number
  readonly lakeRy: number
  /** Moon sky anchor (northern horizon aligned above the lake) */
  readonly moonX: number
  readonly moonY: number
  /** Safe starting cell for the player wizard */
  readonly playerStartX: number
  readonly playerStartY: number
  /** Reusable lighting & shadow buffers */
  readonly lumBuf: Float32Array
  readonly dynLum: Float32Array
  readonly lightR: Float32Array
  readonly lightG: Float32Array
  readonly lightB: Float32Array
  readonly cloudShadow: Float32Array
  /** Reusable BFS pathfinding buffers */
  readonly pathX: Int16Array
  readonly pathY: Int16Array
  burnedCells: number
  hasBurn: boolean
  isWalkable(col: number, row: number): boolean
  scorchArea(cx: number, cy: number, radius: number, intensity: number): void
  updateBurn(dt: number): void
  findPath(startX: number, startY: number, goalX: number, goalY: number): number
}

const DIR8_X = [1, -1, 0, 0, 1, -1, 1, -1]
const DIR8_Y = [0, 0, 1, -1, 1, 1, -1, -1]

export function createWorldMap(
  cols: number,
  rows: number,
  roles: readonly RoleDef[],
): WorldMap {
  const size = cols * rows
  const aspectY = (cols / rows) / (16 / 9)
  const scaleX = cols / DEFAULT_COLS
  const scaleY = rows / DEFAULT_ROWS

  const tiles = new Uint8Array(size)
  const solid = new Uint8Array(size)
  const variant = new Uint8Array(size)
  const grassTuft = new Uint8Array(size)
  const elevation = new Float32Array(size)
  const burn = new Float32Array(size)
  const burnDuration = new Float32Array(size)
  const lakeReflectKind = new Uint8Array(size)
  const lakeReflectDist = new Uint8Array(size)

  const lumBuf = new Float32Array(size)
  const dynLum = new Float32Array(size)
  const lightR = new Float32Array(size)
  const lightG = new Float32Array(size)
  const lightB = new Float32Array(size)
  const cloudShadow = new Float32Array(size)

  const bfsQueue = new Int32Array(size)
  const bfsParent = new Int32Array(size)
  const bfsVisited = new Uint32Array(size)
  const pathX = new Int16Array(size)
  const pathY = new Int16Array(size)
  let bfsStamp = 1

  const rng = createRng(20261212)

  const sx = (x: number): number => Math.round(x * scaleX)
  const sy = (y: number): number => Math.round(y * scaleY)
  const inBounds = (x: number, y: number): boolean => x >= 0 && x < cols && y >= 0 && y < rows
  const idxOf = (x: number, y: number): number => y * cols + x

  // 1. Initialize base meadow, deterministic variants, grass tufts, and burn regen times (10..20s)
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = idxOf(x, y)
      const h = cellHash(x, y)
      tiles[i] = TileType.GRASS
      solid[i] = 0
      variant[i] = h
      const n = valueNoise2D(x * 0.14, y * 0.22)
      elevation[i] = n
      // Lush meadow tufts (~44% of grass cells grouped organically)
      grassTuft[i] = n * 0.65 + (h / 255) * 0.35 > 0.53 ? 1 : 0
      // Progressive grass regeneration duration between 10s and 20s
      burnDuration[i] = 10 + (h / 255) * 10
    }
  }

  // Locate key stations (fallback to default coordinates if custom roles omit one)
  const centerX = Math.floor(cols * 0.5)
  const centerY = Math.round(20 * scaleY)
  const orchDef = roles.find((r) => r.id === 'hackathon-orchestrator')
  const orchX = orchDef ? clampInt(orchDef.station.x, 2, cols - 3) : centerX
  const orchY = orchDef ? clampInt(orchDef.station.y, 2, rows - 3) : centerY

  const valDef = roles.find((r) => r.id === 'independent-validator')
  const valX = valDef ? clampInt(valDef.station.x, 4, cols - 5) : sx(93)
  const valY = valDef ? clampInt(valDef.station.y, 4, rows - 5) : sy(9)

  // 2. Carve organic Reflective Lake (cols ~27..45, rows ~15..27 on default 112x42)
  const lakeCenterX = 36 * scaleX
  const lakeCenterY = 21 * scaleY
  const lakeRx = 9.3 * scaleX
  const lakeRy = 5.7 * scaleY
  const moonX = Math.round(lakeCenterX)
  const moonY = Math.max(1, Math.round(2 * scaleY))

  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const dx = (x - lakeCenterX) / lakeRx
      const dy = (y - lakeCenterY) / lakeRy
      const angle = Math.atan2(dy, dx)
      const wobble = 0.08 * Math.sin(angle * 3 + 0.6) + 0.06 * Math.cos(angle * 2 - 0.9)
      const dist = Math.hypot(dx, dy) + wobble
      if (dist <= 1.0) {
        const i = idxOf(x, y)
        tiles[i] = TileType.WATER
        solid[i] = 1
        grassTuft[i] = 0
      } else if (dist <= 1.16) {
        const i = idxOf(x, y)
        tiles[i] = TileType.SHORE
        solid[i] = 0
        grassTuft[i] = 0
      }
    }
  }

  // 3. Central Arcane Sanctuary around Orchestrator (56, 20)
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const d = Math.hypot(x - orchX, (y - orchY) * aspectY)
      if (d <= 5.8 * scaleX) {
        const i = idxOf(x, y)
        if (tiles[i] !== TileType.WATER) {
          tiles[i] = TileType.SANCTUARY_FLOOR
          solid[i] = 0
          grassTuft[i] = 0
        }
      }
    }
  }

  // Helper to paint a gentle walkable meadow path between two points (bending around lake)
  const paintPath = (x0: number, y0: number, x1: number, y1: number, bendX = 0, bendY = 0): void => {
    const steps = Math.max(16, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2))
    const mx = (x0 + x1) * 0.5 + bendX
    const my = (y0 + y1) * 0.5 + bendY
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      const omt = 1 - t
      const px = omt * omt * x0 + 2 * omt * t * mx + t * t * x1
      const py = omt * omt * y0 + 2 * omt * t * my + t * t * y1
      const cx = Math.round(px)
      const cy = Math.round(py)
      for (let oy = 0; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const nx = cx + ox
          const ny = cy + oy
          if (!inBounds(nx, ny)) continue
          const i = idxOf(nx, ny)
          if (tiles[i] === TileType.GRASS && (ox === 0 || oy === 0)) {
            tiles[i] = TileType.PATH
            grassTuft[i] = 0
          }
        }
      }
    }
  }

  // Connect central sanctuary to every outer station (curving cleanly around the lake)
  for (const r of roles) {
    if (r.id === 'hackathon-orchestrator') continue
    const rx = clampInt(r.station.x, 2, cols - 3)
    const ry = clampInt(r.station.y, 2, rows - 3)
    if (rx < lakeCenterX && ry < lakeCenterY) {
      // Planificador (top-left): curve north of the lake
      paintPath(orchX, orchY, rx, ry, 2 * scaleX, -6 * scaleY)
    } else if (rx < lakeCenterX && ry > lakeCenterY) {
      // Ingeniero (bottom-left): curve south of the lake
      paintPath(orchX, orchY, rx, ry, 2 * scaleX, 6 * scaleY)
    } else {
      paintPath(orchX, orchY, rx, ry)
    }
  }

  // 4. Stone Ruins surrounding the Independent Validator station (93, 9)
  const ruinHalfW = Math.max(5, Math.round(7.5 * scaleX))
  const ruinHalfH = Math.max(3, Math.round(4.5 * scaleY))

  for (let dy = -ruinHalfH - 1; dy <= ruinHalfH + 1; dy++) {
    for (let dx = -ruinHalfW - 1; dx <= ruinHalfW + 1; dx++) {
      const x = valX + dx
      const y = valY + dy
      if (!inBounds(x, y)) continue
      const i = idxOf(x, y)
      if (tiles[i] === TileType.WATER) continue

      const absX = Math.abs(dx)
      const absY = Math.abs(dy)
      const insideFloor = absX <= ruinHalfW && absY <= ruinHalfH
      const onOuterX = absX === ruinHalfW || absX === ruinHalfW + 1
      const onOuterY = absY === ruinHalfH || absY === ruinHalfH + 1

      if (insideFloor) {
        tiles[i] = TileType.RUIN_FLOOR
        solid[i] = 0
        grassTuft[i] = 0
      }

      if ((onOuterX && absY <= ruinHalfH + 1) || (onOuterY && absX <= ruinHalfW + 1)) {
        // Leave wide western and southern archways for smooth entry/exit
        const westGate = dx < 0 && absY <= 1
        const southGate = dy > 0 && absX <= 2
        // Natural crumbled gaps along north & east walls
        const northBreach = dy < 0 && (dx === -2 || dx === 3)
        const eastBreach = dx > 0 && dy === -1
        const outerRimSkip =
          (absX === ruinHalfW + 1 || absY === ruinHalfH + 1) &&
          (cellHash(x * 3, y * 5) & 3) !== 0

        if (!westGate && !southGate && !northBreach && !eastBreach && !outerRimSkip) {
          tiles[i] = TileType.RUIN_WALL
          solid[i] = 1
          grassTuft[i] = 0
        }
      }
    }
  }

  // Add two atmospheric ancient stone pillars flanking the ruin approach & a tiny southwest monolith
  const placeCluster = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    tile: number,
    density: number,
  ): void => {
    for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) {
      for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx++) {
        const x = Math.round(cx + dx)
        const y = Math.round(cy + dy)
        if (!inBounds(x, y)) continue
        const nd = Math.hypot(dx / Math.max(0.6, rx), dy / Math.max(0.6, ry))
        if (nd <= 1.0 && (nd <= 0.55 || rng() < density)) {
          const i = idxOf(x, y)
          if (
            tiles[i] === TileType.GRASS ||
            tiles[i] === TileType.RUIN_FLOOR
          ) {
            tiles[i] = tile
            solid[i] = 1
            grassTuft[i] = 0
          }
        }
      }
    }
  }

  // Ruined flanking monoliths outside the Validator's ruins
  placeCluster(valX - ruinHalfW - 3, valY - 3, 1.4, 1.0, TileType.RUIN_WALL, 0.8)
  placeCluster(valX - ruinHalfW - 3, valY + 3, 1.4, 1.0, TileType.RUIN_WALL, 0.8)
  // Small ancient mossy stone arch on the southern meadow
  placeCluster(sx(35), sy(35), 2.0 * scaleX, 1.1 * scaleY, TileType.RUIN_WALL, 0.78)
  placeCluster(sx(41), sy(35), 1.6 * scaleX, 1.0 * scaleY, TileType.RUIN_WALL, 0.75)

  // 5. Lush Trees on the NORTH SHORE of the lake (casts gorgeous shimmering reflections!)
  const northShoreGroves: ReadonlyArray<readonly [number, number, number, number]> = [
    [28, 12, 2.6, 1.5],
    [33, 11, 2.8, 1.6],
    [39, 11, 2.9, 1.6],
    [44, 13, 2.3, 1.4],
  ]
  for (const [gx, gy, rx, ry] of northShoreGroves) {
    placeCluster(sx(gx), sy(gy), rx * scaleX, ry * scaleY, TileType.TREE, 0.82)
  }

  // 6. Forest Groves framing the realm edges and outer stations (preserving clearings & paths)
  const forestClusters: ReadonlyArray<readonly [number, number, number, number]> = [
    [6, 5, 3.8, 2.2],
    [13, 3, 3.0, 1.6],
    [6, 16, 3.6, 2.6],
    [7, 25, 3.4, 2.2],
    [6, 37, 3.8, 2.2],
    [15, 39, 3.2, 1.5],
    [28, 4, 3.4, 1.7],
    [52, 4, 3.2, 1.7],
    [64, 5, 3.6, 1.8],
    [74, 4, 3.0, 1.6],
    [106, 5, 3.2, 2.0],
    [106, 19, 3.4, 2.4],
    [106, 36, 3.4, 2.2],
    [82, 39, 3.5, 1.6],
    [71, 38, 2.8, 1.5],
    [25, 38, 3.0, 1.5],
    [48, 9, 2.2, 1.3],
    [75, 14, 2.5, 1.5],
    [76, 28, 2.6, 1.6],
  ]
  for (const [gx, gy, rx, ry] of forestClusters) {
    placeCluster(sx(gx), sy(gy), rx * scaleX, ry * scaleY, TileType.TREE, 0.78)
  }

  // 7. Rocky outcrops / boulders (# % & @ clusters)
  const rockClusters: ReadonlyArray<readonly [number, number, number, number]> = [
    [10, 11, 2.0, 1.2],
    [11, 29, 2.2, 1.3],
    [25, 29, 2.0, 1.2],
    [49, 30, 1.8, 1.1],
    [71, 20, 2.4, 1.4],
    [84, 21, 2.2, 1.3],
    [102, 26, 2.4, 1.4],
    [84, 31, 1.8, 1.1],
    [63, 12, 1.9, 1.1],
    [45, 39, 2.2, 1.2],
  ]
  for (const [gx, gy, rx, ry] of rockClusters) {
    placeCluster(sx(gx), sy(gy), rx * scaleX, ry * scaleY, TileType.ROCK, 0.8)
  }

  // 8. Guaranteed Walkable Safety Carve-Out around every role station, center & player start
  const playerStartX = clampInt(sx(56), 2, cols - 3)
  const playerStartY = clampInt(sy(28), 2, rows - 3)

  const clearCircle = (cx: number, cy: number, radius: number): void => {
    const rY = Math.ceil(radius / aspectY) + 1
    const rX = Math.ceil(radius) + 1
    for (let dy = -rY; dy <= rY; dy++) {
      for (let dx = -rX; dx <= rX; dx++) {
        const x = cx + dx
        const y = cy + dy
        if (!inBounds(x, y)) continue
        if (Math.hypot(dx, dy * aspectY) <= radius) {
          const i = idxOf(x, y)
          if (solid[i] === 1) {
            solid[i] = 0
            if (tiles[i] === TileType.WATER) {
              tiles[i] = TileType.SHORE
            } else if (tiles[i] === TileType.RUIN_WALL) {
              tiles[i] = TileType.RUIN_FLOOR
            } else {
              tiles[i] = TileType.GRASS
            }
          }
        }
      }
    }
  }

  clearCircle(orchX, orchY, 5.2 * scaleX)
  clearCircle(playerStartX, playerStartY, 2.6 * scaleX)
  for (const r of roles) {
    const rx = clampInt(r.station.x, 1, cols - 2)
    const ry = clampInt(r.station.y, 1, rows - 2)
    clearCircle(rx, ry, 3.8 * scaleX)
  }

  // 9. Precompute north-shore reflections for every lake water cell (O(1) lookup per frame!)
  for (let x = 0; x < cols; x++) {
    // Find northernmost water cell per column segment
    for (let y = 0; y < rows; y++) {
      const i = idxOf(x, y)
      if (tiles[i] !== TileType.WATER) continue

      // Walk north to find the waterline edge for this column
      let shoreY = y
      while (shoreY > 0 && tiles[idxOf(x, shoreY - 1)] === TileType.WATER) {
        shoreY--
      }
      const distFromNorthShore = y - shoreY + 1
      if (distFromNorthShore > 7) continue

      // Mirror upward past the shore (plus 1 cell shore tolerance)
      const sampleY = shoreY - distFromNorthShore
      const sampleY2 = sampleY - 1
      let reflected: number = ReflectKind.NONE

      if (sampleY >= 0) {
        const t = tiles[idxOf(x, sampleY)]
        if (t === TileType.TREE) reflected = ReflectKind.TREE
        else if (t === TileType.RUIN_WALL) reflected = ReflectKind.RUIN
        else if (t === TileType.ROCK) reflected = ReflectKind.ROCK
      }
      if (reflected === ReflectKind.NONE && sampleY2 >= 0) {
        const t = tiles[idxOf(x, sampleY2)]
        if (t === TileType.TREE) reflected = ReflectKind.TREE
        else if (t === TileType.RUIN_WALL) reflected = ReflectKind.RUIN
        else if (t === TileType.ROCK) reflected = ReflectKind.ROCK
      }

      lakeReflectKind[i] = reflected
      lakeReflectDist[i] = distFromNorthShore
    }
  }

  const map: WorldMap = {
    cols,
    rows,
    size,
    aspectY,
    tiles,
    solid,
    variant,
    grassTuft,
    elevation,
    burn,
    burnDuration,
    lakeReflectKind,
    lakeReflectDist,
    lakeCenterX,
    lakeCenterY,
    lakeRx,
    lakeRy,
    moonX,
    moonY,
    playerStartX,
    playerStartY,
    lumBuf,
    dynLum,
    lightR,
    lightG,
    lightB,
    cloudShadow,
    pathX,
    pathY,
    burnedCells: 0,
    hasBurn: false,

    isWalkable(col: number, row: number): boolean {
      if (col < 0 || col >= cols || row < 0 || row >= rows) return false
      return solid[row * cols + col] === 0
    },

    scorchArea(cx: number, cy: number, radius: number, intensity: number): void {
      const rX = Math.ceil(radius)
      const rY = Math.ceil(radius / aspectY)
      const minX = Math.max(0, Math.floor(cx) - rX)
      const maxX = Math.min(cols - 1, Math.ceil(cx) + rX)
      const minY = Math.max(0, Math.floor(cy) - rY)
      const maxY = Math.min(rows - 1, Math.ceil(cy) + rY)

      for (let y = minY; y <= maxY; y++) {
        const dy = (y - cy) * aspectY
        const rowOff = y * cols
        for (let x = minX; x <= maxX; x++) {
          const dx = x - cx
          const dist = Math.hypot(dx, dy)
          if (dist > radius) continue
          const i = rowOff + x
          const tile = tiles[i]
          if (
            tile === TileType.GRASS ||
            tile === TileType.PATH ||
            tile === TileType.SHORE
          ) {
            const norm = dist / (radius + 0.35)
            const falloff = Math.max(0, 1 - norm * norm * 0.78)
            const nextBurn = Math.min(1, falloff * intensity * (0.9 + (variant[i] / 255) * 0.2))
            if (nextBurn > burn[i]) {
              burn[i] = nextBurn
              map.hasBurn = true
            }
          }
        }
      }
    },

    updateBurn(dt: number): void {
      if (!map.hasBurn) {
        map.burnedCells = 0
        return
      }
      let activeCount = 0
      let anyLeft = false
      for (let i = 0; i < size; i++) {
        const b = burn[i]
        if (b > 0) {
          const next = b - dt / burnDuration[i]
          if (next <= 0.001) {
            burn[i] = 0
          } else {
            burn[i] = next
            anyLeft = true
            if (next > 0.04) activeCount++
          }
        }
      }
      map.burnedCells = activeCount
      map.hasBurn = anyLeft
    },

    findPath(startX: number, startY: number, goalX: number, goalY: number): number {
      const sx0 = clampInt(startX, 0, cols - 1)
      const sy0 = clampInt(startY, 0, rows - 1)
      let gx = clampInt(goalX, 0, cols - 1)
      let gy = clampInt(goalY, 0, rows - 1)

      // If destination is blocked (lake/tree/rock/wall), snap to nearest walkable cell
      if (solid[gy * cols + gx] !== 0) {
        let found = false
        let bestDist = Infinity
        let bestX = gx
        let bestY = gy
        for (let r = 1; r <= 12 && !found; r++) {
          for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
              if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue
              const nx = gx + dx
              const ny = gy + dy
              if (!inBounds(nx, ny)) continue
              if (solid[ny * cols + nx] === 0) {
                const d = dx * dx + dy * dy * aspectY * aspectY
                if (d < bestDist) {
                  bestDist = d
                  bestX = nx
                  bestY = ny
                  found = true
                }
              }
            }
          }
        }
        if (!found) return 0
        gx = bestX
        gy = bestY
      }

      if (sx0 === gx && sy0 === gy) return 0

      bfsStamp++
      if (bfsStamp === 0xffffffff) {
        bfsVisited.fill(0)
        bfsStamp = 1
      }

      const startIdx = sy0 * cols + sx0
      const goalIdx = gy * cols + gx

      let head = 0
      let tail = 0
      bfsQueue[tail++] = startIdx
      bfsVisited[startIdx] = bfsStamp
      bfsParent[startIdx] = -1

      let reached = false
      while (head < tail) {
        const curr = bfsQueue[head++]
        if (curr === goalIdx) {
          reached = true
          break
        }
        const cx = curr % cols
        const cy = (curr - cx) / cols

        for (let d = 0; d < 8; d++) {
          const dx = DIR8_X[d]
          const dy = DIR8_Y[d]
          const nx = cx + dx
          const ny = cy + dy
          if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue
          const nIdx = ny * cols + nx
          if (bfsVisited[nIdx] === bfsStamp || solid[nIdx] !== 0) continue
          // Prevent corner-cutting on diagonal steps
          if (dx !== 0 && dy !== 0) {
            if (solid[cy * cols + nx] !== 0 || solid[ny * cols + cx] !== 0) continue
          }
          bfsVisited[nIdx] = bfsStamp
          bfsParent[nIdx] = curr
          bfsQueue[tail++] = nIdx
        }
      }

      if (!reached) return 0

      // Reconstruct backwards into temp tail of bfsQueue (reusing allocated buffer!)
      let count = 0
      let cur = goalIdx
      while (cur !== -1 && cur !== startIdx && count < size) {
        bfsQueue[count++] = cur
        cur = bfsParent[cur]
      }

      // Reverse into pathX / pathY
      for (let i = 0; i < count; i++) {
        const cellIdx = bfsQueue[count - 1 - i]
        const px = cellIdx % cols
        const py = (cellIdx - px) / cols
        pathX[i] = px
        pathY[i] = py
      }

      return count
    },
  }

  return map
}

function clampInt(v: number, min: number, max: number): number {
  const n = Math.round(v)
  return n < min ? min : n > max ? max : n
}
