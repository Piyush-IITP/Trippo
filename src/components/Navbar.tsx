'use client';

import {
  Compass,
  Moon,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';
import { applyTheme, getSavedTheme, subscribeTheme } from '@/lib/theme';
import {
  getActiveProfile,
  getStorageMode,
  refreshActiveProfile,
  subscribeAuth,
  updateUserProfile,
} from '@/lib/trip-store';
import type { AppProfile, ThemePref } from '@/lib/types';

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
  const [theme, setTheme] = React.useState<ThemePref>('light');

  React.useEffect(() => {
    setMode(getStorageMode());
    setProfile(getActiveProfile());
    setTheme(getSavedTheme());
    void refreshActiveProfile().then((p) => setProfile(p));

    const unsubAuth = subscribeAuth(() => {
      setProfile(getActiveProfile());
    });
    const unsubTheme = subscribeTheme((next) => setTheme(next));
    return () => {
      unsubAuth();
      unsubTheme();
    };
  }, []);

  async function handleToggleTheme() {
    const next: ThemePref = theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    setTheme(next);
    if (profile) {
      try {
        await updateUserProfile({ theme_pref: next });
      } catch {
        // Theme already applied visually
      }
    }
  }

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
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full ${
                  isOverlay
                    ? 'bg-white text-neutral-950'
                    : 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                }`}
              >
                <Compass className="h-4 w-4" />
              </span>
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

          <nav className="flex items-center gap-2.5 sm:gap-5 shrink-0">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Switch to Light theme'
                  : 'Switch to Dark theme'
              }
              title={
                theme === 'dark'
                  ? 'Switch to Light theme'
                  : 'Switch to Dark theme'
              }
              className={`inline-flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border transition-all active:scale-90 cursor-pointer ${
                isOverlay
                  ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800'
              }`}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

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

            {rightSlot}

            {profile ? (
              <Link
                href="/profile"
                className={`inline-flex h-8 sm:h-9 max-w-[118px] sm:max-w-[180px] items-center gap-1.5 rounded-full border px-2.5 sm:px-3 text-xs font-semibold transition-all active:scale-95 ${
                  isOverlay
                    ? 'border-white/30 bg-white text-neutral-950 hover:bg-neutral-100'
                    : 'border-neutral-900/15 bg-neutral-950 text-white hover:bg-neutral-800 dark:border-white/20 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200'
                }`}
                title="Open Profile"
              >
                {profile.avatar_data ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.avatar_data}
                    alt={profile.display_name}
                    className="h-4.5 w-4.5 sm:h-5 sm:w-5 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                )}
                <span className="truncate">{profile.display_name}</span>
              </Link>
            ) : (
              <Link href="/auth" className={`inline-flex ${navLinkClass}`}>
                <NavUnderlinedContent label="Sign In" />
              </Link>
            )}
          </nav>
        </div>
      </header>
    </div>
  );
}
