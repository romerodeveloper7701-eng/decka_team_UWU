# Finding Template

Use this structure for all security findings produced by skills. Never include raw secrets, credentials, tokens, private keys, or sensitive PII in `Evidence` or `Remediation` (`core/security-boundaries.md`); redact sensitive values before reporting.

```markdown
### [SEVERITY] Title

- **ID**: NDC-YYYY-NNN (auto-incrementing)
- **Status**: Confirmed | Hypothetical / Unverified
- **CWE**: CWE-XXX (if applicable)
- **CVE**: CVE-YYYY-NNNNN (if applicable)
- **OpenCRE**: [CRE-ID](https://www.opencre.org/cre/CRE-ID) — requirement name (optional external reference; not bundled locally)
- **OWASP Ref**: Top 10 A01, ASVS V4.1.1, MASVS-STORAGE-1, MASWE-0001, MASTG-TEST-0200, LLM01, etc.
- **Location**: file_path:line_number or component name
- **Impact**: What an attacker can achieve (1-2 sentences)
- **Evidence**: Redacted code snippet, command output, or verified reproduction condition
- **Remediation**: Specific fix with non-functional placeholder examples
- **Confidence**: HIGH | MEDIUM | LOW (how certain is this finding)

#### Verification Evidence (`core/verification-gates.md`)
- **command**: `<exact executed command (secrets redacted), or planned command if unexecuted>`
- **result**: `<concise factual observed output>`
- **exit_code**: `<numeric exit code, or null if unexecuted>`
- **covered_scope**: `<files, endpoints, invariants, or boundaries actually exercised>`
- **classification**: `executed-real` | `simulated-mocked` | `unexecuted`
- **freshness_anchor**: `<UTC/ISO-8601 timestamp + git_rev (and diff_digest or SHA-256 file_hashes when uncommitted/outside Git)>`
```

Never mark conceptual analysis or designed checks as `executed-real`.

### Optional External OpenCRE Reference

Local OpenCRE data files are **not** bundled in this repository. OpenCRE (`https://www.opencre.org`) is strictly an optional external reference.

**EXTERNAL ACTION — HUMAN APPROVAL REQUIRED**

A documented URL is never authorization to perform an external network call (`core/security-boundaries.md`). Before making any external query to OpenCRE (e.g., `https://www.opencre.org/rest/v1/standard/CWE/sectionid/{cwe-number}`), the agent MUST:
1. Identify the exact information and endpoint to query.
2. Explain why the external consultation is necessary for the current task.
3. Request explicit human approval at a human-interactive point.
4. Perform no external request before receiving direct human approval.

## Severity Definitions

| Severity | CVSS Range | Criteria |
|----------|-----------|----------|
| CRITICAL | 9.0-10.0 | Remote code execution, full system compromise, mass data breach |
| HIGH | 7.0-8.9 | Privilege escalation, significant data exposure, auth bypass |
| MEDIUM | 4.0-6.9 | Limited data exposure, requires user interaction or specific conditions |
| LOW | 0.1-3.9 | Information disclosure, minor misconfigurations |
| INFORMATIONAL | N/A | Best practice recommendations, defense-in-depth suggestions |

## Confidence Levels

| Level | Meaning |
|-------|---------|
| HIGH | Confirmed via code path analysis, PoC, or tool output |
| MEDIUM | Strong indicators but not fully confirmed — needs manual verification |
| LOW | Heuristic match or pattern-based — may be false positive |
