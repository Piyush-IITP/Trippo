'use client';

import {
  ArrowRight,
  Compass,
  Info,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  seedDemoTrip,
  signInWithGmailOAuth,
  signInWithLocalGmailPreview,
  signInWithMobile,
} from '@/lib/trip-store';
import type { AppProfile } from '@/lib/types';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from './ui/card';
import { Input } from './ui/input';

interface AuthGatePanelProps {
  nextPath?: string;
  onSuccess?: (profile: AppProfile) => void;
  showDemoShortcut?: boolean;
}

export function AuthGatePanel({
  nextPath = '/',
  onSuccess,
  showDemoShortcut = true,
}: AuthGatePanelProps) {
  const router = useRouter();
  const [supabaseReady, setSupabaseReady] = React.useState(false);

  // Mobile form (no OTP)
  const [name, setName] = React.useState('');
  const [mobileNo, setMobileNo] = React.useState('');
  const [upiId, setUpiId] = React.useState('');

  // Optional local Gmail preview drawer when Supabase isn't configured
  const [showLocalGmail, setShowLocalGmail] = React.useState(false);
  const [localGmail, setLocalGmail] = React.useState('');
  const [localGmailName, setLocalGmailName] = React.useState('');

  const [submitting, setSubmitting] = React.useState(false);
  const [launchingDemo, setLaunchingDemo] = React.useState(false);

  React.useEffect(() => {
    setSupabaseReady(isSupabaseConfigured());
  }, []);

  async function handleMobileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const profile = await signInWithMobile({
        displayName: name,
        mobileNo,
        upiId,
      });
      toast.success(`Signed in as ${profile.display_name}!`);
      if (onSuccess) {
        onSuccess(profile);
      } else {
        router.push(nextPath);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGmailClick() {
    if (!supabaseReady) {
      setShowLocalGmail((prev) => !prev);
      return;
    }
    setSubmitting(true);
    try {
      await signInWithGmailOAuth(nextPath);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to start Gmail Sign-In'
      );
      setSubmitting(false);
    }
  }

  function handleLocalGmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const profile = signInWithLocalGmailPreview({
        displayName: localGmailName,
        email: localGmail,
        upiId,
      });
      toast.success(`Signed in with ${profile.email} (Local Sandbox)`);
      if (onSuccess) {
        onSuccess(profile);
      } else {
        router.push(nextPath);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid Gmail address');
    }
  }

  async function handleDemoShortcut() {
    setLaunchingDemo(true);
    try {
      const res = await seedDemoTrip(false);
      toast.success('Rajasthan Demo Trip loaded!');
      router.push(`/trips/${res.tripId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to launch demo');
    } finally {
      setLaunchingDemo(false);
    }
  }

  return (
    <Card className="animate-fade-up w-full rounded-3xl border-white/25 bg-white/92 text-neutral-950 shadow-[0_24px_64px_rgba(0,0,0,0.45)] backdrop-blur-2xl dark:border-white/15 dark:bg-neutral-950/85 dark:text-white">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-2xl font-extrabold tracking-tight">
            Sign in to Trippo
          </CardTitle>
          <Badge variant={supabaseReady ? 'success' : 'secondary'}>
            {supabaseReady ? 'Cloud DB' : 'Local Sync'}
          </Badge>
        </div>
        <CardDescription>
          Enter your name &amp; mobile number (no OTP) or continue with Gmail.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Primary: Name & Mobile Number (No OTP) */}
        <form onSubmit={handleMobileSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              <User className="h-3.5 w-3.5" />
              Your Name *
            </label>
            <Input
              required
              placeholder="e.g., Aman Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              <Phone className="h-3.5 w-3.5" />
              Mobile Number (No OTP) *
            </label>
            <Input
              required
              type="tel"
              inputMode="tel"
              placeholder="e.g., 9876543210"
              value={mobileNo}
              onChange={(e) => setMobileNo(e.target.value)}
              className="font-mono"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              UPI ID (Optional, for receiving settlements)
            </label>
            <Input
              placeholder="e.g., aman@okaxis"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="font-mono"
            />
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={submitting}
          >
            {submitting ? 'Signing in...' : 'Continue with Mobile'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        {/* Clean Divider */}
        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-neutral-200 dark:border-neutral-800" />
          </div>
          <div className="relative flex justify-center text-xs uppercase tracking-wider">
            <span className="bg-white/95 px-3 font-semibold text-neutral-400 dark:bg-neutral-950/90">
              or
            </span>
          </div>
        </div>

        {/* Below Mobile: Continue with Gmail (Google logo) */}
        <div className="space-y-3">
          <Button
            type="button"
            size="lg"
            variant="outline"
            onClick={handleGmailClick}
            disabled={submitting}
            className="w-full border-neutral-300 bg-white font-bold text-neutral-950 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:bg-neutral-800"
          >
            <GoogleIcon />
            <span>Continue with Gmail</span>
          </Button>

          {!supabaseReady && showLocalGmail && (
            <div className="space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-3.5 dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex items-start gap-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Local Sandbox Mode active. Enter a Gmail address below to
                  preview Gmail login locally:
                </span>
              </div>
              <form onSubmit={handleLocalGmailSubmit} className="space-y-2.5">
                <Input
                  type="email"
                  required
                  placeholder="you@gmail.com"
                  value={localGmail}
                  onChange={(e) => setLocalGmail(e.target.value)}
                />
                <Input
                  placeholder="Display Name (Optional)"
                  value={localGmailName}
                  onChange={(e) => setLocalGmailName(e.target.value)}
                />
                <Button type="submit" size="sm" className="w-full">
                  Sign In Locally
                </Button>
              </form>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-xl bg-neutral-100/80 p-2.5 text-[11px] text-neutral-500 dark:bg-neutral-900/80 dark:text-neutral-400">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Your profile, saved UPI/bank details, and trips stay synced in the
              database across sessions.
            </span>
          </div>
        </div>

        {showDemoShortcut && (
          <div className="border-t border-neutral-200/80 pt-3.5 text-center dark:border-neutral-800">
            <button
              type="button"
              onClick={handleDemoShortcut}
              disabled={launchingDemo}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-800 hover:underline dark:text-neutral-200 cursor-pointer disabled:opacity-50"
            >
              <Compass className="h-3.5 w-3.5" />
              {launchingDemo
                ? 'Loading Rajasthan Demo...'
                : 'Just evaluating? Launch Interactive Rajasthan Demo →'}
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.4 7.5l3.2 2.3C7.5 7.9 9.6 6.5 12 6.5c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.3 12 2.3 8.1 2.3 4.8 4.5 3.4 7.5z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.7c2.5 0 4.7-.8 6.2-2.3l-2.9-2.4c-.8.6-1.9 1-3.3 1-2.5 0-4.6-1.7-5.4-4l-3.2 2.5C4.8 19.5 8.1 21.7 12 21.7z"
      />
      <path
        fill="#4285F4"
        d="M21.3 12.2c0-.6-.1-1.2-.2-1.8H12v3.9h5.4c-.3 1.3-1.1 2.4-2.1 3.1l2.9 2.4c1.7-1.6 3.1-4 3.1-7.6z"
      />
    </svg>
  );
}
