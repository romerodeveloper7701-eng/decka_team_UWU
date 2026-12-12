import { useCallback, useEffect, useRef, useState } from 'react'
import type { AgentStatus, ByokSession, DeskaBridge, ExecutionMode, PersistedSettings, RoleId, RunEvent, TimeOfDay, WorldEngine, WorldSnapshot } from './contracts'
import { createAdapter, defaultSettings } from './adapters'
import { bus } from './lib/bus'
import { ClosedRunIds } from './lib/closed-run-ids'
import { DEFAULT_MISSION_TIMEOUT_MS, startMissionDeadline } from './lib/mission-deadline'
import { ROLE_IDS } from './roles'
import CanvasStage from './components/CanvasStage'
import ConnectModal from './components/ConnectModal'
import LinkModal from './components/LinkModal'
import FlowView from './components/FlowView'
import { Command, Log, Party, STATUS_LABEL, TopBar, type FeedItem } from './components/RealmUi'
import { roleById } from './roles'
import './styles.css'

type MissionLifecycle = 'idle' | 'running' | 'completed' | 'cancelled' | 'timed_out'
type RunState = { runId: string | null; prompt: string | null; statuses: Partial<Record<RoleId, AgentStatus>>; outputs: Partial<Record<RoleId, string>>; synthesis: string | null; lifecycle: MissionLifecycle }

const EMPTY_RUN = (): RunState => ({ runId: null, prompt: null, statuses: {}, outputs: {}, synthesis: null, lifecycle: 'idle' })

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
  const closedRunIdsRef = useRef(new ClosedRunIds())
  const modeRef = useRef<ExecutionMode>('demo')
  const activeRolesRef = useRef<RoleId[]>(ROLE_IDS.slice())
  const pendingEventsRef = useRef<RunEvent[]>([])
  const flushTimerRef = useRef<number | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const deadlineCancelRef = useRef<(() => void) | null>(null)
  const keyRef = useRef('')
  const readyRef = useRef(false)

  const publishRun = useCallback((next: RunState) => { runRef.current = next; setRun(next) }, [])
  const onEngine = useCallback((value: WorldEngine | null) => { engineRef.current = value; setEngine(value) }, [])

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
      modeRef.current = loaded.mode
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

  const flushEvents = useCallback(() => {
    flushTimerRef.current = null
    const events = pendingEventsRef.current.splice(0)
    if (!events.length) return
    const next: RunState = { ...runRef.current, statuses: { ...runRef.current.statuses }, outputs: { ...runRef.current.outputs } }
    const lines: FeedItem[] = []
    const log = (text: string, role?: RoleId, tone?: FeedItem['tone']) => lines.push({ id: ++feedIdRef.current, text, role, tone })
    const who = (role: RoleId) => roleById(role).persona.name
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
    if (lines.length) setFeed((current) => [...current, ...lines].slice(-80))
  }, [publishRun])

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
    if (modeRef.current === 'deska') flushEvents()
    else if (flushTimerRef.current === null) flushTimerRef.current = window.setTimeout(flushEvents, 50)
  }, [flushEvents])

  useEffect(() => {
    const off = bus.on((message) => {
      if (message.type === 'run-started') {
        if (closedRunIdsRef.current.has(message.runId) || message.runId === runIdRef.current || runRef.current.lifecycle === 'running') return
        runIdRef.current = message.runId
        const statuses: Partial<Record<RoleId, AgentStatus>> = {}
        for (const role of message.roles) statuses[role] = 'thinking'
        publishRun({ runId: message.runId, prompt: message.prompt, statuses, outputs: {}, synthesis: null, lifecycle: 'running' })
        setFeed([{ id: ++feedIdRef.current, text: `Misión desde Deska: «${message.prompt}»`, tone: 'king' }])
        setRunning(true)
        deadlineCancelRef.current?.()
        const configuredTimeout = Number(import.meta.env.VITE_MISSION_TIMEOUT_MS)
        const timeoutMs = Number.isFinite(configuredTimeout) && configuredTimeout > 0 ? configuredTimeout : DEFAULT_MISSION_TIMEOUT_MS
        deadlineCancelRef.current = startMissionDeadline(message.runId, () => runIdRef.current, () => {
          if (runRef.current.lifecycle !== 'running') return
          publishRun({ ...runRef.current, lifecycle: 'timed_out' })
          bus.emit({ type: 'run-ended', runId: message.runId })
          abortRef.current?.abort()
          setRunning(false)
        }, timeoutMs, (callback, delay) => window.setTimeout(callback, delay), (timer) => window.clearTimeout(timer as number))
      } else if (message.type === 'run-event' && message.runId === runIdRef.current && runRef.current.lifecycle === 'running') {
        // A local DeskaAdapter run already relays bus events through its emit(); only handle
        // events here when no local adapter is relaying them (external Deska-driven activity).
        if (abortRef.current && modeRef.current === 'deska') return
        receiveEvent(message.event)
      } else if (message.type === 'run-ended' && message.runId === runIdRef.current) {
        closedRunIdsRef.current.add(message.runId)
        deadlineCancelRef.current?.()
        deadlineCancelRef.current = null
        if (runRef.current.lifecycle === 'running') {
          publishRun({ ...runRef.current, lifecycle: 'completed' })
          abortRef.current?.abort()
          abortRef.current = null
        }
        setRunning(false)
      }
    })
    return () => {
      off()
      if (flushTimerRef.current !== null) window.clearTimeout(flushTimerRef.current)
      bus.setSnapshotProvider(null)
    }
  }, [publishRun, receiveEvent])

  useEffect(() => {
    bus.setSnapshotProvider((): WorldSnapshot => ({
      world: bridge.place === 'connector' ? null : (() => { try { return engineRef.current?.getState() ?? null } catch { return null } })(),
      run: { ...runRef.current, statuses: { ...runRef.current.statuses }, outputs: { ...runRef.current.outputs } },
      activeRoles: [...activeRolesRef.current], mode: modeRef.current,
    }))
    return () => bus.setSnapshotProvider(null)
  }, [bridge])

  const changeSettings = useCallback((next: PersistedSettings) => {
    if (runRef.current.lifecycle === 'running' && (next.mode !== modeRef.current || next.roles !== settings?.roles)) {
      if (runRef.current.lifecycle === 'running') publishRun({ ...runRef.current, lifecycle: 'cancelled' })
      deadlineCancelRef.current?.()
      deadlineCancelRef.current = null
      if (runIdRef.current) bus.emit({ type: 'run-ended', runId: runIdRef.current })
      abortRef.current?.abort()
      abortRef.current = null
      setRunning(false)
    }
    setSettings(next)
    modeRef.current = next.mode
    const active = next.roles.filter((item) => item.active).map((item) => item.role)
    activeRolesRef.current = active
    for (const role of ROLE_IDS) engineRef.current?.setRoleActive(role, active.includes(role))
    if (readyRef.current) void bridge.storage.save(next).catch(() => undefined)
  }, [bridge, publishRun, settings])

  const changeApiKey = useCallback((value: string) => { keyRef.current = value; setApiKey(value) }, [])

  const launch = useCallback((prompt: string) => {
    if (!settings || running || (settings.mode === 'deska' && !bridge.connectedTasks())) return
    const roles = settings.roles.filter((item) => item.active)
    if (!roles.length) return
    if (flushTimerRef.current !== null) window.clearTimeout(flushTimerRef.current)
    flushTimerRef.current = null
    pendingEventsRef.current = []
    const runId = globalThis.crypto?.randomUUID?.() ?? `realm-${Date.now()}-${Math.random().toString(16).slice(2)}`
    const controller = new AbortController()
    abortRef.current = controller
    runIdRef.current = runId
    const statuses: Partial<Record<RoleId, AgentStatus>> = {}
    const initial = settings.mode === 'deska' ? 'idle' : 'thinking'
    roles.forEach((item) => { statuses[item.role] = initial; engineRef.current?.setAgentStatus(item.role, initial) })
    publishRun({ runId, prompt, statuses, outputs: {}, synthesis: null, lifecycle: 'running' })
    setFeed([{ id: ++feedIdRef.current, text: `Misión: «${prompt}»`, tone: 'king' }])
    setRunning(true)
    deadlineCancelRef.current?.()
    const configuredTimeout = Number(import.meta.env.VITE_MISSION_TIMEOUT_MS)
    const timeoutMs = Number.isFinite(configuredTimeout) && configuredTimeout > 0 ? configuredTimeout : DEFAULT_MISSION_TIMEOUT_MS
    deadlineCancelRef.current = startMissionDeadline(runId, () => runIdRef.current, () => {
      if (runRef.current.lifecycle !== 'running') return
      publishRun({ ...runRef.current, lifecycle: 'timed_out' })
      bus.emit({ type: 'run-ended', runId })
      abortRef.current?.abort()
      setRunning(false)
    }, timeoutMs, (callback, delay) => window.setTimeout(callback, delay), (timer) => window.clearTimeout(timer as number))
    const byok: ByokSession | null = settings.mode === 'byok' ? { baseUrl: settings.byokBaseUrl, apiKey: keyRef.current } : null
    const emitForRun = (event: RunEvent) => {
      if (runIdRef.current !== runId || runRef.current.lifecycle !== 'running') return
      receiveEvent(event)
    }
    try {
      const adapter = createAdapter(settings.mode, { byok })
      void adapter.run({ runId, prompt, roles, signal: controller.signal }, emitForRun).catch((error: unknown) => {
        if (controller.signal.aborted || runIdRef.current !== runId || runRef.current.lifecycle !== 'running') return
        const message = error instanceof Error ? error.message : 'No se pudo ejecutar la consigna.'
        emitForRun({ type: 'error', role: 'hackathon-orchestrator', message })
      }).finally(() => {
        if (runIdRef.current === runId) {
          deadlineCancelRef.current?.()
          deadlineCancelRef.current = null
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
    }
  }, [bridge, publishRun, receiveEvent, running, settings])

  const stop = useCallback(() => {
    if (!runRef.current.runId || runRef.current.lifecycle !== 'running') return
    deadlineCancelRef.current?.()
    deadlineCancelRef.current = null
    publishRun({ ...runRef.current, lifecycle: 'cancelled' })
    if (runRef.current.runId) bus.emit({ type: 'run-ended', runId: runRef.current.runId })
    abortRef.current?.abort()
    abortRef.current = null
    setRunning(false)
  }, [publishRun])
  const setTime = useCallback((time: TimeOfDay) => {
    if (!settings) return
    engineRef.current?.setTimeOfDay(time)
    changeSettings({ ...settings, timeOfDay: time })
  }, [changeSettings, settings])

  useEffect(() => () => { deadlineCancelRef.current?.(); abortRef.current?.abort() }, [])

  // Connector instances stay headless while retaining bus, run, and snapshot behavior.
  if (bridge.place === 'connector') return null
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
