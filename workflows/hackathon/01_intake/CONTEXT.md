# Stage 01 — Intake (Gate A: Scope)

- **Owner:** `hackathon-orchestrator`
- **Delegates:** None by default (`search_web` optional to verify official event rules/allowed APIs; `ask_question` when constraints are missing).
- **Upstream Contract:** [../CONTEXT.md](../CONTEXT.md) | **Policy:** [core/verification-gates.md](../../../core/verification-gates.md) (`## Gate A: Scope`).

## Inputs (`read_set`)
- User request, competition rules, judging rubric, AI-assistance rules, team/hardware/budget limits, and real deadline.
- Template: [profiles/hackathon/mission-template.md](../../../profiles/hackathon/mission-template.md).
- Target project state (if pre-existing code is allowed and present).

## Process
1. Initialize `<PROJECT>/.icm/run/<run-id>/` following [../CONTEXT.md](../CONTEXT.md) (never write run data inside `agent-platform`).
2. Populate `<PROJECT>/.icm/run/<run-id>/01_intake/mission-brief.md` from `mission-template.md`.
3. Record exact allowed languages, AI models, APIs, datasets, pre-existing code rules, and external dependencies in `01_intake/constraints-and-rules.md`.
4. Confirm explicit `hackathon` profile activation and assign initial tier (`T2` or `T3`).

## Outputs (`write_set` inside `<PROJECT>/.icm/run/<run-id>/01_intake/`)
- `mission-brief.md`
- `constraints-and-rules.md`

## Checks (Gate A) & Stop Conditions
- **Gate A pass:** target user, problem, rubric weights, deadline, allowed stack/APIs, and `workspace` / `excluded_paths` are explicitly recorded; zero tools/datasets assumed permitted without verification.
- **Stop conditions:** missing deadline, unclear AI/pre-existing-code rules, or ambiguous judging requirements -> ask the human principal before advancing to `02_plan`.
