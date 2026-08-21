import { useEffect, useMemo, useRef, useState } from "react";
import { divIcon, latLngBounds, type Map as LeafletMap } from "leaflet";
import {
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import { logInteraction } from "../api";
import { useStore } from "../state/store";
import type { Location } from "../types";
import { CloseIcon, ExpandIcon, MapIcon } from "./icons";
import { formatTemperature } from "./format";

const SINGAPORE_CENTER: [number, number] = [1.3521, 103.8198];

function getLocationName(location: Location): string {
  return (
    location.weather.area ||
    `${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)}`
  );
}

function MapViewport({
  locations,
  expanded,
}: {
  locations: Location[];
  expanded: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    const resizeFrame = window.requestAnimationFrame(() => {
      map.invalidateSize();

      if (locations.length === 0) {
        map.setView(SINGAPORE_CENTER, expanded ? 12 : 11, { animate: false });
        return;
      }

      if (locations.length === 1) {
        map.setView(
          [locations[0].latitude, locations[0].longitude],
          expanded ? 14 : 13,
          {
            animate: false,
          },
        );
        return;
      }

      const bounds = latLngBounds(
        locations.map((location) => [location.latitude, location.longitude]),
      );
      map.fitBounds(bounds, {
        padding: expanded ? [110, 110] : [55, 55],
        maxZoom: 14,
      });
    });

    return () => window.cancelAnimationFrame(resizeFrame);
  }, [expanded, locations, map]);

  return null;
}

function PinIcon(selected: boolean) {
  return divIcon({
    className: "weather-map-pin-shell",
    html: `<span class="weather-map-pin${selected ? " weather-map-pin--selected" : ""}"><span></span></span>`,
    iconSize: [30, 38],
    iconAnchor: [15, 35],
    tooltipAnchor: [0, -34],
  });
}

interface MapCanvasProps {
  locations: Location[];
  selectedId: number | null;
  expanded: boolean;
  onSelect: (id: number) => void;
  onReady?: (map: LeafletMap) => void;
}

function MapCanvas({
  locations,
  selectedId,
  expanded,
  onSelect,
  onReady,
}: MapCanvasProps) {
  const icons = useMemo(
    () =>
      new Map(
        locations.map((location) => [
          location.id,
          PinIcon(location.id === selectedId),
        ]),
      ),
    [locations, selectedId],
  );

  return (
    <MapContainer
      center={SINGAPORE_CENTER}
      zoom={11}
      zoomControl={expanded}
      attributionControl={expanded}
      scrollWheelZoom={expanded}
      doubleClickZoom={expanded}
      dragging
      className="h-full w-full"
      ref={onReady}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
      />
      <MapViewport locations={locations} expanded={expanded} />
      {locations.map((location) => {
        const area = getLocationName(location);
        const temperature = formatTemperature(location.weather.temperature_c);
        const condition =
          location.weather.condition?.trim() || "Weather unavailable";

        return (
          <Marker
            key={location.id}
            position={[location.latitude, location.longitude]}
            icon={icons.get(location.id)}
            zIndexOffset={location.id === selectedId ? 1000 : 0}
            eventHandlers={{ click: () => onSelect(location.id) }}
            title={`${area}: ${temperature}, ${condition}`}
          >
            <Tooltip
              permanent
              direction="top"
              offset={[0, -5]}
              opacity={1}
              className={`weather-map-label${location.id === selectedId ? " weather-map-label--selected" : ""}`}
            >
              <span className="weather-map-label__temp">{temperature}</span>
              <span className="weather-map-label__condition">{condition}</span>
              {expanded && (
                <span className="weather-map-label__area">{area}</span>
              )}
            </Tooltip>
          </Marker>
        );
      })}
    </MapContainer>
  );
}

export function WeatherMap() {
  const { locations, selectedId, select } = useStore();
  const [expanded, setExpanded] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [expanded]);

  const openMap = () => {
    setExpanded(true);
    logInteraction("weather_map_expanded", { locationCount: locations.length });
  };

  const selectLocation = (id: number) => {
    select(id);
    logInteraction("weather_map_pin_selected", { locationId: id, expanded });
  };

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur-xl">
        <header className="flex items-center justify-between border-b border-white/10 px-4 py-2">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
            <MapIcon className="h-3.5 w-3.5" />
            <span>Weather Map</span>
          </div>
          <button
            type="button"
            onClick={openMap}
            className="flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium text-white/75 hover:bg-white/10 hover:text-white"
            aria-label="Open weather map fullscreen"
          >
            <span>Expand</span>
            <ExpandIcon className="h-3.5 w-3.5" />
          </button>
        </header>
        <div className="weather-map-card relative h-72 w-full overflow-hidden">
          <MapCanvas
            locations={locations}
            selectedId={selectedId}
            expanded={false}
            onSelect={selectLocation}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[500] flex items-end justify-between bg-gradient-to-t from-slate-950/60 via-slate-900/10 to-transparent px-4 pb-3 pt-12">
            <span className="text-xs font-medium text-white/85">
              {locations.length} saved{" "}
              {locations.length === 1 ? "location" : "locations"}
            </span>
            <span className="rounded-full bg-slate-950/55 px-2.5 py-1 text-[11px] font-medium text-white/85 backdrop-blur-md">
              Tap to explore
            </span>
          </div>
        </div>
      </section>

      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Weather map"
          className="fixed inset-0 z-[2000] bg-slate-900"
        >
          <MapCanvas
            locations={locations}
            selectedId={selectedId}
            expanded
            onSelect={selectLocation}
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[1000] flex items-start justify-between bg-gradient-to-b from-slate-950/70 via-slate-900/20 to-transparent p-4 pb-16 sm:p-6 sm:pb-20">
            <div className="rounded-2xl bg-slate-950/65 px-4 py-3 text-white shadow-2xl backdrop-blur-xl">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/60">
                <MapIcon className="h-3.5 w-3.5" />
                <span>Weather Map</span>
              </div>
              <p className="mt-1 text-sm text-white/90">
                {locations.length} saved{" "}
                {locations.length === 1 ? "location" : "locations"}
              </p>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Close fullscreen map"
              className="pointer-events-auto grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-slate-950/65 text-white shadow-2xl backdrop-blur-xl hover:bg-slate-900/90"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
