import type { CSSProperties, ReactNode } from 'react'

/** Marco ASCII: ┌─ título ──┐ │ … │ └──┘. Los bordes son decorativos (aria-hidden). */
export function Box({ label, children, className, tone, style, as: Tag = 'div' }: {
  label?: string
  children: ReactNode
  className?: string
  tone?: 'accent' | 'dim'
  style?: CSSProperties
  as?: 'div' | 'article' | 'section' | 'li'
}) {
  return (
    <Tag className={`bx${tone ? ` bx--${tone}` : ''}${className ? ` ${className}` : ''}`} style={style}>
      <span className="bx-top" aria-hidden="true">
        <span>┌─</span>
        {label && <span className="bx-label">{` ${label} `}</span>}
        <span className="bx-fill" />
        <span>┐</span>
      </span>
      <span className="bx-side bx-side--l" aria-hidden="true" />
      <div className="bx-body">{children}</div>
      <span className="bx-side bx-side--r" aria-hidden="true" />
      <span className="bx-bot" aria-hidden="true">
        <span>└</span>
        <span className="bx-fill" />
        <span>┘</span>
      </span>
    </Tag>
  )
}

/** Barra de progreso ASCII: [██████░░░░] */
export function Meter({ value, width = 12, label }: { value: number; width?: number; label: string }) {
  const full = Math.round(Math.max(0, Math.min(1, value)) * width)
  return (
    <span className="meter" role="img" aria-label={`${label}: ${Math.round(value * 100)}%`}>
      [<span className="meter-on">{'█'.repeat(full)}</span><span className="meter-off">{'░'.repeat(width - full)}</span>]
    </span>
  )
}

export const Cursor = () => <span className="cursor" aria-hidden="true">▌</span>
