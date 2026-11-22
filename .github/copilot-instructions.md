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

### Socket Architecture & Flows
- **[SOCKETS.md](../docs/SOCKETS.md)** — Real-time communication layer: server setup, CSRF, rate limiting, event matrix, and checklist for new events.
- **Flow diagrams** (sequence diagrams + step-by-step guides):
  - [flows/login-and-session.md](../docs/flows/login-and-session.md) — User authentication and account lockout
  - [flows/sheet-sync.md](../docs/flows/sheet-sync.md) — Character sheet edits with debouncing and echo guard
  - [flows/sheet-rename.md](../docs/flows/sheet-rename.md) — Sheet rename, Copy ID, campaigns referencing sheets by ID
  - [flows/campaign-sync.md](../docs/flows/campaign-sync.md) — Campaign updates and shared state
  - [flows/password-change.md](../docs/flows/password-change.md) — Password reset with session invalidation
  - [flows/reconnect.md](../docs/flows/reconnect.md) — Disconnect/reconnect and session persistence

### Socket Events (Hand-written Reference)
- **[index.md](../docs/index.md)** — Socket.IO event parameters and behavior (comprehensive reference).
- **[back-end/index.md](../docs/back-end/index.md)** — JSDoc'd helpers from `index.js` only (generated; does not cover socket events).

### Back-end (Node.js)
- **[DATABASE.md](../docs/DATABASE.md)** — Redis schema, keys, data structures, and debugging commands.
- **[back-end/sheet.md](../docs/back-end/sheet.md)** — Character sheet CRUD and access control (generated).
- **[back-end/data-objects-campaign.md](../docs/back-end/data-objects-campaign.md)** — Campaign CRUD and access control (generated).
- **[back-end/users.md](../docs/back-end/users.md)** — Authentication, sessions, password management (generated).
- **[back-end/constant.md](../docs/back-end/constant.md)** — Reference data (weapons, armors, spells, metals) (generated).
- **[back-end/functions.md](../docs/back-end/functions.md)** — Shared helper functions (generated).

### Front-end (Vue 3 / Vite)
- **[front-end/GENERIC_POPUPS.md](../docs/front-end/GENERIC_POPUPS.md)** — Reusable popup and modal component patterns.
- **[front-end/GENERIC_MODALS.md](../docs/front-end/GENERIC_MODALS.md)** — Modal implementation details.
- **[front-end/GENERIC_TRACKER.md](../docs/front-end/GENERIC_TRACKER.md)** — Tracker component props, events, and data format.
- **[front-end/GENERIC_TAGS.md](../docs/front-end/GENERIC_TAGS.md)** — `GenericTag` props, events, and toggle behavior.

### Security & Authentication
- **[other/AUTH_SECURITY_ASSESSMENT.md](../docs/other/AUTH_SECURITY_ASSESSMENT.md)** — Authentication, session security, access control.
- **[other/CSRF_IMPLEMENTATION.md](../docs/other/CSRF_IMPLEMENTATION.md)** — CSRF token handling and validation.

### Known Issues
- **[KNOWN_ISSUES.md](../docs/KNOWN_ISSUES.md)** — Bugs, stale code, and documentation drift register.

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

