/**
 * FROZEN contract for the landing ASCII module (run 20261212-landing-realm).
 * Implemented by slice L2 in src/landing/ascii/index.ts. Consumed by slice L3 (landing page).
 */
export type AsciiStyle = 'ramp' | 'braille' | 'blocks' | 'dither'

export interface AsciiPalette {
  background: string // canvas field, e.g. '#0d0e0c'
  ink: string // main glyph colour, e.g. '#ecebe7'
  accent: string // spark / highlight colour, e.g. '#f1c96b'
}

/** Scroll-scrubbed intro: frame = pure function of progress (0..1). */
export interface AsciiIntroOptions {
  canvas: HTMLCanvasElement
  /** Absolute or BASE_URL-relative URLs. */
  images: { handLeft: string; handRight: string; king: string }
  palette: AsciiPalette
  style?: AsciiStyle // default 'ramp'
  /** When true, render only the final frame and ignore setProgress travel. */
  reducedMotion?: boolean
}

export interface AsciiIntro {
  /** Resolves when images are decoded and the first frame is drawn. */
  readonly ready: Promise<void>
  /** 0 = hands far apart, ~0.45 touch + spark, ~0.6 dissolve, 1 = the King fully formed. Cheap: safe to call every scroll event. */
  setProgress(p: number): void
  /** Re-measure the canvas' CSS box (also done automatically via ResizeObserver). */
  resize(): void
  destroy(): void
}

/** Static image rendered as ASCII, with an optional reveal / hover shimmer. */
export interface AsciiImageOptions {
  canvas: HTMLCanvasElement
  src: string
  palette: AsciiPalette
  style?: AsciiStyle
  /** Approximate columns (rows derived from aspect). Default 64. */
  cols?: number
  /** Colour glyphs from the source pixels instead of the flat ink. Default false. */
  sourceColor?: boolean
}

export interface AsciiImage {
  readonly ready: Promise<void>
  /** 0..1 how much of the image is resolved from noise into ASCII. */
  setReveal(p: number): void
  /** Pointer position in canvas-local CSS px (or null) to perturb glyphs near it. */
  setPointer(pt: { x: number; y: number } | null): void
  destroy(): void
}

/** Implemented in src/landing/ascii/index.ts:
 *  export function createAsciiIntro(opts: AsciiIntroOptions): AsciiIntro
 *  export function createAsciiImage(opts: AsciiImageOptions): AsciiImage
 *  plus React wrappers in src/landing/ascii/react.tsx:
 *  export function AsciiIntroCanvas(props: { progress: number; images; palette; style?; reducedMotion?; className?; label: string }): JSX.Element
 *  export function AsciiImageCanvas(props: { src; palette; style?; cols?; sourceColor?; reveal?: number; interactive?: boolean; className?; label: string }): JSX.Element
 *  Canvases are decorative to AT: role="img" with aria-label={label}. */
