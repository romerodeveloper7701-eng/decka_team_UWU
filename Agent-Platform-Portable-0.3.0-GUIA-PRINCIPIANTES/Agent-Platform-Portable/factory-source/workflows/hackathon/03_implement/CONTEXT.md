# Stage 03 — Implement (Gate C: Implementation)

- **Owner:** `hackathon-orchestrator` (coordinates) / `software-engineer` (implements).
- **Delegates:** 1–2 `software-engineer` subagents on independent vertical slices (`T2`: 1 default, max 2; `T3`: max 3 total workers when justified).
- **Upstream Contract:** [../CONTEXT.md](../CONTEXT.md) | **Policies:** [core/task-contracts.md](../../../core/task-contracts.md), [core/security-boundaries.md](../../../core/security-boundaries.md).

## Inputs (`read_set`)
- `<PROJECT>/.icm/run/<run-id>/02_plan/interface-contract.md`
- Assigned task contract block in `<PROJECT>/.icm/run/<run-id>/02_plan/task-plan.yaml`
- Only the source/test files explicitly listed in the slice's `read_set`.

## Process
1. Confirm `status: ready`, exclusive `write_set`, and workspace mode (`shared-exclusive` for sequential single writer, or `isolated-worktree` / `isolated-copy` with `workspace.verified: true` for parallel writers; serialize sequentially if isolation is unverified).
2. Implement the vertical slice strictly inside the contracted `write_set` and outside `excluded_paths`.
3. Run slice build/test checks locally and record actual output using the 6 canonical fields (`command`, `result`, `exit_code`, `covered_scope`, `classification`, `freshness_anchor`).
4. Submit handoff in `<PROJECT>/.icm/run/<run-id>/03_implement/slice-<id>-handoff.md` with `status: ready_for_review`.
5. Never self-accept (`ready_for_review -> accepted` is prohibited for `implementer`).

## Outputs (`write_set`)
- Target project files strictly inside the slice's contracted `write_set`.
- `<PROJECT>/.icm/run/<run-id>/03_implement/slice-<id>-handoff.md`.

## Checks (Gate C) & Stop Conditions
- **Gate C pass:** real slice tests executed after the last edit with `freshness_anchor`; diff verified inside `write_set`.
- **Stop conditions:** need to edit outside `write_set` (`in_progress -> blocked` -> human scope authorization -> contract amendment & revalidation -> `ready`), unexpected security trigger (up-tier to `T2+`), unverified parallel isolation, or action requiring direct human approval (`EXTERNAL`, `DESTRUCTIVE`, secret access, protected-asset write).
