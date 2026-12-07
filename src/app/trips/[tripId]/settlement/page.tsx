'use client';

import { ArrowLeft, Calendar, MapPin } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import * as React from 'react';
import { ScenicShell } from '@/components/ScenicShell';
import { SettlementDashboard } from '@/components/settlement/SettlementDashboard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateShort } from '@/lib/format';
import { getTripBundle } from '@/lib/trip-store';
import type { TripBundle } from '@/lib/types';

export default function TripSettlementReportPage() {
  const params = useParams<{ tripId: string }>();
  const tripId = params.tripId;
  const [bundle, setBundle] = React.useState<TripBundle | null>(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    try {
      const data = await getTripBundle(tripId);
      setBundle(data);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <ScenicShell>
        <main className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-96 w-full" />
        </main>
      </ScenicShell>
    );
  }

  if (!bundle) {
    return (
      <ScenicShell>
        <main className="mx-auto max-w-md px-4 py-14 text-center">
          <p className="text-base font-bold text-white">Trip not found</p>
          <Link href="/trips" className="mt-4 inline-block">
            <Button>Back to Trips</Button>
          </Link>
        </main>
      </ScenicShell>
    );
  }

  const { trip, members, stops, expenses } = bundle;

  return (
    <ScenicShell className="pb-16">
      <main className="mx-auto w-full max-w-5xl space-y-5 px-4 pt-6">
        <div className="no-print flex items-center justify-between">
          <Link
            href={`/trips/${trip.id}`}
            className="group relative inline-flex items-center gap-1.5 py-1 text-xs font-semibold text-white/80 hover:text-white sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            <span>Back to Trip Workspace</span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 left-0 h-px origin-left scale-x-0 bg-white transition-transform duration-300 group-hover:scale-x-100"
            />
          </Link>
        </div>

        {/* Printable Smoked-Glass Trip Header */}
        <section className="relative overflow-hidden border-y border-white/15 bg-black/45 p-6 backdrop-blur-2xl print:border-slate-200 print:bg-white print:text-slate-900 print-shadow-none">
          <div
            aria-hidden="true"
            className="rotating-border-light no-print pointer-events-none absolute inset-0"
          />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/60 print:text-neutral-500">
                Trippo Final Report
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-white print:text-slate-900">
                {trip.name}
              </h1>
            </div>
            <Badge variant={trip.status === 'closed' ? 'success' : 'indigo'}>
              {trip.status === 'closed' ? 'Settled & Closed' : 'Active Trip'}
            </Badge>
          </div>

          <div className="relative z-10 mt-3 flex flex-wrap items-center gap-4 text-xs text-white/75 print:text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white print:text-slate-900">
              <MapPin className="h-3.5 w-3.5 text-emerald-300 print:text-teal-700" />
              {stops.map((s) => s.name).join(' → ')}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-white/50 print:text-slate-400" />
              {formatDateShort(trip.start_date)} –{' '}
              {formatDateShort(trip.end_date)}
            </span>
          </div>
        </section>

        <SettlementDashboard
          trip={trip}
          members={members}
          expenses={expenses}
          actorName={members[0]?.display_name ?? 'Admin'}
          onChanged={() => void load()}
        />
      </main>
    </ScenicShell>
  );
}
