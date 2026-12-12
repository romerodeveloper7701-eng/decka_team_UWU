import { useEffect, useRef, type CSSProperties } from 'react'
import type { ExecutionMode, PersistedSettings, ProviderId } from '../contracts'
import { ROLES } from '../roles'
import { validateByokBaseUrl } from '../adapters'

interface ConnectModalProps {
  settings: PersistedSettings
  apiKey: string
  onApiKeyChange: (key: string) => void
  onSettingsChange: (settings: PersistedSettings) => void
  onClose: () => void
}

const PROVIDERS: { id: ProviderId; name: string }[] = [
  { id: 'claude', name: 'Claude' }, { id: 'gemini', name: 'Gemini' }, { id: 'gpt', name: 'GPT' },
  { id: 'llama', name: 'Llama / Ollama local' }, { id: 'deska-agent', name: 'Deska Agent' },
]

export default function ConnectModal({ settings, apiKey, onApiKeyChange, onSettingsChange, onClose }: ConnectModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.stopPropagation(); onClose(); return }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const elements = [...dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]')]
      if (!elements.length) return
      const first = elements[0], last = elements[elements.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown); previous?.focus() }
  }, [onClose])

  const update = (patch: Partial<PersistedSettings>) => onSettingsChange({ ...settings, ...patch })
  const baseUrlValidation = validateByokBaseUrl(settings.byokBaseUrl)
  const updateRole = (roleId: string, patch: Partial<PersistedSettings['roles'][number]>) => update({
    roles: settings.roles.map((config) => config.role === roleId ? { ...config, ...patch } : config),
  })

  return (
    <div className="modal-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="connect-modal" role="dialog" aria-modal="true" aria-labelledby="connect-title" ref={dialogRef}>
        <header className="modal-header">
          <div className="modal-kicker">CONFIGURACIÓN DEL REINO <span>✦</span></div>
          <h2 id="connect-title">Conectar Ecosistema de Modelos</h2>
          <p>Elige quién participa y cómo responderá cada agente.</p>
          <button ref={closeRef} className="icon-button modal-close" onClick={onClose} aria-label="Cerrar">×</button>
        </header>

        <div className="modal-content">
          <section className="config-section">
            <div className="section-heading"><span className="section-index">01</span><div><h3>Equipo de agentes</h3><p>Activa roles y asigna un modelo a cada especialista.</p></div></div>
            <div className="role-config-list">
              {ROLES.map((role) => {
                const config = settings.roles.find((item) => item.role === role.id)
                if (!config) return null
                return <div className={`role-config ${config.active ? '' : 'role-inactive'}`} key={role.id} style={{ '--role-color': role.color } as CSSProperties}>
                  <label className="role-switch" aria-label={`Activar ${role.label}`}>
                    <input type="checkbox" checked={config.active} onChange={(e) => updateRole(role.id, { active: e.target.checked })} />
                    <span className="switch-track" />
                  </label>
                  <span className="role-glyph">{role.glyph}</span>
                  <div className="role-identity"><strong>{role.label}</strong><small>{role.duty}</small></div>
                  <label className="field-label provider-field"><span>Proveedor</span><select value={config.provider} onChange={(e) => updateRole(role.id, { provider: e.target.value as ProviderId })}>{PROVIDERS.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</select></label>
                  <label className="field-label model-field"><span>Modelo</span><input maxLength={120} value={config.model} onChange={(e) => updateRole(role.id, { model: e.target.value })} placeholder="Nombre del modelo" /></label>
                </div>
              })}
            </div>
          </section>

          <section className="config-section execution-section">
            <div className="section-heading"><span className="section-index">02</span><div><h3>Modo de ejecución</h3><p>Elige el camino para procesar cada consigna.</p></div></div>
            <div className="mode-options">
              {([
                ['demo', 'Demo', 'Simulación paralela lista para presentar. Sin keys ni configuración externa.'],
                ['byok', 'BYOK / Endpoint', 'Usa un endpoint compatible con OpenAI, como OpenRouter u Ollama local.'],
                ['deska', 'Deska MCP', 'Agentes de Deska controlan a los magos mediante las acciones del panel.'],
              ] as [ExecutionMode, string, string][]).map(([mode, title, description]) => <label className={`mode-option ${settings.mode === mode ? 'selected' : ''}`} key={mode}>
                <input type="radio" name="execution-mode" value={mode} checked={settings.mode === mode} onChange={() => update({ mode })} />
                <span className="radio-mark" /><span className="mode-copy"><strong>{title}</strong><small>{description}</small></span>
              </label>)}
            </div>
            {settings.mode === 'byok' && <div className="byok-fields">
              <label className="field-label"><span>Base URL del endpoint</span><input id="byok-base-url" type="url" maxLength={300} aria-describedby="byok-base-url-error" aria-invalid={!baseUrlValidation.ok} value={settings.byokBaseUrl} onChange={(e) => update({ byokBaseUrl: e.target.value })} placeholder="https://api.example.com/v1" /></label>
              <p id="byok-base-url-error" role="status" hidden={baseUrlValidation.ok}>{baseUrlValidation.ok ? '' : baseUrlValidation.reason}</p>
              <label className="field-label"><span>API key</span><input type="password" autoComplete="off" spellCheck={false} value={apiKey} onChange={(e) => onApiKeyChange(e.target.value)} placeholder="sk-…" /></label>
              <p className="memory-notice"><span>◈</span> Solo en memoria de esta sesión, nunca se guarda.</p>
            </div>}
          </section>
        </div>
        <footer className="modal-footer"><span><i className="status-dot is-online" /> La configuración se guarda sin credenciales</span><button className="button button-accent" onClick={onClose}>Listo <span aria-hidden="true">→</span></button></footer>
      </section>
    </div>
  )
}
