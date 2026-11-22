# Reconnect & Disconnect Flow

Session persistence across network interruptions and page refreshes.

## Summary

When a user's connection drops (network error, browser tab close, etc.), the socket disconnects but the session and CSRF token remain on the server (not cleared until logout). When the user reconnects or refreshes the page, the client checks for an existing session using `checkSessionId`. If the session is still valid (IP and user-agent match, not expired), the user is automatically logged back in without needing to re-enter credentials. Disconnect events show an error toast, and reconnect events show a success toast.

## Sequence Diagram

```mermaid
sequenceDiagram
  participant User
  participant Browser
  participant socket.js
  participant Server (index.js)
  participant Redis
  
  Note over User,Server: Normal operation
  User ->> Browser: Using app, editing sheets
  
  rect rgb(200, 200, 200)
    Note over Browser,Server: Network interruption (connection drops)
  end
  
  socket.js ->> socket.js: Socket connection lost
  
  socket.js ->> socket.js: Emit disconnect event
  socket.js ->> socket.js: Show error toast:<br/>"Disconnected from Server"
  Browser -->> User: Error toast visible
  
  rect rgb(200, 200, 200)
    Note over Browser,Server: Network restored or user returns
  end
  
  Browser ->> socket.js: Socket auto-reconnect triggered
  socket.js ->> socket.js: Emit connect event
  
  socket.js ->> Server: emit getConstants()
  Server ->> socket.js: emit updateConstants(...)
  
  rect rgb(150, 200, 255)
    Note over socket.js: Check for existing session
  end
  
  socket.js ->> socket.js: Get username from localStorage
  socket.js ->> Server: emit checkSessionId(username)
  
  Server ->> Server: Get session from activeSessions Map<br/>(server-side store)
  
  alt Session Found + Valid
    Server ->> Server: Validate session binding<br/>(IP + user-agent match)
    
    alt Binding Valid (IP/UA match)
      Server ->> users.js: validateSession(username, sessionId, clientIp, userAgent)
      users.js ->> Redis: GET session:sessionId
      users.js ->> users.js: Compare clientIp + userAgent
      users.js -->> Server: Return userInfo
      
      Server ->> Server: Update socket properties:<br/>socket.username = username<br/>socket.sessionId = sessionId
      Server ->> users.js: getUserSheets(username)
      users.js ->> Redis: GET sheets for user
      users.js -->> Server: Return sheets
      
      Server ->> Server: generateCsrfToken(username, socket.id)
      Server ->> socket.js: emit loginValid(userInfo, sheets, csrfToken)
      
      socket.js ->> socket.js: Store new CSRF token (if issued)
      socket.js ->> socket.js: Update userStore
      socket.js ->> socket.js: Dismiss error toast
      
      socket.js ->> socket.js: Show success toast:<br/>"Reconnected to Server"
      Browser -->> User: Success toast visible<br/>User still logged in
      
      Server ->> socket.js: emit returnCampaigns
      socket.js ->> socket.js: Update userStore.campaigns
      
    else Binding Invalid (IP/UA changed)
      Server ->> socket.js: emit loginSessionInvalid(username)
      socket.js ->> socket.js: Clear localStorage
      socket.js ->> socket.js: Clear userStore
      Browser -->> User: Forced logout<br/>Must re-login
      
    end
    
  else Session Not Found
    Server ->> socket.js: emit loginSessionInvalid(username)
    socket.js ->> socket.js: Clear localStorage
    socket.js ->> socket.js: Clear userStore
    Browser -->> User: Session expired<br/>Must re-login
    
  end

  alt User Refreshes Page (Browser F5)
    rect rgb(200, 200, 200)
      Note over Browser,socket.js: Page reload
    end
    
    Browser ->> socket.js: Re-initialize socket connection
    socket.js ->> socket.js: emit connect event
    socket.js ->> socket.js: Get username from localStorage<br/>(persists across reload)
    socket.js ->> Server: emit checkSessionId(username)
    
    Server ->> Server: Check activeSessions for username
    
    alt Session Still Valid
      Server ->> socket.js: emit loginValid(...)
      Browser -->> User: Page loaded, still logged in<br/>No toast (no disconnect happened)
    else Session Expired
      Server ->> socket.js: emit loginSessionInvalid(...)
      Browser -->> User: Forced to login page
    end
    
  else User Explicitly Logs Out
    rect rgb(200, 200, 200)
      Note over User,socket.js: User clicks logout
    end
    
    User ->> socket.js: Click logout button
    socket.js ->> Server: emit logout()
    
    Server ->> Server: clearSession(username)
    Server ->> Server: clearUserCsrfTokens(username)
    Server ->> Server: socket.username = null<br/>socket.sessionId = null
    
    socket.js ->> socket.js: Clear localStorage
    socket.js ->> socket.js: Clear userStore
    Browser -->> User: Logged out, redirect to login
    
  end
```

## Steps

### 1. Disconnect occurs
- Cause: Network drops, browser tab closes, server restarts, socket error, etc.
- Socket.IO handles: Automatic reconnection attempt (with exponential backoff)
- Client side: `disconnect` event fires immediately

### 2. Client shows disconnect toast
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L168) lines 168–172
- Skipped when the page is unloading (`beforeunload`/`pageshow` flag) or `reason === 'io client disconnect'`
- Toast: `getToast().error('Disconnected from Server')`
- Stored in: `disconnectToast` variable

### 3. Connection is restored or user returns
- Cause: Network restored, browser tab returns to focus, user navigates back to app
- Socket.IO: Auto-reconnect succeeds

### 4. Connect handler runs
- Handler: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L152) lines 152–160
- Fetch constants: Emit `getConstants` (shared across all sessions)
- Initialize stores: Get references to all Pinia stores

### 5. Reconnect event fires
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L175) lines 175–183 (`socket.io.on('reconnect')`)
- Returns early if no disconnect toast is showing
- Dismiss disconnect toast: `disconnectToast?.dismiss()`
- Show reconnect toast: `getToast().success('Reconnected to Server', { duration: 1250 })`

### 6. Check for existing session
- Read username from localStorage (persists across disconnect)
- Emit: `checkSessionId(username)` ([called from component, not shown in socket.js])
- Note: Username is set by login handler, persists in localStorage

### 7. Server looks up session
- Handler: [mwr-back-end/index.js](../../mwr-back-end/index.js#L474) lines 474–513
- Lookup: `getSession(username)` from server-side `activeSessions` Map
- Check: Session exists in Map (NOT cleared on disconnect)

### 8. Server validates session binding
- Call: `validateSessionBinding(username, clientIp, userAgent)` ([line 488](../../mwr-back-end/index.js#L488))
- Check: Stored clientIp matches current clientIp
- Check: Stored userAgent matches current userAgent
- Purpose: Prevent session hijacking if attacker obtains sessionId

### 9a. Session valid: Validate with Redis
- Call: [mwr-back-end/users.js](../../mwr-back-end/users.js) `validateSession(username, sessionId, clientIp, userAgent)` ([line 493](../../mwr-back-end/index.js#L493))
- Query: Redis key `session:sessionId`
- Check: Compare IP and user-agent
- Return: userInfo if valid, null if expired or mismatch

### 9b. Session valid: Create fresh CSRF token
- Call: `generateCsrfToken(username, socket.id)` ([line 502](../../mwr-back-end/index.js#L502))
- Logic: If token already exists and not expired, reuse it; otherwise generate new

### 9c. Session valid: Emit response
- Emit: `loginValid(userInfo, sheets, csrfToken)` ([line 504](../../mwr-back-end/index.js#L504))
- Note: Sessions are NOT exposed to client; only sheets and CSRF token sent

### 10. Client receives `loginValid`
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L186) lines 186–199
- Update: userStore (username, sheets)
- Store: CSRF token in localStorage ([line 190](../../mwr-front-end/src/utilities/socket.js#L190))

### 11. User is reconnected
- Status: Still logged in, still has access to their sheets and campaigns
- No re-login required
- UI restores to the state before disconnect

## Page Refresh Scenario

### 1. User presses F5 or navigates back to app
- Browser: Full page reload
- JavaScript: All memory cleared; socket.js re-imports

### 2. Socket connects
- Connect handler runs (see step 4 above)
- Fetch constants again

### 3. Username persists
- Read from: `localStorage.getItem('username')` ([set at login](../../mwr-front-end/src/utilities/socket.js#L188))
- Survives page refresh

### 4. Check session (same as reconnect)
- Emit: `checkSessionId(username)`
- If session valid: Emit `loginValid`, user still logged in
- If session expired: Emit `loginSessionInvalid`, redirect to login

### 5. No disconnect toast shown
- Reason: Never actually disconnected during page load
- User does not see error message

## Session Persistence Rules

**Sessions are NOT cleared:**
- On disconnect (socket.disconnect event)
- On page refresh
- On closed browser tab (until 12-hour TTL expires or user logs out)

**Sessions ARE cleared:**
- On explicit logout ([lines 948–958](../../mwr-back-end/index.js#L948))
- On password change ([line 664](../../mwr-back-end/index.js#L664)) — old session invalidated, new one created
- On Redis expiration (12-hour TTL; auto-expiring key)

**Why preserve sessions on disconnect?**
- Users expect to remain logged in after page refresh
- Network interruptions should be transparent (auto-reconnect)
- Re-login is annoying and reduces UX

## Failure Paths

### Session Fixation Attack
- Condition: Attacker obtains sessionId but cannot match IP + user-agent
- Protection: `validateSessionBinding()` check ([line 168](../../mwr-back-end/index.js#L168))
- Response: Session rejected, `loginSessionInvalid` emitted
- User impact: Forced to login again

### Session Expired (12-hour TTL)
- Condition: User is inactive for 12+ hours, then tries to use app
- Response: `loginSessionInvalid` emitted (Redis key expired)
- User impact: Forced to login again
- Recovery: Re-login with credentials

### IP Address Changed (Mobile, VPN, Network Switch)
- Condition: User changes networks (WiFi to mobile data, VPN on/off, etc.)
- Response: `loginSessionInvalid` emitted (IP mismatch)
- User impact: Forced to login again
- Reason: Security feature to prevent session theft
- Mitigation: Frequent users may need to re-login more often

### User-Agent Changed
- Condition: Browser updated or user switches browser mid-session
- Response: `loginSessionInvalid` emitted (user-agent mismatch)
- User impact: Forced to login again
- Reason: Security feature to prevent session theft

### Network Permanently Lost
- Condition: Internet connection unavailable for extended period
- Socket.IO: Tries to reconnect indefinitely (with exponential backoff)
- User impact: App shows "Disconnected from Server" toast
- Sheet edits: Remain local; not synced until reconnected
- Recovery: Reconnect to internet; app automatically re-syncs

### Server Restart (Session Lost)
- Condition: Backend server restarts; all in-memory sessions cleared
- Sessions in Redis: Still valid (if Redis not restarted)
- Session in activeSessions Map: Lost, not recoverable
- User impact: Session check will fail (no session in Map), but Redis session may still exist
- Mitigation: validateSession() checks Redis; may succeed even if server restarted

---

**Last verified**: 2026-11-21 against [mwr-back-end/index.js](../../mwr-back-end/index.js#L474) (checkSessionId) and [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L168) (disconnect/reconnect handlers)

**Note on reconnect behavior**: The disconnect toast is stored in `disconnectToast`. On reconnect it is dismissed and a success toast shown. If no disconnect toast was shown (page unload/refresh or a deliberate client disconnect), the reconnect handler returns early and no toast appears (socket.js lines 175–183).
