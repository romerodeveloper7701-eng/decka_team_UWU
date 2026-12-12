# Stage 04 — Validate (Gate D: Independent Review — Fail-Closed)

- **Owner:** `independent-validator` (functional, contract, `write_set`, and freshness validation) + `security-analyst` (mandatory whenever any security trigger in `core/verification-gates.md` applies).
- **Mode:** Strictly **`READ`-only** (`write_set: []`, `mode: inherited-read-only`) in a **demonstrably fresh reviewer context** (no author conversation history).
- **Upstream Contract:** [../CONTEXT.md](../CONTEXT.md) | **Policy:** [core/verification-gates.md](../../../core/verification-gates.md) (`## Gate D: Independent review`).

## Inputs (`read_set`)
- `<PROJECT>/.icm/run/<run-id>/02_plan/mvp-spec.md`, `interface-contract.md`, `task-plan.yaml`
- `<PROJECT>/.icm/run/<run-id>/03_implement/slice-<id>-handoff.md`
- Actual repository diffs, changed files, `git status`, and command outputs (never rely solely on author summaries).

## Process
1. Verify reviewer independence and fresh context.
2. Inspect actual `git status --porcelain` and `git diff --name-only` empirically to confirm every change stays inside the contracted `write_set` and outside `excluded_paths` (treating `write_set` as a contractual constraint, not technical isolation).
3. Verify `acceptance_criteria` and `interface_contract` against real diffs and test outputs.
4. Verify all six canonical evidence fields (`command`, `result`, `exit_code`, `covered_scope`, `classification`, `freshness_anchor`) match the post-last-edit state.
5. If any security trigger applies (`core/verification-gates.md`), run `security-analyst` in a fresh read-only context using only relevant security skills.
6. Record findings (`Critical` / `High` / `Medium` / `Low`) and verdict in `<PROJECT>/.icm/run/<run-id>/04_validate/`.

## Outputs (written by `hackathon-orchestrator` from validator reports, or returned to human-interactive point)
- `04_validate/validation-report.md`
- `04_validate/security-review.md` (when security triggers apply)
- `04_validate/findings-register.yaml`

## Checks (Gate D) & Stop Conditions
- **Gate D pass:** distinct reviewer + verified fresh context; zero open `Critical`/`High` findings; fresh post-last-edit evidence; 100% `write_set` compliance.
- **Stop conditions (fail-closed):** unavailable distinct reviewer or fresh context (`status: blocked`, Gate D NEVER declared `PASS`, escalate for explicit human risk acceptance); any open `Critical`/`High` finding (return via `changes_requested -> ready -> in_progress -> ready_for_review`); unauthorized `write_set` drift; no unilateral severity downgrade allowed.
