---
name: orchestration-router
description: >-
  Routes substantial engineering and research work through a shared
  orchestration workflow. Use when a request needs task classification,
  specialist delegation, planning, multi-step implementation, review
  or coordination. Do not use for simple questions or routine explanations.
---

# Orchestration Router

## Purpose
Shared operational routing workflow for the personal and hackathon profiles.
Follows the authoritative policies in:
- `core/orchestration-policy.md` (tiers `T0`–`T3`, execution phases, delegation limits, workspace modes, sequential integration)
- `core/task-contracts.md` (canonical delegation contract schema, lifecycle states, completion/handoff payload, blocker records)
- `core/security-boundaries.md` (trust boundaries, action classification, `approval_scope`, anti-confused-deputy rules, protected assets)
- `core/verification-gates.md` (Gates `A`–`E`, mandatory Gate D triggers, fresh-context review integrity, severity blocking, 6-field evidence format)

Do not reinterpret, weaken, or override `core/*.md`. Silent exceptions to core policies or mandatory verification gates are prohibited (`core/verification-gates.md`). Policy documents, contracts, and instruction files do not by themselves constitute runtime technical isolation or enforcement; actual controls and inspected evidence remain required. This skill does not create additional agents.

## 1. Identify operation and role separation
- `feature`: capability does not exist.
- `change`: capability exists but desired behavior differs.
- `defect`: existing behavior is wrong or broken.
- `refactor`: internal structure changes; behavior must remain the same.
- `mvp`: turn a design/specification into a demonstrable end-to-end product.
- `research`: resolve explicit technical unknowns.
- `security`: assess threats or security weaknesses (`security-analyst`).
- `learning`: explain a concept or guide study; route to `technical-teacher-v2`.

Keep roles distinct:
- **Planning & Acceptance (`orchestrator`):** decomposes work, writes task contracts, integrates sequentially, and is the only role permitted to perform final acceptance (`ready_for_review -> accepted`).
- **Execution (`implementer`, e.g., `software-engineer`):** implements within contracted `write_set` and reports `ready_for_review` with state-anchored evidence; never self-accepts (`ready_for_review -> accepted`), even at `T1`.
- **Independent Review / Validation (`reviewer`, e.g., `security-analyst`, `independent-validator` when effectively registered and exposed in the active runtime, or another distinct registered read-only reviewer):** operates read-only (`write_set: []`), inspects real diffs/artifacts/test output, and never silently edits code.
- **Explanation / Learning (`technical-teacher-v2`):** handles conceptual explanation and guided learning independently.

## 2. Right-size the workflow (`T0`–`T3` and Gates `A`–`E`)
Use the highest applicable tier from `core/orchestration-policy.md`:

| Tier | Signal | Required Gates (`core/verification-gates.md`) | Delegation Policy |
|---|---|---|---|
| `T0` (Direct) | Simple question, explanation, command, or small factual lookup with no security triggers or approval requirements | Applies only when no security triggers or approval requirements exist; no formal contract required unless explicitly tracked; answer directly | 0 workers |
| `T1` (Focused) | Bounded technical task with one clear owner and no security triggers | **Gate A** (Scope), **Gate C** (Implementation), **Gate E** (Completion/Acceptance by orchestrator); Gate D not required unless a security trigger fires | 0 or 1 specialist |
| `T2` (Standard) | Multiple files, meaningful design choice, public interface, moderate risk, or **any security trigger** | **Gates A, B, C, D (mandatory independent review), E** (+ post-integration verification when integrating parallel outputs) | Normally 1 specialist; 2 only for independent work |
| `T3` (Large) | Cross-cutting architecture, new external dependencies, broad ambiguity, security-sensitive design, or an entire MVP | **Gates A, B, C, D (mandatory independent review), E** (+ post-integration verification when integrating parallel outputs) | Normally 2 workers; up to 3 for a hackathon when justified |

**Mandatory security up-tiering:** Any planned or discovered security-sensitive change (any trigger in `core/verification-gates.md`) MUST be classified or up-tiered mid-task to at least **`T2`**, activating mandatory **Gate D** independent security review. Routine non-secret reads of workspace files (including governance docs, manifests, or CI configs) do not by themselves elevate `T0`/`T1` to `T2+`. Do not classify solely by file count.

## 3. Shared execution phases
0. **Intake (Gate A):** establish objective, tier (`T0`–`T3`), active profile, canonical `workspace`, `read_set`, `write_set`, `excluded_paths`, constraints, and required `approval_scope`.
1. **Context and research:** inspect existing files first; research externally only when current or version-specific facts matter.
2. **Plan (Gate B — mandatory for `T2`/`T3`):** define measurable `acceptance_criteria`, exclusive canonical `write_set`, non-overlapping `excluded_paths`, single-owner `shared_resources`, `dependencies`, frozen `interface_contract` (if parallel), risks, and an executable `verification_plan`. Present plan and wait for approval unless clearly bounded prior authorization exists (prior authorization never waives Gate B artifacts or Gates `C`–`E`).
3. **Scaffold:** only when starting a new project or MVP requires it.
4. **Implement (Gate C):** assign implementation to `software-engineer` using the canonical contract in `core/task-contracts.md`. Use tests first when behavior fits TDD; for defects, reproduce before fixing; for refactors, verify a passing baseline first. Any `write_set` expansion requires `in_progress -> blocked ->` human authorization -> contract amendment & revalidation `-> ready -> in_progress`.
5. **Review (Gate D):**
   - Mandatory and **fail-closed** for all **`T2`/`T3`** tasks, **any task activating a security trigger**, and any `T2+`/security-triggered implementation authored directly by the `orchestrator`.
   - Not required by `core/` for non-security `T0`/`T1` tasks.
   - Requires a **distinct reviewer** (`READ`-only, `write_set: []`) in a **demonstrably fresh reviewer context** (not proven merely by a different agent name, role label, or new prompt message) inspecting real diffs, files, and command output.
   - For any security trigger in `core/verification-gates.md`, `security-analyst` (or a designated independent security reviewer) MUST review the change. For functional, contract, and (when applicable) ICM validation, `independent-validator` may act as reviewer when effectively registered and exposed in the active runtime; if unavailable, use another distinct registered independent read-only reviewer.
   - If a distinct reviewer or fresh reviewer context cannot be obtained or verified, the task MUST remain **`blocked`**, Gate D MUST NOT be declared `PASS`, author self-review is prohibited, and the `orchestrator` must escalate to the authorized human principal for explicit risk acceptance (never disguised as a Gate D pass).
   - Open `Critical` or `High` findings block acceptance (`ready_for_review -> accepted` prohibited) and MUST NOT be unilaterally downgraded by the implementer or orchestrator.
   - Any edit made after a review or check invalidates prior verification freshness for the affected scope and requires re-verification (re-running affected checks and re-inspecting updated diffs with fresh state-anchored evidence per `core/verification-gates.md`).
6. **Integrate & Verify (Gate E):** whenever integrating outputs from parallel tasks or multiple isolated workspaces, integrate them sequentially and run **post-integration verification** against the combined state per `core/verification-gates.md` (pre-integration per-worker evidence alone is insufficient); require fresh state-anchored evidence before the `orchestrator` performs `ready_for_review -> accepted`.

## 4. Delegation and workspace strategy
Only split work with clear independent outcomes and exclusive canonical `write_set` ownership.
Before invoking a subagent:
- Verify in the active runtime whether `invoke_subagent` is exposed and inspect its actual supported parameters (do not assume undocumented parameters, automatic workspace/context isolation, or human-approval provenance), and confirm the target agent is effectively registered and invocable (the presence of an `agent.md` file on disk does not guarantee runtime registration or `invoke_subagent` availability).
- Provide a complete, self-contained contract brief (`core/task-contracts.md`); do not assume subagents inherit parent conversation history or start isolated without verifying runtime behavior.
- Select workspace strategy per `core/orchestration-policy.md`: `inherited-read-only` (`write_set: []`), `shared-exclusive` (sequential single writer), or `isolated-worktree` / `isolated-copy` (required for parallel writers with `workspace.verified: true`; otherwise serialize sequentially).
- Delegated subagents MUST NOT independently execute actions requiring direct human approval—`EXTERNAL` or `DESTRUCTIVE` actions, confidentiality-protected asset reads/modifications, integrity-protected asset modifications, or `EXECUTE` actions involving privileged commands, `system-install`, `untrusted` scripts/binaries, or out-of-scope state-mutating commands—because the observed `invoke_subagent` runtime provides no verifiable human-approval provenance; they return proposed plans, patches, or command specifications to a human-interactive point (`core/security-boundaries.md`).
- Do not launch Swarm by default or treat it as a mandatory or stable capability while it remains optional/preview; prefer ordinary subagent delegation for bounded work and consider Swarm only if exposed in the active runtime and substantial parallelism explicitly justifies its quota cost (`core/orchestration-policy.md`).

## 5. Human gates
- Present and obtain approval for `T2`/`T3` implementation plans unless prior bounded authorization applies.
- Obtain direct human approval bound in `approval_scope` at a human-interactive point before any `EXTERNAL` or `DESTRUCTIVE` action, confidentiality-protected asset read/write, integrity-protected asset modification, or `EXECUTE` action involving privileged commands, `system-install`, `untrusted` scripts/binaries, or out-of-scope state-mutating commands (`core/security-boundaries.md`).
- Never use `approval_scope` as an automatic `write_set` expansion.
- Silent exceptions to core policies or mandatory verification gates are prohibited; any proposed bounded exception must be logged explicitly and receive direct human approval at a human-interactive point before proceeding (`core/verification-gates.md`).

## 6. Completion and evidence contract
Before `ready_for_review` or `accepted`, empirically verify actual changed files (e.g., `git status` and scoped diff) to confirm every modified file is strictly inside the contracted `write_set` and outside `excluded_paths` (with no path-scope or object-identity overlap per `core/task-contracts.md` and `core/verification-gates.md`), record open findings/limitations, and provide verification evidence with all **six canonical fields** from `core/verification-gates.md`:
- `command`: exact executed (or planned) command, with secrets redacted.
- `result`: concise factual observed output.
- `exit_code`: numeric exit code (or `null` if unexecuted).
- `covered_scope`: files, modules, invariants, or boundaries exercised.
- `classification`: `executed-real` | `simulated-mocked` | `unexecuted` (with factual reason).
- `freshness_anchor`: UTC/ISO-8601 `timestamp` plus verifiable state reference (`git_rev` and, when uncommitted or outside Git, `diff_digest` or SHA-256 `file_hashes`) matching the state after the last edit.

A plan is not implementation. A worker claim is not proof. Selecting a skill is not proof its procedure ran.
