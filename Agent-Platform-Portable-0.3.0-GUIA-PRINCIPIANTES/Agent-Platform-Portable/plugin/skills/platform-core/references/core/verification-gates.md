# Verification Gates

## Policy status and normative conventions
- `MUST` and `MUST NOT` denote mandatory operational requirements.
- `SHOULD`, `SHOULD NOT`, and `MAY` denote recommendations, discouragements, and permitted options.
- **Non-enforcement disclaimer:** This document defines operational verification policy, not a technical control automatically enforced by the runtime. Compliance requires actual execution and inspection of evidence; citing a gate is never proof that it passed.
- **Authority and cross-references:** This document is **authoritative** for Gates `A`–`E`, mandatory independent and security review triggers, review integrity, severity authority and blocking rules, evidence record format and freshness anchors, check classification, post-integration verification, and explicit human acceptance. See `core/security-boundaries.md` (authoritative for action classification, approval provenance, role permissions, and protected assets), `core/task-contracts.md` (single canonical source for contract schema, fail-closed defaults/invariants, templates, and task lifecycle), and `core/orchestration-policy.md` (authoritative for task tiers, execution phases, delegation routing, workspace modes, and sequential integration workflow).

## Gate A: Scope
Before substantial work begins, the `orchestrator` `MUST` confirm:
- Objective, tier (`T0`–`T3`), and applicable profile.
- Assigned `workspace`, `read_set`, `write_set`, and `excluded_paths`; all filesystem paths and path-bearing resources, including actual `EXECUTE` targets, are safely resolved before scope checks, nested mountpoint/bind-mount traversal beneath the assigned workspace root is rejected, and existing targets are classified through a non-data-accessing descriptor-bound metadata handle before content opens; the final content/execute handle is then checked for matching type and identity. `S_IFREG` is the only generic content-I/O and generic execution target type; `S_IFDIR` is limited to authorized traversal/listing and separately bounded exact namespace actions; `S_IFLNK` entry metadata (`readlink`), entry mutation, creation, rename/unlink, and target-following are distinct operations with no-follow entry identity and separate target authorization. FIFO, sockets, block/character devices, and unknown types may be classified only through non-data-accessing metadata handles to identify and reject them; generic operational interaction is prohibited. Regular-file and directory creation require an exact bounded action, destination in `write_set` and outside exclusions, pinned parent, exclusive no-replace creation, and post-creation expected-type/identity verification. Non-directory hard-link aliases and symlink-entry operations are checked separately as required by `core/security-boundaries.md`.
- Confirm the safely resolved `write_set` and `excluded_paths` are disjoint by path scope (including ancestor/descendant overlap) and by existing filesystem-object identity and object-type rules; verify hard-link aliases, safe symlink resolution, and the no-nested-mountpoint boundary. Confidentiality-protected exclusions take precedence over broader `read_set` entries.
- Constraints, protected assets, and required `approval_scope` per `core/security-boundaries.md`.

## Gate B: Plan
For `T2` and `T3` tasks (including any task up-tiered to `T2+` because it activates a security trigger), the plan `MUST` define before implementation:
- Measurable `acceptance_criteria`.
- Exclusive canonical file/object ownership (`write_set`), a safely resolved `excluded_paths` write-deny list with no path-scope or existing object-identity overlap, verified non-directory hard-link handling, a declared object-type allowlist, explicit separation of symlink-target versus symlink-entry operations, denial of generic FIFO/socket/device/unknown-object interaction beyond metadata-only classification solely to reject, explicit no-follow `readlink` and symlink-entry metadata-mutation actions, separate authorization for following a symlink target, explicit regular-file/directory/symlink creation actions with pinned parents, exclusive no-replace semantics and post-creation type/identity verification, and single-owner assignments for path-valued or otherwise shared `shared_resources`.
- `dependencies` and frozen `interface_contract` where parallel or multi-task work exists.
- Identified risks and an executable `verification_plan`.
- Waiving a pre-implementation user approval pause for a clearly bounded task (per `core/orchestration-policy.md`) `MUST NOT` waive Gate B planning artifacts or any downstream mandatory gate.

## Gate C: Implementation
During implementation:
- Each task `MUST` be tracked independently via its contract in `core/task-contracts.md`.
- Unreviewed parallel changes `MUST NOT` be integrated or accepted.
- Blockers, failing checks, and scope deviations `MUST` be reported immediately and `MUST NOT` be hidden or silently worked around.
- Changes `MUST` remain strictly inside the currently contracted `write_set` and outside every safely resolved `excluded_paths` scope. No agent `MAY` write outside the current `write_set` or to an excluded path; confidentiality-protected exclusions also deny reads and take precedence over broader `read_set` entries. Path-scope `write_set` / `excluded_paths` sets `MUST` be disjoint by equality and ancestor/descendant overlap, and existing targets `MUST` pass descriptor-bound object-type and object-identity checks for all comparable objects; non-directory hard-link aliases require complete trusted enumeration or fail closed. Generic content READ/WRITE and generic EXECUTE targets are limited to descriptor-verified `S_IFREG`; directories are for authorized traversal/listing and separately bounded exact namespace actions only; `S_IFLNK` supports only separately bounded no-follow entry operations (including `readlink` metadata, entry metadata mutation, rename/unlink) or separately authorized target-following. FIFO, sockets, block/character devices and unknown types may be classified only through non-data-accessing metadata handles to identify/reject them and are denied generic operational interaction. Regular-file/directory creation requires explicit bounded actions, canonical writable destinations outside exclusions, pinned parents, exclusive no-replace creation, and post-creation expected-type/identity verification. Symlink creation and link-entry metadata mutation require separate exact actions, no-follow entry identity and race-safe parent binding. Rename requires both source and destination entries in `write_set`; unlink/rmdir and replacement of an existing destination are `DESTRUCTIVE` and require direct human approval. Every actual read/write/execute or namespace operation MUST remain bound to the verified handle or pinned parent/entry whose path, type, identity, exclusions, mount boundary and link metadata were checked; metadata-only special-object classification is permitted solely to reject and MUST NOT become interaction; unsafe symlink paths, nested mount/bind crossings, unauthorized object-type operations, ambiguous type, and identity/namespace races MUST fail closed. A human approval recorded in `approval_scope` MUST NOT automatically expand `write_set` or override `excluded_paths`; any scope change follows the formal amendment and revalidation procedure in `core/task-contracts.md`.

## Gate D: Independent review

### When independent review is mandatory
Independent review `MUST` be performed for:
1. All `T2` and `T3` tasks (`T2+`).
2. **Any change that activates a security trigger below.** Per `core/orchestration-policy.md`, any planned or discovered security-sensitive change `MUST` be classified (or up-tiered mid-task) as at least `T2`; as a defense-in-depth safeguard, Gate D independent security review remains mandatory whenever a security trigger is activated even if a task initially started as `T0` or `T1`.
3. Any direct source-code, configuration, or governed repository implementation authored by the `orchestrator` on a `T2+` or security-triggered task.

Routine non-secret reads (including reading integrity-protected governance documents, manifests, or CI definitions) and bounded read-only verification checks do not activate modification security triggers and do not automatically elevate a `T0`/`T1` task to `T2+`.

### Security triggers
A change activates mandatory security review (`security-analyst` or designated independent security reviewer) whenever it touches or affects:
- Any confidentiality-protected asset defined in `core/security-boundaries.md` (accessing, handling, or modifying secrets, tokens, credentials, private keys, certificates, or sensitive PII stores).
- Any modification (`WRITE`) to an integrity-protected asset defined in `core/security-boundaries.md`: `.git/hooks/*`, `.git/config`, CI/CD workflows and pipelines, dependency and supply-chain manifests/lockfiles (`package.json`, `pyproject.toml`, lockfiles, etc.), or platform governance files (`core/*.md`, agent definitions, profile specifications, and security/orchestration policies). Routine in-scope `READ` of these integrity-protected assets does not by itself activate a security trigger.
- Authentication, authorization, sessions, or access controls.
- Untrusted input handling, file path resolution, symlinks, deserialization, or database queries.
- Public APIs, external calls, network boundaries, or webhooks.
- Cryptography, OS/file permissions, cloud IAM, or infrastructure configuration.
- LLM prompts, agent tools, MCP servers/configs, or cross-agent communication.

### Review integrity rules
- **Distinct author and reviewer:** Whenever independent review is mandatory, the author (`implementer`, or `orchestrator` if it directly authored the change) and the `reviewer` `MUST` be different. An author `MUST NOT` self-review or self-approve its own work as independently reviewed.
- **Read-only reviewer defaults:** Reviewers `MUST` operate with `READ` access by default (`write_set: []`, no pre-authorized `WRITE` or `EXECUTE`, per `core/security-boundaries.md` and `core/task-contracts.md`) and `MUST NOT` silently rewrite the implementer's code.
- **Direct artifact inspection:** The reviewer `MUST` inspect the **actual changes**—real diffs, modified files, and actual command/test outputs—and `MUST NOT` rely solely on the implementer's summary or self-report.
- **Fresh reviewer context (mandatory requirement):** A fresh, independent reviewer context is **mandatory** for all `T2+` tasks and all tasks that activate a security trigger. A *fresh reviewer context* is defined as a separate reviewer session or invocation that does **not** inherit the author's conversation history or implementation rationale. The reviewer `MUST` receive only the current task contract, necessary operational context, actual artifacts/diffs, `acceptance_criteria`, and pertinent verification evidence required to perform an independent evaluation. A different agent name, a different role label, or a new prompt message alone does **not** demonstrate context independence.
- **Runtime dependency and fail-closed enforcement:** The runtime's ability to provide reviewer context isolation is a technical dependency, **not** a condition that weakens or makes the requirement optional. If a distinct reviewer and a demonstrably fresh reviewer context cannot be obtained or verified in the current runtime, the `orchestrator` `MUST` fail closed: keep or transition the task to `status: blocked`, prohibit author self-review as a substitute, `MUST NOT` declare Gate D `PASS`, and escalate to the authorized human principal under `## Explicit human acceptance`.
- **No disguised Gate D pass on explicit human exception:** If the authorized human principal explicitly accepts the residual risk of proceeding without a distinct reviewer or fresh reviewer context, that decision `MUST` be recorded as an explicit human risk-acceptance exception (documenting the exact exception, the responsible human approver, and the residual risk) and `MUST NOT` be presented or reported as if an independent Gate D review had occurred or passed.
- The reviewer reports findings; the `implementer` owns remediation.

### Severity blocking rules and reclassification authority
- **Unified blocking scope:** Any open finding rated **`Critical`** or **`High`** (whether security, correctness, reliability, or data-integrity) `MUST` block task acceptance (`ready_for_review -> accepted` is prohibited in `core/task-contracts.md`).
- **Prohibition on unilateral downgrade:** An `implementer` or `orchestrator` `MUST NOT` unilaterally downgrade, dismiss, or silently close a `Critical` or `High` finding.
- **Authorized reclassification:** Only the independent reviewer who raised the finding (or an independent security reviewer with equivalent authority, such as `security-analyst`) OR the authorized human principal `MAY` reclassify a `Critical` or `High` finding's severity. Any reclassification `MUST` be backed by concrete technical evidence addressing root cause, exploitability, and impact, and `MUST` record the original severity, revised severity, reclassifier identity, and technical justification in the review/completion record.
- **Disagreement escalation path:** If the `implementer` or `orchestrator` disagrees with a `Critical` or `High` rating, they `MAY` submit a documented technical rebuttal with supporting evidence to the independent reviewer for reconsideration. If disagreement remains unresolved, the task `MUST` remain blocked (`blocked` or `changes_requested`) and escalate to the authorized human principal for decision.
- **Closure requirements and human risk-acceptance authority:** `Critical` and `High` findings `MUST NOT` be closed without either:
  1. Verified remediation confirmed by re-review and fresh state-anchored post-edit evidence, or
  2. Authorized severity reclassification recorded transparently as above, or
  3. Explicit escalation to and risk acceptance by the authorized human principal under `## Explicit human acceptance`. Only the authorized human principal `MAY` accept residual risk for an unresolved `Critical` or `High` finding; human risk acceptance `MUST` be logged as an explicit acceptance/waiver and `MUST NOT` be disguised as a severity downgrade to silently bypass acceptance blockers.
- `Medium` and `Low` findings `SHOULD` be fixed before acceptance or explicitly documented as known residual risks with mitigation/follow-up.

### Re-verification and evidence freshness
- Any modification made after a test, check, or review invalidates prior verification for the affected scope.
- After fixing review findings, mandatory **re-verification** `MUST` be executed (re-running affected checks and re-inspecting the updated diff).
- A timestamp alone is **not** sufficient proof that verification evidence corresponds to the final changes.
- All verification evidence used to accept a task `MUST` carry an auditable `freshness_anchor` (UTC/ISO-8601 `timestamp` plus a verifiable state reference: Git revision/commit hash `git_rev` and, when uncommitted changes exist or outside Git, a working-tree `diff_digest` or SHA-256 `file_hashes` of modified files in scope) matching the final inspected state after the **last modification** within the reviewed scope.

## Gate E: Completion and evidence requirements

### Evidence record format
For every verification check or test reported in `evidence` (see `core/task-contracts.md`), the report `MUST` record all six canonical fields:
1. **`command`:** exact command executed (redacting any sensitive values), or planned command if unexecuted.
2. **`result`:** observed result / output (concise factual summary or relevant excerpt).
3. **`exit_code`:** exact numeric exit code (or `null` for unexecuted checks).
4. **`covered_scope`:** files, modules, invariants, or integration boundary actually exercised.
5. **`classification`:** `executed-real`, `simulated-mocked`, or `unexecuted` (with factual reason) per `### Classification of checks`.
6. **`freshness_anchor`:** UTC/ISO-8601 `timestamp` plus verifiable state reference (`git_rev` commit/HEAD SHA and, when uncommitted changes exist or outside Git, `diff_digest` or SHA-256 `file_hashes` of modified files in scope).

### Classification of checks
Every verification report `MUST` explicitly distinguish between:
- **`executed-real` (executed real checks):** commands/tests actually run against the real implementation after the last edit.
- **`simulated-mocked` (simulated or mocked checks):** checks relying on mocks, stubs, dry-runs, or synthetic fixtures (stating what was simulated and what was not exercised).
- **`unexecuted` (unexecuted checks):** planned or expected checks that were not run, with an explicit factual reason (for example, missing runtime tool, sandbox restriction, or absent external environment).

### Post-integration verification
Whenever outputs from parallel tasks or multiple isolated workspaces are integrated:
- The `orchestrator` `MUST` integrate them sequentially (per `core/orchestration-policy.md`) and run **post-integration verification** against the combined integrated state before transitioning any integrated task to `accepted`.
- Post-integration verification `MUST` re-run affected integration/regression checks, verify cross-task `interface_contract` boundaries, and inspect the final combined diff and repository status, recording fresh `evidence` anchored to the final integrated revision/hashes.
- Pre-integration per-worker evidence alone is **not** sufficient to accept integrated parallel work.

### Completion checklist
Only the `orchestrator` `MAY` perform final task acceptance (`ready_for_review -> accepted`); an `implementer` `MUST NOT` accept its own task at any tier (including `T1`). Before transitioning a task to `accepted`, the `orchestrator` `MUST` verify:
- All required gates (`A`–`E`) for the task tier and security triggers are satisfied with fresh, state-anchored post-last-edit evidence (and post-integration verification evidence whenever parallel work was integrated).
- Final diff and repository status (`git status` / scoped diff) were inspected using safely resolved paths and verified handles/entries; every changed entry is inside the currently contracted (and, if amended, formally revalidated) `write_set`, no entry/object intersects path-based or identity-based `excluded_paths`, all existing and newly created targets were classified by verified object type, only descriptor-verified regular files were used for generic content I/O or execution, directories were used only for authorized traversal/listing and exact bounded namespace operations, special objects were metadata-classified solely to reject and never operationally accessed by generic agents, regular-file/directory/symlink creations had exact authorization and post-creation expected-type/identity verification, non-directory hard-link counts/aliases were verified or rejected fail-closed, symlink target-following and no-follow entry operations (readlink, link metadata mutation, rename, unlink) were separately authorized and checked, both rename paths were authorized, unlink/rmdir/replacement approvals were verified, no nested mountpoint/bind-mount crossing occurred beneath the workspace root, and no unsafe symlink, namespace-entry, or identity race occurred; there are zero unauthorized writes outside `write_set`, and results match the `freshness_anchor` in `evidence`.
- No open blocking (`Critical`/`High`) findings remain (unless explicit human acceptance is recorded below).
- Known defects, residual risks, assumptions, and limitations are explicitly reported.
- Reproduction or verification steps are provided when applicable.

## Prohibition of silent gate exceptions
- Silent exceptions to verification gates are strictly prohibited (`MUST NOT`).
- No agent (`orchestrator`, `implementer`, or `reviewer`) may self-grant a gate waiver, omit a required review, or suppress a failed check.
- Any proposed exception `MUST` be logged explicitly (which gate, exact reason, scope, and compensating risk notes) and `MUST` receive direct human approval at a human-interactive point before proceeding.

## Explicit human acceptance
Direct approval/acceptance from the authorized human principal at a human-interactive point (subject to the approval-binding, provenance, and anti-confused-deputy rules in `core/security-boundaries.md`; an `approval_scope` object or delegated contract alone is never proof of human approval) is mandatory in all of the following cases:
- **Residual risk acceptance or unresolved severity dispute:** accepting a task with any unresolved `Critical` or `High` finding, or resolving a contested `Critical`/`High` severity dispute (agents `MUST NOT` self-approve risk acceptance for `Critical` or `High` findings).
- **Unavailable independent review or fresh context:** proceeding when mandatory independent review by a distinct reviewer or a demonstrably fresh reviewer context cannot be obtained or verified in the current runtime. Such explicit human risk acceptance `MUST` record the exact exception, the responsible human approver, and the residual risk, and `MUST NOT` be presented as a Gate D `PASS` or as if independent review had occurred.
- **Environmental inability to verify:** proceeding when a required verification check cannot be executed in the current environment.
- **Bounded gate exception:** any requested deviation from a mandatory gate in this document.
- **Human-approval-required actions:** any `EXTERNAL` or `DESTRUCTIVE` action, confidentiality-protected secret access, privileged/untrusted execution, or integrity-protected asset modification defined in `core/security-boundaries.md` (approval to modify a protected asset or authorize a scope change never silently expands `write_set` or bypasses mandatory contract amendment and revalidation per `core/task-contracts.md`).
