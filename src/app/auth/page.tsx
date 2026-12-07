'use client';

import { ArrowRight, LogOut, Mail, Phone, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { toast } from 'sonner';
import { AuthGatePanel } from '@/components/AuthGatePanel';
import { Navbar } from '@/components/Navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  getActiveProfile,
  refreshActiveProfile,
  signOutUser,
  subscribeAuth,
} from '@/lib/trip-store';
import type { AppProfile } from '@/lib/types';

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
    <div className="relative min-h-screen overflow-hidden bg-neutral-950">
      {/* Full-bleed animated scenic backdrop with harmonized twilight shades */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/hero-roadtrip.jpg"
        alt=""
        aria-hidden="true"
        className="animate-ken-burns pointer-events-none fixed inset-0 h-full w-full object-cover object-center opacity-75"
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-slate-950/75 via-neutral-950/60 to-black/85" />
      <div className="animate-ambient-drift pointer-events-none fixed -right-24 top-1/4 h-96 w-96 rounded-full bg-amber-500/15 blur-3xl" />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar variant="overlay" />
        <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-10">
          {profile ? (
            <Card className="animate-fade-up w-full rounded-3xl border-white/25 bg-white/92 text-neutral-950 shadow-2xl backdrop-blur-2xl dark:border-white/15 dark:bg-neutral-950/85 dark:text-white">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-xl font-extrabold">
                    Signed-In Profile
                  </CardTitle>
                  <Badge variant="success">
                    {profile.auth_provider === 'google'
                      ? 'Gmail Account'
                      : 'Mobile Profile'}
                  </Badge>
                </div>
                <CardDescription>
                  Your trips and expenses are linked to this profile.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-sm dark:border-neutral-800 dark:bg-neutral-900">
                  <div className="font-bold text-neutral-950 dark:text-white">
                    {profile.display_name}
                  </div>
                  {profile.mobile_no && (
                    <div className="flex items-center gap-2 font-mono text-xs text-neutral-600 dark:text-neutral-300">
                      <Phone className="h-3.5 w-3.5" />
                      {profile.mobile_no}
                    </div>
                  )}
                  {profile.email && (
                    <div className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
                      <Mail className="h-3.5 w-3.5" />
                      {profile.email}
                    </div>
                  )}
                  {profile.upi_id && (
                    <div className="flex items-center gap-2 font-mono text-xs text-neutral-600 dark:text-neutral-300">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      UPI: {profile.upi_id}
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Link href="/profile" className="flex-1">
                    <Button variant="outline" className="w-full">
                      My Profile
                    </Button>
                  </Link>
                  <Link href="/trips" className="flex-1">
                    <Button className="w-full">
                      My Trips
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button variant="ghost" onClick={handleSignOut} title="Sign Out">
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <AuthGatePanel nextPath="/trips" />
          )}
        </main>
      </div>
    </div>
  );
}
