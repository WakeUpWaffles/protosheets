# Documentation Index

## Architecture & Flows

- **[SOCKETS.md](SOCKETS.md)** — Real-time communication layer: server setup, authentication, CSRF, rate limiting, rooms, event matrix, and checklist for adding new events.
- **Socket flows** (detailed sequence diagrams and step-by-step guides):
  - [flows/login-and-session.md](flows/login-and-session.md) — User login, session creation, account lockout
  - [flows/sheet-sync.md](flows/sheet-sync.md) — Character sheet edits, debouncing, broadcasts, echo guard
  - [flows/campaign-sync.md](flows/campaign-sync.md) — Campaign updates and shared state
  - [flows/password-change.md](flows/password-change.md) — Password reset with session invalidation
  - [flows/reconnect.md](flows/reconnect.md) — Disconnect/reconnect toasts and session persistence

## Back-end (`mwr-back-end`)

- [index.md](index.md) — Socket.IO server: connection helpers and all `socket.on` events. Hand-written reference.
- [constant.md](constant.md) — Reference data (weapons, armors, spells, metals, items).
- [functions.md](functions.md) — Shared helper functions.
- [sheet.md](sheet.md) — Character sheet CRUD and access control.
- [users.md](users.md) — Authentication, sessions, and password management.
- [campaign.md](campaign.md) — Campaign CRUD and access control.

`constant.md`, `functions.md`, `sheet.md`, `users.md`, and `campaign.md` are generated from JSDoc
comments. To regenerate them after changing back-end code, run from `mwr-back-end/`:

```
npm run docs
```

`index.md` is written by hand since `index.js` has no exported functions for the generator to pick up.

## Front-end (`mwr-front-end`)

- [front-end/GENERIC_POPUPS.md](front-end/GENERIC_POPUPS.md) — Reusable popup and modal component patterns.
- [front-end/GENERIC_MODALS.md](front-end/GENERIC_MODALS.md) — Modal implementation details.
- [front-end/GENERIC_TRACKER.md](front-end/GENERIC_TRACKER.md) — Tracker component props, events, and data format.

## Data & Infrastructure

- [DATABASE.md](DATABASE.md) — Redis schema, keys, data structures, and queries.

## Security

- [other/AUTH_SECURITY_ASSESSMENT.md](other/AUTH_SECURITY_ASSESSMENT.md) — Authentication, session security, and access control.
- [other/CSRF_IMPLEMENTATION.md](other/CSRF_IMPLEMENTATION.md) — CSRF token handling and backend validation.

## Known Issues

- [KNOWN_ISSUES.md](KNOWN_ISSUES.md) — Bugs, stale code, and documentation drift.
