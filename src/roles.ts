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

const sprite = (id: RoleId) => `landing/personas/${id}.png`

export const ROLES: readonly RoleDef[] = [
  {
    id: 'hackathon-orchestrator', label: 'El Rey', glyph: 'R', color: '#f1c96b', station: { x: 56, y: 20 }, spell: 'pulse',
    duty: 'Reúne a la corte, reparte la misión y dicta la síntesis final.',
    persona: { name: 'El Rey', rpgClass: 'Monarca', title: 'Señor de la síntesis', motto: 'Que cada voz hable; yo decreto el camino.', job: 'Orquestador', does: 'Recibe tu misión, la divide en tareas, se la reparte a los demás agentes y al final junta todas las respuestas en un solo plan.', when: 'Siempre: es quien coordina al equipo y te entrega el resultado final.', sprite: sprite('hackathon-orchestrator') },
  },
  {
    id: 'independent-validator', label: 'La Arquera', glyph: 'A', color: '#7fd4ff', station: { x: 93, y: 9 }, spell: 'bolt',
    duty: 'Vigila desde las ruinas y comprueba cada criterio de aceptación.',
    persona: { name: 'La Arquera', rpgClass: 'Exploradora', title: 'Ojo de halcón', motto: 'Si no se puede comprobar, no está hecho.', job: 'Validador / QA', does: 'Revisa el trabajo de los demás sin haberlo hecho: comprueba criterios de aceptación, busca errores y dice qué falta probar.', when: 'Antes de dar algo por terminado o de publicarlo.', sprite: sprite('independent-validator') },
  },
  {
    id: 'personal-orchestrator', label: 'La Cartógrafa', glyph: 'C', color: '#c9a2ef', station: { x: 18, y: 9 }, spell: 'scroll',
    duty: 'Traza el mapa de la misión: tareas, hitos y dependencias.',
    persona: { name: 'La Cartógrafa', rpgClass: 'Estratega', title: 'Trazadora de rutas', motto: 'Todo viaje largo empieza con un buen mapa.', job: 'Planificador', does: 'Convierte la idea en un mapa de trabajo: tareas, orden, dependencias e hitos, para que nadie trabaje a ciegas.', when: 'Al empezar un proyecto o cuando la misión es grande y confusa.', sprite: sprite('personal-orchestrator') },
  },
  {
    id: 'security-analyst', label: 'La Paladina', glyph: 'P', color: '#ff7b72', station: { x: 93, y: 33 }, spell: 'shield',
    duty: 'Levanta su escudo arcano contra riesgos, fugas y abusos.',
    persona: { name: 'La Paladina', rpgClass: 'Paladín', title: 'Escudo del reino', motto: 'Ningún secreto cruza esta muralla.', job: 'Analista de seguridad', does: 'Busca riesgos: datos expuestos, claves en el código, permisos de más, abusos posibles, y propone cómo cerrarlos.', when: 'Cuando hay usuarios, pagos, datos personales o claves de API.', sprite: sprite('security-analyst') },
  },
  {
    id: 'software-engineer', label: 'El Erudito', glyph: 'E', color: '#5fd38d', station: { x: 18, y: 33 }, spell: 'forge',
    duty: 'Forja el código y la arquitectura desde su biblioteca.',
    persona: { name: 'El Erudito', rpgClass: 'Sabio artífice', title: 'Guardián del grimorio', motto: 'El código es un hechizo que alguien más debe poder leer.', job: 'Ingeniero de software', does: 'Diseña la arquitectura y escribe el código: estructura, componentes, APIs y decisiones técnicas.', when: 'Cuando hay que construir algo de verdad.', sprite: sprite('software-engineer') },
  },
  {
    id: 'technical-teacher-v2', label: 'El Bardo', glyph: 'B', color: '#f7a8d8', station: { x: 56, y: 37 }, spell: 'fire',
    duty: 'Convierte lo técnico en una historia que cualquiera entiende.',
    persona: { name: 'El Bardo', rpgClass: 'Bardo', title: 'Voz de la corte', motto: 'Si no lo puedes contar, aún no lo entiendes.', job: 'Profesor técnico', does: 'Explica en palabras simples lo que hicieron los demás: qué se construyó, por qué y cómo usarlo.', when: 'Cuando quieres entender el resultado o contárselo a alguien más.', sprite: sprite('technical-teacher-v2') },
  },
]

export const roleById = (id: RoleId): RoleDef => {
  const r = ROLES.find((x) => x.id === id)
  if (!r) throw new Error(`unknown role ${id}`)
  return r
}

export const isRoleId = (v: unknown): v is RoleId => typeof v === 'string' && (ROLE_IDS as readonly string[]).includes(v)
