import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { defaultSettings, runDemoPreview } from '../adapters'
import type { AgentStatus, ProviderId, RoleDef, RoleId, RunEvent } from '../contracts'
import { ROLES, roleById } from '../roles'
import { AsciiImageCanvas } from './ascii/react'
import { PALETTE, Pic, asset } from './shared'

const EXAMPLE = 'Diseña una app de reservas para un coworking con pagos'
const PROVIDERS: Record<ProviderId, string> = { claude: 'Claude', gpt: 'GPT', gemini: 'Gemini', llama: 'Llama local', 'deska-agent': 'Deska Agent' }
const STATUS: Record<AgentStatus, string> = { idle: 'En espera', thinking: 'Pensando', casting: 'Canalizando', done: 'Completado', error: 'Falló' }
const SUGGESTED = Object.fromEntries(defaultSettings().roles.map((r) => [r.role, PROVIDERS[r.provider]])) as Record<RoleId, string>
const KING: RoleId = 'hackathon-orchestrator'

interface Run {
  mission: string
  outputs: Partial<Record<RoleId, string>>
  statuses: Partial<Record<RoleId, AgentStatus>>
  decree: string
}

const emptyRun = (mission = ''): Run => ({ mission, outputs: {}, statuses: {}, decree: '' })

function apply(run: Run, event: RunEvent) {
  if (event.type === 'status') run.statuses[event.role] = event.status
  else if (event.type === 'chunk') run.outputs[event.role] = (run.outputs[event.role] ?? '') + event.text
  else if (event.type === 'done') { run.statuses[event.role] = 'done'; run.outputs[event.role] = event.output }
  else if (event.type === 'error') { run.statuses[event.role] = 'error'; run.outputs[event.role] = event.message }
  else if (event.type === 'synthesis') run.decree = event.text
}

/** Sprite pixel que pasa a ASCII al apuntarlo, enfocarlo o pulsarlo. */
function Portrait({ role }: { role: RoleDef }) {
  const [pinned, setPinned] = useState(false)
  const [near, setNear] = useState(false)
  const ascii = pinned || near
  const { persona } = role
  return (
    <button
      type="button"
      className={ascii ? 'lp-portrait is-ascii' : 'lp-portrait'}
      aria-pressed={pinned}
      aria-label={`Ver a ${persona.name}, clase ${persona.rpgClass}, en ASCII`}
      onClick={() => setPinned((value) => !value)}
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') setNear(true) }}
      onPointerLeave={() => setNear(false)}
      onFocus={(event) => setNear(event.currentTarget.matches(':focus-visible'))}
      onBlur={() => setNear(false)}
    >
      <Pic path={persona.sprite} alt={`${persona.name}, ${persona.rpgClass}, en pixel art`} />
      {ascii && (
        <AsciiImageCanvas
          src={asset(persona.sprite)}
          palette={PALETTE}
          cols={64}
          className="lp-portrait-ascii"
          label={`${persona.name} dibujado en caracteres ASCII`}
        />
      )}
    </button>
  )
}

export default function Court() {
  const [prompt, setPrompt] = useState('')
  const [selected, setSelected] = useState<RoleId>(KING)
  const [run, setRun] = useState<Run>(() => emptyRun())
  const [running, setRunning] = useState(false)
  const [announce, setAnnounce] = useState('')
  const abort = useRef<AbortController | null>(null)
  const frame = useRef(0)

  useEffect(() => () => { abort.current?.abort(); cancelAnimationFrame(frame.current) }, [])

  const summon = useCallback(async (event: FormEvent) => {
    event.preventDefault()
    const mission = prompt.trim() || EXAMPLE
    abort.current?.abort()
    cancelAnimationFrame(frame.current)
    frame.current = 0
    const controller = new AbortController()
    abort.current = controller
    if (!prompt.trim()) setPrompt(mission)
    const live = emptyRun(mission)
    const paint = () => {
      frame.current = 0
      setRun({ ...live, outputs: { ...live.outputs }, statuses: { ...live.statuses } })
    }
    paint()
    setRunning(true)
    setAnnounce('La corte recibió tu misión y está trabajando.')
    try {
      await runDemoPreview(mission, controller.signal, (e) => {
        if (controller.signal.aborted) return
        apply(live, e)
        if (e.type === 'done') setAnnounce(`${roleById(e.role).persona.name} terminó.`)
        else if (e.type === 'error') setAnnounce(`${roleById(e.role).persona.name} no pudo responder.`)
        else if (e.type === 'synthesis') setAnnounce('El Rey dictó el decreto.')
        if (!frame.current) frame.current = requestAnimationFrame(paint)
      })
    } catch {
      if (!controller.signal.aborted) setAnnounce('La corte no pudo responder. Vuelve a convocarla.')
    }
    if (!controller.signal.aborted) {
      cancelAnimationFrame(frame.current)
      paint()
      setRunning(false)
    }
  }, [prompt])

  const stop = () => {
    abort.current?.abort()
    setRunning(false)
    setAnnounce('Misión detenida.')
  }

  const role = roleById(selected)
  const { persona } = role
  const output = (selected === KING && run.decree) || run.outputs[selected] || ''
  const status = run.statuses[selected] ?? 'idle'
  const mission = run.mission || prompt.trim()

  return (
    <section id="corte" className="lp-section lp-court" aria-labelledby="lp-court-title" tabIndex={-1}>
      <div className="lp-court-side lp-reveal">
        <h2 id="lp-court-title">Convoca a la corte</h2>
        <form className="lp-mission" onSubmit={summon}>
          <label htmlFor="lp-mission-input">Tu misión</label>
          <textarea
            id="lp-mission-input"
            rows={2}
            maxLength={400}
            value={prompt}
            placeholder={EXAMPLE}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }}
          />
          <div className="lp-mission-actions">
            <button type="submit" className="lp-button lp-button--accent">Convocar</button>
            {running && <button type="button" className="lp-button" onClick={stop}>Detener</button>}
          </div>
        </form>
        <ul className="lp-names" aria-label="Personajes de la corte">
          {ROLES.map((item) => (
            <li key={item.id}>
              <button type="button" aria-pressed={item.id === selected} onClick={() => setSelected(item.id)}>
                <span>{item.persona.name}</span>
                {run.statuses[item.id] && <small>{STATUS[run.statuses[item.id]!]}</small>}
              </button>
            </li>
          ))}
        </ul>
        <a className="lp-link" href={mission ? `#/realm?q=${encodeURIComponent(mission)}` : '#/realm'}>
          Seguir esta misión en el reino
        </a>
      </div>
      <div className="lp-court-stage lp-reveal">
        <article className="lp-scroll" data-ui="" aria-label={`Pergamino de ${persona.name}`} key={selected}>
          <header className="lp-scroll-head">
            <Portrait role={role} />
            <div>
              <h3>{persona.name}</h3>
              <p>{persona.rpgClass}, {persona.title.charAt(0).toLowerCase() + persona.title.slice(1)}</p>
              <p className="lp-motto">«{persona.motto}»</p>
              <p>Modelo sugerido: {SUGGESTED[selected]}</p>
            </div>
          </header>
          <div className="lp-scroll-body" tabIndex={0} role="region" aria-label={`Respuesta de ${persona.name}`}>
            {run.mission ? (
              <>
                <p className="lp-scroll-state">{STATUS[status]}: {run.mission}</p>
                <p className="lp-output">{output || 'Preparando su hechizo…'}</p>
              </>
            ) : (
              <>
                <p className="lp-scroll-state">Su tarea en cada misión</p>
                <p className="lp-duty">{role.duty}</p>
                <p>Escribe tu misión y pulsa Convocar: aquí aparecerá su respuesta, palabra por palabra.</p>
              </>
            )}
          </div>
        </article>
        <p className="lp-sr" aria-live="polite">{announce}</p>
      </div>
    </section>
  )
}
