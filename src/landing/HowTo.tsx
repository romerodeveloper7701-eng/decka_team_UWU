import { useRef, useState, type KeyboardEvent } from 'react'
import { Pic } from './shared'

const STAGES = [
  { id: 'mision', name: 'La misión', image: 'landing/scenes/mision.png', alt: 'Escena pixel art de la misión que llega a la corte.',
    text: 'Escribe lo que quieres construir en una frase. «Una app de reservas con pagos» basta.' },
  { id: 'corte', name: 'La corte se reparte', image: 'landing/scenes/corte.png', alt: 'Escena pixel art de la corte repartiéndose el trabajo.',
    text: 'La Cartógrafa traza el plan, el Erudito la arquitectura, la Paladina los riesgos, el Bardo la explicación. Cada uno con su modelo.' },
  { id: 'hechizos', name: 'Hechizos en paralelo', image: 'landing/scenes/hechizos.png', alt: 'Escena pixel art de los personajes lanzando hechizos a la vez.',
    text: 'Los seis trabajan a la vez. En el mapa ves quién piensa, quién lanza y quién terminó.' },
  { id: 'arquera', name: 'La Arquera valida', image: 'landing/personas/independent-validator.png', alt: 'La Arquera, clase Exploradora, en pixel art.',
    text: 'Antes del decreto, la Arquera revisa que cada criterio se pueda comprobar.' },
  { id: 'decreto', name: 'El decreto del Rey', image: 'landing/scenes/decreto.png', alt: 'Escena pixel art del Rey proclamando el decreto.',
    text: 'El Rey une los aportes en una síntesis con objetivo, pasos y riesgos. Lista para pegar en tu editor.' },
]

export default function HowTo() {
  const [open, setOpen] = useState(0)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  const onKey = (event: KeyboardEvent, index: number) => {
    const last = STAGES.length - 1
    const next =
      event.key === 'ArrowRight' || event.key === 'ArrowDown' ? (index === last ? 0 : index + 1)
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (index === 0 ? last : index - 1)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : null
    if (next === null) return
    event.preventDefault()
    setOpen(next)
    buttons.current[next]?.focus()
  }

  return (
    <section id="como-se-juega" className="lp-section lp-how" aria-labelledby="lp-how-title" tabIndex={-1}>
      <div className="lp-intro lp-reveal">
        <h2 id="lp-how-title">Cómo se juega</h2>
        <p>Cada consigna es una misión. La corte la reparte, cada personaje lanza su hechizo en paralelo y el Rey une los resultados en un solo decreto que puedes copiar.</p>
      </div>
      <div className="lp-accordion lp-reveal">
        {STAGES.map((stage, index) => {
          const isOpen = index === open
          return (
            <div key={stage.id} className={`lp-panel lp-panel--${index}${isOpen ? ' is-open' : ''}`}>
              <h3>
                <button
                  type="button"
                  ref={(el) => { buttons.current[index] = el }}
                  id={`lp-tab-${stage.id}`}
                  aria-expanded={isOpen}
                  aria-controls={`lp-panel-${stage.id}`}
                  onClick={() => setOpen(index)}
                  onKeyDown={(event) => onKey(event, index)}
                >
                  <span>{stage.name}</span>
                </button>
              </h3>
              <div id={`lp-panel-${stage.id}`} className="lp-panel-body" role="region" aria-labelledby={`lp-tab-${stage.id}`} hidden={!isOpen}>
                <p>{stage.text}</p>
                <Pic path={stage.image} alt={stage.alt} className="lp-panel-art" />
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
