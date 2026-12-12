# Hackathon Pipeline Contract (ICM Layer 1)

## Purpose
End-to-end orchestration contract for competition projects, mapping numbered stages to `core/verification-gates.md` Gates `A`–`E`.

## Authoritative References (Layer 3 — Load Selectively)
- [core/orchestration-policy.md](../../core/orchestration-policy.md): tiers `T0`–`T3`, delegation limits, workspace isolation, sequential integration.
- [core/task-contracts.md](../../core/task-contracts.md): canonical YAML task schema, lifecycle states, completion/handoff payload, blocker records.
- [core/security-boundaries.md](../../core/security-boundaries.md): action matrix, `approval_scope`, anti-confused-deputy rules, protected assets.
- [core/verification-gates.md](../../core/verification-gates.md): Gates `A`–`E`, fail-closed Gate D, `Critical`/`High` blocking, 6-field evidence format.

## Stage Map

| Stage | Folder | Gate | Owner | Key Outputs (in `<PROJECT>/.icm/run/<run-id>/`) |
|---|---|---|---|---|
| 01 | [01_intake/CONTEXT.md](01_intake/CONTEXT.md) | Gate A (Scope) | `hackathon-orchestrator` | `01_intake/mission-brief.md`, `constraints-and-rules.md` |
| 02 | [02_plan/CONTEXT.md](02_plan/CONTEXT.md) | Gate B (Plan — explicit planner stage) | `hackathon-orchestrator` | `02_plan/mvp-spec.md`, `rubric-matrix.md`, `interface-contract.md`, `task-plan.yaml` |
| 03 | [03_implement/CONTEXT.md](03_implement/CONTEXT.md) | Gate C (Implementation) | `software-engineer` | Slice code in `write_set` + `03_implement/slice-<id>-handoff.md` |
| 04 | [04_validate/CONTEXT.md](04_validate/CONTEXT.md) | Gate D (Independent Review) | `independent-validator` (+ `security-analyst` on security triggers) | `04_validate/validation-report.md`, `security-review.md`, `findings-register.yaml` |
| 05 | [05_integrate_stabilize/CONTEXT.md](05_integrate_stabilize/CONTEXT.md) | Post-Integration + Freeze | `hackathon-orchestrator` + `software-engineer` (remediation) | `05_integrate_stabilize/integration-evidence.md`, `demo-rehearsal-log.md` |
| 06 | [06_deliver/CONTEXT.md](06_deliver/CONTEXT.md) | Gate E (Completion & Walk Test) | `hackathon-orchestrator` + `independent-validator` | `06_deliver/submission-checklist.md`, `demo-script-and-fallback.md`, `completion-report.md` |

## Initialization of `<PROJECT>/.icm/run/` (`Factory != Product`)
Never write competition artifacts inside `agent-platform`. Initialize each hackathon run inside the target project `<PROJECT>` using these steps:
1. **Preconditions (fail-closed):** verify `<PROJECT>` is NOT `agent-platform` (or a subdirectory of it); pick a unique `<run-id>` (`YYYYMMDD-<slug>`); verify `<PROJECT>/.icm/run/<run-id>/` does NOT already exist (exclusive creation, no overwrite); confirm with the user whether `<PROJECT>/.icm/run/` is tracked or gitignored in `<PROJECT>`.
2. **Directory structure:**
   ```text
   <PROJECT>/.icm/run/<run-id>/
   ├── run-manifest.yaml          # run_id, profile: hackathon, created_at, target_git_rev, active_stage, status
   ├── 01_intake/
   │   └── mission-brief.md       # initialized from profiles/hackathon/mission-template.md (no secrets)
   ├── 02_plan/                   # mvp-spec.md, rubric-matrix.md, interface-contract.md, task-plan.yaml
   ├── 03_implement/              # slice-<id>-handoff.md
   ├── 04_validate/               # validation-report.md, security-review.md, findings-register.yaml
   ├── 05_integrate_stabilize/    # integration-evidence.md, demo-rehearsal-log.md, feature-freeze-checklist.md
   └── 06_deliver/                # submission-checklist.md, demo-script-and-fallback.md, completion-report.md
   ```
3. **Reference without duplication:** `run-manifest.yaml` points to `agent-platform/workflows/hackathon/CONTEXT.md`; do NOT copy `core/` or `skills/` into `<PROJECT>`.
4. **Secret hygiene:** never store `.env`, credentials, tokens, or real PII inside `.icm/run/`.

## Contractual `write_set`, Concurrency & Token Rules
- **Contractual `write_set` verification:** `write_set` and `excluded_paths` are contractual constraints, NOT automatic runtime technical isolation. Before accepting any task, the orchestrator and `independent-validator` MUST verify empirically against real `git status --porcelain` and `git diff --name-only` that every changed file lies inside `write_set` and outside `excluded_paths`.
- **Concurrency:** `T2` normally 1 worker (max 2 if independent); `T3` normally 2 workers (up to 3 in hackathon when justified). Parallel writers require verified workspace isolation (`workspace.verified: true`); otherwise serialize sequentially (`shared-exclusive`).
- **Context budget:** load only `AGENTS.md` -> `workflows/hackathon/CONTEXT.md` -> current `<stage>/CONTEXT.md` -> files listed in the task's `read_set`.
- **Remediation loop:** any `Critical`/`High` finding or post-integration failure invalidates prior `freshness_anchor` values and transitions via `changes_requested -> ready -> in_progress -> ready_for_review` with fresh re-verification before acceptance.
