import { lookupFallbackCoords } from '../geocoding';
import {
  insertStopInRoute,
  removeStopFromRoute,
  reorderRouteStops,
  sortStops,
  updateLegTravelMode,
} from '../route';
import { createSupabaseBrowserClient } from '../supabase/client';
import type { RouteStop } from '../types';
import {
  generateId,
  geocodeStopAndPatchLocal,
  geocodeStopAndPatchSupabaseById,
  getActiveProfile,
  type InsertStopInput,
  prependLocalActivity,
  updateLocalBundle,
} from './shared';
import { getTripBundle } from './trips';

/** Inserts a stop after `afterOrder` and preserves neighboring leg travel modes. */
export async function insertRouteStop(
  tripId: string,
  input: InsertStopInput,
  actorName: string
): Promise<RouteStop> {
  const fallbackCoords = lookupFallbackCoords(input.name);
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();

  if (supabase) {
    const { data: newId, error } = await supabase.rpc('insert_route_stop_at', {
      p_trip_id: tripId,
      p_insert_after_order: input.afterOrder,
      p_name: input.name.trim(),
      p_travel_mode_from_prev: input.travelModeFromPrev,
      p_arrival_at: input.arrivalAt ?? null,
      p_departure_at: input.departureAt ?? null,
      p_duration_hours: input.durationHours ?? null,
      p_notes: input.notes ?? null,
      p_lat: fallbackCoords?.lat ?? null,
      p_lng: fallbackCoords?.lng ?? null,
      p_actor_name: actorName,
      p_profile_id: activeProfile?.id ?? null,
    });

    if (error) throw new Error(error.message);

    if (input.nextLegMode) {
      const bundle = await getTripBundle(tripId);
      const nextStop = bundle?.stops.find(
        (s) => s.stop_order === input.afterOrder + 2
      );
      if (nextStop) {
        await supabase.rpc('update_route_stop_rpc', {
          p_trip_id: tripId,
          p_stop_id: nextStop.id,
          p_patch: { travel_mode_from_prev: input.nextLegMode },
          p_actor_name: actorName,
          p_activity_label: null,
          p_profile_id: activeProfile?.id ?? null,
        });
      }
    }

    if (!fallbackCoords) {
      void geocodeStopAndPatchSupabaseById(
        tripId,
        newId as string,
        input.name,
        activeProfile?.id ?? null
      );
    }

    const updated = await getTripBundle(tripId);
    const created = updated?.stops.find((s) => s.id === newId);
    return (
      created ?? {
        id: newId as string,
        trip_id: tripId,
        name: input.name.trim(),
        stop_order: input.afterOrder + 1,
        travel_mode_from_prev: input.travelModeFromPrev,
        arrival_at: input.arrivalAt ?? null,
        departure_at: input.departureAt ?? null,
        duration_hours: input.durationHours ?? null,
        notes: input.notes ?? null,
        lat: fallbackCoords?.lat ?? null,
        lng: fallbackCoords?.lng ?? null,
        updated_at: new Date().toISOString(),
      }
    );
  }

  const id = generateId();
  let createdStop: RouteStop | null = null;

  updateLocalBundle(tripId, (bundle) => {
    const updatedStops = insertStopInRoute(bundle.stops, input.afterOrder, {
      id,
      trip_id: tripId,
      name: input.name.trim(),
      travel_mode_from_prev: input.travelModeFromPrev,
      next_leg_mode: input.nextLegMode ?? null,
      arrival_at: input.arrivalAt ?? null,
      departure_at: input.departureAt ?? null,
      duration_hours: input.durationHours ?? null,
      notes: input.notes ?? null,
      lat: fallbackCoords?.lat ?? null,
      lng: fallbackCoords?.lng ?? null,
    });

    createdStop = updatedStops.find((s) => s.id === id) ?? null;

    return {
      ...bundle,
      stops: updatedStops,
      activities: prependLocalActivity(
        bundle,
        actorName,
        `Added route stop "${input.name.trim()}"`
      ),
    };
  });

  if (!fallbackCoords) {
    void geocodeStopAndPatchLocal(tripId, id, input.name);
  }

  return createdStop!;
}

/** Updates stop metadata or incoming travel mode in Supabase or local storage. */
export async function updateRouteStop(
  tripId: string,
  stopId: string,
  patch: Partial<
    Pick<
      RouteStop,
      | 'name'
      | 'travel_mode_from_prev'
      | 'arrival_at'
      | 'departure_at'
      | 'duration_hours'
      | 'notes'
      | 'lat'
      | 'lng'
    >
  >,
  actorName: string,
  activityLabel?: string
): Promise<void> {
  const now = new Date().toISOString();
  const fullPatch = { ...patch, updated_at: now };

  if (patch.name && patch.lat === undefined) {
    const coords = lookupFallbackCoords(patch.name);
    if (coords) {
      fullPatch.lat = coords.lat;
      fullPatch.lng = coords.lng;
    }
  }

  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.rpc('update_route_stop_rpc', {
      p_trip_id: tripId,
      p_stop_id: stopId,
      p_patch: fullPatch,
      p_actor_name: actorName,
      p_activity_label: activityLabel ?? null,
      p_profile_id: activeProfile?.id ?? null,
    });

    if (error) throw new Error(error.message);

    if (patch.name && !fullPatch.lat) {
      void geocodeStopAndPatchSupabaseById(
        tripId,
        stopId,
        patch.name,
        activeProfile?.id ?? null
      );
    }
    return;
  }

  updateLocalBundle(tripId, (bundle) => {
    let stops = bundle.stops;
    if (patch.travel_mode_from_prev && Object.keys(patch).length === 1) {
      stops = updateLegTravelMode(stops, stopId, patch.travel_mode_from_prev);
    } else {
      stops = stops.map((s) => (s.id === stopId ? { ...s, ...fullPatch } : s));
    }

    return {
      ...bundle,
      stops: sortStops(stops),
      activities: activityLabel
        ? prependLocalActivity(bundle, actorName, activityLabel)
        : bundle.activities,
    };
  });

  if (patch.name && !fullPatch.lat) {
    void geocodeStopAndPatchLocal(tripId, stopId, patch.name);
  }
}

/** Reorders route stops while maintaining consecutive stop orders and null origin mode. */
export async function reorderStops(
  tripId: string,
  orderedStopIds: string[],
  actorName: string
): Promise<void> {
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.rpc('reorder_route_stops', {
      p_trip_id: tripId,
      p_ordered_stop_ids: orderedStopIds,
      p_actor_name: actorName,
      p_profile_id: activeProfile?.id ?? null,
    });
    if (error) throw new Error(error.message);
    return;
  }

  updateLocalBundle(tripId, (bundle) => ({
    ...bundle,
    stops: reorderRouteStops(bundle.stops, orderedStopIds),
    activities: prependLocalActivity(
      bundle,
      actorName,
      'Reordered route stops'
    ),
  }));
}

/** Deletes a route stop and re-indexes remaining stop orders atomically. */
export async function deleteRouteStop(
  tripId: string,
  stopId: string,
  actorName: string
): Promise<void> {
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.rpc('delete_route_stop_and_reindex', {
      p_trip_id: tripId,
      p_stop_id: stopId,
      p_actor_name: actorName,
      p_profile_id: activeProfile?.id ?? null,
    });
    if (error) throw new Error(error.message);
    return;
  }

  updateLocalBundle(tripId, (bundle) => {
    const target = bundle.stops.find((s) => s.id === stopId);
    return {
      ...bundle,
      stops: removeStopFromRoute(bundle.stops, stopId),
      activities: target
        ? prependLocalActivity(
            bundle,
            actorName,
            `Removed stop "${target.name}"`
          )
        : bundle.activities,
    };
  });
}
