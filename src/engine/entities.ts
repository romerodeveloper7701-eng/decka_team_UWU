import type { AgentStatus, AgentWorldState, CellPoint, RoleDef, RoleId } from '../contracts'
import { ERROR_COLOR, PLAYER_AURA_COLOR, parseHexColor } from './color'
import {
  type AgentEntity,
  type LightPool,
  type PlayerEntity,
  pushLight,
} from './types'
import type { WorldMap } from './world'

export interface MovementInput {
  dx: number
  dy: number
}

export interface EntitiesSystem {
  readonly player: PlayerEntity
  readonly agents: readonly AgentEntity[]
  getAgent(role: RoleId): AgentEntity | undefined
  setRoleActive(role: RoleId, active: boolean): void
  setAgentStatus(role: RoleId, status: AgentStatus): void
  triggerAgentPulse(role: RoleId, r: number, g: number, b: number): void
  movePlayerTo(cell: CellPoint, world: WorldMap): void
  update(dt: number, world: WorldMap, moveInput: MovementInput): void
  collectLights(pool: LightPool, nightLevel: number, time: number): void
  snapshotAgents(): AgentWorldState[]
}

export function createEntitiesSystem(
  world: WorldMap,
  roles: readonly RoleDef[],
  activeRoles: readonly RoleId[],
): EntitiesSystem {
  const activeSet = new Set<RoleId>(activeRoles)

  const player: PlayerEntity = {
    x: world.playerStartX,
    y: world.playerStartY,
    dirX: 1,
    dirY: 0,
    spellCooldown: 0,
    castFlash: 0,
    markerX: world.playerStartX,
    markerY: world.playerStartY,
    markerTimer: 0,
    pathLen: 0,
    pathIndex: 0,
  }

  const agents: AgentEntity[] = []
  const byRole = new Map<RoleId, AgentEntity>()

  for (let i = 0; i < roles.length; i++) {
    const def = roles[i]
    const rgb = parseHexColor(def.color)
    const hx = Math.max(1, Math.min(world.cols - 2, Math.round(def.station.x)))
    const hy = Math.max(1, Math.min(world.rows - 2, Math.round(def.station.y)))
    const entity: AgentEntity = {
      role: def.id,
      def,
      rgb,
      homeX: hx,
      homeY: hy,
      x: hx,
      y: hy,
      targetX: hx,
      targetY: hy,
      moveTimer: 0.4 + i * 0.35,
      phase: i * 1.15,
      status: 'idle',
      active: activeSet.has(def.id),
      pulseTimer: 0,
      pulseR: rgb.r,
      pulseG: rgb.g,
      pulseB: rgb.b,
    }
    agents.push(entity)
    byRole.set(def.id, entity)
  }

  let roamSeed = 424242
  const nextRand = (): number => {
    roamSeed |= 0
    roamSeed = (roamSeed + 0x6d2b79f5) | 0
    let t = Math.imul(roamSeed ^ (roamSeed >>> 15), 1 | roamSeed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  const canStand = (w: WorldMap, x: number, y: number): boolean => {
    const col = Math.round(x)
    const row = Math.round(y)
    return w.isWalkable(col, row)
  }

  const movePlayerTo: EntitiesSystem['movePlayerTo'] = (cell, w) => {
    const gx = Math.max(0, Math.min(w.cols - 1, Math.round(cell.x)))
    const gy = Math.max(0, Math.min(w.rows - 1, Math.round(cell.y)))
    player.markerX = gx
    player.markerY = gy
    player.markerTimer = 0.65

    const startX = Math.round(player.x)
    const startY = Math.round(player.y)
    const len = w.findPath(startX, startY, gx, gy)
    player.pathLen = len
    player.pathIndex = 0

    // Face click direction immediately even if already at/adjacent to target
    const ddx = gx - player.x
    const ddy = (gy - player.y) * w.aspectY
    const dMag = Math.hypot(ddx, ddy)
    if (dMag > 0.05) {
      player.dirX = ddx / dMag
      player.dirY = ddy / dMag
    }
  }

  const update: EntitiesSystem['update'] = (dt, w, moveInput) => {
    if (player.spellCooldown > 0) {
      player.spellCooldown = Math.max(0, player.spellCooldown - dt)
    }
    if (player.castFlash > 0) {
      player.castFlash = Math.max(0, player.castFlash - dt)
    }
    if (player.markerTimer > 0) {
      player.markerTimer = Math.max(0, player.markerTimer - dt)
    }

    const baseSpeed = 14.5 // visual cells per second
    const speedX = baseSpeed
    const speedY = baseSpeed / w.aspectY

    // Keyboard movement takes priority and cancels click-to-move path
    if (moveInput.dx !== 0 || moveInput.dy !== 0) {
      player.pathLen = 0
      player.pathIndex = 0

      let vx = moveInput.dx
      let vy = moveInput.dy
      const mag = Math.hypot(vx, vy)
      if (mag > 0) {
        vx /= mag
        vy /= mag
        player.dirX = vx
        player.dirY = vy

        // Axis-separated smooth sliding against obstacles
        const nextX = player.x + vx * speedX * dt
        if (canStand(w, nextX, player.y)) {
          player.x = nextX
        }
        const nextY = player.y + vy * speedY * dt
        if (canStand(w, player.x, nextY)) {
          player.y = nextY
        }
      }
    } else if (player.pathIndex < player.pathLen) {
      // Follow BFS path waypoints smoothly
      let remaining = baseSpeed * dt
      while (remaining > 0 && player.pathIndex < player.pathLen) {
        const tx = w.pathX[player.pathIndex]
        const ty = w.pathY[player.pathIndex]
        const dx = tx - player.x
        const dyVisual = (ty - player.y) * w.aspectY
        const dist = Math.hypot(dx, dyVisual)
        if (dist <= 0.08) {
          player.x = tx
          player.y = ty
          player.pathIndex++
          continue
        }
        player.dirX = dx / dist
        player.dirY = dyVisual / dist

        if (remaining >= dist) {
          player.x = tx
          player.y = ty
          remaining -= dist
          player.pathIndex++
        } else {
          const ratio = remaining / dist
          player.x += dx * ratio
          player.y += (ty - player.y) * ratio
          remaining = 0
        }
      }
    }

    // Clamp player within grid bounds
    if (player.x < 0) player.x = 0
    if (player.x > w.cols - 1) player.x = w.cols - 1
    if (player.y < 0) player.y = 0
    if (player.y > w.rows - 1) player.y = w.rows - 1

    // Update the 6 role wizards
    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i]
      ag.phase += dt * 2.6
      if (ag.pulseTimer > 0) {
        ag.pulseTimer = Math.max(0, ag.pulseTimer - dt)
      }
      if (!ag.active) continue

      if (ag.status === 'thinking' || ag.status === 'casting') {
        ag.moveTimer -= dt
        if (ag.moveTimer <= 0) {
          ag.moveTimer = ag.status === 'casting' ? 0.9 + nextRand() * 0.9 : 1.2 + nextRand() * 1.3
          const roamR = ag.status === 'casting' ? 2.4 : 2.0
          for (let tries = 0; tries < 6; tries++) {
            const ang = nextRand() * Math.PI * 2
            const r = 0.7 + nextRand() * roamR
            const candX = Math.round(ag.homeX + Math.cos(ang) * r)
            const candY = Math.round(ag.homeY + (Math.sin(ang) * r) / w.aspectY)
            if (w.isWalkable(candX, candY)) {
              ag.targetX = candX
              ag.targetY = candY
              break
            }
          }
        }
      } else {
        ag.targetX = ag.homeX
        ag.targetY = ag.homeY
      }

      const dx = ag.targetX - ag.x
      const dyVisual = (ag.targetY - ag.y) * w.aspectY
      const dist = Math.hypot(dx, dyVisual)
      if (dist > 0.04) {
        const agentSpeed = ag.status === 'casting' ? 4.4 : 3.0
        const step = Math.min(dist, agentSpeed * dt)
        const ratio = step / dist
        const nx = ag.x + dx * ratio
        const ny = ag.y + (ag.targetY - ag.y) * ratio
        if (canStand(w, nx, ny)) {
          ag.x = nx
          ag.y = ny
        }
      }
    }
  }

  const collectLights: EntitiesSystem['collectLights'] = (pool, nightLevel, time) => {
    // Player wizard arcane lantern aura (subtle by day for '@' contrast, warm lantern by night + cast flash)
    const flashBoost = player.castFlash > 0 ? player.castFlash * 2.4 : 0
    pushLight(
      pool,
      player.x,
      player.y,
      3.4 + nightLevel * 2.4 + flashBoost * 4.2,
      0.14 + nightLevel * 0.38 + flashBoost * 0.85,
      Math.min(255, PLAYER_AURA_COLOR.r + flashBoost * 175),
      Math.min(255, PLAYER_AURA_COLOR.g - flashBoost * 20),
      Math.max(48, PLAYER_AURA_COLOR.b - flashBoost * 165),
    )

    // Active role wizard auras
    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i]
      if (!ag.active) continue

      const pulse = 0.5 + 0.5 * Math.sin(time * 4.2 + ag.phase)
      let radius = 3.6
      let intensity = 0.24
      let lr = ag.rgb.r
      let lg = ag.rgb.g
      let lb = ag.rgb.b

      switch (ag.status) {
        case 'idle':
          radius = 3.6
          intensity = 0.22 + 0.05 * pulse
          break
        case 'thinking':
          radius = 5.4 + pulse * 1.4
          intensity = 0.42 + pulse * 0.26
          break
        case 'casting':
          radius = 7.4 + pulse * 1.6
          intensity = 0.78 + pulse * 0.25
          break
        case 'done':
          radius = 5.0
          intensity = 0.42 + 0.08 * pulse
          break
        case 'error':
          radius = 5.8 + pulse * 1.5
          intensity = 0.65 + pulse * 0.3
          lr = ERROR_COLOR.r
          lg = ERROR_COLOR.g
          lb = ERROR_COLOR.b
          break
      }

      if (ag.pulseTimer > 0) {
        const boost = ag.pulseTimer / 0.7
        radius += boost * 4.5
        intensity += boost * 0.65
        lr = lr * 0.5 + ag.pulseR * 0.5
        lg = lg * 0.5 + ag.pulseG * 0.5
        lb = lb * 0.5 + ag.pulseB * 0.5
      }

      pushLight(pool, ag.x, ag.y, radius, intensity, lr, lg, lb)
    }
  }

  return {
    player,
    agents,
    getAgent(role: RoleId): AgentEntity | undefined {
      return byRole.get(role)
    },
    setRoleActive(role: RoleId, active: boolean): void {
      const ag = byRole.get(role)
      if (ag) {
        ag.active = active
      }
    },
    setAgentStatus(role: RoleId, status: AgentStatus): void {
      const ag = byRole.get(role)
      if (!ag) return
      ag.status = status
      if (status === 'casting') {
        ag.pulseTimer = Math.max(ag.pulseTimer, 0.45)
        ag.pulseR = ag.rgb.r
        ag.pulseG = ag.rgb.g
        ag.pulseB = ag.rgb.b
      }
    },
    triggerAgentPulse(role: RoleId, r: number, g: number, b: number): void {
      const ag = byRole.get(role)
      if (!ag) return
      ag.pulseTimer = 0.7
      ag.pulseR = r
      ag.pulseG = g
      ag.pulseB = b
    },
    movePlayerTo,
    update,
    collectLights,
    snapshotAgents(): AgentWorldState[] {
      const out: AgentWorldState[] = new Array<AgentWorldState>(agents.length)
      for (let i = 0; i < agents.length; i++) {
        const ag = agents[i]
        out[i] = {
          role: ag.role,
          x: Math.round(ag.x),
          y: Math.round(ag.y),
          status: ag.status,
          active: ag.active,
        }
      }
      return out
    },
  }
}
