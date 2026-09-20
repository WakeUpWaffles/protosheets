# MythWeavers Replacement — Copilot Instructions

## Key Architecture

**Frontend:** Vue 3 + Vite, component-based with modals and tabs for sheet editing.  
**Backend:** Node.js + Express, manages campaigns, sheets, users, and real-time sync via WebSocket.

### Core Concepts

- **Campaigns & Sheets:** Campaigns contain multiple sheets; sheets hold character/game data. Sheet data flows through `player.js` store and `socket.js` for real-time sync.
- **User Access:** User roles and permissions are set in backend `sheet.js` (around line 303–316). Access control is tied to campaign/sheet creation and role assignment in modals.
- **Socket Reconnection:** Socket lifecycle (connect, disconnect, reconnect) is in `socket.js`. Disconnection errors surface as a "Disconnected from Server" toast in `library.js`.
- **Generic UI:** Modals, popups, and UI components are in `components/generic/` and `components/homePage/modals/`. See `GENERIC_POPUPS.md` for patterns.

## Documentation

See the `docs/` folder for detailed guides:

### Security & Authentication
- **[AUTH_SECURITY_ASSESSMENT.md](../docs/AUTH_SECURITY_ASSESSMENT.md)** — Authentication, session security, and access control.
- **[CSRF_IMPLEMENTATION.md](../docs/CSRF_IMPLEMENTATION.md)** — CSRF token handling and backend validation.

### Back-end (Node.js / Express)
- **[DATABASE.md](../docs/DATABASE.md)** — Redis schema, keys, data structures, and debugging commands.
- **[index.md](../docs/back-end/index.md)** — Socket.IO events and connection helpers.
- **[sheet.md](../docs/back-end/sheet.md)** — Character sheet CRUD and access control.
- **[campaign.md](../docs/back-end/campaign.md)** — Campaign CRUD and access control.
- **[users.md](../docs/back-end/users.md)** — Authentication, sessions, password management.
- **[constant.md](../docs/back-end/constant.md)** — Reference data (weapons, armors, spells, metals).
- **[functions.md](../docs/back-end/functions.md)** — Shared helper functions.

### Front-end (Vue 3 / Vite)
- **[GENERIC_POPUPS.md](../docs/front-end/GENERIC_POPUPS.md)** — Reusable popup and modal component patterns.
- **[GENERIC_MODALS.md](../docs/front-end/GENERIC_MODALS.md)** — Modal implementation details.

## Quick Navigation

- Backend socket routes: `mwr-back-end/index.js`
- Frontend socket client: `mwr-front-end/src/utilities/socket.js`
- Campaign/sheet data: `mwr-front-end/src/stores/player.js`, `mwr-back-end/data-objects/campaign.js`
- Shared modal logic: `mwr-front-end/src/components/generic/modals/`, `homePage/modals/`

## When Debugging

- **Sheet data not syncing?** Check `socket.js` reconnection logic and backend `sheet.js` event handlers.
- **User can't see shared campaign?** Verify role assignment in `sheet.js` (line 303+) and campaign-share modal state.
- **Toast lingering after reconnect?** Trace toast lifecycle in `library.js` and socket success callback in components.
- **Modal state issues?** Consult `GENERIC_POPUPS.md` for component prop patterns and state management.

