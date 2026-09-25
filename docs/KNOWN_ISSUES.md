# Known Issues

_Maintained by the docs-sync agent. Last verified: 2026-09-25._

## Security

| Issue | Location | Severity | First noted |
|---|---|---|---|
| — | — | — | — |

## Bugs

| Issue | Location | Severity | First noted |
|---|---|---|---|
| `updateBackstory` handler lacks CSRF token validation | [index.js](../mwr-back-end/index.js#L734) | Medium | 2026-09-25 |
| Role validation fails silently; user gets no error feedback when edit is rejected | [index.js](../mwr-back-end/index.js#L708) | Medium | 2026-09-25 |
| `updateCampaignShared` has no frontend code to emit it, but CSRF validation is in place | [index.js](../mwr-back-end/index.js#L736) | Low | 2026-09-25 |
| Disconnect toast may show even on page refresh if socket connection drops before re-establishing | [socket.js](../mwr-front-end/src/utilities/socket.js#L79) | Low | 2026-09-25 |
| Two duplicate `socket.on('disconnect', ...)` handlers in index.js | [index.js](../mwr-back-end/index.js#L838) and [index.js](../mwr-back-end/index.js#L854) | Low | 2026-09-25 |

## Stale Comments & Dead Code

| Issue | Location | Severity | First noted |
|---|---|---|---|
| `loginLocked` event is never emitted; superseded by `accountLocked` but listener still exists | [socket.js](../mwr-front-end/src/utilities/socket.js#L141) | Low | 2026-09-25 |
| Commented-out JSDoc in several handlers (unclear intent) | [index.js](../mwr-back-end/index.js) (multiple) | Low | 2026-09-25 |

## Documentation Drift

| Issue | Location | Severity | First noted |
|---|---|---|---|
| — | — | — | — |

---

## Issue Details

### `updateBackstory` handler lacks CSRF token validation
**Description**: The `updateBackstory` event handler ([lines 734–741](../mwr-back-end/index.js#L734)) validates user role but does NOT validate a CSRF token. This is inconsistent with `updateSheet` and `updateCampaignShared`, which both validate CSRF. This could be a security gap if the handler is ever called from an untrusted context (cross-site request).

**Current code**:
```javascript
socket.on("updateBackstory", (backstoryDelta, sheetId, userId) => {
  validateRole(userId, sheetId, ['Owner', 'DM', 'Edit']).then(res => {
    if(res){
      updateBackstory(sheetId, backstoryDelta).then(res2 => {
        if(!res2) return;
        socket.to(sheetId).emit("returnBackstory", backstoryDelta);
      })
    }
  })
})
```

**Recommended fix**: Add CSRF token as last parameter and validate before role check (see `updateSheet` for pattern).

---

### Role validation fails silently
**Description**: When `validateRole()` returns false (user does not have sufficient permission), the handler logs nothing and emits no error to the client. The user sees the local edit but it is not saved to server. This is confusing because the edit appears to work.

**Locations**: [updateSheet](../mwr-back-end/index.js#L708), [updateBackstory](../mwr-back-end/index.js#L734)

**Expected behavior**: Emit an error event (e.g., `roleValidationFailed` or reuse `csrfValidationFailed` for all validation errors) so the user knows the edit was rejected.

---

### `updateCampaignShared` has no frontend code
**Description**: The `updateCampaignShared` handler exists with full CSRF validation ([lines 736–758](../mwr-back-end/index.js#L736)), but no Vue component emits this event. The UI for updating campaign shared state does not exist. The handler is dead code (in the sense that it is never called).

**Related code**: Echo guard mechanism exists in `socket.js` ([suppressCampaignSharedSync](../mwr-front-end/src/utilities/socket.js)) but no watcher is connected (TODO in [user.js](../mwr-front-end/src/stores/user.js)).

**Recommended action**: Either implement the UI or remove the handler. See [flows/campaign-sync.md](flows/campaign-sync.md#updating-campaign-future-internal) for context.

---

### Duplicate disconnect handlers
**Description**: The index.js file has two `socket.on('disconnect', ...)` handlers:
1. [Line 838](../mwr-back-end/index.js#L838): Empty handler `socket.on("disconnect", () => { })`
2. [Line 854](../mwr-back-end/index.js#L854): Real handler with logging and session preservation note

**Impact**: Only the second handler is active (Socket.IO uses the last-registered handler). The first is unreachable dead code.

**Recommended fix**: Remove the empty handler at line 838.

---

### `loginLocked` event never emitted
**Description**: The frontend listener for `loginLocked` exists ([line 141–147](../mwr-front-end/src/utilities/socket.js#L141)) but the backend never emits this event. The corresponding backend event is `accountLocked` ([line 526](../mwr-back-end/index.js#L526)), which uses a different payload structure.

**Impact**: Dead code on the frontend; the handler will never be called. The `accountLocked` listener ([line 148–159](../mwr-front-end/src/utilities/socket.js#L148)) is the one that actually works.

**Recommended fix**: Remove the `loginLocked` listener.

---
