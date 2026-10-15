# Known Issues

_Maintained by the docs-sync agent. Last verified: 2026-10-14._

## Security

| Issue | Location | Severity | First noted |
|---|---|---|---|
| Role-less socket handlers: `addUserAccess`, `removeUserAccess`, `createSheet`, `createCampaign`, `addUserCampaignAccess`, `updateUserCampaignAccess`, `removeUserCampaignAccess`, `addSheetCampaignAccess`, `removeSheetCampaignAccess` take a client-supplied `userId` and do no session or role check, so any connected socket can grant itself access or modify others | [index.js](../mwr-back-end/index.js#L808-L860) | High | 2026-10-14 |
| `updateSheet` accepts any client field other than `id`/`accessableBy` (e.g. `sheetName`, `lastUpdatedBy`, `parser`) with no whitelist or payload size limit; `updateBackstory` has no size limit | [index.js](../mwr-back-end/index.js#L736), [sheet.js](../mwr-back-end/sheet.js#L82) | Medium | 2026-10-14 |
| `getClientIp` prefers `socket.request.connection.remoteAddress` and only falls back to `x-forwarded-for`; behind a reverse proxy every client shares the proxy IP, so IP rate limiting and session IP binding apply to all users together | [index.js](../mwr-back-end/index.js#L206) | Medium | 2026-10-14 |
| `connectToSheet` and `getSheet` check only that the session is valid, not that the user has any role on the requested sheet, so any logged-in user who knows a sheet id can read it | [index.js](../mwr-back-end/index.js#L680) | High | 2026-10-14 |

## Bugs

| Issue | Location | Severity | First noted |
|---|---|---|---|
| Every sheet save is a full-sheet, last-write-wins `JSON.SET`, and `updateSheet` reads the stored sheet then writes it non-atomically, so concurrent editors overwrite each other's changes | [index.js](../mwr-back-end/index.js#L736), [sheet.js](../mwr-back-end/sheet.js#L82) | Medium | 2026-10-14 |
| The `returnSheet` listener only applies a remote sheet when one of a fixed list of fields differs (scores, Inventory, Backstory, Currencies, weapons, Spells, playerInfo, coreInfo, armor, abilities, armorAcMod, armorApMod); changes to other fields such as `Trackers`, `proficiencyBonus` or `sheetName` are ignored | [socket.js](../mwr-front-end/src/utilities/socket.js#L257) | Medium | 2026-10-14 |
| `activeSessions` is keyed by username, so logging in from a second browser replaces the first browser's session binding (IP, user-agent, session id) | [index.js](../mwr-back-end/index.js#L155) | Low | 2026-10-14 |
| `addSheet` collision check never works: `getSheet(...).then(...)` is async, so `hasCollision` is still `false` when the `do...while` condition is evaluated | [sheet.js](../mwr-back-end/sheet.js#L141) | Low | 2026-10-14 |
| New sheets are seeded with the legacy flat `playerInfo` shape `{ name, value }`, so conversion relies on client-side `PlayerInfo.vue` watcher | [sheet.js](../mwr-back-end/sheet.js#L161) | Low | 2026-10-04 |
| `5e.js` has no `core` section at all (only `Rapture.js` builds `obj.core`), so `MainTrackersField` has no values or computed trackers on 5e sheets | [5e.js](../mwr-front-end/src/utilities/parsers/5e.js#L435) | Low | 2026-10-04 |
| Two `socket.on('disconnect', ...)` handlers in index.js; the first is empty | [index.js](../mwr-back-end/index.js#L876) and [index.js](../mwr-back-end/index.js#L913) | Low | 2026-09-25 |
| `lastUpdateTimeout` is never reset to `null` after the trailing timer fires, so an edit within 250 ms of that send is dropped until another edit arrives | [socket.js](../mwr-front-end/src/utilities/socket.js#L93) | Medium | 2026-10-14 |
| Pending throttled sheet/backstory edits are not sent when the user switches sheets or logs out; the store is reset by `clearSheet` and the timer then sees an empty or different sheet | [socket.js](../mwr-front-end/src/utilities/socket.js#L59) | Low | 2026-10-14 |

## Stale Comments & Dead Code

| Issue | Location | Severity | First noted |
|---|---|---|---|
| `NewTrackerModal.vue` is no longer imported anywhere after `PlayerInfo.vue` moved to `GenericTracker` | [NewTrackerModal.vue](../mwr-front-end/src/components/sheets/hud/tracker/modals/NewTrackerModal.vue#L1) | Low | 2026-10-04 |
| `loginLocked` event is never emitted; superseded by `accountLocked` but listener still exists | [socket.js](../mwr-front-end/src/utilities/socket.js#L194) | Low | 2026-09-25 |
| The comment on `updateCampaignShared` says no frontend code emits it, but `App.vue` does | [index.js](../mwr-back-end/index.js#L791) | Low | 2026-10-14 |
| `validateInputFormat` is defined separately in `constant.js`, `users.js` and `sheet.js` (the last is now also imported by `functions.js`) with different rules | [constant.js](../mwr-back-end/constant.js#L16), [users.js](../mwr-back-end/users.js#L54), [sheet.js](../mwr-back-end/sheet.js#L16) | Low | 2026-10-14 |
| `cors`, `getUser` and `getCampaign` are imported but never used; `parseCookies` is defined but never called | [index.js](../mwr-back-end/index.js#L1), [index.js](../mwr-back-end/index.js#L7), [index.js](../mwr-back-end/index.js#L9), [index.js](../mwr-back-end/index.js#L142) | Low | 2026-10-04 |

## Documentation Drift

| Issue | Location | Severity | First noted |
|---|---|---|---|
| `AUTH_SECURITY_ASSESSMENT.md` cites outdated `index.js` line numbers and lists `updateCampaignShared` as "Deferred (no frontend implementation yet)" | [AUTH_SECURITY_ASSESSMENT.md](other/AUTH_SECURITY_ASSESSMENT.md#L1401) | Low | 2026-10-04 |
| `AUTH_SECURITY_ASSESSMENT.md` lists `updateSheet(userId, sheetId, data)` and `updateBackstory(userId, sheetId, backstory)`; the real signatures are `updateSheet(newSheet)` and `updateBackstory(sheetId, backstoryDelta)` | [AUTH_SECURITY_ASSESSMENT.md](other/AUTH_SECURITY_ASSESSMENT.md#L188) | Low | 2026-10-14 |

---

## Issue Details

### Duplicate disconnect handlers
**Description**: index.js registers two `socket.on('disconnect', ...)` handlers: an empty one at [line 876](../mwr-back-end/index.js#L876) and one at [line 913](../mwr-back-end/index.js#L913) that logs and notes session preservation.

**Impact**: Socket.IO runs both listeners; the empty one does nothing.

---

### Full-sheet last-write-wins saves
**Description**: `updateSheet` in [sheet.js](../mwr-back-end/sheet.js#L82) reads the stored sheet and then writes the whole object back with `JSON.SET`; the read and write are not atomic. Any client holding stale data overwrites newer data from another client. The `returnSheet` listener in [socket.js](../mwr-front-end/src/utilities/socket.js#L257) also ignores remote changes to fields outside its comparison list, so such a client keeps its old copy and writes it back on its next edit.

**Impact**: Concurrent edits can be lost.

---

### Trailing sync timer never reset
**Description**: In `setupPlayerStoreSubscription` ([socket.js](../mwr-front-end/src/utilities/socket.js#L93)), only the immediate-send branch sets `lastUpdateTimeout` back to `null`. After the 500 ms trailing timer fires it stays non-null, so an edit made within 250 ms of that send matches neither branch. Pending edits are also lost if the user switches sheets or logs out before the timer fires.

**Impact**: The last edit in a burst can go unsaved until another edit arrives.

---

### `loginLocked` event never emitted
**Description**: The frontend listener for `loginLocked` ([line 194](../mwr-front-end/src/utilities/socket.js#L194)) exists, but the backend only emits `accountLocked` ([line 530](../mwr-back-end/index.js#L530), [line 590](../mwr-back-end/index.js#L590)). The `accountLocked` listener ([line 205](../mwr-front-end/src/utilities/socket.js#L205)) is the active one.

---

### Unused imports and helper in index.js
**Description**: `cors` (line 1), `getUser` (line 7) and `getCampaign` (line 9) are imported but not referenced elsewhere in the file. `parseCookies` (line 142) is defined but never called.

---

### Resolved since 2026-09-25
- `updateSheet` and `updateBackstory` checked the role of the client-supplied `userId`: now `validateRole(socket.username, ...)` at [index.js](../mwr-back-end/index.js#L749) and [index.js](../mwr-back-end/index.js#L774).
- `updateSheet` let clients overwrite `accessableBy` and `id`: [sheet.js](../mwr-back-end/sheet.js#L82) now keeps both from the stored sheet.
- `validateRole` built its Redis path from unchecked strings: now validated in [functions.js](../mwr-back-end/functions.js#L16).
- `GenericTracker` drag reorder not saved and broken `:key`: now emits `reorder` from a computed list; handled in [PlayerInfo.vue](../mwr-front-end/src/components/sheets/hud/tracker/parts/PlayerInfo.vue#L42) and [trackerSettings.vue](../mwr-front-end/src/components/homePage/parts/scoreSettings/trackerSettings.vue#L37).
- `GenericTracker` colour classes (`bg-background`, `text-contrast`, etc.) generated no CSS: defined as `@utility` rules in [main.css](../mwr-front-end/src/assets/main.css#L8).
- Duplicate `id="mainTrackers"` on `GenericTracker` and `MainTrackersField`: `GenericTracker` now uses a class.
- `updateCampaignShared` had no frontend emitter: now emitted by the `currentCampaignShared` watcher in [App.vue](../mwr-front-end/src/App.vue#L106).
- `updateBackstory` had no CSRF validation: now validated at [index.js](../mwr-back-end/index.js#L764).
- Commented-out JSDoc in handlers: no longer present.
