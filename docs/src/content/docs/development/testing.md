---
title: Testing and workflows
description: Verification commands, test boundaries, and change checklists.
---

## Verification commands

Run the checks appropriate to the code you changed:

```bash
npm test
npm run lint
npm run build
npm run doctor
npm run build -w docs
```

`npm run doctor` expects a running application at `http://127.0.0.1:3000` unless `WEATHER_STARTER_URL` points elsewhere. For the default Portless development server:

```bash
WEATHER_STARTER_URL=http://weather-starter.localhost:1355 npm run doctor
```

## Backend tests

Vitest runs in Node with forked workers and sequential file execution. The current suite covers:

| Test area | Main guarantees |
| --- | --- |
| Weather client | Product aggregation, nearest-area selection, 11 upstream calls, partial failure, unavailable fallback. |
| Location routes | List, create, coordinate validation, duplicates, get, delete, refresh, provider errors. |
| Server | Health response and frontend interaction-event validation. |

Tests isolate state with temporary SQLite files and inject a fake weather client into the location router. Prefer this dependency boundary over making live provider calls in the suite.

```bash
npm test
npm run test:watch
```

## Adding a weather field

A new persisted reading crosses several explicit boundaries:

```mermaid
flowchart LR
  provider[Provider response] --> client[weather.ts parser]
  client --> snapshot[Backend WeatherSnapshot]
  snapshot --> schema[Drizzle column + migration]
  schema --> mapping[db.ts row mapping]
  mapping --> api[Location JSON]
  api --> type[Frontend type]
  type --> ui[Component + formatting]
  ui --> tests[Fixtures and tests]
```

Use this checklist:

1. Confirm the product's unit, timestamp, spatial model, missing-value behavior, and official response shape.
2. Add an explicitly named, nullable field to the backend snapshot contract.
3. Parse it defensively and keep its upstream failure isolated where possible.
4. Add the Drizzle column, row mapping, update mapping, and migration.
5. Mirror the JSON field in `frontend/src/types.ts`.
6. Add presentation formatting without changing the stored unit.
7. Test normal, missing, malformed, and provider-error cases.
8. Update the API and weather-client documentation.

## Changing the API

Route behavior belongs in `backend/src/routes`, while provider logic stays in `backend/src/weather.ts` and SQL behavior stays in `backend/src/db.ts`. Add Supertest coverage for success, validation, not-found, and upstream failure paths. Keep error responses in the existing `{ "detail": "..." }` shape so `frontend/src/api.ts` can surface them.

## Changing the frontend

Shared server state and mutations belong in `WeatherStoreProvider`. Keep reusable display conversions in formatting helpers, and send server requests through `frontend/src/api.ts`. When adding a user interaction, logging should remain best effort and must not gate the action.

The UI currently has no automated browser test suite. Verify responsive layouts, keyboard behavior, empty/error/loading states, all six themes, and compact/full-screen map modes manually when those areas change.

## Database changes

After changing `backend/src/schema.ts`:

```bash
npm run db:generate
npm run db:migrate
npm test
```

Inspect generated SQL before committing it. Use `npm run reset` only when discarding local saved locations is acceptable.

## Documentation changes

Run `npm run docs` while editing. Mermaid fences render through `astro-mermaid`; a malformed diagram should fail the docs build rather than ship as an unrendered block.

Before handing off a docs change:

```bash
npm run build -w docs
```
