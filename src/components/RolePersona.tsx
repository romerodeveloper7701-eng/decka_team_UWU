import { useState, type CSSProperties } from 'react'
import type { RoleDef } from '../contracts'

export default function RolePersona({ role }: { role: RoleDef }) {
  const [imageFailed, setImageFailed] = useState(false)
  return <span className="persona-identity" style={{ '--role-color': role.color } as CSSProperties}>
    <span className="persona-avatar" aria-hidden="true">
      {!imageFailed && <img src={import.meta.env.BASE_URL + role.persona.sprite} alt="" onError={() => setImageFailed(true)} />}
      {imageFailed && <span className="persona-fallback">{role.glyph}</span>}
    </span>
    <span className="persona-copy">
      <strong>{role.persona.name}</strong>
      <span className="persona-class">{role.persona.rpgClass} · {role.persona.title}</span>
      <small>rol: {role.id}</small>
    </span>
  </span>
}
