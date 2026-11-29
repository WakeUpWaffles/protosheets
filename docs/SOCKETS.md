# Socket.IO Architecture & Protocol

This document describes the real-time communication layer that connects the Vue 3 frontend to the Node.js backend.

## Overview

The frontend and backend communicate via Socket.IO, a WebSocket library with fallbacks. All state changes (sheet edits, campaign updates, constants, user access control) flow through the socket.

```mermaid
flowchart LR
  C[Vue component] --> S[Pinia store / socket.js]
  S --> IO[Socket.IO]
  IO --> H[index.js handler]
  H --> M[sheet.js / users.js / data-objects/campaign.js / constant.js]
  M --> R[(Redis)]
  H -. reply or room broadcast .-> IO
```

Per-event parameters and behavior are in [index.md](index.md).

## Server Setup

**Location**: [mwr-back-end/index.js](../mwr-back-end/index.js)

**HTTP Server** ([line 80](../mwr-back-end/index.js#L80)):
```javascript
const httpServer = createServer((req, res) => {
  // Handles Tally webhook at POST /webhooks/tally-issue
  // Returns 404 for other routes
})
```

**Socket.IO Server** ([lines 130–135](../mwr-back-end/index.js#L130)), with the origin whitelist chosen by `process.env.MWR_ENV` from `CORS_ORIGINS` ([lines 123–127](../mwr-back-end/index.js#L123)):
```javascript
const CORS_ORIGINS = {
  production: ["https://protosheets.com", "https://www.protosheets.com"],
  qa: ["https://qa.protosheets.com", "https://www.qa.protosheets.com"],
  development: ["http://localhost:5173", "https://localhost:5173"],
}

const io = new Server(httpServer, {
  cors: {
    origin: CORS_ORIGINS[process.env.MWR_ENV] ?? CORS_ORIGINS.development,
    credentials: true
  }
})
```

**Port**: `process.env.PORT || 3000` ([line 137](../mwr-back-end/index.js#L137)); the server starts listening at [line 970](../mwr-back-end/index.js#L970)

**Notes on dependencies:**
- `http` module is used; no separate `express` server for WebSockets
- Unused: `cors` ([line 1](../mwr-back-end/index.js#L1)) and `getUser` ([line 7](../mwr-back-end/index.js#L7)) are imported but never called; `parseCookies` ([line 144](../mwr-back-end/index.js#L144)) is defined but never called
- CORS whitelist depends on `MWR_ENV` (`production`, `qa`, or the `development` default)
- `credentials: true` required for httpOnly session cookies

## Authentication & Sessions

**Server-side session store** ([lines 139–195](../mwr-back-end/index.js#L139)):
```javascript
const activeSessions = new Map();

// username → { sessionId, socketId, clientIp, userAgent, timestamp }
```

Sessions are NOT set up via `io.use` middleware. Instead, each event handler that requires authentication calls `validateSession()` after receiving the request.

**When sessions are created:**
- `login` handler ([lines 555–578](../mwr-back-end/index.js#L555)) — creates a new session after password validation
- `checkSessionId` handler ([lines 474–513](../mwr-back-end/index.js#L474)) — retrieves an existing session from server-side storage
- `changePassword` handler ([lines 664–675](../mwr-back-end/index.js#L664)) — replaces the session after a successful change

**socket properties set** (e.g., in `login` at [lines 564–566](../mwr-back-end/index.js#L564)):
```javascript
socket.sessionId = sessionId;     // UUID, server-side only
socket.username = trimmedUsername; // Username
storeSession(trimmedUsername, sessionId, socket.id, clientIp, userAgent);
```

**Which handlers validate sessions:**
- `checkSessionId` ([line 474](../mwr-back-end/index.js#L474))
- `connectToSheet` ([line 682](../mwr-back-end/index.js#L682))
- `connectToCampaign` ([line 703](../mwr-back-end/index.js#L703))
- `getSheet` ([line 723](../mwr-back-end/index.js#L723))

Handlers that check a role use `validateRole(socket.username, ...)`: `updateSheet`, `updateBackstory`, `renameSheet`, and `addSheetCampaignAccess`.

**Session fixation protection**:
- Sessions are bound to `clientIp` and `userAgent` ([line 168](../mwr-back-end/index.js#L168))
- `validateSessionBinding()` checks both before accepting the session
- Mismatches log a warning and reject the request

**On disconnect**:
- Sessions are **NOT** cleared ([lines 960–966](../mwr-back-end/index.js#L960))
- This allows page refresh and reconnection without re-login
- Sessions are only cleared on explicit `logout` ([lines 948–958](../mwr-back-end/index.js#L948))

## CSRF Protection

**Token generation & validation**: Lines [262–342](../mwr-back-end/index.js#L262)

Tokens are issued once per user and reused until expiration (24 hours). They survive page refresh and multiple operations.

**Token lifecycle:**
1. User logs in successfully → `generateCsrfToken()` issued → sent to frontend in `loginValid` event
2. Frontend stores in `localStorage.setItem('csrfToken', token)` ([mwr-front-end/src/utilities/socket.js](../mwr-front-end/src/utilities/socket.js#L190))
3. Protected operations include token as last argument: `socket.emit('updateSheet', ..., csrfToken)`
4. Backend validates: `validateCsrfToken(csrfToken, socket.username)`
5. On logout: `clearUserCsrfTokens(username)` removes token from server

**Protected handlers** (CSRF token validated):
- `changePassword` ([line 624](../mwr-back-end/index.js#L624)) — validates CSRF, then old password
- `updateSheet` ([line 738](../mwr-back-end/index.js#L738)) — validates CSRF before role check; role is checked for `socket.username`, not the client-supplied `userId`
- `updateBackstory` ([line 766](../mwr-back-end/index.js#L766)) — validates CSRF before role check; role is checked for `socket.username`
- `renameSheet` ([line 791](../mwr-back-end/index.js#L791)) — validates CSRF before an Owner/DM role check for `socket.username`
- `updateCampaignShared` ([line 821](../mwr-back-end/index.js#L821)) — validates CSRF; emitted from the `currentCampaignShared` watcher in [App.vue](../mwr-front-end/src/App.vue#L108)

**Error response** (same for all five):
```javascript
socket.emit('csrfValidationFailed', {
  error: 'Security validation failed',
  message: 'Your session may have expired. Please refresh the page and try again.'
});
```

## Rate Limiting & Account Lockout

**IP-based rate limiting** ([lines 201–256](../mwr-back-end/index.js#L201)):
- Threshold: 5 failed login attempts
- Window: 15 minutes
- Scope: By IP address (checked before password validation)
- Response: `loginRateLimited` event

**Account lockout** ([lines 350–471](../mwr-back-end/index.js#L350)):
- Threshold: 5 consecutive failed login attempts
- Duration: 30 minutes (after lockout activated)
- Scope: By username (separate from IP-based rate limiting)
- Response: `accountLocked` event
- Cleared on: successful login or successful password change

**Checking order** (in `login` handler):
1. Check account lockout first ([line 530](../mwr-back-end/index.js#L530))
2. Check IP rate limit ([line 543](../mwr-back-end/index.js#L543))
3. Validate password ([line 555](../mwr-back-end/index.js#L555))

## Rooms

**Room naming:**
- Sheet rooms: `sheetId` (e.g., `sheet1a2b3c4d`)
- Campaign rooms: the campaign **name**, not its `id` (`connectToCampaign` joins `campaignId` as sent by the client, which is `campaign.name`)

**Join/leave sequence** (`connectToSheet` example, [lines 682–701](../mwr-back-end/index.js#L682)):
```javascript
socket.on("connectToSheet", async (userId, oldSheetId, sheetId) => {
  if(oldSheetId !== ""){
    await socket.leave(oldSheetId);  // Leave old room
    socket.emit("clearSheet");       // Clear local state
  }
  // Validate session
  // socket.join(sheetId);            // Join new room
  // getSheet(userId, sheetId).then(sheetInfo => {
  //   socket.emit("returnSheet", sheetInfo[0]);
  // });
});
```

**Events that broadcast to rooms:**
- `returnSheet` — to sheet room, sent by `updateSheet` handler via `socket.to(state.id).emit`
- `returnBackstory` — to sheet room, sent by `updateBackstory` handler via `socket.to(sheetId).emit`
- `returnSheetName` — to sheet room (and the caller), sent by `renameSheet` handler
- `returnCampaignShared` — to campaign room, sent by `updateCampaignShared` handler via `socket.to(campaignId).emit`

**Events that broadcast to all clients:**
- `appendConstant` — broadcast via `io.emit` (new spell/item)
- `changeConstant` — broadcast via `io.emit` (edited item)

## Messaging Conventions

**Three send patterns:**

1. **To caller only** (acknowledgment or fetch response):
   ```javascript
   socket.emit('returnSheet', sheetData);
   socket.emit('loginValid', userInfo, sheets, csrfToken);
   ```

2. **To room except sender** (collaborative update):
   ```javascript
   socket.to(sheetId).emit('returnSheet', updatedState);
   ```

3. **To all clients** (global update):
   ```javascript
   io.emit('appendConstant', 'spells', newSpellData);
   ```

**Ack callbacks:**
- NOT currently used; all responses are via separate events

**Request → reply-event convention:**
- Client emits: `updateSheet`, `updateBackstory`, `renameSheet`, `updateCampaignShared`, `changePassword` (all CSRF-protected)
- Server responds to caller: `isChangePasswordSuccess` (for `changePassword`), `returnSheetName` and `updateSheetList` (for `renameSheet`), or an error event (`csrfValidationFailed`, `roleValidationFailed`). `updateSheet`, `updateBackstory` and `updateCampaignShared` send nothing back to the caller on success.
- Server broadcasts to room: `returnSheet`, `returnBackstory`, `returnSheetName`, `returnCampaignShared`

**Error response shapes:**
- CSRF error: `{ error: string, message: string }`
- Role error (`roleValidationFailed`): `{ error: string, message: string }`
- Account lockout: `{ message: string, username: string, minutesRemaining: number, retryAfter: number }`
- Login invalid: `{ message: string, username?: string, remaining?: number, accountAttemptsRemaining?: number }`

## Frontend Client (`socket.js`)

**Location**: [mwr-front-end/src/utilities/socket.js](../mwr-front-end/src/utilities/socket.js)

**Single export**:
```javascript
export const socket = io(URL);
```

**URL selection** ([lines 15–21](../mwr-front-end/src/utilities/socket.js#L15)), keyed by the build-time `MWR_ENV` constant:
```javascript
const API_URLS = {
    development: "http://localhost:3000",
    qa: "https://api.qa.protosheets.com",
    production: "https://api.protosheets.com",
};
const URL = API_URLS[MWR_ENV] ?? API_URLS.development;
```

**Connect handler** ([lines 152–160](../mwr-front-end/src/utilities/socket.js#L152)):
```javascript
socket.on("connect", () => {
  userStore = useUserStore();
  playerStore = usePlayerStore();
  parserStore = useParserStore();
  constantStore = useConstantStore();
  socket.emit("getConstants");
});
```

**Disconnect/reconnect toasts** ([lines 162–184](../mwr-front-end/src/utilities/socket.js#L162)):
- `disconnect` → error toast: "Disconnected from Server", skipped when the page is unloading (`beforeunload`/`pageshow` flag) or the reason is `io client disconnect`
- `socket.io.on('reconnect')` → dismisses the error toast and shows success toast "Reconnected to Server" (1.25 sec duration); does nothing if no disconnect toast was shown
- Toast references use `getToast()` from [mwr-front-end/src/utilities/library.js](../mwr-front-end/src/utilities/library.js)

**Player store subscription** (`setupPlayerStoreSubscription`, [lines 97–148](../mwr-front-end/src/utilities/socket.js#L97)):
- Set up after first sheet loads (in `returnSheet` listener, [line 332](../mwr-front-end/src/utilities/socket.js#L332))
- Watches all mutations on `playerStore`; returns early while `isApplyingRemoteUpdate` is set or no sheet is loaded (`state.id` empty)
- Full sheet updates: emitted immediately when more than 250 ms have passed since the last send, otherwise one 500 ms trailing timer is scheduled
- Backstory updates: separate 500 ms debounce
- `canSaveSheet()` ([line 63](../mwr-front-end/src/utilities/socket.js#L63)) suppresses emits when the current sheet role is `Read`
- `flushPendingSheetUpdate()` ([line 71](../mwr-front-end/src/utilities/socket.js#L71)) sends any pending edit immediately; called before switching sheets or campaigns and on logout (`SheetList.vue`, `CampaignItem.vue`, `CampaignEditModal.vue`, `App.vue`)
- Guard flag `isApplyingRemoteUpdate` is set around remote writes in the `returnSheet`, `returnSheetName` and `returnBackstory` listeners
- CSRF token included with every `updateSheet` and `updateBackstory` emit: `localStorage.getItem('csrfToken')`
- `suppressCampaignSharedSync` ([library.js](../mwr-front-end/src/utilities/library.js#L9)) guards the `currentCampaignShared` watcher in [App.vue](../mwr-front-end/src/App.vue#L108)

**Sheet names on the client:** the home-page sheet list is `userStore.sheets` (`{ id, name, role }`), rebuilt from `sheetName` by the `loginValid` ([line 191](../mwr-front-end/src/utilities/socket.js#L191)) and `updateSheetList` ([line 287](../mwr-front-end/src/utilities/socket.js#L287)) listeners. The `returnSheetName` listener ([line 343](../mwr-front-end/src/utilities/socket.js#L343)) updates `playerStore.sheetName` only when `playerStore.id` matches.

**CSRF token storage**:
```javascript
localStorage.setItem('csrfToken', csrfToken);  // Set on login
const csrfToken = localStorage.getItem('csrfToken');  // Retrieve on update
```

**Polling helpers in stores:**
- None currently implemented; all updates are event-driven

## Event Matrix

| Client emit | Sent from | Server handler checks | Server response to caller | Room broadcast | Client listener |
|---|---|---|---|---|---|
| `checkSessionId` | App.vue, HomePage.vue (on mount) | session binding (IP + UA) | `loginValid` or `loginSessionInvalid` | — | `loginValid`, `loginSessionInvalid` |
| `login` | App.vue | rate limit, account lockout, password | `loginValid`, `loginInvalid`, `loginRateLimited`, or `accountLocked` | — | `loginValid`, `loginInvalid`, `loginRateLimited`, `accountLocked` |
| `changePassword` | ChangePasswordModal | CSRF token, old password | `isChangePasswordSuccess` or `csrfValidationFailed` | — | `isChangePasswordSuccess`, `csrfValidationFailed` |
| `logout` | App.vue | — | — | — | (none; session cleared server-side) |
| `connectToSheet` | SheetList.vue | session validation | `returnSheet`, `clearSheet` | — | `returnSheet`, `clearSheet` |
| `getSheet` | SheetEditModal | session validation | `returnSheet` | — | `returnSheet` |
| `updateSheet` | socket.js subscription (throttled), `flushPendingSheetUpdate` | CSRF token, role check (`socket.username`) | `csrfValidationFailed`, `roleValidationFailed` | `returnSheet` to room (the received `state`, with `sheetName` replaced by the stored name) | `returnSheet` (from room) |
| `updateBackstory` | socket.js subscription (debounced), `flushPendingSheetUpdate` | CSRF token, role check (`socket.username`) | `csrfValidationFailed`, `roleValidationFailed` | `returnBackstory` to room | `returnBackstory` (from room) |
| `renameSheet` | SheetEditModal | CSRF token, role check (Owner/DM) | `csrfValidationFailed`, `roleValidationFailed`, `returnSheetName`, `updateSheetList` | `returnSheetName` to room | `returnSheetName` (from room) |
| `connectToCampaign` | CampaignItem.vue, CampaignEditModal.vue | session validation | `returnCampaignShared`, `clearSheet` | — | `returnCampaignShared`, `clearSheet` |
| `updateCampaignShared` | App.vue (`currentCampaignShared` watcher) | CSRF token | `csrfValidationFailed` | `returnCampaignShared` to room | `returnCampaignShared` (from room) |
| `createSheet` | CreateSheetModal | — | `updateSheetList` | — | `updateSheetList` |
| `createCampaign` | CreateCampaignModal | — | `returnCampaigns` | — | `returnCampaigns` |
| `createCampaignFromTemplate` | CreateCampaignModal | — | `returnCampaigns` | — | `returnCampaigns` |
| `addUserAccess` | SheetEditModal | — | — | — | (none) |
| `removeUserAccess` | SheetEditModal | — | `updateSheetList` | — | `updateSheetList` |
| `addUserCampaignAccess` | CampaignEditModal | — | — | — | (none) |
| `updateUserCampaignAccess` | CampaignEditModal | — | — | — | (none) |
| `removeUserCampaignAccess` | CampaignEditModal | — | — | — | (none) |
| `addSheetCampaignAccess` | CampaignEditModal (pasted sheet ID) | `validateRole` Owner/DM/Edit/Read on the sheet for `socket.username`; campaign must exist; duplicate IDs ignored | `roleValidationFailed` | — | (none) |
| `removeSheetCampaignAccess` | CampaignEditModal | — | — | — | (none) |
| `disconnect` | (Socket.IO built-in) | — | — | — | `disconnect` toast (see [reconnect.md](flows/reconnect.md)) |
| `getConstants` | socket.js (on connect) | — | `updateConstants` | — | `updateConstants` |
| `newSpell` | CreateSpellModal | — | — | `appendConstant` to all | `appendConstant` (from all) |
| `newItem` | AddItemModal | — | — | `appendConstant` to all | `appendConstant` (from all) |
| `newWeapon` | WeaponCreateModal | CSRF token, logged-in user; server-side schema validation and unique name | `csrfValidationFailed`, `weaponCreateFailed` | `appendConstant` to all | `appendConstant` (from all), `weaponCreateFailed` toast |
| `editItem` | ItemDisplayModalPanel | — | — | `changeConstant` to all | `changeConstant` (from all) |

**Server-emitted events without client listeners:**
- None currently identified

**Client listeners without matching emitters:**
- `loginLocked` — never emitted (superseded by `accountLocked`)

## Adding a New Socket Event

1. **Create backend handler** in [mwr-back-end/index.js](../mwr-back-end/index.js) inside `io.on('connection', ...)`
   - Location: Pick appropriate section (auth, sheets, campaigns, constants)
   - Validation: Call `validateSession()` if accessing user data; call `validateRole()` if checking sheet/campaign permissions; call `validateCsrfToken()` if state-changing
   - Response: Emit a clearly-named reply event (e.g., `returnXyz`) to the caller via `socket.emit()`
   - Broadcast: Use `socket.to(room).emit()` if other clients need the update (most sheet/campaign updates)

2. **Create frontend listener** in [mwr-front-end/src/utilities/socket.js](../mwr-front-end/src/utilities/socket.js)
   - Add `socket.on('eventName', (data) => { ... })` listener
   - Update relevant Pinia store(s) with `store.$patch()`

3. **From Vue component**: Emit the event
   - Call `socket.emit('eventName', ...args)`
   - Include CSRF token as last arg for protected operations

4. **Update documentation**:
   - Add the event to [docs/index.md](index.md) (one section per event type)
   - Add row to Event Matrix (above)
   - If it's a major flow, create a flow doc in [docs/flows/](flows/) (sequence diagram + step list), for example [sheet-rename.md](flows/sheet-rename.md)

5. **Testing checklist**:
   - [ ] Handler validates session (if accessing user data)
   - [ ] Handler validates CSRF token (if mutating state)
   - [ ] Handler validates role (if accessing sheet/campaign)
   - [ ] Response event is received by client
   - [ ] Client listener updates correct store(s)
   - [ ] Broadcast to room reaches other clients (if applicable)
   - [ ] Error cases emit appropriate error event

---

**Last verified**: 2026-11-21 against [mwr-back-end/index.js](../mwr-back-end/index.js) and [mwr-front-end/src/utilities/socket.js](../mwr-front-end/src/utilities/socket.js)
