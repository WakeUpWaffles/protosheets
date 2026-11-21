# Known Issues

_Maintained by the docs-sync agent. Last verified: 2026-11-21._

## Security

| Issue | Location | Severity | First noted |
|---|---|---|---|
| Role-less socket handlers: `createSheet`, `createCampaign`, `createCampaignFromTemplate`, `addUserAccess`, `removeUserAccess`, `addUserCampaignAccess`, `updateUserCampaignAccess`, `removeUserCampaignAccess`, `removeSheetCampaignAccess` take a client-supplied `userId` or id and do no session, role or CSRF check, so any connected socket can grant itself access or modify others; `addSheetCampaignAccess` now requires a role on the sheet but still checks no campaign role | [index.js](../mwr-back-end/index.js#L840-L908) | High | 2026-10-14 |
| `updateSheet` writes the whole client-supplied object (only `sheetName` is replaced with the stored value), including `accessableBy`, so any user with the Edit role can rewrite the sheet's access list and grant themselves Owner; there is no dedicated role-change event, and `updateRole` in `SheetEditModal.vue` only edits the local store, so role changes reach Redis through this path | [index.js](../mwr-back-end/index.js#L738), [sheet.js](../mwr-back-end/sheet.js#L82), [SheetEditModal.vue](../mwr-front-end/src/components/homePage/modals/SheetEditModal.vue#L85) | High | 2026-11-21 |
| `updateSheet` has no field whitelist or payload size limit (e.g. `lastUpdatedBy`, `parser`); `updateBackstory` has no size limit | [index.js](../mwr-back-end/index.js#L738), [sheet.js](../mwr-back-end/sheet.js#L82) | Medium | 2026-10-14 |
| `getClientIp` prefers `socket.request.connection.remoteAddress` and only falls back to `x-forwarded-for`; behind a reverse proxy every client shares the proxy IP, so IP rate limiting and session IP binding apply to all users together | [index.js](../mwr-back-end/index.js#L208) | Medium | 2026-10-14 |
| `connectToSheet`, `getSheet` and `connectToCampaign` check only that the session is valid, not that the user has any role on the requested sheet or campaign, so any logged-in user who knows a sheet id or campaign name can read it | [index.js](../mwr-back-end/index.js#L682), [index.js](../mwr-back-end/index.js#L703), [index.js](../mwr-back-end/index.js#L723) | High | 2026-10-14 |

## Bugs

| Issue | Location | Severity | First noted |
|---|---|---|---|
| Every sheet save is a full-sheet, last-write-wins `JSON.SET`, and `updateSheet` reads the stored sheet then writes it non-atomically, so concurrent editors overwrite each other's changes | [index.js](../mwr-back-end/index.js#L738), [sheet.js](../mwr-back-end/sheet.js#L82) | Medium | 2026-10-14 |
| The `returnSheet` listener only applies a remote sheet when one of a fixed list of fields differs (scores, Inventory, Backstory, Currencies, weapons, Spells, playerInfo, coreInfo, currencyInfo, armor, abilities, armorAcMod, armorApMod); changes to other fields such as `Trackers` or `proficiencyBonus` are ignored | [socket.js](../mwr-front-end/src/utilities/socket.js#L304) | Medium | 2026-10-14 |
| `activeSessions` is keyed by username, so logging in from a second browser replaces the first browser's session binding (IP, user-agent, session id) | [index.js](../mwr-back-end/index.js#L157) | Low | 2026-10-14 |
| `addSheet` collision check never works: `getSheet(...).then(...)` is async, so `hasCollision` is still `false` when the `do...while` condition is evaluated | [sheet.js](../mwr-back-end/sheet.js#L171) | Low | 2026-10-14 |
| New sheets are seeded with the legacy flat `playerInfo` shape `{ name, value }`, so conversion relies on client-side `PlayerInfo.vue` watcher | [sheet.js](../mwr-back-end/sheet.js#L191) | Low | 2026-10-04 |
| `5e.js` has no `core` section at all (only `Rapture.js` builds `obj.core`), so `MainTrackersField` has no values or computed trackers on 5e sheets | [5e.js](../mwr-front-end/src/utilities/parsers/5e.js#L302) | Low | 2026-10-04 |
| Two `socket.on('disconnect', ...)` handlers in index.js; the first is empty | [index.js](../mwr-back-end/index.js#L923) and [index.js](../mwr-back-end/index.js#L960) | Low | 2026-09-25 |
| After `renameSheet`, only the caller receives `updateSheetList`; `returnSheetName` updates `playerStore.sheetName` for clients in the sheet room but not `userStore.sheets`, so other users' home-page sheet lists keep the old name until their list is next rebuilt (login or page reload) | [index.js](../mwr-back-end/index.js#L815), [socket.js](../mwr-front-end/src/utilities/socket.js#L343) | Low | 2026-11-21 |

## Stale Comments & Dead Code

| Issue | Location | Severity | First noted |
|---|---|---|---|
| `NewTrackerModal.vue` is no longer imported anywhere after `PlayerInfo.vue` moved to `GenericTracker` | [NewTrackerModal.vue](../mwr-front-end/src/components/sheets/hud/tracker/modals/NewTrackerModal.vue#L1) | Low | 2026-10-04 |
| `loginLocked` event is never emitted; superseded by `accountLocked` but listener still exists | [socket.js](../mwr-front-end/src/utilities/socket.js#L241) | Low | 2026-09-25 |
| The comment on `updateCampaignShared` says no frontend code emits it, but `App.vue` does | [index.js](../mwr-back-end/index.js#L823) | Low | 2026-10-14 |
| `validateInputFormat` is defined separately in `constant.js`, `users.js`, `sheet.js` and `data-objects/campaign.js` (`sheet.js`'s is also imported by `functions.js`) with different rules | [constant.js](../mwr-back-end/constant.js#L16), [users.js](../mwr-back-end/users.js#L54), [sheet.js](../mwr-back-end/sheet.js#L16), [campaign.js](../mwr-back-end/data-objects/campaign.js#L15) | Low | 2026-10-14 |
| `cors` and `getUser` are imported but never used; `parseCookies` is defined but never called | [index.js](../mwr-back-end/index.js#L1), [index.js](../mwr-back-end/index.js#L7), [index.js](../mwr-back-end/index.js#L144) | Low | 2026-10-04 |

## Documentation Drift

| Issue | Location | Severity | First noted |
|---|---|---|---|
| `AUTH_SECURITY_ASSESSMENT.md` cites outdated `index.js` line ranges (e.g. rate limiting at "lines 72-125"; it is now at lines 201–256) | [AUTH_SECURITY_ASSESSMENT.md](other/AUTH_SECURITY_ASSESSMENT.md#L521) | Low | 2026-10-04 |
| `back-end/campaign.md` duplicates `back-end/data-objects-campaign.md`; `generate-docs.js` now writes only the latter, but `docs/README.md` and `.github/copilot-instructions.md` linked the former | [campaign.md](back-end/campaign.md#L1) | Low | 2026-11-21 |
| `UI_FIXES.md` is not listed in `docs/README.md`, and records UI proposals (its own text says nothing was changed) rather than documented behavior | [UI_FIXES.md](UI_FIXES.md#L1) | Low | 2026-11-21 |

---

## Issue Details

### Duplicate disconnect handlers
**Description**: index.js registers two `socket.on('disconnect', ...)` handlers: an empty one at [line 923](../mwr-back-end/index.js#L923) and one at [line 960](../mwr-back-end/index.js#L960) that logs and notes session preservation.

**Impact**: Socket.IO runs both listeners; the empty one does nothing.

---

### Full-sheet last-write-wins saves
**Description**: `updateSheet` in [sheet.js](../mwr-back-end/sheet.js#L82) reads the stored sheet (to keep `sheetName`) and then writes the whole client object back with `JSON.SET`; the read and write are not atomic. Any client holding stale data overwrites newer data from another client. The `returnSheet` listener in [socket.js](../mwr-front-end/src/utilities/socket.js#L304) also ignores remote changes to fields outside its comparison list, so such a client keeps its old copy and writes it back on its next edit.

**Impact**: Concurrent edits can be lost.

---

### `updateSheet` can rewrite `accessableBy`
**Description**: The `updateSheet` handler ([index.js](../mwr-back-end/index.js#L738)) allows the Owner, DM and Edit roles. `updateSheet` in [sheet.js](../mwr-back-end/sheet.js#L82) replaces `state.sheetName` with the stored name and then writes `state` as received, so `accessableBy` is whatever the client sent. The sheet edit modal relies on this: `updateRole` ([SheetEditModal.vue](../mwr-front-end/src/components/homePage/modals/SheetEditModal.vue#L85)) changes `user.role` in `playerStore.accessableBy` without emitting an event.

**Impact**: An Edit-role user can send a modified `accessableBy` to change their own or others' roles.

---

### `loginLocked` event never emitted
**Description**: The frontend listener for `loginLocked` ([line 241](../mwr-front-end/src/utilities/socket.js#L241)) exists, but the backend only emits `accountLocked` ([line 532](../mwr-back-end/index.js#L532), [line 592](../mwr-back-end/index.js#L592)). The `accountLocked` listener ([line 252](../mwr-front-end/src/utilities/socket.js#L252)) is the active one.

---

### Unused imports and helper in index.js
**Description**: `cors` (line 1) and `getUser` (line 7) are imported but not referenced elsewhere in the file. `parseCookies` (line 144) is defined but never called.

---

### Resolved since 2026-09-25
- `updateSheet` and `updateBackstory` checked the role of the client-supplied `userId`: now `validateRole(socket.username, ...)` at [index.js](../mwr-back-end/index.js#L751) and [index.js](../mwr-back-end/index.js#L776).
- `validateRole` built its Redis path from unchecked strings: now validated in [functions.js](../mwr-back-end/functions.js#L16).
- `GenericTracker` drag reorder not saved and broken `:key`: now emits `reorder` from a computed list; handled in [PlayerInfo.vue](../mwr-front-end/src/components/sheets/hud/tracker/parts/PlayerInfo.vue#L42) and [trackerSettings.vue](../mwr-front-end/src/components/homePage/parts/scoreSettings/trackerSettings.vue#L37).
- `GenericTracker` colour classes (`bg-background`, `text-contrast`, etc.) generated no CSS: defined as `@utility` rules in [main.css](../mwr-front-end/src/assets/main.css#L8).
- Duplicate `id="mainTrackers"` on `GenericTracker` and `MainTrackersField`: `GenericTracker` now uses a class.
- `updateCampaignShared` had no frontend emitter: now emitted by the `currentCampaignShared` watcher in [App.vue](../mwr-front-end/src/App.vue#L108).
- `updateBackstory` had no CSRF validation: now validated at [index.js](../mwr-back-end/index.js#L767).
- Commented-out JSDoc in handlers: no longer present.
