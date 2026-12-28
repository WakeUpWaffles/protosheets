# Protosheets

Protosheets is a digital player sheet for tabletop RPGs. Players build and manage their characters online, and every edit syncs live to everyone in the campaign. If you run a tabletop campaign and want one place for character sheets, this is for you.

- **Live app:** [protosheets.com](https://protosheets.com)
- **QA:** [qa.protosheets.com](https://qa.protosheets.com)

## How it's built

Two Node.js apps talk to each other over Socket.IO, a library for real-time client-server communication:

| App | What it is | Stack |
| --- | --- | --- |
| `mwr-back-end/` | API server: auth, sessions, sheets, campaigns | Express + Socket.IO + Redis |
| `mwr-front-end/` | Web UI | Vue 3 + Vite + Tailwind CSS + Pinia |

All state lives in Redis, an in-memory key-value database. There is no relational database. Sheets, campaigns, and users are Redis data structures. See [docs/DATABASE.md](docs/DATABASE.md) for the schema.

All real-time communication — sheet edits, campaign updates, login — goes through Socket.IO events, not REST endpoints. The full event reference is in [docs/SOCKETS.md](docs/SOCKETS.md).

## Requirements

- Node.js with npm
- A running Redis instance

## Quick start

> ⚠️ The back end will not start without a Redis URL. Complete step 1's environment setup *before* running the server.

### 1. Start the back end

Install dependencies:

```sh
cd mwr-back-end
npm install
```

Set `MWR_REDIS_URL` to your Redis connection URL, then start the server with hot reload:

```sh
# Windows (PowerShell)
$env:MWR_REDIS_URL = "redis://127.0.0.1:6379"
npm run dev
```

```sh
# macOS / Linux
MWR_REDIS_URL=redis://127.0.0.1:6379 npm run dev
```

The server listens on port 3000. On Windows you can also run `start-back-end.bat`, which starts `nodemon ./index.js`.

### 2. Start the front end

In a second terminal:

```sh
cd mwr-front-end
npm install
npm run dev
```

Vite serves the app on port 5173. In development the front end connects to the back end at `http://localhost:3000` automatically. No extra configuration needed.

## Environment variables

### Back end

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `MWR_REDIS_URL` | yes | — | Redis connection URL, e.g. `redis://127.0.0.1:6379` |
| `PORT` | no | `3000` | Port the server listens on |
| `MWR_ENV` | no | `development` | Selects the CORS origin whitelist: `development`, `qa`, or `production` |

### Optional integrations

These power the Tally form → Gitea issue intake webhook (`POST /webhooks/tally-issue`). Leave them unset to disable it. Everything else works without them.

| Variable | Purpose |
| --- | --- |
| `TALLY_WEBHOOK_SECRET` | Secret used to verify incoming webhook signatures |
| `GITEA_URL` | Gitea instance URL, e.g. `https://git.example.com` |
| `GITEA_TOKEN` | Personal access token with repo scope |
| `GITEA_OWNER` | Repository owner or org |
| `GITEA_REPO` | Repository name |

### Front end

The front end reads `MWR_ENV` at build time to pick which back end to connect to:

| `MWR_ENV` | Back end URL |
| --- | --- |
| `development` (default) | `http://localhost:3000` |
| `qa` | `https://api.qa.protosheets.com` |
| `production` | `https://api.protosheets.com` |

Example — build against QA:

```sh
MWR_ENV=qa npm run build
```

## Common tasks

| Task | Command | Where |
| --- | --- | --- |
| Run tests | `npm test` | `mwr-front-end/` |
| Production build | `npm run build` | `mwr-front-end/` |
| Preview production build | `npm run preview` | `mwr-front-end/` |
| Regenerate back-end API docs | `npm run docs` | `mwr-back-end/` |
| Run a data migration | see `scripts/` | repo root |

## Documentation

In-depth docs live in [`docs/`](docs/), indexed at [docs/README.md](docs/README.md):

- **[docs/SOCKETS.md](docs/SOCKETS.md)** — real-time layer: authentication, rooms, event matrix
- **[docs/DATABASE.md](docs/DATABASE.md)** — Redis schema and queries
- **[docs/TESTING.md](docs/TESTING.md)** — how to test
- **[docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md)** — known bugs and doc drift

## Repository layout

```
protosheets/
├── mwr-back-end/      # Express + Socket.IO server, Redis data layer
├── mwr-front-end/     # Vue 3 + Vite web app
├── docs/              # In-depth documentation (start at docs/README.md)
├── scripts/           # One-off data migration scripts
└── start-*.bat        # Windows convenience launchers
```