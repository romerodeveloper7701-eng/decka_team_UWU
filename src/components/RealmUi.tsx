import { ProviderMark } from './ProviderMark'
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import type { AgentStatus, ExecutionMode, PersistedSettings, RoleId, TimeOfDay, WorldEngine } from '../contracts'
import { ROLES, roleById } from '../roles'

export const STATUS_LABEL: Record<AgentStatus, string> = { idle: 'en espera', thinking: 'pensando', casting: 'escribiendo', done: 'listo', error: 'error' }
const STATUS_FILL: Record<AgentStatus, number> = { idle: 0, thinking: 0.3, casting: 0.65, done: 1, error: 1 }
const MODE_LABEL: Record<ExecutionMode, string> = { demo: 'DEMO', byok: 'BYOK', deska: 'DESKA MCP' }
const PROVIDER_LABEL: Record<string, string> = { claude: 'Claude', gpt: 'GPT', gemini: 'Gemini', llama: 'Llama', 'deska-agent': 'Deska' }

export interface FeedItem { id: number; text: string; role?: RoleId; tone?: 'ok' | 'err' | 'king' }

export function Bar({ value, width = 10 }: { value: number; width?: number }) {
  const full = Math.round(Math.max(0, Math.min(1, value)) * width)
  return <span className="rl-bar" aria-hidden="true">[<b>{'█'.repeat(full)}</b><i>{'░'.repeat(width - full)}</i>]</span>
}

/* ── barra superior ── */
export function TopBar({ mode, timeOfDay, connectedTasks, engine, onTime, onLink, onModels }: {
  mode: ExecutionMode; timeOfDay: TimeOfDay; connectedTasks: number; engine: WorldEngine | null
  onTime: (t: TimeOfDay) => void; onLink: () => void; onModels: () => void
}) {
  const [fps, setFps] = useState(0)
  useEffect(() => {
    const tick = () => setFps(engine?.getState().fps ?? 0)
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [engine])
  const linked = connectedTasks > 0
  return (
    <header className="rl-top">
      <a className="rl-brand" href="#/" aria-label="ASCII Agent Realm, volver a la portada">
        <img src={import.meta.env.BASE_URL + 'icon.svg'} alt="" width="24" height="24" /> [ ASCII AGENT REALM ]
      </a>
      <h1 className="sr">Mapa de agentes</h1>
      <div className="rl-chips" role="status">
        <span className="rl-chip">modo <b>{MODE_LABEL[mode]}</b></span>
        <span className={linked ? 'rl-chip is-live' : 'rl-chip'}>{linked ? '●' : '○'} MCP <b>{linked ? 'permitido' : 'sin confirmar'}</b></span>
        <span className="rl-chip rl-fps" aria-hidden="true">{String(fps).padStart(2, ' ')} fps</span>
      </div>
      <div className="rl-actions">
        <button type="button" className="rl-btn" onClick={() => onTime(timeOfDay === 'day' ? 'night' : 'day')} aria-label={timeOfDay === 'day' ? 'Cambiar a noche' : 'Cambiar a día'}>
          [ {timeOfDay === 'day' ? '☾ noche' : '☼ día'} ]
        </button>
        <a className="rl-btn" href="https://www.deska.dev/docs" target="_blank" rel="noreferrer">[ docs Deska ↗ ]</a>
        <button type="button" className="rl-btn" onClick={onModels}>[ modelos ]</button>
        <button type="button" className="rl-btn rl-btn--accent" onClick={onLink}>[ VINCULAR MCP DESKA ]</button>
      </div>
    </header>
  )
}

/* ── marco de grupo (party frame de MMO) ── */
export function Party({ settings, statuses, selected, onSelect }: {
  settings: PersistedSettings; statuses: Partial<Record<RoleId, AgentStatus>>; selected: RoleId; onSelect: (r: RoleId) => void
}) {
  return (
    <nav className="rl-party rl-panel" aria-label="Agentes del grupo">
      <h2 className="rl-title">GRUPO <span>{settings.roles.filter((r) => r.active).length}/6</span></h2>
      <ul>
        {ROLES.map((role) => {
          const cfg = settings.roles.find((r) => r.role === role.id)
          const active = cfg?.active ?? false
          const st = statuses[role.id] ?? 'idle'
          const on = role.id === selected
          return (
            <li key={role.id}>
              <button
                type="button"
                className={`rl-member is-${st}${on ? ' is-sel' : ''}${active ? '' : ' is-off'}`}
                style={{ '--c': role.color } as CSSProperties}
                aria-pressed={on}
                onClick={() => onSelect(role.id)}
              >
                <span className="rl-glyph" aria-hidden="true">{role.glyph}</span>
                <span className="rl-member-main">
                  <span className="rl-member-name">{role.persona.name}{cfg && <ProviderMark provider={cfg.provider} />}</span>
                  <span className="rl-member-class">{role.persona.job} · {cfg ? `${PROVIDER_LABEL[cfg.provider] ?? cfg.provider}` : '—'}</span>
                  <span className="rl-member-state"><Bar value={active ? STATUS_FILL[st] : 0} /> {active ? STATUS_LABEL[st] : 'fuera del grupo'}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="rl-keys" aria-hidden="true">WASD / ←↑↓→ mover · clic caminar · espacio hechizo</p>
    </nav>
  )
}

/* ── panel derecho: agente elegido, decreto y registro ── */
export function Log({ selected, statuses, outputs, synthesis, feed, running, lifecycle }: {
  selected: RoleId; statuses: Partial<Record<RoleId, AgentStatus>>; outputs: Partial<Record<RoleId, string>>
  synthesis: string | null; feed: FeedItem[]; running: boolean; lifecycle: 'idle' | 'running' | 'completed' | 'cancelled' | 'timed_out'
}) {
  const role = roleById(selected)
  const st = statuses[selected] ?? 'idle'
  const out = outputs[selected]
  const lifecycleLabel = lifecycle === 'running' ? 'Misión activa' : lifecycle === 'completed' ? 'Misión completada' : lifecycle === 'cancelled' ? 'Misión cancelada' : lifecycle === 'timed_out' ? 'Tiempo agotado' : 'En reposo'
  const logRef = useRef<HTMLOListElement>(null)
  useEffect(() => { const el = logRef.current; if (el) el.scrollTop = el.scrollHeight }, [feed])
  return (
    <aside className="rl-side" aria-label="Actividad">
      {synthesis && (
        <section className="rl-panel rl-decree" aria-live="polite">
          <h2 className="rl-title">✦ PLAN FINAL DEL REY</h2>
          <p>{synthesis}</p>
        </section>
      )}
      <section className="rl-panel rl-agent" style={{ '--c': role.color } as CSSProperties} aria-labelledby="rl-agent-title">
        <div className="rl-agent-head">
          <img src={import.meta.env.BASE_URL + role.persona.sprite} alt="" width={56} height={56} />
          <div>
            <h2 id="rl-agent-title" className="rl-agent-name">{role.persona.name}</h2>
            <p className="rl-job">{role.persona.job}</p>
            <p className="rl-dim">{role.persona.does}</p>
            <p className="rl-dim"><Bar value={STATUS_FILL[st]} width={12} /> {STATUS_LABEL[st]}</p>
          </div>
        </div>
        <div className="rl-agent-body" tabIndex={0} role="region" aria-label={`Respuesta de ${role.persona.name}`}>
          {out
            ? <p>{out}{running && st !== 'done' && <span className="rl-cursor" aria-hidden="true">▌</span>}</p>
            : <><p className="rl-dim">// su tarea</p><p>{role.duty}</p></>}
        </div>
      </section>
      <section className="rl-panel rl-feed" aria-labelledby="rl-feed-title">
        <p role="status" aria-live="polite" data-mission-state={lifecycle}>{lifecycleLabel}</p>
        <h2 id="rl-feed-title" className="rl-title">REGISTRO <span>{running ? '● en vivo' : '○ en reposo'}</span></h2>
        <ol ref={logRef} aria-live="polite" aria-relevant="additions">
          {feed.length === 0 && <li className="rl-dim">// aquí verás cómo hablan tus agentes entre sí</li>}
          {feed.map((f) => (
            <li key={f.id} className={f.tone ? `is-${f.tone}` : undefined} style={f.role ? { color: roleById(f.role).color } : undefined}>
              <span className="rl-dim" aria-hidden="true">› </span>{f.text}
            </li>
          ))}
        </ol>
      </section>
    </aside>
  )
}

/* ── línea de mando ── */
export function Command({ onLaunch, onStop, running, disabled, mcpBlocked, initialPrompt }: {
  onLaunch: (p: string) => void; onStop: () => void; running: boolean; disabled: boolean; mcpBlocked: boolean; initialPrompt: string
}) {
  const [prompt, setPrompt] = useState(initialPrompt)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (running || disabled || !prompt.trim()) return
    onLaunch(prompt.trim())
    setPrompt('')
  }
  return (
    <form className="rl-command" onSubmit={submit}>
      <label htmlFor="rl-prompt" className="sr">Misión para tus agentes</label>
      <span className="rl-prompt-glyph" aria-hidden="true">&gt;</span>
      <input
        id="rl-prompt"
        value={prompt}
        maxLength={2000}
        autoComplete="off"
        onChange={(e) => setPrompt(e.target.value)}
        placeholder={mcpBlocked ? 'Abre el panel en Deska y permite su MCP' : disabled ? 'activa al menos un agente en [ modelos ]' : 'escribe una misión para tu equipo…'}
        disabled={running || disabled}
      />
      {running
        ? <button type="button" className="rl-btn" onClick={onStop}>[ ■ parar ]</button>
        : <button type="submit" className="rl-btn rl-btn--accent" disabled={disabled || !prompt.trim()}>[ ENVIAR ]</button>}
    </form>
  )
}
