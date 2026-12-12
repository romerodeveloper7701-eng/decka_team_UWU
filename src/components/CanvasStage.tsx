import { useEffect, useRef, useState } from 'react'
import type { RoleId, TimeOfDay, WorldEngine } from '../contracts'
import { createWorldEngine } from '../engine'
import { ROLES } from '../roles'

interface CanvasStageProps {
  activeRoles: readonly RoleId[]
  initialTime: TimeOfDay
  onEngine: (engine: WorldEngine | null) => void
}

export default function CanvasStage({ activeRoles, initialTime, onEngine }: CanvasStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<WorldEngine | null>(null)
  const [fallback, setFallback] = useState<string | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    try {
      const engine = createWorldEngine(canvas, { roles: ROLES, activeRoles, initialTime })
      engineRef.current = engine
      onEngine(engine)
      engine.start()
      setFallback(null)
      return () => {
        onEngine(null)
        engineRef.current = null
        engine.destroy()
      }
    } catch (error) {
      engineRef.current = null
      onEngine(null)
      setFallback(error instanceof Error ? error.message : 'El motor visual no está disponible todavía.')
    }
  }, [onEngine])

  useEffect(() => {
    const engine = engineRef.current
    if (!engine) return
    for (const role of ROLES) engine.setRoleActive(role.id, activeRoles.includes(role.id))
  }, [activeRoles])

  useEffect(() => { engineRef.current?.setTimeOfDay(initialTime) }, [initialTime])

  return (
    <div className="rl-canvas">
      <p className="sr">Mapa ASCII en tiempo real: cada personaje es uno de tus agentes. Muévete con WASD o las flechas, haz clic para caminar y pulsa Espacio para lanzar un hechizo.</p>
      <canvas ref={canvasRef} role="img" aria-label="Mapa ASCII con tus agentes" />
      {fallback && (
        <div className="rl-fallback" role="status">
          <strong>[ el mapa no pudo iniciar ]</strong>
          <span>{fallback}</span>
        </div>
      )}
    </div>
  )
}
