import { useEffect, useState } from 'react'
import type { ExecutionMode, TimeOfDay, WorldEngine } from '../contracts'

interface HudProps {
  mode: ExecutionMode
  timeOfDay: TimeOfDay
  onTimeChange: (time: TimeOfDay) => void
  onConnect: () => void
  onLink: () => void
  connectedTasks: number
  engine: WorldEngine | null
}

export default function Hud({ mode, timeOfDay, onTimeChange, onConnect, onLink, connectedTasks, engine }: HudProps) {
  const [fps, setFps] = useState(0)
  useEffect(() => {
    const update = () => setFps(engine?.getState().fps ?? 0)
    update()
    const timer = window.setInterval(update, 500)
    return () => window.clearInterval(timer)
  }, [engine])

  return (
    <header className="hud">
      <div className="brand-block">
        <div className="brand-emblem" aria-hidden="true">✳</div>
        <div><h1>ASCII Agent Realm</h1><p>Tus agentes de IA, en un solo mapa</p></div>
      </div>
      <div className="hud-tools">
        <a className="back-home" href="#/" aria-label="Volver a la portada">Volver a la portada</a>
        <div className="hud-stats">
          <span className={`mode-badge mode-${mode}`}>{mode === 'demo' ? 'DEMO' : mode === 'byok' ? 'BYOK' : 'DESKA'}</span>
          <span className="connection-state"><i className={connectedTasks > 0 ? 'status-dot is-online' : 'status-dot'} />{connectedTasks} Deska</span>
          <span className="fps-value"><b>{fps}</b> FPS</span>
        </div>
        <div className="hud-actions">
          <button className="button button-quiet time-button" onClick={() => onTimeChange(timeOfDay === 'day' ? 'night' : 'day')}>
            <span aria-hidden="true">{timeOfDay === 'day' ? '☾' : '☼'}</span> {timeOfDay === 'day' ? 'Noche' : 'Día'}
          </button>
          <button className="button button-quiet" onClick={onConnect}><span aria-hidden="true">⌘</span> Modelos</button>
          <button className="button button-accent connect-button" onClick={onLink}>Vincular MCP Deska</button>
        </div>
      </div>
      <div className="touch-spell-wrap">
        <button className="touch-spell" onClick={() => engine?.castPlayerSpell()} aria-label="Lanzar hechizo">✦ Hechizo</button>
      </div>
    </header>
  )
}
