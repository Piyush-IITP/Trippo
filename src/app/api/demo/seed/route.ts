import { NextResponse } from 'next/server';
import { createRajasthanDemoBundle, DEMO_TRIP_ID } from '@/lib/demo-data';
import { logger } from '@/lib/logger';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';

async function seedDemoIntoSupabase(reset: boolean) {
  const supabase = await createSupabaseServerClient();
  if (!supabase)
    return { seededInDb: false, reason: 'not_configured' as const };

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
      const [{ count: splitCount }, { count: activityCount }] =
        await Promise.all([
          supabase
            .from('expense_splits')
            .select('id', { count: 'exact', head: true })
            .in(
              'expense_id',
              bundle.expenses.map((e) => e.id)
            ),
          supabase
            .from('trip_activities')
            .select('id', { count: 'exact', head: true })
            .eq('trip_id', DEMO_TRIP_ID),
        ]);

      const expectedSplits = bundle.expenses.reduce(
        (sum, exp) => sum + exp.splits.length,
        0
      );

      if ((splitCount ?? 0) >= expectedSplits && (activityCount ?? 0) > 0) {
        return { seededInDb: true, alreadyExisted: true };
      }

      // Auto-heal incomplete demo rows (e.g. failed legacy split IDs or missing activity logs)
      await supabase.from('trips').delete().eq('id', DEMO_TRIP_ID);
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
  if (memErr) {
    // Fallback if Supabase DB hasn't run the bank_* column upgrade yet
    const legacyMembers = bundle.members.map((m) => {
      const copy = { ...m };
      delete copy.bank_account_name;
      delete copy.bank_name;
      delete copy.bank_account_number;
      delete copy.bank_ifsc;
      return copy;
    });
    const { error: fallbackMemErr } = await supabase
      .from('trip_members')
      .upsert(legacyMembers);
    if (fallbackMemErr) {
      return { seededInDb: false, reason: fallbackMemErr.message };
    }
  }

  const { error: stopErr } = await supabase
    .from('route_stops')
    .upsert(bundle.stops);
  if (stopErr) return { seededInDb: false, reason: stopErr.message };

  const expensesRows = bundle.expenses.map(({ splits: _splits, ...rest }) => {
    void _splits;
    return rest;
  });
  const { error: expErr } = await supabase
    .from('expenses')
    .upsert(expensesRows);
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
  const rl = checkRateLimit(`demo-seed:${getClientIp(request)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many demo seed requests' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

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
    logger.error('demo seed fallback', err);
    return NextResponse.json({
      mode: 'local',
      fallbackReason: 'Fallback to local demo dataset',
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
