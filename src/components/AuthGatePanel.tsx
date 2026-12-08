'use client';

import { ArrowRight, Info, Phone, ShieldCheck, User } from 'lucide-react';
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
import { BrandLogo } from './BrandLogo';
import { Button } from './ui/button';
import { Input } from './ui/input';

interface AuthGatePanelProps {
  nextPath?: string;
  onSuccess?: (profile: AppProfile) => void;
  showDemoShortcut?: boolean;
  variant?: 'default' | 'overlay';
}

export function AuthGatePanel({
  nextPath = '/',
  onSuccess,
  showDemoShortcut = true,
  variant = 'default',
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
    const cleanedName = name.trim();
    const cleanedMobile = mobileNo.replace(/\D/g, '');
    const cleanedUpi = upiId.trim();

    if (!cleanedName) {
      toast.error('Please enter your name');
      return;
    }
    if (/[^A-Za-z0-9 ]/.test(cleanedName)) {
      toast.error('Name cannot contain special characters');
      return;
    }
    if (!/^\d{10}$/.test(cleanedMobile)) {
      toast.error('Mobile number must be exactly 10 digits');
      return;
    }
    if (cleanedUpi && !/^[^\s@]+@[^\s@]+$/.test(cleanedUpi)) {
      toast.error('UPI ID must contain @ (e.g., aman@okaxis)');
      return;
    }

    setSubmitting(true);
    try {
      const profile = await signInWithMobile({
        displayName: cleanedName,
        mobileNo: cleanedMobile,
        upiId: cleanedUpi,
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

  const isOverlay = variant === 'overlay';

  const labelClass = isOverlay
    ? 'mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/70'
    : 'mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300';

  const inputClass = isOverlay
    ? 'h-10 rounded-lg border-white/20 bg-white/[0.06] text-white placeholder:text-white/40 focus-visible:border-emerald-400/80 focus-visible:bg-white/[0.1] focus-visible:ring-0'
    : 'h-10 rounded-lg';

  const content = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 border-b pb-3 border-current/10">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em]">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span
            className={
              isOverlay
                ? 'text-white/75'
                : 'text-neutral-600 dark:text-neutral-300'
            }
          >
            Instant Sign In
          </span>
        </div>

        <span
          className={`font-mono text-[10px] uppercase tracking-widest ${
            isOverlay
              ? 'text-emerald-300/90'
              : 'text-emerald-700 dark:text-emerald-400'
          }`}
        >
          {supabaseReady ? 'Cloud DB' : 'Local Sync'}
        </span>
      </div>

      {/* Mobile Form (No OTP) */}
      <form onSubmit={handleMobileSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="auth-display-name" className={labelClass}>
            <User className="h-3.5 w-3.5" />
            Your Name *
          </label>
          <Input
            id="auth-display-name"
            required
            placeholder="e.g., Aman Sharma"
            pattern="[A-Za-z0-9 ]+"
            title="Letters, numbers, and spaces only — no special characters"
            value={name}
            onChange={(e) =>
              setName(e.target.value.replace(/[^A-Za-z0-9 ]/g, ''))
            }
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="auth-mobile-number" className={labelClass}>
              <Phone className="h-3.5 w-3.5" />
              Mobile Number *
            </label>
            <Input
              id="auth-mobile-number"
              required
              type="tel"
              inputMode="numeric"
              maxLength={10}
              minLength={10}
              pattern="[0-9]{10}"
              title="Enter a valid 10-digit mobile number"
              placeholder="9876543210"
              value={mobileNo}
              onChange={(e) =>
                setMobileNo(e.target.value.replace(/\D/g, '').slice(0, 10))
              }
              className={`font-mono ${inputClass}`}
            />
          </div>

          <div>
            <label htmlFor="auth-upi-id" className={labelClass}>
              UPI ID (Optional)
            </label>
            <Input
              id="auth-upi-id"
              placeholder="aman@okaxis"
              pattern="[^\s@]+@[^\s@]+"
              title="UPI ID must contain @ (e.g., aman@okaxis)"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value.replace(/\s/g, ''))}
              className={`font-mono ${inputClass}`}
            />
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={submitting}
          className={
            isOverlay
              ? 'h-11 w-full rounded-full bg-white font-bold text-neutral-950 shadow-[0_12px_32px_rgba(0,0,0,0.4)] hover:bg-neutral-100'
              : 'h-11 w-full rounded-full font-bold'
          }
        >
          {submitting ? 'Signing in...' : 'Continue with Mobile'}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      {/* Clean Translucent Hairline Divider */}
      <div className="flex items-center gap-3 py-1">
        <span
          className={`h-px flex-1 ${
            isOverlay ? 'bg-white/15' : 'bg-neutral-200 dark:bg-neutral-800'
          }`}
        />
        <span
          className={`font-mono text-[10px] uppercase tracking-[0.2em] ${
            isOverlay ? 'text-white/45' : 'text-neutral-400'
          }`}
        >
          or
        </span>
        <span
          className={`h-px flex-1 ${
            isOverlay ? 'bg-white/15' : 'bg-neutral-200 dark:bg-neutral-800'
          }`}
        />
      </div>

      {/* Gmail Sign-In Below Mobile */}
      <div className="space-y-3">
        <Button
          type="button"
          size="lg"
          variant="outline"
          onClick={handleGmailClick}
          disabled={submitting}
          className={
            isOverlay
              ? 'h-11 w-full rounded-full border-white/25 bg-white/[0.06] font-semibold text-white backdrop-blur-md hover:border-white/45 hover:bg-white/[0.14]'
              : 'h-11 w-full rounded-full border-neutral-300 bg-white font-bold text-neutral-950 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:bg-neutral-800'
          }
        >
          <GoogleIcon />
          <span>Continue with Gmail</span>
        </Button>

        {!supabaseReady && showLocalGmail && (
          <div
            className={`space-y-3 border-l-2 pl-3.5 py-1 ${
              isOverlay
                ? 'border-emerald-400/75 text-white/80'
                : 'border-teal-600 text-neutral-600 dark:text-neutral-300'
            }`}
          >
            <div className="flex items-start gap-2 text-[11px]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Local Sandbox active. Enter any Gmail address to preview Gmail
                sign-in locally:
              </span>
            </div>
            <form onSubmit={handleLocalGmailSubmit} className="space-y-2.5">
              <Input
                type="email"
                required
                placeholder="you@gmail.com"
                value={localGmail}
                onChange={(e) => setLocalGmail(e.target.value)}
                className={inputClass}
              />
              <Input
                placeholder="Display Name (Optional)"
                value={localGmailName}
                onChange={(e) => setLocalGmailName(e.target.value)}
                className={inputClass}
              />
              <Button
                type="submit"
                size="sm"
                className={
                  isOverlay
                    ? 'w-full rounded-full bg-white text-neutral-950 hover:bg-neutral-100'
                    : 'w-full rounded-full'
                }
              >
                Sign In Locally
              </Button>
            </form>
          </div>
        )}

        <div
          className={`flex items-start gap-2 pt-1 text-[11px] leading-relaxed ${
            isOverlay
              ? 'text-white/55'
              : 'text-neutral-500 dark:text-neutral-400'
          }`}
        >
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span>
            No OTP delay. Your saved route stops, UPI details, and trips stay
            synced across sessions.
          </span>
        </div>
      </div>

      {showDemoShortcut && (
        <div
          className={`border-t pt-3 text-center ${
            isOverlay
              ? 'border-white/15'
              : 'border-neutral-200 dark:border-neutral-800'
          }`}
        >
          <button
            type="button"
            onClick={handleDemoShortcut}
            disabled={launchingDemo}
            className={`group relative inline-flex items-center gap-1.5 py-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
              isOverlay
                ? 'text-white/85 hover:text-white'
                : 'text-neutral-800 hover:text-neutral-950 dark:text-neutral-200 dark:hover:text-white'
            }`}
          >
            <BrandLogo className="h-4 w-4" />
            <span>
              {launchingDemo
                ? 'Loading Rajasthan Demo...'
                : 'Just exploring? Launch Rajasthan Demo'}
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 left-0 h-px bg-current opacity-30"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 left-0 h-px origin-left scale-x-0 bg-current transition-transform duration-300 ease-out group-hover:scale-x-100"
            />
          </button>
        </div>
      )}
    </div>
  );

  if (isOverlay) {
    return <div className="animate-fade-up w-full">{content}</div>;
  }

  return (
    <div className="animate-fade-up relative w-full overflow-hidden border-y border-neutral-200 bg-white/95 px-5 py-7 text-neutral-950 shadow-xl backdrop-blur-2xl sm:px-7 dark:border-neutral-800 dark:bg-neutral-950/90 dark:text-white">
      <div className="mb-4">
        <h2 className="text-xl font-extrabold tracking-tight">
          Sign in to Trippo
        </h2>
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          Enter your name and mobile number (no OTP) or continue with Gmail.
        </p>
      </div>
      {content}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg
      className="h-4.5 w-4.5 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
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
        d="M12 21.7c2.6 0 4.8-.9 6.4-2.4l-3-2.3c-.8.6-1.9 1-3.4 1-2.5 0-4.6-1.7-5.4-4l-3.2 2.5C5 19.7 8.3 21.7 12 21.7z"
      />
      <path
        fill="#4285F4"
        d="M21.3 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4c-.3 1.3-1 2.4-2 3.1l3 2.3c1.8-1.6 2.9-4.1 2.9-7.3z"
      />
    </svg>
  );
}
