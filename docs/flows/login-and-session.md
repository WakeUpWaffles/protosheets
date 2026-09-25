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
- Handler: [mwr-back-end/index.js](../../mwr-back-end/index.js#L515) lines 515–617
- Trim username first to ensure consistent lockout tracking ([line 517](../../mwr-back-end/index.js#L517))

### 4. Check account lockout
- Helper: `getAccountLockoutStatus()` ([line 379](../../mwr-back-end/index.js#L379))
- If locked: emit `accountLocked` and return ([line 526–533](../../mwr-back-end/index.js#L526))
- Lockout duration: 30 minutes after reaching 5 failed attempts

### 5. Check IP-based rate limiting
- Helper: `checkRateLimit(clientIp)` ([line 225](../../mwr-back-end/index.js#L225))
- If rate-limited: emit `loginRateLimited` and record attempt ([line 536–546](../../mwr-back-end/index.js#L536))
- Threshold: 5 failed attempts in 15 minutes

### 6. Validate credentials against Redis
- Call: [mwr-back-end/users.js](../../mwr-back-end/users.js) `validateUser(username, password, clientIp, userAgent)`
- Fetches user from Redis `users` JSON array
- Compares password using bcrypt (`bcrypt.compare()`)
- Returns userInfo with sessionId if valid, null if invalid

### 7a. On success: Create server-side session
- Store: `activeSessions` Map ([line 147](../../mwr-back-end/index.js#L147))
- Data: `{ sessionId, socketId, clientIp, userAgent, timestamp }`
- Properties set on socket: `socket.username`, `socket.sessionId` ([line 578–580](../../mwr-back-end/index.js#L578))
- Also stored in Redis as `session:uuid` with 12-hour TTL ([mwr-back-end/users.js](../../mwr-back-end/users.js))

### 7b. On success: Clear account lockout
- Call: `clearAccountLockout(username)` ([line 589](../../mwr-back-end/index.js#L589))

### 7c. On success: Generate CSRF token
- Call: `generateCsrfToken(username, socket.id)` ([line 592](../../mwr-back-end/index.js#L592))
- Duration: 24 hours
- Storage: `csrfTokens` Map (server-side)
- Reused for multiple operations until expiration

### 7d. On success: Fetch sheets and campaigns
- Call: `getUserSheets(username)` → fetch from Redis
- Call: `getUserCampaigns(username)` → fetch from Redis

### 7e. On success: Emit response
- Emit: `loginValid` with `(userInfo, sheets, csrfToken)` ([line 595–596](../../mwr-back-end/index.js#L595))
- Note: sessionId is stripped from userInfo before sending ([line 591](../../mwr-back-end/index.js#L591))
- Emit: `returnCampaigns` with campaigns list ([line 599](../../mwr-back-end/index.js#L599))

### 8a. On failure: Record attempt
- Record IP attempt: `recordLoginAttempt(clientIp, false)` ([line 603](../../mwr-back-end/index.js#L603))
- Record account attempt: `recordAccountLockoutAttempt(username)` ([line 607](../../mwr-back-end/index.js#L607))
- Check remaining attempts before lockout

### 8b. On failure: Emit response
- If now locked (5th failure): emit `accountLocked` ([line 610–614](../../mwr-back-end/index.js#L610))
- Otherwise: emit `loginInvalid` with attempt counts ([line 616–617](../../mwr-back-end/index.js#L616))

### 9. Frontend receives `loginValid` or error
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L95) — `loginValid` event
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L113) — `loginInvalid` event
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L136) — `loginRateLimited` event
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L148) — `accountLocked` event

### 10a. On success: Update frontend stores
- Store CSRF token: `localStorage.setItem('csrfToken', csrfToken)` ([line 98](../../mwr-front-end/src/utilities/socket.js#L98))
- Update userStore: username, sessionId (placeholder), sheets ([line 99–106](../../mwr-front-end/src/utilities/socket.js#L99))
- Navigate to home/library page

### 10b. On failure: Clear credentials and show error
- Clear localStorage username ([line 119](../../mwr-front-end/src/utilities/socket.js#L119))
- Update userStore to empty ([line 120–123](../../mwr-front-end/src/utilities/socket.js#L120))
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

**Last verified**: 2026-09-25 against [mwr-back-end/index.js](../../mwr-back-end/index.js#L515) (login handler) and [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js) (listeners)
