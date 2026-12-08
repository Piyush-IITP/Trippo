'use client';

import { Wifi, WifiOff } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { getDefaultAvatarForName } from '@/lib/avatars';
import {
  getActiveProfile,
  getStorageMode,
  refreshActiveProfile,
  subscribeAuth,
} from '@/lib/trip-store';
import type { AppProfile } from '@/lib/types';

function NavUnderlinedContent({ label }: { label: string }) {
  return (
    <>
      <span>{label}</span>
      {/* Persistent subtle underline visible at all times */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 left-0 h-[1.5px] rounded-full bg-current opacity-30"
      />
      {/* Left-to-right animated sweep underline on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 left-0 h-[1.5px] origin-left scale-x-0 rounded-full bg-current transition-transform duration-300 ease-out group-hover:scale-x-100"
      />
    </>
  );
}

export function Navbar({
  rightSlot,
  variant = 'default',
}: {
  rightSlot?: React.ReactNode;
  variant?: 'default' | 'overlay';
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [mode, setMode] = React.useState<'supabase' | 'local'>('local');
  const [profile, setProfile] = React.useState<AppProfile | null>(null);

  React.useEffect(() => {
    setMode(getStorageMode());
    setProfile(getActiveProfile());
    void refreshActiveProfile().then((p) => setProfile(p));

    const unsubAuth = subscribeAuth(() => {
      setProfile(getActiveProfile());
    });
    return () => {
      unsubAuth();
    };
  }, []);

  function handleOpenTerms() {
    const hasFooterOnPage =
      pathname === '/' ||
      pathname === '/auth' ||
      pathname === '/trips' ||
      pathname === '/profile' ||
      pathname.startsWith('/join');

    if (hasFooterOnPage) {
      window.dispatchEvent(
        new CustomEvent('trippo-open-legal', { detail: 'terms' })
      );
      return;
    }
    router.push('/#terms');
  }

  const isOverlay = variant === 'overlay';

  const navLinkClass = `group relative items-center px-0.5 py-1 text-xs font-semibold tracking-wide transition-colors duration-200 active:scale-95 cursor-pointer sm:text-sm ${
    isOverlay
      ? 'text-white/85 hover:text-white'
      : 'text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white'
  }`;

  return (
    <div className="no-print sticky top-3 z-40 mt-3 px-3 sm:px-6">
      <header
        className={`mx-auto max-w-6xl rounded-2xl border backdrop-blur-2xl transition-all ${
          isOverlay
            ? 'border-white/15 bg-black/25 text-white shadow-[0_12px_36px_rgba(0,0,0,0.28)]'
            : 'border-neutral-200/65 bg-white/65 shadow-[0_10px_30px_rgba(0,0,0,0.06)] dark:border-neutral-800/75 dark:bg-neutral-950/65 dark:shadow-[0_12px_32px_rgba(0,0,0,0.35)]'
        }`}
      >
        <div className="flex h-14 items-center justify-between gap-2 px-3.5 sm:px-5">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className={`flex shrink-0 items-center gap-2.5 font-extrabold tracking-tight transition-transform active:scale-95 ${
                isOverlay ? 'text-white' : 'text-neutral-950 dark:text-white'
              }`}
            >
              <BrandLogo className="h-8 w-8 sm:h-9 sm:w-9" />
              <span className="text-base font-extrabold tracking-tight sm:text-lg">
                Trippo
              </span>
            </Link>

            <span
              className={`hidden items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium lg:inline-flex ${
                isOverlay
                  ? 'border-white/20 bg-white/10 text-white/90'
                  : 'border-neutral-200 bg-neutral-50 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
              }`}
              title={
                mode === 'supabase'
                  ? 'Connected to live Supabase PostgreSQL & Realtime'
                  : 'Running in Local Sandbox Mode with cross-tab sync'
              }
            >
              {mode === 'supabase' ? (
                <>
                  <Wifi className="h-3 w-3 text-emerald-400" />
                  Live Supabase
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3 opacity-70" />
                  Local Sync
                </>
              )}
            </span>
          </div>

          <nav className="flex items-center gap-3 sm:gap-5 shrink-0">
            {profile && (
              <Link href="/trips" className={`inline-flex ${navLinkClass}`}>
                <NavUnderlinedContent label="My Trips" />
              </Link>
            )}

            <Link
              href="/#why-trippo"
              className={`hidden sm:inline-flex ${navLinkClass}`}
            >
              <NavUnderlinedContent label="Features" />
            </Link>

            <button
              type="button"
              onClick={handleOpenTerms}
              className={`hidden sm:inline-flex ${navLinkClass}`}
            >
              <NavUnderlinedContent label="Terms" />
            </button>

            {rightSlot && <div className="hidden sm:flex">{rightSlot}</div>}

            {profile ? (
              <Link
                href="/profile"
                aria-label={`${profile.display_name} profile`}
                title={`${profile.display_name} · Profile & Avatar`}
                className="btn-tactile relative inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-cyan-400/85 bg-[#061824]/85 p-0.5 backdrop-blur-md shadow-[0_0_16px_rgba(34,211,238,0.32),inset_0_0_10px_rgba(34,211,238,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-[0_0_24px_rgba(34,211,238,0.55)] active:scale-95"
              >
                <Image
                  src={
                    profile.avatar_data ||
                    getDefaultAvatarForName(profile.display_name)
                  }
                  alt={profile.display_name}
                  width={40}
                  height={40}
                  unoptimized
                  className="h-full w-full rounded-full object-cover"
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-[#061824] bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.95)]"
                />
              </Link>
            ) : (
              <Link
                href="/auth"
                className="btn-tactile inline-flex h-8 sm:h-9 items-center justify-center rounded-xl border border-cyan-400/85 bg-[#061824]/80 px-3.5 text-[11px] font-bold tracking-[0.14em] uppercase text-white backdrop-blur-md shadow-[0_0_15px_rgba(34,211,238,0.28),inset_0_0_10px_rgba(34,211,238,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300 hover:bg-cyan-400/18 hover:shadow-[0_0_24px_rgba(34,211,238,0.48)] active:scale-95"
              >
                Sign In
              </Link>
            )}
          </nav>
        </div>
      </header>
    </div>
  );
}
