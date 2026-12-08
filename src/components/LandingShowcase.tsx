'use client';

import { ArrowRight, ArrowUpRight, MapPin, Plus, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import * as React from 'react';
import { formatDateShort } from '@/lib/format';
import type { AppProfile, Trip } from '@/lib/types';
import { ScrollReveal } from './ScrollReveal';
import { Badge } from './ui/badge';
import { Button } from './ui/button';

export function LandingRecentTrips({
  profile,
  recentTrips,
}: {
  profile: AppProfile | null;
  recentTrips: Trip[];
}) {
  if (!profile || recentTrips.length === 0) return null;

  return (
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
                        trip.status === 'closed' ? 'secondary' : 'success'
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
  );
}

export function LandingRouteHighlights({
  profile,
  launchingDemo,
  onLaunchDemo,
  onOpenCreate,
}: {
  profile: AppProfile | null;
  launchingDemo: boolean;
  onLaunchDemo: () => void;
  onOpenCreate: () => void;
}) {
  return (
    <ScrollReveal delayMs={60}>
      <section id="routes" className="scroll-mt-24 space-y-4">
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
            <div className="relative h-72 w-full">
              <Image
                src="/images/dest-rajasthan.webp"
                alt="Royal Rajasthan Roadtrip in Udaipur"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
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
                    Delhi → Jaipur → Ajmer → Pushkar → Udaipur · Train, Cab
                    &amp; Bus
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
                  onClick={onLaunchDemo}
                  disabled={launchingDemo}
                >
                  {launchingDemo ? 'Loading...' : 'Launch Demo'}
                  <ArrowUpRight className="h-4 w-4 text-cyan-300" />
                </Button>
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-3xl border border-white/20 bg-neutral-900/70 text-white shadow-xl backdrop-blur-xl">
            <div className="relative h-72 w-full">
              <Image
                src="/images/dest-coastal.webp"
                alt="Coastal cliff highway roadtrip"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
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
                    Add unlimited stops, pick transport per leg, invite friends
                    by QR or code, and settle via UPI.
                  </p>
                </div>

                {profile ? (
                  <Button type="button" onClick={onOpenCreate}>
                    <Plus className="h-4 w-4 text-cyan-300" />
                    Create Trip
                  </Button>
                ) : (
                  <Link href="/auth">
                    <Button type="button">
                      Get Started
                      <ArrowRight className="h-4 w-4 text-cyan-300" />
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </ScrollReveal>
  );
}
