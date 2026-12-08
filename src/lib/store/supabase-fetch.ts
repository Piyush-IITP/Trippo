import { DEMO_TRIP_ID } from '../demo-data';
import { sortStops } from '../route';
import { createSupabaseBrowserClient } from '../supabase/client';
import type {
  ExpenseWithSplits,
  RouteStop,
  Trip,
  TripActivity,
  TripBundle,
  TripMember,
} from '../types';
import { enrichBundleMembers } from './shared';

/** Detects incomplete demo snapshots in Supabase that need re-seeding or healing. */
export function isBrokenDemoBundle(
  tripId: string,
  bundle: TripBundle
): boolean {
  if (tripId !== DEMO_TRIP_ID) return false;
  const missingSplits =
    bundle.expenses.length > 0 &&
    bundle.expenses.every((e) => (e.splits?.length ?? 0) === 0);
  const missingActivities = (bundle.activities?.length ?? 0) === 0;
  return missingSplits || missingActivities;
}

/** Fetches a full trip bundle from Supabase via RPC first, falling back to relational queries. */
export async function fetchSupabaseTripBundleOnce(
  tripId: string,
  profileId: string | null
): Promise<TripBundle | null> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;

  const { data: rpcBundle, error: rpcErr } = await supabase.rpc(
    'get_trip_bundle_rpc',
    {
      p_trip_id: tripId,
      p_profile_id: profileId,
    }
  );

  if (!rpcErr && rpcBundle) {
    const parsed = rpcBundle as TripBundle;
    return enrichBundleMembers({
      trip: parsed.trip,
      members: parsed.members ?? [],
      stops: sortStops(parsed.stops ?? []),
      expenses: parsed.expenses ?? [],
      activities: parsed.activities ?? [],
    });
  }

  const [tripRes, memRes, stopRes, expRes, actRes] = await Promise.all([
    supabase.from('trips').select('*').eq('id', tripId).maybeSingle(),
    supabase
      .from('trip_members')
      .select('*')
      .eq('trip_id', tripId)
      .order('joined_at', { ascending: true }),
    supabase
      .from('route_stops')
      .select('*')
      .eq('trip_id', tripId)
      .order('stop_order', { ascending: true }),
    supabase
      .from('expenses')
      .select('*, expense_splits(*)')
      .eq('trip_id', tripId)
      .order('expense_date', { ascending: false }),
    supabase
      .from('trip_activities')
      .select('*')
      .eq('trip_id', tripId)
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  if (!tripRes.error && tripRes.data) {
    const expenses: ExpenseWithSplits[] = (expRes.data ?? []).map((row) => {
      const { expense_splits, ...rest } = row as ExpenseWithSplits & {
        expense_splits?: ExpenseWithSplits['splits'];
      };
      return {
        ...rest,
        splits: expense_splits ?? [],
      };
    });

    return enrichBundleMembers({
      trip: tripRes.data as Trip,
      members: (memRes.data ?? []) as TripMember[],
      stops: sortStops((stopRes.data ?? []) as RouteStop[]),
      expenses,
      activities: (actRes.data ?? []) as TripActivity[],
    });
  }

  return null;
}
