---
title: Weather client
description: How provider products become one source-aware location snapshot.
---

`SingaporeWeatherClient` is the application's anti-corruption layer around data.gov.sg. Routes give it coordinates; it returns the stable `WeatherSnapshot` type used by the database and frontend.

## Aggregation pipeline

```mermaid
flowchart LR
  coords["Location coordinates"] --> client[SingaporeWeatherClient]

  client --> area["2-hour area forecast"]
  client --> station["5 station-reading products"]
  client --> uv["UV index"]
  client --> air["PSI + PM2.5"]
  client --> regional["24-hour regional forecast"]
  client --> daily["4-day island-wide outlook"]

  area --> normalize["Spatial selection<br/>and normalization"]
  station --> normalize
  uv --> normalize
  air --> normalize
  regional --> normalize
  daily --> normalize

  normalize --> snapshot["WeatherSnapshot<br/>app-owned schema"]
```

One refresh performs 11 upstream HTTP calls. The top-level groups run concurrently.

| Product | Endpoint | Snapshot fields |
| --- | --- | --- |
| Two-hour forecast | `/v2/real-time/api/two-hr-forecast` | `condition`, `area`, `valid_period_text` |
| Air temperature | `/v2/real-time/api/air-temperature` | `temperature_c` |
| Relative humidity | `/v2/real-time/api/relative-humidity` | `humidity_percent` |
| Rainfall | `/v2/real-time/api/rainfall` | `rainfall_mm` |
| Wind speed | `/v2/real-time/api/wind-speed` | `wind_speed_knots` |
| Wind direction | `/v2/real-time/api/wind-direction` | `wind_direction_degrees` |
| UV index | `/v2/real-time/api/uv` | `uv_index` |
| PSI | `/v2/real-time/api/psi` | `psi_twenty_four_hourly`, region |
| PM2.5 | `/v2/real-time/api/pm25` | `pm25_one_hourly` |
| 24-hour forecast | `/v2/real-time/api/twenty-four-hr-forecast` | low/high and regional `forecast_periods` |
| Four-day forecast | `https://api.data.gov.sg/v1/environment/4-day-weather-forecast` | `daily_forecast` |

The default v2 origin is `https://api-open.data.gov.sg`. The legacy four-day endpoint uses `https://api.data.gov.sg` and has a different response shape.

## Selection and normalization

The client never assumes that a forecast area, station, and air-quality region are the same location. It applies product-specific matching:

- Area forecast: nearest forecast label point, then forecast by area name.
- Sensor readings: nearest station that also has a finite value in that response.
- Air quality: nearest region label point, then region-keyed PSI and PM2.5 values.
- Regional forecast: nearest of five broad, locally defined Singapore region points.
- Island-wide values: current UV and daily outlook are used without local matching.

Provider numbers can arrive as strings or numeric values. They are converted to finite JavaScript numbers; unusable values become `null`. Forecast collections become small arrays with stable snake_case field names.

## Time semantics

Each product can carry a different timestamp. The client chooses the latest successful observation timestamp for `observed_at`. It separately formats the two-hour product's validity window into `valid_period_text`.

These fields answer different questions:

- `observed_at`: when the freshest contributing reading was observed.
- `valid_period_text`: the period for which the short-range condition forecast applies.
- `created_at`: when the saved location row was created, not when weather was observed.

## Failure handling

Every request has an `AbortController` timeout of eight seconds by default. The client converts network failures, timeouts, provider error codes, and non-success HTTP responses into `WeatherProviderError` messages. Rate limiting (`429`) and authentication failures (`401`/`403`) receive specific messages.

Product groups are isolated with per-product fallbacks. A snapshot can therefore contain successful current temperature alongside a missing UV value. If the area forecast is absent, the condition is `Unavailable`. If every request fails, the concrete client still resolves with an `Unavailable` snapshot whose measurements are null, and a refresh persists it.

The route layer separately handles a rejected `WeatherProviderError`: creation retains the placeholder row, while manual refresh returns `502` without writing. This branch is useful for injected clients and future client-level failures, but ordinary upstream request failures are absorbed by the current aggregation logic.

## Authentication boundary

When `WEATHER_API_KEY` is present, the client sends it as the `x-api-key` request header. The variable is read only by the backend and should never be exposed in frontend code or a `VITE_` variable.

## Extending the client

When adding a provider product:

1. Add an app-owned field to `WeatherSnapshot` and its frontend mirror.
2. Decide whether the product is station-, area-, region-, or island-wide data.
3. Parse values and timestamps defensively; keep provider units explicit in field names.
4. Add database columns and a generated migration if the value is persisted.
5. Keep the product failure isolated unless the entire snapshot genuinely depends on it.
6. Add fixtures for success, missing data, malformed values, and provider failure.

Provider references: [Weather forecast collection](https://data.gov.sg/collections/weather-forecast/view), [real-time weather readings](https://data.gov.sg/collections/realtime-weather-readings/view), and [two-hour forecast dataset](https://data.gov.sg/datasets/d_3f9e064e25005b0e42969944ccaf2e7a/view).
