# Documentation Index

## Back-end (`mwr-back-end`)

- [index.md](index.md) — Socket.IO server: connection helpers and all `socket.on` events.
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

## Security

- [AUTH_SECURITY_ASSESSMENT.md](AUTH_SECURITY_ASSESSMENT.md)
- [CSRF_IMPLEMENTATION.md](CSRF_IMPLEMENTATION.md)
