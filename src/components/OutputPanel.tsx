import { useState, type CSSProperties } from 'react'
import type { AgentStatus, RoleId } from '../contracts'
import { ROLES } from '../roles'
import RolePersona from './RolePersona'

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
      {synthesis && <section className="synthesis-card" aria-live="polite" aria-atomic="true"><div className="synthesis-heading"><span aria-hidden="true">✦</span><div><small>SÍNTESIS DEL REY</small><strong>Decreto del Rey</strong></div><i className="synthesis-check" aria-hidden="true">✓</i></div><p>{synthesis}</p></section>}
      <div className="agent-output-list">
        {ROLES.map((role) => {
          const status = statuses[role.id] ?? 'idle'
          return <article className="agent-output" key={role.id} style={{ '--role-color': role.color } as CSSProperties}>
            <div className="agent-output-head"><RolePersona role={role} /><span className={`agent-state state-${status}`} aria-live="polite" aria-atomic="true"><i aria-hidden="true" />{role.persona.name}: {STATUS_LABEL[status].toLowerCase()}</span></div>
            <p>{outputs[role.id] || (status === 'thinking' ? 'Analizando la consigna…' : status === 'casting' ? 'Canalizando aporte…' : status === 'error' ? 'El agente reportó un error.' : 'Aún no hay aportes para esta sesión.')}</p>
          </article>
        })}
      </div>
    </div>}
  </aside>
}
