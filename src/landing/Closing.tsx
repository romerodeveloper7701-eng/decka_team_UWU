import { useState } from 'react'
import { Pic } from './shared'

export function Play() {
  return (
    <section className="lp-play" aria-labelledby="lp-play-title">
      <a className="lp-reveal" href="#/realm">
        <p>Abre el reino en modo Demo: sin claves, sin instalar nada.</p>
        <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
          <path d="M14 8h26v26h-7V20L13 40l-5-5 20-20H14z" fill="currentColor" />
        </svg>
        <h2 id="lp-play-title">Jugar</h2>
      </a>
    </section>
  )
}

export function Footer() {
  const [help, setHelp] = useState(false)
  return (
    <footer className="lp-footer" id="deska">
      <div className="lp-footer-top lp-reveal">
        <div>
          <h2>Llévalo a tu Deska</h2>
          <button type="button" className="lp-button lp-button--dark" aria-expanded={help} aria-controls="lp-help" onClick={() => setHelp((v) => !v)}>
            Cómo cargar el panel
          </button>
          <div id="lp-help" className="lp-help" hidden={!help}>
            <p>Genera la carpeta <code>dist</code> con <code>pnpm build</code>.</p>
            <p>En Deska abre la biblioteca de paneles, elige <span lang="en">Build a panel</span>, luego <span lang="en">Load a folder</span>, y selecciona <code>dist</code>.</p>
            <p>Autoriza el MCP del panel para que tus agentes puedan moverlo.</p>
          </div>
        </div>
        <nav aria-label="Pie de página">
          <a href="#como-se-juega">Cómo se juega</a>
          <a href="#corte">La corte</a>
          <a href="#reino">Modo Deska MCP</a>
          <a href="#/realm">Entrar al reino</a>
        </nav>
      </div>
      <div className="lp-footer-sky">
        <Pic path="landing/sky-day.png" alt="" />
        <div className="lp-legal">
          <p>Se puede usar con teclado y respeta la reducción de movimiento.</p>
          <p>Hecho para la Deskathon 2026. Arte pixel generado con IA.</p>
        </div>
        <p className="lp-cropped" aria-hidden="true">REALM</p>
      </div>
    </footer>
  )
}
