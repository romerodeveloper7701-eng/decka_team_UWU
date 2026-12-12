# Security Assessment Report Template

## Report: [Target Name]

**Date**: YYYY-MM-DD
**Assessor / Reviewer**: [Registered agent ID or human reviewer who actually performed the assessment]
**Scope**: [What was assessed — repo, service, architecture, agent config]
**Skills Used**: [List of skills actually consulted/applied]

> Never attribute an assessment to a product, model, or agent that did not actually perform the work. Redact all secrets, credentials, tokens, private keys, and sensitive PII (`core/security-boundaries.md`).

---

## Executive Summary

[2-3 sentences: what was verified, highest-severity confirmed finding, overall risk posture, and key limitations]

## Findings Summary

| # | Status | Severity | Title | CWE | OpenCRE (optional) | OWASP Ref |
|---|--------|----------|-------|-----|--------------------|-----------|
| 1 | Confirmed | CRITICAL | ... | CWE-XXX | ... | ... |
| 2 | Hypothetical / Unverified | HIGH | ... | CWE-XXX | ... | ... |

## Confirmed Findings Detail

[Include full confirmed findings using the local [finding.md](finding.md) template]

## Hypothetical / Unverified Risks

[List theoretical risks requiring further verification separately from confirmed findings]

## Verification Evidence (`core/verification-gates.md`)

| command | result | exit_code | covered_scope | classification | freshness_anchor |
|---------|--------|-----------|---------------|----------------|------------------|
| `<exact command, redacted>` | `<observed output summary>` | `<int or null>` | `<files/boundaries>` | `executed-real` \| `simulated-mocked` \| `unexecuted` | `<UTC ISO-8601 + git_rev / hashes>` |

Never label manual review or conceptual analysis as `executed-real`.

## Out of Scope

[Explicitly list what was NOT tested and any checks classified as `unexecuted`]

## Standards Coverage

OpenCRE mappings are optional external references and are **not** bundled locally. Any external lookup is `EXTERNAL ACTION — HUMAN APPROVAL REQUIRED` (see [finding.md](finding.md)):

| CRE ID | Requirement | CWE | ASVS | WSTG | NIST 800-53 | Findings |
|--------|-------------|-----|------|------|-------------|----------|
| [CRE-ID](https://www.opencre.org/cre/CRE-ID) | ... | CWE-XXX | V#.#.# | WSTG-XXX-## | XX-## | #1, #2 |

## Recommendations

[Prioritized list of next steps, ordered by risk reduction impact]
