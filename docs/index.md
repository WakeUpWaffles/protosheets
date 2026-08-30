# index.js — Socket.IO Server

Entry point for the back end. Sets up a Socket.IO server (CORS-restricted to the known front-end
origins) and wires up all realtime events. Unlike the other back-end modules, this file has no
exported functions — everything lives inline in the `io.on('connection', ...)` handler — so it's
documented here by hand rather than via JSDoc/jsdoc2md.

## Socket.IO events

All handlers are registered inside `io.on('connection', (socket) => { ... })`, grouped below by
domain in the order they appear in the file.

### Authentication & sessions

#### `checkSessionId(username)`
Re-validates an existing server-side session (e.g. after a page refresh).
- **Emits**: `loginValid(userInfo, userSheets, csrfToken)` + `returnCampaigns(campaigns)` on success, or `loginSessionInvalid(username)` on failure.

#### `login(username, password)`
Authenticates a user. Enforces account lockout and IP rate limiting before checking credentials.
- **Emits**: `loginValid(userInfo, userSheets, csrfToken)` + `returnCampaigns(campaigns)` on success; `loginInvalid`, `accountLocked`, or `loginRateLimited` on failure.

#### `changePassword(username, oldPassword, newPassword, csrfToken)`
Changes a user's password after validating the old password and CSRF token. Invalidates the old session and issues a new one on success.
- **Emits**: `isChangePasswordSuccess(result)`, and `csrfValidationFailed(...)` if the CSRF check fails.

#### `logout()`
Clears the socket's server-side session and CSRF token.

### Sheets

#### `connectToSheet(userId, oldSheetId, sheetId)`
Leaves the previous sheet room (if any), validates the session, joins the new sheet's room, and returns the sheet.
- **Emits**: `clearSheet` (if leaving a prior sheet), `returnSheet(sheetInfo)`.

#### `getSheet(userId, sheetId)`
Fetches a sheet for an already-validated session.
- **Emits**: `returnSheet(sheetInfo)`.

#### `updateSheet(state, userId, csrfToken)`
Validates CSRF token and the user's role (`Owner`/`DM`/`Edit`), then persists sheet changes and broadcasts them to the sheet's room.
- **Emits**: `returnSheet(state)` to other clients in the sheet room; `csrfValidationFailed(...)` on CSRF failure.

#### `updateBackstory(backstoryDelta, sheetId, userId)`
Validates the user's role, then persists and broadcasts a backstory update.
- **Emits**: `returnBackstory(backstoryDelta)` to other clients in the sheet room.

#### `createSheet(userId, sheetName)`
Creates a new blank sheet for a user and returns their updated sheet list.
- **Emits**: `updateSheetList(userSheets)`.

#### `addUserAccess(userId, sheetId)`
Grants a user access to a sheet. No response emitted.

#### `removeUserAccess(userRemoving, userToRemove, sheetId)`
Revokes a user's sheet access, then returns the requesting user's updated sheet list.
- **Emits**: `updateSheetList(userSheets)`.

### Campaigns

#### `connectToCampaign(userId, oldCampaignId, campaignId)`
Leaves the previous campaign room (if any), validates the session, joins the new campaign's room, and returns its shared data.
- **Emits**: `clearSheet` (if leaving a prior campaign), `returnCampaignShared(shared)`.

#### `updateCampaignShared(state, campaignId, csrfToken)`
Validates CSRF token, then persists and broadcasts shared campaign state. (Not currently emitted by the front end.)
- **Emits**: `returnCampaignShared(state)`; `csrfValidationFailed(...)` on CSRF failure.

#### `createCampaign(userId, campaignId)`
Creates a new blank campaign for a user and returns their updated campaign list.
- **Emits**: `returnCampaigns(campaigns)`.

#### `createCampaignFromTemplate(userId, campaignId, templateId)`
Creates a new campaign seeded from a template and returns the updated campaign list.
- **Emits**: `returnCampaigns(campaigns)`.

#### `addUserCampaignAccess(userId, campaignId)`
Grants a user `Read` access to a campaign. No response emitted.

#### `updateUserCampaignAccess(userId, campaignId, role)`
Updates a user's role on a campaign. No response emitted.

#### `removeUserCampaignAccess(userId, campaignId)`
Revokes a user's campaign access. No response emitted.

#### `addSheetCampaignAccess(sheetId, campaignId)`
Adds a sheet to a campaign. No response emitted.

#### `removeSheetCampaignAccess(sheetId, campaignId)`
Removes a sheet from a campaign. No response emitted.

### Constants

#### `getConstants()`
Fetches all constant reference data (metals, weapons, weapon upgrades, spells, armors, items).
- **Emits**: `updateConstants([metals, weapons, weaponUpgrades, spells, armors, items])`.

#### `newSpell(data)`
Adds a new spell to the constants store and broadcasts it to all connected clients.
- **Emits** (broadcast): `appendConstant('spells', data)`.

#### `newItem(data)`
Adds a new item to the constants store and broadcasts it to all connected clients.
- **Emits** (broadcast): `appendConstant('items', data)`.

#### `editItem(oldName, data)`
Replaces an existing item and broadcasts the change to all connected clients.
- **Emits** (broadcast): `changeConstant('items', oldName, data)`.

### Connection lifecycle

#### `disconnect()` (first handler)
Currently a no-op (see also the second `disconnect` handler below).

#### `disconnect()` (second handler)
Logs the disconnect but intentionally leaves the session intact so the user can reconnect (e.g. on page refresh) without re-authenticating.

## Helper functions

These are module-private (not exported) and support session tracking, rate limiting, CSRF, and
account lockout.

| Function | Purpose | Used in |
| --- | --- | --- |
| `parseCookies(cookieString)` | Parses a `Cookie` header string into a key/value object. | Not currently called from any event. |
| `storeSession(username, sessionId, socketId, clientIp, userAgent)` | Records a user's active session server-side (in-memory `activeSessions` map). | `checkSessionId`, `login`, `changePassword` |
| `validateSessionBinding(username, clientIp, userAgent)` | Confirms a request's IP/user-agent match the stored session (session fixation protection). | `checkSessionId` |
| `getSession(username)` | Retrieves the stored session record for a user. | `checkSessionId` |
| `clearSession(username)` | Removes a user's stored session. | `changePassword`, `logout` |
| `getClientIp(socket)` | Extracts the client IP from a socket's handshake/request. | `checkSessionId`, `login`, `changePassword` |
| `checkRateLimit(ip)` | Returns whether an IP is under the login rate limit (5 failed attempts / 15 min). | `login` |
| `recordLoginAttempt(ip, success)` | Logs a login attempt (success/failure) for an IP. | `login` |
| `getRemainingAttempts(ip)` | Returns how many login attempts remain before an IP is rate limited. | `login` |
| `generateCsrfToken(username, socketId)` | Issues (or reuses) a 24-hour CSRF token for a user. | `checkSessionId`, `login` |
| `validateCsrfToken(token, username)` | Validates a CSRF token against the stored token for a user. | `changePassword`, `updateSheet`, `updateCampaignShared` |
| `clearUserCsrfTokens(username)` | Clears a user's CSRF token (on logout). | `logout` |
| `checkAccountLockout(username)` | Returns active lockout info for a username, or `null` if not locked. | Called internally by `getAccountLockoutStatus`, not directly by an event. |
| `recordAccountLockoutAttempt(username)` | Logs a failed login attempt against a username; locks the account after 5 failures for 30 minutes. | `login` |
| `getAccountLockoutStatus(username)` | Returns `{ isLocked, failedAttempts, minutesRemaining }` for a username. | `login` |
| `clearAccountLockout(username)` | Clears an account's lockout state (on successful login). | `login`, `changePassword` |
