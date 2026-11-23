# Socket.IO Server (`mwr-back-end/index.js`)

## Overview

This file is the Socket.IO server entry point for MythWeavers. It registers Socket.IO event handlers inline inside `io.on('connection', ...)` rather than exporting named functions, which is why it is hand-documented rather than auto-generated via `jsdoc2md`.

The server handles real-time bidirectional communication for:
- **Authentication & session management** — login, session validation, password changes, logout
- **Character sheet operations** — CRUD, backstory updates, user access control
- **Campaign management** — create, update, configure, manage participant access
- **Game constants** — spells, items, weapons, armors, metals, upgrades
- **Security mechanisms** — CSRF token generation and validation, account lockout, rate limiting, session fixation protection

## Socket.IO Events

### Authentication & Sessions

#### `checkSessionId`
- **Parameters:** `username` (string)
- **What it does:** Validates an existing session (from browser cookie) on app startup or page refresh. Checks session binding (IP + user-agent) for session fixation protection. If valid, emits user info, sheets, campaigns, and a fresh CSRF token.
- **Emits back to client:**
  - `loginValid` — session is valid; includes user info, sheets, and CSRF token
  - `loginSessionInvalid` — session expired, invalid, or binding mismatch

#### `login`
- **Parameters:** `username` (string), `password` (string)
- **What it does:** Authenticates a user with username and password. Checks account lockout and IP-based rate limiting before validating credentials. On success, creates a new session, clears any account lockout, and returns user info, sheets, campaigns, and a CSRF token. On failure, records the attempt and may trigger account lockout.
- **Emits back to client:**
  - `loginValid` — login successful
  - `loginInvalid` — invalid credentials; includes IP rate-limit and account lockout attempt counts
  - `loginRateLimited` — IP-based rate limit exceeded (15-minute window)
  - `accountLocked` — account locked after too many failed attempts (30-minute lockout)

#### `changePassword`
- **Parameters:** `username` (string), `oldPassword` (string), `newPassword` (string), `csrfToken` (string)
- **What it does:** Changes a user's password. Validates CSRF token first, then validates the old password before allowing the change. On success, invalidates the old session and creates a new one to keep the user logged in. Clears account lockout on successful password change.
- **Emits back to client:**
  - `isChangePasswordSuccess` — includes `{ success, error, requirements }` object
  - `csrfValidationFailed` — CSRF token was invalid or expired

#### `logout`
- **Parameters:** none
- **What it does:** Clears the user's session and CSRF tokens from server-side storage, forcing re-login on the next connection.
- **Emits back to client:** none

#### `disconnect`
- **Parameters:** none
- **What it does:** Handles socket disconnection. Does NOT clear the session — this allows page refresh and reconnection without requiring re-login. Sessions are only cleared on explicit logout.
- **Emits back to client:** none (built-in Socket.IO event)

### Sheets

#### `connectToSheet`
- **Parameters:** `userId` (string), `oldSheetId` (string), `sheetId` (string)
- **What it does:** Joins a socket to a sheet's broadcast room and fetches the sheet data. Leaves the old sheet if provided. Validates session before allowing access.
- **Emits back to client:**
  - `returnSheet` — the sheet data
  - `clearSheet` — if leaving an old sheet

#### `getSheet`
- **Parameters:** `userId` (string), `sheetId` (string)
- **What it does:** Fetches sheet data without joining the room. Validates session first.
- **Emits back to client:**
  - `returnSheet` — the sheet data

#### `updateSheet`
- **Parameters:** `state` (object), `userId` (string), `csrfToken` (string)
- **What it does:** Updates sheet data. Validates CSRF token, then checks the role (Owner, DM, or Edit) of `socket.username`; the `userId` parameter is ignored. `sheet.js` `updateSheet` reads the stored sheet, overwrites `state.sheetName` with the stored name, and writes the whole `state` object back, so renames only happen through `renameSheet`. Every other field, including `accessableBy`, is taken from the client (see [KNOWN_ISSUES.md](KNOWN_ISSUES.md)). On success, broadcasts `state` to all other clients in the room.
- **Emits back to client:**
  - `csrfValidationFailed` — CSRF token invalid or expired
  - `roleValidationFailed` — user lacks Owner/DM/Edit role
- **Broadcasts to room:**
  - `returnSheet` — the received `state` with the stored `sheetName` (via `socket.to(state.id).emit`)

#### `updateBackstory`
- **Parameters:** `backstoryDelta` (object), `sheetId` (string), `userId` (string), `csrfToken` (string)
- **What it does:** Updates a sheet's backstory. Validates CSRF token, then the role (Owner, DM, or Edit) of `socket.username` (the `userId` parameter is ignored), before applying the change. Broadcasts the update to other clients.
- **Emits back to client:**
  - `csrfValidationFailed` — CSRF token invalid or expired
  - `roleValidationFailed` — user lacks Owner/DM/Edit role
- **Broadcasts to room:**
  - `returnBackstory` — the backstory delta (via `socket.to(sheetId).emit`)

#### `renameSheet`
- **Parameters:** `sheetId` (string), `newName` (string), `csrfToken` (string)
- **What it does:** Renames a sheet (trimmed, 1-100 characters; invalid input is dropped with no reply). Validates CSRF token, then requires the Owner or DM role for `socket.username`. `renameSheet` in `sheet.js` writes only `sheetName`; `updateSheet` keeps the stored name so stale clients cannot revert it. Emitted from `SheetEditModal.vue`.
- **Emits back to client:**
  - `csrfValidationFailed` — CSRF token invalid or expired
  - `roleValidationFailed` — user lacks Owner/DM role
  - `returnSheetName` — `(sheetId, name)` for the caller
  - `updateSheetList` — the caller's updated sheet list
- **Broadcasts to room:**
  - `returnSheetName` — `(sheetId, name)` (via `socket.to(sheetId).emit`)

#### `createSheet`
- **Parameters:** `userId` (string), `sheetName` (string)
- **What it does:** Creates a new sheet for the user and returns the updated sheet list.
- **Emits back to client:**
  - `updateSheetList` — the user's updated sheet list

#### `addUserAccess`
- **Parameters:** `userId` (string), `sheetId` (string)
- **What it does:** Grants a user access to a sheet.
- **Emits back to client:** none

#### `removeUserAccess`
- **Parameters:** `userRemoving` (string), `userToRemove` (string), `sheetId` (string)
- **What it does:** Removes a user's access to a sheet and returns the updated sheet list to the user performing the removal.
- **Emits back to client:**
  - `updateSheetList` — the updated sheet list for `userRemoving`

### Campaigns

#### `connectToCampaign`
- **Parameters:** `userId` (string), `oldCampaignId` (string), `campaignId` (string)
- **What it does:** Joins a socket to a campaign's broadcast room and fetches the shared campaign state. Leaves the old campaign if provided. Validates session before allowing access.
- **Emits back to client:**
  - `returnCampaignShared` — the campaign's shared state
  - `clearSheet` — if leaving an old campaign

#### `createCampaign`
- **Parameters:** `userId` (string), `campaignId` (string)
- **What it does:** Creates a new campaign and returns the user's updated campaign list.
- **Emits back to client:**
  - `returnCampaigns` — the user's updated campaign list

#### `createCampaignFromTemplate`
- **Parameters:** `userId` (string), `campaignId` (string), `templateId` (string)
- **What it does:** Creates a new campaign from a template and returns the user's updated campaign list.
- **Emits back to client:**
  - `returnCampaigns` — the user's updated campaign list

#### `updateCampaignShared`
- **Parameters:** `state` (object), `campaignId` (string), `csrfToken` (string)
- **What it does:** Updates a campaign's shared state (e.g., visible properties to all participants). Validates CSRF token. Broadcasts the update to all clients in the campaign room.
- **Emits back to client:**
  - `csrfValidationFailed` — CSRF token invalid or expired
- **Broadcasts to room:**
  - `returnCampaignShared` — updated campaign shared state (via `socket.to(campaignId).emit`)

#### `addUserCampaignAccess`
- **Parameters:** `userId` (string), `campaignId` (string)
- **What it does:** Grants a user access to a campaign.
- **Emits back to client:** none

#### `updateUserCampaignAccess`
- **Parameters:** `userId` (string), `campaignId` (string), `role` (string)
- **What it does:** Updates a user's role in a campaign.
- **Emits back to client:** none

#### `removeUserCampaignAccess`
- **Parameters:** `userId` (string), `campaignId` (string)
- **What it does:** Removes a user's access to a campaign.
- **Emits back to client:** none

#### `addSheetCampaignAccess`
- **Parameters:** `sheetId` (string), `campaignId` (string)
- **What it does:** Adds a sheet to a campaign. `campaign.sheets` stores sheet IDs (the user pastes the ID copied from `SheetEditModal.vue`). The sheet must exist and `socket.username` must have any role on it, and the campaign must exist; duplicates are ignored. No campaign role or CSRF check is made.
- **Emits back to client:**
  - `roleValidationFailed` — sheet ID not found or not accessible to the user

#### `removeSheetCampaignAccess`
- **Parameters:** `sheetId` (string), `campaignId` (string)
- **What it does:** Removes a sheet ID from a campaign's `sheets` list. No session, role or CSRF check is made.
- **Emits back to client:** none

### Constants

#### `getConstants`
- **Parameters:** none
- **What it does:** Fetches all game constants (metals, weapons, weapon upgrades, spells, armors, items) and returns them in a single response.
- **Emits back to client:**
  - `updateConstants` — an array containing all constant types in order: `[metals, weapons, upgrades, spells, armors, items]`

#### `newSpell`
- **Parameters:** `data` (object)
- **What it does:** Adds a new spell to the constants database.
- **Broadcasts:**
  - `appendConstant` — broadcasts to all connected clients (via `io.emit`)

#### `newItem`
- **Parameters:** `data` (object)
- **What it does:** Adds a new item to the constants database.
- **Broadcasts:**
  - `appendConstant` — broadcasts to all connected clients (via `io.emit`)

#### `newWeapon`
- **Parameters:** `data` (object: `name`, `weaponType` and `attackType` (free text, same character rules as `name`), `baseDieRoll` 4-12, `baseDieCount` 1-10, `damageType`, `properties` string[], `acceptedTypes` string[]), `csrfToken` (string)
- **What it does:** Validates the payload, rejects duplicate names (case-insensitive), and adds a new weapon to the constants database. Requires a logged-in user and a valid CSRF token.
- **Emits back to client:**
  - `csrfValidationFailed` — invalid CSRF token or not logged in
  - `weaponCreateFailed` — `{ message }` for invalid data or a duplicate name
- **Broadcasts:**
  - `appendConstant` — broadcasts to all connected clients (via `io.emit`)

#### `editItem`
- **Parameters:** `oldName` (string), `data` (object)
- **What it does:** Edits an existing item in the constants database.
- **Broadcasts:**
  - `changeConstant` — broadcasts to all connected clients (via `io.emit`)

## Helper Functions

| Function | Purpose | Used In |
|----------|---------|---------|
| `parseCookies(cookieString)` | Parses cookies from socket handshake headers into a key-value object. | (internal helper, not directly used in event handlers) |
| `storeSession(username, sessionId, socketId, clientIp, userAgent)` | Stores a session server-side with IP and user-agent binding for session fixation protection. Maps username to session metadata. | `login`, `changePassword`, `checkSessionId` |
| `validateSessionBinding(username, clientIp, userAgent)` | Validates that the stored session's IP and user-agent match the current request. Prevents session hijacking. | `checkSessionId` |
| `getSession(username)` | Retrieves session data for a user from server-side storage. | `checkSessionId` |
| `clearSession(username)` | Removes a user's session from server-side storage. | `logout`, `changePassword` |
| `getClientIp(socket)` | Extracts the client's IP address from the socket, checking the connection's remote address and the x-forwarded-for header. | `login`, `changePassword`, `checkSessionId`, `connectToSheet`, `connectToCampaign`, `getSheet` |
| `checkRateLimit(ip)` | Checks if an IP has exceeded the login attempt rate limit (5 failed attempts in 15 minutes). | `login` |
| `recordLoginAttempt(ip, success)` | Records a login attempt (success or failure) for an IP. Used to enforce rate limiting. | `login` |
| `getRemainingAttempts(ip)` | Returns the number of remaining login attempts for an IP before rate limiting kicks in. | `login` |
| `generateCsrfToken(username, socketId)` | Generates a new CSRF token for a user or reuses an existing valid token (24-hour validity). Tokens survive page refresh and multiple operations. | `login`, `changePassword`, `checkSessionId` |
| `validateCsrfToken(token, username)` | Validates a CSRF token for a user, checking expiration and token match. | `changePassword`, `updateSheet`, `updateBackstory`, `renameSheet`, `updateCampaignShared` |
| `clearUserCsrfTokens(username)` | Clears all CSRF tokens for a user on logout. | `logout` |
| `checkAccountLockout(username)` | Checks if an account is currently locked due to too many failed login attempts. Returns lockout info if active, null otherwise. | `recordAccountLockoutAttempt`, `getAccountLockoutStatus` |
| `recordAccountLockoutAttempt(username)` | Records a failed login attempt for an account. Triggers a 30-minute lockout after 5 consecutive failures. | `login` |
| `getAccountLockoutStatus(username)` | Returns account lockout status including whether locked, attempt count, and minutes remaining. | `login` |
| `clearAccountLockout(username)` | Clears account lockout on successful login or successful password change. | `login`, `changePassword` |