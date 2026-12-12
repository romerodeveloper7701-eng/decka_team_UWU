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
 *  export function createAdapter(mode: LocalMode, ctx: { byok: ByokSession | null }): ModelAdapter
 *  export function defaultSettings(): PersistedSettings
 *  'deska' has no adapter: the panel never launches agents. A Deska mission lives in
 *  deska.storage (see Mission) and is advanced only by agents through panel actions. */
export type LocalMode = Exclude<ExecutionMode, 'deska'>

// ───────────────────────── Deska bridge (src/deska) ─────────────────────────
export interface SettingsStore {
  load(): Promise<PersistedSettings | null>
  save(s: PersistedSettings): Promise<void>
}

export type MissionLifecycle = 'running' | 'completed' | 'cancelled' | 'timed_out'

export interface MissionRole {
  role: RoleId
  status: AgentStatus
  /** Concatenated publish_agent_output chunks (never erased by a status change). */
  partial: string
  /** Last note sent with assign_role_status (kept when a later call omits it). */
  note: string
  /** Final text (publish_agent_output final, or done/error note); '' until final. */
  output: string
  final: boolean
  updatedAt: number
}

export type MissionLogEntry =
  | { seq: number; type: 'status'; role: RoleId; status: AgentStatus; note?: string }
  | { seq: number; type: 'done'; role: RoleId }
  | { seq: number; type: 'error'; role: RoleId; message: string }
  | { seq: number; type: 'spell'; role: RoleId; kind?: SpellKind; target?: RoleId }
  | { seq: number; type: 'closed'; lifecycle: Exclude<MissionLifecycle, 'running'> }

/** Active Deska mission. deska.storage is its only source of truth (panel + connector). */
export interface Mission {
  schemaVersion: 1
  /** Increments on every write. */
  revision: number
  runId: string
  prompt: string
  running: boolean
  lifecycle: MissionLifecycle
  roles: MissionRole[]
  /** Real final text published by the orchestrator role, or null. Never synthesized locally. */
  output: string | null
  /** Idempotency: result already answered per callId (bounded, oldest dropped). */
  acks: Record<string, unknown>
  /** Recent events for the visible panel's feed (bounded; chunks live in roles[].partial). */
  log: MissionLogEntry[]
  createdAt: number
  updatedAt: number
  deadlineAt: number
}

export interface MissionStore {
  load(): Promise<Mission | null>
  /** Panel only: replaces the stored mission with a new running one. */
  start(input: { runId: string; prompt: string; roles: RoleId[]; timeoutMs: number }): Promise<Mission>
  /** Panel only: closes the mission if it is still running with this runId. */
  close(runId: string, lifecycle: 'cancelled' | 'timed_out'): Promise<Mission | null>
  /** Delivers stored changes (storage events + polling while the page is visible). */
  subscribe(cb: (mission: Mission | null) => void): () => void
}

export interface DeskaBridge {
  /** true when window.deska exists */
  readonly available: boolean
  /** window.deska.place or null standalone ('connector' = hidden MCP-only instance) */
  readonly place: string | null
  /** Resolves after deska.ready() (immediately when standalone). */
  readonly ready: Promise<void>
  /** deska.storage; standalone keeps settings in localStorage (never mission state). */
  readonly storage: SettingsStore
  /** deska.storage; standalone keeps the mission in memory only. */
  readonly missions: MissionStore
  /** SDK 8 reports panel MCP permission (0/1), not a count of agents. */
  connectedTasks(): number
  onConnection(cb: (tasks: number) => void): () => void
}

/** Implemented in src/deska/bridge.ts (+ src/deska/mission.ts):
 *  export function initDeskaBridge(): DeskaBridge
 *  Must register deska.on('agent.action', ...) BEFORE awaiting deska.ready().
 *  Every action is a read-modify-write of the Mission in deska.storage (serialized per page,
 *  idempotent per callId) answered with deska.agent.respond(callId, result):
 *   - assign_role_status {runId, role, status, note?}  (no note -> keeps partial and note)
 *   - trigger_agent_spell {runId, role, kind?, target?}
 *   - publish_agent_output {runId, role, text, final?} (chunk -> partial; final -> output)
 *   - read_world_state {} -> {running, runId?, prompt?, roles[{role,status,output}]}
 *  Invalid input -> {ok:false,error:'invalid'}; stale/closed/terminal -> 'conflict';
 *  storage failure -> 'failed'. */
