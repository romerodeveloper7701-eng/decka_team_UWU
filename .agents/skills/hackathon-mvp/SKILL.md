---
name: hackathon-mvp
description: >-
  Converts a hackathon challenge, rubric or product specification into
  a feasible working MVP and submission plan. Use when building for a
  competition, time-boxed prototype or demo-oriented challenge.
---

# Hackathon MVP

## Objective
Deliver a working, demonstrable and rules-compliant solution.
Optimize for problem fit, rubric coverage, reliability and clear evidence,
not code volume or agent count.

Follow the 6-stage ICM pipeline in `workflows/hackathon/CONTEXT.md` (`01_intake` through `06_deliver`) and store run artifacts strictly outside `agent-platform` in `<PROJECT>/.icm/run/<run-id>/`.

## 1. Mission intake (Stage `01_intake` — Gate A)
Capture:
- Exact challenge statement and target user.
- Competition rules and eligibility requirements.
- Judging rubric and score weights, if published.
- Team members, available skills and working hours.
- Start time and submission deadline.
- Permitted languages, AI models, APIs, data and external services.
- Hardware, connectivity, budgets and quotas.
- Required repository, documentation and demo format.
- Rules on pre-existing code and AI assistance.

Do not assume an API, model, dataset, service or dependency is permitted.

## 2. Translate the rubric
For every criterion, record:
- What judges need to see.
- The product behavior that demonstrates it.
- The evidence or demo step proving it.
- Its priority and implementation cost.

Prioritize high-value criteria while preserving a coherent product.

## 3. Define the MVP
Write:
- One-sentence product promise.
- User and problem.
- Core user journey.
- Essential capabilities.
- Explicit non-goals.
- Technical risks and external dependencies.
- Acceptance criteria.

Choose the smallest vertical slice that demonstrates real end-to-end value.
Avoid building all backend layers, then all frontend layers, without a working path.

## 4. Build in slices
For each slice:
1. Define its acceptance criteria.
2. Assign an exclusive owner and bounded scope.
3. Implement the end-to-end behavior.
4. Run relevant tests and inspect output.
5. Integrate and demonstrate it.
6. Update the remaining plan.

Use existing project tools and skills.
Do not assume ECC's GAN harness or commands are installed.
Do not introduce a new dependency without explaining its value and obtaining
authorization when it changes the project or external environment.

## 5. Time control
Plan backward from the real submission deadline.
Reserve explicit time for integration, regression checks, demo rehearsal
and submission. Set a feature-freeze point based on the actual event duration.
After feature freeze, accept only changes necessary to stabilize the deliverable.

## 6. Parallel work
Delegate only separable tasks:
- Backend implementation.
- Frontend implementation.
- Independent research.
- Security review.
- Test or demo preparation.

Agree on interfaces and file ownership first.
Use isolated worktrees for concurrent writers when supported.
Keep the team small. Do not launch Swarm merely because it exists.

## 7. Verification
Test the main user journey in the actual demonstration environment.
Check:
- Correctness and failure cases.
- API and data flow.
- Authentication, authorization and sensitive data where applicable.
- External service availability and fallback behavior.
- Setup from documented instructions.
- Demo stability.

Never fabricate performance, user, accuracy or evaluation metrics.
Label untested claims and known limitations.

## 8. Final submission package
Prepare only what the event requires, typically:
- Working source repository.
- README and reproducible setup instructions.
- `.env.example` without real secrets.
- Architecture and data-flow summary.
- Rubric-to-feature evidence matrix.
- Test and verification results.
- Demo script and fallback plan.
- Short pitch explaining problem, solution and differentiation.
- Required disclosure of AI assistance, data or external services.

## Definition of done
The primary journey works end to end, the demo has been rehearsed,
the submission rules are checked, required files are present,
and unresolved limitations are disclosed.
