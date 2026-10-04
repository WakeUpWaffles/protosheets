# Known Issues

_Maintained by the docs-sync agent. Last verified: 2026-10-04._

## Security

| Issue | Location | Severity | First noted |
|---|---|---|---|
| — | — | — | — |

## Bugs

| Issue | Location | Severity | First noted |
|---|---|---|---|
| New sheets are seeded with the legacy flat `playerInfo` shape `{ name, value }`, so conversion relies on client-side `PlayerInfo.vue` watcher | [sheet.js](../mwr-back-end/sheet.js#L159) | Low | 2026-10-04 |
| `5e.js` has no `core` section at all (only `Rapture.js` builds `obj.core`), so `MainTrackersField` has no values or computed trackers on 5e sheets | [5e.js](../mwr-front-end/src/utilities/parsers/5e.js#L435) | Low | 2026-10-04 |
| Two `socket.on('disconnect', ...)` handlers in index.js; the first is empty | [index.js](../mwr-back-end/index.js#L876) and [index.js](../mwr-back-end/index.js#L913) | Low | 2026-09-25 |

## Stale Comments & Dead Code

| Issue | Location | Severity | First noted |
|---|---|---|---|
| `NewTrackerModal.vue` is no longer imported anywhere after `PlayerInfo.vue` moved to `GenericTracker` | [NewTrackerModal.vue](../mwr-front-end/src/components/sheets/hud/tracker/modals/NewTrackerModal.vue#L1) | Low | 2026-10-04 |
| `loginLocked` event is never emitted; superseded by `accountLocked` but listener still exists | [socket.js](../mwr-front-end/src/utilities/socket.js#L192) | Low | 2026-09-25 |
| `cors`, `getUser` and `getCampaign` are imported but never used; `parseCookies` is defined but never called | [index.js](../mwr-back-end/index.js#L1), [index.js](../mwr-back-end/index.js#L7), [index.js](../mwr-back-end/index.js#L9), [index.js](../mwr-back-end/index.js#L142) | Low | 2026-10-04 |

## Documentation Drift

| Issue | Location | Severity | First noted |
|---|---|---|---|
| `AUTH_SECURITY_ASSESSMENT.md` cites outdated `index.js` line numbers and lists `updateCampaignShared` as "Deferred (no frontend implementation yet)" | [AUTH_SECURITY_ASSESSMENT.md](other/AUTH_SECURITY_ASSESSMENT.md#L1401) | Low | 2026-10-04 |

---

## Issue Details

### Duplicate disconnect handlers
**Description**: index.js registers two `socket.on('disconnect', ...)` handlers: an empty one at [line 876](../mwr-back-end/index.js#L876) and one at [line 913](../mwr-back-end/index.js#L913) that logs and notes session preservation.

**Impact**: Socket.IO runs both listeners; the empty one does nothing.

---

### `loginLocked` event never emitted
**Description**: The frontend listener for `loginLocked` ([line 192](../mwr-front-end/src/utilities/socket.js#L192)) exists, but the backend only emits `accountLocked` ([line 530](../mwr-back-end/index.js#L530), [line 590](../mwr-back-end/index.js#L590)). The `accountLocked` listener ([line 203](../mwr-front-end/src/utilities/socket.js#L203)) is the active one.

---

### Unused imports and helper in index.js
**Description**: `cors` (line 1), `getUser` (line 7) and `getCampaign` (line 9) are imported but not referenced elsewhere in the file. `parseCookies` (line 142) is defined but never called.

---

### Resolved since 2026-09-25
- `GenericTracker` drag reorder not saved and broken `:key`: now emits `reorder` from a computed list; handled in [PlayerInfo.vue](../mwr-front-end/src/components/sheets/hud/tracker/parts/PlayerInfo.vue#L42) and [trackerSettings.vue](../mwr-front-end/src/components/homePage/parts/scoreSettings/trackerSettings.vue#L37).
- `GenericTracker` colour classes (`bg-background`, `text-contrast`, etc.) generated no CSS: defined as `@utility` rules in [main.css](../mwr-front-end/src/assets/main.css#L8).
- Duplicate `id="mainTrackers"` on `GenericTracker` and `MainTrackersField`: `GenericTracker` now uses a class.
- `updateCampaignShared` had no frontend emitter: now emitted by the `currentCampaignShared` watcher in [App.vue](../mwr-front-end/src/App.vue#L106).
- `updateBackstory` had no CSRF validation: now validated at [index.js](../mwr-back-end/index.js#L764).
- Commented-out JSDoc in handlers: no longer present.
