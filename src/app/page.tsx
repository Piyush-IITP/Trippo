'use client';

import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';
import { CreateTripModal } from '@/components/CreateTripModal';
import { Footer } from '@/components/Footer';
import { JourneyBackground } from '@/components/JourneyBackground';
import {
  LandingRecentTrips,
  LandingRouteHighlights,
} from '@/components/LandingShowcase';
import { Navbar } from '@/components/Navbar';
import { HeroScrollVanish, ScrollReveal } from '@/components/ScrollReveal';
import { WhyTrippoSection } from '@/components/WhyTrippoSection';
import { Button } from '@/components/ui/button';
import {
  getActiveProfile,
  listTrips,
  refreshActiveProfile,
  seedDemoTrip,
  subscribeAuth,
} from '@/lib/trip-store';
import type { AppProfile, Trip } from '@/lib/types';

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
    <div className="relative min-h-screen overflow-x-clip bg-neutral-950 text-white">
      {/* Full-Page Animated Scenic Background + Curvy Bus Route Motion */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <Image
          src="/images/hero-roadtrip.webp"
          alt=""
          aria-hidden="true"
          fill
          priority
          sizes="100vw"
          className="animate-ken-burns object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-neutral-950/55 to-neutral-950/92" />
        <div className="animate-ambient-drift absolute -right-24 top-1/4 h-[28rem] w-[28rem] rounded-full bg-amber-500/15 blur-3xl" />
        <div className="animate-ambient-drift absolute -left-24 bottom-1/4 h-[26rem] w-[26rem] rounded-full bg-sky-500/10 blur-3xl" />
        <JourneyBackground />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar variant="overlay" />

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-14 px-4 pb-16 pt-4 sm:space-y-20 sm:pb-24 sm:pt-10">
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
                        className="h-14 px-10 text-base font-bold"
                      >
                        Get Started
                        <ArrowRight className="h-5 w-5 text-cyan-300" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </section>
            ) : (
              /* Signed-In Full-Page Hero with Frosted Glass Action Bar */
              <section className="flex min-h-[62vh] flex-col justify-center space-y-8 py-6">
                <div className="animate-fade-up inline-flex w-fit items-center rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                  <span>
                    {profile ? `Welcome, ${profile.display_name}` : 'Trippo'}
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
                        className="h-11 px-5 text-sm font-bold"
                      >
                        <Plus className="h-4 w-4 text-cyan-300" />
                        Create New Trip
                      </Button>

                      <Button
                        type="button"
                        variant="glass"
                        onClick={() => handleLaunchDemo(false)}
                        disabled={launchingDemo}
                        className="h-11 px-5 text-sm font-semibold"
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
          <LandingRecentTrips profile={profile} recentTrips={recentTrips} />

          {/* Frosted Route Highlights */}
          <LandingRouteHighlights
            profile={profile}
            launchingDemo={launchingDemo}
            onLaunchDemo={() => void handleLaunchDemo(false)}
            onOpenCreate={() => setCreateOpen(true)}
          />

          {/* Why Trippo? + Interactive Route-to-Split Showcase */}
          <ScrollReveal delayMs={90}>
            <div id="why-trippo" className="scroll-mt-24">
              <WhyTrippoSection />
            </div>
          </ScrollReveal>
        </main>

        <Footer />
      </div>

      <CreateTripModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
