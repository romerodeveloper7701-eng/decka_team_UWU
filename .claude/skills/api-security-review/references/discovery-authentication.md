# Discovery and Authentication

### Phase 1: Discovery & Reconnaissance

#### 1.1 API Surface Enumeration

**With OpenAPI Spec:**
```bash
# Parse and analyze OpenAPI spec
# Look for:
- Total endpoints and HTTP methods
- Authentication requirements per endpoint
- Request/response schemas
- Rate limiting documentation
- Deprecated endpoints
```

**Without OpenAPI Spec (Code Analysis):**
- Scan route definitions in framework-specific patterns:
  - Express: `app.get()`, `router.post()`
  - Django: `path()`, `url()`
  - Rails: `resources`, `get/post/put/delete`
  - Spring: `@GetMapping`, `@RequestMapping`
  - FastAPI: `@app.get()`, decorator-based routes

**Key Questions:**
- How many endpoints exist?
- Which require authentication vs. public?
- What data types are exchanged?
- Are there file upload endpoints?
- Are there admin/debug endpoints?

#### 1.2 Authentication Mechanism Identification

Document all auth mechanisms in use:

| Mechanism | Indicators | Security Considerations |
|-----------|-----------|------------------------|
| **JWT** | `Authorization: Bearer eyJ...` | Algorithm, signing key strength, expiration |
| **OAuth 2.0** | `/oauth/authorize`, `/oauth/token` | Flow type, PKCE, state parameter, redirect URI |
| **API Keys** | `X-API-Key`, `api_key` query param | Key rotation, transmission security, scope |
| **Session Cookies** | `Set-Cookie: sessionid=...` | HttpOnly, Secure, SameSite, expiration |
| **mTLS** | Client certificate requirements | Certificate validation, revocation |
| **Basic Auth** | `Authorization: Basic base64` | HTTPS enforcement, credential storage |

### Phase 2: Authentication Security Assessment

#### 2.1 JWT Security Testing

**Common JWT Vulnerabilities:**

1. **Algorithm Confusion (CVE-2015-9235)**
   ```
   Attack: Change algorithm from RS256 to none or HS256
   Header: {"alg":"none","typ":"JWT"}
   Result: Token accepted without verification
   ```

2. **Weak Signing Keys**
   ```bash
   # Test for weak secrets if using HS256
   # Use jwt_tool or hashcat for brute force
   jwt_tool.py token_here -C -d /usr/share/wordlists/rockyou.txt
   ```

3. **Missing Expiration**
   ```
   Check: Does payload contain "exp" claim?
   Risk: Tokens valid forever if stolen
   ```

4. **Token Storage Issues**
   ```javascript
   // Insecure: localStorage (XSS accessible)
   localStorage.setItem('jwt', token);
   
   // More secure: httpOnly cookie
   document.cookie = "jwt=" + token + "; HttpOnly; Secure; SameSite=Strict";
   ```

**Testing Checklist:**
- [ ] Test algorithm confusion (change alg to "none")
- [ ] Attempt key confusion attacks (RS256 → HS256)
- [ ] Check for missing expiration (exp claim)
- [ ] Verify signature validation cannot be bypassed
- [ ] Test token revocation mechanisms
- [ ] Check for sensitive data in JWT payload

#### 2.2 OAuth 2.0 Security Testing

**Critical Checks:**

1. **Authorization Code Flow**
   ```
   Required: PKCE (Proof Key for Code Exchange)
   Check: code_challenge and code_verifier parameters
   Risk: Without PKCE, auth codes can be stolen and used
   ```

2. **State Parameter**
   ```
   Required: Random state parameter to prevent CSRF
   Check: Is state validated on callback?
   Attack: Omit state → CSRF login attack
   ```

3. **Redirect URI Validation**
   ```
   Check: Is redirect_uri strictly validated?
   Attack: redirect_uri=https://attacker.com/callback
   Risk: Authorization code/token sent to attacker
   ```

4. **Scope Validation**
   ```
   Check: Can user modify requested scopes?
   Attack: Change scope=read to scope=admin
   Risk: Privilege escalation via scope manipulation
   ```

**Testing Checklist:**
- [ ] Verify PKCE implementation for public clients
- [ ] Test state parameter CSRF protection
- [ ] Attempt redirect URI manipulation
- [ ] Test scope escalation attacks
- [ ] Check for open redirect vulnerabilities
- [ ] Verify token endpoint authentication

#### 2.3 API Key Security

**Common Issues:**

1. **Key Exposure**
   ```bash
   # Search for hardcoded keys
   grep -r "api_key\|apikey\|api-key" --include="*.js" --include="*.py" --include="*.env"
   
   # Check client-side code
   # API keys in frontend code can be stolen
   ```

2. **Insufficient Scope**
   ```
   Issue: Single key with full access
   Best Practice: Scoped keys (read-only, write, admin)
   ```

3. **Missing Rotation**
   ```
   Check: Can keys be rotated without downtime?
   Risk: Compromised keys valid indefinitely
   ```
