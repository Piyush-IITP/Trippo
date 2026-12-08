import { createRajasthanDemoBundle, DEMO_TRIP_ID } from '../demo-data';
import { sortStops } from '../route';
import { createSupabaseBrowserClient } from '../supabase/client';
import { isSupabaseConfigured } from '../supabase/config';
import type { Trip, TripBundle } from '../types';
import {
  enrichBundleMembers,
  getActiveProfile,
  readLocalStore,
  writeLocalStore,
} from './shared';
import {
  fetchSupabaseTripBundleOnce,
  isBrokenDemoBundle,
} from './supabase-fetch';

let demoHealAttempted = false;

/** Seeds (or resets) the canonical Rajasthan interactive demo trip in Supabase or local storage. */
export async function seedDemoTrip(reset = false): Promise<{
  tripId: string;
  mode: 'supabase' | 'local';
  bundle: TripBundle;
}> {
  const res = await fetch(`/api/demo/seed${reset ? '?reset=true' : ''}`, {
    method: 'POST',
  });
  const data = (await res.json()) as {
    mode: 'supabase' | 'local';
    bundle: TripBundle;
  };

  if (data.mode === 'local' || !isSupabaseConfigured()) {
    const store = readLocalStore();
    if (reset || !store[DEMO_TRIP_ID]) {
      store[DEMO_TRIP_ID] = data.bundle;
      writeLocalStore(store, DEMO_TRIP_ID);
    }
    return {
      tripId: DEMO_TRIP_ID,
      mode: 'local',
      bundle: store[DEMO_TRIP_ID] ?? data.bundle,
    };
  }

  return {
    tripId: DEMO_TRIP_ID,
    mode: 'supabase',
    bundle: data.bundle,
  };
}

/** Lists all trips accessible to the current profile (or all local sandbox trips). */
export async function listTrips(): Promise<Trip[]> {
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();

  if (supabase) {
    const { data: rpcTrips, error: rpcErr } = await supabase.rpc(
      'list_trips_for_profile',
      { p_profile_id: activeProfile?.id ?? null }
    );
    if (!rpcErr && rpcTrips) {
      return rpcTrips as Trip[];
    }

    const { data, error } = await supabase
      .from('trips')
      .select('*')
      .order('updated_at', { ascending: false });

    if (!error && data) {
      return data as Trip[];
    }
  }

  const store = readLocalStore();
  return Object.values(store)
    .map((b) => b.trip)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

/** Loads a full trip bundle (trip, members, stops, expenses with splits, activity feed). */
export async function getTripBundle(
  tripId: string
): Promise<TripBundle | null> {
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();

  if (supabase) {
    let remote = await fetchSupabaseTripBundleOnce(
      tripId,
      activeProfile?.id ?? null
    );
    if (
      remote &&
      isBrokenDemoBundle(tripId, remote) &&
      !demoHealAttempted &&
      typeof window !== 'undefined'
    ) {
      demoHealAttempted = true;
      try {
        await fetch('/api/demo/seed', { method: 'POST' });
        const healed = await fetchSupabaseTripBundleOnce(
          tripId,
          activeProfile?.id ?? null
        );
        if (healed) remote = healed;
      } catch {
        // Fallback below preserves deterministic demo math if network fails
      }
    }
    if (remote) {
      if (isBrokenDemoBundle(tripId, remote)) {
        const canonicalDemo = createRajasthanDemoBundle();
        return enrichBundleMembers({
          ...remote,
          expenses: canonicalDemo.expenses,
          activities: canonicalDemo.activities,
        });
      }
      return remote;
    }
  }

  const store = readLocalStore();
  if (!store[tripId] && tripId === DEMO_TRIP_ID) {
    const demo = createRajasthanDemoBundle();
    store[DEMO_TRIP_ID] = demo;
    writeLocalStore(store, DEMO_TRIP_ID);
    return demo;
  }

  const local = store[tripId];
  if (!local) return null;
  return enrichBundleMembers({
    ...local,
    stops: sortStops(local.stops),
    expenses: [...local.expenses].sort((a, b) =>
      b.expense_date.localeCompare(a.expense_date)
    ),
  });
}

/** Looks up an existing trip by case-insensitive invite code. */
export async function findTripByJoinCode(code: string): Promise<Trip | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { data: rpcData } = await supabase.rpc('find_trip_by_join_code_rpc', {
      p_join_code: normalized,
    });
    if (Array.isArray(rpcData) && rpcData[0]) {
      return rpcData[0] as Trip;
    }

    const { data } = await supabase
      .from('trips')
      .select('*')
      .ilike('join_code', normalized)
      .maybeSingle();
    if (data) return data as Trip;
  }

  const store = readLocalStore();
  const match = Object.values(store).find(
    (b) => b.trip.join_code.toUpperCase() === normalized
  );
  if (match) return match.trip;

  if (normalized === createRajasthanDemoBundle().trip.join_code) {
    const demo = createRajasthanDemoBundle();
    store[demo.trip.id] = demo;
    writeLocalStore(store, demo.trip.id);
    return demo.trip;
  }

  return null;
}
