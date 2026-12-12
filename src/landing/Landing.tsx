import { useEffect, useRef } from 'react'
import { Footer, Play } from './Closing'
import Court from './Court'
import Hero from './Hero'
import HowTo from './HowTo'
import Realm from './Realm'
import './landing.css'

export default function Landing() {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = 'ASCII Agent Realm: seis agentes de IA trabajan tu misión'
    // Enlace directo a una sección: React la pinta después de que el navegador buscara el ancla.
    const id = window.location.hash.slice(1)
    if (id && !id.startsWith('/')) document.getElementById(id)?.scrollIntoView()

    const nodes = root.current?.querySelectorAll<HTMLElement>('.lp-reveal') ?? []
    if (!('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('is-in')
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.08 })
    nodes.forEach((node) => {
      // Solo se oculta lo que aún está fuera de pantalla: sin script nada queda invisible.
      if (node.getBoundingClientRect().top > window.innerHeight) node.classList.add('will-reveal')
      observer.observe(node)
    })
    return () => observer.disconnect()
  }, [])

  return (
    <div className="lp" ref={root}>
      <a className="lp-skip" href="#como-se-juega">Saltar intro</a>
      <header className="lp-header">
        <a className="lp-brand" href="#/">ASCII Agent Realm</a>
        <nav aria-label="Principal">
          <a href="#como-se-juega">Cómo se juega</a>
          <a href="#corte">La corte</a>
          <a href="#reino">El reino</a>
          <a href="#/realm">Jugar</a>
        </nav>
      </header>
      <main>
        <Hero />
        <HowTo />
        <Court />
        <Realm />
        <Play />
      </main>
      <Footer />
    </div>
  )
}
