'use client';

import { Info, ShieldCheck } from 'lucide-react';
import * as React from 'react';
import { BrandLogo } from './BrandLogo';
import { Button } from './ui/button';
import { Input } from './ui/input';

interface AuthGmailSectionProps {
  isOverlay: boolean;
  supabaseReady: boolean;
  showLocalGmail: boolean;
  localGmail: string;
  setLocalGmail: (v: string) => void;
  localGmailName: string;
  setLocalGmailName: (v: string) => void;
  submitting: boolean;
  inputClass: string;
  onGmailClick: () => void;
  onLocalGmailSubmit: (e: React.FormEvent) => void;
  showDemoShortcut: boolean;
  launchingDemo: boolean;
  onDemoShortcut: () => void;
}

export function AuthGmailSection({
  isOverlay,
  supabaseReady,
  showLocalGmail,
  localGmail,
  setLocalGmail,
  localGmailName,
  setLocalGmailName,
  submitting,
  inputClass,
  onGmailClick,
  onLocalGmailSubmit,
  showDemoShortcut,
  launchingDemo,
  onDemoShortcut,
}: AuthGmailSectionProps) {
  return (
    <>
      <div className="space-y-3">
        <Button
          type="button"
          size="lg"
          variant="outline"
          onClick={onGmailClick}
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
            <form onSubmit={onLocalGmailSubmit} className="space-y-2.5">
              <Input
                type="email"
                aria-label="Local sandbox Gmail address"
                required
                placeholder="you@gmail.com"
                value={localGmail}
                onChange={(e) => setLocalGmail(e.target.value)}
                className={inputClass}
              />
              <Input
                aria-label="Display name"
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
            onClick={onDemoShortcut}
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
    </>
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
