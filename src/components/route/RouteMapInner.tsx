'use client';

import L from 'leaflet';
import { LocateFixed, Moon, Sun } from 'lucide-react';
import * as React from 'react';
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { TRAVEL_MODE_META } from '@/lib/format';
import type { RouteStop, TravelMode } from '@/lib/types';

type MapStyleId = 'voyager' | 'dark';

const MAP_TILE_STYLES: Record<
  MapStyleId,
  { label: string; url: string; attribution: string }
> = {
  dark: {
    label: 'Night',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  voyager: {
    label: 'Atlas',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
};

/**
 * Single source of truth for transport mode SVG vector silhouettes,
 * shared between Leaflet leg badge markers and the bottom mode legend.
 */
const TRANSPORT_SVG_INNER: Record<TravelMode, string> = {
  car: '<path d="M5 11l1.6-4.4A2 2 0 0 1 8.5 5.3h7a2 2 0 0 1 1.9 1.3L19 11M4 11h16a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1v1.2a.8.8 0 0 1-.8.8h-1.4a.8.8 0 0 1-.8-.8V17H8v1.2a.8.8 0 0 1-.8.8H5.8a.8.8 0 0 1-.8-.8V17H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="14" r="1.1" fill="currentColor"/><circle cx="17" cy="14" r="1.1" fill="currentColor"/>',
  bus: '<rect x="5" y="4" width="14" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 12h14M9 4v8M15 4v8M7 18v1.8M17 18v1.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="8" cy="15" r="1" fill="currentColor"/><circle cx="16" cy="15" r="1" fill="currentColor"/>',
  train:
    '<rect x="6" y="3.5" width="12" height="13.5" rx="2.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 11h12M12 3.5V11M8 17l-2 3.5M16 17l2 3.5M8.5 19.5h7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="14" r="1" fill="currentColor"/><circle cx="15" cy="14" r="1" fill="currentColor"/>',
  flight:
    '<path d="M12 2.5l1.6 5.8 6.4 3.4v2l-6.4-1.8v4.6l2.4 1.8v1.5L12 18.8l-4 1v-1.5l2.4-1.8v-4.6L4 13.7v-2l6.4-3.4L12 2.5Z" fill="currentColor"/>',
  bike: '<circle cx="6" cy="15.5" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="15.5" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 15.5l4.2-6h4.3l3.5 6M9.5 7.5h3M14.5 9.5l-2 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  walking:
    '<circle cx="13" cy="5" r="1.8" fill="currentColor"/><path d="M10.5 20.5l1.8-5.5 2.7 2.2v3.3M8.5 14l2.2-4.2 3.2.8 2.6 2.9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
};

function TransportModeGlyph({
  mode,
  color,
  size = 13,
}: {
  mode: TravelMode;
  color: string;
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      style={{ color }}
      aria-hidden="true"
    >
      {mode === 'car' && (
        <>
          <path
            d="M5 11l1.6-4.4A2 2 0 0 1 8.5 5.3h7a2 2 0 0 1 1.9 1.3L19 11M4 11h16a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1v1.2a.8.8 0 0 1-.8.8h-1.4a.8.8 0 0 1-.8-.8V17H8v1.2a.8.8 0 0 1-.8.8H5.8a.8.8 0 0 1-.8-.8V17H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="7" cy="14" r="1.1" fill="currentColor" />
          <circle cx="17" cy="14" r="1.1" fill="currentColor" />
        </>
      )}
      {mode === 'bus' && (
        <>
          <rect
            x="5"
            y="4"
            width="14"
            height="14"
            rx="2.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M5 12h14M9 4v8M15 4v8M7 18v1.8M17 18v1.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="8" cy="15" r="1" fill="currentColor" />
          <circle cx="16" cy="15" r="1" fill="currentColor" />
        </>
      )}
      {mode === 'train' && (
        <>
          <rect
            x="6"
            y="3.5"
            width="12"
            height="13.5"
            rx="2.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M6 11h12M12 3.5V11M8 17l-2 3.5M16 17l2 3.5M8.5 19.5h7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9" cy="14" r="1" fill="currentColor" />
          <circle cx="15" cy="14" r="1" fill="currentColor" />
        </>
      )}
      {mode === 'flight' && (
        <path
          d="M12 2.5l1.6 5.8 6.4 3.4v2l-6.4-1.8v4.6l2.4 1.8v1.5L12 18.8l-4 1v-1.5l2.4-1.8v-4.6L4 13.7v-2l6.4-3.4L12 2.5Z"
          fill="currentColor"
        />
      )}
      {mode === 'bike' && (
        <>
          <circle
            cx="6"
            cy="15.5"
            r="3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle
            cx="18"
            cy="15.5"
            r="3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M6 15.5l4.2-6h4.3l3.5 6M9.5 7.5h3M14.5 9.5l-2 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {mode === 'walking' && (
        <>
          <circle cx="13" cy="5" r="1.8" fill="currentColor" />
          <path
            d="M10.5 20.5l1.8-5.5 2.7 2.2v3.3M8.5 14l2.2-4.2 3.2.8 2.6 2.9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

function haversineKm(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function buildCurvedLeg(
  from: [number, number],
  to: [number, number],
  mode: TravelMode,
  legIndex: number
): {
  curve: Array<[number, number]>;
  midpoint: [number, number];
  bearingDeg: number;
} {
  const dLat = to[0] - from[0];
  const dLng = to[1] - from[1];
  const dist = Math.hypot(dLat, dLng);

  const rawBearing =
    (Math.atan2(
      dLng * Math.cos(((from[0] + to[0]) / 2) * (Math.PI / 180)),
      dLat
    ) *
      180) /
    Math.PI;

  if (dist < 0.0005) {
    return {
      curve: [from, to],
      midpoint: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2],
      bearingDeg: rawBearing,
    };
  }

  // Alternate gentle arch side across consecutive land legs; higher sky arc for flights
  const bulge = mode === 'flight' ? 0.2 : legIndex % 2 === 0 ? 0.08 : -0.08;
  const ctrlLat = (from[0] + to[0]) / 2 - dLng * bulge;
  const ctrlLng = (from[1] + to[1]) / 2 + dLat * bulge;

  const steps = 20;
  const curve: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const oneMinus = 1 - t;
    const lat =
      oneMinus * oneMinus * from[0] +
      2 * oneMinus * t * ctrlLat +
      t * t * to[0];
    const lng =
      oneMinus * oneMinus * from[1] +
      2 * oneMinus * t * ctrlLng +
      t * t * to[1];
    curve.push([lat, lng]);
  }

  const midpoint: [number, number] = [
    0.25 * from[0] + 0.5 * ctrlLat + 0.25 * to[0],
    0.25 * from[1] + 0.5 * ctrlLng + 0.25 * to[1],
  ];

  return { curve, midpoint, bearingDeg: rawBearing };
}

function FitBoundsHelper({
  points,
  fitTrigger,
}: {
  points: Array<[number, number]>;
  fitTrigger: number;
}) {
  const map = useMap();
  const pointsKey = points
    .map(([lat, lng]) => `${lat.toFixed(4)},${lng.toFixed(4)}`)
    .join('|');

  React.useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 10);
      return;
    }
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [34, 34], maxZoom: 12 });
    // Only auto-fit when coordinates genuinely change or user clicks Re-center
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, pointsKey, fitTrigger]);

  return null;
}

function ZoomListener({
  onZoomChange,
}: {
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMapEvents({
    zoomend: () => onZoomChange(map.getZoom()),
  });

  React.useEffect(() => {
    onZoomChange(map.getZoom());
  }, [map, onZoomChange]);

  return null;
}

/**
 * Compact teardrop Map Pin with the stop number embedded inside the pin head.
 */
function createStopPinIcon(index: number, isOrigin: boolean, isDest: boolean) {
  const fill = isOrigin ? '#0891b2' : isDest ? '#059669' : '#0f172a';
  const stroke = isOrigin ? '#67e8f9' : isDest ? '#6ee7b7' : '#22d3ee';
  const glow = isOrigin
    ? 'rgba(34,211,238,0.65)'
    : isDest
      ? 'rgba(52,211,153,0.6)'
      : 'rgba(34,211,238,0.45)';

  return L.divIcon({
    className: 'trippo-pin-marker',
    html: `<div style="width:22px;height:28px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 2px 5px ${glow});">
      <svg viewBox="0 0 24 30" width="22" height="28" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 1.5C6.48 1.5 2 5.9 2 11.3c0 7.2 10 17.2 10 17.2s10-10 10-17.2C22 5.9 17.52 1.5 12 1.5Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        <text x="12" y="14.5" text-anchor="middle" fill="#ffffff" font-family="system-ui,-apple-system,sans-serif" font-size="9.5" font-weight="800">${
          index + 1
        }</text>
      </svg>
    </div>`,
    iconSize: [22, 28],
    iconAnchor: [11, 28],
    popupAnchor: [0, -25],
  });
}

function createTransportLegIcon(
  mode: TravelMode,
  color: string,
  bearingDeg: number
) {
  const rotateStyle =
    mode === 'flight' ? `transform:rotate(${Math.round(bearingDeg)}deg);` : '';

  return L.divIcon({
    className: 'trippo-mode-badge',
    html: `<div style="width:26px;height:26px;border-radius:9999px;background:rgba(6,24,36,0.92);border:1.5px solid ${color};color:${color};display:flex;align-items:center;justify-content:center;box-shadow:0 0 12px ${color}66,0 2px 6px rgba(0,0,0,0.55);backdrop-filter:blur(6px);">
      <svg viewBox="0 0 24 24" width="14" height="14" style="${rotateStyle}">${
        TRANSPORT_SVG_INNER[mode] ?? TRANSPORT_SVG_INNER.car
      }</svg>
    </div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13],
  });
}

export function RouteMapInner({ stops }: { stops: RouteStop[] }) {
  const [mapStyle, setMapStyle] = React.useState<MapStyleId>('dark');
  const [fitTrigger, setFitTrigger] = React.useState(0);
  const [currentZoom, setCurrentZoom] = React.useState(6);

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

  const legSegments = React.useMemo(() => {
    return mappableStops.slice(1).map((stop, i) => {
      const prev = mappableStops[i];
      const mode = stop.travel_mode_from_prev ?? 'car';
      const meta = TRAVEL_MODE_META[mode] ?? TRAVEL_MODE_META.car;
      const from: [number, number] = [prev.lat, prev.lng];
      const to: [number, number] = [stop.lat, stop.lng];
      const { curve, midpoint, bearingDeg } = buildCurvedLeg(from, to, mode, i);
      const km = Math.round(haversineKm(from, to));
      return { prev, stop, mode, meta, curve, midpoint, bearingDeg, km };
    });
  }, [mappableStops]);

  const totalDistanceKm = React.useMemo(
    () => legSegments.reduce((sum, leg) => sum + leg.km, 0),
    [legSegments]
  );

  const activeTile = MAP_TILE_STYLES[mapStyle];
  const defaultCenter: [number, number] = points[0] ?? [26.9124, 75.7873]; // Rajasthan default

  if (mappableStops.length === 0) {
    return (
      <div className="flex h-[320px] flex-col items-center justify-center rounded-2xl border border-white/15 bg-black/45 p-6 text-center backdrop-blur-xl">
        <p className="text-sm font-semibold text-white">Map Preview Ready</p>
        <p className="mt-1 max-w-xs text-xs text-white/60">
          Add recognizable city names (e.g., Delhi, Jaipur, Goa, Mumbai) to plot
          stops, pins, and transport icons automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-cyan-400/25 bg-[#061824]/85 shadow-[0_14px_40px_rgba(0,0,0,0.45)] backdrop-blur-2xl">
      {/* Compact Interactive Map Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/40 px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2 text-white/75">
          <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
          <span className="font-semibold text-white">
            {mappableStops.length} Pins · {legSegments.length} Legs
          </span>
          {totalDistanceKm > 0 && (
            <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-200">
              ~{totalDistanceKm.toLocaleString('en-IN')} km
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFitTrigger((c) => c + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-[#061824]/80 px-2.5 py-1 text-[11px] font-semibold text-cyan-100 transition-colors hover:border-cyan-300 hover:bg-cyan-400/15 cursor-pointer"
            title="Re-center full trip route"
          >
            <LocateFixed className="h-3 w-3 text-cyan-300" />
            Fit Route
          </button>

          <button
            type="button"
            onClick={() =>
              setMapStyle((s) => (s === 'dark' ? 'voyager' : 'dark'))
            }
            className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/85 transition-colors hover:border-cyan-300/60 hover:text-white cursor-pointer"
            title="Switch between Night Atlas and Street Atlas map styles"
          >
            {mapStyle === 'dark' ? (
              <>
                <Sun className="h-3 w-3 text-cyan-300" />
                Atlas
              </>
            ) : (
              <>
                <Moon className="h-3 w-3 text-sky-300" />
                Night
              </>
            )}
          </button>
        </div>
      </div>

      <div className="relative h-[340px] w-full sm:h-[400px]">
        <MapContainer
          center={defaultCenter}
          zoom={6}
          dragging={true}
          touchZoom={true}
          scrollWheelZoom={true}
          doubleClickZoom={true}
          boxZoom={true}
          zoomSnap={0.5}
          className={`trippo-leaflet h-full w-full z-0 ${
            mapStyle === 'dark' ? 'trippo-map-dark' : ''
          }`}
          style={{
            touchAction: 'none',
            background: mapStyle === 'dark' ? '#0b1220' : '#e5e7eb',
          }}
        >
          <TileLayer
            attribution={activeTile.attribution}
            url={activeTile.url}
          />

          <FitBoundsHelper points={points} fitTrigger={fitTrigger} />
          <ZoomListener onZoomChange={setCurrentZoom} />

          {/* Glowing curved leg polylines + interactive midpoint transport SVG badges */}
          {legSegments.map((leg) => (
            <React.Fragment key={`${leg.prev.id}-${leg.stop.id}-${leg.mode}`}>
              {/* Soft outer route glow */}
              <Polyline
                positions={leg.curve}
                pathOptions={{
                  color: leg.meta.color,
                  weight: 7,
                  opacity: 0.22,
                  lineCap: 'round',
                }}
              />
              {/* Crisp foreground route stroke */}
              <Polyline
                positions={leg.curve}
                pathOptions={{
                  color: leg.meta.color,
                  weight: 3.2,
                  opacity: 0.94,
                  dashArray: leg.meta.dashArray,
                  lineCap: 'round',
                }}
              />
              {/* Transport SVG midpoint badge (always visible on long hops, or when zoomed in on short hops) */}
              {(currentZoom >= 9 || leg.km >= 25) && (
                <Marker
                  position={leg.midpoint}
                  icon={createTransportLegIcon(
                    leg.mode,
                    leg.meta.color,
                    leg.bearingDeg
                  )}
                >
                  <Popup>
                    <div className="text-xs">
                      <div className="font-bold text-slate-900">
                        {leg.prev.name} → {leg.stop.name}
                      </div>
                      <div className="mt-0.5 text-slate-600">
                        {leg.meta.label}
                        {leg.km > 0 ? ` · ~${leg.km} km` : ''}
                      </div>
                    </div>
                  </Popup>
                </Marker>
              )}
            </React.Fragment>
          ))}

          {/* Compact teardrop numbered Pins */}
          {mappableStops.map((stop) => {
            const globalIndex = stops.findIndex((s) => s.id === stop.id);
            const isOrigin = globalIndex === 0;
            const isDest = globalIndex === stops.length - 1;
            const mode = stop.travel_mode_from_prev;

            return (
              <Marker
                key={stop.id}
                position={[stop.lat, stop.lng]}
                icon={createStopPinIcon(
                  globalIndex >= 0 ? globalIndex : 0,
                  isOrigin,
                  isDest
                )}
              >
                <Popup>
                  <div className="text-xs">
                    <div className="font-bold text-slate-900">
                      Pin {globalIndex + 1}: {stop.name}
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

      {/* Mode SVG Legend + Touch/Pinch Zoom Hint */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 bg-[#061824]/90 px-3.5 py-2.5 text-[11px] font-medium text-white/75">
        <div className="flex flex-wrap items-center gap-3">
          {(Object.keys(TRAVEL_MODE_META) as TravelMode[]).map((mode) => {
            const meta = TRAVEL_MODE_META[mode];
            return (
              <span key={mode} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full border bg-black/50"
                  style={{ borderColor: meta.color }}
                >
                  <TransportModeGlyph
                    mode={mode}
                    color={meta.color}
                    size={11}
                  />
                </span>
                <span>{meta.label}</span>
              </span>
            );
          })}
        </div>
        <span className="text-[10px] text-cyan-200/70">
          Pinch / scroll to zoom · Drag to pan
        </span>
      </div>
    </div>
  );
}
