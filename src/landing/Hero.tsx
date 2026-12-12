import { useEffect, useRef, useState } from 'react'
import { AsciiIntroCanvas } from './ascii/react'
import { PALETTE, asset, useReducedMotion } from './shared'

const IMAGES = {
  handLeft: asset('landing/intro/hand-left.webp'),
  handRight: asset('landing/intro/hand-right.webp'),
  king: asset('landing/intro/king.webp'),
}

/** Intro fijada: el fotograma es función del scroll de la sección, hacia abajo y hacia arriba. */
export default function Hero() {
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

  return (
    <section ref={section} className={reduced ? 'lp-hero lp-hero--still' : 'lp-hero'} aria-labelledby="lp-title">
      <div className="lp-stage">
        <div className="lp-object">
          <AsciiIntroCanvas
            progress={reduced ? 1 : progress}
            images={IMAGES}
            palette={PALETTE}
            reducedMotion={reduced}
            className="lp-object-canvas"
            label="Animación en ASCII: la mano de quien programa y un guantelete se acercan, saltan chispas al tocarse y los caracteres forman al Rey de la corte."
          />
        </div>
        <div className="lp-wordmark">
          <h1 id="lp-title">ASCII AGENT REALM</h1>
        </div>
        <p className="lp-support">Tu misión, seis agentes, un decreto.</p>
        <p className="lp-lede">
          Escribe una consigna y una corte de seis agentes de IA la trabaja en paralelo dentro de un mundo ASCII. El Rey te entrega la síntesis.
        </p>
        <div className="lp-row">
          <p>Seis agentes en paralelo</p>
          <a className="lp-button lp-button--accent" href="#/realm">Entrar al reino</a>
          <p>Gratis, sin claves</p>
        </div>
        {!reduced && (
          <p className="lp-hint" aria-hidden="true" style={{ opacity: progress > 0.04 ? 0 : 1 }}>Desplázate para empezar</p>
        )}
      </div>
    </section>
  )
}
