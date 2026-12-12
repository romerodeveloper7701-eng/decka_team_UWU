/**
 * FROZEN INTERFACE CONTRACT (Stage 02_plan, Gate B).
 * Owned by hackathon-orchestrator. Slices MUST NOT edit this file.
 * If a slice needs a change, report it as a blocker in its handoff.
 */

// ───────────────────────── Roles ─────────────────────────
export type RoleId =
  | 'hackathon-orchestrator'
  | 'independent-validator'
  | 'personal-orchestrator'
  | 'security-analyst'
  | 'software-engineer'
  | 'technical-teacher-v2'

export type AgentStatus = 'idle' | 'thinking' | 'casting' | 'done' | 'error'

export type SpellKind = 'bolt' | 'fire' | 'shield' | 'forge' | 'scroll' | 'pulse'

export interface CellPoint {
  x: number // column, 0..cols-1
  y: number // row, 0..rows-1
}

export interface RoleDef {
  id: RoleId
  label: string // human label, Spanish
  glyph: string // single char drawn for the wizard
  color: string // CSS hex, used by engine + UI
  station: CellPoint // home cell on the default 112x42 grid
  spell: SpellKind // signature spell
  duty: string // one line: what this role contributes
  persona: RolePersona
}

/** RPG persona of a role (added in run 20261212-landing-realm; additive change). */
export interface RolePersona {
  name: string // e.g. 'El Rey'
  rpgClass: string // e.g. 'Monarca'
  title: string // short epithet, e.g. 'Señor de la síntesis'
  motto: string // one sentence in the persona's voice
  /** Real job behind the persona, plain words, e.g. 'Orquestador'. */
  job: string
  /** What this agent actually does, one or two plain sentences. */
  does: string
  /** When the user benefits from it, one sentence. */
  when: string
  /** Path relative to BASE_URL, e.g. 'landing/personas/hackathon-orchestrator.png' (transparent pixel-art sprite). */
  sprite: string
}

// ───────────────────────── Engine (src/engine) ─────────────────────────
export type TimeOfDay = 'day' | 'night'

export interface EngineOptions {
  cols?: number // default 112
  rows?: number // default 42
  roles: readonly RoleDef[]
  activeRoles: readonly RoleId[]
  initialTime?: TimeOfDay // default 'day'
}

export interface AgentWorldState {
  role: RoleId
  x: number
  y: number
  status: AgentStatus
  active: boolean
}

export interface WorldState {
  cols: number
  rows: number
  timeOfDay: TimeOfDay
  /** 0 = full day, 1 = full night (mid-transition values in between) */
  nightLevel: number
  player: CellPoint
  agents: AgentWorldState[]
  burnedCells: number
  fps: number
}

export type EngineEvent =
  | { type: 'player-cast'; at: CellPoint }
  | { type: 'agent-cast'; role: RoleId; kind: SpellKind }
  | { type: 'time-changed'; timeOfDay: TimeOfDay }

export interface WorldEngine {
  /** Starts the requestAnimationFrame loop (idempotent). */
  start(): void
  /** Stops the loop (idempotent). */
  stop(): void
  /** Stops and removes every listener / observer it created. */
  destroy(): void
  setTimeOfDay(t: TimeOfDay): void // smooth transition (~1.5 s)
  getTimeOfDay(): TimeOfDay
  setRoleActive(role: RoleId, active: boolean): void
  setAgentStatus(role: RoleId, status: AgentStatus): void
  /** Agent wizard fires its spell toward a target (default: the orchestrator at center). */
  castAgentSpell(role: RoleId, opts?: { kind?: SpellKind; target?: RoleId }): void
  /** Player wizard fires at its facing direction (same as pressing Space). */
  castPlayerSpell(): void
  /** Walks the player wizard to a cell (same as click/tap on canvas). */
  movePlayerTo(cell: CellPoint): void
  getState(): WorldState
  /** Returns an unsubscribe function. */
  onEvent(cb: (e: EngineEvent) => void): () => void
}

/** Implemented in src/engine/index.ts:
 *  export function createWorldEngine(canvas: HTMLCanvasElement, opts: EngineOptions): WorldEngine
 *  The engine owns keyboard (Arrows/WASD/Space on window, ignored while focus is in
 *  input/textarea/select/[contenteditable]) and pointer input on the canvas, and resizes
 *  itself to its parent with a ResizeObserver (keeps 16:9, integer-ish cell size, no blur). */

// ───────────────────────── Adapters (src/adapters) ─────────────────────────
export type ExecutionMode = 'demo' | 'byok' | 'deska'

export type ProviderId = 'claude' | 'gemini' | 'gpt' | 'llama' | 'deska-agent'

export interface RoleConfig {
  role: RoleId
  active: boolean
  provider: ProviderId
  model: string // free text, e.g. "claude-opus-5-5", "llama3.3"
}

/** Non-secret, persistable settings. NEVER contains an API key. */
export interface PersistedSettings {
  version: 1
  mode: ExecutionMode
  roles: RoleConfig[]
  timeOfDay: TimeOfDay
  byokBaseUrl: string // e.g. https://openrouter.ai/api/v1 or http://localhost:11434/v1
}

/** Session-only secret holder. Lives in memory, never persisted, never logged. */
export interface ByokSession {
  baseUrl: string
  apiKey: string // may be '' for local Ollama
}

export type RunEvent =
  | { type: 'status'; role: RoleId; status: AgentStatus; note?: string }
  | { type: 'chunk'; role: RoleId; text: string }
  | { type: 'done'; role: RoleId; output: string }
  | { type: 'error'; role: RoleId; message: string }
  | { type: 'spell'; role: RoleId; kind?: SpellKind; target?: RoleId }
  | { type: 'synthesis'; text: string } // final unified output (by the orchestrator role)

export interface RunRequest {
  runId: string
  prompt: string
  roles: RoleConfig[] // only active roles
  signal: AbortSignal
}

export interface ModelAdapter {
  readonly mode: ExecutionMode
  /** Emits RunEvents in parallel per role; resolves after 'synthesis' (or abort). */
  run(req: RunRequest, emit: (e: RunEvent) => void): Promise<void>
}

/** Implemented in src/adapters/index.ts:
 *  export function createAdapter(mode: ExecutionMode, ctx: { byok: ByokSession | null }): ModelAdapter
 *  export function defaultSettings(): PersistedSettings
 *  'deska' adapter: publishes the run on the bus (bus.emit({type:'run-started',...})) and then
 *  relays RunEvents that arrive on the bus from the Deska bridge until every active role is
 *  'done'/'error' (then synthesizes) or the signal aborts. */

// ───────────────────────── Deska bridge (src/deska) ─────────────────────────
export interface SettingsStore {
  load(): Promise<PersistedSettings | null>
  save(s: PersistedSettings): Promise<void>
}

export interface DeskaBridge {
  /** true when window.deska exists */
  readonly available: boolean
  /** window.deska.place or null standalone ('connector' = hidden MCP-only instance) */
  readonly place: string | null
  /** Resolves after deska.ready() (immediately when standalone). */
  readonly ready: Promise<void>
  readonly storage: SettingsStore // deska.storage, fallback localStorage
  /** SDK 8 reports panel MCP permission (0/1), not a count of agents. */
  connectedTasks(): number
  onConnection(cb: (tasks: number) => void): () => void
}

/** Implemented in src/deska/bridge.ts:
 *  export function initDeskaBridge(): DeskaBridge
 *  Must register deska.on('agent.action', ...) BEFORE awaiting deska.ready().
 *  Actions (declared in public/panel.json -> agent.actions):
 *   - assign_role_status {role, status, note?}  -> bus RunEvent 'status'
 *   - trigger_agent_spell {role, kind?, target?} -> bus RunEvent 'spell'
 *   - publish_agent_output {role, text, final?}  -> bus RunEvent 'chunk' (or 'done' when final)
 *   - read_world_state {}                         -> bus.getSnapshot()
 *  Answer every call with deska.agent.respond(callId, result). Validate input strictly
 *  (role in ROLE_IDS, enums, text <= 4000 chars); invalid -> respond with {ok:false,error}. */

// ───────────────────────── Bus (src/lib/bus.ts, orchestrator-owned) ─────────────────────────
export type BusMessage =
  | { type: 'run-event'; runId: string | null; event: RunEvent }
  | { type: 'run-started'; runId: string; prompt: string; roles: RoleId[] }
  | { type: 'run-ended'; runId: string }

export interface WorldSnapshot {
  world: WorldState | null // null in connector mode
  run: {
    runId: string | null
    prompt: string | null
    statuses: Partial<Record<RoleId, AgentStatus>>
    outputs: Partial<Record<RoleId, string>>
    synthesis: string | null
  }
  activeRoles: RoleId[]
  mode: ExecutionMode
}
