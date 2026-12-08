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
import { AuthGatePanel } from '@/components/AuthGatePanel';
import { CreateTripModal } from '@/components/CreateTripModal';
import { RevealOnScroll } from '@/components/RevealOnScroll';
import { ScenicShell } from '@/components/ScenicShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateShort } from '@/lib/format';
import { useDebouncedValue } from '@/lib/use-debounced-value';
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

  const debouncedQuery = useDebouncedValue(query, 180);

  const filteredTrips = trips.filter((t) => {
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const q = debouncedQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.origin.toLowerCase().includes(q) ||
      t.destination.toLowerCase().includes(q) ||
      t.join_code.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <ScenicShell showFooter>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">
        {authChecked && !profile ? (
          <div className="mx-auto max-w-md py-6">
            <div className="relative overflow-hidden border-y border-white/15 bg-black/45 px-5 py-7 backdrop-blur-2xl sm:px-8">
              <div
                aria-hidden="true"
                className="rotating-border-light pointer-events-none absolute inset-0"
              />
              <AuthGatePanel
                variant="overlay"
                nextPath="/trips"
                onSuccess={(signedIn) => {
                  setProfile(signedIn);
                  void loadTrips();
                }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Architectural Smoked-Glass Workspace Header */}
            <section className="animate-hero-enter relative overflow-hidden border-y border-white/15 bg-black/45 px-5 py-6 backdrop-blur-2xl sm:px-8 sm:py-8">
              <div
                aria-hidden="true"
                className="rotating-border-light pointer-events-none absolute inset-0"
              />

              <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-white/65">
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                    <span>Trippo Workspace</span>
                  </div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    Your Group Trips
                  </h1>
                  <p className="text-xs text-white/70 sm:text-sm">
                    Manage active itineraries, add mid-route stops, and settle
                    every shared rupee cleanly.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <Button
                    variant="outline"
                    onClick={handleLaunchDemo}
                    disabled={launching}
                  >
                    <Sparkles className="h-4 w-4 text-emerald-300" />
                    {launching ? 'Loading...' : 'Rajasthan Demo'}
                  </Button>
                  <Button onClick={() => setCreateOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Create Trip
                  </Button>
                </div>
              </div>
            </section>

            {/* Hairline Search + Underlined Status Tabs + Join */}
            <div className="grid grid-cols-1 gap-3 border-y border-white/15 bg-black/35 px-4 py-3.5 backdrop-blur-xl sm:grid-cols-12 sm:items-center">
              <div className="relative sm:col-span-5">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-white/45" />
                <Input
                  placeholder="Search trip name, city, or code..."
                  aria-label="Search trips by name, city, or join code"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              <div className="flex items-center gap-4 border-b border-white/10 px-1 sm:col-span-3 sm:justify-center sm:border-b-0">
                {(['all', 'active', 'closed'] as const).map((tab) => {
                  const active = statusFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStatusFilter(tab)}
                      className={`relative py-2 text-xs font-semibold capitalize tracking-wide transition-colors cursor-pointer ${
                        active
                          ? 'text-white'
                          : 'text-white/50 hover:text-white/85'
                      }`}
                    >
                      {tab}
                      <span
                        className={`absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-white transition-transform duration-300 ${
                          active ? 'scale-x-100' : 'scale-x-0'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleJoin} className="flex gap-2 sm:col-span-4">
                <Input
                  placeholder="Join code"
                  aria-label="Trip invite join code"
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-44 w-full" />
                ))}
              </div>
            ) : filteredTrips.length === 0 ? (
              <Card className="border-dashed border-white/20">
                <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white">
                    <Compass className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-white">
                    No matching trips yet
                  </h3>
                  <p className="mt-1 max-w-sm text-xs text-white/65 sm:text-sm">
                    Create a new group itinerary or launch the pre-seeded
                    Rajasthan Demo Trip to test routes, late joiners, and
                    settlements.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2.5">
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTrips.map((trip, idx) => (
                  <RevealOnScroll key={trip.id} delayMs={(idx % 3) * 80}>
                    <Link
                      href={`/trips/${trip.id}`}
                      className="group block h-full"
                    >
                      <div className="relative flex h-full flex-col justify-between border border-white/15 bg-black/45 p-5 text-white backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-white/40 hover:bg-black/60">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-base font-bold text-white line-clamp-1">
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
                          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-white/75 sm:text-sm">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                            {trip.origin} → {trip.destination}
                          </p>
                          {trip.is_demo && (
                            <Badge variant="indigo" className="mt-2.5">
                              Interactive Demo
                            </Badge>
                          )}
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-3 text-xs text-white/60">
                          <span>
                            {formatDateShort(trip.start_date)} –{' '}
                            {formatDateShort(trip.end_date)}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono font-semibold text-white">
                            {trip.join_code}
                            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                          </span>
                        </div>

                        {/* Animated left-to-right bottom hairline on hover */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-emerald-300/80 transition-transform duration-300 ease-out group-hover:scale-x-100"
                        />
                      </div>
                    </Link>
                  </RevealOnScroll>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <CreateTripModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </ScenicShell>
  );
}
