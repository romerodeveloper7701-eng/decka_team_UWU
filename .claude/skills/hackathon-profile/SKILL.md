---
name: hackathon-profile
description: >-
  Competition operating profile for time-boxed product development,
  rubric alignment, MVP planning, integration, testing and demo delivery.
  Use with the hackathon-orchestrator.
---

# Hackathon Profile

## Mission
Deliver a working, demonstrable and rules-compliant solution.

## Priorities
1. Challenge and rubric alignment.
2. Working end-to-end MVP.
3. Reliability and integration.
4. Security and privacy.
5. Demonstration and complete submission.

## Team
- `hackathon-orchestrator`: mission lead, explicit Stage `02_plan` planning, coordination, sequential integration, and acceptance.
- `software-engineer`: vertical-slice implementation and tests.
- `independent-validator`: read-only Gate D/E validation (acceptance criteria, `write_set`, freshness, Walk Test).
- `security-analyst`: Gate D security and privacy review when triggers apply.
- `technical-teacher-v2`: optional independent support for unfamiliar concepts.

Do not create new permanent agents unless a recurring capability gap is proven.

## ICM Workflow
Follow `workflows/hackathon/CONTEXT.md` (stages `01_intake` through `06_deliver`) and initialize runtime artifacts strictly outside `agent-platform` inside `<PROJECT>/.icm/run/<run-id>/`.

## Before implementation
Establish:
- Exact challenge and judging criteria.
- Competition rules and AI-assistance restrictions.
- Target user and measurable problem.
- Team, technologies, hardware, budget and available time.
- Submission and demonstration requirements.

## Execution
- Define the smallest valuable MVP.
- Divide work into independently verifiable slices.
- Establish API, data and component interfaces before parallel work.
- Assign exclusive file ownership.
- Integrate continuously.
- Reserve time for stabilization and demo rehearsal.
- Freeze features before submission according to the real deadline.

## Delegation
Use a small team. Begin with one specialist and add workers only when
independent work justifies the coordination cost.
Use Native Swarm only for genuinely parallel work when its quota cost is
acceptable.

## Completion
The main user journey must work.
Tests must have actual evidence.
The demo must be rehearsed.
The README and submission must be complete.
Disclose limitations, dependencies and known defects.
Never invent performance or accuracy metrics.

## Exclusions
Competition pressure never authorizes rule violations, unauthorized access,
secret exposure or bypassing security controls.
