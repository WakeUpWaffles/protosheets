# Sheet Rename Flow

Renaming a sheet from the home-page edit modal, and how campaigns reference sheets by ID so a rename does not break them.

## Summary

An Owner or DM opens **Edit Sheet** on the home page ([SheetEditModal.vue](../../mwr-front-end/src/components/homePage/modals/SheetEditModal.vue)), edits the name and saves. The client emits `renameSheet` with the CSRF token. The server validates the token and the Owner/DM role, writes only the sheet's `sheetName` field, then sends `returnSheetName` to the sheet's room and to the caller, and a fresh `updateSheetList` to the caller. Campaigns store sheet **IDs** in `campaign.sheets`, so they keep pointing at the sheet; the UI looks the name up in `userStore.sheets`. The same modal offers **Copy ID** so a sheet ID can be pasted into a campaign's Sheet Access list.

## Sequence Diagram

```mermaid
sequenceDiagram
  participant Component as SheetEditModal.vue
  participant Store as userStore / playerStore
  participant Client as socket.js
  participant Server as Server (index.js)
  participant Module as sheet.js
  participant Redis
  participant Others as Other clients in sheet room

  Component ->> Client: emit renameSheet(sheetId, newName, csrfToken)
  Client ->> Server: renameSheet
  Server ->> Server: validateCsrfToken(csrfToken, socket.username)
  alt CSRF invalid
    Server -->> Client: csrfValidationFailed
  else CSRF valid
    Server ->> Module: validateRole(socket.username, sheetId, ['Owner','DM'])
    Module ->> Redis: JSON.GET sheets (accessableBy entry)
    alt Role not Owner/DM
      Server -->> Client: roleValidationFailed
    else Role ok
      Server ->> Module: renameSheet(sheetId, newName)
      Module ->> Redis: JSON.SET sheets[?(@.id == sheetId)].sheetName
      Redis -->> Module: OK
      Module -->> Server: stored (trimmed) name
      Server -->> Others: returnSheetName(sheetId, name)
      Server -->> Client: returnSheetName(sheetId, name)
      Server ->> Module: getUserSheets(socket.username)
      Server -->> Client: updateSheetList(sheets)
      Client ->> Store: playerStore.sheetName = name (if playerStore.id matches)
      Client ->> Store: userStore.sheets rebuilt with new name
    end
  end
```

## Steps

1. **Open the modal.** [SheetEditModal.vue](../../mwr-front-end/src/components/homePage/modals/SheetEditModal.vue#L21) emits `getSheet` so `playerStore` holds the sheet (used by the access list).
2. **Rename controls.** The name field and **Save Name** button render only when `props.sheet.role` is `Owner` or `DM` ([canRename, line 27](../../mwr-front-end/src/components/homePage/modals/SheetEditModal.vue#L27)). Save is disabled when the trimmed name is empty or equals the current name ([line 28](../../mwr-front-end/src/components/homePage/modals/SheetEditModal.vue#L28)). The header shows the live name from `userStore.sheets` ([line 24](../../mwr-front-end/src/components/homePage/modals/SheetEditModal.vue#L24)).
3. **Client emits `renameSheet`.** [SheetEditModal.vue line 35](../../mwr-front-end/src/components/homePage/modals/SheetEditModal.vue#L35): `(sheetId, trimmedName, localStorage.getItem('csrfToken'))`.
4. **Server checks CSRF.** [index.js line 792](../../mwr-back-end/index.js#L792): `validateCsrfToken(csrfToken, socket.username)`; on failure emits `csrfValidationFailed` and returns.
5. **Server checks role.** [index.js line 801](../../mwr-back-end/index.js#L801): `validateRole(socket.username, sheetId, ['Owner', 'DM'])`; on failure emits `roleValidationFailed` with "You do not have permission to rename this sheet." An invalid `sheetId` format also fails the role check.
6. **Server writes the name.** [sheet.js `renameSheet`](../../mwr-back-end/sheet.js#L113): rejects a non-string name or one whose trimmed length is outside 1–100 characters, then `JSON.SET` on `$[?(@.id == "<id>")].sheetName`. Resolves the stored name, or `null` on invalid input or Redis error.
7. **Server notifies clients.** [index.js lines 811–815](../../mwr-back-end/index.js#L811): `socket.to(sheetId).emit('returnSheetName', ...)` to the room, `socket.emit('returnSheetName', ...)` to the caller (who may not be in the room), then `updateSheetList` to the caller only.
8. **Client applies it.** [socket.js `returnSheetName`](../../mwr-front-end/src/utilities/socket.js#L343) sets `playerStore.sheetName` only if `playerStore.id === sheetId`, inside the `isApplyingRemoteUpdate` guard so no `updateSheet` is sent back. [socket.js `updateSheetList`](../../mwr-front-end/src/utilities/socket.js#L286) rebuilds `userStore.sheets` (`{ id, name, role }`) from `sheetName`.
9. **Autosave cannot revert it.** [sheet.js `updateSheet`](../../mwr-back-end/sheet.js#L82) overwrites `state.sheetName` with the stored name before writing, so a stale client's next autosave keeps the new name.

## Campaigns reference sheets by ID

- `campaign.sheets` holds sheet IDs. [campaign.js](../../mwr-back-end/data-objects/campaign.js#L208) `updateCampaignSheetAccess` and `removeCampaignSheetAccess` validate with the `sheetId` pattern `/^sheet[a-f0-9]{1,20}$/`.
- **Copy ID:** [SheetEditModal.vue `copyId`](../../mwr-front-end/src/components/homePage/modals/SheetEditModal.vue#L41) writes `props.sheet.id` to the clipboard; shown for every role.
- **Add by pasted ID:** [CampaignEditModal.vue](../../mwr-front-end/src/components/homePage/modals/CampaignEditModal.vue#L48) emits `addSheetCampaignAccess(id, campaignId)`. [index.js line 886](../../mwr-back-end/index.js#L886) requires `validateRole(socket.username, sheetId, ['Owner','DM','Edit','Read'])`, that the campaign exists, and that the ID is not already listed.
- **Display:** [CampaignEditModal.vue](../../mwr-front-end/src/components/homePage/modals/CampaignEditModal.vue#L89) and [CampaignItem.vue](../../mwr-front-end/src/components/homePage/parts/CampaignItem.vue#L47) resolve the name through `userStore.sheets`; entries the viewer cannot access are hidden. `CampaignItem.vue` `loadCampaign` builds `userStore.campaignSheets` by matching `campaign.sheets.includes(s.id)`.
- **Migration:** [scripts/migrateCampaignSheetIds.js](../../scripts/migrateCampaignSheetIds.js) converts older name entries to IDs (dry run unless `--apply`). Unconverted name entries do not match any sheet ID, so they are hidden in the UI.

## Failure paths

- **CSRF invalid or expired:** `csrfValidationFailed`; error toast; name unchanged.
- **Role is Edit or Read:** the rename controls are not rendered. A forged emit gets `roleValidationFailed` (error toast).
- **Empty, non-string or over-100-character name:** `renameSheet` in `sheet.js` returns `null`; the handler returns without sending any event, so the client gets no feedback.
- **Redis error:** logged in `sheet.js`; `null` is returned and nothing is sent.
- **Other users with the sheet in their home list:** only the caller receives `updateSheetList`, so their `userStore.sheets` keeps the old name until they reload or log in again (see [KNOWN_ISSUES.md](../KNOWN_ISSUES.md)).
- **Pasted sheet ID unknown or inaccessible, or malformed:** unknown or inaccessible IDs get `roleValidationFailed`; a malformed ID fails the same role check (the format check inside `validateRole` returns false).

---

**Last verified**: 2026-11-21 against [mwr-back-end/index.js](../../mwr-back-end/index.js#L791), [mwr-back-end/sheet.js](../../mwr-back-end/sheet.js#L113), [mwr-front-end/src/utilities/socket.js](../../mwr-front-end/src/utilities/socket.js#L343) and [SheetEditModal.vue](../../mwr-front-end/src/components/homePage/modals/SheetEditModal.vue)
