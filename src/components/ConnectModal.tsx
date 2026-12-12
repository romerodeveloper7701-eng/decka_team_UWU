import { ProviderMark } from './ProviderMark'
import { useEffect, useRef, type CSSProperties } from 'react'
import type { ExecutionMode, PersistedSettings, ProviderId } from '../contracts'
import { ROLES } from '../roles'
import { validateByokBaseUrl } from '../adapters'
import './link-modal.css'

interface ConnectModalProps {
  settings: PersistedSettings
  apiKey: string
  onApiKeyChange: (key: string) => void
  onSettingsChange: (settings: PersistedSettings) => void
  onClose: () => void
}

const PROVIDERS: { id: ProviderId; name: string }[] = [
  { id: 'claude', name: 'Claude' }, { id: 'gemini', name: 'Gemini' }, { id: 'gpt', name: 'GPT' },
  { id: 'llama', name: 'Llama / Ollama local' }, { id: 'deska-agent', name: 'Agente de Deska' },
]

const MODES: [ExecutionMode, string, string][] = [
  ['demo', 'Demo', 'Respuestas de ejemplo. Sin claves, ideal para probar.'],
  ['byok', 'Tu API key', 'Un endpoint compatible con OpenAI: OpenRouter, Ollama local…'],
  ['deska', 'Deska MCP', 'Activa solo los roles con tarea. Tras enviar la misión, usa Vincular en cada tarea. El mapa espera una respuesta final por rol.'],
]

export default function ConnectModal({ settings, apiKey, onApiKeyChange, onSettingsChange, onClose }: ConnectModalProps) {
  const dialog = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    dialog.current?.querySelector<HTMLElement>('button')?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopPropagation(); close.current(); return }
      if (event.key !== 'Tab' || !dialog.current) return
      const items = [...dialog.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]')]
      const first = items[0], last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); previous?.focus() }
  }, [])

  const update = (patch: Partial<PersistedSettings>) => onSettingsChange({ ...settings, ...patch })
  const baseUrl = validateByokBaseUrl(settings.byokBaseUrl)
  const updateRole = (roleId: string, patch: Partial<PersistedSettings['roles'][number]>) => update({
    roles: settings.roles.map((config) => config.role === roleId ? { ...config, ...patch } : config),
  })

  return (
    <div className="lk-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="lk lk--wide" role="dialog" aria-modal="true" aria-labelledby="cm-title" ref={dialog}>
        <div className="lk-head">
          <h2 id="cm-title">Modelos y modo</h2>
          <button type="button" className="lk-x" onClick={onClose} aria-label="Cerrar">[ esc ]</button>
        </div>
        <p className="lk-lede">Quién responde por cada personaje. Se guarda sin credenciales.</p>

        <fieldset className="cm-modes">
          <legend>modo</legend>
          {MODES.map(([mode, title, text]) => (
            <label key={mode} className={settings.mode === mode ? 'cm-mode is-on' : 'cm-mode'}>
              <input type="radio" name="cm-mode" value={mode} checked={settings.mode === mode} onChange={() => update({ mode })} />
              <span aria-hidden="true">{settings.mode === mode ? '(●)' : '( )'}</span>
              <span><strong>{title}</strong><small>{text}</small></span>
            </label>
          ))}
        </fieldset>

        {settings.mode === 'byok' && (
          <div className="cm-byok">
            <label><span>base URL</span>
              <input type="url" maxLength={300} aria-describedby="cm-url-error" aria-invalid={!baseUrl.ok} value={settings.byokBaseUrl} onChange={(e) => update({ byokBaseUrl: e.target.value })} placeholder="https://api.example.com/v1" />
            </label>
            <p id="cm-url-error" className="cm-error" role="status" hidden={baseUrl.ok}>{baseUrl.ok ? '' : baseUrl.reason}</p>
            <label><span>API key</span>
              <input type="password" autoComplete="off" spellCheck={false} value={apiKey} onChange={(e) => onApiKeyChange(e.target.value)} placeholder="sk-…" />
            </label>
            <p className="cm-note">◈ Solo vive en memoria durante esta sesión; nunca se guarda.</p>
          </div>
        )}

        <fieldset className="cm-roles">
          <legend>grupo</legend>
          {ROLES.map((role) => {
            const config = settings.roles.find((item) => item.role === role.id)
            if (!config) return null
            return (
              <div key={role.id} className={config.active ? 'cm-role' : 'cm-role is-off'} style={{ '--c': role.color } as CSSProperties}>
                <label className="cm-check">
                  <input type="checkbox" checked={config.active} onChange={(e) => updateRole(role.id, { active: e.target.checked })} />
                  <span aria-hidden="true">{config.active ? '[x]' : '[ ]'}</span>
                  <span className="cm-name"><b>{role.glyph}</b> {role.persona.name}</span>
                </label>
                <label className="cm-field cm-provider"><ProviderMark provider={config.provider} /><span className="sr">Proveedor de {role.persona.name}</span>
                  <select value={config.provider} onChange={(e) => updateRole(role.id, { provider: e.target.value as ProviderId })}>
                    {PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <label className="cm-field"><span className="sr">Modelo de {role.persona.name}</span>
                  <input maxLength={120} value={config.model} onChange={(e) => updateRole(role.id, { model: e.target.value })} placeholder="modelo" />
                </label>
              </div>
            )
          })}
        </fieldset>

        <div className="lk-actions cm-foot">
          <button type="button" className="lk-btn lk-btn--accent" onClick={onClose}>[ listo → ]</button>
        </div>
      </div>
    </div>
  )
}
