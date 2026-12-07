import type { RouteStop, TravelMode } from './types';

export interface InsertStopOptions {
  id: string;
  trip_id: string;
  name: string;
  travel_mode_from_prev: TravelMode;
  next_leg_mode?: TravelMode | null;
  arrival_at?: string | null;
  departure_at?: string | null;
  duration_hours?: number | null;
  notes?: string | null;
  lat?: number | null;
  lng?: number | null;
}

/**
 * Sorts stops deterministically by stop_order ascending.
 */
export function sortStops(stops: RouteStop[]): RouteStop[] {
  return [...stops].sort((a, b) => a.stop_order - b.stop_order);
}

/**
 * Inserts a new stop right after `afterOrder`, preserving existing leg travel modes
 * and shifting subsequent stop_order indices cleanly.
 * If `next_leg_mode` is provided, updates the immediately following stop's `travel_mode_from_prev`.
 */
export function insertStopInRoute(
  existingStops: RouteStop[],
  afterOrder: number,
  newStop: InsertStopOptions
): RouteStop[] {
  const sorted = sortStops(existingStops);
  const clampedAfter = Math.max(-1, Math.min(afterOrder, sorted.length - 1));
  const newOrder = clampedAfter + 1;
  const nowIso = new Date().toISOString();

  const created: RouteStop = {
    id: newStop.id,
    trip_id: newStop.trip_id,
    name: newStop.name,
    stop_order: newOrder,
    travel_mode_from_prev: newOrder === 0 ? null : newStop.travel_mode_from_prev,
    arrival_at: newStop.arrival_at ?? null,
    departure_at: newStop.departure_at ?? null,
    duration_hours: newStop.duration_hours ?? null,
    notes: newStop.notes ?? null,
    lat: newStop.lat ?? null,
    lng: newStop.lng ?? null,
    updated_at: nowIso,
  };

  const result: RouteStop[] = [];
  for (const stop of sorted) {
    if (stop.stop_order <= clampedAfter) {
      result.push(stop);
    } else {
      const shiftedOrder = stop.stop_order + 1;
      const isImmediatelyAfterInserted = stop.stop_order === newOrder;
      result.push({
        ...stop,
        stop_order: shiftedOrder,
        travel_mode_from_prev:
          isImmediatelyAfterInserted && newStop.next_leg_mode
            ? newStop.next_leg_mode
            : stop.travel_mode_from_prev ?? 'car',
        updated_at: nowIso,
      });
    }
  }

  result.push(created);
  return sortStops(result);
}

/**
 * Reorders stops according to `orderedStopIds` and enforces origin (`stop_order === 0`)
 * having `travel_mode_from_prev = null` while preserving leg travel modes on subsequent stops.
 */
export function reorderRouteStops(
  existingStops: RouteStop[],
  orderedStopIds: string[]
): RouteStop[] {
  const byId = new Map(existingStops.map((s) => [s.id, s]));
  const nowIso = new Date().toISOString();

  const reordered: RouteStop[] = [];
  orderedStopIds.forEach((id, index) => {
    const stop = byId.get(id);
    if (!stop) return;
    reordered.push({
      ...stop,
      stop_order: index,
      travel_mode_from_prev:
        index === 0 ? null : stop.travel_mode_from_prev ?? 'car',
      updated_at: nowIso,
    });
  });

  // Safety: append any stop missed by orderedStopIds at the end
  for (const stop of sortStops(existingStops)) {
    if (!orderedStopIds.includes(stop.id)) {
      const idx = reordered.length;
      reordered.push({
        ...stop,
        stop_order: idx,
        travel_mode_from_prev:
          idx === 0 ? null : stop.travel_mode_from_prev ?? 'car',
        updated_at: nowIso,
      });
    }
  }

  return reordered;
}

/**
 * Deletes a stop and re-indexes remaining stops from 0..n-1.
 */
export function removeStopFromRoute(
  existingStops: RouteStop[],
  stopId: string
): RouteStop[] {
  const remaining = sortStops(existingStops).filter((s) => s.id !== stopId);
  const nowIso = new Date().toISOString();
  return remaining.map((stop, idx) => ({
    ...stop,
    stop_order: idx,
    travel_mode_from_prev:
      idx === 0 ? null : stop.travel_mode_from_prev ?? 'car',
    updated_at: nowIso,
  }));
}

/**
 * Updates the travel mode of the leg arriving at `targetStopId`.
 */
export function updateLegTravelMode(
  existingStops: RouteStop[],
  targetStopId: string,
  mode: TravelMode
): RouteStop[] {
  const nowIso = new Date().toISOString();
  return sortStops(existingStops).map((stop) => {
    if (stop.id !== targetStopId || stop.stop_order === 0) return stop;
    return {
      ...stop,
      travel_mode_from_prev: mode,
      updated_at: nowIso,
    };
  });
}
