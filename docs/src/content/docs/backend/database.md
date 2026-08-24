---
title: Database
description: SQLite schema, migrations, and the latest-snapshot persistence model.
---

Weather Starter uses one SQLite table, `locations`, through Drizzle ORM. The default file is `backend/weather.db`; set `DATABASE_PATH` to use another file.

## Data model

```mermaid
erDiagram
  LOCATIONS {
    integer id PK
    real latitude UK
    real longitude UK
    text created_at
    text condition
    text observed_at
    text source
    text area
    text valid_period_text
    real temperature_c
    real humidity_percent
    real rainfall_mm
    real wind_speed_knots
    real wind_direction_degrees
    real forecast_low_c
    real forecast_high_c
    real uv_index
    real psi_twenty_four_hourly
    real pm25_one_hourly
    text air_quality_region
    text forecast_periods_json
    text daily_forecast_json
  }
```

The latitude/longitude pair has a unique index. Scalar weather fields are flattened into the row; `forecast_periods` and `daily_forecast` are JSON-encoded text columns. Database helpers parse those arrays and reconstruct the nested API `weather` object.

## Snapshot behavior

The table stores one latest snapshot per location. A refresh updates the existing weather columns rather than appending a historical reading. Consequently:

- Listing locations is fast and does not depend on provider availability.
- A refresh replaces the snapshot atomically after the weather client resolves.
- The current schema cannot produce historical charts or trends.

New rows start with `condition: "Not refreshed"`, `source: "not-refreshed"`, nullable readings, and empty forecast arrays. Creation then attempts to replace those defaults immediately. A rejected `WeatherProviderError` leaves the existing row unchanged; upstream failures absorbed by the built-in client can instead produce and persist an `Unavailable` snapshot.

## Connection lifecycle

Importing the database module:

1. Resolves and creates the parent directory for the configured file.
2. Opens SQLite through Node's built-in `DatabaseSync`.
3. Enables write-ahead logging with `journal_mode = WAL`.
4. Applies the SQL migrations in `backend/drizzle`.
5. Exposes typed list, create, get, delete, and snapshot-update helpers.

Locations are returned newest first.

## Schema changes

Edit `backend/src/schema.ts`, then generate and inspect a migration:

```bash
npm run db:generate
npm run db:migrate
```

Startup also applies checked-in migrations automatically. Keep these layers aligned when adding a persisted field:

1. `WeatherSnapshot` and Drizzle columns in `backend/src/schema.ts`.
2. Row-to-object mapping, defaults, insert/update behavior in `backend/src/db.ts`.
3. Generated SQL under `backend/drizzle`.
4. The mirrored frontend type in `frontend/src/types.ts`.
5. Weather parsing, API tests, and the relevant UI.

## Resetting local data

```bash
npm run reset
```

This removes the configured SQLite file plus its `-wal` and `-shm` companions. The operation permanently removes saved local locations; the next server start recreates and migrates the database.
