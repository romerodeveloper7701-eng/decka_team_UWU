---
name: ai-regression-testing
description: Regression testing strategies for AI-assisted development. Sandbox-mode API testing without database dependencies, automated bug-check workflows, and patterns to catch AI blind spots where the same model writes and reviews code. Use when adding regression coverage to AI-assisted code, or when the same model both wrote and reviewed a change.
metadata:
  origin: ECC
---

# AI Regression Testing

Testing patterns specifically designed for AI-assisted development, where the same model writes code and reviews it — creating systematic blind spots that only automated tests can catch.

## When to Activate

- An AI agent has modified API routes, backend logic, or multi-path state handling
- A bug was found and fixed — need an automated regression test to prevent re-introduction
- The project has a sandbox/mock mode that can be leveraged for DB-free testing
- Performing post-change verification or regression checks (per `core/verification-gates.md`)
- Multiple code paths exist (sandbox vs. production, feature flags, fallback paths, etc.)

## The Core Problem

When an AI writes code and then reviews its own work, it carries the same assumptions into both steps. This creates a predictable failure pattern:

```text
AI writes fix -> AI reviews fix -> AI says "looks correct" -> Bug still exists
```

Under `core/verification-gates.md`, author self-review never satisfies Gate D for `T2+` or security-triggered changes; automated regression tests and independent review in a fresh context are both required.

**Real-world failure pattern** (observed in multi-path APIs):

```text
Fix 1: Added notification_settings to API response
  -> Forgot to add it to the query projection
  -> Self-review missed it (same blind spot)

Fix 2: Added it to query projection
  -> Build/type check error (column not in generated types)
  -> Missed during earlier review

Fix 3: Fixed production path
  -> Forgot sandbox/mock path
  -> Self-review missed it again

Fix 4: Automated regression test caught the mismatch on first run
```

The pattern: **sandbox/production path inconsistency** is one of the most frequent AI-introduced regressions.

## Sandbox-Mode API Testing (Framework-Agnostic)

Use whatever test runner, language, and build/type tools the target project already uses (do not impose Vitest, Next.js, Jest, or pytest unless the project already adopts them).

If the project provides a sandbox or mock mode:

1. **Isolate test setup:** force sandbox/mock flags in the test harness setup using clearly non-functional placeholder values only (never real credentials or production URLs).
2. **Drive the real handler/route contract:** invoke the application's actual route handler or HTTP test client rather than re-implementing logic inside the test.
3. **Assert response contracts, not internal mocks:** define the required output fields and types explicitly and assert every field exists in both sandbox and production code paths.

### Contract Assertion Pattern (Illustrative Pseudocode)

```typescript
// Adapt to the project's existing test runner and handler signature.
// Define the contract — what fields MUST be present in the response:
const REQUIRED_PROFILE_FIELDS = [
  "id",
  "email",
  "full_name",
  "phone",
  "role",
  "created_at",
  "avatar_url",
  "notification_settings", // Added after regression BUG-R1 found it missing
];

// Test 1: Assert all required fields exist and notification_settings is not undefined
//   assert(response.status === 200)
//   for (const field of REQUIRED_PROFILE_FIELDS) assert(field in response.data)
//   assert(response.data.notification_settings === null || typeof response.data.notification_settings === "object")

// Test 2 (Sandbox/Production Parity):
//   Run the equivalent request with sandbox mode enabled and compare the response schema
//   against the production/fixture path (including nested item fields like "partner_name").
```

## Integrating Regression Checks into the Project Verification Workflow

Run the project's **actual** existing test suite and build/typecheck commands first, recording command, exit code, and output before trusting any code review:

```text
Post-change verification requested
  |
  +- Step 1: Run project test suite (e.g., pytest / npm test / cargo test / go test)
  |   +- FAIL (exit_code != 0) -> Report regression/failure mechanically
  |   +- PASS (exit_code == 0) -> Continue
  |
  +- Step 2: Run project build / static typecheck (if applicable)
  |   +- FAIL (exit_code != 0) -> Report build/type error mechanically
  |   +- PASS (exit_code == 0) -> Continue
  |
  +- Step 3: Independent review in fresh context (checking known AI blind spots)
  |   1. Sandbox / production path consistency
  |   2. API response shape matches consumer expectations
  |   3. Query projection completeness (explicit columns, no missing fields)
  |   4. Error handling with state cleanup / rollback
  |   5. Optimistic update race conditions
  |
  +- Step 4: Add regression test for each fixed bug + record Gate E evidence
```

## Common AI Regression Patterns

### Pattern 1: Sandbox/Production Path Mismatch

**Frequency**: Most common (observed in 3 out of 4 regressions)

```typescript
// FAIL: AI adds field to production path only
if (isSandboxMode()) {
  return { data: { id, email, name } };  // Missing new field
}
// Production path
return { data: { id, email, name, notification_settings } };

// PASS: Both paths must return the same shape
if (isSandboxMode()) {
  return { data: { id, email, name, notification_settings: null } };
}
return { data: { id, email, name, notification_settings } };
```

**Test to catch it**:

```typescript
it("sandbox and production return same fields", async () => {
  // In test env, sandbox mode is forced ON
  const res = await GET(createTestRequest("/api/user/profile"));
  const { json } = await parseResponse(res);

  for (const field of REQUIRED_FIELDS) {
    expect(json.data).toHaveProperty(field);
  }
});
```

### Pattern 2: Query Projection Omission (Explicit Columns Only)

**Frequency**: Common when adding new columns/fields to models or responses.

Never use `SELECT *` as a shortcut in production queries — it risks excessive data exposure (OWASP API3). Always use explicit column projections listing strictly the required columns:

```sql
-- FAIL: New column added to API serializer but omitted from query projection
SELECT id, email, name
FROM users
WHERE id = $1;
-- -> notification_settings is missing / undefined

-- PASS: Explicit column projection listing strictly the required columns
SELECT id, email, name, notification_settings
FROM users
WHERE id = $1;
```

### Pattern 3: Error State Leakage

**Frequency**: Moderate — when adding error handling to existing components

```typescript
// FAIL: Error state set but old data not cleared
catch (err) {
  setError("Failed to load");
  // reservations still shows data from previous tab!
}

// PASS: Clear related state on error
catch (err) {
  setReservations([]);  // Clear stale data
  setError("Failed to load");
}
```

### Pattern 4: Optimistic Update Without Proper Rollback

```typescript
// FAIL: No rollback on failure
const handleRemove = async (id: string) => {
  setItems(prev => prev.filter(i => i.id !== id));
  await fetch(`/api/items/${id}`, { method: "DELETE" });
  // If API fails, item is gone from UI but still in DB
};

// PASS: Capture previous state and rollback on failure
const handleRemove = async (id: string) => {
  const prevItems = [...items];
  setItems(prev => prev.filter(i => i.id !== id));
  try {
    const res = await fetch(`/api/items/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch {
    setItems(prevItems);  // Rollback
    setError("Delete failed; state restored.");
  }
};
```

## Verification & Evidence Contract (`core/verification-gates.md`)

For every regression check executed (or planned), record all **six canonical fields**:

- `command`: exact command executed (with sensitive values redacted), or planned command if unexecuted.
- `result`: concise factual summary of observed output.
- `exit_code`: exact numeric exit code (`0` on pass, non-zero on failure, or `null` if unexecuted).
- `covered_scope`: files, routes, invariants, and code paths (e.g., sandbox vs. production) exercised.
- `classification`: `executed-real` (real environment after last edit) | `simulated-mocked` (sandbox mode, mocks, or synthetic fixtures — state what was simulated) | `unexecuted` (with factual reason).
- `freshness_anchor`: UTC/ISO-8601 `timestamp` plus `git_rev` (and `diff_digest` or SHA-256 `file_hashes` when uncommitted changes exist) matching the state after the last edit.

Never report `simulated-mocked` sandbox checks as full `executed-real` production verification, and never mark conceptual designs as executed.

## Strategy: Prioritize Confirmed Bugs & AI Blind Spots

```text
Bug found in /api/user/profile     -> Add regression test for profile contract (BUG-R1)
Bug found in /api/user/messages    -> Add regression test for sandbox/prod parity (BUG-R2)
Bug found in /api/user/favorites   -> Add regression test for rollback/error state (BUG-R3)
```

1. AI models tend to repeat the same category of blind-spot mistakes across multi-path logic.
2. Focus regression tests on confirmed bugs and high-risk blind spots alongside — not as a replacement for — the project's ordinary unit, integration, and TDD coverage.
3. Keep regression tests fast and deterministic; name each test after the defect or invariant it guards (e.g., `BUG-R1 regression`).

## Quick Reference

| AI Regression Pattern | Test Strategy | Priority |
|---|---|---|
| Sandbox/production mismatch | Assert same response contract across both paths (`simulated-mocked` + `executed-real` where available) | High |
| Query projection omission | Assert all required fields with explicit columns (avoid `SELECT *`) | High |
| Error state leakage | Assert state cleanup on error | Medium |
| Missing rollback | Assert state restored on API failure | Medium |
| Type cast masking null | Assert field is defined and typed properly | Medium |

## DO / DON'T

**DO:**
- Use the target project's existing test framework and build commands.
- Write a deterministic regression test for every bug fixed.
- Test response contracts and parity across sandbox and production paths.
- Record `command`, `result`, `exit_code`, `covered_scope`, `classification`, and `freshness_anchor`.
- Obtain independent review in a fresh context for `T2+` or security-triggered changes (`core/verification-gates.md`).

**DON'T:**
- Assume Vitest, Next.js, Jest, pytest, or `.claude/` commands exist when the project does not use them.
- Use `SELECT *` in production queries to work around missing columns.
- Trust author self-review as a substitute for automated tests or Gate D review.
- Skip sandbox path testing or conflate `simulated-mocked` evidence with `executed-real` verification.
