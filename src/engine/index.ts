import type {
  AgentStatus,
  CellPoint,
  EngineEvent,
  EngineOptions,
  RoleId,
  SpellKind,
  TimeOfDay,
  WorldEngine,
  WorldState,
} from '../contracts'
import { createEntitiesSystem, type MovementInput } from './entities'
import { createInputController } from './input'
import { createEffectsSystem } from './particles'
import { createWorldRenderer } from './renderer'
import { DAY_NIGHT_TRANSITION_SEC, DEFAULT_COLS, DEFAULT_ROWS } from './types'
import { createWorldMap } from './world'

export function createWorldEngine(
  canvas: HTMLCanvasElement,
  opts: EngineOptions,
): WorldEngine {
  const cols = opts.cols ?? DEFAULT_COLS
  const rows = opts.rows ?? DEFAULT_ROWS

  const world = createWorldMap(cols, rows, opts.roles)
  const entities = createEntitiesSystem(world, opts.roles, opts.activeRoles)
  const effects = createEffectsSystem(world)
  const renderer = createWorldRenderer(canvas, cols, rows)

  let targetTimeOfDay: TimeOfDay = opts.initialTime ?? 'day'
  let nightProgress = targetTimeOfDay === 'night' ? 1 : 0
  let nightLevel = nightProgress
  let elapsedTime = 0

  let rafId: number | null = null
  let lastFrameMs = 0
  let destroyed = false

  // Rolling FPS meter (updated every ~400ms, zero allocations)
  let fpsFrameCount = 0
  let fpsWindowMs = 0
  let measuredFps = 60

  // Reusable movement vector (zero per-frame allocations)
  const moveInput: MovementInput = { dx: 0, dy: 0 }

  // Event subscribers
  const listeners = new Set<(e: EngineEvent) => void>()

  const emit = (event: EngineEvent): void => {
    for (const cb of listeners) {
      try {
        cb(event)
      } catch {
        // Isolate subscriber errors from the simulation loop
      }
    }
  }

  const triggerPlayerSpell = (respectCooldown: boolean): void => {
    if (destroyed) return
    if (respectCooldown && entities.player.spellCooldown > 0) return
    entities.player.spellCooldown = 0.22
    entities.player.castFlash = 0.36
    const impactCell = effects.launchPlayerSpell(
      world,
      entities.player.x,
      entities.player.y,
      entities.player.dirX,
      entities.player.dirY,
    )
    emit({ type: 'player-cast', at: impactCell })
  }

  const input = createInputController(canvas, {
    clientToCell: (cx, cy) => renderer.clientToCell(cx, cy),
    onMoveTo: (cell) => {
      if (!destroyed) {
        entities.movePlayerTo(cell, world)
      }
    },
    onSpaceSpell: () => {
      triggerPlayerSpell(true)
    },
  })

  const handleResize = (): void => {
    if (destroyed) return
    renderer.resize()
    if (rafId === null) {
      renderer.render(world, entities, effects, nightLevel, elapsedTime)
    }
  }

  let resizeObserver: ResizeObserver | null = null
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(handleResize)
    resizeObserver.observe(canvas.parentElement ?? canvas)
  }
  window.addEventListener('resize', handleResize)

  const onSpellImpact = (
    targetRole: RoleId | null,
    r: number,
    g: number,
    b: number,
  ): void => {
    if (targetRole !== null) {
      entities.triggerAgentPulse(targetRole, r, g, b)
    }
  }

  const tick = (nowMs: number): void => {
    if (destroyed || rafId === null) return

    const rawDtMs = lastFrameMs > 0 ? nowMs - lastFrameMs : 16.67
    lastFrameMs = nowMs

    // Clamp dt to avoid simulation jumps after tab switches
    const dt = rawDtMs > 0 ? Math.min(rawDtMs / 1000, 0.05) : 1 / 60
    elapsedTime += dt

    // Update FPS window
    if (rawDtMs > 0 && rawDtMs < 500) {
      fpsFrameCount++
      fpsWindowMs += rawDtMs
      if (fpsWindowMs >= 400) {
        measuredFps = Math.round((fpsFrameCount * 1000) / fpsWindowMs)
        fpsFrameCount = 0
        fpsWindowMs = 0
      }
    }

    // Smooth day/night transition (~1.5 s with cubic smoothstep easing)
    const targetNight = targetTimeOfDay === 'night' ? 1 : 0
    if (nightProgress !== targetNight) {
      const step = dt / DAY_NIGHT_TRANSITION_SEC
      if (nightProgress < targetNight) {
        nightProgress = Math.min(1, nightProgress + step)
      } else {
        nightProgress = Math.max(0, nightProgress - step)
      }
      nightLevel = nightProgress * nightProgress * (3 - 2 * nightProgress)
    }

    // Simulation step
    input.readMovement(moveInput)
    entities.update(dt, world, moveInput)
    effects.update(dt, world, nightLevel, onSpellImpact)
    world.updateBurn(dt)

    // Render frame
    renderer.render(world, entities, effects, nightLevel, elapsedTime)

    rafId = window.requestAnimationFrame(tick)
  }

  // Render an immediate initial frame so the canvas is populated on mount
  effects.update(0, world, nightLevel, onSpellImpact)
  renderer.render(world, entities, effects, nightLevel, elapsedTime)

  const engine: WorldEngine = {
    start(): void {
      if (destroyed || rafId !== null) return
      renderer.resize()
      lastFrameMs = performance.now()
      fpsFrameCount = 0
      fpsWindowMs = 0
      rafId = window.requestAnimationFrame(tick)
    },

    stop(): void {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
    },

    destroy(): void {
      if (destroyed) return
      destroyed = true
      engine.stop()
      if (resizeObserver) {
        resizeObserver.disconnect()
        resizeObserver = null
      }
      window.removeEventListener('resize', handleResize)
      input.destroy()
      renderer.destroy()
      listeners.clear()
    },

    setTimeOfDay(t: TimeOfDay): void {
      if (destroyed) return
      if (targetTimeOfDay !== t) {
        targetTimeOfDay = t
        emit({ type: 'time-changed', timeOfDay: t })
      }
    },

    getTimeOfDay(): TimeOfDay {
      return targetTimeOfDay
    },

    setRoleActive(role: RoleId, active: boolean): void {
      if (destroyed) return
      entities.setRoleActive(role, active)
    },

    setAgentStatus(role: RoleId, status: AgentStatus): void {
      if (destroyed) return
      entities.setAgentStatus(role, status)
    },

    castAgentSpell(
      role: RoleId,
      spellOpts?: { kind?: SpellKind; target?: RoleId },
    ): void {
      if (destroyed) return
      const caster = entities.getAgent(role)
      if (!caster || !caster.active) return

      const kind: SpellKind = spellOpts?.kind ?? caster.def.spell
      const targetRoleId: RoleId = spellOpts?.target ?? 'hackathon-orchestrator'
      const targetAgent = entities.getAgent(targetRoleId)
      const endX = targetAgent ? targetAgent.x : cols * 0.5
      const endY = targetAgent ? targetAgent.y : rows * 0.5

      effects.launchAgentSpell(
        role,
        targetAgent ? targetAgent.role : null,
        kind,
        caster.x,
        caster.y,
        endX,
        endY,
        caster.rgb.r,
        caster.rgb.g,
        caster.rgb.b,
      )

      if (targetAgent && targetAgent.role === caster.role) {
        entities.triggerAgentPulse(caster.role, caster.rgb.r, caster.rgb.g, caster.rgb.b)
      }

      emit({ type: 'agent-cast', role, kind })
    },

    castPlayerSpell(): void {
      triggerPlayerSpell(false)
    },

    movePlayerTo(cell: CellPoint): void {
      if (destroyed) return
      entities.movePlayerTo(cell, world)
    },

    getState(): WorldState {
      return {
        cols,
        rows,
        timeOfDay: targetTimeOfDay,
        nightLevel,
        player: {
          x: Math.max(0, Math.min(cols - 1, Math.round(entities.player.x))),
          y: Math.max(0, Math.min(rows - 1, Math.round(entities.player.y))),
        },
        agents: entities.snapshotAgents(),
        burnedCells: world.burnedCells,
        fps: measuredFps,
      }
    },

    onEvent(cb: (e: EngineEvent) => void): () => void {
      if (destroyed) return () => {}
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
      }
    },
  }

  return engine
}
