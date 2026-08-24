---
title: HTTP API
description: Weather Starter routes, payloads, status codes, and response types.
---

All application endpoints are served by the Express process. The frontend calls them with relative URLs, but the examples below use the default development origin.

## Endpoints

| Method | Path | Success | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | `200` | Process health check. |
| `GET` | `/api/locations` | `200` | List locations newest first. |
| `POST` | `/api/locations` | `201` | Save coordinates and attempt an initial refresh. |
| `GET` | `/api/locations/:id` | `200` | Read one saved location. |
| `DELETE` | `/api/locations/:id` | `204` | Delete one saved location. |
| `POST` | `/api/locations/:id/refresh` | `200` | Fetch and persist a new snapshot. |
| `POST` | `/api/logs` | `204` | Record a structured frontend interaction event. |

Unhandled exceptions are logged and returned as `500 {"detail":"Internal server error"}`.

## Location resource

```json
{
  "id": 1,
  "latitude": 1.3521,
  "longitude": 103.8198,
  "created_at": "2026-08-24T08:00:00",
  "weather": {
    "condition": "Partly Cloudy",
    "observed_at": "2026-08-24T08:05:00+08:00",
    "source": "api-open.data.gov.sg",
    "area": "Bishan",
    "valid_period_text": "4:00 PM – 6:00 PM",
    "temperature_c": 30.2,
    "humidity_percent": 72,
    "rainfall_mm": 0,
    "wind_speed_knots": 6.1,
    "wind_direction_degrees": 140,
    "forecast_low_c": 25,
    "forecast_high_c": 33,
    "uv_index": 5,
    "psi_twenty_four_hourly": 47,
    "pm25_one_hourly": 9,
    "air_quality_region": "central",
    "forecast_periods": [
      { "label": "4:00 PM – 6:00 PM", "forecast": "Partly Cloudy" }
    ],
    "daily_forecast": [
      {
        "date": "2026-08-25",
        "forecast": "Thundery Showers",
        "temperature_low_c": 25,
        "temperature_high_c": 33
      }
    ]
  }
}
```

This is an illustrative shape. Nullable measurements remain `null` when a product is unavailable, and forecast arrays may be empty.

## Create a location

```http
POST /api/locations
Content-Type: application/json

{"latitude":1.3521,"longitude":103.8198}
```

The route converts both values with JavaScript's `Number` constructor, then requires finite coordinates within latitude `1.1`–`1.5` and longitude `103.6`–`104.1`.

| Status | Meaning |
| --- | --- |
| `201` | Row created. The response contains refreshed weather or the initial `Not refreshed` snapshot if the first provider call failed. |
| `409` | A row with the exact latitude and longitude already exists. |
| `422` | Coordinates are missing, not numeric, or outside the accepted Singapore bounds. |

## Read and delete

`GET /api/locations/:id` returns one location or `404`. `DELETE /api/locations/:id` returns an empty `204` response on success and `404` for an invalid, non-positive, or missing integer ID.

```bash
curl http://weather-starter.localhost:1355/api/locations/1
curl -X DELETE http://weather-starter.localhost:1355/api/locations/1
```

## Refresh

```bash
curl -X POST http://weather-starter.localhost:1355/api/locations/1/refresh
```

The route returns `404` if the location does not exist. If the weather client rejects with `WeatherProviderError`, the route returns `502` with a human-readable `detail` and leaves the previous database snapshot intact. The built-in client catches upstream failures per product, so those requests normally return `200` with a partial snapshot—or an all-null `Unavailable` snapshot if every product fails.

## Frontend interaction logs

The frontend sends best-effort events to `/api/logs` with `keepalive: true`. Logging failure never interrupts a user action.

```json
{
  "event": "location_refresh_clicked",
  "metadata": { "locationId": 1 },
  "page": "/"
}
```

`event` must match `^[a-z][a-z0-9_.:-]{1,63}$`. `metadata`, when provided, must be an object; `page` is optional. Invalid bodies return `422`. Valid events are written through Pino with the message `frontend interaction`.
