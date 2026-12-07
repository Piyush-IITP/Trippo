import { NextResponse } from 'next/server';
import { createRajasthanDemoBundle, DEMO_TRIP_ID } from '@/lib/demo-data';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';

async function seedDemoIntoSupabase(reset: boolean) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { seededInDb: false, reason: 'not_configured' as const };

  const bundle = createRajasthanDemoBundle();

  if (!reset) {
    const { data: existing, error: fetchErr } = await supabase
      .from('trips')
      .select('id')
      .eq('id', DEMO_TRIP_ID)
      .maybeSingle();

    if (fetchErr) {
      return { seededInDb: false, reason: fetchErr.message };
    }
    if (existing) {
      return { seededInDb: true, alreadyExisted: true };
    }
  } else {
    // Clean reset of demo trip (cascades to members, stops, expenses, splits, activities)
    await supabase.from('trips').delete().eq('id', DEMO_TRIP_ID);
  }

  const { error: tripErr } = await supabase.from('trips').upsert(bundle.trip);
  if (tripErr) return { seededInDb: false, reason: tripErr.message };

  const { error: memErr } = await supabase
    .from('trip_members')
    .upsert(bundle.members);
  if (memErr) return { seededInDb: false, reason: memErr.message };

  const { error: stopErr } = await supabase
    .from('route_stops')
    .upsert(bundle.stops);
  if (stopErr) return { seededInDb: false, reason: stopErr.message };

  const expensesRows = bundle.expenses.map(({ splits: _splits, ...rest }) => {
    void _splits;
    return rest;
  });
  const { error: expErr } = await supabase.from('expenses').upsert(expensesRows);
  if (expErr) return { seededInDb: false, reason: expErr.message };

  const splitRows = bundle.expenses.flatMap((e) => e.splits);
  const { error: splitErr } = await supabase
    .from('expense_splits')
    .upsert(splitRows);
  if (splitErr) return { seededInDb: false, reason: splitErr.message };

  const { error: actErr } = await supabase
    .from('trip_activities')
    .upsert(bundle.activities);
  if (actErr) return { seededInDb: false, reason: actErr.message };

  return { seededInDb: true, alreadyExisted: false };
}

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const reset = searchParams.get('reset') === 'true';
  const bundle = createRajasthanDemoBundle();

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      mode: 'local',
      reset,
      bundle,
    });
  }

  try {
    const dbResult = await seedDemoIntoSupabase(reset);
    if (!dbResult.seededInDb) {
      // Graceful degradation if Supabase keys are set but tables/RLS aren't provisioned yet
      return NextResponse.json({
        mode: 'local',
        fallbackReason: dbResult.reason,
        reset,
        bundle,
      });
    }

    return NextResponse.json({
      mode: 'supabase',
      reset,
      bundle,
    });
  } catch (err) {
    return NextResponse.json({
      mode: 'local',
      fallbackReason: err instanceof Error ? err.message : 'Unknown error',
      reset,
      bundle,
    });
  }
}

export async function GET() {
  const bundle = createRajasthanDemoBundle();
  return NextResponse.json({
    mode: isSupabaseConfigured() ? 'supabase' : 'local',
    bundle,
  });
}
