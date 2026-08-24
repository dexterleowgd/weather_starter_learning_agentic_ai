---
title: Data flow
description: Location creation, refresh, snapshot persistence, and failure behavior.
---

The app uses a latest-snapshot model. Page loads read SQLite; only creating or manually refreshing a location calls the weather provider.

## Create and initial refresh

```mermaid
sequenceDiagram
  actor User
  participant UI as React UI
  participant Store as WeatherStore
  participant API as Express locations route
  participant DB as SQLite / Drizzle
  participant Client as SingaporeWeatherClient
  participant Provider as data.gov.sg APIs

  User->>UI: Submit latitude and longitude
  UI->>Store: createLocation(latitude, longitude)
  Store->>API: POST /api/locations
  API->>API: Validate numbers and Singapore bounds
  API->>DB: Insert location with "Not refreshed" snapshot
  API->>Client: getCurrentWeather(latitude, longitude)
  Client->>Provider: Fetch 11 weather products concurrently
  Provider-->>Client: Product responses or request failures
  Client->>Client: Select spatial readings and merge snapshot
  Client-->>API: Normalized WeatherSnapshot
  API->>DB: Replace stored snapshot
  API-->>Store: 201 Location
  Store->>API: GET /api/locations
  API-->>Store: Newest-first saved locations
  Store-->>UI: Select and render the new location
```

The row is inserted before the weather-client call. If that client rejects with `WeatherProviderError`, creation still returns `201` with the persisted `Not refreshed` snapshot. This preserves the user's location and allows a later retry. The built-in client normally absorbs upstream request failures and returns a partial or `Unavailable` snapshot instead.

An exact latitude/longitude duplicate returns `409`. Invalid or out-of-bounds coordinates return `422` before any insert.

## Manual refresh

```mermaid
sequenceDiagram
  actor User
  participant Store as WeatherStore
  participant API as Express
  participant DB as SQLite
  participant Client as Weather client
  participant Provider as data.gov.sg

  User->>Store: Refresh selected location
  Store->>API: POST /api/locations/:id/refresh
  API->>DB: Read location
  alt Location does not exist
    API-->>Store: 404
  else Location exists
    API->>Client: getCurrentWeather(coordinates)
    Client->>Provider: Concurrent product requests
    alt Client resolves with a snapshot
      Client-->>API: Normalized snapshot
      API->>DB: Update weather columns
      API-->>Store: 200 updated Location
      Store->>API: GET /api/locations
      API-->>Store: Refreshed list
    else Client rejects with WeatherProviderError
      Client-->>API: WeatherProviderError
      API-->>Store: 502 with detail
      Note over DB: Previous snapshot remains unchanged
    end
  end
```

## Snapshot contract

Every location response contains coordinates, creation time, and one `weather` object. The object is app-owned: provider-specific payloads never cross the backend API boundary.

The snapshot preserves provider units instead of silently converting them:

| Field family | Stored unit or shape |
| --- | --- |
| Temperature and forecast range | Degrees Celsius |
| Relative humidity | Percent |
| Rainfall | Millimetres |
| Wind speed | Knots |
| Wind direction | Degrees |
| UV, PSI, PM2.5 | Provider numeric index/readings |
| Regional forecast | `[{ label, forecast }]` |
| Daily forecast | Date, text, low °C, high °C |

The wind tile converts knots to kilometres per hour for display (`knots × 1.852`), but persistence and API responses remain in knots.

## Spatial selection

Different upstream products describe different spatial concepts. The weather client deliberately keeps those selection rules separate.

| Product | Spatial model | Selection rule |
| --- | --- | --- |
| Two-hour forecast | Named forecast areas | Nearest `area_metadata.label_location`, then match forecast by area name |
| Temperature, humidity, rainfall, wind | Observation stations | Nearest station that has a finite reading in the current response |
| PSI and PM2.5 | Air-quality regions | Nearest provider region label point, then use that region's value |
| 24-hour forecast | Five broad regions | Nearest of the client-defined west, north, central, south, and east label points |
| UV and four-day forecast | Island-wide | Use the current provider value or outlook directly |

Nearest matching uses squared latitude/longitude distance. It is sufficient for this small Singapore bounding box and avoids converting coordinates into another projection.

## Partial data and freshness

The weather client catches failures per product. A failed rainfall request, for example, yields `rainfall_mm: null` while successful temperature and forecast values remain available. If the two-hour forecast is unavailable, the condition becomes `Unavailable`, but other readings can still form a valid snapshot. If every upstream request fails, the built-in client still resolves with an all-null `Unavailable` snapshot, which the route persists.

The routes also define behavior for a client-level `WeatherProviderError`, exercised through the injectable weather-client boundary in tests. Creation keeps the placeholder row and returns `201`; manual refresh returns `502` and leaves the prior snapshot unchanged.

`observed_at` is the latest timestamp found across successful current products. `valid_period_text` describes the forecast window when supplied by the two-hour product. These represent different notions of time and should not be treated as interchangeable.
