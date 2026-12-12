import { useState, type FormEvent } from 'react'

interface CommandBarProps { onLaunch: (prompt: string) => void; onStop: () => void; running: boolean; disabled?: boolean; initialPrompt?: string }

export default function CommandBar({ onLaunch, onStop, running, disabled = false, initialPrompt = '' }: CommandBarProps) {
  const [prompt, setPrompt] = useState(initialPrompt)
  const submit = (event: FormEvent) => { event.preventDefault(); if (!running && !disabled && prompt.trim()) { onLaunch(prompt.trim()); setPrompt('') } }
  return <div className="command-dock">
    <div className="command-hint"><span className="hint-key">⌨</span><span>WASD / Flechas <i>·</i> Click <i>·</i> Espacio</span></div>
    <form className="command-bar" onSubmit={submit}>
      <span className="prompt-glyph" aria-hidden="true">❯</span>
      <input aria-label="Consigna para los agentes" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Escribe una consigna para tu equipo…" disabled={running || disabled} />
      {running ? <button className="button button-stop" type="button" onClick={onStop}><span>■</span> Detener</button> : <button className="button button-launch" type="submit" disabled={disabled || !prompt.trim()}><span>✦</span> Lanzar</button>}
    </form>
  </div>
}
