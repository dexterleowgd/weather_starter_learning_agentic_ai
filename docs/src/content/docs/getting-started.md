---
title: Getting started
description: Install, configure, and run Weather Starter locally.
---

## Prerequisites

- A current Node.js release with npm. The project uses Node's built-in SQLite API, so Node 22 or newer is the safest choice.
- Network access to data.gov.sg for live weather refreshes and to CARTO for browser map tiles.

## Install and run

From the workspace root:

```bash
npm install
npm run dev
```

The development script starts one Express process with Vite middleware, then publishes it through Portless. Open the URL printed by Portless, normally:

```text
http://weather-starter.localhost:1355
```

The frontend uses relative `/api` URLs, so there is no separate frontend API origin to configure.

## Environment variables

Copy `.env.example` to `.env` only when you need to override a default.

| Variable | Default | Purpose |
| --- | --- | --- |
| `WEATHER_API_KEY` | unset | Optional data.gov.sg API key, sent server-side as `x-api-key`. |
| `PORTLESS_PORT` | `1355` | Local Portless proxy port used by `npm run dev`. |
| `PORTLESS_HTTPS` | `0` | Set to `1` to request an HTTPS Portless URL. |
| `DATABASE_PATH` | `backend/weather.db` | Overrides the SQLite database location. |
| `PORT` | `3000` | Express listening port outside the Portless development wrapper. |
| `LOG_LEVEL` | `info` | Pino log level. |
| `LOG_FILE_PATH` | `backend/logs/app.log` | Structured application log file. |
| `WEATHER_STARTER_URL` | `http://127.0.0.1:3000` | Base URL checked by `npm run doctor`. |

Keep `WEATHER_API_KEY` on the backend. No `VITE_` weather credential is needed or expected.

## Documentation site

Run the Starlight documentation server from the root:

```bash
npm run docs
```

Astro normally serves the docs at `http://localhost:4321`. The docs are a separate development process from the application.

## Common commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run Express, Vite, and Portless for local app development. |
| `npm run docs` | Run the Starlight documentation server. |
| `npm run build` | Build `frontend/dist` and compile the backend to `backend/dist`. |
| `npm run start` | Serve the production build from Express. Run `npm run build` first. |
| `npm test` | Run the backend Vitest suite once. |
| `npm run test:watch` | Run Vitest in watch mode. |
| `npm run lint` | Lint frontend and backend TypeScript. |
| `npm run format` | Format frontend and backend sources with Prettier. |
| `npm run doctor` | Check `/health` and `/api/locations` on a running server. |
| `npm run db:generate` | Generate a Drizzle migration after a schema change. |
| `npm run db:migrate` | Apply migrations to the configured database. |
| `npm run reset` | Delete the local database and its WAL files. This removes saved locations. |

## Production build

```bash
npm run build
npm start
```

The production server listens on `127.0.0.1:3000` unless `PORT` is set. It serves `/api/*` itself and returns `frontend/dist/index.html` for other application routes.

## First request

After the app starts, add coordinates through the sidebar or call the API directly:

```bash
curl -X POST http://weather-starter.localhost:1355/api/locations \
  -H 'Content-Type: application/json' \
  -d '{"latitude":1.3521,"longitude":103.8198}'
```

Coordinates must fall inside the backend's Singapore bounding box: latitude `1.1`–`1.5` and longitude `103.6`–`104.1`.
