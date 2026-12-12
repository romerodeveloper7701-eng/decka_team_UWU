import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { defaultSettings, runDemoPreview } from '../adapters'
import type { AgentStatus, ProviderId, RoleId, RunEvent } from '../contracts'
import { ROLES, roleById } from '../roles'
import { AsciiImageCanvas, AsciiIntroCanvas } from './ascii/react'
import { BANNER_STACK, BANNER_WIDE } from './banner'
import { PALETTE, asset, useReducedMotion } from './shared'
import { Box, Cursor, Meter } from './ui'
import './landing.css'

const EXAMPLE = 'Diseña una app de reservas para un coworking con pagos'
const KING: RoleId = 'hackathon-orchestrator'
const PROVIDERS: Record<ProviderId, string> = { claude: 'Claude', gpt: 'GPT', gemini: 'Gemini', llama: 'Llama local', 'deska-agent': 'Deska Agent' }
const SUGGESTED = Object.fromEntries(defaultSettings().roles.map((r) => [r.role, PROVIDERS[r.provider]])) as Record<RoleId, string>
const STATUS: Record<AgentStatus, string> = { idle: 'en espera', thinking: 'pensando', casting: 'escribiendo', done: 'listo', error: 'falló' }
const PROGRESS: Record<AgentStatus, number> = { idle: 0, thinking: 0.3, casting: 0.65, done: 1, error: 1 }
const INTRO = {
  handLeft: asset('landing/intro/hand-left.webp'),
  handRight: asset('landing/intro/hand-right.webp'),
  king: asset('landing/intro/king.webp'),
}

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

/* ───────────────────────── hero ───────────────────────── */

function Hero() {
  const reduced = useReducedMotion()
  const section = useRef<HTMLElement>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (reduced) return
    let frame = 0
    const measure = () => {
      frame = 0
      const el = section.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const travel = rect.height - window.innerHeight
      setProgress(travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 1)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure) }
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [reduced])

  const pct = Math.round((reduced ? 1 : progress) * 100)
  return (
    <section ref={section} className={reduced ? 'hero hero--still' : 'hero'} aria-labelledby="title">
      <div className="hero-stage">
        <div className="hero-canvas">
          <AsciiIntroCanvas
            progress={reduced ? 1 : progress}
            images={INTRO}
            palette={PALETTE}
            reducedMotion={reduced}
            label="Animación ASCII: dos manos se acercan, salta una chispa y los caracteres forman al Rey de la corte."
          />
        </div>
        <h1 id="title" className="banner">
          <span className="sr">ASCII Agent Realm</span>
          <span className="banner-wide" aria-hidden="true">{BANNER_WIDE}</span>
          <span className="banner-stack" aria-hidden="true">{BANNER_STACK}</span>
        </h1>
        <p className="hero-line">
          <span className="dim">&gt;</span> tu misión. seis agentes. un decreto.<Cursor />
        </p>
        <p className="hero-sub">Escribe una idea y seis agentes de IA la trabajan en paralelo. El Rey junta todo en un plan final.</p>
        <div className="hero-actions">
          <a className="btn btn--accent" href="#/realm">[ ENTRAR AL REINO ]</a>
          <a className="btn" href="#demo">[ probar aquí ↓ ]</a>
        </div>
        {!reduced && (
          <p className="hero-scroll" aria-hidden="true">
            scroll <Meter value={progress} width={16} label="intro" /> {String(pct).padStart(3, ' ')}%
          </p>
        )}
      </div>
    </section>
  )
}

/* ───────────────────────── cómo funciona ───────────────────────── */

const STEPS = [
  { label: '1 · MISIÓN', title: 'Escribes una idea', body: 'Una frase basta: «una app de reservas con pagos».', art: '  ┌────────┐\n  │ > idea_│\n  └────────┘' },
  { label: '2 · LA CORTE', title: 'Seis agentes la trabajan', body: 'Cada personaje mira tu idea desde su oficio, todos a la vez.', art: '  R  A  C\n  P  E  B\n  ▲▲ ▲▲ ▲▲' },
  { label: '3 · DECRETO', title: 'Recibes un plan', body: 'El Rey lee a los seis y te entrega una síntesis lista para construir.', art: '  ╔══════╗\n  ║ ≡≡≡≡ ║\n  ╚══════╝' },
]

function How() {
  return (
    <section id="como-funciona" className="sec" aria-labelledby="how-title">
      <h2 id="how-title" className="h2"><span className="dim" aria-hidden="true">## </span>Cómo funciona</h2>
      <ol className="steps">
        {STEPS.map((s, i) => (
          <li key={s.label} className="step">
            <Box label={s.label} tone={i === 2 ? 'accent' : undefined}>
              <pre className="step-art" aria-hidden="true">{s.art}</pre>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </Box>
            {i < STEPS.length - 1 && <span className="step-arrow" aria-hidden="true">──►</span>}
          </li>
        ))}
      </ol>
    </section>
  )
}

/* ───────────────────────── corte + demo ───────────────────────── */

function Court() {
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
  const spritePalette = useMemo(() => ({ ...PALETTE, accent: role.color }), [role.color])
  const output = (selected === KING && run.decree) || run.outputs[selected] || ''
  const mission = run.mission || prompt.trim()

  return (
    <>
      <section id="corte" className="sec" aria-labelledby="court-title">
        <h2 id="court-title" className="h2"><span className="dim" aria-hidden="true">## </span>La corte</h2>
        <p className="lede">Seis personajes, seis oficios. Elige uno para ver qué hace.</p>
        <ul className="cards">
          {ROLES.map((r) => {
            const on = r.id === selected
            const st = run.statuses[r.id] ?? 'idle'
            return (
              <li key={r.id}>
                <button
                  type="button"
                  className={on ? 'card is-on' : 'card'}
                  aria-pressed={on}
                  onClick={() => setSelected(r.id)}
                  style={{ '--c': r.color } as CSSProperties}
                >
                  <span className="card-top" aria-hidden="true">
                    <span>[{r.glyph}]</span>
                    <span>{on ? '◄ elegido' : ''}</span>
                  </span>
                  <span className="card-name">{r.persona.name}</span>
                  <span className="card-class">{r.persona.rpgClass} · {r.persona.title}</span>
                  <span className="card-motto">«{r.persona.motto}»</span>
                  <span className="card-meter">
                    <Meter value={PROGRESS[st]} width={10} label={`${r.persona.name}`} /> {STATUS[st]}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <section id="demo" className="sec" aria-labelledby="demo-title">
        <h2 id="demo-title" className="h2"><span className="dim" aria-hidden="true">## </span>Pruébalo aquí</h2>
        <div className="demo">
          <Box label="terminal · demo gratis, sin claves" className="demo-term">
            <form className="prompt" onSubmit={summon}>
              <label htmlFor="mission" className="prompt-label">tu misión</label>
              <div className="prompt-row">
                <span className="accent" aria-hidden="true">&gt;</span>
                <input
                  id="mission"
                  maxLength={400}
                  value={prompt}
                  placeholder={EXAMPLE}
                  autoComplete="off"
                  onChange={(e) => setPrompt(e.target.value)}
                />
              </div>
              <div className="prompt-actions">
                <button type="submit" className="btn btn--accent">[ CONVOCAR ]</button>
                {running && <button type="button" className="btn" onClick={stop}>[ detener ]</button>}
              </div>
            </form>
            <ul className="log" aria-label="Estado de cada agente">
              {ROLES.map((r) => {
                const st = run.statuses[r.id] ?? 'idle'
                return (
                  <li key={r.id}>
                    <button type="button" aria-pressed={r.id === selected} onClick={() => setSelected(r.id)} style={{ color: r.color }}>
                      {r.id === selected ? '▸' : ' '} {r.persona.name.padEnd(14, ' ')}
                    </button>
                    <Meter value={PROGRESS[st]} width={12} label={r.persona.name} />
                    <span className="dim"> {STATUS[st]}</span>
                  </li>
                )
              })}
            </ul>
          </Box>

          <Box label={`${role.glyph} · ${persona.name.toUpperCase()}`} className="demo-out" tone={selected === KING ? 'accent' : undefined}>
            <div className="out-head">
              <AsciiImageCanvas
                key={selected}
                src={asset(persona.sprite)}
                palette={spritePalette}
                cols={48}
                sourceColor
                className="out-sprite"
                label={`${persona.name} dibujado en ASCII`}
              />
              <div>
                <p className="out-class" style={{ color: role.color }}>{persona.rpgClass}</p>
                <p className="dim">{persona.title}</p>
                <p className="dim">modelo sugerido: {SUGGESTED[selected]}</p>
              </div>
            </div>
            <div className="out-body" tabIndex={0} role="region" aria-label={`Respuesta de ${persona.name}`}>
              {run.mission ? (
                <p className="out-text">{output || 'preparando respuesta…'}{running && <Cursor />}</p>
              ) : (
                <>
                  <p className="dim">// su tarea</p>
                  <p className="out-text">{role.duty}</p>
                  <p className="dim">// escribe tu misión y pulsa CONVOCAR</p>
                </>
              )}
            </div>
            {mission && (
              <a className="btn btn--line" href={`#/realm?q=${encodeURIComponent(mission)}`}>[ seguir esta misión en el reino → ]</a>
            )}
          </Box>
        </div>
        <p className="sr" aria-live="polite">{announce}</p>
      </section>
    </>
  )
}

/* ───────────────────────── modos ───────────────────────── */

const MODES = [
  ['Demo', 'Respuestas de ejemplo', 'Nada', 'Probar en 10 segundos'],
  ['BYOK', 'Tu clave (Claude, GPT, Gemini, Llama)', 'Tu API key, solo en memoria', 'Resultados reales'],
  ['Deska MCP', 'Agentes de tu escritorio Deska', 'Deska abierto', 'Trabajo real en tu equipo'],
]

function Modes() {
  return (
    <section id="modos" className="sec" aria-labelledby="modes-title">
      <h2 id="modes-title" className="h2"><span className="dim" aria-hidden="true">## </span>Tres formas de jugar</h2>
      <Box label="modos" className="modes">
        <table>
          <thead>
            <tr><th scope="col">Modo</th><th scope="col">Quién responde</th><th scope="col">Qué necesitas</th><th scope="col">Ideal para</th></tr>
          </thead>
          <tbody>
            {MODES.map(([mode, ...rest]) => (
              <tr key={mode}><th scope="row" className="accent">{mode}</th>{rest.map((c) => <td key={c}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </Box>
    </section>
  )
}

/* ───────────────────────── cierre ───────────────────────── */

function Start() {
  return (
    <section id="jugar" className="sec start" aria-labelledby="start-title">
      <Box tone="accent" className="start-box">
        <pre className="start-art" aria-hidden="true">{'   ▄▀▀▄  ▄▀▀▄  ▄▀▀▄\n   █ R█  █ A█  █ P█\n   ▀▄▄▀  ▀▄▄▀  ▀▄▄▀'}</pre>
        <h2 id="start-title" className="start-title">PRESS START</h2>
        <p>Tu corte ya está lista. Entra, escribe tu misión y mira a los seis trabajar en el mundo ASCII.</p>
        <a className="btn btn--accent btn--big" href="#/realm">[ ENTRAR AL REINO ▶ ]</a>
      </Box>
    </section>
  )
}

export default function Landing() {
  useEffect(() => {
    document.title = 'ASCII Agent Realm: seis agentes de IA trabajan tu misión'
    const id = window.location.hash.slice(1)
    if (id && !id.startsWith('/')) document.getElementById(id)?.scrollIntoView()
  }, [])

  return (
    <div className="lp">
      <a className="skip" href="#como-funciona">Saltar intro</a>
      <header className="bar">
        <a className="brand" href="#/">[ ASCII AGENT REALM ]</a>
        <nav aria-label="Principal">
          <a href="#como-funciona">cómo funciona</a>
          <a href="#corte">la corte</a>
          <a href="#demo">demo</a>
          <a className="accent" href="#/realm">jugar →</a>
        </nav>
      </header>
      <main>
        <Hero />
        <How />
        <Court />
        <Modes />
        <Start />
      </main>
      <footer className="foot">
        <pre aria-hidden="true">{'─'.repeat(240)}</pre>
        <p>ASCII Agent Realm · panel para Deska · hecho con React + Canvas · <a href="#/realm">jugar</a></p>
      </footer>
    </div>
  )
}
