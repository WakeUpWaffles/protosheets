# Socket.IO Architecture & Protocol

This document describes the real-time communication layer that connects the Vue 3 frontend to the Node.js backend.

## Overview

The frontend and backend communicate via Socket.IO, a WebSocket library with fallbacks. All state changes (sheet edits, campaign updates, constants, user access control) flow through the socket.

**Data flow:**
```
Vue component → Pinia store (player.js) → socket.emit → index.js handler → 
  users.js / sheet.js / campaign.js / constant.js → Redis → 
  socket.to(room).emit back to all clients in room
```

## Server Setup

**Location**: [mwr-back-end/index.js](../mwr-back-end/index.js)

**HTTP Server** ([lines 126–131](../mwr-back-end/index.js#L126)):
```javascript
const httpServer = createServer((req, res) => {
  // Handles Tally webhook at POST /webhooks/tally-issue
  // Returns 404 for other routes
})
```

**Socket.IO Server** ([lines 133–143](../mwr-back-end/index.js#L133)):
```javascript
const io = new Server(httpServer, {
  cors: {
    origin: [
      "http://localhost:5173",
      "https://localhost:5173",
      "https://protosheets.com",
      "https://www.protosheets.com",
    ],
    credentials: true
  }
})
```

**Port**: `process.env.PORT || 3000` ([line 145](../mwr-back-end/index.js#L145))

**Notes on dependencies:**
- `http` module is used; no separate `express` server for WebSockets
- CORS whitelist includes localhost (dev) and production domains
- `credentials: true` required for httpOnly session cookies

## Authentication & Sessions

**Server-side session store** ([lines 147–162](../mwr-back-end/index.js#L147)):
```javascript
const activeSessions = new Map();

// username → { sessionId, socketId, clientIp, userAgent, timestamp }
```

Sessions are NOT set up via `io.use` middleware. Instead, each event handler that requires authentication calls `validateSession()` after receiving the request.

**When sessions are created:**
- `login` handler ([lines 556–589](../mwr-back-end/index.js#L556)) — creates a new session after password validation
- `checkSessionId` handler ([lines 450–480](../mwr-back-end/index.js#L450)) — retrieves an existing session from server-side storage

**socket properties set** (e.g., in `login` at [lines 578–580](../mwr-back-end/index.js#L578)):
```javascript
socket.sessionId = sessionId;     // UUID, server-side only
socket.username = trimmedUsername; // Username
storeSession(trimmedUsername, sessionId, socket.id, clientIp, userAgent);
```

**Which handlers validate sessions:**
- `checkSessionId` ([line 450](../mwr-back-end/index.js#L450))
- `connectToSheet` ([line 658](../mwr-back-end/index.js#L658))
- `connectToCampaign` ([line 676](../mwr-back-end/index.js#L676))
- `getSheet` ([line 691](../mwr-back-end/index.js#L691))

**Session fixation protection**:
- Sessions are bound to `clientIp` and `userAgent` ([line 186](../mwr-back-end/index.js#L186))
- `validateSessionBinding()` checks both before accepting the session
- Mismatches log a warning and reject the request

**On disconnect**:
- Sessions are **NOT** cleared ([line 854–859](../mwr-back-end/index.js#L854))
- This allows page refresh and reconnection without re-login
- Sessions are only cleared on explicit `logout` ([line 847–849](../mwr-back-end/index.js#L847))

## CSRF Protection

**Token generation & validation**: Lines [246–327](../mwr-back-end/index.js#L246)

Tokens are issued once per user and reused until expiration (24 hours). They survive page refresh and multiple operations.

**Token lifecycle:**
1. User logs in successfully → `generateCsrfToken()` issued → sent to frontend in `loginValid` event
2. Frontend stores in `localStorage.setItem('csrfToken', token)` ([mwr-front-end/src/utilities/socket.js](../mwr-front-end/src/utilities/socket.js#L280))
3. Protected operations include token as last argument: `socket.emit('updateSheet', ..., csrfToken)`
4. Backend validates: `validateCsrfToken(csrfToken, socket.username)`
5. On logout: `clearUserCsrfTokens(username)` removes token from server

**Protected handlers** (CSRF token validated):
- `changePassword` ([line 597](../mwr-back-end/index.js#L597)) — validates CSRF, then old password
- `updateSheet` ([line 708](../mwr-back-end/index.js#L708)) — validates CSRF before role check
- `updateCampaignShared` ([line 736](../mwr-back-end/index.js#L736)) — validates CSRF (no frontend emit currently)

**Error response** (same for all three):
```javascript
socket.emit('csrfValidationFailed', {
  error: 'Security validation failed',
  message: 'Your session may have expired. Please refresh the page and try again.'
});
```

## Rate Limiting & Account Lockout

**IP-based rate limiting** ([lines 205–240](../mwr-back-end/index.js#L205)):
- Threshold: 5 failed login attempts
- Window: 15 minutes
- Scope: By IP address (checked before password validation)
- Response: `loginRateLimited` event

**Account lockout** ([lines 329–439](../mwr-back-end/index.js#L329)):
- Threshold: 5 consecutive failed login attempts
- Duration: 30 minutes (after lockout activated)
- Scope: By username (separate from IP-based rate limiting)
- Response: `accountLocked` event
- Cleared on: successful login or successful password change

**Checking order** (in `login` handler):
1. Check account lockout first ([line 526](../mwr-back-end/index.js#L526))
2. Check IP rate limit ([line 536](../mwr-back-end/index.js#L536))
3. Validate password ([line 548](../mwr-back-end/index.js#L548))

## Rooms

**Room naming:**
- Sheet rooms: `sheetId` (e.g., `sheet1a2b3c4d`)
- Campaign rooms: `campaignId` (e.g., campaign name)

**Join/leave sequence** (`connectToSheet` example, [lines 654–668](../mwr-back-end/index.js#L654)):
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
- Client emits: `updateSheet`, `updateBackstory`, `updateCampaignShared`, `changePassword`
- Server responds to caller: `returnSheet`, `returnBackstory`, `returnCampaignShared`, `isChangePasswordSuccess`, or error (e.g., `csrfValidationFailed`)
- Server broadcasts to room: `returnSheet`, `returnBackstory`, `returnCampaignShared`

**Error response shapes:**
- CSRF error: `{ error: string, message: string }`
- Account lockout: `{ message: string, username: string, minutesRemaining: number, retryAfter: number }`
- Login invalid: `{ message: string, username?: string, remaining?: number, accountAttemptsRemaining?: number }`

## Frontend Client (`socket.js`)

**Location**: [mwr-front-end/src/utilities/socket.js](../mwr-front-end/src/utilities/socket.js)

**Single export**:
```javascript
export const socket = io(URL);
```

**URL selection**:
```javascript
const URL = process.env.NODE_ENV === "production" ? "https://api.protosheets.com" : "http://localhost:3000";
```

**Connect handler** ([lines 72–77](../mwr-front-end/src/utilities/socket.js#L72)):
```javascript
socket.on("connect", () => {
  userStore = useUserStore();
  playerStore = usePlayerStore();
  parserStore = useParserStore();
  constantStore = useConstantStore();
  socket.emit("getConstants");
});
```

**Disconnect/reconnect toasts** ([lines 79–93](../mwr-front-end/src/utilities/socket.js#L79)):
- `disconnect` → error toast: "Disconnected from Server"
- `reconnect` → success toast: "Reconnected to Server" (1.25 sec duration)
- Toast references use `getToast()` from [mwr-front-end/src/utilities/library.js](../mwr-front-end/src/utilities/library.js)

**Player store subscription** ([lines 33–68](../mwr-front-end/src/utilities/socket.js#L33)):
- Set up after first sheet loads (in `returnSheet` listener, [line 296](../mwr-front-end/src/utilities/socket.js#L296))
- Watches all mutations on `playerStore`
- Debounces full sheet updates: 250 ms min interval, 500 ms timeout
- Backstory updates: 500 ms timeout (separate debounce)
- Guard flag `isApplyingRemoteUpdate` prevents echo when applying remote updates
- CSRF token included with every `updateSheet` emit: `localStorage.getItem('csrfToken')`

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
| `checkSessionId` | App.vue (on mount) | session binding (IP + UA) | `loginValid` or `loginSessionInvalid` | — | `loginValid`, `loginSessionInvalid` |
| `login` | LoginModal | rate limit, account lockout, password | `loginValid`, `loginInvalid`, `loginRateLimited`, or `accountLocked` | — | `loginValid`, `loginInvalid`, `loginRateLimited`, `accountLocked` |
| `changePassword` | ChangePasswordModal | CSRF token, old password | `isChangePasswordSuccess` or `csrfValidationFailed` | — | `isChangePasswordSuccess`, `csrfValidationFailed` |
| `logout` | UserSettings | — | — | — | (none; session cleared server-side) |
| `connectToSheet` | SheetViewer | session validation | `returnSheet`, `clearSheet` | — | `returnSheet`, `clearSheet` |
| `getSheet` | SheetEditModal | session validation | `returnSheet` | — | `returnSheet` |
| `updateSheet` | player.js store (throttled) | CSRF token, role check | `csrfValidationFailed` | `returnSheet` to room | `returnSheet` (from room) |
| `updateBackstory` | player.js store (debounced) | role check (no CSRF yet) | — | `returnBackstory` to room | `returnBackstory` (from room) |
| `connectToCampaign` | CampaignViewer | session validation | `returnCampaignShared`, `clearSheet` | — | `returnCampaignShared`, `clearSheet` |
| `updateCampaignShared` | (no frontend code yet) | CSRF token | `csrfValidationFailed` | `returnCampaignShared` to room | `returnCampaignShared` (from room) |
| `createSheet` | CreateSheetModal | — | `updateSheetList` | — | `updateSheetList` |
| `createCampaign` | CreateCampaignModal | — | `returnCampaigns` | — | `returnCampaigns` |
| `createCampaignFromTemplate` | CreateCampaignModal | — | `returnCampaigns` | — | `returnCampaigns` |
| `addUserAccess` | ShareModal | — | — | — | (none) |
| `removeUserAccess` | ShareModal | — | `updateSheetList` | — | `updateSheetList` |
| `addUserCampaignAccess` | CampaignShareModal | — | — | — | (none) |
| `updateUserCampaignAccess` | CampaignShareModal | — | — | — | (none) |
| `removeUserCampaignAccess` | CampaignShareModal | — | — | — | (none) |
| `addSheetCampaignAccess` | CampaignConfigModal | — | — | — | (none) |
| `removeSheetCampaignAccess` | CampaignConfigModal | — | — | — | (none) |
| `getConstants` | socket.js (on connect) | — | `updateConstants` | — | `updateConstants` |
| `newSpell` | SpellModal | — | — | `appendConstant` to all | `appendConstant` (from all) |
| `newItem` | ItemModal | — | — | `appendConstant` to all | `appendConstant` (from all) |
| `editItem` | ItemEditModal | — | — | `changeConstant` to all | `changeConstant` (from all) |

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
   - If it's a major flow, create a flow doc in [docs/flows/](flows/) (sequence diagram + step list)

5. **Testing checklist**:
   - [ ] Handler validates session (if accessing user data)
   - [ ] Handler validates CSRF token (if mutating state)
   - [ ] Handler validates role (if accessing sheet/campaign)
   - [ ] Response event is received by client
   - [ ] Client listener updates correct store(s)
   - [ ] Broadcast to room reaches other clients (if applicable)
   - [ ] Error cases emit appropriate error event

---

**Last verified**: 2026-09-25 against [mwr-back-end/index.js](../mwr-back-end/index.js) (905 lines) and [mwr-front-end/src/utilities/socket.js](../mwr-front-end/src/utilities/socket.js) (338 lines)
