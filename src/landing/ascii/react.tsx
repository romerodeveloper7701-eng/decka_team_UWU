import { useEffect, useRef } from 'react'
import { createAsciiImage, createAsciiIntro } from './index'
import type { AsciiImage, AsciiImageOptions, AsciiIntro, AsciiIntroOptions } from './contract'

type IntroProps = Pick<AsciiIntroOptions, 'images' | 'palette' | 'style' | 'reducedMotion'> & {
  progress: number; className?: string; label: string
}
export function AsciiIntroCanvas(props: IntroProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const motorRef = useRef<AsciiIntro | null>(null)
  useEffect(() => {
    if (!canvasRef.current) return
    const motor = createAsciiIntro({ canvas: canvasRef.current, images: props.images, palette: props.palette, style: props.style, reducedMotion: props.reducedMotion })
    motorRef.current = motor
    return () => { motor.destroy(); if (motorRef.current === motor) motorRef.current = null }
  }, [props.images, props.palette, props.style, props.reducedMotion])
  useEffect(() => { motorRef.current?.setProgress(props.progress) }, [props.progress])
  return <canvas ref={canvasRef} className={props.className} role="img" aria-label={props.label} />
}

type ImageProps = Pick<AsciiImageOptions, 'src' | 'palette' | 'style' | 'cols' | 'sourceColor'> & {
  reveal?: number; interactive?: boolean; className?: string; label: string
}
export function AsciiImageCanvas(props: ImageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const motorRef = useRef<AsciiImage | null>(null)
  useEffect(() => {
    if (!canvasRef.current) return
    const motor = createAsciiImage({ canvas: canvasRef.current, src: props.src, palette: props.palette, style: props.style, cols: props.cols, sourceColor: props.sourceColor })
    motorRef.current = motor
    return () => { motor.destroy(); if (motorRef.current === motor) motorRef.current = null }
  }, [props.src, props.palette, props.style, props.cols, props.sourceColor])
  useEffect(() => { motorRef.current?.setReveal(props.reveal ?? 1) }, [props.reveal])
  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!props.interactive) return
    const rect = event.currentTarget.getBoundingClientRect()
    motorRef.current?.setPointer({ x: event.clientX - rect.left, y: event.clientY - rect.top })
  }
  const onPointerLeave = () => { if (props.interactive) motorRef.current?.setPointer(null) }
  return <canvas ref={canvasRef} className={props.className} role="img" aria-label={props.label} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} />
}
