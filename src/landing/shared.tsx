import { useEffect, useState, type ImgHTMLAttributes } from 'react'
import type { AsciiPalette } from './ascii/contract'

export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`

// El lienzo del hero pasa por brightness(1.45) contrast(1.1): este fondo queda igual al de la página.
export const HERO_PALETTE: AsciiPalette = { background: '#101110', ink: '#ffffff', accent: '#f1c96b' }
export const PALETTE: AsciiPalette = { background: '#0d0e0c', ink: '#ecebe7', accent: '#f1c96b' }

const REDUCED = '(prefers-reduced-motion: reduce)'

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCED).matches)
  useEffect(() => {
    const query = window.matchMedia(REDUCED)
    const onChange = () => setReduced(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return reduced
}

// Solo escenas e intro pesan menos en WebP; sprites y cielos pesan menos en PNG.
const SIZES: Record<string, [number, number]> = { personas: [512, 512], scenes: [1600, 1000], sky: [2400, 1350] }

export function Pic({ path, alt, className, ...rest }: { path: string } & ImgHTMLAttributes<HTMLImageElement>) {
  const kind = path.startsWith('landing/sky') ? 'sky' : path.split('/')[1]
  const [width, height] = SIZES[kind] ?? [undefined, undefined]
  const img = <img src={asset(path)} alt={alt ?? ''} className={className} width={width} height={height} loading="lazy" decoding="async" {...rest} />
  if (kind !== 'scenes') return img
  return (
    <picture>
      <source srcSet={asset(path.replace(/\.png$/, '.webp'))} type="image/webp" />
      {img}
    </picture>
  )
}
