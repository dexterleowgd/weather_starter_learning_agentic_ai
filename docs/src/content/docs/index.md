---
title: Weather Starter Docs
description: Architecture, API, data model, and development guide for Weather Starter.
template: splash
hero:
  tagline: A source-aligned guide to the Singapore weather dashboard.
  actions:
    - text: Get started
      link: /getting-started/
      icon: right-arrow
    - text: Explore the architecture
      link: /architecture/
      icon: open-book
---

Weather Starter is a full-stack TypeScript application for saving Singapore locations and viewing their latest weather conditions. A React dashboard talks to an Express API, which combines several data.gov.sg products into one persisted SQLite snapshot per location.

## What the app does

- Saves locations by latitude and longitude, with browser geolocation as a shortcut.
- Selects the closest available forecast area, measurement station, or forecast region for each weather product.
- Displays current conditions, temperature, humidity, rainfall, wind, UV, air quality, regional periods, and a four-day outlook.
- Shows every saved location on an interactive Leaflet map.
- Refreshes weather on demand and persists the latest normalized snapshot in SQLite.
- Offers six locally persisted visual themes.

## How the pieces fit

The frontend and API share one origin. In development, Express hosts Vite as middleware and Portless exposes a stable local URL. In production, Express serves the compiled frontend directly. The browser never calls data.gov.sg or reads the database itself.

Start with [Getting started](/getting-started/) to run the project, then use [System architecture](/architecture/) and [Data flow](/architecture/data-flow/) for the implementation model.

## At a glance

| Concern | Implementation |
| --- | --- |
| UI | React 18, Vite, Tailwind CSS, Leaflet |
| State | React context store with a typed API client |
| HTTP server | Express and TypeScript |
| Weather data | Singapore data.gov.sg APIs |
| Persistence | SQLite through Drizzle ORM |
| Development URL | Portless at `http://weather-starter.localhost:1355` by default |
| Documentation | Astro Starlight with Mermaid |
