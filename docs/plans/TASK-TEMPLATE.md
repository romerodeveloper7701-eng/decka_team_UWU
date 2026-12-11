# Plantilla Canónica de Contrato de Tarea (`core/task-contracts.md`)

> **Fuente canónica única:** este formato sigue estrictamente `core/task-contracts.md` de Agent Platform Unified `0.4.0`. No usar el esquema antiguo de 5 estados (`DRAFT`, `READY`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`) ni incluir secretos o credenciales en contratos.

## Estados oficiales y transiciones permitidas
- **Estados:** `planned` | `ready` | `in_progress` | `blocked` | `ready_for_review` | `changes_requested` | `accepted` | `cancelled`
- **Prohibiciones fail-closed:**
  - `blocked -> in_progress` y `changes_requested -> in_progress` están **prohibidos** (debe volver a `ready` tras revalidación del orquestador).
  - Ningún `implementer` puede aceptar su propia tarea (`ready_for_review -> accepted` solo por el `orchestrator` tras Gate D/E).
  - Ampliar `write_set` exige `in_progress -> blocked -> ready -> in_progress` con autorización humana y enmienda formal del contrato.
  - Todo `reviewer` y toda tarea `inherited-read-only` debe tener `write_set: []` y cero permisos `WRITE`.

---

## 1. Plantilla por defecto fail-closed (`reviewer` / `READ`-only)
Toda tarea nueva parte de este default seguro (`write_set: []`, `inherited-read-only`, solo `READ`).

```yaml
task_id: "<TASK-XXX>"
tier: "<T0|T1|T2|T3>" # Cualquier disparador de seguridad eleva mínimo a T2
objective: "<Objetivo atómico y verificable>"
context: "<Contexto autocontenido: estado actual, restricciones y deadline>"
agent: "independent-validator" # o security-analyst | hackathon-orchestrator
agent_role: "reviewer" # Default fail-closed; cambiar explícitamente solo cuando se justifique
workspace:
  path: "."
  mode: "inherited-read-only" # Default fail-closed
  verified: false # true solo tras establecer y verificar el workspace real
read_set:
  - "<ruta/exacta/de/lectura>"
write_set: [] # Default fail-closed; OBLIGATORIO [] para reviewer o inherited-read-only
excluded_paths:
  - ".env"
  - ".env.*"
  - ".envrc"
  - ".git/hooks"
  - ".git/config"
shared_resources: []
allowed_actions:
  permitted:
    - "READ: archivos regulares en read_set fuera de activos confidenciales"
  prohibited:
    - "READ/WRITE: secretos, credenciales, .env o activos confidenciales sin aprobación humana directa"
    - "WRITE: todas las rutas (prohibido en reviewer/read-only)"
    - "EXECUTE: todos los comandos por defecto (inspección solo-lectura requiere entrada acotada)"
    - "EXTERNAL: git push, despliegues, instalaciones o red sin approval_scope humano explícito"
    - "DESTRUCTIVE: borrados, resets o reescritura de historial sin aprobación humana directa"
approval_scope: null # Requerido con exact_operation, target_resource, parameters, scope, requester, validity cuando haya acción que requiera aprobación humana
dependencies: []
interface_contract: null
skills: []
acceptance_criteria:
  - "<Condición medible pasa/falla>"
verification_plan:
  commands:
    - "<comando acotado de inspección>"
  required_gates:
    - "Gate A"
    - "Gate B"
    - "Gate C"
    - "Gate D"
    - "Gate E"
  independent_review_required: true
stop_conditions:
  - "Contrato contradictorio (write_set no vacío o WRITE en reviewer/inherited-read-only)"
  - "Scope drift o colisión con excluded_paths"
  - "Evidencia requerida no ejecutable o approval_scope faltante"
status: "planned"
evidence: [] # Al entregar (6 campos): command, result, exit_code, covered_scope, classification, freshness_anchor
blockers: [] # Si status == blocked: category, description, affected_scope, required_owner_action
```

---

## 2. Variante opt-in de implementación (`implementer`)
Usar únicamente cuando se autorice `WRITE` sobre un `write_set` exclusivo y un modo escribible (`shared-exclusive` secuencial, o `isolated-worktree` / `isolated-copy` con `workspace.verified: true`).

```yaml
task_id: "TASK-001"
tier: "T2"
objective: "<Objetivo atómico y verificable en 1-2 líneas>"
context: "<Contexto autocontenido: estado actual, restricciones, deadline y dependencias>"
agent: "software-engineer"
agent_role: "implementer"
workspace:
  path: "."
  mode: "shared-exclusive" # shared-exclusive (secuencial WIP=1) | isolated-worktree | isolated-copy
  verified: false # true solo tras verificar aislamiento real o exclusividad secuencial
read_set:
  - "docs/design/tokens.json"
  - ".icm/run/<run-id>/02_plan/interface-contract.md"
write_set:
  - "<ruta/exacta/archivo_1>"
excluded_paths:
  - ".env"
  - ".env.*"
  - ".envrc"
  - ".git/hooks"
  - ".git/config"
  - "docs/adr/"
shared_resources: []
allowed_actions:
  permitted:
    - "READ: archivos regulares en read_set fuera de activos confidenciales"
    - "WRITE: únicamente archivos regulares listados en write_set"
    - "EXECUTE: solo comandos acotados declarados en verification_plan.commands"
  prohibited:
    - "READ/WRITE: secretos, credenciales, .env o activos confidenciales sin aprobación humana directa"
    - "WRITE: fuera de write_set o sobre excluded_paths (incluidos alias/symlinks/hardlinks)"
    - "EXTERNAL: git push, despliegues, instalaciones o red sin approval_scope humano explícito"
    - "DESTRUCTIVE: borrados, resets o reescritura de historial sin aprobación humana directa"
approval_scope: null
dependencies: []
interface_contract: ".icm/run/<run-id>/02_plan/interface-contract.md"
skills:
  - "<skill-relevante-de-agent-platform-0.4.0>"
acceptance_criteria:
  - "<Condición medible pasa/falla 1>"
  - "<Si aplica UI: usa tokens de docs/design/tokens.json e implementa ideal, empty, loading, error>"
verification_plan:
  commands:
    - "<comando exacto de lint/typecheck>"
    - "<comando exacto de tests>"
  required_gates:
    - "Gate A"
    - "Gate B"
    - "Gate C"
    - "Gate D"
    - "Gate E"
  independent_review_required: true
stop_conditions:
  - "Necesidad de editar fuera de write_set o colisión con excluded_paths"
  - "Disparador de seguridad inesperado o solicitud de acción EXTERNAL/DESTRUCTIVE sin approval_scope"
  - "Falla de pruebas o evidencia requerida no ejecutable"
  - "Aislamiento paralelo no verificado"
status: "planned" # planned -> ready -> in_progress -> ready_for_review -> accepted (solo orchestrator)
evidence: [] # Al entregar (6 campos): command, result, exit_code, covered_scope, classification, freshness_anchor
blockers: []
```
