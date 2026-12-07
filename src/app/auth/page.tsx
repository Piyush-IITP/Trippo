'use client';

import { ArrowRight, LogOut, Mail, Phone, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { toast } from 'sonner';
import { AuthGatePanel } from '@/components/AuthGatePanel';
import { Footer } from '@/components/Footer';
import { JourneyBackground } from '@/components/JourneyBackground';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import {
  getActiveProfile,
  refreshActiveProfile,
  signOutUser,
  subscribeAuth,
} from '@/lib/trip-store';
import type { AppProfile } from '@/lib/types';

const AUTH_HIGHLIGHTS = [
  {
    num: '01',
    title: 'Instant Mobile Access',
    desc: 'Join or launch a group trip immediately without OTP delays.',
  },
  {
    num: '02',
    title: 'Gmail Cloud Sync',
    desc: 'Keep routes, shared bills, and UPI handles backed up live.',
  },
  {
    num: '03',
    title: 'Direct UPI Settlements',
    desc: 'Save your UPI QR once so friends can pay back in one scan.',
  },
];

export default function AuthPage() {
  const [profile, setProfile] = React.useState<AppProfile | null>(null);

  React.useEffect(() => {
    setProfile(getActiveProfile());
    void refreshActiveProfile().then((p) => setProfile(p));
    return subscribeAuth(() => setProfile(getActiveProfile()));
  }, []);

  async function handleSignOut() {
    await signOutUser();
    toast.success('Signed out');
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-neutral-950 text-white">
      {/* Full-Page Animated Scenic Background + Aerial 3D Coach Bus Loop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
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
        <JourneyBackground />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar variant="overlay" />

        <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-8 sm:py-14">
          <section className="animate-hero-enter relative w-full overflow-hidden bg-black/45 px-5 py-7 backdrop-blur-2xl sm:px-9 sm:py-10">
            {/* Simple, light continuously rotating 1px border perimeter */}
            <div
              aria-hidden="true"
              className="rotating-border-light pointer-events-none absolute inset-0"
            />

            {profile ? (
              <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
                <div className="space-y-3 md:col-span-5">
                  <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-white/65">
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                    <span>
                      {profile.auth_provider === 'google'
                        ? 'Gmail Account Active'
                        : 'Mobile Profile Active'}
                    </span>
                  </div>

                  <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    Ready for the road, {profile.display_name}.
                  </h1>

                  <p className="text-xs leading-relaxed text-white/70 sm:text-sm">
                    Your itineraries, split preferences, and UPI payout info
                    are synced and ready across every group trip.
                  </p>
                </div>

                <div className="space-y-5 border-t border-white/15 pt-6 md:col-span-7 md:border-l md:border-t-0 md:pl-9 md:pt-0">
                  <div className="space-y-3 border-l-2 border-emerald-400/80 pl-4">
                    <div className="text-base font-bold text-white">
                      {profile.display_name}
                    </div>
                    {profile.mobile_no && (
                      <div className="flex items-center gap-2 font-mono text-xs text-white/75">
                        <Phone className="h-3.5 w-3.5 text-white/55" />
                        {profile.mobile_no}
                      </div>
                    )}
                    {profile.email && (
                      <div className="flex items-center gap-2 text-xs text-white/75">
                        <Mail className="h-3.5 w-3.5 text-white/55" />
                        {profile.email}
                      </div>
                    )}
                    {profile.upi_id && (
                      <div className="flex items-center gap-2 font-mono text-xs text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        UPI: {profile.upi_id}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link href="/trips" className="flex-1 min-w-[140px]">
                      <Button className="h-11 w-full rounded-full bg-white font-bold text-neutral-950 hover:bg-neutral-100">
                        Open My Trips
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>

                    <Link href="/profile" className="flex-1 min-w-[130px]">
                      <Button
                        variant="outline"
                        className="h-11 w-full rounded-full border-white/25 bg-white/[0.06] font-semibold text-white hover:border-white/45 hover:bg-white/[0.14]"
                      >
                        My Profile
                      </Button>
                    </Link>

                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleSignOut}
                      title="Sign Out"
                      className="h-11 rounded-full px-4 text-white/75 hover:bg-white/10 hover:text-white"
                    >
                      <LogOut className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-7 md:grid-cols-12 md:items-start md:gap-9">
                {/* Left Editorial Context */}
                <div className="space-y-4 md:col-span-5">
                  <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-white/65">
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                    <span>Trippo Access</span>
                  </div>

                  <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
                    Plan every stop.
                    <br />
                    <span className="text-white/75">Split every rupee.</span>
                  </h1>

                  <p className="text-xs leading-relaxed text-white/70 sm:text-sm">
                    Sign in once with your mobile number or Gmail to build group
                    itineraries, track shared expenses, and settle effortlessly.
                  </p>

                  {/* Architectural numbered index — desktop/tablet only to keep mobile snappy */}
                  <div className="hidden space-y-3 border-t border-white/15 pt-5 md:block">
                    {AUTH_HIGHLIGHTS.map((item) => (
                      <div key={item.num} className="group space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-emerald-300/90">
                            {item.num}
                          </span>
                          <span className="text-xs font-semibold text-white">
                            {item.title}
                          </span>
                        </div>
                        <p className="pl-6 text-[11px] leading-snug text-white/55">
                          {item.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Smoked-Glass Embedded Auth Form */}
                <div className="border-t border-white/15 pt-6 md:col-span-7 md:border-l md:border-t-0 md:pl-9 md:pt-0">
                  <AuthGatePanel variant="overlay" nextPath="/trips" />
                </div>
              </div>
            )}
          </section>
        </main>

        <Footer />
      </div>
    </div>
  );
}
