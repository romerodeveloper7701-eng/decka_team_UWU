import { useEffect, useRef, useState } from 'react'
import type { DeskaBridge, RoleId } from '../contracts'
import { ROLES, roleById } from '../roles'
import './link-modal.css'

/** Agentes que pueden entrar al reino a través del MCP de Deska. Logos: Simple Icons (CC0), marcas de sus dueños. */
export const AGENTS = [
  { id: 'claude', name: 'Claude Code', maker: 'Anthropic', logo: 'logos/claudeapp.svg', role: 'hackathon-orchestrator' },
  { id: 'codex', name: 'Codex', maker: 'OpenAI', logo: 'logos/openaiapp.svg', role: 'software-engineer' },
  { id: 'gemini', name: 'Antigravity', maker: 'Google · Gemini', logo: 'logos/antigravity.svg', role: 'independent-validator' },
  { id: 'cursor', name: 'Cursor', maker: 'Anysphere', logo: 'logos/cursorapp.svg', role: 'security-analyst' },
  { id: 'other', name: 'Otro agente con MCP', maker: 'OpenCode, Hermes, Pi…', logo: '', role: 'personal-orchestrator' },
] as const satisfies readonly { id: string; name: string; maker: string; logo: string; role: RoleId }[]

type AgentId = typeof AGENTS[number]['id']

const DOCS_BASE = 'https://www.deska.dev/docs/'
export const DOCS = {
  agents: DOCS_BASE + 'coding-agents',
  panelMcp: DOCS_BASE + 'panel-mcp',
}

export const logoUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`

export function agentPrompt(role: RoleId) {
  const persona = roleById(role).persona
  return [
    'Conéctate al panel «ASCII Agent Realm» con el MCP de Deska.',
    '1. Llama panels_connected y busca el panel ASCII Agent Realm.',
    '2. Con panel_action llama read_world_state para ver el mapa.',
    `3. Trabaja como ${persona.name} (role: "${role}"):`,
    '   · assign_role_status para avisar si piensas, escribes o terminaste;',
    '   · publish_agent_output para publicar tu respuesta (final: true al acabar);',
    '   · trigger_agent_spell con target para ayudar a otro agente del mapa.',
  ].join('\n')
}

export default function LinkModal({ bridge, onClose, initial }: { bridge: DeskaBridge | null; onClose: () => void; initial?: AgentId }) {
  const dialog = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState<AgentId | null>(initial ?? null)
  const [roles, setRoles] = useState<Record<AgentId, RoleId>>(() => Object.fromEntries(AGENTS.map((a) => [a.id, a.role])) as Record<AgentId, RoleId>)
  const [copied, setCopied] = useState<AgentId | null>(null)
  const [tasks, setTasks] = useState(() => bridge?.connectedTasks() ?? 0)
  const inDeska = Boolean(bridge?.available)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => bridge?.onConnection(setTasks), [bridge])

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    dialog.current?.querySelector<HTMLElement>('button')?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopPropagation(); close.current(); return }
      if (event.key !== 'Tab' || !dialog.current) return
      const items = [...dialog.current.querySelectorAll<HTMLElement>('button, select, a[href], textarea')]
      const first = items[0], last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; previous?.focus() }
  }, [])

  useEffect(() => {
    if (open) {
      const row = dialog.current?.querySelector<HTMLElement>('.lk-row.is-open')
      row?.scrollIntoView({ block: 'nearest' })
    }
    setCopied(null)
  }, [open, roles])

  const copy = async (id: AgentId) => {
    try { await navigator.clipboard.writeText(agentPrompt(roles[id])); setCopied(id) } catch { setCopied(null) }
  }

  return (
    <div className="lk-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="lk" role="dialog" aria-modal="true" aria-labelledby="lk-title" ref={dialog}>
        <div className="lk-head">
          <h2 id="lk-title">Vincular agentes</h2>
          <button type="button" className="lk-x" onClick={onClose} aria-label="Cerrar">[ esc ]</button>
        </div>
        <p className="lk-lede">
          Elige un agente, dale un rol y pega la instrucción en una tarea de Deska. Entra al mapa en cuanto llama al MCP.
        </p>
        <p className={inDeska ? 'lk-status is-live' : 'lk-status'} role="status">
          {inDeska
            ? <>● MCP de Deska activo · {tasks} {tasks === 1 ? 'agente conectado' : 'agentes conectados'}</>
            : <>○ Estás fuera de Deska. Abre ASCII Agent Realm como panel en Deska para que tus agentes puedan entrar.</>}
        </p>

        <ul className="lk-list">
          {AGENTS.map((agent) => {
            const expanded = open === agent.id
            const role = roleById(roles[agent.id])
            return (
              <li key={agent.id} className={expanded ? 'lk-row is-open' : 'lk-row'}>
                <div className="lk-main">
                  <span className="lk-logo" aria-hidden="true">
                    {agent.logo ? <img src={logoUrl(agent.logo)} alt="" width={28} height={28} /> : '{ }'}
                  </span>
                  <span className="lk-name">
                    <strong>{agent.name}</strong>
                    <small>{agent.maker}</small>
                  </span>
                  <button
                    type="button"
                    className="lk-btn"
                    aria-expanded={expanded}
                    aria-controls={`lk-${agent.id}`}
                    onClick={() => setOpen(expanded ? null : agent.id)}
                  >
                    {expanded ? '[ cerrar ]' : '[ vincular ]'}
                  </button>
                </div>
                {expanded && (
                  <div className="lk-steps" id={`lk-${agent.id}`}>
                    <label className="lk-role">
                      <span>rol en el mapa</span>
                      <select value={roles[agent.id]} onChange={(e) => setRoles({ ...roles, [agent.id]: e.target.value as RoleId })} style={{ color: role.color }}>
                        {ROLES.map((r) => <option key={r.id} value={r.id}>{r.glyph} · {r.persona.name}: {r.persona.rpgClass}</option>)}
                      </select>
                    </label>
                    <ol>
                      <li>Instala ASCII Agent Realm (o cárgalo en <em>Build a panel</em>) y permite su MCP cuando Deska lo pregunte.</li>
                      <li>En esta misma computadora, abre una tarea con <strong>{agent.name}</strong> como sesión de agente, no en una terminal.</li>
                      <li>Pega esta instrucción:</li>
                    </ol>
                    <pre className="lk-prompt" tabIndex={0} aria-label={`Instrucción para ${agent.name}`}>{agentPrompt(roles[agent.id])}</pre>
                    <div className="lk-actions">
                      <button type="button" className="lk-btn lk-btn--accent" onClick={() => copy(agent.id)}>
                        {copied === agent.id ? '[ ✓ copiado ]' : '[ copiar instrucción ]'}
                      </button>
                      <a className="lk-btn" href="#/realm">[ ver el mapa → ]</a>
                      <a className="lk-btn" href={DOCS.agents} target="_blank" rel="noreferrer">[ guía de agentes ↗ ]</a>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        <p className="lk-foot">
          Según la <a href={DOCS.panelMcp} target="_blank" rel="noreferrer">documentación de Deska</a>, solo las tareas supervisadas de esta computadora y de tu cuenta llegan al MCP del panel; un agente en una terminal no.
          Sin claves nuevas: cada agente usa su propia cuenta. Cada marca pertenece a su dueño.
        </p>
      </div>
    </div>
  )
}
