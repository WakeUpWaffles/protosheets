# mwr-front-end

The Protosheets player sheet web UI: a Vue 3 + Vite + Tailwind CSS app for building and managing TTRPG character sheets, with live sync to the campaign.

## Requirements

- Node.js with npm

## Getting started

```sh
npm install
npm run dev
```

Vite serves the app on port 5173. In development it connects to the back end at `http://localhost:3000`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server with hot reload |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run unit tests (`node --test`) |

## Choosing the back end

The back end URL is selected by `MWR_ENV`, which Vite injects at build time (see `vite.config.js`). It defaults to `development`.

| `MWR_ENV` | Back end URL |
| --- | --- |
| `development` (default) | `http://localhost:3000` |
| `qa` | `https://api.qa.protosheets.com` |
| `production` | `https://api.protosheets.com` |

Example — build against QA:

```sh
MWR_ENV=qa npm run build
```