'use client';

import {
  Bike,
  Bus,
  Car,
  Footprints,
  Plane,
  Plus,
  TrainFront,
} from 'lucide-react';
import * as React from 'react';
import { TRAVEL_MODE_META } from '@/lib/format';
import type { LegTravelEstimate } from '@/lib/route';
import type { TravelMode } from '@/lib/types';

export function TravelModeIcon({
  mode,
  className = 'h-3.5 w-3.5',
}: {
  mode: TravelMode;
  className?: string;
}) {
  switch (mode) {
    case 'car':
      return <Car className={className} />;
    case 'bus':
      return <Bus className={className} />;
    case 'train':
      return <TrainFront className={className} />;
    case 'flight':
      return <Plane className={className} />;
    case 'bike':
      return <Bike className={className} />;
    case 'walking':
      return <Footprints className={className} />;
  }
}

interface TravelModeConnectorProps {
  mode: TravelMode;
  estimate?: LegTravelEstimate | null;
  disabled?: boolean;
  onChangeMode: (nextMode: TravelMode) => void;
  onInsertStopBetween: () => void;
}

export function TravelModeConnector({
  mode,
  estimate,
  disabled,
  onChangeMode,
  onInsertStopBetween,
}: TravelModeConnectorProps) {
  const meta = TRAVEL_MODE_META[mode] ?? TRAVEL_MODE_META.car;

  return (
    <div className="relative flex items-center gap-2 py-2 pl-5">
      {/* Vertical dotted/colored connector */}
      <div
        className="absolute bottom-0 left-[19px] top-0 w-0.5"
        style={{ backgroundColor: meta.color, opacity: 0.45 }}
      />

      <div className="relative z-10 ml-4 flex flex-wrap items-center gap-2">
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-2xs ${meta.badgeClass}`}
        >
          <TravelModeIcon mode={mode} className="h-3.5 w-3.5" />
          <select
            aria-label="Travel mode for this leg"
            disabled={disabled}
            value={mode}
            onChange={(e) => onChangeMode(e.target.value as TravelMode)}
            className="bg-transparent pr-1 text-xs font-semibold focus:outline-none disabled:cursor-not-allowed cursor-pointer"
          >
            {(Object.keys(TRAVEL_MODE_META) as TravelMode[]).map((m) => (
              <option key={m} value={m} className="text-slate-900">
                {TRAVEL_MODE_META[m].label}
              </option>
            ))}
          </select>
        </div>

        {estimate && (
          <span className="rounded-full border border-white/15 bg-black/45 px-2.5 py-0.5 font-mono text-[11px] font-medium text-white/75 tabular-nums">
            ~{estimate.durationLabel} · {estimate.distanceKm} km approx.
          </span>
        )}

        {!disabled && (
          <button
            type="button"
            onClick={onInsertStopBetween}
            className="inline-flex items-center gap-1 rounded-full border border-dashed border-white/25 bg-black/50 px-2.5 py-1 text-[11px] font-semibold text-white/75 transition-colors hover:border-emerald-400/70 hover:bg-white/10 hover:text-emerald-200 cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            Insert Stop Here
          </button>
        )}
      </div>
    </div>
  );
}
