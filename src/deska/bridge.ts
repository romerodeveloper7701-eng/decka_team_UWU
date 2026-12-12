import type { DeskaBridge, Mission, MissionStore, PersistedSettings, RoleId } from '../contracts'
import { isRoleId } from '../roles'
import { MISSION_KEY, applyWrite, closeMission, createMission, expire, parseMission, readWorldState } from './mission'
import type { DeskaActionCall, DeskaError, DeskaSdk } from './types'

const SETTINGS_KEY = 'ascii-agent-realm/settings'
const PROVIDERS = ['claude', 'gemini', 'gpt', 'llama', 'deska-agent'] as const
const MODES = ['demo', 'byok', 'deska'] as const
const TIMES = ['day', 'night'] as const

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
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

const ANSWER_WITHIN_MS = 1500
const POLL_MS = 1000

interface MissionIo { get(): Promise<unknown>; set(mission: Mission): Promise<unknown> }

/** Runs storage read-modify-writes one at a time inside this page. */
function serialQueue() {
  let tail: Promise<unknown> = Promise.resolve()
  return <T>(task: () => Promise<T>): Promise<T> => {
    const run = tail.then(task, task)
    tail = run.catch(() => undefined)
    return run
  }
}

function withDeadline<T>(work: Promise<T>, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ANSWER_WITHIN_MS)
    work.then((value) => { clearTimeout(timer); resolve(value) }, () => { clearTimeout(timer); resolve(fallback) })
  })
}

const warnStorage = (error: unknown) => console.warn('[Deska] storage', (error as DeskaError | null)?.code ?? 'error')

/**
 * Mission state lives only in `io` (deska.storage, or memory when standalone). Every change is
 * a serialized read-modify-write; subscribers hear local writes directly and other pages'
 * writes through the SDK `storage` event plus polling while this page is visible.
 */
function createMissionStore(io: MissionIo, deska?: DeskaSdk) {
  const serial = serialQueue()
  const listeners = new Set<(mission: Mission | null) => void>()
  let lastSeen = ''
  const deliver = (raw: Mission | null) => {
    const mission = raw && expire(raw, Date.now())
    const seen = mission ? `${mission.runId}:${mission.revision}:${mission.lifecycle}` : 'none'
    if (seen === lastSeen) return
    lastSeen = seen
    for (const listener of [...listeners]) {
      try { listener(mission) } catch { /* keep other subscribers working */ }
    }
  }
  const read = async () => parseMission(await io.get())
  const refresh = () => serial(read).then(deliver, warnStorage)
  const write = async (mission: Mission) => {
    await io.set(mission)
    deliver(mission)
    return mission
  }

  let poll: ReturnType<typeof setInterval> | null = null
  const setPolling = (on: boolean) => {
    if (on && poll === null && listeners.size) { poll = setInterval(() => void refresh(), POLL_MS); void refresh() }
    if ((!on || !listeners.size) && poll !== null) { clearInterval(poll); poll = null }
  }
  let visible = deska ? deska.visible !== false && deska.place !== 'connector' : true
  if (deska) {
    deska.on('storage', ({ key, value, large }) => {
      if (key !== MISSION_KEY || !listeners.size) return
      if (large || value === undefined) void refresh()
      else deliver(parseMission(value))
    })
    deska.on('visibility', ({ visible: next }) => { visible = next; setPolling(visible) })
  }

  const store: MissionStore = {
    load: () => serial(read).then((mission) => mission && expire(mission, Date.now())),
    start: ({ runId, prompt, roles, timeoutMs }) => serial(() => write(createMission(runId, prompt, roles, Date.now(), timeoutMs))),
    close: (runId, lifecycle) => serial(async () => {
      const mission = await read()
      if (!mission || mission.runId !== runId || !mission.running) return mission
      return write(closeMission(mission, lifecycle, Date.now()))
    }),
    subscribe(cb) {
      listeners.add(cb)
      lastSeen = ''
      setPolling(visible)
      if (!poll) void refresh()
      return () => { listeners.delete(cb); setPolling(visible) }
    },
  }

  /** Answers one agent call; never rejects. */
  const handle = ({ callId, action, input }: DeskaActionCall): Promise<unknown> => {
    if (action === 'read_world_state') {
      if (isRecord(input) && Object.keys(input).length === 0) {
        return withDeadline(serial(read).then((mission) => readWorldState(mission, Date.now())), { running: false, roles: [] })
      }
      return Promise.resolve(invalid())
    }
    return withDeadline(serial(async () => {
      const stored = await read()
      const { mission, result } = applyWrite(stored, callId, action, input, Date.now())
      if (mission && mission !== stored) await write(mission)
      return result
    }).catch((error: unknown) => { warnStorage(error); return invalid('failed') }), invalid('failed'))
  }

  return { store, handle }
}

export function initDeskaBridge(): DeskaBridge {
  const deska: DeskaSdk | undefined = typeof window === 'undefined' ? undefined : window.deska
  let taskCount = deska?.init?.agent?.tasks ?? 0
  const connectionListeners = new Set<(tasks: number) => void>()
  const publishConnection = (tasks: number) => {
    taskCount = Number.isFinite(tasks) && tasks >= 0 ? tasks : 0
    for (const listener of [...connectionListeners]) {
      try { listener(taskCount) } catch { /* Keep other subscribers working. */ }
    }
  }
  const onConnection = (cb: (tasks: number) => void) => { connectionListeners.add(cb); return () => { connectionListeners.delete(cb) } }

  if (!deska) {
    // Standalone dev page: settings may use localStorage; the mission stays in memory only.
    let memory: Mission | null = null
    const { store } = createMissionStore({ get: async () => memory, set: async (mission) => { memory = mission } })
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
    return { available: false, place: null, ready: Promise.resolve(), storage: fallbackStorage, missions: store, connectedTasks: () => 0, onConnection }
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
  const { store, handle } = createMissionStore({
    get: () => deska.storage.get(MISSION_KEY),
    set: (mission) => deska.storage.set(MISSION_KEY, mission),
  }, deska)

  // Register actions before ready(): connector instances exist to answer their startup call.
  deska.on('agent.action', async (call) => {
    const result = await handle(call)
    try { await deska.agent.respond(call.callId, result) } catch (error) { console.warn('[Deska] respuesta rechazada', call.action, (error as DeskaError | null)?.code ?? 'error') }
  })
  deska.on('agent.connected', ({ tasks }) => publishConnection(tasks))
  publishConnection(deska.init?.agent?.tasks ?? 0)
  const ready = Promise.resolve().then(() => deska.ready()).then((init) => {
    if (init?.agent?.tasks !== undefined) publishConnection(init.agent.tasks)
  }).then(() => undefined, () => undefined)

  return { available: true, place: deska.place ?? null, ready, storage, missions: store, connectedTasks: () => taskCount, onConnection }
}
