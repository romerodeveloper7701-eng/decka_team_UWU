import type {
  ByokSession, ExecutionMode, ModelAdapter, PersistedSettings, RoleConfig, RoleId, RunEvent,
  RunRequest, SpellKind,
} from '../contracts'
import { ROLE_IDS, ROLES } from '../roles'
import { bus } from '../lib/bus'

const SPELLS: Record<RoleId, SpellKind> = {
  'hackathon-orchestrator': 'pulse',
  'independent-validator': 'bolt',
  'personal-orchestrator': 'scroll',
  'security-analyst': 'shield',
  'software-engineer': 'forge',
  'technical-teacher-v2': 'fire',
}

export function defaultSettings(): PersistedSettings {
  const roles: RoleConfig[] = [
    { role: 'hackathon-orchestrator', active: true, provider: 'claude', model: 'claude-opus-5-5' },
    { role: 'independent-validator', active: true, provider: 'gpt', model: 'gpt-5' },
    { role: 'personal-orchestrator', active: true, provider: 'gemini', model: 'gemini-2.5-pro' },
    { role: 'security-analyst', active: true, provider: 'claude', model: 'claude-sonnet-4-5' },
    { role: 'software-engineer', active: true, provider: 'llama', model: 'llama3.3' },
    { role: 'technical-teacher-v2', active: true, provider: 'deska-agent', model: 'deska-agent' },
  ]
  return { version: 1, mode: 'demo', roles, timeOfDay: 'day', byokBaseUrl: 'https://openrouter.ai/api/v1' }
}

const rolePrompt = (role: RoleId, prompt: string): string => {
  switch (role) {
    case 'hackathon-orchestrator': return `Consigna: “${prompt}”. Coordina el equipo: identifica el objetivo, reúne los aportes y recomienda un resultado concreto, con prioridades y criterio de éxito.`
    case 'independent-validator': return `Verificación independiente de: “${prompt}”. Enumera criterios comprobables, supuestos, posibles contradicciones y una prueba de aceptación para cada punto crítico.`
    case 'personal-orchestrator': return `Planifica cómo resolver: “${prompt}”. Propón una secuencia breve de tareas, dependencias, responsables y un hito temprano que permita validar el rumbo.`
    case 'security-analyst': return `Analiza la seguridad de esta solicitud: “${prompt}”. Señala activos, riesgos concretos, abuso probable y mitigaciones proporcionadas; separa hechos de supuestos.`
    case 'software-engineer': return `Diseña una solución técnica para: “${prompt}”. Propón arquitectura y cambios de código o interfaces concretas, manejo de errores y el camino de implementación más simple.`
    case 'technical-teacher-v2': return `Explica de forma didáctica la propuesta para: “${prompt}”. Resume qué se hará, por qué funciona, y cómo comprobarlo, usando lenguaje claro y un ejemplo breve.`
  }
}

const personaVoice = (role: RoleId): string => {
  const persona = ROLES.find((item) => item.id === role)?.persona
  const tone: Record<RoleId, string> = {
    'hackathon-orchestrator': 'Abre con «Decreto real:» y habla con autoridad serena.',
    'independent-validator': 'Presenta hallazgos precisos y comprobables como un veredicto.',
    'personal-orchestrator': 'Explica el recorrido como un mapa claro de pasos, dependencias e hitos.',
    'security-analyst': 'Habla como protectora firme; prioriza riesgos concretos y defensas proporcionadas.',
    'software-engineer': 'Concreta arquitectura, interfaces y pasos de implementación.',
    'technical-teacher-v2': 'Explica en lenguaje llano y con un ejemplo, sin rimas forzadas.',
  }
  return persona ? `Eres ${persona.name}, ${persona.rpgClass}, ${persona.title}. ${tone[role]}` : ''
}

interface PromptContext {
  theme: string
  reservation: boolean
  payment: boolean
  identity: boolean
  data: boolean
}

const promptContext = (prompt: string): PromptContext => {
  const normalized = prompt.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const reservation = /reserva|cowork|hotel|cita|turno|agenda|alquiler/.test(normalized)
  const payment = /pago|cobro|checkout|stripe|tarjeta|factur/.test(normalized)
  const identity = /login|usuario|cuenta|sesion|autentic|auth|permiso|rol /.test(`${normalized} `)
  const data = /dato|ia|inteligencia artificial|chat|modelo|personaliz|analit/.test(normalized)
  const theme = reservation ? 'reservas y disponibilidad' : payment ? 'pagos digitales' : identity ? 'acceso de usuarios' : data ? 'datos y experiencia inteligente' : 'una aplicación confiable'
  return { theme, reservation, payment, identity, data }
}

const demoText = (role: RoleId, prompt: string): string => {
  const context = promptContext(prompt)
  const booking = context.reservation
    ? ' Define disponibilidad por recurso y horario, con una retención temporal para evitar que dos personas tomen el mismo espacio.'
    : ''
  const payment = context.payment
    ? ' Cobra con Stripe Checkout y confirma el resultado mediante webhooks idempotentes; nunca guardes números de tarjeta.'
    : ''
  const identity = context.identity
    ? ' Protege sesiones con cookies seguras y comprueba permisos en cada operación.'
    : ''
  const data = context.data
    ? ' Minimiza datos personales, limita su acceso y evalúa las respuestas con casos representativos antes de publicar.'
    : ''

  switch (role) {
    case 'hackathon-orchestrator':
      return `Decreto real: el objetivo es resolver ${context.theme} con un flujo simple y confiable. Éxito significa completar la tarea sin duplicados, cobros inciertos ni exposición de datos.`
    case 'personal-orchestrator':
      return `Mapa de la misión\n1) Día 1: acordar el flujo principal de ${context.theme} y dibujar sus estados; validar el alcance con un ejemplo real. 2) Días 2–3: construir primero el recorrido feliz y la persistencia.${booking}${payment}${identity}${data} 3) Día 4: probar errores, concurrencia y permisos. 4) Día 5: revisar métricas, corregir fallos y hacer una demo con datos de prueba. Publica cada hito solo cuando su prueba pase.`
    case 'independent-validator':
      return `Veredicto de la Arquera\nCriterios verificables para ${context.theme}: 1) una operación válida produce un resultado visible y persistido; 2) datos incompletos muestran un error útil y no cambian el estado; 3) repetir una petición no duplica efectos.${booking ? ' En reservas, dos solicitudes simultáneas para el mismo horario deben dejar exactamente una confirmada.' : ''}${payment ? ' Un webhook repetido debe reflejar un solo cobro y estado final.' : ''}${identity ? ' Una cuenta sin permiso recibe 403.' : ''}${data ? ' La salida respeta los límites de privacidad definidos.' : ''} Riesgo de consistencia: interfaz y base de datos pueden mostrar estados distintos; comprueba ambos después de cada transición.`
    case 'security-analyst':
      return `Juramento de la Paladina\nTres riesgos para ${context.theme}: 1) abuso de acceso; mitiga verificando identidad y permiso en el servidor.${identity ? ' Rota sesiones y usa cookies HttpOnly, Secure y SameSite.' : ''} 2) alteración o duplicación de operaciones; valida entradas, limita intentos y registra cambios.${booking ? ' Usa transacciones para bloquear reservas en conflicto.' : ''}${payment ? ' Verifica la firma de Stripe y deduplica webhooks.' : ''} 3) exposición de información; minimiza datos, cifra secretos y restringe registros. Prueba cada control con una cuenta ajena, una petición repetida y un error provocado; alerta ante patrones anómalos.`
    case 'software-engineer':
      return `Tratado del Erudito\nArquitectura para ${context.theme}: frontend React consume una API TypeScript; módulos de dominio validan reglas antes de escribir en PostgreSQL. Modela usuarios y operaciones con estados explícitos.${booking ? ' Para reservas, guarda recurso, intervalo y estado; una transacción evita solapamientos y la retención vence automáticamente.' : ''}${payment ? ' Expón POST /checkout y POST /webhooks/stripe; guarda el identificador del proveedor con restricción única e idempotencia.' : ''}${identity ? ' Añade middleware de sesión y autorización por rol.' : ''}${data ? ' Aísla el módulo de datos y registra evaluaciones sin información sensible.' : ''} Devuelve errores tipados, añade pruebas de integración de los límites y deja la interfaz como única responsable de presentar estados.`
    case 'technical-teacher-v2':
      return `Balada del Bardo\nPiensa en ${context.theme} como una fila con una sola ficha disponible: primero se aparta por unos minutos, luego se confirma o se libera. El servidor es quien guarda esa ficha, así que dos pantallas no pueden adjudicarla a la vez.${payment ? ' El pago funciona como un recibo: Stripe avisa al servidor y la misma notificación repetida no crea otro cargo.' : ''}${identity ? ' La sesión es una credencial temporal; cada puerta vuelve a comprobar qué puede hacer la persona.' : ''}${data ? ' Los datos se parecen a llaves: solo se entregan a quien realmente las necesita.' : ''} Ejemplo: al elegir un horario ocupado, la app explica que ya no está disponible y ofrece alternativas, en vez de confirmar algo falso.`
  }
}

const roleLabel = (role: RoleId): string => ROLES.find((item) => item.id === role)?.label ?? 'Agente'

export function validateByokBaseUrl(url: string): { ok: true; url: string } | { ok: false; reason: string } {
  try {
    const parsed = new URL(url)
    const localHosts = new Set(['localhost', '127.0.0.1', '[::1]'])
    const isLocal = localHosts.has(parsed.hostname.toLowerCase())
    if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocal)) {
      return { ok: false, reason: 'Usa HTTPS, salvo en localhost, 127.0.0.1 o [::1].' }
    }
    if (parsed.username || parsed.password || /^https?:\/\/[^/?#]*@/i.test(url)) {
      return { ok: false, reason: 'La URL no puede incluir usuario ni contraseña.' }
    }
    if (/[?#]/.test(url) || parsed.search || parsed.hash) return { ok: false, reason: 'La URL no puede incluir query ni hash.' }
    return { ok: true, url: parsed.href.replace(/\/+$/, '') }
  } catch {
    return { ok: false, reason: 'Escribe una URL válida.' }
  }
}

type ByokFailure = 'http' | 'network' | 'stream' | 'endpoint' | 'generic'

class ByokRequestError extends Error {
  constructor(readonly failure: ByokFailure, readonly status?: number) { super() }
}

const byokErrorMessage = (error: unknown): string => {
  if (!(error instanceof ByokRequestError)) return 'Falló la llamada al modelo.'
  switch (error.failure) {
    case 'http': return `El endpoint respondió HTTP ${error.status ?? 0}.`
    case 'network': return 'No se pudo contactar el endpoint (red o CORS).'
    case 'stream': return 'El endpoint no devolvió un stream de texto.'
    case 'endpoint': return 'Endpoint inválido.'
    case 'generic': return 'Falló la llamada al modelo.'
  }
}

const localSynthesis = (prompt: string, outputs: Partial<Record<RoleId, string>>): string => {
  const highlights = ROLE_IDS.filter((role) => outputs[role]).map((role) => {
    const excerpt = (outputs[role] ?? '').split(/(?<=[.!?])\s/)[0].slice(0, 150)
    return `• ${roleLabel(role)}: ${excerpt}${excerpt.length >= 150 ? '…' : ''}`
  })
  return `Síntesis local · ${prompt}\n\n${highlights.join('\n')}\n\nCriterio de cierre: flujo completo probado, estado persistido y errores controlados.`
}

const demoSynthesis = (prompt: string, context: PromptContext): string => {
  const architecture = context.reservation
    ? 'React presenta horarios; una API TypeScript aplica las reglas y PostgreSQL confirma cada reserva en una transacción.'
    : 'Una interfaz ligera consulta una API con reglas de dominio y persistencia transaccional.'
  const payment = context.payment
    ? ' Stripe Checkout procesa el cobro y webhooks firmados, deduplicados e idempotentes actualizan el estado.'
    : ''
  const risks = [
    context.reservation && 'doble reserva por concurrencia',
    context.payment && 'cobro o webhook duplicado',
    context.identity && 'acceso fuera de permisos',
    context.data && 'exposición de datos personales',
  ].filter(Boolean).join(', ') || 'entradas inválidas y estados inconsistentes'
  return `Decreto del Rey\n\nObjetivo: entregar ${context.theme} con una experiencia clara y un estado confiable para cada operación.\n\nDecisión de arquitectura: ${architecture}${payment}\n\nPróximos pasos prioritarios:\n1. Acordar estados, reglas y criterios de aceptación del flujo principal.\n2. Implementar persistencia y validaciones en servidor; hacer atómicas las operaciones concurrentes.\n3. Conectar la interfaz y mostrar confirmaciones, errores y alternativas útiles.\n4. Probar casos simultáneos, reintentos, permisos y fallos del proveedor antes de la demo.\n\nRiesgos clave: ${risks}. Mitigarlos con transacciones, restricciones únicas, autorización del lado servidor y registros sin secretos.\n\nCriterio de aceptación: una operación válida termina una sola vez en el estado correcto; las inválidas o repetidas no producen efectos duplicados y la persona entiende el resultado. Consigna: “${prompt}”.`
}
const wait = (ms: number, signal: AbortSignal) => new Promise<void>((resolve) => {
  if (signal.aborted) return resolve()
  const finish = () => { signal.removeEventListener('abort', onAbort); resolve() }
  const timer = setTimeout(finish, ms)
  const onAbort = () => { clearTimeout(timer); finish() }
  signal.addEventListener('abort', onAbort, { once: true })
})

class DemoAdapter implements ModelAdapter {
  readonly mode = 'demo' as const
  async run(req: RunRequest, emit: (e: RunEvent) => void): Promise<void> {
    const outputs: Partial<Record<RoleId, string>> = {}
    const pace: Record<RoleId, number> = {
      'hackathon-orchestrator': 72, 'independent-validator': 66, 'personal-orchestrator': 61,
      'security-analyst': 78, 'software-engineer': 69, 'technical-teacher-v2': 64,
    }
    await Promise.all(req.roles.map(async ({ role }) => {
      if (req.signal.aborted) return
      const content = demoText(role, req.prompt)
      emit({ type: 'status', role, status: 'thinking', note: 'Analizando la consigna' })
      await wait(250 + ROLE_IDS.indexOf(role) * 75, req.signal)
      if (req.signal.aborted) return
      emit({ type: 'spell', role, kind: SPELLS[role], target: 'hackathon-orchestrator' })
      emit({ type: 'status', role, status: 'casting' })
      const words = content.split(/(\s+)/).filter(Boolean)
      let accumulated = ''
      for (const word of words) {
        if (req.signal.aborted) return
        accumulated += word
        emit({ type: 'chunk', role, text: word })
        await wait(pace[role], req.signal)
      }
      if (req.signal.aborted) return
      outputs[role] = accumulated
      emit({ type: 'done', role, output: accumulated })
    }))
    if (req.signal.aborted) return
    emit({ type: 'synthesis', text: demoSynthesis(req.prompt, promptContext(req.prompt)) })
  }
}

class ByokAdapter implements ModelAdapter {
  readonly mode = 'byok' as const
  constructor(private readonly session: ByokSession | null) {}

  private async complete(config: RoleConfig, messages: { role: string; content: string }[], signal: AbortSignal,
    onChunk: (text: string) => void): Promise<string> {
    if (!this.session) throw new ByokRequestError('endpoint')
    const validation = validateByokBaseUrl(this.session.baseUrl)
    if (!validation.ok) throw new ByokRequestError('endpoint')
    const base = validation.url
    let response: Response
    try {
      response = await fetch(`${base}/chat/completions`, {
        method: 'POST', signal,
        headers: { 'Content-Type': 'application/json', ...(this.session.apiKey ? { Authorization: `Bearer ${this.session.apiKey}` } : {}) },
        body: JSON.stringify({ model: config.model, messages, stream: true }),
      })
    } catch {
      if (signal.aborted) throw new Error()
      throw new ByokRequestError('network')
    }
    if (!response.ok) throw new ByokRequestError('http', response.status)
    if (!response.body) throw new ByokRequestError('stream')
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let fullText = ''
    const consume = (line: string) => {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) return
      const data = trimmed.slice(5).trim()
      if (!data || data === '[DONE]') return
      let value: unknown
      try { value = JSON.parse(data) } catch { return }
      const delta = (value as { choices?: Array<{ delta?: { content?: unknown } }> }).choices?.[0]?.delta?.content
      if (typeof delta === 'string' && delta) { fullText += delta; onChunk(delta) }
    }
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split(/\r?\n/)
        buffer = lines.pop() ?? ''
        lines.forEach(consume)
      }
      buffer += decoder.decode()
      if (buffer) consume(buffer)
    } finally { reader.releaseLock() }
    return fullText
  }

  async run(req: RunRequest, emit: (e: RunEvent) => void): Promise<void> {
    const outputs: Partial<Record<RoleId, string>> = {}
    const validation = this.session ? validateByokBaseUrl(this.session.baseUrl) : { ok: false as const, reason: '' }
    if (!validation.ok) {
      for (const { role } of req.roles) emit({ type: 'error', role, message: byokErrorMessage(new ByokRequestError('endpoint')) })
      if (!req.signal.aborted) emit({ type: 'synthesis', text: localSynthesis(req.prompt, outputs) })
      return
    }
    await Promise.all(req.roles.map(async (config) => {
      const { role } = config
      if (req.signal.aborted) return
      emit({ type: 'status', role, status: 'thinking' })
      emit({ type: 'spell', role, kind: SPELLS[role], target: 'hackathon-orchestrator' })
      emit({ type: 'status', role, status: 'casting' })
      try {
        const output = await this.complete(config, [
          { role: 'system', content: `${personaVoice(role)} Responde en español, de forma concreta y acorde a tu función técnica. ${rolePrompt(role, req.prompt)}` },
          { role: 'user', content: req.prompt },
        ], req.signal, (text) => emit({ type: 'chunk', role, text }))
        if (req.signal.aborted) return
        outputs[role] = output
        emit({ type: 'done', role, output })
      } catch (error) {
        if (req.signal.aborted) return
        emit({ type: 'error', role, message: byokErrorMessage(error) })
      }
    }))
    if (req.signal.aborted) return
    const contributions = req.roles.map(({ role }) => `• ${roleLabel(role)}: ${outputs[role] || 'Sin aporte disponible.'}`).join('\n')
    const orchestrator = req.roles.find(({ role }) => role === 'hackathon-orchestrator')
    if (!orchestrator || !this.session) {
      emit({ type: 'synthesis', text: localSynthesis(req.prompt, outputs) })
      return
    }
    try {
      const synthesis = await this.complete(orchestrator, [
        { role: 'system', content: `Eres ${ROLES[0].persona.name}. Abre la síntesis con «Decreto del Rey». En español, consolida objetivo, decisión de arquitectura, 3–5 próximos pasos priorizados, riesgos y criterio de aceptación en 120–180 palabras. Identifica aportes con sus etiquetas humanas; resume en lugar de repetirlos. No inventes aportes faltantes.` },
        { role: 'user', content: `Consigna: ${req.prompt}\n\nAportes:\n${contributions}` },
      ], req.signal, () => undefined)
      if (!req.signal.aborted) emit({ type: 'synthesis', text: synthesis || contributions })
    } catch {
      if (!req.signal.aborted) emit({ type: 'synthesis', text: localSynthesis(req.prompt, outputs) })
    }
  }
}

class DeskaAdapter implements ModelAdapter {
  readonly mode = 'deska' as const
  async run(req: RunRequest, emit: (e: RunEvent) => void): Promise<void> {
    const roles = req.roles.map(({ role }) => role)
    const outputs: Partial<Record<RoleId, string>> = {}
    const finished = new Set<RoleId>()
    let hasSynthesis = false
    bus.emit({ type: 'run-started', runId: req.runId, prompt: req.prompt, roles })
    await new Promise<void>((resolve) => {
      let quietTimer: ReturnType<typeof setTimeout> | undefined
      const clean = () => {
        unsubscribe()
        req.signal.removeEventListener('abort', onAbort)
        if (quietTimer) clearTimeout(quietTimer)
      }
      const onAbort = () => { clean(); resolve() }
      const unsubscribe = bus.on((message) => {
        if (message.type !== 'run-event' || (message.runId !== null && message.runId !== req.runId)) return
        if (message.event.type === 'synthesis') hasSynthesis = true
        if (message.event.type === 'chunk') outputs[message.event.role] = (outputs[message.event.role] ?? '') + message.event.text
        if (message.event.type === 'done') { outputs[message.event.role] = message.event.output; finished.add(message.event.role) }
        if (message.event.type === 'error') finished.add(message.event.role)
        emit(message.event)
        if (roles.every((role) => finished.has(role))) { clean(); resolve() }
      })
      req.signal.addEventListener('abort', onAbort, { once: true })
      quietTimer = setTimeout(() => {
        emit({ type: 'status', role: roles[0] ?? 'hackathon-orchestrator', status: 'thinking', note: 'Esperando agentes de Deska; las acciones externas pueden continuar cuando estén conectados.' })
      }, 20_000)
      if (req.signal.aborted) onAbort()
    })
    if (!req.signal.aborted && !hasSynthesis) {
      emit({ type: 'synthesis', text: localSynthesis(req.prompt, outputs) })
    }
    bus.emit({ type: 'run-ended', runId: req.runId })
  }
}

export function createAdapter(mode: ExecutionMode, ctx: { byok: ByokSession | null }): ModelAdapter {
  if (mode === 'byok') return new ByokAdapter(ctx.byok)
  if (mode === 'deska') return new DeskaAdapter()
  return new DemoAdapter()
}

export async function runDemoPreview(prompt: string, signal: AbortSignal, emit: (e: RunEvent) => void): Promise<void> {
  const defaults = defaultSettings()
  const roles = defaults.roles.map((config) => ({ ...config, active: true }))
  await new DemoAdapter().run({ runId: 'landing-preview', prompt, roles, signal }, emit)
}
