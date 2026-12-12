# Agent Platform — Root Catalog (ICM Layer 0)

Modular Antigravity platform (`Factory`). Never load the entire repository into context; navigate progressively: `AGENTS.md` -> `workflows/<domain>/CONTEXT.md` -> `<stage>/CONTEXT.md` -> explicit `read_set`.

## Registered Agents (6)
- `hackathon-orchestrator`: competition lead; owns Stage `02_plan`, delegation, integration, acceptance ([agent.md](agents/hackathon-orchestrator/agent.md)).
- `personal-orchestrator`: personal engineering coordinator (`T0`–`T3`) ([agent.md](agents/personal-orchestrator/agent.md)).
- `software-engineer`: implementer (`write_set` owner; never self-accepts) ([agent.md](agents/software-engineer/agent.md)).
- `independent-validator`: read-only Gate D/E validator in fresh context ([agent.md](agents/independent-validator/agent.md)).
- `security-analyst`: read-only security coordinator & Gate D trigger reviewer ([agent.md](agents/security-analyst/agent.md)).
- `technical-teacher-v2`: independent teaching & mentoring agent ([agent.md](agents/technical-teacher-v2/agent.md)).

## Authoritative Policies (`core/` — Immutable Layer 3)
Read only the sections needed for your active task:
- [orchestration-policy.md](core/orchestration-policy.md) — tiers `T0`–`T3`, phases, delegation, workspace isolation.
- [task-contracts.md](core/task-contracts.md) — canonical YAML contract schema, lifecycle, handoffs.
- [security-boundaries.md](core/security-boundaries.md) — `READ`/`WRITE`/`EXECUTE`/`EXTERNAL`/`DESTRUCTIVE`, `approval_scope`, protected assets.
- [verification-gates.md](core/verification-gates.md) — Gates `A`–`E`, fail-closed Gate D, `Critical`/`High` blocking, 6-field evidence.
- [operating-principles.md](core/operating-principles.md) & [skill-routing.md](core/skill-routing.md) — principles & domain skill catalog.

## Workflows, Profiles & Skills (On-Demand Layer 1–3)
- Hackathon Pipeline (Layer 1): [workflows/hackathon/CONTEXT.md](workflows/hackathon/CONTEXT.md) (`01_intake`..`06_deliver`).
- Profiles: [profiles/personal/profile.md](profiles/personal/profile.md), [profiles/hackathon/profile.md](profiles/hackathon/profile.md).
- Skills: 18 skills under `skills/` (5 platform/routing + 6 security + 7 engineering); load only the relevant `SKILL.md`.
- System Map & Impact Index: [docs/system-map.md](docs/system-map.md).
- Deployment Package (`Product`): `deployment/agent-platform-plugin/` (sync via `agy plugin validate --strict`).

## Hard Invariants
- `Factory != Product`: store hackathon run data strictly in `<PROJECT>/.icm/run/<run-id>/`, never inside `agent-platform`.
- `write_set` is a contractual constraint verified empirically against real diffs (`git status`/`git diff`), not automatic runtime isolation.
- Never load `docs/backups/` or `core/*.orig` into active agent context.
