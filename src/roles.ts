import type { RoleDef, RoleId } from './contracts'

/** Orchestrator-owned. Stations are cells on the default 112x42 grid. */
export const ROLE_IDS: readonly RoleId[] = [
  'hackathon-orchestrator',
  'independent-validator',
  'personal-orchestrator',
  'security-analyst',
  'software-engineer',
  'technical-teacher-v2',
] as const

export const ROLES: readonly RoleDef[] = [
  { id: 'hackathon-orchestrator', label: 'Orquestador', glyph: 'Ω', color: '#ffcc66', station: { x: 56, y: 20 }, spell: 'pulse', duty: 'Coordina el equipo y sintetiza la salida final.' },
  { id: 'independent-validator', label: 'Validador', glyph: 'V', color: '#7fd4ff', station: { x: 93, y: 9 }, spell: 'bolt', duty: 'Verifica consistencia y criterios de aceptación en las ruinas.' },
  { id: 'personal-orchestrator', label: 'Planificador', glyph: 'P', color: '#c792ea', station: { x: 18, y: 9 }, spell: 'scroll', duty: 'Descompone la consigna en tareas y hitos.' },
  { id: 'security-analyst', label: 'Seguridad', glyph: 'S', color: '#ff6b6b', station: { x: 93, y: 33 }, spell: 'shield', duty: 'Audita riesgos con su escudo arcano.' },
  { id: 'software-engineer', label: 'Ingeniero', glyph: 'E', color: '#5fd38d', station: { x: 18, y: 33 }, spell: 'forge', duty: 'Forja el código y la arquitectura.' },
  { id: 'technical-teacher-v2', label: 'Maestro', glyph: 'T', color: '#f7a8d8', station: { x: 56, y: 37 }, spell: 'fire', duty: 'Traduce y documenta con claridad.' },
]

export const roleById = (id: RoleId): RoleDef => {
  const r = ROLES.find((x) => x.id === id)
  if (!r) throw new Error(`unknown role ${id}`)
  return r
}

export const isRoleId = (v: unknown): v is RoleId => typeof v === 'string' && (ROLE_IDS as readonly string[]).includes(v)
