# CSRF (Cross-Site Request Forgery) Protection Implementation

## What is CSRF?

CSRF is a security vulnerability where an attacker tricks a user into performing unwanted actions on a website they're logged into. For example:
- User is logged into your app at `protosheets.com`
- User visits a malicious site while still logged in
- The malicious site makes a request to `protosheets.com` that modifies their data
- The browser automatically includes the user's cookies/session, so the request succeeds

**CSRF tokens prevent this** by requiring a token that only your legitimate frontend knows about (attackers can't get it).

---

## Current CSRF Flow in Protosheets

### 1. Login Phase (CSRF Token Issued)

```
User logs in with username/password
        ↓
Server validates credentials
        ↓
Server generates random CSRF token (UUID)
        ↓
Server stores: username → { token, socketId, issuedAt }
   (ONE token per user, reusable for 24 hours)
        ↓
Server sends token to frontend via: socket.emit("loginValid", userInfo, userSheets, csrfToken)
        ↓
Frontend stores token in memory (or localStorage)
```

**Code location**: `socket.on("login")` handler around line 460

---

### 2. Page Refresh Phase (CSRF Token Reused)

When user refreshes the browser:

```
Browser disconnects from old socket
        ↓
Browser establishes new socket connection
        ↓
Frontend calls: socket.emit("checkSessionId", username)
        ↓
Server validates session is still valid
        ↓
Server calls generateCsrfToken(username):
   - Checks if user already has a valid token
   ✓ If token still valid → REUSE existing token
   ✗ If token expired → Generate NEW token
        ↓
Server sends token: socket.emit("loginValid", userInfo, userSheets, csrfToken)
   (Same token if not expired, new token if expired)
        ↓
Frontend receives and stores token (same or new)
```

**Code location**: `socket.on("checkSessionId")` handler around line 358

---

### 3. Protected Operation (CSRF Token Validated & Reused)

When user makes a state-changing request (like updating a sheet):

```
Frontend emits: socket.emit("updateSheet", state, userId, csrfToken)
        ↓
Server receives the token from the request
        ↓
Server validates:
   ✓ Token exists for this user in csrfTokens Map
   ✓ Token string matches the stored token for this user
   ✓ Token hasn't expired (24-hour validity)
        ↓
If valid:
   - KEEP token in Map (reusable)
   - Process the operation (updateSheet)
   - Token remains valid for future operations
        ↓
If invalid:
   - Reject operation
   - Log warning
   - User may need to log in again if token expired
```

**Code location**: `socket.on("updateSheet")` handler at [line 738](../../mwr-back-end/index.js#L738)

---

## CSRF Token Lifecycle

### Current (Fixed) Model: Reusable Tokens with Auto-Reuse on Refresh

```
Login         Page Refresh   Update 1      Update 2     Update 3     Logout
  ↓               ↓            ↓             ↓            ↓            ↓
Generate      Reuse same    Validate      Validate     Validate     Clear
Token         token         (keep)        (keep)       (keep)       Token
(if valid)
```

**How it works:**
- One token per user, stored server-side
- Token lives for 24 hours
- On page refresh: `generateCsrfToken()` returns existing token if still valid
- On each operation: token is validated but NOT deleted
- Token survives multiple updates and page refreshes
- Token only expires if 24 hours have passed since issuance

---

## CSRF Token Storage

### Server-Side Storage
```javascript
const csrfTokens = new Map();
// Format: username → { token, socketId, issuedAt }
// ONE token per user, reusable until expiration

Example entry:
"test" → {
  token: "550e8400-e29b-41d4-a716-446655440000",
  socketId: "qg7ZNaBmEZqNK0UFAAAA",
  issuedAt: 1721324156230
}
```

**Why user-keyed?**
- Simpler lookups: just check `csrfTokens.get(username)`
- Token reuse: same token for multiple operations
- Page refresh friendly: existing token is still valid if not expired
- One token per user: cleaner management

**Location**: Line 175 in `index.js`

---

## CSRF Token Functions

### `generateCsrfToken(username, socketId)`
**What it does**: Generates or reuses a CSRF token for a user

**Logic**:
```
1. Check if user already has a stored token
   ✓ If yes AND not expired → RETURN existing token
   ✗ If no OR expired → GENERATE new token
2. Store the token (new or existing) in the Map
3. Return the token to send to client
```

**Returns**: UUID string (e.g., `"550e8400-e29b-41d4-a716-446655440000"`)

**When called**:
- After successful login (generates new)
- After page refresh via `checkSessionId` (reuses if valid, generates new if expired)
- After password change (generates new)

**Key feature**: Automatically reuses existing valid tokens on page refresh!

**Code**: Lines 185-207

---

### `validateCsrfToken(token, username)`
**What it does**: Checks if a token is valid for the given user

**Checks**:
1. ✓ Token exists for this user
2. ✓ Token string matches the stored token
3. ✓ Token isn't expired (< 24 hours old)

**Returns**: `true` (valid) or `false` (invalid)

**Important**: Token is NOT consumed/deleted - it remains valid for future operations

**Code**: Lines 212-232

---

### `clearUserCsrfTokens(username)`
**What it does**: Deletes the token for a user (called on logout)

**Returns**: Nothing (logging only)

**Code**: Lines 238-242

**Note**: `consumeCsrfToken()` function has been removed - tokens are never consumed during operations

---

## Security Considerations

### Why We Need CSRF Tokens

**Without CSRF protection:**
1. User logs into your app
2. User visits malicious site
3. Malicious site does: `fetch("protosheets.com/api/sheet/update", {...})`
4. Request includes user's session cookie
5. Server trusts the request and updates the sheet
6. **Attacker just modified user's data** ✗

**With CSRF tokens:**
1. User logs into your app
2. User gets CSRF token (stored in frontend memory)
3. User visits malicious site
4. Malicious site tries the same fetch
5. Request doesn't include the CSRF token (stored in frontend memory, not accessible to other sites)
6. Server rejects: "Missing or invalid CSRF token"
7. **Attack fails** ✓

### Why Tokens Are Scoped to Username

This line is crucial:
```javascript
if (tokenData.username !== username) {
  console.warn(`⚠️ CSRF validation failed: username mismatch`);
  return false;
}
```

**Why**: Prevents token swapping attacks. Even if attacker steals a token for `user1`, they can't use it to impersonate `user2`.

---

## Current Handlers Using CSRF Protection

### Protected (with CSRF validation):
- **`updateSheet`** ([line 738](../../mwr-back-end/index.js#L738)): Updates a character sheet
  - Emits `csrfValidationFailed` error on validation failure
- **`changePassword`** ([line 624](../../mwr-back-end/index.js#L624)): Changes password
  - Emits `csrfValidationFailed` error on validation failure
- **`updateBackstory`** ([line 766](../../mwr-back-end/index.js#L766)): Updates a sheet's backstory
  - Emits `csrfValidationFailed` error on validation failure
- **`renameSheet`** ([line 791](../../mwr-back-end/index.js#L791)): Renames a sheet (Owner/DM only)
  - Emits `csrfValidationFailed` error on validation failure
- **`updateCampaignShared`** ([line 821](../../mwr-back-end/index.js#L821)): Updates shared campaign settings
  - Emits `csrfValidationFailed` error on validation failure

### Not Protected (missing CSRF):
- None of the mutating handlers that carry a CSRF argument are unprotected; other handlers (`createSheet`, `addUserAccess`, constants edits, etc.) take no token

---

## Current Implementation (Fixed)

### Approach: User-Based Token Reuse with Auto-Reuse on Refresh

This approach was implemented to solve the original single-use token problem while maintaining security.

**Key Architecture Changes:**
1. **User-based storage**: Changed from token-keyed to username-keyed storage
2. **Token reuse**: Same token used for multiple operations within 24-hour window
3. **Auto-reuse on refresh**: `generateCsrfToken()` checks if user already has a valid token and reuses it
4. **Removed consumption**: No more calling `consumeCsrfToken()` during operations
5. **Simplified validation**: Only token string and expiration are checked

**Implementation in `updateSheet`:**

```javascript
socket.on("updateSheet", (state, userId, csrfToken) => {
  // Topic #10: Validate CSRF token for this protected operation
  // Use socket.username (authenticated user) instead of client-provided userId
  // Token is reusable for multiple operations (valid for 24 hours)
  if (!validateCsrfToken(csrfToken, socket.username)) {
    console.warn(`⚠️ CSRF validation failed for updateSheet: ${socket.username}`);
    socket.emit('csrfValidationFailed', {
      error: 'Security validation failed',
      message: 'Your session may have expired. Please refresh the page and try again.'
    });
    return;
  }
  
  validateRole(socket.username, state?.id, ['Owner', 'DM', 'Edit']).then(res => {
    if(res){
      updateSheet(state).then(res2 => {
        if(!res2) return;
        socket.to(state.id).emit("returnSheet", state);
      })
    } else {
      socket.emit('roleValidationFailed', { /* error, message */ });
    }
  })
})
```

**Benefits:**
- ✓ Token survives page refreshes
- ✓ Multiple updates per session work without error
- ✓ Token expires after 24 hours of inactivity
- ✓ Still CSRF-protected (token is required and validated)
- ✓ Minimal frontend changes needed
- ✓ User-based tracking is cleaner and more efficient
- ✓ No need for token rotation or refresh endpoints

---

## Token Expiration Timeline

```
Timeline Example (24-hour token):

T=0min     Login
           ↓
           Issue token
           Token valid until T=1440min
           
T=100min   Update 1
           ↓
           Validate token ✓
           Token still valid until T=1440min
           
T=500min   Update 2
           ↓
           Validate token ✓
           Token still valid until T=1440min
           
T=1500min  Update 3
           ↓
           Token expired ✗
           "token expired" error
           User must login again to get new token
```

---

## Error Handling: User Feedback on CSRF Validation Failures

### Backend Error Emission

When CSRF validation fails on protected operations, the backend now emits an error event:

```javascript
socket.emit('csrfValidationFailed', {
  error: 'Security validation failed',
  message: 'Your session may have expired. Please refresh the page and try again.'
});
```

**Handlers that emit this error:**
- `updateSheet`
- `changePassword`
- `updateBackstory`
- `renameSheet`
- `updateCampaignShared`

**Location**: Error emission happens immediately before `return`, preventing any operation processing

### Frontend Error Listener

The frontend listens for CSRF validation failures and displays a toast notification:

```javascript
// In socket.js
socket.on('csrfValidationFailed', (data) => {
  console.warn(`⚠️ CSRF validation failed: ${data.error}`);
  getToast().error(data.message);
});
```

**User Experience:**
- Toast appears at top-right with error message
- User sees: "Your session may have expired. Please refresh the page and try again."
- User can then refresh page to get a new token

**Implementation Files:**
- Backend: `mwr-back-end/index.js` (three socket handlers)
- Frontend: `mwr-front-end/src/utilities/socket.js` (error listener)

---

## Summary

| Aspect | Implementation | Status |
|--------|---|---|
| Token Storage | User-based (username → token data) | ✓ Fixed |
| Token Generation | Auto-reuses valid tokens, generates new if expired | ✓ Fixed |
| Token Validation | Checked on each operation | ✓ Working |
| Token Consumption | Removed - tokens are NOT deleted on use | ✓ Fixed |
| Token Reusability | Reusable for multiple operations | ✓ Fixed |
| Token Expiration | 24 hours from issuance | ✓ Working |
| Page Refresh | Token auto-reuses if still valid | ✓ Fixed |
| Username Binding | Tokens scoped to user, prevents token swapping | ✓ Secure |
| Multiple Updates | Works without errors | ✓ Fixed |

