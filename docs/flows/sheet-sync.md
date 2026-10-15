# Sheet Sync Flow

Real-time character sheet updates across multiple connected clients.

## Summary

When a user opens a sheet, the frontend joins a Socket.IO room named after the sheet ID and fetches initial data. As the user edits (changes scores, inventory, backstory, etc.), the frontend's Pinia store subscription automatically debounces and emits updates to the server. The server validates the user's role, updates Redis, and broadcasts the change to all other clients in the room. Remote updates trigger an echo guard to prevent re-broadcasting the same change back to the sender.

## Sequence Diagram

```mermaid
sequenceDiagram
  participant User1 (DM)
  participant socket.js (Client 1)
  participant store (Player Store)
  participant Server (index.js)
  participant sheet.js
  participant Redis
  participant Other Clients

  User1 ->> socket.js: Navigate to sheet
  socket.js ->> Server: emit connectToSheet(userId, oldSheetId, sheetId)
  
  Server ->> Server: Validate session + permissions
  Server ->> Server: socket.join(sheetId)
  
  Server ->> sheet.js: getSheet(userId, sheetId)
  sheet.js ->> Redis: GET sheets[?(@.id == sheetId)]
  Redis -->> sheet.js: Sheet data object
  sheet.js -->> Server: Return sheet
  
  Server ->> socket.js: emit returnSheet(sheetData)
  socket.js ->> store: $patch(sheetData)
  store ->> socket.js: Set up subscription (on first load)
  
  alt Later: User edits HP
    User1 ->> store: playerStore.coreInfo.hp = 50
    store ->> socket.js: Subscription fires (mutation)
    socket.js ->> socket.js: Check debounce timers<br/>(250ms min, 500ms max)
    
    rect rgb(150, 200, 255)
      Note over socket.js: Debounce: Wait 500ms for more edits
    end
    
    socket.js ->> Server: emit updateSheet(state, userId, csrfToken)
    
    Server ->> Server: Validate CSRF token
    Server ->> Server: Validate user role (Owner/DM/Edit)
    Server ->> sheet.js: updateSheet(state)
    sheet.js ->> Redis: Read stored sheet (keep id + accessableBy)
    sheet.js ->> Redis: JSON.SET sheets[?(@.id == sheetId)] = merged sheet
    Redis -->> sheet.js: Success
    sheet.js -->> Server: Return saved sheet
    
    Server ->> Other Clients: emit returnSheet(saved)<br/>to room (via socket.to())
    Other Clients ->> store: Apply remote update<br/>$patch(state)
    
  else User edits backstory
    User1 ->> store: playerStore.Backstory = "..."
    store ->> socket.js: Subscription fires<br/>(mutation type: updateBackstoryLocal)
    
    socket.js ->> socket.js: Skip full sheet update<br/>Backstory has separate debounce
    
    rect rgb(150, 200, 255)
      Note over socket.js: Backstory debounce: 500ms
    end
    
    socket.js ->> Server: emit updateBackstory(backstoryDelta, sheetId, userId, csrfToken)
    
    Server ->> Server: Validate CSRF token
    Server ->> Server: Validate user role (Owner/DM/Edit)
    Server ->> sheet.js: updateBackstory(sheetId, backstoryDelta)
    sheet.js ->> Redis: JSON.SET sheets[?(@.id == sheetId)].Backstory = delta
    Redis -->> sheet.js: Success
    sheet.js -->> Server: Return success
    
    Server ->> Other Clients: emit returnBackstory(backstoryDelta)<br/>to room (via socket.to())
    Other Clients ->> store: playerStore.Backstory = backstoryDelta
  end

  User1 ->> socket.js: Navigate away / close sheet
  socket.js ->> Server: emit connectToSheet(userId, sheetId, "")
  Server ->> Server: socket.leave(sheetId)
  Server ->> socket.js: emit clearSheet
  socket.js ->> store: playerStore.$reset()
```

## Steps

### 1. User navigates to a sheet
- Component: [mwr-front-end/src/components/sheets/hud/SheetHud.vue](../../mwr-front-end/src/components/sheets/hud/SheetHud.vue) or similar
- Action: Emit `connectToSheet` to join the room and fetch data

### 2. Client emits `connectToSheet`
- Call location: Component or route guard
- Parameters: `userId` (username), `oldSheetId` (previous sheet, empty on first load), `sheetId` (sheet ID to connect to)

### 3. Server validates session and joins room
- Handler: [mwr-back-end/index.js](../../mwr-back-end/index.js#L680) lines 680–699
- Validates session via `validateSession(userId, sessionId, clientIp, userAgent)`
- Leaves old room if `oldSheetId !== ""`
- Joins new room: `socket.join(sheetId)`

### 4. Server fetches sheet data from Redis
- Call: [mwr-back-end/sheet.js](../../mwr-back-end/sheet.js) `getSheet(userId, sheetId)`
- Query: Redis key `sheets`, JSONPath filter for matching `id`
- Returns: Full sheet object (all properties: coreInfo, playerInfo, scores, inventory, spells, etc.)

### 5. Server emits sheet to client
- Emit: `returnSheet` with full sheet object

### 6. Client receives and applies sheet data
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L257) lines 257–293
- Check: If data changed (prevent unnecessary patch)
- Update: `playerStore.$patch(data)` to apply all properties
- Set up subscription: `setupPlayerStoreSubscription()` on first load only

### 7. Set up debounced subscription
- Location: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L59) lines 59–101
- Watches: All mutations on `playerStore` via `playerStore.$subscribe()`
- Debounce: 
  - Min interval: 250 ms (skip emit if last update < 250 ms ago)
  - Max interval: 500 ms (force emit after 500 ms of activity)
- Guard: `isApplyingRemoteUpdate` flag prevents echo when applying remote updates

### 8a. User edits sheet (e.g., HP, inventory, spells)
- Action: Update any property on `playerStore`
- Example: `playerStore.coreInfo.hp = 50`

### 8b. Subscription fires (non-backstory mutation)
- Condition: Mutation type is NOT `updateBackstoryLocal`
- Debounce logic:
  - If `new Date() - lastUpdateTime > 250 ms`: Emit immediately, reset timer
  - Else if no timeout pending: Schedule emit in 500 ms, check for more edits
  - Else: Timeout already pending, just return

### 8c. Client emits `updateSheet`
- Call: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L84) (immediate path) and [L98](../../mwr-front-end/src/utilities/socket.js#L98) (timeout path)
- Parameters: `state` (full playerStore state), `userId`, `csrfToken` (from localStorage)
- The echo guard is only set when applying remote data (`returnSheet`/`returnBackstory`), not around local emits

### 9. Server validates CSRF and role
- Handler: [mwr-back-end/index.js](../../mwr-back-end/index.js#L736) lines 736–762
- Validate CSRF: `validateCsrfToken(csrfToken, socket.username)`
- Validate role: `validateRole(socket.username, state?.id, ['Owner', 'DM', 'Edit'])` (the client-supplied `userId` is ignored); `validateRole` rejects IDs that fail `validateInputFormat`
- If CSRF fails: Emit `csrfValidationFailed` and return
- If role check fails: Emit `roleValidationFailed` and return

### 10. Server updates Redis
- Call: [mwr-back-end/sheet.js](../../mwr-back-end/sheet.js#L82) `updateSheet(state)`
- Loads the stored sheet with `getSheet`, then writes `{ ...state, id: stored.id, accessableBy: stored.accessableBy }`; the client cannot change `id` or `accessableBy`
- Update: Redis key `sheets`, `JSON.SET` of the merged sheet; returns the saved sheet, or `false` if the id is invalid, the sheet does not exist, or Redis fails

### 11. Server broadcasts to room
- Emit: `socket.to(saved.id).emit('returnSheet', saved)` (the saved sheet, not the client's copy)
- Scope: All clients in room except sender

### 12. Other clients receive remote update
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L257) — `returnSheet` listener
- Guard: Set `isApplyingRemoteUpdate = true` before patching
- Update: `playerStore.$patch(data)`
- Guard: Promise.resolve() callback clears flag after patch

### 13. Subscription does NOT re-emit (echo guard)
- Condition: During `isApplyingRemoteUpdate = true`, subscription returns early
- Effect: Remote update does not trigger `socket.emit('updateSheet')` back to server

## Backstory Updates (Separate Path)

### 1. User edits backstory
- Action: Mutate `playerStore.Backstory`

### 2. Subscription fires (type: updateBackstoryLocal)
- Condition: Mutation type is `updateBackstoryLocal` (Pinia internal type naming)
- Debounce: Separate 500 ms timeout; do NOT emit full sheet
- Clear previous timeout and reschedule

### 3. Client emits `updateBackstory`
- Call: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L72)
- Parameters: `backstoryDelta` (the backstory value), `sheetId`, `userId`, `csrfToken` (from localStorage)

### 4. Server validates CSRF and role, then updates
- Handler: [mwr-back-end/index.js](../../mwr-back-end/index.js#L764) lines 764–787
- Validate CSRF: `validateCsrfToken(csrfToken, socket.username)`; on failure emit `csrfValidationFailed` and return
- Validate role: `validateRole(socket.username, sheetId, ['Owner', 'DM', 'Edit'])`; on failure emit `roleValidationFailed`
- Update: [mwr-back-end/sheet.js](../../mwr-back-end/sheet.js) `updateBackstory(sheetId, backstoryDelta)`

### 5. Server broadcasts to room
- Emit: `socket.to(sheetId).emit('returnBackstory', backstoryDelta)`

### 6. Other clients apply remote backstory
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L335) — `returnBackstory` listener
- Guard: Set `isApplyingRemoteUpdate = true` before updating
- Update: `playerStore.Backstory = backstoryData`
- Guard: Promise.resolve() callback clears flag

## Leaving a Sheet

### 1. User navigates away
- Action: Route change, close sheet modal, or disconnect

### 2. Client emits `connectToSheet` with empty new sheet
- Parameters: `userId`, `oldSheetId` (current sheet), `sheetId = ""`

### 3. Server leaves room
- Handler detects `oldSheetId !== ""`
- Calls: `socket.leave(oldSheetId)`
- Emits: `clearSheet` to client

### 4. Client resets store
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L293) — `clearSheet` listener
- Reset: `playerStore.$reset()` and `parserStore.$reset()`

## Failure Paths

### CSRF Token Expired
- Condition: Token is older than 24 hours or does not match server token
- Response: `csrfValidationFailed` event
- User impact: Update blocked, error toast shown
- Recovery: Refresh page to get new token

### User Role Insufficient
- Condition: User does not have Owner, DM, or Edit role on sheet
- Response: Update silently fails (handler checks role but does not emit error)
- User impact: Edit appears to work locally but is not saved to server
- Problem: No feedback to user (see [KNOWN_ISSUES.md](../KNOWN_ISSUES.md))

### Redis Connection Lost
- Condition: Redis is down or unreachable
- Response: Handler catches error (not visible in code shown)
- User impact: Edits appear to work but are not persisted
- Recovery: Manual retry after Redis recovers

### Session Expired
- Condition: Session is older than 12 hours or binding is broken
- Response: `validateSession()` returns null
- User impact: Edit does not broadcast to other clients
- Recovery: User logs out and logs back in

### Conflicting Edits (No Conflict Resolution)
- Condition: Two users edit the same property simultaneously
- Current behavior: Last write wins (no conflict detection or merging)
- User impact: One user's edit overwrites the other's
- Mitigation: Users must coordinate via in-game communication or DM voice

---

**Last verified**: 2026-10-04 against [mwr-back-end/index.js](../../mwr-back-end/index.js#L680) (connectToSheet), [mwr-back-end/sheet.js](../../mwr-back-end/sheet.js), and [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js) (returnSheet listener and subscription)
