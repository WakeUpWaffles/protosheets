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
    sheet.js ->> Redis: Read stored sheet (keep sheetName)
    sheet.js ->> Redis: JSON.SET sheets[?(@.id == sheetId)] = state
    Redis -->> sheet.js: Success
    sheet.js -->> Server: Return true
    
    Server ->> Other Clients: emit returnSheet(state)<br/>to room (via socket.to())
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
- Handler: [mwr-back-end/index.js](../../mwr-back-end/index.js#L682) lines 682–701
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
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L304) lines 304–341
- Check: Patches only if one of a fixed list of fields differs from the store (scores, Inventory, Backstory, Currencies, weapons, Spells, playerInfo, coreInfo, currencyInfo, armor, abilities, armorAcMod, armorApMod); other fields such as `Trackers`, `proficiencyBonus` and `sheetName` do not trigger a patch
- Update: `playerStore.$patch(data)` to apply all properties
- Set up subscription: `setupPlayerStoreSubscription()` on first load only

### 7. Set up debounced subscription
- Location: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L97) lines 97–148
- Watches: All mutations on `playerStore` via `playerStore.$subscribe()`
- Throttle:
  - Emit immediately if more than 250 ms have passed since the last send
  - Otherwise schedule one trailing emit 500 ms later; later mutations are ignored while it is pending
- Guard: `isApplyingRemoteUpdate` flag prevents echo when applying remote updates; mutations are also ignored when `state.id` is empty
- `canSaveSheet()` ([line 63](../../mwr-front-end/src/utilities/socket.js#L63)) skips every emit when `userStore.currentSheet.role` is `Read`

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
- Call: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L126) (immediate path), [L144](../../mwr-front-end/src/utilities/socket.js#L144) (trailing-timer path) and [L89](../../mwr-front-end/src/utilities/socket.js#L89) (`flushPendingSheetUpdate`)
- Parameters: `state` (full playerStore state), `userId`, `csrfToken` (from localStorage)
- The echo guard is only set when applying remote data (`returnSheet`/`returnSheetName`/`returnBackstory`), not around local emits
- `flushPendingSheetUpdate()` ([line 71](../../mwr-front-end/src/utilities/socket.js#L71)) cancels the pending timers and sends immediately; it is called by `SheetList.vue`, `CampaignItem.vue`, `CampaignEditModal.vue` (on unmount) and `App.vue` (logout and back to campaigns) before the store is reset

### 9. Server validates CSRF and role
- Handler: [mwr-back-end/index.js](../../mwr-back-end/index.js#L738) lines 738–764
- Validate CSRF: `validateCsrfToken(csrfToken, socket.username)`
- Validate role: `validateRole(socket.username, state?.id, ['Owner', 'DM', 'Edit'])` (the client-supplied `userId` is ignored); `validateRole` rejects IDs that fail `validateInputFormat`
- If CSRF fails: Emit `csrfValidationFailed` and return
- If role check fails: Emit `roleValidationFailed` and return

### 10. Server updates Redis
- Call: [mwr-back-end/sheet.js](../../mwr-back-end/sheet.js#L82) `updateSheet(state)`
- Loads the stored sheet with `getSheet`, sets `state.sheetName` to the stored name (so a stale client cannot revert a rename), then writes the whole `state` object; every other field, including `id` and `accessableBy`, comes from the client (see [KNOWN_ISSUES.md](../KNOWN_ISSUES.md))
- Update: Redis key `sheets`, `JSON.SET` of `state`; resolves `true`, or `false` if the id is invalid, the sheet does not exist, or Redis fails

### 11. Server broadcasts to room
- Emit: `socket.to(state.id).emit('returnSheet', state)` (the received state with the stored `sheetName`)
- Scope: All clients in room except sender

### 12. Other clients receive remote update
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L304) — `returnSheet` listener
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
- Call: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L113) (debounce timer) and [L79](../../mwr-front-end/src/utilities/socket.js#L79) (`flushPendingSheetUpdate`)
- Parameters: `backstoryDelta` (the backstory value), `sheetId`, `userId`, `csrfToken` (from localStorage)

### 4. Server validates CSRF and role, then updates
- Handler: [mwr-back-end/index.js](../../mwr-back-end/index.js#L766) lines 766–789
- Validate CSRF: `validateCsrfToken(csrfToken, socket.username)`; on failure emit `csrfValidationFailed` and return
- Validate role: `validateRole(socket.username, sheetId, ['Owner', 'DM', 'Edit'])`; on failure emit `roleValidationFailed`
- Update: [mwr-back-end/sheet.js](../../mwr-back-end/sheet.js) `updateBackstory(sheetId, backstoryDelta)`

### 5. Server broadcasts to room
- Emit: `socket.to(sheetId).emit('returnBackstory', backstoryDelta)`

### 6. Other clients apply remote backstory
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L391) — `returnBackstory` listener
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
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L352) — `clearSheet` listener
- Reset: `playerStore.$reset()` and `parserStore.$reset()`

## Sheet Name Updates

Sheet renames take a separate path from `updateSheet`; see [sheet-rename.md](sheet-rename.md). A rename reaches other open editors through `returnSheetName`, which the client applies under the same `isApplyingRemoteUpdate` guard.

## Failure Paths

### CSRF Token Expired
- Condition: Token is older than 24 hours or does not match server token
- Response: `csrfValidationFailed` event
- User impact: Update blocked, error toast shown
- Recovery: Refresh page to get new token

### User Role Insufficient
- Condition: User does not have Owner, DM, or Edit role on sheet
- Response: `roleValidationFailed` event; the client shows its `message` as an error toast ([socket.js](../../mwr-front-end/src/utilities/socket.js#L407))
- User impact: The change is not saved or broadcast. Users with the `Read` role do not emit at all because `canSaveSheet()` blocks it client-side

### Redis Connection Lost
- Condition: Redis is down or unreachable
- Response: `updateSheet` and `updateBackstory` in `sheet.js` catch the error, log it and resolve `false`; the handler then returns without broadcasting or notifying the caller
- User impact: Edits appear to work locally but are not persisted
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

**Last verified**: 2026-11-21 against [mwr-back-end/index.js](../../mwr-back-end/index.js#L682) (connectToSheet), [mwr-back-end/sheet.js](../../mwr-back-end/sheet.js), and [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js) (returnSheet listener and subscription)
