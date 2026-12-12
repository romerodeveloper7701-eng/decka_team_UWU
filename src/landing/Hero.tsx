import { useEffect, useRef, useState } from 'react'
import { AsciiIntroCanvas } from './ascii/react'
import { HERO_PALETTE, asset, useReducedMotion } from './shared'

const IMAGES = {
  handLeft: asset('landing/intro/hand-left.webp'),
  handRight: asset('landing/intro/hand-right.webp'),
  king: asset('landing/intro/king.webp'),
}

const START = 0.3

/** El motor recorta las sombras: sin aclarar los medios tonos, el busto y las manos salen casi vacíos. */
function lift(src: string, gamma: number) {
  return new Promise<string>((resolve) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth / 2
      canvas.height = img.naturalHeight / 2
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return resolve(src)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const lut = Array.from({ length: 256 }, (_, v) => Math.round(255 * (v / 255) ** gamma))
      for (let i = 0; i < pixels.data.length; i += 4) for (let c = 0; c < 3; c++) pixels.data[i + c] = lut[pixels.data[i + c]]
      ctx.putImageData(pixels, 0, 0)
      resolve(canvas.toDataURL())
    }
    img.onerror = () => resolve(src)
    img.src = src
  })
}

function useLifted() {
  const [images, setImages] = useState<typeof IMAGES | null>(null)
  useEffect(() => {
    let alive = true
    Promise.all([lift(IMAGES.handLeft, 0.7), lift(IMAGES.handRight, 0.7), lift(IMAGES.king, 0.55)]).then(([handLeft, handRight, king]) => {
      if (alive) setImages({ handLeft, handRight, king })
    })
    return () => { alive = false }
  }, [])
  return images
}

/** Intro fijada: el fotograma es función del scroll de la sección, hacia abajo y hacia arriba. */
export default function Hero() {
  const reduced = useReducedMotion()
  const section = useRef<HTMLElement>(null)
  const [progress, setProgress] = useState(0)
  const images = useLifted()
  const frameAt = reduced ? 1 : START + (1 - START) * progress
  // La chispa existe solo alrededor del contacto (0,47 en la línea de tiempo del motor).
  const spark = Math.max(0, 1 - Math.abs(frameAt - 0.47) / 0.08)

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
          {images && (
            <AsciiIntroCanvas
              // El motor no pinta nada en 0: la primera pantalla arranca con las manos ya visibles.
              progress={frameAt}
              images={images}
              palette={HERO_PALETTE}
              reducedMotion={reduced}
              className="lp-object-canvas"
              label="Animación en ASCII: la mano de quien programa y un guantelete se acercan, saltan chispas al tocarse y los caracteres forman al Rey de la corte."
            />
          )}
          <svg className="lp-spark" viewBox="0 0 11 11" aria-hidden="true" shapeRendering="crispEdges" style={{ opacity: spark, transform: `translate(-50%, -50%) scale(${0.4 + spark * 0.6})` }}>
            <path d="M5 0h1v3H5zM5 8h1v3H5zM0 5h3v1H0zM8 5h3v1H8zM4 4h3v3H4zM2 2h1v1H2zM8 2h1v1H8zM2 8h1v1H2zM8 8h1v1H8z" />
          </svg>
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
