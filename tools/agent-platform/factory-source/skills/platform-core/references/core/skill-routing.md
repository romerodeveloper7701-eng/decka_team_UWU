# Skill Routing Catalog

Skills are selected according to the task. This catalog is not an instruction
to load everything at once.

## Cybersecurity
| Skill | Use when |
|---|---|
| agent-security-hardening | Assessing agent trust boundaries, tool output, side effects and execution controls |
| api-security-review | Reviewing API authentication, authorization, validation and data exposure |
| code-review-security | Inspecting application source code for security vulnerabilities |
| mcp-server-review | Reviewing MCP servers, tools, permissions and configuration |
| sca-audit | Assessing dependencies and software supply-chain risks |
| secrets-scan | Searching repositories and project files for exposed secrets |

## Software development
| Skill | Use when |
|---|---|
| ai-regression-testing | Testing regressions in AI-dependent behavior and workflows |
| backend-patterns | Designing or implementing server-side architecture |
| bug-fix-validation | Reproducing and validating a specific bug fix |
| frontend-a11y | Reviewing interface accessibility |
| frontend-patterns | Designing or implementing frontend components and state |
| modern-python | Configuring and maintaining modern Python projects |
| property-based-testing | Testing meaningful invariants over generated input domains |

## External global plugin skills
Superpowers and Google Developer Knowledge remain external Antigravity plugins.
Do not copy them into this platform by default.

Use Superpowers workflows selectively:
- brainstorming: exploring a new design before implementation.
- writing-plans: preparing an approved implementation plan.
- test-driven-development: implementing behavior with tests first.
- systematic-debugging: investigating a specific failure.
- verification-before-completion: checking evidence before reporting completion.
- requesting-code-review / receiving-code-review: independent review.
- executing-plans: carrying out an approved plan.
- dispatching-parallel-agents / subagent-driven-development:
  only when task boundaries and integration contracts are clear.

Google Developer Knowledge is relevant when the task involves documentation
for Google technologies it supports.

## Routing rules
- Read the skill's actual SKILL.md before relying on specialized procedures.
- Combine skills only when their scopes complement one another.
- Never claim a skill or its tools were executed merely because they were selected.
- Prefer one relevant skill over multiple overlapping skills.
