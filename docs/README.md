# Documentation Index

## Architecture & Flows

- **[SOCKETS.md](SOCKETS.md)** — Real-time communication layer: server setup, authentication, CSRF, rate limiting, rooms, event matrix, and checklist for adding new events.
- **Socket flows** (detailed sequence diagrams and step-by-step guides):
  - [flows/login-and-session.md](flows/login-and-session.md) — User login, session creation, account lockout
  - [flows/sheet-sync.md](flows/sheet-sync.md) — Character sheet edits, debouncing, broadcasts, echo guard
  - [flows/sheet-rename.md](flows/sheet-rename.md) — Sheet rename, Copy ID, campaigns referencing sheets by ID
  - [flows/campaign-sync.md](flows/campaign-sync.md) — Campaign updates and shared state
  - [flows/password-change.md](flows/password-change.md) — Password reset with session invalidation
  - [flows/reconnect.md](flows/reconnect.md) — Disconnect/reconnect toasts and session persistence

## Back-end (`mwr-back-end`)

- [index.md](index.md) — Socket.IO server: all `socket.on` events and connection helpers. Hand-written reference.
- [back-end/index.md](back-end/index.md) — JSDoc'd helpers from `index.js` only (generated; not the socket events).
- [back-end/constant.md](back-end/constant.md) — Reference data (weapons, armors, spells, metals, items) (generated).
- [back-end/functions.md](back-end/functions.md) — Shared helper functions (generated).
- [back-end/sheet.md](back-end/sheet.md) — Character sheet CRUD, rename and access control (generated).
- [back-end/users.md](back-end/users.md) — Authentication, sessions, and password management (generated).
- [back-end/data-objects-campaign.md](back-end/data-objects-campaign.md) — Campaign CRUD and access control (generated).

Everything under `back-end/` is generated from JSDoc comments. To regenerate after changing back-end code, run from `mwr-back-end/`:

```
npm run docs
```

`docs/index.md` is written by hand and covers the socket events. `back-end/campaign.md` is a stale duplicate of `back-end/data-objects-campaign.md` (see [KNOWN_ISSUES.md](KNOWN_ISSUES.md)).

## Front-end (`mwr-front-end`)

- [front-end/GENERIC_POPUPS.md](front-end/GENERIC_POPUPS.md) — Reusable popup and modal component patterns.
- [front-end/GENERIC_MODALS.md](front-end/GENERIC_MODALS.md) — Modal implementation details.
- [front-end/GENERIC_TRACKER.md](front-end/GENERIC_TRACKER.md) — Tracker component props, events, and data format.
- [front-end/GENERIC_TAGS.md](front-end/GENERIC_TAGS.md) — `GenericTag` props, events, and toggle behavior.

## Data & Infrastructure

- [DATABASE.md](DATABASE.md) — Redis schema, keys, data structures, and queries.

## Security

- [other/AUTH_SECURITY_ASSESSMENT.md](other/AUTH_SECURITY_ASSESSMENT.md) — Authentication, session security, and access control.
- [other/CSRF_IMPLEMENTATION.md](other/CSRF_IMPLEMENTATION.md) — CSRF token handling and backend validation.

## Known Issues

- [KNOWN_ISSUES.md](KNOWN_ISSUES.md) — Bugs, stale code, and documentation drift.
