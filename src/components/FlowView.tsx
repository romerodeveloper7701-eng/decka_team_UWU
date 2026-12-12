import { ProviderMark } from './ProviderMark'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import type { AgentStatus, ExecutionMode, PersistedSettings, ProviderId, RoleId } from '../contracts'
import { ROLES, roleById } from '../roles'
import { STATUS_LABEL } from './RealmUi'

/**
 * Vista de flujo tipo editor de nodos. Se construye con la configuración del usuario
 * (agentes activos, proveedor y modelo de cada uno) y se ilumina en vivo con cada ejecución.
 */

const W = 1000, H = 600
const KING: RoleId = 'hackathon-orchestrator'
const PROVIDERS: Record<ProviderId, string> = { claude: 'Claude', gpt: 'GPT', gemini: 'Gemini', llama: 'Llama', 'deska-agent': 'Agente Deska' }
const MODE: Record<ExecutionMode, string> = { demo: 'Demo', byok: 'Tu API key', deska: 'Deska MCP' }

type Box = { x: number; y: number; w: number; h: number }
const TRIGGER: Box = { x: 40, y: 258, w: 84, h: 84 }
const KING_BOX: Box = { x: 196, y: 250, w: 176, h: 100 }
const SYNTH: Box = { x: 730, y: 258, w: 84, h: 84 }
const PLAN: Box = { x: 880, y: 258, w: 84, h: 84 }
const PORT_MODEL = { x: 236, y: 350 }
const PORT_TOOL = { x: 332, y: 350 }
const SUB_MODEL = { x: 236, y: 480 }
const SUB_TOOL = { x: 332, y: 480 }
const WORKER = (i: number, n: number): Box => {
  const gap = Math.min(104, 520 / Math.max(1, n))
  return { x: 450, y: 300 - ((n - 1) * gap) / 2 + i * gap - 36, w: 214, h: 72 }
}

const right = (b: Box) => ({ x: b.x + b.w, y: b.y + b.h / 2 })
const left = (b: Box) => ({ x: b.x, y: b.y + b.h / 2 })
const curve = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  const dx = Math.max(40, (b.x - a.x) / 2)
  return `M${a.x},${a.y} C${a.x + dx},${a.y} ${b.x - dx},${b.y} ${b.x},${b.y}`
}
const drop = (a: { x: number; y: number }, b: { x: number; y: number }) => `M${a.x},${a.y} C${a.x},${a.y + 60} ${b.x},${b.y - 70} ${b.x},${b.y - 34}`
const busy = (s?: AgentStatus) => s === 'thinking' || s === 'casting'

export default function FlowView({ settings, statuses, running, synthesis, connectedTasks, selected, onSelect, onSettingsChange, onModels }: {
  settings: PersistedSettings
  statuses: Partial<Record<RoleId, AgentStatus>>
  running: boolean
  synthesis: string | null
  connectedTasks: number
  selected: RoleId
  onSelect: (r: RoleId) => void
  onSettingsChange: (s: PersistedSettings) => void
  onModels: () => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    const measure = () => setFit(Math.min(el.clientWidth / W, el.clientHeight / H) * 0.96)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const workers = ROLES.filter((r) => r.id !== KING)
  const cfg = (id: RoleId) => settings.roles.find((r) => r.role === id)
  const kingCfg = cfg(KING)
  const activeWorkers = workers.filter((r) => cfg(r.id)?.active)
  const done = activeWorkers.filter((r) => statuses[r.id] === 'done').length
  const kingState = synthesis ? 'done' : busy(statuses[KING]) || (running && done < activeWorkers.length) ? 'thinking' : statuses[KING] ?? 'idle'
  const started = running || Object.keys(statuses).length > 0

  const toggle = (id: RoleId) => onSettingsChange({ ...settings, roles: settings.roles.map((r) => (r.role === id ? { ...r, active: !r.active } : r)) })
  const scale = fit * zoom

  const onDown = (e: ReactPointerEvent) => {
    if ((e.target as HTMLElement).closest('button, select, input')) return
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current
    if (d) setPan({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y })
  }
  const onUp = () => { drag.current = null }

  return (
    <div className="fl" aria-label="Flujo de tus agentes">
      <div className="fl-head">
        <span className="fl-name">mi-flujo <span className="rl-dim">· {MODE[settings.mode]}</span></span>
        <span className={running ? 'fl-run is-live' : 'fl-run'} role="status">
          {running ? `● ejecutando · ${done}/${activeWorkers.length} agentes listos` : synthesis ? `✓ última ejecución completa · ${activeWorkers.length} agentes` : `○ ${activeWorkers.length} agentes activos`}
        </span>
      </div>

      <div className="fl-canvas" ref={host} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div className="fl-world" style={{ width: W, height: H, transform: `translate(-50%, -50%) translate(${pan.x}px, ${pan.y}px) scale(${scale})` }}>
          <svg className="fl-edges" viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
            <defs>
              <marker id="fl-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
              </marker>
            </defs>
            <path className={`fl-edge${started ? ' is-on' : ''}`} d={curve(right(TRIGGER), left(KING_BOX))} markerEnd="url(#fl-arrow)" />
            {workers.map((r, i) => {
              const box = WORKER(i, workers.length)
              const on = cfg(r.id)?.active
              const st = statuses[r.id]
              const cls = `fl-edge${on ? '' : ' is-off'}${busy(st) ? ' is-flow' : st === 'done' ? ' is-done' : ''}`
              return (
                <g key={r.id} style={{ color: r.color }}>
                  <path className={cls} d={curve(right(KING_BOX), left(box))} markerEnd="url(#fl-arrow)" />
                  <path className={cls} d={curve(right(box), left(SYNTH))} markerEnd="url(#fl-arrow)" />
                </g>
              )
            })}
            <path className={`fl-edge${synthesis ? ' is-done' : ''}`} d={curve(right(SYNTH), left(PLAN))} markerEnd="url(#fl-arrow)" />
            <path className="fl-edge fl-sub" d={drop(PORT_MODEL, SUB_MODEL)} />
            <path className={`fl-edge fl-sub${connectedTasks > 0 ? ' is-done' : ''}`} d={drop(PORT_TOOL, SUB_TOOL)} />
          </svg>

          {/* disparador */}
          <div className="fl-node fl-square" style={pos(TRIGGER)}>
            <span className="fl-bolt" aria-hidden="true">⚡</span>
            <span className="fl-icon" aria-hidden="true">&gt;_</span>
            <span className="fl-label">Cuando escribes una misión<small>disparador</small></span>
          </div>

          {/* orquestador */}
          <button
            type="button"
            className={`fl-node fl-agent is-${kingState}${selected === KING ? ' is-sel' : ''}`}
            style={{ ...pos(KING_BOX), '--c': roleById(KING).color } as CSSProperties}
            onClick={() => onSelect(KING)}
            aria-pressed={selected === KING}
            aria-label={`El Rey, orquestador: ${STATUS_LABEL[kingState as AgentStatus]}`}
          >
            <span className="fl-agent-glyph" aria-hidden="true">R</span>
            <span className="fl-agent-text" aria-hidden="true"><b>El Rey</b><small>Orquestador</small></span>
            <span className="fl-port fl-port--model" aria-hidden="true">Modelo</span>
            <span className="fl-port fl-port--tool" aria-hidden="true">Herramientas</span>
          </button>

          <button type="button" className="fl-sub-node" style={circle(SUB_MODEL)} onClick={onModels} aria-label={`Modelo del Rey: ${kingCfg ? PROVIDERS[kingCfg.provider] : '—'}. Cambiar en modelos`}>
            <span aria-hidden="true">{kingCfg ? <ProviderMark provider={kingCfg.provider} size={32} /> : '?'}</span>
            <span className="fl-label">{kingCfg ? `${PROVIDERS[kingCfg.provider]}` : 'Modelo'}<small>{kingCfg?.model || 'sin modelo'}</small></span>
          </button>
          <div className={connectedTasks > 0 ? 'fl-sub-node is-live' : 'fl-sub-node'} style={circle(SUB_TOOL)}>
            <span aria-hidden="true"><ProviderMark provider="deska-agent" size={32} /></span>
            <span className="fl-label">Deska MCP<small>{connectedTasks} {connectedTasks === 1 ? 'agente conectado' : 'agentes conectados'}</small></span>
          </div>

          {/* agentes */}
          {workers.map((r, i) => {
            const c = cfg(r.id)
            const on = c?.active ?? false
            const st = statuses[r.id] ?? 'idle'
            return (
              <div key={r.id} className={`fl-node fl-worker is-${on ? st : 'off'}${selected === r.id ? ' is-sel' : ''}`} style={{ ...pos(WORKER(i, workers.length)), '--c': r.color } as CSSProperties}>
                <button type="button" className="fl-worker-main" onClick={() => onSelect(r.id)} aria-pressed={selected === r.id} aria-label={`${r.persona.name}, ${r.persona.job}: ${on ? STATUS_LABEL[st] : 'desactivado'}`}>
                  <span className="fl-agent-glyph" aria-hidden="true">{r.glyph}</span>
                  <span className="fl-agent-text" aria-hidden="true">
                    <b>{r.persona.job}</b>
                    <small>{r.persona.name} · {c ? PROVIDERS[c.provider] : '—'}</small>
                  </span>
                </button>
                <button type="button" className="fl-toggle" onClick={() => toggle(r.id)} aria-pressed={on} aria-label={`${on ? 'Desactivar' : 'Activar'} ${r.persona.job}`}>
                  {on ? '[x]' : '[ ]'}
                </button>
                {on && st === 'done' && <span className="fl-badge" aria-hidden="true">✓</span>}
                {on && st === 'error' && <span className="fl-badge is-err" aria-hidden="true">!</span>}
              </div>
            )
          })}

          {/* síntesis y salida */}
          <div className={`fl-node fl-square${synthesis ? ' is-done' : kingState === 'thinking' && done === activeWorkers.length && running ? ' is-thinking' : ''}`} style={{ ...pos(SYNTH), '--c': roleById(KING).color } as CSSProperties}>
            <span className="fl-icon" aria-hidden="true">♛</span>
            <span className="fl-label">El Rey sintetiza<small>une las respuestas</small></span>
          </div>
          <div className={`fl-node fl-square${synthesis ? ' is-done' : ''}`} style={pos(PLAN)}>
            <span className="fl-icon" aria-hidden="true">≡</span>
            <span className="fl-label">Plan final<small>{synthesis ? 'listo' : 'esperando'}</small></span>
          </div>
        </div>

        <div className="fl-zoom" role="toolbar" aria-label="Zoom del flujo">
          <button type="button" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }) }} aria-label="Ajustar a la pantalla">[ ⛶ ]</button>
          <button type="button" onClick={() => setZoom((z) => Math.min(2.5, z * 1.2))} aria-label="Acercar">[ + ]</button>
          <button type="button" onClick={() => setZoom((z) => Math.max(0.4, z / 1.2))} aria-label="Alejar">[ − ]</button>
        </div>
        <p className="fl-hint" aria-hidden="true">arrastra para moverte · [x] activa o desactiva un agente · toca un nodo para ver su trabajo</p>
      </div>
    </div>
  )
}

const pos = (b: Box): CSSProperties => ({ left: b.x, top: b.y, width: b.w, height: b.h })
const circle = (c: { x: number; y: number }): CSSProperties => ({ left: c.x - 34, top: c.y - 34 })
