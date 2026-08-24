---
title: System architecture
description: Runtime topology and responsibilities across the Weather Starter stack.
---

Weather Starter is a same-origin application. Express owns the HTTP server and API, while React owns browser rendering and interaction. The backend is also the boundary for SQLite and data.gov.sg access.

## Development topology

```mermaid
flowchart LR
  browser["Browser<br/>React dashboard"]
  portless["Portless<br/>weather-starter.localhost:1355"]
  express["Express server<br/>random internal port"]
  vite["Vite middleware<br/>frontend source + HMR"]
  api["/api routes"]
  db["SQLite<br/>backend/weather.db"]
  weather["SingaporeWeatherClient"]
  dgov["data.gov.sg<br/>weather and air-quality APIs"]
  tiles["CARTO / OpenStreetMap<br/>map tiles"]
  logs["Pino<br/>stdout + app.log"]

  browser --> portless --> express
  express --> vite
  express --> api
  api --> db
  api --> weather --> dgov
  express --> logs
  browser --> tiles
```

`scripts/dev.mjs` gives Portless the name `weather-starter` and launches `tsx watch backend/src/server.ts`. Express mounts the Vite development server after its own health and API routes, so browser navigation and `/api` calls use one origin.

Map tiles are the exception to the backend boundary: Leaflet requests CARTO's basemap tiles directly from the browser and displays OpenStreetMap/CARTO attribution.

## Production topology

```mermaid
flowchart LR
  browser[Browser] --> express["Express<br/>127.0.0.1:PORT"]
  express --> api["/api/*"]
  express --> static["frontend/dist<br/>static assets + SPA fallback"]
  api --> db[(SQLite)]
  api --> client[SingaporeWeatherClient]
  client --> provider[data.gov.sg]
```

`npm run build` creates both deployable halves: Vite writes `frontend/dist`, and TypeScript writes `backend/dist`. `npm start` runs the compiled server with `NODE_ENV=production`.

## Responsibilities

| Area | Owns | Does not own |
| --- | --- | --- |
| React frontend | Interaction, selected location, loading states, map, themes, presentation formatting | Provider requests, credentials, SQL |
| Express API | Validation, HTTP status codes, refresh orchestration, interaction logging | Browser layout or persisted UI preferences |
| Weather client | Provider calls, spatial selection, units, timestamp selection, response normalization | HTTP route behavior or database writes |
| Database layer | Migrations, location CRUD, latest snapshot persistence | Historical time series or upstream fetching |
| Starlight docs | Project documentation and Mermaid rendering | Application runtime |

## Source map

```text
backend/src/server.ts             HTTP composition, logging, Vite/static serving
backend/src/routes/locations.ts   Location resource and refresh endpoints
backend/src/weather.ts            data.gov.sg aggregation and normalization
backend/src/db.ts                 SQLite connection and data access
backend/src/schema.ts             Drizzle and snapshot types
frontend/src/state/store.tsx      Client state and user workflows
frontend/src/api.ts               Typed same-origin HTTP client
frontend/src/components/          Dashboard presentation and interaction
```

For the behavior between these boundaries, see [Data flow](/architecture/data-flow/).
