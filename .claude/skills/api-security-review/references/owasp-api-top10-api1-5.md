# OWASP API Security Top 10 (API1–API5)

### Phase 3: OWASP API Top 10 Deep Assessment

#### API1: Broken Object Level Authorization (BOLA/IDOR)

> **Risk**: Attackers access other users' data by manipulating object IDs

**Real-World Impact**:
- **2019**: First American Financial exposed 885 million records via IDOR
- **2020**: Twitter API IDOR allowed viewing protected tweets
- **2021**: Facebook IDOR exposed private posts

**Attack Scenarios:**

1. **Sequential ID Manipulation**
   ```http
   GET /api/users/123/orders
   
   # Try:
   GET /api/users/124/orders  # Access other user's orders
   GET /api/users/1/orders    # Access admin's orders
   ```

2. **UUID Predictability**
   ```
   If using predictable UUIDv1 (timestamp-based):
   Generate nearby UUIDs to find other users
   ```

3. **Batch Endpoint Bypass**
   ```http
   POST /api/orders/bulk
   {
     "order_ids": [1001, 1002, 1003, 1004]  # Can access any IDs?
   }
   ```

4. **Indirect Object References**
   ```http
   GET /api/orders?id=1001
   
   # vs
   
   GET /api/orders?id=1001&user_id=123  # Is user_id validated?
   ```

**Testing Approach:**

1. **Map Object IDs**: Identify all endpoints accepting object IDs
2. **Cross-User Testing**: 
   - Create User A and User B accounts
   - Have User A create resources
   - Attempt to access with User B's credentials
3. **Batch Testing**: Test if batch endpoints filter by ownership
4. **File Access**: Test file download endpoints with different IDs
5. **IDOR Automation**:
   ```bash
   # Use Burp Intruder or custom script
   # Iterate through IDs and check for 200 responses
   for i in {1..1000}; do
     curl -H "Authorization: Bearer $TOKEN" \
          "https://api.example.com/orders/$i" | grep -q "order_id" && echo "Found: $i"
   done
   ```

**Remediation:**
```python
# BAD: No ownership check
def get_order(order_id):
    return Order.objects.get(id=order_id)

# GOOD: Verify ownership
def get_order(order_id, user):
    return Order.objects.get(id=order_id, user=user)
    # Or: Check ownership after retrieval
    order = Order.objects.get(id=order_id)
    if order.user_id != user.id:
        raise PermissionDenied()
    return order
```

#### API2: Broken Authentication

> **Risk**: Weak authentication allows account takeover

**Real-World Impact**:
- **2022**: Uber breach via compromised contractor account
- **2023**: 23andMe breach via credential stuffing

**Attack Scenarios:**

1. **Credential Stuffing**
   ```bash
   # Automated login attempts with breached credentials
   # APIs often lack CAPTCHA or rate limiting
   ```

2. **JWT None Algorithm**
   ```
   Header: {"alg":"none","typ":"JWT"}
   Payload: {"user_id":1,"role":"admin"}
   Signature: (empty)
   
   Result: Server accepts unsigned token
   ```

3. **Weak Password Policy**
   ```
   POST /api/login
   {"username":"admin","password":"123456"}
   
   # Test common passwords
   # Check minimum length requirements
   ```

4. **Session Fixation**
   ```
   Attacker sets session ID
   Victim logs in with attacker's session ID
   Attacker uses same session ID to access account
   ```

**Testing Approach:**

1. **Brute Force Testing**:
   ```bash
   # Test login endpoint rate limiting
   for i in {1..100}; do
     curl -X POST https://api.example.com/login \
          -d "username=admin&password=wrong$i"
   done
   # Check if account locks or IP is blocked
   ```

2. **Token Security**:
   - Decode JWT and analyze claims
   - Test algorithm confusion
   - Check expiration and refresh mechanisms
   - Test token revocation

3. **Password Policy**:
   - Test minimum length (should be 12+)
   - Test complexity requirements
   - Check common password blocking
   - Verify secure password reset flow

4. **Multi-Factor Authentication**:
   - Is MFA enforced for sensitive operations?
   - Can MFA be bypassed?
   - Are backup codes secure?

**Remediation:**
```python
# Implement rate limiting
from django_ratelimit.decorators import ratelimit

@ratelimit(key='ip', rate='5/m', method='POST')
def login(request):
    # Login logic
    pass

# Strong password validation
from django.contrib.auth.password_validation import validate_password

def validate_user_password(password):
    try:
        validate_password(password)
    except ValidationError as e:
        raise e

# Secure JWT configuration
JWT_SETTINGS = {
    'ALGORITHM': 'HS256',  # Use strong algorithms only
    'VERIFY_EXPIRATION': True,
    'EXPIRATION_DELTA': timedelta(minutes=15),
    'REFRESH_EXPIRATION_DELTA': timedelta(days=7),
}
```

#### API3: Broken Object Property Level Authorization

> **Risk**: Mass assignment and data over-exposure

**Real-World Impact**:
- **2012**: GitHub mass assignment allowed unauthorized repo access
- **2019**: Facebook mass assignment exposed user data

**Attack Scenarios:**

1. **Mass Assignment**
   ```http
   POST /api/users
   {
     "username": "newuser",
     "email": "user@example.com",
     "password": "password123",
     "role": "admin",  # Should not be user-settable
     "is_verified": true  # Should not be user-settable
   }
   ```

2. **Response Over-Exposure**
   ```http
   GET /api/users/123
   
   Response:
   {
     "id": 123,
     "username": "john",
     "email": "john@example.com",
     "password_hash": "$2b$12$...",  # Should not be exposed!
     "ssn": "123-45-6789",  # PII exposure
     "internal_notes": "Difficult customer"
   }
   ```

3. **Field-Level Authorization Bypass**
   ```http
   PUT /api/users/123
   {
     "salary": 200000  # Can regular users modify this?
   }
   ```

**Testing Approach:**

1. **Mass Assignment Testing**:
   ```python
   # Send extra fields in POST/PUT requests
   payload = {
       "username": "test",
       "email": "test@test.com",
       "password": "password",
       "role": "admin",  # Try to escalate
       "is_admin": True,
       "credit_balance": 10000
   }
   ```

2. **Response Analysis**:
   - Capture all API responses
   - Look for sensitive fields (passwords, tokens, PII)
   - Compare responses for different user roles
   - Check if internal fields are exposed

3. **GraphQL Over-Exposure**:
   ```graphql
   # Request fields you shouldn't see
   query {
     user(id: 123) {
       id
       name
       email
       password  # Should be rejected
       ssn       # Should be rejected
       salary    # Should be rejected for non-admins
     }
   }
   ```

**Remediation:**
```python
# Use allowlist approach
ALLOWED_USER_FIELDS = ['username', 'email', 'password']

def update_user(user_id, data, current_user):
    # Filter input to allowed fields only
    filtered_data = {k: v for k, v in data.items() 
                     if k in ALLOWED_USER_FIELDS}
    
    # Check field-level permissions
    if 'role' in data and not current_user.is_admin:
        raise PermissionDenied("Cannot modify role")
    
    return User.objects.filter(id=user_id).update(**filtered_data)

# Response serialization
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email']  # Explicit allowlist
        # Never include: password, ssn, internal_notes
```

#### API4: Unrestricted Resource Consumption

> **Risk**: DoS via resource exhaustion, financial drain

**Real-World Impact**:
- **2023**: OpenAI API abuse cost companies thousands
- **2022**: GraphQL query DoS attacks on multiple platforms

**Attack Scenarios:**

1. **Rate Limit Bypass**
   ```http
   # Distributed attack from multiple IPs
   # Or using different API keys
   # Or changing User-Agent headers
   ```

2. **Expensive Query Abuse**
   ```graphql
   # Deeply nested GraphQL query
   query {
     users {
       posts {
         comments {
           author {
             posts {
               comments {
                 author {
                   posts { ... }  # Infinite recursion potential
                 }
               }
             }
           }
         }
       }
     }
   }
   ```

3. **Large Payload Attacks**
   ```http
   POST /api/upload
   Content-Length: 1000000000  # 1GB file
   
   # Or JSON bomb:
   {"a":{"a":{"a":{"a":...}}}}  # Deeply nested JSON
   ```

4. **Pagination Abuse**
   ```http
   GET /api/items?limit=1000000  # Request all records
   GET /api/items?page=1&per_page=10000  # Large page size
   ```

**Testing Approach:**

1. **Rate Limit Testing**:
   ```bash
   # Test from single IP
   for i in {1..1000}; do
     curl https://api.example.com/data
   done
   
   # Test bypass methods:
   # - Different API keys
   # - Rotating User-Agents
   # - Distributed requests
   ```

2. **GraphQL DoS**:
   ```bash
   # Test query complexity
   # Test query depth
   # Test expensive operations
   ```

3. **Resource Exhaustion**:
   - Upload extremely large files
   - Send deeply nested JSON
   - Request massive result sets
   - Trigger expensive database queries

**Remediation:**
```python
# Rate limiting
from django_ratelimit.decorators import ratelimit

@ratelimit(key='user', rate='100/h', method=['GET', 'POST'])
def api_endpoint(request):
    pass

# GraphQL safeguards
GRAPHQL_SETTINGS = {
    'MAX_DEPTH': 10,
    'MAX_COMPLEXITY': 1000,
    'DISABLE_INTROSPECTION': True,  # In production
}

# Pagination limits
MAX_PAGE_SIZE = 100
DEFAULT_PAGE_SIZE = 20

def get_items(request):
    page_size = min(
        int(request.GET.get('limit', DEFAULT_PAGE_SIZE)),
        MAX_PAGE_SIZE
    )
    return Item.objects.all()[:page_size]

# File upload limits
MAX_UPLOAD_SIZE = 10 * 1024 * 1024  # 10MB

# Timeout configuration
REQUEST_TIMEOUT = 30  # seconds
```

#### API5: Broken Function Level Authorization

> **Risk**: Access to admin/sensitive functions without proper authorization

**Real-World Impact**:
- **2020**: Twitter admin tool breach
- **2021**: Parler admin API exposed

**Attack Scenarios:**

1. **Admin Endpoint Discovery**
   ```http
   GET /api/admin/users  # Try common admin paths
   GET /api/v1/admin/config
   GET /api/internal/audit-logs
   GET /api/debug/info
   ```

2. **HTTP Method Switching**
   ```http
   GET /api/users/123    # Allowed for regular users
   DELETE /api/users/123 # Should require admin, but is it checked?
   PUT /api/users/123/role  # Can users change their own role?
   ```

3. **Parameter-Based Access Control**
   ```http
   POST /api/users
   {
     "username": "test",
     "role": "admin"  # Is this validated server-side?
   }
   ```

**Testing Approach:**

1. **Endpoint Enumeration**:
   ```bash
   # Use wordlists to find admin endpoints
   # Common paths: /admin, /internal, /debug, /system
   ```

2. **Method Testing**:
   ```bash
   # For each endpoint, test all HTTP methods
   curl -X GET /api/resource
   curl -X POST /api/resource
   curl -X PUT /api/resource
   curl -X DELETE /api/resource
   curl -X PATCH /api/resource
   ```

3. **Role Escalation**:
   - Create regular user account
   - Attempt to access admin endpoints
   - Try to modify role/privilege fields

**Remediation:**
```python
# Centralized authorization decorator
from functools import wraps

def require_admin(f):
    @wraps(f)
    def decorated_function(request, *args, **kwargs):
        if not request.user.is_admin:
            return Response(
                {"error": "Admin access required"}, 
                status=403
            )
        return f(request, *args, **kwargs)
    return decorated_function

@require_admin
def admin_endpoint(request):
    pass

# Middleware approach
class AdminAuthorizationMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response
        self.admin_paths = ['/api/admin/', '/api/internal/']
    
    def __call__(self, request):
        if any(request.path.startswith(path) for path in self.admin_paths):
            if not request.user.is_admin:
                return HttpResponseForbidden()
        return self.get_response(request)
```

