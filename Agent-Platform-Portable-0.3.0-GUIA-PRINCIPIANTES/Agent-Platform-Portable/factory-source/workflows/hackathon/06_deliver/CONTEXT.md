# Stage 06 — Deliver (Gate E: Completion, Evidence & Walk Test)

- **Owner:** `hackathon-orchestrator` (synthesis & final acceptance `ready_for_review -> accepted`) + `independent-validator` (final Walk Test & freshness audit).
- **Upstream Contract:** [../CONTEXT.md](../CONTEXT.md) | **Policy:** [core/verification-gates.md](../../../core/verification-gates.md) (`## Gate E: Completion and evidence requirements`).

## Inputs (`read_set`)
- `<PROJECT>/.icm/run/<run-id>/01_intake/mission-brief.md`
- `<PROJECT>/.icm/run/<run-id>/02_plan/rubric-matrix.md`
- `<PROJECT>/.icm/run/<run-id>/05_integrate_stabilize/integration-evidence.md` and `demo-rehearsal-log.md`
- Target repository `README.md`, `.env.example`, and submission artifacts.

## Process
1. Prepare competition deliverables: working repository, reproducible `README.md`, `.env.example` with non-functional placeholders (zero secrets), architecture/data-flow summary, AI/external-service disclosures, and `06_deliver/demo-script-and-fallback.md`.
2. Invoke `independent-validator` (`READ`-only, fresh context) for final **Gate E Walk Test**: verify `README.md` setup clarity, absence of secrets/PII, 6-field evidence completeness, `freshness_anchor` match against final state, and rubric coverage.
3. Produce `06_deliver/submission-checklist.md` and `06_deliver/completion-report.md` distinguishing verified (`executed-real`), simulated (`simulated-mocked`), and unexecuted checks, plus known defects and residual risks.
4. Perform `ready_for_review -> accepted` only as `hackathon-orchestrator` after all gates pass.
5. Request explicit human approval before any `EXTERNAL` or `DESTRUCTIVE` action (`git commit`, `git push`, deployment, or competition portal submission).

## Outputs (`write_set` inside `<PROJECT>/.icm/run/<run-id>/06_deliver/`)
- `submission-checklist.md`
- `demo-script-and-fallback.md`
- `completion-report.md`

## Checks (Gate E) & Stop Conditions
- **Gate E pass:** all 6 canonical evidence fields complete and anchored to final revision/hashes; zero secrets exposed; zero fabricated metrics; limitations disclosed; Walk Test passed.
- **Stop conditions:** stale `freshness_anchor`, missing required deliverable, exposed credential, or unapproved `EXTERNAL` action.
