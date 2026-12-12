import type { AgentStatus, DeskaBridge, PersistedSettings, RoleId, RunEvent, SpellKind } from '../contracts'
import { bus } from '../lib/bus'
import { ClosedRunIds } from '../lib/closed-run-ids'
import { isRoleId } from '../roles'
import type { DeskaActionCall, DeskaSdk } from './types'

const SETTINGS_KEY = 'ascii-agent-realm/settings'
const ROLE_STATUSES: readonly AgentStatus[] = ['idle', 'thinking', 'casting', 'done', 'error']
const SPELL_KINDS: readonly SpellKind[] = ['bolt', 'fire', 'shield', 'forge', 'scroll', 'pulse']
const PROVIDERS = ['claude', 'gemini', 'gpt', 'llama', 'deska-agent'] as const
const MODES = ['demo', 'byok', 'deska'] as const
const TIMES = ['day', 'night'] as const

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const hasOnly = (value: Record<string, unknown>, allowed: readonly string[]) => Object.keys(value).every((key) => allowed.includes(key))
const isStatus = (v: unknown): v is AgentStatus => typeof v === 'string' && ROLE_STATUSES.includes(v as AgentStatus)
const isSpellKind = (v: unknown): v is SpellKind => typeof v === 'string' && SPELL_KINDS.includes(v as SpellKind)
const isRole = (v: unknown): v is RoleId => isRoleId(v)

function settingsOnly(value: unknown): PersistedSettings | null {
  if (!isRecord(value)) return null
  if (value.version !== 1 || !MODES.includes(value.mode as typeof MODES[number]) || !TIMES.includes(value.timeOfDay as typeof TIMES[number]) || typeof value.byokBaseUrl !== 'string') return null
  if (!Array.isArray(value.roles)) return null
  const roles = value.roles.map((item) => {
    if (!isRecord(item)) return null
    if (!isRole(item.role) || typeof item.active !== 'boolean' || !PROVIDERS.includes(item.provider as typeof PROVIDERS[number]) || typeof item.model !== 'string') return null
    return { role: item.role, active: item.active, provider: item.provider, model: item.model }
  })
  if (roles.some((role) => role === null)) return null
  return {
    version: 1,
    mode: value.mode as PersistedSettings['mode'],
    roles: roles as PersistedSettings['roles'],
    timeOfDay: value.timeOfDay as PersistedSettings['timeOfDay'],
    byokBaseUrl: value.byokBaseUrl,
  }
}

function invalid(error: 'invalid' | 'failed' | 'conflict' = 'invalid') { return { ok: false, error } }

function actionEvent(call: DeskaActionCall, currentRunId: string | null, terminalRoles: Set<RoleId>): { event?: RunEvent; result?: unknown } {
  if (!currentRunId) {
    return { result: call.action === 'read_world_state' ? { running: false, roles: [] } : invalid('conflict') }
  }
  const snapshot = bus.getSnapshot()
  const active = snapshot?.mode === 'deska' && snapshot.run.runId === currentRunId
  if (call.action === 'read_world_state') {
    if (!active) return { result: { running: false, roles: [] } }
    return { result: {
      running: true, runId: currentRunId, prompt: snapshot.run.prompt?.slice(0, 2000) ?? '',
      roles: snapshot.activeRoles.map(role => ({
        role, status: snapshot.run.statuses[role] ?? 'idle', output: snapshot.run.outputs[role]?.slice(0, 1000) ?? '',
      })),
    } }
  }
  if (!isRecord(call.input)) return { result: invalid() }
  const { runId, ...input } = call.input
  if (!active || runId !== currentRunId) return { result: invalid('conflict') }
  if (!isRole(input.role) || !snapshot.activeRoles.includes(input.role)) return { result: invalid() }
  if (terminalRoles.has(input.role)) return { result: invalid('conflict') }
  switch (call.action) {
    case 'assign_role_status': {
      if (!hasOnly(input, ['role', 'status', 'note']) || !isRole(input.role) || !isStatus(input.status) || (input.note !== undefined && (typeof input.note !== 'string' || input.note.length > 4000))) return { result: invalid() }
      if (input.status === 'done') return { event: { type: 'done', role: input.role, output: input.note ?? '' }, result: { ok: true } }
      if (input.status === 'error') return { event: { type: 'error', role: input.role, message: input.note ?? 'El rol terminó con error.' }, result: { ok: true } }
      return { event: { type: 'status', role: input.role, status: input.status, ...(input.note === undefined ? {} : { note: input.note }) }, result: { ok: true } }
    }
    case 'trigger_agent_spell': {
      if (!hasOnly(input, ['role', 'kind', 'target']) || !isRole(input.role) || (input.kind !== undefined && !isSpellKind(input.kind)) || (input.target !== undefined && !isRole(input.target))) return { result: invalid() }
      if (input.target !== undefined && !snapshot.activeRoles.includes(input.target)) return { result: invalid() }
      if (input.target !== undefined && terminalRoles.has(input.target)) return { result: invalid('conflict') }
      return { event: { type: 'spell', role: input.role, ...(input.kind === undefined ? {} : { kind: input.kind }), ...(input.target === undefined ? {} : { target: input.target }) }, result: { ok: true } }
    }
    case 'publish_agent_output': {
      if (!hasOnly(input, ['role', 'text', 'final']) || !isRole(input.role) || typeof input.text !== 'string' || input.text.length > 4000 || (input.final !== undefined && typeof input.final !== 'boolean')) return { result: invalid() }
      return { event: input.final
        ? { type: 'done', role: input.role, output: input.text }
        : { type: 'chunk', role: input.role, text: input.text }, result: { ok: true } }
    }
    default: return { result: invalid() }
  }
}

export function initDeskaBridge(): DeskaBridge {
  const deska: DeskaSdk | undefined = typeof window === 'undefined' ? undefined : window.deska
  let currentRunId: string | null = null
  const terminalRoles = new Set<RoleId>()
  const closedRunIds = new ClosedRunIds()
  let taskCount = deska?.init?.agent?.tasks ?? 0
  const connectionListeners = new Set<(tasks: number) => void>()
  const publishConnection = (tasks: number) => {
    taskCount = Number.isFinite(tasks) && tasks >= 0 ? tasks : 0
    for (const listener of [...connectionListeners]) {
      try { listener(taskCount) } catch { /* Keep other subscribers working. */ }
    }
  }
  const unsubscribeBus = bus.on((message) => {
    if (message.type === 'run-started') {
      if (message.runId === currentRunId || closedRunIds.has(message.runId) || currentRunId !== null) return
      queueMicrotask(() => {
        if (currentRunId !== null || closedRunIds.has(message.runId)) return
        const snapshot = bus.getSnapshot()
        if (snapshot?.mode !== 'deska' || snapshot.run.runId !== message.runId) return
        currentRunId = message.runId
        terminalRoles.clear()
      })
    }
    if (message.type === 'run-event' && message.runId === currentRunId && (message.event.type === 'done' || message.event.type === 'error')) terminalRoles.add(message.event.role)
    if (message.type === 'run-ended') {
      closedRunIds.add(message.runId)
      if (currentRunId === message.runId) {
        currentRunId = null
        terminalRoles.clear()
      }
    }
  })
  void unsubscribeBus // the bridge lifetime matches the panel lifetime

  const fallbackStorage = {
    async load(): Promise<PersistedSettings | null> {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY)
        return raw ? settingsOnly(JSON.parse(raw)) : null
      } catch { return null }
    },
    async save(settings: PersistedSettings): Promise<void> {
      const clean = settingsOnly(settings)
      if (clean) localStorage.setItem(SETTINGS_KEY, JSON.stringify(clean))
    },
  }

  if (!deska) {
    return { available: false, place: null, ready: Promise.resolve(), storage: fallbackStorage, connectedTasks: () => 0, onConnection(cb) { connectionListeners.add(cb); return () => connectionListeners.delete(cb) } }
  }

  const storage = {
    async load(): Promise<PersistedSettings | null> {
      try { return settingsOnly(await deska.storage.get(SETTINGS_KEY)) } catch { return null }
    },
    async save(settings: PersistedSettings): Promise<void> {
      // Build a fresh whitelist projection before handing data to SDK storage.
      const clean = settingsOnly(settings)
      if (!clean) return
      await deska.storage.set(SETTINGS_KEY, clean)
    },
  }

  // Register actions before ready(): connector instances may exist to answer their startup call.
  deska.on('agent.action', async ({ callId, action, input }) => {
    let result: unknown
    let event: RunEvent | undefined
    try {
      const actionResult = actionEvent({ callId, action, input }, currentRunId, terminalRoles)
      result = actionResult.result
      event = actionResult.event
      if (event) {
        if (event.type === 'done' || event.type === 'error') terminalRoles.add(event.role)
        bus.emit({ type: 'run-event', runId: currentRunId, event })
      }
    } catch {
      result = invalid()
    }
    try { await deska.agent.respond(callId, result === undefined ? invalid() : result) } catch { console.warn('[Deska] Respuesta rechazada', action) }
  })
  deska.on('agent.connected', ({ tasks }) => publishConnection(tasks))
  publishConnection(deska.init?.agent?.tasks ?? 0)
  const ready = Promise.resolve().then(() => deska.ready()).then((init) => {
    if (init?.agent?.tasks !== undefined) publishConnection(init.agent.tasks)
  }).then(() => undefined, () => undefined)

  return {
    available: true,
    place: deska.place ?? null,
    ready,
    storage,
    connectedTasks: () => taskCount,
    onConnection(cb) { connectionListeners.add(cb); return () => connectionListeners.delete(cb) },
  }
}
