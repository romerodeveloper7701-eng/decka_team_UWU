import type { AgentStatus, DeskaBridge, PersistedSettings, RoleId, RunEvent, SpellKind } from '../contracts'
import { bus } from '../lib/bus'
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

function invalid(reason: string): { ok: false; error: string } { return { ok: false, error: reason } }

function actionEvent(call: DeskaActionCall): { event?: RunEvent; result?: unknown } {
  const input = call.input === undefined ? {} : call.input
  if (!isRecord(input)) return { result: invalid('input debe ser un objeto JSON.') }
  switch (call.action) {
    case 'assign_role_status': {
      if (!hasOnly(input, ['role', 'status', 'note']) || !isRole(input.role) || !isStatus(input.status) || (input.note !== undefined && (typeof input.note !== 'string' || input.note.length > 4000))) return { result: invalid('Se requiere role y status válidos; note es opcional y admite hasta 4000 caracteres.') }
      return { event: { type: 'status', role: input.role, status: input.status, ...(input.note === undefined ? {} : { note: input.note }) }, result: { ok: true } }
    }
    case 'trigger_agent_spell': {
      if (!hasOnly(input, ['role', 'kind', 'target']) || !isRole(input.role) || (input.kind !== undefined && !isSpellKind(input.kind)) || (input.target !== undefined && !isRole(input.target))) return { result: invalid('Se requiere role válido; kind y target deben ser enums válidos.') }
      return { event: { type: 'spell', role: input.role, ...(input.kind === undefined ? {} : { kind: input.kind }), ...(input.target === undefined ? {} : { target: input.target }) }, result: { ok: true } }
    }
    case 'publish_agent_output': {
      if (!hasOnly(input, ['role', 'text', 'final']) || !isRole(input.role) || typeof input.text !== 'string' || input.text.length > 4000 || (input.final !== undefined && typeof input.final !== 'boolean')) return { result: invalid('Se requiere role válido y text de hasta 4000 caracteres; final es booleano opcional.') }
      return { event: input.final
        ? { type: 'done', role: input.role, output: input.text }
        : { type: 'chunk', role: input.role, text: input.text }, result: { ok: true } }
    }
    case 'read_world_state':
      if (!hasOnly(input, [])) return { result: invalid('read_world_state no acepta propiedades.') }
      return { result: bus.getSnapshot() }
    default: return { result: invalid('Acción desconocida.') }
  }
}

export function initDeskaBridge(): DeskaBridge {
  const deska: DeskaSdk | undefined = typeof window === 'undefined' ? undefined : window.deska
  let currentRunId: string | null = null
  let taskCount = deska?.init?.agent?.tasks ?? 0
  const connectionListeners = new Set<(tasks: number) => void>()
  const publishConnection = (tasks: number) => {
    taskCount = Number.isFinite(tasks) && tasks >= 0 ? tasks : 0
    for (const listener of [...connectionListeners]) {
      try { listener(taskCount) } catch { /* Keep other subscribers working. */ }
    }
  }
  const unsubscribeBus = bus.on((message) => {
    if (message.type === 'run-started') currentRunId = message.runId
    if (message.type === 'run-ended' && currentRunId === message.runId) currentRunId = null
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
      const actionResult = actionEvent({ callId, action, input })
      result = actionResult.result
      event = actionResult.event
      if (event) bus.emit({ type: 'run-event', runId: currentRunId, event })
    } catch {
      result = invalid('No se pudo procesar la acción.')
    }
    try { await deska.agent.respond(callId, result === undefined ? invalid('No se pudo producir una respuesta.') : result) } catch { /* SDK transport errors are intentionally not exposed. */ }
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
