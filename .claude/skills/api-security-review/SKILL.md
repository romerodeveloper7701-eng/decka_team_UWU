---
name: api-security-review
description: Audita APIs para detectar fallos de autenticación, autorización, validación y exposición de información.
---

# Play: API Security Review

Comprehensive API security assessment against OWASP API Security Top 10 (2023) with real-world attack scenarios, automated testing integration, and detailed remediation guidance.

## Trigger Conditions

Use this play when:
- Reviewing OpenAPI/Swagger specifications or API documentation
- Auditing REST, GraphQL, gRPC, or SOAP API implementations
- Testing API authentication and authorization mechanisms
- Reviewing API gateway configurations (Kong, nginx, Envoy, AWS API Gateway)
- Conducting pre-deployment security assessments
- Performing API penetration testing or security audits
- A user asks to "test my API for security issues"

## Inputs

- OpenAPI/Swagger specification (YAML/JSON) or API documentation
- API source code (routes, controllers, middleware, authentication logic)
- API gateway and infrastructure configurations
- Authentication implementation details (JWT, OAuth, API keys)
- Environment information (production, staging, development)
- Previous security assessment reports (if available)

## Procedure

Select the assessment phases appropriate to the authorized scope.

1. Discover the API surface and authentication mechanisms.
2. Assess applicable OWASP API Security Top 10 risks.
3. Perform authorized security testing.
4. Review gateway and infrastructure configuration when relevant.
5. Consolidate evidence, findings, severity and remediation.

Read the corresponding detailed procedure before performing each phase:

- [Discovery and authentication](references/discovery-authentication.md)
- [OWASP API1–API5](references/owasp-api-top10-api1-5.md)
- [OWASP API6–API10](references/owasp-api-top10-api6-10.md)
- [Testing and infrastructure](references/testing-infrastructure.md)
- [Reporting format and standards](references/report-format.md)

## Reporting Templates & Evidence

Load the appropriate template on demand before emitting findings or final reports:

- [Finding template](references/templates/finding.md): load when documenting each individual API vulnerability. Must include severity, confidence, `Status` (`Confirmed` vs. `Hypothetical / Unverified`), affected endpoint/location, redacted evidence, remediation, and the six canonical evidence fields from `core/verification-gates.md`.
- [Report template](references/templates/report.md): load when consolidating the complete API security assessment. Must include assessor/reviewer attribution, scope, findings summary, out-of-scope boundaries, confirmed vs. hypothetical separation, and verification evidence.

Rules for all outputs:
- **Redaction:** Never expose real credentials, tokens, API keys, private keys, or sensitive PII in reports (`core/security-boundaries.md`).
- **Evidence:** Record `command`, `result`, `exit_code`, `covered_scope`, `classification` (`executed-real` | `simulated-mocked` | `unexecuted`), and `freshness_anchor` per `core/verification-gates.md`. Never report conceptual review or illustrative examples as `executed-real`.
- **External actions:** Any active scan, external API check, or OpenCRE lookup requires explicit human authorization (`core/security-boundaries.md`).

Never run active scans or test external systems without authorization.
Distinguish verified findings from hypotheses and illustrative examples.
Never expose real credentials or sensitive values in reports.
