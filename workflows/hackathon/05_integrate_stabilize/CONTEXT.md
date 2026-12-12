# Stage 05 — Integrate & Stabilize (Post-Integration + Feature Freeze)

- **Owner:** `hackathon-orchestrator` (sequential integration & freeze) + `software-engineer` (remediation only).
- **Upstream Contract:** [../CONTEXT.md](../CONTEXT.md) | **Policy:** [core/verification-gates.md](../../../core/verification-gates.md) (`### Post-integration verification`).

## Inputs (`read_set`)
- `<PROJECT>/.icm/run/<run-id>/02_plan/interface-contract.md`
- `<PROJECT>/.icm/run/<run-id>/04_validate/validation-report.md` and `findings-register.yaml`
- Approved slice branches/worktrees or sequential workspace state.

## Process
1. Integrate approved parallel outputs **sequentially**, one slice at a time (`core/orchestration-policy.md`).
2. Execute post-integration regression/end-to-end checks on the **combined** integrated state (pre-integration worker evidence alone is insufficient).
3. Record fresh post-integration evidence with a new `freshness_anchor` in `05_integrate_stabilize/integration-evidence.md`.
4. Rehearse the real primary user journey in the target demonstration environment and log results + fallback check in `05_integrate_stabilize/demo-rehearsal-log.md`.
5. Enforce **feature freeze** per schedule: reject new optional features; allow only verified stabilization fixes (any post-review edit invalidates prior anchors and requires re-verification in `04_validate`).

## Outputs (`write_set` inside `<PROJECT>/.icm/run/<run-id>/05_integrate_stabilize/`)
- `integration-evidence.md`
- `demo-rehearsal-log.md`
- `feature-freeze-checklist.md`

## Checks & Stop Conditions
- **Pass:** primary user journey works end to end on the integrated state, demo rehearsed, feature freeze active, zero unresolved `Critical`/`High` regressions.
- **Stop conditions:** integration conflict, failing E2E journey, or new regression -> open remediation task in `03_implement` and re-validate in `04_validate`.
