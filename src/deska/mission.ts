import type { AgentStatus, Mission, MissionLifecycle, MissionLogEntry, MissionRole, RoleId, SpellKind } from '../contracts'
import { isRoleId } from '../roles'

/** Pure mission model: no I/O. The bridge persists the results in deska.storage. */

export const MISSION_KEY = 'ascii-agent-realm/mission'
export const KING: RoleId = 'hackathon-orchestrator'
const MAX_PARTIAL = 16000
const MAX_ACKS = 200
const MAX_LOG = 60
const ROLE_STATUSES: readonly AgentStatus[] = ['idle', 'thinking', 'casting', 'done', 'error']
const SPELL_KINDS: readonly SpellKind[] = ['bolt', 'fire', 'shield', 'forge', 'scroll', 'pulse']
const LIFECYCLES: readonly MissionLifecycle[] = ['running', 'completed', 'cancelled', 'timed_out']

type WriteError = 'invalid' | 'conflict' | 'failed'
export type WriteResult = { ok: true } | { ok: false; error: WriteError }
export interface ReadResult { running: boolean; runId?: string; prompt?: string; roles: { role: RoleId; status: AgentStatus; output: string }[] }

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const hasOnly = (v: Record<string, unknown>, allowed: readonly string[]) => Object.keys(v).every((k) => allowed.includes(k))
const isStatus = (v: unknown): v is AgentStatus => typeof v === 'string' && ROLE_STATUSES.includes(v as AgentStatus)
const isSpellKind = (v: unknown): v is SpellKind => typeof v === 'string' && SPELL_KINDS.includes(v as SpellKind)
const isText = (v: unknown, max = 4000): v is string => typeof v === 'string' && v.length <= max
const fail = (error: WriteError): WriteResult => ({ ok: false, error })
export const OK: WriteResult = { ok: true }

export function createMission(runId: string, prompt: string, roles: RoleId[], now: number, timeoutMs: number): Mission {
  return {
    schemaVersion: 1, revision: 1, runId, prompt, running: true, lifecycle: 'running',
    roles: roles.map((role) => ({ role, status: 'idle', partial: '', note: '', output: '', final: false, updatedAt: now })),
    output: null, acks: {}, log: [], createdAt: now, updatedAt: now, deadlineAt: now + timeoutMs,
  }
}

/** Accepts only a well-formed v1 mission read back from storage; anything else is treated as absent. */
export function parseMission(value: unknown): Mission | null {
  if (!isRecord(value) || value.schemaVersion !== 1 || typeof value.runId !== 'string' || typeof value.prompt !== 'string') return null
  if (!LIFECYCLES.includes(value.lifecycle as MissionLifecycle) || !Array.isArray(value.roles) || !Array.isArray(value.log) || !isRecord(value.acks)) return null
  for (const key of ['revision', 'createdAt', 'updatedAt', 'deadlineAt'] as const) if (typeof value[key] !== 'number') return null
  const roles = value.roles as unknown[]
  const valid = roles.every((r) => isRecord(r) && isRoleId(r.role) && isStatus(r.status) && typeof r.partial === 'string'
    && typeof r.note === 'string' && typeof r.output === 'string' && typeof r.final === 'boolean' && typeof r.updatedAt === 'number')
  if (!valid || (value.output !== null && typeof value.output !== 'string')) return null
  return { ...(value as unknown as Mission), running: value.lifecycle === 'running' }
}

export function readWorldState(mission: Mission | null, now: number): ReadResult {
  const current = mission && expire(mission, now)
  if (!current?.running) return { running: false, roles: [] }
  return {
    running: true, runId: current.runId, prompt: current.prompt.slice(0, 2000),
    roles: current.roles.map((r) => ({ role: r.role, status: r.status, output: (r.output || r.partial).slice(0, 1000) })),
  }
}

/** Closes a running mission (cancel, timeout). Returns the same object when nothing changes. */
export function closeMission(mission: Mission, lifecycle: Exclude<MissionLifecycle, 'running'>, now: number): Mission {
  if (!mission.running) return mission
  const next = touch(mission, now)
  next.lifecycle = lifecycle
  next.running = false
  pushLog(next, { type: 'closed', lifecycle })
  return next
}

/** A mission past its deadline is timed out even if no page was open to notice. */
export function expire(mission: Mission, now: number): Mission {
  return mission.running && now >= mission.deadlineAt ? closeMission(mission, 'timed_out', now) : mission
}

/**
 * Applies one agent write and returns the mission to persist (the same object when nothing
 * must be written) plus the answer. Only accepted writes are recorded under callId, so a
 * retried callId gets its first answer without applying the write twice.
 */
export function applyWrite(stored: Mission | null, callId: string, action: string, input: unknown, now: number): { mission: Mission | null; result: WriteResult } {
  if (!stored) return { mission: null, result: fail('conflict') }
  if (Object.hasOwn(stored.acks, callId)) return { mission: stored, result: stored.acks[callId] as WriteResult }
  const mission = expire(stored, now)
  const result = decide(mission, action, input)
  if (!result.ok) return { mission, result }
  const next = mutate(mission === stored ? touch(stored, now) : mission, action, input as Record<string, unknown>, now)
  const keys = Object.keys(next.acks).slice(-(MAX_ACKS - 1))
  next.acks = Object.fromEntries([...keys.map((key) => [key, next.acks[key]]), [callId, result]])
  return { mission: next, result }
}

function decide(mission: Mission, action: string, input: unknown): WriteResult {
  if (!isRecord(input)) return fail('invalid')
  const allowed = action === 'assign_role_status' ? ['runId', 'role', 'status', 'note']
    : action === 'trigger_agent_spell' ? ['runId', 'role', 'kind', 'target']
      : action === 'publish_agent_output' ? ['runId', 'role', 'text', 'final'] : null
  if (!allowed || !hasOnly(input, allowed)) return fail('invalid')
  if (!mission.running || input.runId !== mission.runId) return fail('conflict')
  const role = mission.roles.find((r) => r.role === input.role)
  if (!role) return fail('invalid')
  if (action === 'assign_role_status' && (!isStatus(input.status) || (input.note !== undefined && !isText(input.note)))) return fail('invalid')
  if (action === 'trigger_agent_spell') {
    if ((input.kind !== undefined && !isSpellKind(input.kind)) || (input.target !== undefined && !isRoleId(input.target))) return fail('invalid')
    const target = input.target === undefined ? undefined : mission.roles.find((r) => r.role === input.target)
    if (input.target !== undefined && !target) return fail('invalid')
    if (target?.final) return fail('conflict')
  }
  if (action === 'publish_agent_output' && (!isText(input.text) || (input.final !== undefined && typeof input.final !== 'boolean'))) return fail('invalid')
  return role.final ? fail('conflict') : OK
}

/** `mission` is a private copy (see touch) and `input` already passed decide(). */
function mutate(mission: Mission, action: string, input: Record<string, unknown>, now: number): Mission {
  const index = mission.roles.findIndex((r) => r.role === input.role)
  const role: MissionRole = { ...mission.roles[index], updatedAt: now }
  mission.roles = mission.roles.map((r, i) => (i === index ? role : r))
  if (action === 'assign_role_status') {
    const status = input.status as AgentStatus
    const note = input.note as string | undefined
    if (note !== undefined) role.note = note
    if (status === 'done') {
      // M-2: a missing note keeps what the role already published instead of erasing it.
      finish(role, 'done', note ?? (role.output || role.partial))
      pushLog(mission, { type: 'done', role: role.role })
    } else if (status === 'error') {
      role.note = note ?? 'El rol terminó con error.'
      finish(role, 'error', role.output || role.partial)
      pushLog(mission, { type: 'error', role: role.role, message: role.note })
    } else {
      role.status = status
      pushLog(mission, { type: 'status', role: role.role, status, ...(note === undefined ? {} : { note }) })
    }
  } else if (action === 'trigger_agent_spell') {
    pushLog(mission, { type: 'spell', role: role.role, ...(input.kind === undefined ? {} : { kind: input.kind as SpellKind }), ...(input.target === undefined ? {} : { target: input.target as RoleId }) })
  } else if (input.final) {
    finish(role, 'done', input.text as string)
    pushLog(mission, { type: 'done', role: role.role })
  } else {
    role.partial = (role.partial + (input.text as string)).slice(-MAX_PARTIAL)
    if (role.status === 'idle') role.status = 'casting'
  }
  if (role.final && role.role === KING && role.status === 'done') mission.output = role.output
  if (mission.roles.every((r) => r.final)) {
    mission.lifecycle = 'completed'
    mission.running = false
    pushLog(mission, { type: 'closed', lifecycle: 'completed' })
  }
  return mission
}

function finish(role: MissionRole, status: 'done' | 'error', output: string) {
  role.status = status
  role.output = output
  role.final = true
}

function touch(mission: Mission, now: number): Mission {
  return { ...mission, revision: mission.revision + 1, updatedAt: now, roles: mission.roles.slice(), acks: { ...mission.acks }, log: mission.log.slice() }
}

function pushLog(mission: Mission, entry: DistributiveOmit<MissionLogEntry, 'seq'>) {
  const seq = (mission.log.at(-1)?.seq ?? 0) + 1
  mission.log = [...mission.log, { ...entry, seq } as MissionLogEntry].slice(-MAX_LOG)
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never
