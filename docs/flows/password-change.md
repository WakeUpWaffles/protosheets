# Password Change Flow

User password reset with session invalidation and re-login.

## Summary

When a user changes their password, the backend validates the CSRF token first, then validates the old password to prove the user's identity. If successful, the old session is invalidated (for security), a new session is created, and the account lockout is cleared. The user remains logged in with the new session.

## Sequence Diagram

```mermaid
sequenceDiagram
  participant User
  participant ChangePasswordModal
  participant socket.js
  participant Server (index.js)
  participant users.js
  participant Redis
  
  User ->> ChangePasswordModal: Enter old + new password
  ChangePasswordModal ->> socket.js: emit changePassword(username, oldPassword, newPassword, csrfToken)
  
  socket.js ->> Server: changePassword event
  
  rect rgb(200, 150, 255)
    Note over Server: Validate CSRF token
  end
  
  Server ->> Server: validateCsrfToken(csrfToken, socket.username)
  
  alt CSRF Token Invalid
    Server ->> socket.js: emit csrfValidationFailed
    socket.js ->> ChangePasswordModal: Show error toast
  else CSRF Token Valid
    rect rgb(150, 200, 255)
      Note over Server: Validate old password
    end
    
    Server ->> users.js: validateUser(username, oldPassword)
    users.js ->> Redis: GET user from users array
    users.js ->> users.js: Compare bcrypt hash
    
    alt Old Password Matches
      users.js -->> Server: Return userInfo
      
      rect rgb(150, 200, 255)
        Note over Server: Update password
      end
      
      Server ->> users.js: changeUserPassword(username, newPassword)
      users.js ->> Redis: Hash new password + update users array
      Redis -->> users.js: Success
      users.js -->> Server: Return { success: true, ... }
      
      rect rgb(150, 200, 255)
        Note over Server: Clear lockout + invalidate old session
      end
      
      Server ->> Server: clearAccountLockout(username)
      Server ->> Server: clearSession(username)
      
      rect rgb(150, 200, 255)
        Note over Server: Create new session + token
      end
      
      Server ->> users.js: validateUser(username, newPassword, clientIp, userAgent)
      users.js ->> Redis: Generate new session:uuid + TTL
      users.js -->> Server: Return userInfo with new sessionId
      
      Server ->> Server: storeSession(username, newSessionId, socketId, clientIp, userAgent)
      Server ->> Server: generateCsrfToken(username, socketId)
      
      Server ->> socket.js: emit isChangePasswordSuccess({ success: true, ... })
      
      socket.js ->> socket.js: Store new CSRF token<br/>localStorage.setItem('csrfToken', newToken)
      socket.js ->> ChangePasswordModal: Show success toast
      ChangePasswordModal -->> User: Password changed, still logged in
      
    else Old Password Does NOT Match
      users.js -->> Server: Return null
      
      Server ->> socket.js: emit isChangePasswordSuccess({ success: false, error: '...' })
      
      socket.js ->> ChangePasswordModal: Show error toast
      
    end
  end
```

## Steps

### 1. User opens password change modal
- Component: [mwr-front-end/src/components/userSettings/modals/ChangePasswordModal.vue](../../mwr-front-end/src/components/userSettings/modals/ChangePasswordModal.vue)
- Provides: Old password, new password, confirmation

### 2. Client emits `changePassword`
- Call location: ChangePasswordModal submit handler
- Parameters: `username`, `oldPassword`, `newPassword`, `csrfToken` (from localStorage)

### 3. Server validates CSRF token
- Handler: [mwr-back-end/index.js](../../mwr-back-end/index.js#L597) lines 597–644
- Check: `validateCsrfToken(csrfToken, username)` ([line 600](../../mwr-back-end/index.js#L600))
- If invalid: Emit `csrfValidationFailed` and `isChangePasswordSuccess({ success: false })`
- Duration: Token valid for 24 hours

### 4. Server validates old password
- Call: [mwr-back-end/users.js](../../mwr-back-end/users.js) `validateUser(username, oldPassword)`
- Query: Get user from Redis `users` array
- Compare: bcrypt.compare() old password against stored hash
- Return: userInfo if match, null if no match

### 5a. Old password matches: Update password
- Call: [mwr-back-end/users.js](../../mwr-back-end/users.js) `changeUserPassword(username, newPassword)`
- Hash: bcrypt.hash() new password
- Update: Redis `users` array, update user's `private.password` field

### 5b. Old password matches: Clear account lockout
- Call: `clearAccountLockout(username)` ([line 626](../../mwr-back-end/index.js#L626))
- Effect: User has proved they are the account owner; clear any accumulated failed attempts

### 5c. Old password matches: Invalidate old session
- Call: `clearSession(username)` ([line 630](../../mwr-back-end/index.js#L630))
- Effect: Server-side `activeSessions` map removes the user's old session
- Redis: Old `session:uuid` expires naturally (12-hour TTL)
- Reason: User just authenticated with password; issue fresh session for security

### 5d. Old password matches: Create new session
- Call: `validateUser(username, newPassword, clientIp, userAgent)` ([line 636](../../mwr-back-end/index.js#L636))
- This call validates the new password AND generates a fresh session
- Returns: userInfo with new sessionId (UUID)
- Store: `storeSession(username, newSessionId, socket.id, clientIp, userAgent)` ([line 641](../../mwr-back-end/index.js#L641))
- Socket: `socket.sessionId = newSessionId`, `socket.username = username` ([line 639–640](../../mwr-back-end/index.js#L639))

### 5e. Old password matches: Generate new CSRF token
- Call: `generateCsrfToken(username, socket.id)` ([line 643](../../mwr-back-end/index.js#L643))
- Duration: 24 hours (reused until expiration)

### 6. Server responds with success
- Emit: `isChangePasswordSuccess` with `{ success: true, ... }`

### 7a. Frontend receives success
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L166) lines 166–173
- Update: `userStore.flags.passwordChangeSuccessful = true`

### 7b. Frontend stores new CSRF token
- Action: Component receives new CSRF token in response or auto-issued (currently issued server-side, not returned in response)
- Alternative: Frontend can immediately fetch new token on next protected operation (CSRF token auto-reissued if expired)

### 7c. Frontend shows success message
- Action: ChangePasswordModal shows success toast
- Effect: User remains logged in with new session

### 8. User stays logged in
- Session: New session created; old session cleared
- Sheets: Still accessible without re-login
- Campaigns: Still accessible without re-login
- CSRF token: New token valid for 24 hours

## Failure Paths

### CSRF Token Invalid or Expired
- Condition: Token does not exist, is expired (>24 hours), or does not match
- Response: `csrfValidationFailed` event + `isChangePasswordSuccess({ success: false })`
- User impact: Password change blocked, error toast shown
- Recovery: Refresh page to get new token from server

### Old Password Incorrect
- Condition: Old password does not match bcrypt hash
- Response: `isChangePasswordSuccess({ success: false, error: 'Invalid password' })`
- User impact: Password not changed, user stays logged in
- Recovery: Retry with correct old password

### New Password Validation Fails
- Condition: New password does not meet security requirements
- Handled by: [mwr-back-end/users.js](../../mwr-back-end/users.js) `changeUserPassword()` (requirements not visible in provided code)
- Response: `isChangePasswordSuccess({ success: false, error: '...' })`
- User impact: Password not changed
- Recovery: Choose password that meets requirements

### Session Not Found
- Condition: Socket does not have `socket.username` set (user not authenticated)
- Response: Handler may error or skip CSRF validation
- User impact: No response sent to client
- Prevention: Component should not emit if user not logged in

### Redis Connection Lost
- Condition: Redis is down when saving new password
- Response: Handler catches error
- User impact: Password not updated, user session unclear
- Recovery: Manual retry after Redis recovers

---

**Last verified**: 2026-09-25 against [mwr-back-end/index.js](../../mwr-back-end/index.js#L597) (changePassword handler) and [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L166) (listener)
