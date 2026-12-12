import { useCallback, useEffect, useRef, useState } from 'react'
import type { AgentStatus, ByokSession, DeskaBridge, Mission, MissionLifecycle, MissionLogEntry, PersistedSettings, RoleId, RunEvent, TimeOfDay, WorldEngine } from './contracts'
import { createAdapter, defaultSettings } from './adapters'
import { DEFAULT_MISSION_TIMEOUT_MS, startMissionDeadline } from './lib/mission-deadline'
import { ROLE_IDS } from './roles'
import CanvasStage from './components/CanvasStage'
import ConnectModal from './components/ConnectModal'
import LinkModal from './components/LinkModal'
import FlowView from './components/FlowView'
import { Command, Log, Party, STATUS_LABEL, TopBar, type FeedItem } from './components/RealmUi'
import { roleById } from './roles'
import './styles.css'

type RunState = { runId: string | null; prompt: string | null; statuses: Partial<Record<RoleId, AgentStatus>>; outputs: Partial<Record<RoleId, string>>; synthesis: string | null; lifecycle: 'idle' | MissionLifecycle }

const EMPTY_RUN = (): RunState => ({ runId: null, prompt: null, statuses: {}, outputs: {}, synthesis: null, lifecycle: 'idle' })
const who = (role: RoleId) => roleById(role).persona.name
const CLOSED_TEXT = { completed: 'Misión completada', cancelled: 'Misión cancelada', timed_out: 'Tiempo agotado: la misión se cerró' } as const

function missionTimeoutMs(): number {
  const configured = Number(import.meta.env.VITE_MISSION_TIMEOUT_MS)
  return Number.isFinite(configured) && configured > 0 ? configured : DEFAULT_MISSION_TIMEOUT_MS
}

/** Feed line for one stored mission event. */
function missionLine(entry: MissionLogEntry): Omit<FeedItem, 'id'> {
  switch (entry.type) {
    case 'status': return { text: `${who(entry.role)} está ${STATUS_LABEL[entry.status]}${entry.note ? `: ${entry.note}` : ''}`, role: entry.role }
    case 'done': return { text: `${who(entry.role)} publicó su respuesta`, role: entry.role, tone: 'ok' }
    case 'error': return { text: `${who(entry.role)}: ${entry.message}`, role: entry.role, tone: 'err' }
    case 'spell': return { text: entry.target ? `${who(entry.role)} ⇢ ${who(entry.target)}: le pasa contexto` : `${who(entry.role)} comparte un hallazgo`, role: entry.role }
    case 'closed': return { text: CLOSED_TEXT[entry.lifecycle], tone: entry.lifecycle === 'completed' ? 'king' : 'err' }
  }
}

function fallbackSettings(): PersistedSettings {
  return {
    version: 1, mode: 'demo', timeOfDay: 'day', byokBaseUrl: 'https://openrouter.ai/api/v1',
    roles: [
      { role: 'hackathon-orchestrator', active: true, provider: 'gpt', model: 'gpt-4o-mini' },
      { role: 'independent-validator', active: true, provider: 'gemini', model: 'gemini-2.0-flash' },
      { role: 'personal-orchestrator', active: true, provider: 'claude', model: 'claude-3-5-sonnet' },
      { role: 'security-analyst', active: true, provider: 'llama', model: 'llama3.3' },
      { role: 'software-engineer', active: true, provider: 'gpt', model: 'gpt-4o' },
      { role: 'technical-teacher-v2', active: true, provider: 'deska-agent', model: 'deska-agent' },
    ],
  }
}

export default function App({ bridge }: { bridge: DeskaBridge }) {
  const queryPrompt = (() => {
    const hashQuery = window.location.hash.split('?')[1] ?? ''
    return new URLSearchParams(hashQuery).get('q') ?? ''
  })()
  const [settings, setSettings] = useState<PersistedSettings | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [selected, setSelected] = useState<RoleId>('hackathon-orchestrator')
  const [view, setView] = useState<'map' | 'flow'>(() => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('view') === 'flujo' ? 'flow' : 'map')
  const [feed, setFeed] = useState<FeedItem[]>([])
  const feedIdRef = useRef(0)
  const [connectedTasks, setConnectedTasks] = useState(0)
  const [engine, setEngine] = useState<WorldEngine | null>(null)
  const [run, setRun] = useState<RunState>(EMPTY_RUN)
  const [running, setRunning] = useState(false)

  const engineRef = useRef<WorldEngine | null>(null)
  const runRef = useRef<RunState>(EMPTY_RUN())
  const runIdRef = useRef<string | null>(null)
  const activeRolesRef = useRef<RoleId[]>(ROLE_IDS.slice())
  const pendingEventsRef = useRef<RunEvent[]>([])
  const flushTimerRef = useRef<number | null>(null)
  /** Set only while a local (demo/BYOK) adapter runs; a Deska mission never has one. */
  const abortRef = useRef<AbortController | null>(null)
  const deadlineCancelRef = useRef<(() => void) | null>(null)
  /** Last stored Deska mission applied to the UI: its runId and newest log seq. */
  const missionSeenRef = useRef<{ runId: string; seq: number } | null>(null)
  const keyRef = useRef('')
  const readyRef = useRef(false)

  const publishRun = useCallback((next: RunState) => { runRef.current = next; setRun(next) }, [])
  const onEngine = useCallback((value: WorldEngine | null) => {
    engineRef.current = value
    setEngine(value)
    for (const [role, status] of Object.entries(runRef.current.statuses)) value?.setAgentStatus(role as RoleId, status)
  }, [])
  const addFeed = useCallback((lines: Omit<FeedItem, 'id'>[], reset = false) => {
    const items = lines.map((line) => ({ ...line, id: ++feedIdRef.current }))
    setFeed((current) => (reset ? items : [...current, ...items]).slice(-80))
  }, [])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try { await bridge.ready } catch { /* standalone bridges may resolve immediately */ }
      let loaded: PersistedSettings | null = null
      try { loaded = await bridge.storage.load() } catch { /* use session defaults when storage is unavailable */ }
      if (!loaded) {
        try { loaded = defaultSettings() } catch { loaded = fallbackSettings() }
      }
      if (cancelled) return
      activeRolesRef.current = loaded.roles.filter((item) => item.active).map((item) => item.role)
      setSettings(loaded)
      readyRef.current = true
    })()
    return () => { cancelled = true }
  }, [bridge])

  useEffect(() => {
    setConnectedTasks(bridge.connectedTasks())
    return bridge.onConnection((tasks) => setConnectedTasks(tasks))
  }, [bridge])

  /** Projects the stored Deska mission (the single source of truth) onto the UI. */
  const applyMission = useCallback((mission: Mission | null) => {
    if (!mission || abortRef.current) return // nothing stored, or a local demo/BYOK run owns the UI
    const seen = missionSeenRef.current
    const fresh = seen?.runId !== mission.runId
    const entries = mission.log.filter((entry) => fresh || entry.seq > seen.seq)
    missionSeenRef.current = { runId: mission.runId, seq: mission.log.at(-1)?.seq ?? seen?.seq ?? 0 }
    const statuses: Partial<Record<RoleId, AgentStatus>> = {}
    const outputs: Partial<Record<RoleId, string>> = {}
    for (const role of mission.roles) {
      statuses[role.role] = role.status
      const text = role.output || role.partial || (role.status === 'error' ? role.note : '')
      if (text) outputs[role.role] = text
      engineRef.current?.setAgentStatus(role.role, role.status)
    }
    runIdRef.current = mission.runId
    publishRun({ runId: mission.runId, prompt: mission.prompt, statuses, outputs, synthesis: mission.output, lifecycle: mission.lifecycle })
    setRunning(mission.running)
    if (!fresh) {
      for (const entry of entries) {
        if (entry.type === 'spell') engineRef.current?.castAgentSpell(entry.role, { kind: entry.kind, target: entry.target })
        if (entry.type === 'status' && entry.status === 'casting') engineRef.current?.castAgentSpell(entry.role)
      }
    }
    const lines = entries.map(missionLine)
    if (fresh) addFeed([{ text: `Misión desde Deska: «${mission.prompt}»`, tone: 'king' }, ...lines], true)
    else if (lines.length) addFeed(lines)
    deadlineCancelRef.current?.()
    deadlineCancelRef.current = null
    if (mission.running) {
      const runId = mission.runId
      deadlineCancelRef.current = startMissionDeadline(runId, () => runIdRef.current, () => {
        void bridge.missions.close(runId, 'timed_out').catch(() => undefined)
      }, Math.max(0, mission.deadlineAt - Date.now()), (callback, delay) => window.setTimeout(callback, delay), (timer) => window.clearTimeout(timer as number))
    }
  }, [addFeed, bridge, publishRun])

  // Hydrate after deska.ready() and follow deska.storage while this page shows the realm.
  useEffect(() => {
    let off: (() => void) | null = null
    let cancelled = false
    void bridge.ready.then(() => { if (!cancelled) off = bridge.missions.subscribe(applyMission) })
    return () => { cancelled = true; off?.() }
  }, [applyMission, bridge])

  const flushEvents = useCallback(() => {
    flushTimerRef.current = null
    const events = pendingEventsRef.current.splice(0)
    if (!events.length) return
    const next: RunState = { ...runRef.current, statuses: { ...runRef.current.statuses }, outputs: { ...runRef.current.outputs } }
    const lines: Omit<FeedItem, 'id'>[] = []
    const log = (text: string, role?: RoleId, tone?: FeedItem['tone']) => lines.push({ text, role, tone })
    for (const event of events) {
      if (event.type === 'status' && next.statuses[event.role] !== event.status) log(`${who(event.role)} está ${STATUS_LABEL[event.status]}${event.note ? `: ${event.note}` : ''}`, event.role)
      else if (event.type === 'done') log(`${who(event.role)} publicó su respuesta`, event.role, 'ok')
      else if (event.type === 'error') log(`${who(event.role)}: ${event.message}`, event.role, 'err')
      else if (event.type === 'spell') log(event.target ? `${who(event.role)} ⇢ ${who(event.target)}: le pasa contexto` : `${who(event.role)} comparte un hallazgo`, event.role)
      else if (event.type === 'synthesis') log('El Rey dictó el plan final', 'hackathon-orchestrator', 'king')
      if (event.type === 'status') next.statuses[event.role] = event.status
      else if (event.type === 'chunk') next.outputs[event.role] = (next.outputs[event.role] ?? '') + event.text
      else if (event.type === 'done') { next.statuses[event.role] = 'done'; next.outputs[event.role] = event.output }
      else if (event.type === 'error') { next.statuses[event.role] = 'error'; next.outputs[event.role] = event.message }
      else if (event.type === 'synthesis') { next.synthesis = event.text; next.statuses['hackathon-orchestrator'] = 'done' }
    }
    publishRun(next)
    if (lines.length) addFeed(lines)
  }, [addFeed, publishRun])

  const receiveEvent = useCallback((event: RunEvent) => {
    if (event.type === 'status') {
      engineRef.current?.setAgentStatus(event.role, event.status)
      if (event.status === 'casting') engineRef.current?.castAgentSpell(event.role)
    } else if (event.type === 'spell') {
      engineRef.current?.castAgentSpell(event.role, { kind: event.kind, target: event.target })
    } else if (event.type === 'done') {
      engineRef.current?.setAgentStatus(event.role, 'done')
    } else if (event.type === 'error') {
      engineRef.current?.setAgentStatus(event.role, 'error')
    } else if (event.type === 'synthesis') {
      engineRef.current?.setAgentStatus('hackathon-orchestrator', 'done')
    }
    pendingEventsRef.current.push(event)
    if (flushTimerRef.current === null) flushTimerRef.current = window.setTimeout(flushEvents, 50)
  }, [flushEvents])

  useEffect(() => () => { if (flushTimerRef.current !== null) window.clearTimeout(flushTimerRef.current) }, [])

  /** Ends whatever mission is open: a stored Deska mission or a local adapter run. */
  const endRun = useCallback((lifecycle: 'cancelled') => {
    const runId = runRef.current.runId
    if (!runId || runRef.current.lifecycle !== 'running') return
    deadlineCancelRef.current?.()
    deadlineCancelRef.current = null
    if (abortRef.current) {
      publishRun({ ...runRef.current, lifecycle })
      abortRef.current.abort()
      abortRef.current = null
      setRunning(false)
    } else {
      void bridge.missions.close(runId, lifecycle).catch(() => addFeed([{ text: 'No se pudo cerrar la misión en Deska; reintenta.', tone: 'err' }]))
    }
  }, [addFeed, bridge, publishRun])

  const changeSettings = useCallback((next: PersistedSettings) => {
    if (runRef.current.lifecycle === 'running' && (next.mode !== settings?.mode || next.roles !== settings?.roles)) endRun('cancelled')
    setSettings(next)
    const active = next.roles.filter((item) => item.active).map((item) => item.role)
    activeRolesRef.current = active
    for (const role of ROLE_IDS) engineRef.current?.setRoleActive(role, active.includes(role))
    if (readyRef.current) void bridge.storage.save(next).catch(() => undefined)
  }, [bridge, endRun, settings])

  const changeApiKey = useCallback((value: string) => { keyRef.current = value; setApiKey(value) }, [])

  const launch = useCallback((prompt: string) => {
    if (!settings || running || (settings.mode === 'deska' && !bridge.connectedTasks())) return
    const roles = settings.roles.filter((item) => item.active)
    if (!roles.length) return
    const runId = globalThis.crypto?.randomUUID?.() ?? `realm-${Date.now()}-${Math.random().toString(16).slice(2)}`
    if (settings.mode === 'deska') {
      // The panel only opens the mission in deska.storage; agents advance it via panel_action.
      setRunning(true)
      void bridge.missions.start({ runId, prompt, roles: roles.map((item) => item.role), timeoutMs: missionTimeoutMs() }).catch(() => {
        setRunning(false)
        addFeed([{ text: 'No se pudo guardar la misión en Deska.', tone: 'err' }])
      })
      return
    }
    const mode = settings.mode
    if (flushTimerRef.current !== null) window.clearTimeout(flushTimerRef.current)
    flushTimerRef.current = null
    pendingEventsRef.current = []
    const controller = new AbortController()
    abortRef.current = controller
    runIdRef.current = runId
    const statuses: Partial<Record<RoleId, AgentStatus>> = {}
    roles.forEach((item) => { statuses[item.role] = 'thinking'; engineRef.current?.setAgentStatus(item.role, 'thinking') })
    publishRun({ runId, prompt, statuses, outputs: {}, synthesis: null, lifecycle: 'running' })
    addFeed([{ text: `Misión: «${prompt}»`, tone: 'king' }], true)
    setRunning(true)
    deadlineCancelRef.current?.()
    deadlineCancelRef.current = startMissionDeadline(runId, () => runIdRef.current, () => {
      if (runRef.current.lifecycle !== 'running') return
      publishRun({ ...runRef.current, lifecycle: 'timed_out' })
      abortRef.current?.abort()
      abortRef.current = null
      setRunning(false)
    }, missionTimeoutMs(), (callback, delay) => window.setTimeout(callback, delay), (timer) => window.clearTimeout(timer as number))
    const byok: ByokSession | null = mode === 'byok' ? { baseUrl: settings.byokBaseUrl, apiKey: keyRef.current } : null
    const emitForRun = (event: RunEvent) => {
      if (runIdRef.current !== runId || runRef.current.lifecycle !== 'running') return
      receiveEvent(event)
    }
    try {
      const adapter = createAdapter(mode, { byok })
      void adapter.run({ runId, prompt, roles, signal: controller.signal }, emitForRun).catch((error: unknown) => {
        if (controller.signal.aborted || runIdRef.current !== runId || runRef.current.lifecycle !== 'running') return
        const message = error instanceof Error ? error.message : 'No se pudo ejecutar la consigna.'
        emitForRun({ type: 'error', role: 'hackathon-orchestrator', message })
      }).finally(() => {
        if (runIdRef.current === runId) {
          deadlineCancelRef.current?.()
          deadlineCancelRef.current = null
          flushEvents()
          if (runRef.current.lifecycle === 'running') publishRun({ ...runRef.current, lifecycle: 'completed' })
          setRunning(false)
          abortRef.current = null
        }
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'El adaptador no está disponible todavía.'
      emitForRun({ type: 'error', role: 'hackathon-orchestrator', message })
      deadlineCancelRef.current?.()
      deadlineCancelRef.current = null
      publishRun({ ...runRef.current, lifecycle: 'completed' })
      setRunning(false)
      abortRef.current = null
    }
  }, [addFeed, bridge, flushEvents, publishRun, receiveEvent, running, settings])

  const stop = useCallback(() => endRun('cancelled'), [endRun])
  const setTime = useCallback((time: TimeOfDay) => {
    if (!settings) return
    engineRef.current?.setTimeOfDay(time)
    changeSettings({ ...settings, timeOfDay: time })
  }, [changeSettings, settings])

  useEffect(() => () => { deadlineCancelRef.current?.(); abortRef.current?.abort() }, [])

  if (!settings) return <main className="rl rl-loading"><span>&gt; cargando el mapa…<span className="rl-cursor">▌</span></span></main>

  const blocked = settings.mode === 'deska' && !connectedTasks
  const active = settings.roles.some((role) => role.active)
  return <main className="rl">
    <TopBar mode={settings.mode} timeOfDay={settings.timeOfDay} connectedTasks={connectedTasks} engine={engine} onTime={setTime} onLink={() => setLinkOpen(true)} onModels={() => setModalOpen(true)} />
    <Party settings={settings} statuses={run.statuses} selected={selected} onSelect={setSelected} />
    <section className="rl-world" aria-label={view === 'map' ? 'Mapa en tiempo real' : 'Flujo de tus agentes'}>
      <div className="rl-tabs" role="tablist" aria-label="Vista">
        <button type="button" role="tab" aria-selected={view === 'map'} aria-controls="rl-view" onClick={() => setView('map')}>[ MAPA ]</button>
        <button type="button" role="tab" aria-selected={view === 'flow'} aria-controls="rl-view" onClick={() => setView('flow')}>[ FLUJO ]</button>
        <span className="rl-tabs-note">{settings.mode === 'deska' && running ? 'Esperando aportes · pega la instrucción de Vincular en cada tarea' : run.prompt ? `misión: ${run.prompt}` : view === 'map' ? 'tus agentes en el mundo, en tiempo real' : 'cómo viaja tu misión entre agentes'}</span>
      </div>
      <div className="rl-panel rl-map" id="rl-view" role="tabpanel">
        <CanvasStage activeRoles={activeRolesRef.current} initialTime={settings.timeOfDay} onEngine={onEngine} />
        {view === 'flow' && <FlowView settings={settings} statuses={run.statuses} running={running} synthesis={run.synthesis} connectedTasks={connectedTasks} selected={selected} onSelect={setSelected} onSettingsChange={changeSettings} onModels={() => setModalOpen(true)} />}
      </div>
      <Command onLaunch={launch} onStop={stop} running={running} disabled={!active || blocked} mcpBlocked={blocked} initialPrompt={queryPrompt} />
    </section>
    <Log selected={selected} statuses={run.statuses} outputs={run.outputs} synthesis={run.synthesis} feed={feed} running={running} lifecycle={run.lifecycle} />
    {linkOpen && <LinkModal bridge={bridge} onClose={() => setLinkOpen(false)} />}
    {modalOpen && <ConnectModal settings={settings} apiKey={apiKey} onApiKeyChange={changeApiKey} onSettingsChange={changeSettings} onClose={() => setModalOpen(false)} />}
  </main>
}
