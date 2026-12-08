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
import {
  buildCurvedLeg,
  createStopPinIcon,
  createTransportLegIcon,
  haversineKm,
  MAP_TILE_STYLES,
  type MapStyleId,
  TransportModeGlyph,
} from './route-map-helpers';

function FitBoundsHelper({
  points,
  fitTrigger,
}: {
  points: Array<[number, number]>;
  fitTrigger: number;
}) {
  const map = useMap();
  const pointsRef = React.useRef(points);
  pointsRef.current = points;
  const pointsKey = points
    .map(([lat, lng]) => `${lat.toFixed(4)},${lng.toFixed(4)}`)
    .join('|');

  React.useEffect(() => {
    const activePoints = pointsRef.current;
    if (activePoints.length === 0) return;
    if (activePoints.length === 1) {
      map.setView(activePoints[0], 10);
      return;
    }
    const bounds = L.latLngBounds(activePoints);
    map.fitBounds(bounds, { padding: [34, 34], maxZoom: 12 });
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
