---
title: Frontend architecture
description: React component structure, store behavior, map, themes, and presentation rules.
---

The frontend is a React 18 single-page dashboard built by Vite. It has no client router and no separate backend URL: all application requests use the current origin.

## Component and state structure

```mermaid
flowchart TD
  main["main.tsx<br/>React StrictMode"] --> provider[WeatherStoreProvider]
  provider --> app[App]
  app --> layout[Layout]

  layout --> theme[ThemeSelector]
  layout --> sidebar[Sidebar]
  layout --> hero[Hero]

  sidebar --> search[Location search]
  sidebar --> add[AddLocationForm]
  sidebar --> cards[SidebarCard list]

  hero --> current[Current conditions]
  hero --> hourly[HourlyStrip]
  hero --> map[WeatherMap]
  hero --> daily[Multi-day forecast]
  hero --> tiles[Weather tiles]

  provider --> api["api.ts<br/>same-origin fetch"]
  api --> express["Express /api"]
  provider -. state and actions .-> sidebar
  provider -. state and actions .-> hero
```

## Store model

`frontend/src/state/store.tsx` owns shared application state:

- Saved locations and the selected location ID.
- Initial-list, create, refresh, and delete loading states.
- The current error message.
- Actions to load, create, select, refresh, and remove locations.

The effective selection falls back to the first location when the stored ID is absent. Because the backend sorts newest first, a newly created location naturally becomes the first card and is explicitly selected after creation.

Mutations have slightly different reconciliation strategies:

| Action | Store behavior |
| --- | --- |
| Create | POST, reload the full list, select the returned ID. |
| Refresh | POST, then reload the full list. |
| Delete | DELETE, remove locally, then choose a remaining fallback. |

## User workflows

### Add a location

The form accepts manual coordinates or the browser Geolocation API. Geolocation requests high accuracy with a ten-second timeout and accepts a cached position up to 60 seconds old. Browser permission and availability errors are translated into user-facing messages. The backend remains the authority for Singapore bounds.

### Browse locations

The sidebar filters cards by forecast area or condition. Selecting a card updates the main dashboard and highlighted map pin. The newest saved entry is labeled `Home`; this is a display convention, not persisted primary-location metadata.

### Refresh and delete

The hero refresh action replaces the selected location's latest snapshot. Each sidebar card can be deleted. Loading and error state live in the shared store so the affected controls and dashboard stay consistent.

## Dashboard presentation

The hero composes several views from a single snapshot:

- Current condition, temperature, daily range, update time, and valid period.
- Regional 24-hour forecast periods in a horizontal strip.
- Saved locations on a Leaflet map with permanent temperature/condition labels.
- The available four-day outlook with proportional temperature range bars.
- Condition, air quality, wind, UV, temperature, rainfall, humidity, and forecast-high tiles.

Display helpers convert or classify values without changing the API contract. Wind speed is shown in km/h after converting stored knots, direction becomes a compass label, PSI maps to an air-quality classification, and nullable values render an unavailable state.

## Map behavior

`WeatherMap` centers on Singapore when empty, zooms to one saved point, and fits bounds around multiple points. The compact card can open a full-screen dialog; `Escape` closes it and document scrolling is locked while expanded. Marker selection updates the same store selection used by the sidebar.

Map pins use saved application data. Only background tiles are requested live from CARTO's light basemap service.

## Themes

`ThemeSelector` supports `apple`, `tropical`, `sunrise`, `station`, `noir`, and `radar`. The selected ID is saved under `weather-starter-theme` in `localStorage` and applied as `data-theme` on the root HTML element. CSS custom properties in `frontend/src/index.css` supply each theme's tokens and component overrides.

## Interaction telemetry

Create, open, refresh, delete, map, and related actions call the best-effort `logInteraction` helper. It posts a validated event name, metadata, and pathname to `/api/logs`. The helper intentionally swallows logging errors so observability cannot break the primary workflow.
