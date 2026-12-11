# Stage 02 — Plan (Gate B: Explicit Orchestrator Planning Stage)

- **Owner:** `hackathon-orchestrator` *(planning is an explicit stage of `hackathon-orchestrator`, not a separate 7th agent)*.
- **Delegates:** Optional read-only `technical-teacher-v2` (unfamiliar concept check) or `security-analyst` (early threat check if auth/PII/external APIs exist).
- **Upstream Contract:** [../CONTEXT.md](../CONTEXT.md) | **Policies:** [core/task-contracts.md](../../../core/task-contracts.md), [core/verification-gates.md](../../../core/verification-gates.md) (`## Gate B: Plan`).

## Inputs (`read_set`)
- `<PROJECT>/.icm/run/<run-id>/01_intake/mission-brief.md`
- `<PROJECT>/.icm/run/<run-id>/01_intake/constraints-and-rules.md`
- Only relevant existing target project manifests/entry files (never ingest unrelated files).

## Process
1. Formulate a one-sentence MVP promise, core end-to-end user journey, and explicit non-goals (`02_plan/mvp-spec.md`).
2. Translate every judging rubric criterion into demonstrable product behavior and verifiable proof (`02_plan/rubric-matrix.md`).
3. Freeze component boundaries, data schemas, and API contracts before any parallel work (`02_plan/interface-contract.md`).
4. Decompose work into thin vertical slices (`02_plan/task-plan.yaml`) using canonical YAML contracts from `core/task-contracts.md`: exclusive canonical `write_set`, disjoint `excluded_paths`, single-owner `shared_resources`, measurable `acceptance_criteria`, and executable `verification_plan`.
5. Set a backward schedule from the real deadline with explicit feature-freeze, integration, Gate D review, and demo-rehearsal buffers.
6. Present the plan to the human principal and wait for Gate B approval (unless clearly bounded prior authorization applies, which still requires all Gate B artifacts).

## Outputs (`write_set` inside `<PROJECT>/.icm/run/<run-id>/02_plan/`)
- `mvp-spec.md`
- `rubric-matrix.md`
- `interface-contract.md`
- `task-plan.yaml`

## Checks (Gate B) & Stop Conditions
- **Gate B pass:** every slice has measurable `acceptance_criteria`, exclusive `write_set` disjoint from `excluded_paths` and other active slices, frozen `interface_contract` (if parallel), and executable `verification_plan`.
- **Stop conditions:** overlapping `write_set`, unapproved external dependency/service, or missing human approval for Gate B.
