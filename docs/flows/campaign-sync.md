# Campaign Sync Flow

Real-time campaign updates and shared state management across participants.

## Summary

When a user opens a campaign, the frontend joins a Socket.IO room and fetches the campaign's shared state (visible to all participants). As campaign settings change (DM notes, visible properties, participant list), the `currentCampaignShared` deep watcher in [App.vue](../../mwr-front-end/src/App.vue#L108) emits `updateCampaignShared` to the server. The server broadcasts to all clients in the campaign room. The frontend uses an echo guard (`suppressCampaignSharedSync`) to prevent re-broadcasting remote updates.

## Sequence Diagram

```mermaid
sequenceDiagram
  participant DM
  participant socket.js (DM)
  participant userStore
  participant Server (index.js)
  participant campaign.js
  participant Redis
  participant Other Players

  DM ->> socket.js: Navigate to campaign
  socket.js ->> Server: emit connectToCampaign(userId, oldCampaignId, campaignId)
  
  Server ->> Server: Validate session
  Server ->> Server: socket.join(campaignId)
  
  Server ->> campaign.js: getCampaignByName(campaignId)
  campaign.js ->> Redis: GET campaigns[?(@.name == campaignId)]
  Redis -->> campaign.js: Campaign object
  campaign.js -->> Server: Return campaign
  
  Server ->> socket.js: emit returnCampaignShared(campaign.shared)
  socket.js ->> userStore: $patch({ currentCampaignShared: state })<br/>with suppressCampaignSharedSync guard
  
  alt Later: shared state changes locally (App.vue watcher)
    DM ->> socket.js: emit updateCampaignShared(state, campaignId, csrfToken)
    
    Server ->> Server: Validate CSRF token
    Server ->> campaign.js: updateCampaignShared(campaignId, state)
    campaign.js ->> Redis: JSON.SET campaigns[?(@.name == campaignId)].shared = state
    Redis -->> campaign.js: Success
    campaign.js -->> Server: Return success
    
    Server ->> Other Players: emit returnCampaignShared(state)<br/>to room (via socket.to())
    Other Players ->> userStore: Apply with suppressCampaignSharedSync guard
    
  end

  DM ->> socket.js: Navigate away from campaign
  socket.js ->> Server: emit connectToCampaign(userId, campaignId, "")
  Server ->> Server: socket.leave(campaignId)
  Server ->> socket.js: emit clearSheet
  socket.js ->> userStore: currentCampaignShared = null (or reset)
```

## Steps

### 1. User navigates to a campaign
- Component: Campaign view/modal
- Action: Emit `connectToCampaign` to join the room

### 2. Client emits `connectToCampaign`
- Call location: Campaign component or route
- Parameters: `userId` (username), `oldCampaignId` (previous campaign, empty on first load), `campaignId` (campaign name to connect to)

### 3. Server validates session and joins room
- Handler: [mwr-back-end/index.js](../../mwr-back-end/index.js#L703) lines 703–721
- Validates session via `validateSession(userId, sessionId, clientIp, userAgent)`
- Leaves old room if `oldCampaignId !== ""`
- Joins new room: `socket.join(campaignId)` (room name = campaign name)

### 4. Server fetches campaign data from Redis
- Call: [mwr-back-end/data-objects/campaign.js](../../mwr-back-end/data-objects/campaign.js) `getCampaignByName(campaignId)`
- Query: Redis key `campaigns`, JSONPath filter for matching `name`
- Returns: Full campaign object including `shared` property

### 5. Server emits campaign to client
- Emit: `returnCampaignShared` with `campaign.shared` (not entire campaign, just the shared state)
- Scope: To the requesting client only

### 6. Client receives and applies campaign data
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L376) lines 376–389
- Check: If data changed (prevent unnecessary patch)
- Guard: Set `suppressCampaignSharedSync.value = true` before assigning
- Update: direct assignment `userStore.currentCampaignShared = state` (not `$patch`, which would deep-merge the previous campaign's skills)
- Guard: `nextTick()` callback clears `suppressCampaignSharedSync.value`

### 7. Campaign is now synced
- The shared state is available to all participants in the room
- Each participant can see:
  - Campaign name, description
  - Participant list (who is in the campaign)
  - Visible properties (depending on DM settings and participant role)

## Updating Campaign

### 1. Shared state changes locally
- Action: Any mutation of `userStore.currentCampaignShared` (e.g., gear containers via user.js actions)

### 2. Client emits `updateCampaignShared`
- Call: deep `watch` in [App.vue](../../mwr-front-end/src/App.vue#L108) (no debounce)
- Skipped when `suppressCampaignSharedSync.value` is true
- Parameters: `state` (updated campaign shared object), `campaignId` (`userStore.currentCampaign`), `csrfToken` (from localStorage)

### 3. Server validates CSRF
- Handler: [mwr-back-end/index.js](../../mwr-back-end/index.js#L821) lines 821–838
- Validate CSRF: `validateCsrfToken(csrfToken, socket.username)`
- If CSRF fails: Emit `csrfValidationFailed` and return

### 4. Server updates Redis
- Call: [mwr-back-end/data-objects/campaign.js](../../mwr-back-end/data-objects/campaign.js) `updateCampaignShared(campaignId, state)`
- Update: Redis key `campaigns`, set matching campaign's `shared` property

### 5. Server broadcasts to room
- Emit: `socket.to(campaignId).emit('returnCampaignShared', state)`
- Scope: All clients in campaign room except sender

### 6. Other participants receive update
- Listener: `returnCampaignShared` listener ([socket.js line 376](../../mwr-front-end/src/utilities/socket.js#L376))
- Guard: Set `suppressCampaignSharedSync.value = true` before assigning
- Update: `userStore.currentCampaignShared = state`
- Guard: `nextTick()` callback clears guard

### 7. Subscription does NOT re-emit (echo guard)
- Location: [mwr-front-end/src/App.vue](../../mwr-front-end/src/App.vue#L108) (watcher on `currentCampaignShared`)
- Condition: When `suppressCampaignSharedSync.value = true`, watchers skip emit
- Effect: Remote update does not re-broadcast back to server

## Leaving a Campaign

### 1. User navigates away
- Action: Close campaign modal, navigate to home, or disconnect

### 2. Client emits `connectToCampaign` with empty new campaign
- Parameters: `userId`, `oldCampaignId` (current campaign), `campaignId = ""`

### 3. Server leaves room
- Handler detects `oldCampaignId !== ""`
- Calls: `socket.leave(oldCampaignId)`
- Emits: `clearSheet` to client

### 4. Client resets store
- Listener: [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L352) — `clearSheet` listener
- Reset: `playerStore.$reset()` and `parserStore.$reset()` (sheet data cleared)
- Note: Campaign shared data is separate; `backToCampaigns()` in App.vue calls `flushPendingSheetUpdate()` then `userStore.clearCampaign()`

## Echo Guard Mechanism

**Purpose**: Prevent infinite update loops when applying remote updates.

**Implementation**:
```javascript
// mwr-front-end/src/utilities/library.js
export const suppressCampaignSharedSync = ref(false);

// mwr-front-end/src/utilities/socket.js (returnCampaignShared listener)
suppressCampaignSharedSync.value = true;
userStore.$patch({ currentCampaignShared: state });
nextTick(() => {
  suppressCampaignSharedSync.value = false;
});

// mwr-front-end/src/App.vue (watch on currentCampaignShared)
if (suppressCampaignSharedSync.value) return; // Skip emit
socket.emit('updateCampaignShared', newVal, userStore.currentCampaign, csrfToken);
// Also set around resets in App.vue backToCampaigns() and CampaignEditModal.vue
```

**Flow**:
1. Remote update arrives → set guard = true
2. Patch store (this triggers watchers)
3. Watchers check guard, see it's true, skip emit
4. nextTick() completes, guard = false
5. Local edits now work normally again

## Failure Paths

### CSRF Token Expired
- Condition: Token is older than 24 hours or does not match
- Response: `csrfValidationFailed` event
- User impact: Campaign update blocked, error toast shown
- Recovery: Refresh page to get new token

### Session Expired
- Condition: Session is older than 12 hours or binding is broken
- Response: `validateSession()` returns null in handler
- User impact: Campaign room not joined, no data fetched
- Recovery: User logs out and logs back in

### Redis Connection Lost
- Condition: Redis is down or unreachable
- Response: Handler catches error
- User impact: Edits appear to work but are not persisted
- Recovery: Manual retry after Redis recovers

### Echo Guard Failure
- Condition: `suppressCampaignSharedSync.value` is not properly cleared
- Symptom: Remote updates stop propagating to other clients (sender keeps suppressing)
- Cause: If `nextTick()` callback never executes or guard is set again before clearing
- Prevention: Guard is only used in one place (returnCampaignShared listener)

## Campaign Sheet List

`campaign.sheets` is not part of `shared` and is not synced over the room. It is edited from `CampaignEditModal.vue` with `addSheetCampaignAccess` and `removeSheetCampaignAccess`, and stores sheet **IDs**. See [sheet-rename.md](sheet-rename.md#campaigns-reference-sheets-by-id) for the add-by-pasted-ID flow and display lookup.

---

**Last verified**: 2026-11-21 against [mwr-back-end/index.js](../../mwr-back-end/index.js#L703) (connectToCampaign, updateCampaignShared), [mwr-back-end/data-objects/campaign.js](../../mwr-back-end/data-objects/campaign.js), and [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js) (returnCampaignShared listener)
