import type { ReactNode } from 'react'
import { ROLES } from '../roles'
import { Pic } from './shared'

const ACTIONS = ['assign_role_status', 'trigger_agent_spell', 'publish_agent_output', 'read_world_state']

function Tile({ className, name, line, children }: { className: string; name: string; line: string; children: ReactNode }) {
  return (
    <li className={`lp-tile ${className}`}>
      <div className="lp-tile-art" data-ui="">{children}</div>
      <div className="lp-tile-caption">
        <h3>{name}</h3>
        <p>{line}</p>
      </div>
    </li>
  )
}

export default function Realm() {
  return (
    <section id="reino" className="lp-section lp-realm" aria-labelledby="lp-realm-title" tabIndex={-1}>
      <ul className="lp-board lp-reveal">
        <li className="lp-tile lp-tile--head"><h2 id="lp-realm-title">El reino por dentro</h2></li>
        <Tile className="lp-tile--status" name="Estados en vivo" line="Pensando, Canalizando, Completado.">
          <span className="lp-chip">Canalizando</span>
        </Tile>
        <Tile className="lp-tile--fps" name="60 cuadros" line="Dibujado en Canvas 2D.">
          <span className="lp-figure">60 FPS</span>
        </Tile>
        <Tile className="lp-tile--modes" name="Tres modos" line="Demo sin claves, BYOK con tu endpoint o Deska MCP.">
          <ul className="lp-modes"><li className="is-on">Demo</li><li>BYOK</li><li>Deska</li></ul>
        </Tile>
        <Tile className="lp-tile--keys" name="Muévete y lanza" line="WASD, flechas y Espacio.">
          <div className="lp-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><kbd className="lp-space">Espacio</kbd></div>
        </Tile>
        <Tile className="lp-tile--sky" name="Día y noche" line="La luna se refleja en el lago.">
          <Pic path="landing/sky-day.png" alt="Cielo de día del reino en pixel art." />
          <Pic path="landing/sky-night.png" alt="Cielo de noche del reino en pixel art." />
        </Tile>
        <Tile className="lp-tile--mcp" name="Acciones MCP" line="Tus agentes de Deska mueven el reino.">
          <code className="lp-actions">{ACTIONS.join('\n')}</code>
        </Tile>
        <Tile className="lp-tile--glyphs" name="Seis glifos" line="Un carácter por rol.">
          <ul className="lp-glyphs">
            {ROLES.map((role) => (
              <li key={role.id} style={{ background: role.color }}>
                <span aria-hidden="true">{role.glyph}</span>
                <span className="lp-sr">{role.glyph}: {role.label}</span>
              </li>
            ))}
          </ul>
        </Tile>
        <Tile className="lp-tile--build" name="Un build, un panel" line="Carga la carpeta dist en Deska.">
          <code className="lp-cmd">pnpm build</code>
        </Tile>
      </ul>
    </section>
  )
}
