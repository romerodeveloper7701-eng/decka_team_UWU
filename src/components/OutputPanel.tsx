import { useState, type CSSProperties } from 'react'
import type { AgentStatus, RoleId } from '../contracts'
import { ROLES } from '../roles'

interface OutputPanelProps {
  statuses: Partial<Record<RoleId, AgentStatus>>
  outputs: Partial<Record<RoleId, string>>
  synthesis: string | null
  running: boolean
}

const STATUS_LABEL: Record<AgentStatus, string> = { idle: 'En espera', thinking: 'Pensando', casting: 'Canalizando', done: 'Completado', error: 'Error' }

export default function OutputPanel({ statuses, outputs, synthesis, running }: OutputPanelProps) {
  const [open, setOpen] = useState(true)
  return <aside className={`output-panel ${open ? 'is-expanded' : 'is-collapsed'}`}>
    <button className="output-toggle" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
      <span className="output-toggle-icon">{open ? '⌄' : '⌃'}</span><span>Salida Completa</span>
      <span className={`output-live ${running ? 'live-active' : ''}`}><i />{running ? 'EN CURSO' : 'ARCHIVO'}</span>
    </button>
    {open && <div className="output-content">
      {synthesis && <section className="synthesis-card"><div className="synthesis-heading"><span>✦</span><div><small>SÍNTESIS DEL ORQUESTADOR</small><strong>Conclusión del equipo</strong></div><i className="synthesis-check">✓</i></div><p>{synthesis}</p></section>}
      <div className="agent-output-list">
        {ROLES.map((role) => {
          const status = statuses[role.id] ?? 'idle'
          return <article className="agent-output" key={role.id} style={{ '--role-color': role.color } as CSSProperties}>
            <div className="agent-output-head"><span className="output-glyph">{role.glyph}</span><strong>{role.label}</strong><span className={`agent-state state-${status}`}><i />{STATUS_LABEL[status]}</span></div>
            <p>{outputs[role.id] || (status === 'thinking' ? 'Analizando la consigna…' : status === 'casting' ? 'Canalizando aporte…' : status === 'error' ? 'El agente reportó un error.' : 'Aún no hay aportes para esta sesión.')}</p>
          </article>
        })}
      </div>
    </div>}
  </aside>
}
