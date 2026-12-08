'use client';

import L from 'leaflet';
import * as React from 'react';
import type { TravelMode } from '@/lib/types';

export type MapStyleId = 'voyager' | 'dark';

export const MAP_TILE_STYLES: Record<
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

/** Pure React transport mode SVG icon used in the route map bottom legend. */
export function TransportModeGlyph({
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

/** Computes approximate great-circle distance in km between two `[lat, lng]` map points. */
export function haversineKm(a: [number, number], b: [number, number]): number {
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

/** Generates a smooth quadratic Bezier arc polyline, visual midpoint, and heading angle. */
export function buildCurvedLeg(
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

/** Creates a compact teardrop Leaflet pin icon embedding the stop number inside the pin head. */
export function createStopPinIcon(
  index: number,
  isOrigin: boolean,
  isDest: boolean
) {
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

/** Creates a compact circular transport mode SVG marker for leg midpoints. */
export function createTransportLegIcon(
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
