'use client';

import {
  ArrowRight,
  Compass,
  MapPin,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';
import { AnimatedRouteBackdrop } from '@/components/AnimatedRouteBackdrop';
import { AuthGatePanel } from '@/components/AuthGatePanel';
import { CreateTripModal } from '@/components/CreateTripModal';
import { Navbar } from '@/components/Navbar';
import { RevealOnScroll } from '@/components/RevealOnScroll';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateShort } from '@/lib/format';
import {
  getActiveProfile,
  listTrips,
  refreshActiveProfile,
  seedDemoTrip,
  subscribeAuth,
} from '@/lib/trip-store';
import type { AppProfile, Trip } from '@/lib/types';

export default function TripsDashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = React.useState<AppProfile | null>(null);
  const [authChecked, setAuthChecked] = React.useState(false);

  const [trips, setTrips] = React.useState<Trip[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<
    'all' | 'active' | 'closed'
  >('all');
  const [createOpen, setCreateOpen] = React.useState(false);
  const [joinCode, setJoinCode] = React.useState('');
  const [launching, setLaunching] = React.useState(false);

  const loadTrips = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await listTrips();
      setTrips(data);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    setProfile(getActiveProfile());
    void refreshActiveProfile()
      .then((p) => {
        setProfile(p);
      })
      .finally(() => setAuthChecked(true));

    return subscribeAuth(() => {
      setProfile(getActiveProfile());
      void loadTrips();
    });
  }, [loadTrips]);

  React.useEffect(() => {
    void loadTrips();
  }, [loadTrips]);

  async function handleLaunchDemo() {
    setLaunching(true);
    try {
      const res = await seedDemoTrip(false);
      router.push(`/trips/${res.tripId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to launch demo');
    } finally {
      setLaunching(false);
    }
  }

  function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/join/${encodeURIComponent(cleaned)}`);
  }

  const filteredTrips = trips.filter((t) => {
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.origin.toLowerCase().includes(q) ||
      t.destination.toLowerCase().includes(q) ||
      t.join_code.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="min-h-screen bg-[#F6F6F4] dark:bg-[#090A0D]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        {authChecked && !profile ? (
          <div className="mx-auto max-w-md py-4">
            <AuthGatePanel
              nextPath="/trips"
              onSuccess={(signedIn) => {
                setProfile(signedIn);
                void loadTrips();
              }}
            />
          </div>
        ) : (
          <>
            {/* Editorial Photo Header with Living Ken Burns Motion */}
            <section className="relative overflow-hidden rounded-3xl border border-neutral-200/80 bg-neutral-950 p-6 text-white shadow-sm sm:p-8 dark:border-neutral-800">
              <AnimatedRouteBackdrop
                imageSrc="/images/dest-coastal.jpg"
                imageAlt="Coastal route backdrop"
                dimClassName="bg-gradient-to-r from-black/80 via-black/55 to-black/35"
                showRouteOverlay={false}
              />

              <div className="animate-hero-enter relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-white/70">
                    Trippo Workspace
                  </p>
                  <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    Your Trips
                  </h1>
                  <p className="mt-1 text-sm text-white/80">
                    Plan every stop. Split every rupee.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="glass"
                    onClick={handleLaunchDemo}
                    disabled={launching}
                  >
                    <Sparkles className="h-4 w-4" />
                    {launching ? 'Loading...' : 'Rajasthan Demo'}
                  </Button>
                  <Button
                    onClick={() => setCreateOpen(true)}
                    className="bg-white text-neutral-950 hover:bg-neutral-100"
                  >
                    <Plus className="h-4 w-4" />
                    Create Trip
                  </Button>
                </div>
              </div>
            </section>

            {/* Search + Filter + Join */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="relative sm:col-span-5">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-neutral-400" />
                <Input
                  placeholder="Search trip name, city, or code..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="flex rounded-full border border-neutral-200 bg-white p-1 sm:col-span-3 dark:border-neutral-800 dark:bg-neutral-900">
                {(['all', 'active', 'closed'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`flex-1 rounded-full py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      statusFilter === tab
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                        : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <form onSubmit={handleJoin} className="flex gap-2 sm:col-span-4">
                <Input
                  placeholder="Join code"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="font-mono uppercase"
                />
                <Button type="submit" variant="outline">
                  Join
                </Button>
              </form>
            </div>

            {/* Trips Grid */}
            {loading ? (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-40 w-full rounded-2xl" />
                ))}
              </div>
            ) : filteredTrips.length === 0 ? (
              <Card className="mt-8 border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-white">
                    <Compass className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-neutral-950 dark:text-white">
                    No matching trips yet
                  </h3>
                  <p className="mt-1 max-w-sm text-sm text-neutral-500">
                    Create a new group itinerary or launch the pre-seeded
                    Rajasthan Demo Trip to test routes, late joiners, and
                    settlements.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <Button variant="outline" onClick={handleLaunchDemo}>
                      Launch Interactive Demo
                    </Button>
                    <Button onClick={() => setCreateOpen(true)}>
                      Create New Trip
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTrips.map((trip, idx) => (
                  <RevealOnScroll key={trip.id} delayMs={(idx % 3) * 80}>
                    <Link href={`/trips/${trip.id}`} className="block h-full">
                      <Card className="group h-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-neutral-400 hover:shadow-xl">
                        <CardContent className="flex h-full flex-col justify-between p-5">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-base font-bold text-neutral-950 dark:text-white">
                                {trip.name}
                              </h3>
                              <Badge
                                variant={
                                  trip.status === 'closed'
                                    ? 'secondary'
                                    : 'success'
                                }
                              >
                                {trip.status}
                              </Badge>
                            </div>
                            <p className="mt-1.5 flex items-center gap-1 text-sm font-medium text-neutral-600 dark:text-neutral-400">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              {trip.origin} → {trip.destination}
                            </p>
                            {trip.is_demo && (
                              <Badge variant="accent" className="mt-2">
                                Demo Trip
                              </Badge>
                            )}
                          </div>

                          <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-3 text-xs text-neutral-500 dark:border-neutral-800">
                            <span>
                              {formatDateShort(trip.start_date)} –{' '}
                              {formatDateShort(trip.end_date)}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono font-semibold text-neutral-900 dark:text-neutral-200">
                              {trip.join_code}
                              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </RevealOnScroll>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <CreateTripModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
