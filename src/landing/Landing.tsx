import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type RefObject } from 'react'
import { runDemoPreview } from '../adapters'
import LinkModal, { AGENTS, logoUrl } from '../components/LinkModal'
import type { AgentStatus, DeskaBridge, RoleId, RunEvent } from '../contracts'
import { ROLES, roleById } from '../roles'
import { AsciiImageCanvas, AsciiIntroCanvas } from './ascii/react'
import { BANNER_STACK, BANNER_WIDE } from './banner'
import { PALETTE, asset, useReducedMotion } from './shared'
import { Box, Cursor, Meter } from './ui'
import './landing.css'

const EXAMPLE = 'Diseña una app de reservas para un coworking con pagos'
const KING: RoleId = 'hackathon-orchestrator'
const STATUS: Record<AgentStatus, string> = { idle: 'en espera', thinking: 'pensando', casting: 'escribiendo', done: 'listo', error: 'falló' }
const PROGRESS: Record<AgentStatus, number> = { idle: 0, thinking: 0.3, casting: 0.65, done: 1, error: 1 }
const INTRO = {
  handLeft: asset('landing/intro/hand-left.webp'),
  handRight: asset('landing/intro/hand-right.webp'),
  king: asset('landing/intro/king.webp'),
}
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const name = (role: RoleId) => roleById(role).persona.name

type AgentId = typeof AGENTS[number]['id']
type OpenLink = (agent?: AgentId) => void

/* ───────────────────────── hero: el lienzo queda fijo y la página pasa por encima ───────────────────────── */

const BOOT = [
  { at: 0.06, text: 'conectando agentes al MCP de Deska', ok: true },
  { at: 0.3, text: 'repartiendo roles: rey, arquera, erudito…', ok: true },
  { at: 0.54, text: 'abriendo el mapa en tiempo real', ok: true },
  { at: 0.78, text: 'tu equipo está listo. baja ↓', ok: false },
]

function useScrollStage(hero: RefObject<HTMLElement | null>, reduced: boolean) {
  const [state, setState] = useState({ progress: reduced ? 1 : 0, fade: 0 })
  useEffect(() => {
    if (reduced) { setState({ progress: 1, fade: 1 }); return }
    let frame = 0
    const measure = () => {
      frame = 0
      const el = hero.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const travel = rect.height - window.innerHeight
      const progress = travel > 0 ? clamp(-rect.top / travel) : 1
      // Al terminar el intro el lienzo no se corta: se atenúa durante una pantalla más.
      const fade = clamp((-rect.top - travel) / (window.innerHeight * 0.9))
      setState((s) => (Math.abs(s.progress - progress) < 0.001 && Math.abs(s.fade - fade) < 0.001 ? s : { progress, fade }))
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
  }, [hero, reduced])
  return state
}

function Hero({ onLink }: { onLink: OpenLink }) {
  const reduced = useReducedMotion()
  const section = useRef<HTMLElement>(null)
  const { progress, fade } = useScrollStage(section, reduced)

  return (
    <>
      <div className="stage" style={{ opacity: 1 - fade * 0.84 }}>
        <AsciiIntroCanvas
          progress={progress}
          images={INTRO}
          palette={PALETTE}
          reducedMotion={reduced}
          label="Animación ASCII: dos manos se acercan, salta una chispa y los caracteres forman al Rey, líder de tus agentes."
        />
      </div>
      <section ref={section} className={reduced ? 'hero hero--still' : 'hero'} aria-labelledby="title">
        <div className="hero-sticky">
          <div className="hero-top">
            <span className="banner-wide" aria-hidden="true">{BANNER_WIDE}</span>
            <span className="banner-stack" aria-hidden="true">{BANNER_STACK}</span>
          </div>
          <div className="hero-copy">
            <h1 id="title">Tus agentes de IA, en un solo mapa</h1>
            <p className="hero-sub">
              Conecta Claude Code, Codex o Gemini al MCP de Deska y mira en tiempo real cómo se reparten el trabajo, cada uno con su rol.
            </p>
            <div className="hero-actions">
              <button type="button" className="btn btn--accent" onClick={() => onLink()}>[ VINCULAR MCP DESKA ]</button>
              <a className="btn" href="#/realm">[ abrir el mapa → ]</a>
            </div>
            <ol className="boot" aria-label="Cómo funciona">
              {BOOT.map((line, i) => {
                const local = reduced ? 1 : clamp((progress - line.at) / 0.16)
                const shown = Math.round(line.text.length * local)
                const last = i === BOOT.length - 1
                return (
                  <li key={line.text} className={local > 0 ? 'is-on' : ''}>
                    <span className="sr">{line.text}</span>
                    <span aria-hidden="true">
                      <span className="accent">&gt;</span> {line.text.slice(0, shown)}
                      {local >= 1 && line.ok && <span className="ok"> [ok]</span>}
                      {((local > 0 && local < 1) || (last && local >= 1)) && <Cursor />}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>
          {!reduced && (
            <p className="hero-scroll" aria-hidden="true">
              <Meter value={progress} width={20} label="intro" /> {String(Math.round(progress * 100)).padStart(3, ' ')}%
            </p>
          )}
        </div>
      </section>
    </>
  )
}

/* ───────────────────────── cómo funciona ───────────────────────── */

const FEATURES = [
  { tag: '#1 VINCULA', title: 'Un clic por agente', body: 'Elige Claude Code, Codex, Gemini o Cursor y pega una instrucción en su tarea de Deska. Entra por el MCP, sin claves nuevas.', art: '[agente] ──mcp──► [deska]\n                    │\n                    ▼\n                 [ mapa ]' },
  { tag: '#2 ASIGNA', title: 'Cada uno con su rol', body: 'El Rey coordina, la Arquera valida, el Erudito programa, la Paladina cuida la seguridad. Sabes quién hace qué de un vistazo.', art: '  R ─┬─ A  validar\n     ├─ E  programar\n     ├─ P  seguridad\n     └─ B  explicar' },
  { tag: '#3 OBSERVA', title: 'Míralos hablar entre sí', body: 'El mapa muestra en vivo quién piensa, quién escribe y quién ayuda a quién. Como un MMO, pero tu equipo son agentes.', art: '  A ⇢ ⇢ ⇢ R\n  ▲       ▼\n  E ⇠ ⇠ ⇠ P\n  pensando… ▌' },
  { tag: '#4 RECIBE', title: 'Un plan, no seis chats', body: 'El Rey lee lo que publicó cada agente y te entrega una sola síntesis lista para construir.', art: '  ╔══════════╗\n  ║ DECRETO  ║\n  ║ ≡≡≡≡≡≡≡≡ ║\n  ╚══════════╝' },
]

function How() {
  return (
    <section id="como-funciona" className="sec" aria-labelledby="how-title">
      <h2 id="how-title" className="h2 rv">Cómo funciona</h2>
      <p className="lede rv">Cuatro pasos. Ningún archivo de configuración.</p>
      <div className="features">
        {FEATURES.map((f, i) => (
          <article key={f.tag} className="feature rv" style={{ '--d': i } as CSSProperties}>
            <p className="tag">{f.tag}</p>
            <h3>{f.title}</h3>
            <p>{f.body}</p>
            <pre className="feature-art" aria-hidden="true">{f.art}</pre>
          </article>
        ))}
      </div>
    </section>
  )
}

/* ───────────────────────── vincular ───────────────────────── */

function Agents({ onLink }: { onLink: OpenLink }) {
  return (
    <section id="vincular" className="sec" aria-labelledby="link-title">
      <h2 id="link-title" className="h2 rv">Vincula tus agentes</h2>
      <p className="lede rv">Cada agente entra al mapa por el MCP de Deska con el rol que tú elijas.</p>
      <ul className="agents">
        {AGENTS.map((a, i) => {
          const role = roleById(a.role)
          return (
            <li key={a.id} className="agent rv" style={{ '--d': i, '--c': role.color } as CSSProperties}>
              <span className="agent-logo" aria-hidden="true">
                {a.logo ? <img src={logoUrl(a.logo)} alt="" width={32} height={32} /> : '{ }'}
              </span>
              <h3>{a.name}</h3>
              <p className="dim">{a.maker}</p>
              <p className="agent-role">rol sugerido: <span>[{role.glyph}] {role.persona.name}</span></p>
              <button type="button" className="btn btn--line" onClick={() => onLink(a.id)} aria-label={`Vincular ${a.name} al MCP de Deska`}>[ Vincular MCP Deska ]</button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ───────────────────────── roles ───────────────────────── */

function Roles({ selected, onSelect }: { selected: RoleId; onSelect: (r: RoleId) => void }) {
  return (
    <section id="roles" className="sec" aria-labelledby="roles-title">
      <h2 id="roles-title" className="h2 rv">Qué hace cada agente</h2>
      <p className="lede rv">
        Los personajes son solo una forma fácil de recordarlos. Detrás de cada uno hay un rol real: el Rey es el orquestador, el Erudito el ingeniero, la Paladina la analista de seguridad…
      </p>
      <ul className="cards">
        {ROLES.map((r, i) => {
          const on = r.id === selected
          return (
            <li key={r.id} className="rv" style={{ '--d': i } as CSSProperties}>
              <button type="button" className={on ? 'card is-on' : 'card'} aria-pressed={on} onClick={() => onSelect(r.id)} style={{ '--c': r.color } as CSSProperties} aria-label={`${r.persona.name} es el ${r.persona.job}. Verlo en el mapa`}>
                <span className="card-top" aria-hidden="true"><span>[{r.glyph}] {r.persona.name}</span><span>{on ? '◄ en el mapa' : 'ver en el mapa →'}</span></span>
                <span className="card-job" aria-hidden="true"><span className="dim">=</span> {r.persona.job}</span>
                <span className="card-duty" aria-hidden="true">{r.persona.does}</span>
                <span className="card-when" aria-hidden="true"><b>úsalo:</b> {r.persona.when}</span>
                <span className="card-id" aria-hidden="true">rol: {r.id}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="rv roles-wrap">
        <table className="roles-table">
          <caption className="sr">Equivalencias entre personaje y rol real</caption>
          <thead><tr><th scope="col">personaje</th><th scope="col">rol real</th><th scope="col">clase</th><th scope="col">id para el MCP</th></tr></thead>
          <tbody>
            {ROLES.map((r) => (
              <tr key={r.id} style={{ '--c': r.color } as CSSProperties}>
                <th scope="row"><span className="glyph">{r.glyph}</span> {r.persona.name}</th>
                <td>{r.persona.job}</td>
                <td className="dim">{r.persona.rpgClass}</td>
                <td><code>{r.id}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/* ───────────────────────── mapa en vivo ───────────────────────── */

const MAP = [
  '  ^^^ ^^         bosque          ~~~~~~~~    ',
  ' ^^^^^^^      ♣ ♣ ♣ ♣ ♣ ♣      ~~~~~~~~~~   ',
  '    {A}        ·       ·          {C}      ',
  '  arquera       ·     ·        cartógrafa   ',
  '       ·  ·  ·   ╔═══════╗  ·  ·  ·         ',
  ' {P} ·  ·  ·  ═══╣  {R}  ╠═══  ·  ·  ·  {E} ',
  ' paladina        ╚═══════╝          erudito ',
  '    ♣ ♣             ·                       ',
  '   ♣ ♣ ♣     ·  ·  {B}  ·  ·     ^^^  ^^^   ',
  '                  bardo         ^^^^^ ^^^^^ ',
]
const GLYPH_ROLE = Object.fromEntries(ROLES.map((r) => [r.glyph, r.id])) as Record<string, RoleId>

function AsciiMap({ statuses, selected, onSelect }: { statuses: Partial<Record<RoleId, AgentStatus>>; selected: RoleId; onSelect: (r: RoleId) => void }) {
  return (
    <div className="map" role="group" aria-label="Mapa: elige un personaje para ver su trabajo">
      {MAP.map((line, y) => (
        <div key={y} className="map-line">
          {line.split(/(\{[A-Z]\})/).map((part, x) => {
            const m = /^\{([A-Z])\}$/.exec(part)
            if (!m) return <span key={x} aria-hidden="true">{part}</span>
            const id = GLYPH_ROLE[m[1]]
            const r = roleById(id)
            const st = statuses[id] ?? 'idle'
            return (
              <button
                key={x}
                type="button"
                className={`map-pin is-${st}${id === selected ? ' is-sel' : ''}`}
                style={{ '--c': r.color } as CSSProperties}
                aria-pressed={id === selected}
                aria-label={`${r.persona.name}: ${STATUS[st]}`}
                onClick={() => onSelect(id)}
              >
                [{r.glyph}]
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

interface Run {
  mission: string
  outputs: Partial<Record<RoleId, string>>
  statuses: Partial<Record<RoleId, AgentStatus>>
  decree: string
  feed: { id: number; text: string; role?: RoleId }[]
}
const emptyRun = (mission = ''): Run => ({ mission, outputs: {}, statuses: {}, decree: '', feed: [] })
let feedId = 0

function apply(run: Run, event: RunEvent) {
  const log = (text: string, role?: RoleId) => { run.feed = [...run.feed, { id: ++feedId, text, role }].slice(-7) }
  if (event.type === 'status') {
    if (run.statuses[event.role] !== event.status) log(`${name(event.role)} está ${STATUS[event.status]}`, event.role)
    run.statuses[event.role] = event.status
  } else if (event.type === 'chunk') run.outputs[event.role] = (run.outputs[event.role] ?? '') + event.text
  else if (event.type === 'done') { run.statuses[event.role] = 'done'; run.outputs[event.role] = event.output; log(`${name(event.role)} publicó su respuesta`, event.role) }
  else if (event.type === 'error') { run.statuses[event.role] = 'error'; run.outputs[event.role] = event.message; log(`${name(event.role)} falló`, event.role) }
  else if (event.type === 'spell') log(event.target ? `${name(event.role)} ⇢ ${name(event.target)}: le pasa contexto` : `${name(event.role)} comparte un hallazgo`, event.role)
  else if (event.type === 'synthesis') { run.decree = event.text; log('El Rey dictó el plan final', KING) }
}

function Live({ selected, onSelect }: { selected: RoleId; onSelect: (r: RoleId) => void }) {
  const [prompt, setPrompt] = useState('')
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
    const paint = () => { frame.current = 0; setRun({ ...live, outputs: { ...live.outputs }, statuses: { ...live.statuses } }) }
    paint()
    setRunning(true)
    setAnnounce('Tus agentes recibieron la misión.')
    try {
      await runDemoPreview(mission, controller.signal, (e) => {
        if (controller.signal.aborted) return
        apply(live, e)
        if (e.type === 'done') setAnnounce(`${name(e.role)} terminó.`)
        else if (e.type === 'synthesis') setAnnounce('El Rey dictó el plan final.')
        if (!frame.current) frame.current = requestAnimationFrame(paint)
      })
    } catch {
      if (!controller.signal.aborted) setAnnounce('No hubo respuesta. Vuelve a intentarlo.')
    }
    if (!controller.signal.aborted) { cancelAnimationFrame(frame.current); paint(); setRunning(false) }
  }, [prompt])

  const stop = () => { abort.current?.abort(); setRunning(false); setAnnounce('Misión detenida.') }

  const role = roleById(selected)
  const { persona } = role
  const spritePalette = useMemo(() => ({ ...PALETTE, accent: role.color }), [role.color])
  const output = (selected === KING && run.decree) || run.outputs[selected] || ''
  const status = run.statuses[selected] ?? 'idle'
  const mission = run.mission || prompt.trim()

  return (
    <section id="mapa" className="sec" aria-labelledby="live-title">
      <h2 id="live-title" className="h2 rv">El mapa, en vivo</h2>
      <p className="lede rv">Pruébalo aquí con agentes de demostración: escribe una misión y mira cómo se coordinan.</p>
      <div className="live rv">
        <Box label="mapa · demo sin claves" className="live-map">
          <AsciiMap statuses={run.statuses} selected={selected} onSelect={onSelect} />
          <form className="prompt" onSubmit={summon}>
            <label htmlFor="mission" className="prompt-label">tu misión</label>
            <div className="prompt-row">
              <span className="accent" aria-hidden="true">&gt;</span>
              <input id="mission" maxLength={400} value={prompt} placeholder={EXAMPLE} autoComplete="off" onChange={(e) => setPrompt(e.target.value)} />
            </div>
            <div className="prompt-actions">
              <button type="submit" className="btn btn--accent">[ ENVIAR A LOS AGENTES ]</button>
              {running && <button type="button" className="btn" onClick={stop}>[ parar ]</button>}
            </div>
          </form>
          <ul className="feed" aria-label="Actividad de los agentes">
            {run.feed.length === 0 && <li className="dim">// aquí verás cómo hablan entre sí</li>}
            {run.feed.map((f) => (
              <li key={f.id} style={{ color: f.role ? roleById(f.role).color : undefined }}><span className="dim">›</span> {f.text}</li>
            ))}
          </ul>
        </Box>

        <Box label={`${role.glyph} · ${persona.name.toUpperCase()}`} className="live-out" tone={selected === KING ? 'accent' : undefined}>
          <div className="out-head">
            <div className="out-sprite"><AsciiImageCanvas key={selected} src={asset(persona.sprite)} palette={spritePalette} cols={48} sourceColor label={`${persona.name} dibujado en ASCII`} /></div>
            <div>
              <p className="out-class" style={{ color: role.color }}>{persona.rpgClass}</p>
              <p className="dim">{persona.title}</p>
              <p className="out-meter"><Meter value={PROGRESS[status]} width={12} label={persona.name} /> {STATUS[status]}</p>
            </div>
          </div>
          <div className="out-body" tabIndex={0} role="region" aria-label={`Respuesta de ${persona.name}`}>
            {run.mission
              ? <p className="out-text">{output || 'preparando respuesta…'}{running && <Cursor />}</p>
              : <><p className="dim">// su tarea</p><p className="out-text">{role.duty}</p></>}
          </div>
          {mission && <a className="btn btn--line" href={`#/realm?q=${encodeURIComponent(mission)}`}>[ abrir esta misión en el mapa completo → ]</a>}
          <a className="btn btn--line" href="#/realm?view=flujo">[ ver tu flujo como nodos → ]</a>
        </Box>
      </div>
      <p className="sr" aria-live="polite">{announce}</p>
    </section>
  )
}

/* ───────────────────────── documentación de Deska ───────────────────────── */

const D = 'https://www.deska.dev/docs/'
const REPO = 'https://github.com/0xPasho/deska-panels-examples'
const CLONE = `git clone ${REPO}.git\ncd deska-panels-examples\nnpm install\nnpm run preview -- starter`
const DOC_GROUPS = [
  { title: 'Empezar con Deska', links: [
    ['Quickstart', 'getting-started', 'Instalar Deska y conocer el lienzo.'],
    ['Tu primera tarea de agente', 'tutorial-first-task', 'Pedirle algo a un agente y revisar su trabajo.'],
    ['Tareas en paralelo', 'tutorial-parallel-tasks', 'Varios agentes trabajando a la vez.'],
    ['Agentes de código', 'coding-agents', 'Claude Code, Codex, Cursor, Antigravity, OpenCode…'],
  ] },
  { title: 'Conectar agentes y paneles', links: [
    ['MCP para paneles', 'panel-mcp', 'Cómo un agente usa panels_connected y panel_action.'],
    ['Paneles de la comunidad', 'community-panels', 'Instalar paneles hechos por otros.'],
    ['El Marketplace', 'store', 'Dónde buscar e instalar paneles.'],
    ['Problemas comunes', 'troubleshooting', 'Preguntas frecuentes y soluciones.'],
  ] },
  { title: 'Crear tu propio panel', links: [
    ['Tu primer panel', 'tutorial-first-panel', 'Tutorial paso a paso con el SDK.'],
    ['Referencia de panel.json', 'panel-manifest', 'Permisos, acciones y MCP del panel.'],
    ['Referencia del SDK', 'panel-sdk', 'storage, agent, eventos y más.'],
    ['Qué puedes construir', 'panel-recipes', 'Recetas: pizarra, juego, notas, panel para agentes.'],
    ['Probar y depurar', 'panel-debugging', 'Errores típicos y cómo verlos.'],
    ['Publicar tu panel', 'panel-publishing', 'Enviar a revisión y actualizar versiones.'],
  ] },
] as const

function Resources() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(CLONE); setCopied(true); window.setTimeout(() => setCopied(false), 2000) } catch { setCopied(false) }
  }
  return (
    <section id="recursos" className="sec" aria-labelledby="res-title">
      <h2 id="res-title" className="h2 rv">Documentación de Deska, a la mano</h2>
      <p className="lede rv">Los enlaces oficiales que necesitas para conectar agentes y crear paneles, en un solo lugar. Se abren en una pestaña nueva.</p>
      <div className="docs">
        {DOC_GROUPS.map((g, i) => (
          <nav key={g.title} className="docs-group rv" style={{ '--d': i } as CSSProperties} aria-label={g.title}>
            <h3>{g.title}</h3>
            <ul>
              {g.links.map(([label, slug, text]) => (
                <li key={slug}>
                  <a href={D + slug} target="_blank" rel="noreferrer">{label} <span aria-hidden="true">↗</span></a>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <Box label="repositorio de paneles de ejemplo" className="repo rv" tone="accent">
        <div className="repo-inner">
          <div>
            <h3><a href={REPO} target="_blank" rel="noreferrer">github.com/0xPasho/deska-panels-examples <span aria-hidden="true">↗</span></a></h3>
            <p className="dim">El panel del tutorial (<code>starter/</code>) y más de 20 ejemplos listos para copiar. Requiere Node 20 o superior.</p>
            <p className="repo-links">
              <a href={D + 'panel-examples'} target="_blank" rel="noreferrer">[ guía de ejemplos ↗ ]</a>
              <a href={D + 'build-panels'} target="_blank" rel="noreferrer">[ cómo crear paneles ↗ ]</a>
            </p>
          </div>
          <div className="repo-code">
            <pre tabIndex={0} aria-label="Comandos para probar los ejemplos">{CLONE}</pre>
            <button type="button" className="btn btn--accent" onClick={copy}>{copied ? '[ ✓ copiado ]' : '[ copiar comandos ]'}</button>
          </div>
        </div>
      </Box>
    </section>
  )
}

/* ───────────────────────── preguntas ───────────────────────── */

const FAQ = [
  ['¿Qué es ASCII Agent Realm?', 'Un panel para Deska que muestra a tus agentes de IA en un mapa. Cada uno tiene un rol y ves en tiempo real cómo hablan y se reparten el trabajo.'],
  ['¿Por qué parece un MMO?', 'Porque se entiende al instante: un personaje por agente, un oficio por personaje y un lugar en el mapa. Ver «la Arquera está validando» es más claro que leer seis logs.'],
  ['¿Qué necesito?', 'Deska y al menos un agente con MCP: Claude Code, Codex, Gemini o Cursor. Para probar no necesitas nada; la demo funciona sin claves.'],
  ['¿Cómo se conecta un agente?', 'Instala el panel y permite su MCP cuando Deska lo pregunte. Luego abre una tarea con tu agente en la misma computadora y pega la instrucción de «Vincular MCP Deska». El agente usa panels_connected y panel_action para avisar su estado y publicar sus respuestas.'],
  ['¿Dónde está la documentación de Deska?', 'En deska.dev/docs. Arriba, en «Documentación de Deska, a la mano», están los enlaces clave y el repositorio de paneles de ejemplo.'],
  ['¿Dónde quedan mis claves?', 'Tus agentes usan su propia cuenta. Si usas tu propia API key (BYOK), vive solo en memoria y nunca se guarda.'],
]

function Faq() {
  return (
    <section id="preguntas" className="sec faq" aria-labelledby="faq-title">
      <h2 id="faq-title" className="h2 rv">Preguntas</h2>
      <div className="faq-list">
        {FAQ.map(([q, a], i) => (
          <details key={q} className="rv" style={{ '--d': i } as CSSProperties}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

/* ───────────────────────── página ───────────────────────── */

export default function Landing({ bridge }: { bridge: DeskaBridge }) {
  const root = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState<RoleId>(KING)
  const [link, setLink] = useState<{ agent?: AgentId } | null>(null)
  const openLink: OpenLink = useCallback((agent) => setLink({ agent }), [])
  const pickFromRoster = useCallback((r: RoleId) => {
    setSelected(r)
    document.getElementById('mapa')?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    document.title = 'ASCII Agent Realm: conecta tus agentes al MCP de Deska'
    const id = window.location.hash.slice(1)
    if (id && !id.startsWith('/')) document.getElementById(id)?.scrollIntoView()
    const el = root.current
    if (!el || !('IntersectionObserver' in window)) return
    // Sin JS todo queda visible; con JS cada bloque entra al aparecer en pantalla.
    el.classList.add('js-reveal')
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target) }
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' })
    el.querySelectorAll('.rv').forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [])

  return (
    <div className="lp" ref={root}>
      <a className="skip" href="#como-funciona">Saltar intro</a>
      <header className="bar">
        <a className="brand" href="#/">[ ASCII AGENT REALM ]</a>
        <nav aria-label="Principal">
          <a href="#como-funciona">cómo funciona</a>
          <a href="#vincular">agentes</a>
          <a href="#roles">roles</a>
          <a href="#mapa">mapa</a>
          <a href="#recursos">docs</a>
          <button type="button" className="bar-cta" onClick={() => openLink()}>[ vincular ]</button>
        </nav>
      </header>
      <main>
        <Hero onLink={openLink} />
        <div className="content">
          <How />
          <Agents onLink={openLink} />
          <Roles selected={selected} onSelect={pickFromRoster} />
          <Live selected={selected} onSelect={setSelected} />
          <Resources />
          <Faq />
          <section className="sec end" aria-labelledby="end-title">
            <h2 id="end-title" className="end-title rv">Abre el mapa y mira a tus agentes trabajar</h2>
            <div className="hero-actions rv">
              <button type="button" className="btn btn--accent btn--big" onClick={() => openLink()}>[ VINCULAR MCP DESKA ]</button>
              <a className="btn btn--big" href="#/realm">[ abrir el mapa → ]</a>
            </div>
          </section>
        </div>
      </main>
      <footer className="foot">
        <div className="foot-banner" aria-hidden="true">
          <span className="banner-wide">{BANNER_WIDE}</span>
          <span className="banner-stack">{BANNER_STACK}</span>
        </div>
        <p>ASCII Agent Realm · panel para Deska · <a href="https://www.deska.dev/docs" target="_blank" rel="noreferrer">docs de Deska ↗</a> · logos vía Simple Icons, cada marca es de su dueño · <a href="#/realm">abrir el mapa</a></p>
      </footer>
      {link && <LinkModal bridge={bridge} initial={link.agent} onClose={() => setLink(null)} />}
    </div>
  )
}
