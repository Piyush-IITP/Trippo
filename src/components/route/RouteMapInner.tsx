'use client';

import L from 'leaflet';
import * as React from 'react';
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import { TRAVEL_MODE_META } from '@/lib/format';
import type { RouteStop } from '@/lib/types';

function FitBoundsHelper({ points }: { points: Array<[number, number]> }) {
  const map = useMap();

  React.useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 10);
      return;
    }
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
  }, [map, points]);

  return null;
}

function createNumberedIcon(index: number, isOrigin: boolean, isDest: boolean) {
  const bg = isOrigin ? '#0f766e' : isDest ? '#ea580c' : '#1e293b';
  return L.divIcon({
    className: 'tripsplit-marker',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${bg};color:#fff;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.35);">${
      index + 1
    }</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

export function RouteMapInner({ stops }: { stops: RouteStop[] }) {
  const mappableStops = React.useMemo(
    () =>
      stops.filter(
        (s): s is RouteStop & { lat: number; lng: number } =>
          typeof s.lat === 'number' &&
          Number.isFinite(s.lat) &&
          typeof s.lng === 'number' &&
          Number.isFinite(s.lng)
      ),
    [stops]
  );

  const points = React.useMemo<Array<[number, number]>>(
    () => mappableStops.map((s) => [s.lat, s.lng]),
    [mappableStops]
  );

  const defaultCenter: [number, number] =
    points[0] ?? [26.9124, 75.7873]; // Rajasthan default

  if (mappableStops.length === 0) {
    return (
      <div className="flex h-[320px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 p-6 text-center">
        <p className="text-sm font-semibold text-slate-700">
          Map Preview Ready
        </p>
        <p className="mt-1 max-w-xs text-xs text-slate-500">
          Add recognizable city names (e.g., Delhi, Jaipur, Goa, Mumbai) to plot
          stops and color-coded travel legs automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xs">
      <div className="h-[320px] w-full sm:h-[380px]">
        <MapContainer
          center={defaultCenter}
          zoom={6}
          scrollWheelZoom={false}
          className="h-full w-full z-0"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <FitBoundsHelper points={points} />

          {/* Color-coded leg polylines */}
          {mappableStops.map((stop, idx) => {
            if (idx === 0) return null;
            const prev = mappableStops[idx - 1];
            const mode = stop.travel_mode_from_prev ?? 'car';
            const meta = TRAVEL_MODE_META[mode] ?? TRAVEL_MODE_META.car;

            return (
              <Polyline
                key={`${prev.id}-${stop.id}-${mode}`}
                positions={[
                  [prev.lat, prev.lng],
                  [stop.lat, stop.lng],
                ]}
                pathOptions={{
                  color: meta.color,
                  weight: 4,
                  opacity: 0.88,
                  dashArray: meta.dashArray,
                }}
              />
            );
          })}

          {/* Numbered stop markers */}
          {mappableStops.map((stop) => {
            const globalIndex = stops.findIndex((s) => s.id === stop.id);
            const isOrigin = globalIndex === 0;
            const isDest = globalIndex === stops.length - 1;
            const mode = stop.travel_mode_from_prev;

            return (
              <Marker
                key={stop.id}
                position={[stop.lat, stop.lng]}
                icon={createNumberedIcon(
                  globalIndex >= 0 ? globalIndex : 0,
                  isOrigin,
                  isDest
                )}
              >
                <Popup>
                  <div className="text-xs">
                    <div className="font-bold text-slate-900">
                      {globalIndex + 1}. {stop.name}
                    </div>
                    {mode && (
                      <div className="mt-0.5 text-slate-600">
                        Arriving by {TRAVEL_MODE_META[mode].label}
                      </div>
                    )}
                    {stop.notes && (
                      <div className="mt-1 text-slate-500">{stop.notes}</div>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Mode Legend */}
      <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 bg-white px-3.5 py-2.5 text-[11px] font-medium text-slate-600">
        {Object.entries(TRAVEL_MODE_META).map(([key, meta]) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-1.5 w-4 rounded-full"
              style={{
                backgroundColor: meta.color,
                borderStyle: meta.dashArray ? 'dashed' : 'solid',
              }}
            />
            {meta.label}
          </span>
        ))}
      </div>
    </div>
  );
}
