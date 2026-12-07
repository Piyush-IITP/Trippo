'use client';

import { ArrowLeft, Calendar, MapPin } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import * as React from 'react';
import { Navbar } from '@/components/Navbar';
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
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="mx-auto max-w-5xl space-y-4 px-4 py-8">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </main>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="mx-auto max-w-md px-4 py-14 text-center">
          <p className="text-base font-bold text-slate-900">Trip not found</p>
          <Link href="/trips" className="mt-4 inline-block">
            <Button>Back to Trips</Button>
          </Link>
        </main>
      </div>
    );
  }

  const { trip, members, stops, expenses } = bundle;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <Navbar />
      <main className="mx-auto max-w-5xl space-y-5 px-4 pt-6">
        <div className="no-print flex items-center justify-between">
          <Link
            href={`/trips/${trip.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Trip Workspace
          </Link>
        </div>

        {/* Printable Trip Header */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 print-shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
                Trippo Final Report
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                {trip.name}
              </h1>
            </div>
            <Badge
              variant={trip.status === 'closed' ? 'success' : 'accent'}
            >
              {trip.status === 'closed' ? 'Settled & Closed' : 'Active Trip'}
            </Badge>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
              <MapPin className="h-3.5 w-3.5 text-teal-700" />
              {stops.map((s) => s.name).join(' → ')}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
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
    </div>
  );
}
