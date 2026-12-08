'use client';

import { ArrowRight, Calendar, Clock, MapPin, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';
import { ScenicShell } from '@/components/ScenicShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateShort } from '@/lib/format';
import {
  findTripByJoinCode,
  getLocalActorProfile,
  joinTripByCode,
} from '@/lib/trip-store';
import type { Trip } from '@/lib/types';

export default function JoinTripPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = decodeURIComponent(params.code || '').toUpperCase();

  const [trip, setTrip] = React.useState<Trip | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [displayName, setDisplayName] = React.useState('');
  const [mobileNo, setMobileNo] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [upiId, setUpiId] = React.useState('');
  const [customJoinTime, setCustomJoinTime] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    const saved = getLocalActorProfile();
    if (saved.displayName && saved.displayName !== 'Traveller') {
      setDisplayName(saved.displayName);
    }
    if (saved.mobileNo) setMobileNo(saved.mobileNo);
    if (saved.email) setEmail(saved.email);
    if (saved.upiId) setUpiId(saved.upiId);

    void findTripByJoinCode(code)
      .then((t) => setTrip(t))
      .finally(() => setLoading(false));
  }, [code]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error('Please enter your name so friends know who joined');
      return;
    }

    setSubmitting(true);
    try {
      const joinedAt = customJoinTime
        ? new Date(customJoinTime).toISOString()
        : new Date().toISOString();

      const res = await joinTripByCode({
        joinCode: code,
        displayName,
        mobileNo,
        email,
        upiId,
        joinedAt,
      });

      toast.success(
        res.alreadyMember
          ? `Welcome back to ${trip?.name}!`
          : `Joined ${trip?.name}! Your join time was recorded.`
      );
      router.push(`/trips/${res.tripId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to join trip');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScenicShell showFooter>
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-10">
        {loading ? (
          <Skeleton className="h-80 w-full" />
        ) : !trip ? (
          <Card>
            <CardHeader>
              <CardTitle>Trip Not Found</CardTitle>
              <CardDescription>
                We couldn&apos;t find a trip with invite code{' '}
                <span className="font-mono font-bold text-white">{code}</span>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-white/60">
                If someone shared a local sandbox trip from another device, note
                that cross-device invites require Supabase configuration. Try{' '}
                <code className="font-mono font-semibold text-emerald-300">
                  RAJASTHAN6
                </code>{' '}
                for the built-in interactive demo!
              </p>
              <div className="flex gap-2">
                <Link href="/join/RAJASTHAN6" className="flex-1">
                  <Button variant="accent" className="w-full">
                    Try RAJASTHAN6
                  </Button>
                </Link>
                <Link href="/" className="flex-1">
                  <Button variant="outline" className="w-full">
                    Back Home
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="relative overflow-hidden border-y border-white/15 bg-black/45 p-6 text-white backdrop-blur-2xl sm:p-8">
            <div
              aria-hidden="true"
              className="rotating-border-light pointer-events-none absolute inset-0"
            />
            <div className="relative z-10 space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="default" className="font-mono">
                    {trip.join_code}
                  </Badge>
                  <Badge
                    variant={trip.status === 'closed' ? 'secondary' : 'success'}
                  >
                    {trip.status}
                  </Badge>
                </div>
                <h1 className="mt-3 text-xl font-extrabold text-white">
                  {trip.name}
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-white/70">
                  <span className="inline-flex items-center gap-1 font-medium text-white/85">
                    <MapPin className="h-3.5 w-3.5 text-emerald-300" />
                    {trip.origin} → {trip.destination}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-white/50" />
                    {formatDateShort(trip.start_date)} –{' '}
                    {formatDateShort(trip.end_date)}
                  </span>
                </div>
              </div>

              <form onSubmit={handleJoin} className="space-y-4">
                <div>
                  <label
                    htmlFor="join-display-name"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/70"
                  >
                    Your Name *
                  </label>
                  <Input
                    id="join-display-name"
                    required
                    placeholder="e.g., Neha Kapoor"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="join-upi-id"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/70"
                  >
                    UPI ID (Optional, for getting paid back)
                  </label>
                  <Input
                    id="join-upi-id"
                    placeholder="e.g., neha@oksbi"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="join-email"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-white/70"
                  >
                    Email (Optional)
                  </label>
                  <Input
                    id="join-email"
                    type="email"
                    placeholder="neha@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="border-l-2 border-emerald-400/75 pl-3.5 py-1">
                  <label
                    htmlFor="join-timestamp"
                    className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/75"
                  >
                    <Clock className="h-3.5 w-3.5 text-emerald-300" />
                    Join Timestamp (Defaults to Now)
                  </label>
                  <Input
                    id="join-timestamp"
                    type="datetime-local"
                    value={customJoinTime}
                    onChange={(e) => setCustomJoinTime(e.target.value)}
                  />
                  <p className="mt-1.5 text-[11px] text-white/55">
                    Trippo automatically excludes you from expenses dated before
                    your join time.
                  </p>
                </div>

                <Button type="submit" className="w-full" disabled={submitting}>
                  <UserPlus className="h-4 w-4" />
                  {submitting ? 'Joining...' : 'Join This Trip'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>
        )}
      </main>
    </ScenicShell>
  );
}
