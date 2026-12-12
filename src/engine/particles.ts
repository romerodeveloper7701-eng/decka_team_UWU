import type { CellPoint, RoleId, SpellKind } from '../contracts'
import {
  MAX_PARTICLES,
  MAX_PROJECTILES,
  MAX_SHOCKWAVES,
  NUM_CLOUDS,
  NUM_FIREFLIES,
  NUM_STARS,
  TileType,
  type CloudEntity,
  type FireflyEntity,
  type LightPool,
  type Particle,
  type Projectile,
  type Shockwave,
  type StarEntity,
  pushLight,
} from './types'
import type { WorldMap } from './world'

const SPELL_TRAIL_CHARS: Record<SpellKind, readonly string[]> = {
  bolt: ['*', '+', '~', '-', ':'],
  fire: ['@', '#', '*', '^', '.'],
  shield: ['+', '#', '<', '>', '*'],
  forge: ['#', '*', '^', '+', ':'],
  scroll: ['@', 'o', '~', '*', ':'],
  pulse: ['O', 'o', '*', '+', '.'],
}

export const SPELL_HEAD_CHAR: Record<SpellKind, string> = {
  bolt: '*',
  fire: '@',
  shield: '#',
  forge: '%',
  scroll: 'o',
  pulse: 'O',
}

export interface EffectsSystem {
  readonly clouds: readonly CloudEntity[]
  readonly fireflies: readonly FireflyEntity[]
  readonly stars: readonly StarEntity[]
  readonly particles: readonly Particle[]
  readonly projectiles: readonly Projectile[]
  readonly shockwaves: readonly Shockwave[]
  spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    char: string,
    r: number,
    g: number,
    b: number,
    emissive: boolean,
    glowSize?: number,
    lightRadius?: number,
  ): void
  spawnShockwave(
    x: number,
    y: number,
    maxRadius: number,
    life: number,
    r: number,
    g: number,
    b: number,
    scorch: boolean,
    kind: SpellKind,
  ): void
  launchPlayerSpell(
    world: WorldMap,
    startX: number,
    startY: number,
    dirX: number,
    dirY: number,
  ): CellPoint
  launchAgentSpell(
    role: RoleId,
    targetRole: RoleId | null,
    kind: SpellKind,
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    r: number,
    g: number,
    b: number,
  ): void
  update(
    dt: number,
    world: WorldMap,
    nightLevel: number,
    onSpellImpact: (targetRole: RoleId | null, r: number, g: number, b: number) => void,
  ): void
  collectLights(pool: LightPool, nightLevel: number, time: number): void
}

export function createEffectsSystem(world: WorldMap): EffectsSystem {
  let rngState = 987654321
  const nextRand = (): number => {
    rngState |= 0
    rngState = (rngState + 0x6d2b79f5) | 0
    let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  // 1. Pre-allocated slow-drifting clouds
  const clouds: CloudEntity[] = []
  for (let i = 0; i < NUM_CLOUDS; i++) {
    clouds.push({
      x: (i / NUM_CLOUDS) * (world.cols + 26) - 10 + nextRand() * 12,
      y: 4 + (i * 8.2) % Math.max(8, world.rows - 10) + (nextRand() - 0.5) * 3,
      rx: 7.5 + nextRand() * 5.5,
      ry: 2.3 + nextRand() * 1.4,
      speed: 0.85 + nextRand() * 0.75,
      density: 0.34 + nextRand() * 0.14,
      seed: nextRand() * 100,
    })
  }

  // 2. Pre-allocated fireflies (night-time glowing wanderers)
  const fireflies: FireflyEntity[] = []
  for (let i = 0; i < NUM_FIREFLIES; i++) {
    const warm = i % 3 === 0
    fireflies.push({
      x: 4 + nextRand() * Math.max(4, world.cols - 8),
      y: 4 + nextRand() * Math.max(4, world.rows - 8),
      vx: 0,
      vy: 0,
      phase: nextRand() * Math.PI * 2,
      freq: 1.7 + nextRand() * 1.8,
      driftAngle: nextRand() * Math.PI * 2,
      driftTimer: nextRand() * 2,
      r: warm ? 255 : 210,
      g: warm ? 228 : 255,
      b: warm ? 110 : 120,
    })
  }

  // 3. Pre-allocated stars (half reflected in lake, half along upper night sky rim)
  const stars: StarEntity[] = []
  const lakeCellsX: number[] = []
  const lakeCellsY: number[] = []
  for (let y = 0; y < world.rows; y++) {
    for (let x = 0; x < world.cols; x++) {
      if (world.tiles[y * world.cols + x] === TileType.WATER) {
        lakeCellsX.push(x)
        lakeCellsY.push(y)
      }
    }
  }
  const lakeStarCount = Math.min(22, Math.floor(NUM_STARS * 0.5))
  for (let i = 0; i < NUM_STARS; i++) {
    if (i < lakeStarCount && lakeCellsX.length > 0) {
      const pick = Math.floor(nextRand() * lakeCellsX.length)
      stars.push({
        x: lakeCellsX[pick],
        y: lakeCellsY[pick],
        inLake: true,
        phase: nextRand() * Math.PI * 2,
        freq: 1.4 + nextRand() * 2.6,
        charIdx: i % 4,
        brightness: 0.55 + nextRand() * 0.45,
      })
    } else {
      stars.push({
        x: Math.floor(nextRand() * world.cols),
        y: Math.floor(nextRand() * Math.min(4, world.rows)),
        inLake: false,
        phase: nextRand() * Math.PI * 2,
        freq: 1.2 + nextRand() * 2.4,
        charIdx: i % 4,
        brightness: 0.5 + nextRand() * 0.5,
      })
    }
  }

  // 4. Fixed object pools (zero per-frame allocations)
  const particles: Particle[] = new Array<Particle>(MAX_PARTICLES)
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles[i] = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      char: '*',
      r: 255,
      g: 255,
      b: 255,
      emissive: true,
      glowSize: 1,
      lightRadius: 0,
    }
  }
  let particleCursor = 0

  const projectiles: Projectile[] = new Array<Projectile>(MAX_PROJECTILES)
  for (let i = 0; i < MAX_PROJECTILES; i++) {
    projectiles[i] = {
      active: false,
      isPlayer: false,
      role: null,
      targetRole: null,
      kind: 'bolt',
      startX: 0,
      startY: 0,
      ctrlX: 0,
      ctrlY: 0,
      endX: 0,
      endY: 0,
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      t: 0,
      duration: 0.5,
      r: 255,
      g: 200,
      b: 100,
      trailTimer: 0,
      scorch: false,
    }
  }
  let projectileCursor = 0

  const shockwaves: Shockwave[] = new Array<Shockwave>(MAX_SHOCKWAVES)
  for (let i = 0; i < MAX_SHOCKWAVES; i++) {
    shockwaves[i] = {
      active: false,
      x: 0,
      y: 0,
      radius: 0,
      maxRadius: 4,
      life: 0,
      maxLife: 0.5,
      r: 255,
      g: 200,
      b: 100,
      scorch: false,
      kind: 'fire',
    }
  }
  let shockwaveCursor = 0

  const spawnParticle: EffectsSystem['spawnParticle'] = (
    x,
    y,
    vx,
    vy,
    life,
    char,
    r,
    g,
    b,
    emissive,
    glowSize = 1.0,
    lightRadius = 0,
  ) => {
    for (let attempt = 0; attempt < MAX_PARTICLES; attempt++) {
      const idx = (particleCursor + attempt) % MAX_PARTICLES
      const p = particles[idx]
      if (!p.active || attempt === MAX_PARTICLES - 1) {
        p.active = true
        p.x = x
        p.y = y
        p.vx = vx
        p.vy = vy
        p.life = life
        p.maxLife = life
        p.char = char
        p.r = r
        p.g = g
        p.b = b
        p.emissive = emissive
        p.glowSize = glowSize
        p.lightRadius = lightRadius
        particleCursor = (idx + 1) % MAX_PARTICLES
        return
      }
    }
  }

  const spawnShockwave: EffectsSystem['spawnShockwave'] = (
    x,
    y,
    maxRadius,
    life,
    r,
    g,
    b,
    scorch,
    kind,
  ) => {
    const idx = shockwaveCursor
    shockwaveCursor = (shockwaveCursor + 1) % MAX_SHOCKWAVES
    const sw = shockwaves[idx]
    sw.active = true
    sw.x = x
    sw.y = y
    sw.radius = 0.4
    sw.maxRadius = maxRadius
    sw.life = life
    sw.maxLife = life
    sw.r = r
    sw.g = g
    sw.b = b
    sw.scorch = scorch
    sw.kind = kind
  }

  const spawnBurstParticles = (
    cx: number,
    cy: number,
    count: number,
    speed: number,
    r: number,
    g: number,
    b: number,
    chars: readonly string[],
    aspectY: number,
    glowSize: number,
  ): void => {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (nextRand() - 0.5) * 0.45
      const mag = speed * (0.45 + nextRand() * 0.85)
      const vx = Math.cos(angle) * mag
      const vy = (Math.sin(angle) * mag) / aspectY
      const life = 0.25 + nextRand() * 0.38
      const ch = chars[i % chars.length]
      // Slight hot-core brightness variation
      const mix = nextRand() * 0.35
      const pr = Math.min(255, r + (255 - r) * mix)
      const pg = Math.min(255, g + (255 - g) * mix)
      const pb = Math.min(255, b + (255 - b) * mix)
      spawnParticle(cx, cy, vx, vy, life, ch, pr, pg, pb, true, glowSize, i % 4 === 0 ? 3.5 : 0)
    }
  }

  const launchPlayerSpell: EffectsSystem['launchPlayerSpell'] = (
    w,
    startX,
    startY,
    dirX,
    dirY,
  ) => {
    // Normalize visual direction
    let ndx = dirX
    let ndy = dirY
    const mag = Math.hypot(ndx, ndy)
    if (mag < 0.001) {
      ndx = 0
      ndy = -1
    } else {
      ndx /= mag
      ndy /= mag
    }

    // Raycast forward up to 12 visual units, stopping on solid land obstacles (flies over water!)
    const maxRange = 11.5
    const stepSize = 0.5
    let endX = startX
    let endY = startY
    const stepX = ndx * stepSize
    const stepY = (ndy * stepSize) / w.aspectY

    for (let d = stepSize; d <= maxRange; d += stepSize) {
      const nx = startX + ndx * d
      const ny = startY + (ndy * d) / w.aspectY
      const col = Math.round(nx)
      const row = Math.round(ny)
      if (col <= 0 || col >= w.cols - 1 || row <= 0 || row >= w.rows - 1) {
        break
      }
      const tile = w.tiles[row * w.cols + col]
      if (tile === TileType.TREE || tile === TileType.ROCK || tile === TileType.RUIN_WALL) {
        // Stop right in front of the obstacle so explosion illuminates it dramatically
        break
      }
      endX = nx
      endY = ny
    }

    // Muzzle spark burst right in front of player
    spawnBurstParticles(
      startX + stepX,
      startY + stepY,
      12,
      8.5,
      255,
      212,
      96,
      ['*', '+', '^', '#', '~'],
      w.aspectY,
      1.6,
    )

    // Launch fast, scorching fire-lightning bolt
    const idx = projectileCursor
    projectileCursor = (projectileCursor + 1) % MAX_PROJECTILES
    const pr = projectiles[idx]
    pr.active = true
    pr.isPlayer = true
    pr.role = null
    pr.targetRole = null
    pr.kind = 'fire'
    pr.startX = startX + stepX * 0.8
    pr.startY = startY + stepY * 0.8
    pr.endX = endX
    pr.endY = endY
    // Subtle electric arc wobble midpoint
    const perpX = -ndy * (nextRand() - 0.5) * 1.4
    const perpY = (ndx * (nextRand() - 0.5) * 1.4) / w.aspectY
    pr.ctrlX = (pr.startX + endX) * 0.5 + perpX
    pr.ctrlY = (pr.startY + endY) * 0.5 + perpY
    pr.x = pr.startX
    pr.y = pr.startY
    pr.prevX = pr.startX
    pr.prevY = pr.startY
    pr.t = 0
    const dist = Math.hypot(endX - pr.startX, (endY - pr.startY) * w.aspectY)
    pr.duration = Math.max(0.16, Math.min(0.38, dist / 30))
    pr.r = 255
    pr.g = 162
    pr.b = 48
    pr.trailTimer = 0
    pr.scorch = true

    return {
      x: Math.max(0, Math.min(w.cols - 1, Math.round(endX))),
      y: Math.max(0, Math.min(w.rows - 1, Math.round(endY))),
    }
  }

  const launchAgentSpell: EffectsSystem['launchAgentSpell'] = (
    role,
    targetRole,
    kind,
    startX,
    startY,
    endX,
    endY,
    r,
    g,
    b,
  ) => {
    const dist = Math.hypot(endX - startX, (endY - startY) * world.aspectY)

    // Self-target (e.g., orchestrator casting synthesis pulse at center!)
    if (dist < 1.5) {
      spawnShockwave(startX, startY, 9.5, 0.85, r, g, b, false, 'pulse')
      spawnBurstParticles(
        startX,
        startY,
        24,
        11.5,
        r,
        g,
        b,
        SPELL_TRAIL_CHARS[kind],
        world.aspectY,
        1.6,
      )
      return
    }

    const idx = projectileCursor
    projectileCursor = (projectileCursor + 1) % MAX_PROJECTILES
    const pr = projectiles[idx]
    pr.active = true
    pr.isPlayer = false
    pr.role = role
    pr.targetRole = targetRole
    pr.kind = kind
    pr.startX = startX
    pr.startY = startY
    pr.endX = endX
    pr.endY = endY

    // Graceful curved trajectory so parallel agent spells create distinct visual arcs
    const dx = endX - startX
    const dy = endY - startY
    const curveSide = (idx & 1) === 0 ? 1 : -1
    const arcMag = Math.min(7.5, dist * 0.16) * curveSide
    const invD = 1 / Math.max(0.01, Math.hypot(dx, dy))
    pr.ctrlX = (startX + endX) * 0.5 - dy * invD * arcMag
    pr.ctrlY = (startY + endY) * 0.5 + dx * invD * (arcMag / world.aspectY)

    pr.x = startX
    pr.y = startY
    pr.prevX = startX
    pr.prevY = startY
    pr.t = 0
    pr.duration = Math.max(0.45, Math.min(0.88, dist / 52))
    pr.r = r
    pr.g = g
    pr.b = b
    pr.trailTimer = 0
    pr.scorch = false

    // Subtle launch burst at caster
    spawnBurstParticles(
      startX,
      startY,
      6,
      5.5,
      r,
      g,
      b,
      SPELL_TRAIL_CHARS[kind],
      world.aspectY,
      1.1,
    )
  }

  const update: EffectsSystem['update'] = (dt, w, nightLevel, onSpellImpact) => {
    // 1. Drift clouds slowly left-to-right and stamp ground shadows
    w.cloudShadow.fill(0)
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i]
      c.x += c.speed * dt
      if (c.x - c.rx > w.cols + 6) {
        c.x = -c.rx - 5
      }
      // Stamp cloud ground shadow offset slightly south-east
      const scx = c.x + 2.4
      const scy = c.y + 1.8
      const minX = Math.max(0, Math.floor(scx - c.rx * 1.15))
      const maxX = Math.min(w.cols - 1, Math.ceil(scx + c.rx * 1.15))
      const minY = Math.max(0, Math.floor(scy - c.ry * 1.15))
      const maxY = Math.min(w.rows - 1, Math.ceil(scy + c.ry * 1.15))
      const invRx = 1 / c.rx
      const invRy = 1 / c.ry

      for (let y = minY; y <= maxY; y++) {
        const ndy = (y - scy) * invRy
        const ndy2 = ndy * ndy
        const rowOff = y * w.cols
        for (let x = minX; x <= maxX; x++) {
          const ndx = (x - scx) * invRx
          // Two-lobe fluffy cloud footprint
          const d1 = ndx * ndx + ndy2
          const ndx2 = (x - (scx + c.rx * 0.42)) * invRx * 1.25
          const ndy2b = (y - (scy - c.ry * 0.2)) * invRy * 1.2
          const d2 = ndx2 * ndx2 + ndy2b * ndy2b
          const dMin = d1 < d2 ? d1 : d2
          if (dMin < 1.0) {
            const soft = (1 - dMin) * c.density
            const cell = rowOff + x
            const next = w.cloudShadow[cell] + soft
            w.cloudShadow[cell] = next > 0.45 ? 0.45 : next
          }
        }
      }
    }

    // 2. Update wandering fireflies (active whenever nightLevel > 0.05)
    if (nightLevel > 0.05) {
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i]
        f.phase += dt * f.freq
        f.driftTimer -= dt
        if (f.driftTimer <= 0) {
          f.driftAngle += (nextRand() - 0.5) * 1.9
          f.driftTimer = 0.7 + nextRand() * 1.6
        }
        const speed = 2.6
        const targetVx = Math.cos(f.driftAngle) * speed
        const targetVy = (Math.sin(f.driftAngle) * speed) / w.aspectY
        f.vx += (targetVx - f.vx) * Math.min(1, dt * 2.5)
        f.vy += (targetVy - f.vy) * Math.min(1, dt * 2.5)
        f.x += f.vx * dt
        f.y += f.vy * dt

        // Soft margin turn-back
        if (f.x < 3) {
          f.x = 3
          f.driftAngle = 0
        } else if (f.x > w.cols - 4) {
          f.x = w.cols - 4
          f.driftAngle = Math.PI
        }
        if (f.y < 3) {
          f.y = 3
          f.driftAngle = Math.PI * 0.5
        } else if (f.y > w.rows - 4) {
          f.y = w.rows - 4
          f.driftAngle = -Math.PI * 0.5
        }
      }
    }

    // 3. Update active projectiles
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const pr = projectiles[i]
      if (!pr.active) continue
      pr.prevX = pr.x
      pr.prevY = pr.y
      pr.t += dt / pr.duration

      const u = pr.t > 1 ? 1 : pr.t
      const omt = 1 - u
      pr.x = omt * omt * pr.startX + 2 * omt * u * pr.ctrlX + u * u * pr.endX
      pr.y = omt * omt * pr.startY + 2 * omt * u * pr.ctrlY + u * u * pr.endY

      // Scorch trail for player fire-lightning spell (interpolated midpoint avoids gaps at lower FPS)
      if (pr.scorch) {
        const midX = (pr.prevX + pr.x) * 0.5
        const midY = (pr.prevY + pr.y) * 0.5
        w.scorchArea(midX, midY, 1.5, 0.86)
        w.scorchArea(pr.x, pr.y, 1.65, 0.92)
      }

      // Emit glowing trail sparks
      pr.trailTimer -= dt
      if (pr.trailTimer <= 0) {
        pr.trailTimer = pr.isPlayer ? 0.012 : 0.024
        const chars = SPELL_TRAIL_CHARS[pr.kind]
        const ch = chars[Math.floor(nextRand() * chars.length)]
        const jitterX = (nextRand() - 0.5) * 1.5
        const jitterY = ((nextRand() - 0.5) * 1.5) / w.aspectY
        spawnParticle(
          pr.x,
          pr.y,
          jitterX,
          jitterY,
          pr.isPlayer ? 0.36 : 0.34,
          ch,
          pr.r,
          pr.g,
          pr.b,
          true,
          pr.isPlayer ? 1.65 : 1.0,
          pr.isPlayer ? 4.2 : 2.8,
        )
      }

      if (pr.t >= 1) {
        pr.active = false
        if (pr.isPlayer) {
          // Fiery radial impact explosion + smoldering charcoal scorch crater
          w.scorchArea(pr.endX, pr.endY, 4.2, 1.0)
          spawnShockwave(pr.endX, pr.endY, 5.4, 0.62, 255, 138, 36, true, 'fire')
          spawnShockwave(pr.endX, pr.endY, 2.7, 0.34, 255, 242, 168, false, 'fire')
          spawnBurstParticles(
            pr.endX,
            pr.endY,
            28,
            13.5,
            255,
            132,
            34,
            ['@', '#', '*', '+', '^', '~'],
            w.aspectY,
            1.85,
          )
          // Bright white-gold core sparks
          spawnBurstParticles(
            pr.endX,
            pr.endY,
            10,
            6.5,
            255,
            248,
            196,
            ['*', '+', '#'],
            w.aspectY,
            2.1,
          )
        } else {
          // Agent spell reaches Orchestrator (or target): emit receiving arcane pulse!
          spawnShockwave(pr.endX, pr.endY, 5.4, 0.55, pr.r, pr.g, pr.b, false, 'pulse')
          spawnBurstParticles(
            pr.endX,
            pr.endY,
            14,
            9.0,
            pr.r,
            pr.g,
            pr.b,
            SPELL_TRAIL_CHARS[pr.kind],
            w.aspectY,
            1.4,
          )
          onSpellImpact(pr.targetRole, pr.r, pr.g, pr.b)
        }
      }
    }

    // 4. Update shockwaves
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const sw = shockwaves[i]
      if (!sw.active) continue
      sw.life -= dt
      if (sw.life <= 0) {
        sw.active = false
        continue
      }
      const progress = 1 - sw.life / sw.maxLife
      // Ease-out expansion
      const eased = 1 - (1 - progress) * (1 - progress)
      sw.radius = 0.5 + eased * sw.maxRadius
    }

    // 5. Update particles
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i]
      if (!p.active) continue
      p.life -= dt
      if (p.life <= 0) {
        p.active = false
        continue
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      const drag = Math.max(0, 1 - dt * 3.2)
      p.vx *= drag
      p.vy *= drag
    }
  }

  const collectLights: EffectsSystem['collectLights'] = (pool, nightLevel, time) => {
    // Moonlight illuminates northern shore & lake softly at night
    if (nightLevel > 0.08) {
      pushLight(
        pool,
        world.moonX,
        world.moonY + 2,
        14,
        0.34 * nightLevel,
        165,
        205,
        255,
      )
      // Reflected moonlight pool in the lake
      pushLight(
        pool,
        world.lakeCenterX,
        world.lakeCenterY - 0.5,
        10,
        0.28 * nightLevel,
        140,
        195,
        255,
      )

      // Wandering fireflies emit warm local light
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i]
        const pulse = 0.45 + 0.55 * Math.sin(f.phase + time * 0.5)
        const intensity = (0.38 + 0.42 * pulse) * nightLevel
        pushLight(pool, f.x, f.y, 4.6, intensity, f.r, f.g, f.b)
      }
    }

    // Active spell projectiles illuminate the realm as they fly
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const pr = projectiles[i]
      if (!pr.active) continue
      pushLight(
        pool,
        pr.x,
        pr.y,
        pr.isPlayer ? 13.0 : 9.0,
        pr.isPlayer ? 1.35 : 0.92,
        pr.r,
        pr.g,
        pr.b,
      )
    }

    // Expanding shockwaves emit bright radial illumination
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const sw = shockwaves[i]
      if (!sw.active) continue
      const fade = sw.life / sw.maxLife
      pushLight(
        pool,
        sw.x,
        sw.y,
        sw.radius + 5.5,
        (sw.scorch ? 1.45 : 0.9) * fade,
        sw.r,
        sw.g,
        sw.b,
      )
    }

    // Brightest spark particles add localized shimmer
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i]
      if (!p.active || p.lightRadius <= 0) continue
      const fade = p.life / p.maxLife
      pushLight(pool, p.x, p.y, p.lightRadius, 0.45 * fade, p.r, p.g, p.b)
    }
  }

  return {
    clouds,
    fireflies,
    stars,
    particles,
    projectiles,
    shockwaves,
    spawnParticle,
    spawnShockwave,
    launchPlayerSpell,
    launchAgentSpell,
    update,
    collectLights,
  }
}
