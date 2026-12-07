'use client';

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Compass,
  MapPin,
  Plus,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';
import { CreateTripModal } from '@/components/CreateTripModal';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { HeroScrollVanish, ScrollReveal } from '@/components/ScrollReveal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateShort } from '@/lib/format';
import {
  getActiveProfile,
  listTrips,
  refreshActiveProfile,
  seedDemoTrip,
  subscribeAuth,
} from '@/lib/trip-store';
import type { AppProfile, Trip } from '@/lib/types';

const EXTRA_CAPABILITIES = [
  'Interactive multi-modal route map (Cab, Train, Flight, Bus, Bike, Walking)',
  'Mid-route stop insertion & drag-and-drop leg reordering',
  'Auto-exclude late joiners & early leavers with Admin override control',
  'Exact paise/cent integer splitting — zero rounding drift',
  'Minimum-transfer debt simplification canceling circular debts',
  'Personal UPI QR upload, bank payout details, WhatsApp summary & PDF report',
];

export default function LandingPage() {
  const router = useRouter();
  const [profile, setProfile] = React.useState<AppProfile | null>(null);
  const [authChecked, setAuthChecked] = React.useState(false);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [joinCode, setJoinCode] = React.useState('');
  const [launchingDemo, setLaunchingDemo] = React.useState(false);
  const [recentTrips, setRecentTrips] = React.useState<Trip[]>([]);

  React.useEffect(() => {
    setProfile(getActiveProfile());
    void refreshActiveProfile()
      .then((p) => {
        setProfile(p);
      })
      .finally(() => setAuthChecked(true));

    return subscribeAuth(() => {
      setProfile(getActiveProfile());
    });
  }, []);

  React.useEffect(() => {
    if (!profile) return;
    void listTrips().then((trips) => setRecentTrips(trips.slice(0, 3)));
  }, [profile]);

  async function handleLaunchDemo(reset = false) {
    setLaunchingDemo(true);
    try {
      const res = await seedDemoTrip(reset);
      toast.success(
        reset
          ? 'Demo trip reset to initial Rajasthan scenario!'
          : 'Rajasthan Demo Trip loaded! Use the bottom bar to switch personas.'
      );
      router.push(`/trips/${res.tripId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to launch demo');
    } finally {
      setLaunchingDemo(false);
    }
  }

  function handleJoinSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) {
      toast.error('Enter an invite code like RAJASTHAN6');
      return;
    }
    router.push(`/join/${encodeURIComponent(cleaned)}`);
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-neutral-950 text-white">
      {/* Full-Page Animated Scenic Background + Matched Twilight & Sunset Shades */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-roadtrip.jpg"
          alt=""
          aria-hidden="true"
          className="animate-ken-burns h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-neutral-950/55 to-neutral-950/92" />
        <div className="animate-ambient-drift absolute -right-24 top-1/4 h-[28rem] w-[28rem] rounded-full bg-amber-500/15 blur-3xl" />
        <div className="animate-ambient-drift absolute -left-24 bottom-1/4 h-[26rem] w-[26rem] rounded-full bg-sky-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar variant="overlay" />

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-20 px-4 pb-24 pt-6 sm:pt-10">
          {/* Hero Section with Scroll Vanish-Out */}
          <HeroScrollVanish>
            {authChecked && !profile ? (
              <section className="flex min-h-[72vh] flex-col justify-center py-6 sm:py-12">
                <div className="max-w-4xl space-y-6">
                  <h1 className="animate-fade-up text-6xl font-extrabold tracking-tighter text-white sm:text-8xl lg:text-9xl">
                    Trippo
                  </h1>

                  <p className="animate-fade-up-delay-1 text-2xl font-bold tracking-tight text-white/95 sm:text-4xl lg:text-5xl">
                    Plan every stop. Split every rupee.
                  </p>

                  <p className="animate-fade-up-delay-1 max-w-2xl text-lg leading-relaxed text-white/85 sm:text-xl lg:text-2xl">
                    Build multi-stop itineraries together, switch transport per
                    leg, auto-exclude late joiners from earlier bills, and
                    settle circular group debts with minimal UPI transfers.
                  </p>

                  <div className="animate-fade-up-delay-2 pt-4">
                    <Link href="/auth">
                      <Button
                        size="lg"
                        className="h-14 rounded-full bg-white px-10 text-base font-bold text-neutral-950 shadow-[0_20px_45px_rgba(0,0,0,0.5)] hover:bg-neutral-100 dark:bg-white dark:text-neutral-950"
                      >
                        Get Started
                        <ArrowRight className="h-5 w-5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </section>
            ) : (
              /* Signed-In Full-Page Hero with Frosted Glass Action Bar */
              <section className="flex min-h-[62vh] flex-col justify-center space-y-8 py-6">
                <div className="animate-fade-up inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                  <Compass className="h-3.5 w-3.5" />
                  <span>
                    {profile
                      ? `Welcome back, ${profile.display_name}${
                          profile.mobile_no
                            ? ` · ${profile.mobile_no}`
                            : profile.email
                            ? ` · ${profile.email}`
                            : ''
                        }`
                      : 'Trippo'}
                  </span>
                </div>

                <div className="max-w-4xl space-y-4">
                  <h1 className="animate-fade-up text-6xl font-extrabold tracking-tighter text-white sm:text-8xl">
                    Trippo
                  </h1>
                  <p className="animate-fade-up-delay-1 text-2xl font-bold tracking-tight text-white/95 sm:text-4xl lg:text-5xl">
                    Plan every stop. Split every rupee.
                  </p>
                  <p className="animate-fade-up-delay-1 max-w-2xl text-base leading-relaxed text-white/85 sm:text-xl">
                    Insert stops mid-route, switch cab, train, or flight per
                    leg, auto-exclude late joiners, and settle circular debts in
                    minimum transfers.
                  </p>
                </div>

                {/* Frosted Glass Action / Join Bar */}
                <div className="animate-fade-up-delay-2 rounded-2xl border border-white/25 bg-white/12 p-2.5 shadow-2xl backdrop-blur-xl">
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <form
                      onSubmit={handleJoinSubmit}
                      className="flex flex-1 items-center gap-2 rounded-xl bg-black/40 px-3.5 py-1.5"
                    >
                      <input
                        value={joinCode}
                        onChange={(e) =>
                          setJoinCode(e.target.value.toUpperCase())
                        }
                        placeholder="Enter invite code (e.g. RAJASTHAN6)"
                        aria-label="Trip invite code"
                        className="h-9 w-full bg-transparent font-mono text-sm uppercase text-white placeholder:font-sans placeholder:normal-case placeholder:text-white/60 focus:outline-none"
                      />
                      <Button
                        type="submit"
                        size="sm"
                        variant="glass"
                        className="shrink-0"
                      >
                        Join
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </form>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Button
                        type="button"
                        onClick={() => setCreateOpen(true)}
                        className="h-11 rounded-xl bg-white px-5 text-sm font-bold text-neutral-950 hover:bg-neutral-100 dark:bg-white dark:text-neutral-950"
                      >
                        <Plus className="h-4 w-4" />
                        Create New Trip
                      </Button>

                      <Button
                        type="button"
                        variant="glass"
                        onClick={() => handleLaunchDemo(false)}
                        disabled={launchingDemo}
                        className="h-11 rounded-xl bg-black/40 px-5 text-sm font-semibold text-white hover:bg-black/60"
                      >
                        {launchingDemo
                          ? 'Loading Demo...'
                          : 'Launch Interactive Demo'}
                        <ArrowUpRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </HeroScrollVanish>

          {/* Active / Recent Trips (when signed in) */}
          {profile && recentTrips.length > 0 && (
            <ScrollReveal>
              <section className="space-y-4">
                <div className="flex items-end justify-between border-b border-white/15 pb-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">
                      Your Workspace
                    </p>
                    <h2 className="text-xl font-bold tracking-tight text-white">
                      Recent Trips
                    </h2>
                  </div>
                  <Link
                    href="/trips"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-white/90 hover:underline"
                  >
                    View all
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {recentTrips.map((trip) => (
                    <Link key={trip.id} href={`/trips/${trip.id}`}>
                      <div className="group flex h-full flex-col justify-between rounded-2xl border border-white/20 bg-white/10 p-5 text-white backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/15">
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
                          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-white/75">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            {trip.origin} → {trip.destination}
                          </p>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-3 text-xs text-white/70">
                          <span>
                            {formatDateShort(trip.start_date)} –{' '}
                            {formatDateShort(trip.end_date)}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono font-semibold text-white">
                            {trip.join_code}
                            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            </ScrollReveal>
          )}

          {/* Frosted Route Highlights */}
          <ScrollReveal delayMs={60}>
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/15 pb-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">
                    Highlights
                  </p>
                  <h2 className="text-2xl font-bold tracking-tight text-white">
                    Curated Multi-Stop Loops
                  </h2>
                </div>
                <span className="text-xs text-white/70">
                  Try the live pre-seeded trip or start your own route
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="group relative overflow-hidden rounded-3xl border border-white/20 bg-neutral-900/70 text-white shadow-xl backdrop-blur-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/dest-rajasthan.jpg"
                    alt="Royal Rajasthan Roadtrip in Udaipur"
                    className="h-72 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15" />

                  <div className="absolute left-4 right-4 top-4 flex items-center justify-between gap-2">
                    <span className="rounded-full border border-white/25 bg-black/45 px-3 py-1 font-mono text-[11px] font-semibold backdrop-blur-md">
                      5 STOPS · 6 DAYS
                    </span>
                    <span className="rounded-full bg-white px-3 py-1 font-mono text-[11px] font-bold text-neutral-950">
                      CODE: RAJASTHAN6
                    </span>
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div className="space-y-1.5">
                        <h3 className="text-xl font-extrabold tracking-tight">
                          Royal Rajasthan Roadtrip
                        </h3>
                        <p className="text-xs text-white/80">
                          Delhi → Jaipur → Ajmer → Pushkar → Udaipur · Train,
                          Cab &amp; Bus
                        </p>
                        <div className="flex items-center gap-2 pt-1 text-xs text-white/80">
                          <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 backdrop-blur-md">
                            <Users className="h-3 w-3" />
                            Aman, Riya, Karan &amp; Neha (Day 4)
                          </span>
                        </div>
                      </div>

                      <Button
                        type="button"
                        onClick={() => handleLaunchDemo(false)}
                        disabled={launchingDemo}
                        className="bg-white text-neutral-950 hover:bg-neutral-100 dark:bg-white dark:text-neutral-950"
                      >
                        {launchingDemo ? 'Loading...' : 'Launch Demo'}
                        <ArrowUpRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="group relative overflow-hidden rounded-3xl border border-white/20 bg-neutral-900/70 text-white shadow-xl backdrop-blur-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/dest-coastal.jpg"
                    alt="Coastal cliff highway roadtrip"
                    className="h-72 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15" />

                  <div className="absolute left-4 right-4 top-4 flex items-center justify-between gap-2">
                    <span className="rounded-full border border-white/25 bg-black/45 px-3 py-1 font-mono text-[11px] font-semibold backdrop-blur-md">
                      CUSTOM ROUTE
                    </span>
                    <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1 font-mono text-[11px] font-semibold backdrop-blur-md">
                      LIVE SYNC
                    </span>
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div className="space-y-1.5">
                        <h3 className="text-xl font-extrabold tracking-tight">
                          Build Your Own Group Itinerary
                        </h3>
                        <p className="text-xs text-white/80">
                          Add unlimited stops, pick transport per leg, invite
                          friends by QR or code, and settle via UPI.
                        </p>
                      </div>

                      {profile ? (
                        <Button
                          type="button"
                          onClick={() => setCreateOpen(true)}
                          className="bg-white text-neutral-950 hover:bg-neutral-100 dark:bg-white dark:text-neutral-950"
                        >
                          <Plus className="h-4 w-4" />
                          Create Trip
                        </Button>
                      ) : (
                        <Link href="/auth">
                          <Button
                            type="button"
                            className="bg-white text-neutral-950 hover:bg-neutral-100 dark:bg-white dark:text-neutral-950"
                          >
                            Get Started
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </ScrollReveal>

          {/* Why Trippo? + And More */}
          <ScrollReveal delayMs={90}>
            <section className="rounded-3xl border border-white/20 bg-black/45 p-7 backdrop-blur-2xl sm:p-10">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-6">
                  <p className="font-mono text-xs font-bold uppercase tracking-widest text-amber-300/90">
                    Why Trippo?
                  </p>
                  <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    Built for real group trips — not spreadsheets.
                  </h2>
                  <p className="text-sm leading-relaxed text-white/80 sm:text-base">
                    Ordinary expense apps assume everyone stays from Day 1 to
                    the last day, and route notes live in scattered chats. On
                    real group trips, someone inserts a detour mid-way, one
                    friend joins on Day 4, another leaves early, and splitting
                    bills unevenly leaves awkward circular debts.
                  </p>
                  <p className="text-sm leading-relaxed text-white/80 sm:text-base">
                    <strong className="text-white">Trippo</strong> connects your
                    multi-stop route timeline directly to deterministic minor-unit
                    expense math—so late joiners are excluded automatically,
                    every single rupee rounds fairly down to the paise, and the
                    end-of-trip settlement cuts transfers down to the bare
                    minimum.
                  </p>
                </div>

                <div className="space-y-4 border-t border-white/15 pt-6 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                  <p className="font-mono text-xs font-bold uppercase tracking-widest text-white/60">
                    And More Included
                  </p>
                  <ul className="space-y-3">
                    {EXTRA_CAPABILITIES.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-3 text-sm text-white/85"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
                          <Check className="h-3 w-3" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          </ScrollReveal>
        </main>

        <Footer />
      </div>

      <CreateTripModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
