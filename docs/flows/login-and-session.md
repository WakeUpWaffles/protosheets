# Login & Session Flow

User authentication, session creation, and CSRF token issuance.

## Summary

When a user logs in, the backend validates credentials against bcrypt hashes, checks rate limits and account lockout, creates a server-side session bound to their IP and user-agent, and issues a CSRF token for protected operations. Sessions survive page refreshes (stored server-side, not exposed to the client). On logout, the session and token are cleared.

## Sequence Diagram

```mermaid
sequenceDiagram
  actor User
  participant LoginModal
  participant socket.js
  participant Server (index.js)
  participant users.js
  participant Redis
  participant Other Clients

  User ->> LoginModal: Enter username + password
  LoginModal ->> socket.js: emit login(username, password)
  
  socket.js ->> Server: login event

  rect rgb(200, 150, 255)
    Note over Server: Rate limiting & lockout checks
    Server ->> Server: Check IP-based rate limit (5 failed in 15 min)
    Server ->> Server: Check account lockout (5 failed in 30 min)
  end

  alt Account Locked
    Server ->> socket.js: emit accountLocked
    socket.js ->> LoginModal: Show lockout message
  else IP Rate Limited
    Server ->> socket.js: emit loginRateLimited
    socket.js ->> LoginModal: Show rate limit message
  else Credentials Valid
    Server ->> users.js: validateUser(username, password, clientIp, userAgent)
    users.js ->> Redis: GET user from users array
    users.js ->> users.js: Compare bcrypt hash
    
    alt Password Matches
      users.js ->> Redis: Set session:uuid with TTL=12h
      users.js ->> users.js: Generate sessionId (UUID)
      users.js -->> Server: Return userInfo with sessionId
      
      Server ->> Server: Store session server-side<br/>activeSessions.set(username, {<br/>  sessionId, socketId, clientIp, userAgent<br/>})
      Server ->> Server: Clear account lockout
      Server ->> Server: Generate CSRF token (24h validity)
      
      Server ->> users.js: getUserSheets(username)
      users.js ->> Redis: GET sheets for user
      users.js -->> Server: Return sheet list
      
      Server ->> socket.js: emit loginValid(userInfo, sheets, csrfToken)
      
      socket.js ->> socket.js: Store CSRF token:<br/>localStorage.setItem('csrfToken', csrfToken)
      socket.js ->> socket.js: Update userStore:<br/>username, sessionId, sheets
      
      LoginModal -->> User: Login successful
      
      Server ->> socket.js: emit returnCampaigns
      socket.js ->> socket.js: Update userStore.campaigns
    else Password Mismatch
      users.js -->> Server: Return null
      
      Server ->> Server: Record failed login attempt (IP)
      Server ->> Server: Record account lockout attempt (username)
      
      alt Now Locked (5th failed attempt)
        Server ->> socket.js: emit accountLocked
      else Not Yet Locked
        Server ->> socket.js: emit loginInvalid<br/>(remaining attempts count)
      end
      
      socket.js ->> LoginModal: Show error message
    end
  end
```

## Steps

### 1. User enters credentials and clicks login
- Frontend: [mwr-front-end/src/components/homePage/modals/LoginModal.vue](../../mwr-front-end/src/components/homePage/modals/LoginModal.vue)
- User provides username and password

### 2. Client emits `login` event
- Socket call: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js) (component is responsible for emit)
- Parameters: `username` (string), `password` (string)

### 3. Backend receives `login` event
- Handler: [mwr-back-end/index.js](../../mwr-back-end/index.js#L518) lines 518–622
- Trim username first to ensure consistent lockout tracking ([line 520](../../mwr-back-end/index.js#L520))

### 4. Check account lockout
- Helper: `getAccountLockoutStatus()` ([line 438](../../mwr-back-end/index.js#L438))
- If locked: emit `accountLocked` and return ([lines 530–540](../../mwr-back-end/index.js#L530))
- Lockout duration: 30 minutes after reaching 5 failed attempts

### 5. Check IP-based rate limiting
- Helper: `checkRateLimit(clientIp)` ([line 215](../../mwr-back-end/index.js#L215))
- If rate-limited: emit `loginRateLimited` and record attempt ([lines 543–553](../../mwr-back-end/index.js#L543))
- Threshold: 5 failed attempts in 15 minutes

### 6. Validate credentials against Redis
- Call: [mwr-back-end/users.js](../../mwr-back-end/users.js) `validateUser(username, password, clientIp, userAgent)`
- Fetches user from Redis `users` JSON array
- Compares password using bcrypt (`bcrypt.compare()`)
- Returns userInfo with sessionId if valid, null if invalid

### 7a. On success: Create server-side session
- Store: `activeSessions` Map ([line 141](../../mwr-back-end/index.js#L141))
- Data: `{ sessionId, socketId, clientIp, userAgent, timestamp }`
- Properties set on socket: `socket.username`, `socket.sessionId` ([lines 564–566](../../mwr-back-end/index.js#L564))
- Also stored in Redis as `session:uuid` with 12-hour TTL ([mwr-back-end/users.js](../../mwr-back-end/users.js))

### 7b. On success: Clear account lockout
- Call: `clearAccountLockout(username)` ([line 559](../../mwr-back-end/index.js#L559))

### 7c. On success: Generate CSRF token
- Call: `generateCsrfToken(username, socket.id)` ([line 570](../../mwr-back-end/index.js#L570))
- Duration: 24 hours
- Storage: `csrfTokens` Map (server-side)
- Reused for multiple operations until expiration

### 7d. On success: Fetch sheets and campaigns
- Call: `getUserSheets(username)` → fetch from Redis
- Call: `getUserCampaigns(username)` → fetch from Redis

### 7e. On success: Emit response
- Emit: `loginValid` with `(userInfo, sheets, csrfToken)` ([line 575](../../mwr-back-end/index.js#L575))
- Note: sessionId is stripped from userInfo before sending ([line 574](../../mwr-back-end/index.js#L574))
- Emit: `returnCampaigns` with campaigns list ([line 577](../../mwr-back-end/index.js#L577))

### 8a. On failure: Record attempt
- Record IP attempt: `recordLoginAttempt(clientIp, false)` ([line 582](../../mwr-back-end/index.js#L582))
- Record account attempt: `recordAccountLockoutAttempt(username)` ([line 586](../../mwr-back-end/index.js#L586))
- Check remaining attempts before lockout

### 8b. On failure: Emit response
- If now locked (5th failure): emit `accountLocked` ([lines 592–598](../../mwr-back-end/index.js#L592))
- Otherwise: emit `loginInvalid` with attempt counts ([line 600](../../mwr-back-end/index.js#L600))

### 9. Frontend receives `loginValid` or error
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L186) — `loginValid` event
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L201) — `loginInvalid` event
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L230) — `loginRateLimited` event
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L252) — `accountLocked` event

### 10a. On success: Update frontend stores
- Store CSRF token: `localStorage.setItem('csrfToken', csrfToken)` ([line 190](../../mwr-front-end/src/utilities/socket.js#L190))
- Update userStore: username, sessionId (placeholder), `sheets` as `{ id, name: sheet.sheetName, role }` ([lines 191–197](../../mwr-front-end/src/utilities/socket.js#L191))
- Navigate to home/library page

### 10b. On failure: Clear credentials and show error
- Clear localStorage username ([line 202](../../mwr-front-end/src/utilities/socket.js#L202), `loginInvalid`)
- Update userStore to empty ([lines 203–206](../../mwr-front-end/src/utilities/socket.js#L203))
- Show error toast with message and attempt counts

## Failure Paths

### IP Rate Limited
- Condition: More than 5 failed login attempts from the same IP within 15 minutes
- Response: `loginRateLimited` event with retry-after guidance
- Recovery: Wait 15 minutes or connect from different IP

### Account Locked
- Condition: More than 5 consecutive failed login attempts for the same username
- Response: `accountLocked` event with minutes remaining (30 minutes)
- Recovery: Wait 30 minutes; locks are cleared on successful login or successful password change
- Separate from IP rate limiting (username-based, not IP-based)

### Invalid Credentials
- Condition: Username not found or password does not match
- Response: `loginInvalid` event with:
  - IP-based remaining attempts (before rate limit)
  - Account-based remaining attempts (before lockout)
- Recovery: Retry with correct credentials; if locked, wait 30 minutes or change password

### Session Fixation Attack Prevention
- The backend binds each session to the client's IP address and user-agent
- If the client's IP or user-agent changes mid-session, the session is invalidated
- See [AUTH_SECURITY_ASSESSMENT.md](../other/AUTH_SECURITY_ASSESSMENT.md) for details

---

**Last verified**: 2026-11-21 against [mwr-back-end/index.js](../../mwr-back-end/index.js#L518) (login handler) and [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js) (listeners)
