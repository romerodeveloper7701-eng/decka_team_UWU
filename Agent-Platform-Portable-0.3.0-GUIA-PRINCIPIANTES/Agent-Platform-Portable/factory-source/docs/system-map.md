# Agent Platform — ICM System Map

Walkable architecture and change-impact map so agents edit or audit `agent-platform` without ingesting the full tree.

## 1. Objects (Nouns)

| Object | Canonical Location | Role (ICM) | Notes |
|---|---|---|---|
| Root Catalog | [AGENTS.md](../AGENTS.md) | Catalog (Layer 0) | <= 60 lines; single entry point |
| Core Policies | `core/*.md` (6 files) | Contract / Immutable Reference (Layer 3) | Authoritative; never alter without explicit governance approval |
| Hackathon Pipeline | [workflows/hackathon/CONTEXT.md](../workflows/hackathon/CONTEXT.md) + `01`–`06/CONTEXT.md` | Contracts (Layers 1–2) | Factory template; instantiated as `.icm/run/` in target project |
| Registered Agents | `agents/<id>/agent.md` (6 dirs) | Factory (Layer 3) | `hackathon-orchestrator`, `personal-orchestrator`, `independent-validator`, `software-engineer`, `security-analyst`, `technical-teacher-v2` |
| Profiles | `profiles/{personal,hackathon}/` | Factory (Layer 3) | Profile rules + `mission-template.md` |
| Skill Library | `skills/<name>/SKILL.md` (18 skills) | Factory (Layer 3) | 5 orchestration/profile + 6 security + 7 engineering skills |
| Plugin Bundle | `deployment/agent-platform-plugin/` | Product (Packaged) | Mirrors 3 plugin agents (`hackathon-orchestrator`, `personal-orchestrator`, `independent-validator`) + 18 skills |
| Validation Tool | [scripts/validate_icm.py](../scripts/validate_icm.py) | Factory Tool | Static verifier for ICM links, frontmatter, SHA-256 parity, and `core/` hashes |
| Archive | `_archive/` | Inactive | Holds retired `platform-orchestrator/agent.md` |

## 2. Processes (Verbs)

1. **Task Intake & Routing (`hackathon-orchestrator` / `personal-orchestrator`):** Read Layer 0 -> Layer 1 -> Stage `CONTEXT.md` -> classify `T0`–`T3` per [core/orchestration-policy.md](../core/orchestration-policy.md).
2. **Explicit Hackathon Planning (`02_plan/CONTEXT.md`):** `hackathon-orchestrator` translates rubric to vertical MVP, freezes `interface-contract.md`, and assigns exclusive `write_set` slices.
3. **Implementation (`03_implement/CONTEXT.md` -> `software-engineer`):** Executes bounded slice inside assigned workspace and emits `ready_for_review` handoff with 6-field evidence.
4. **Independent Review (`04_validate/CONTEXT.md` -> `independent-validator` / `security-analyst`):** Operates `READ`-only (`write_set: []`) in a fresh context; enforces Gate D fail-closed blocking on `Critical`/`High` or stale evidence.
5. **Sequential Integration & Delivery (`05_integrate_stabilize` -> `06_deliver`):** Integrates sequentially, runs post-integration tests, executes final Walk Test, and requests human approval for `EXTERNAL`/publish actions.

## 3. External Consumers (Portable Paths)

- `~/.gemini/config/plugins/agent-platform/`: installed Antigravity plugin (consumes `deployment/agent-platform-plugin/` via `agy plugin install`).
- `~/.gemini/config/agents/{software-engineer,security-analyst,technical-teacher-v2}/agent.md`: global standalone agents (must match `agents/<id>/agent.md`).
- `../security-lab/.agents/skills/` and `../development/.agents/skills/`: external workspace-level skills (higher precedence than global plugin when running inside those sibling workspaces).
- External plugins: `superpowers` and `google-developer-knowledge` (consumed by reference only).

## 4. Change-Impact Index

| If you edit... | Also inspect / synchronize... | Required verification |
|---|---|---|
| `skills/<name>/**` | `deployment/agent-platform-plugin/skills/<name>/**` | `validate_icm.py` SHA-256 parity + `agy plugin validate --strict` |
| `agents/{hackathon,personal}-orchestrator/agent.md` or `agents/independent-validator/agent.md` | `deployment/agent-platform-plugin/agents/<name>.md` | `validate_icm.py` + `agy plugin validate --strict` |
| `agents/{software-engineer,security-analyst}/agent.md` | `~/.gemini/config/agents/<id>/agent.md` (with approval) | Diff check + Gate D security trigger (`core/verification-gates.md`) |
| `agents/technical-teacher-v2/agent.md` | **Do not modify** without explicit user migration mandate | Keep SHA-256 identical to baseline |
| `workflows/hackathon/**` | [AGENTS.md](../AGENTS.md), `skills/hackathon-*` | `validate_icm.py` + Walk Test WT-1..WT-4 |
| `core/*.md` | **Immutable** under normal workflow; changes require direct human approval + Gate D | Verify `core/*.md` baseline SHA-256 |
