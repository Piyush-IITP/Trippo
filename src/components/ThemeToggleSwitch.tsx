'use client';

import * as React from 'react';
import type { ThemePref } from '@/lib/types';
import { cn } from '@/lib/utils';

interface ThemeToggleSwitchProps {
  theme: ThemePref;
  onToggle: () => void;
  className?: string;
}

/**
 * Tactile sculpted glass capsule theme toggle inspired by the uploaded reference video:
 * - Light mode: brushed metallic platinum pill with top-left & bottom-right edge light blooms
 *   and an engraved dark crescent moon across a subtle diagonal glass sheen.
 * - Dark mode: recessed matte obsidian capsule whose centered crescent moon ignites with cool
 *   icy-cyan luminescence.
 */
export function ThemeToggleSwitch({
  theme,
  onToggle,
  className,
}: ThemeToggleSwitchProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={!isDark}
      aria-label={isDark ? 'Switch to Light theme' : 'Switch to Dark theme'}
      title={isDark ? 'Dark mode · Tap for Light' : 'Light mode · Tap for Dark'}
      onClick={onToggle}
      className={cn(
        'group relative inline-flex h-8 w-[54px] shrink-0 items-center justify-center rounded-full p-[2px] transition-all duration-500 ease-out cursor-pointer select-none active:scale-[0.92] sm:h-[34px] sm:w-[58px]',
        isDark
          ? 'bg-[#090c12] shadow-[inset_0_2px_6px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.08)]'
          : 'bg-[#1a2230] shadow-[0_0_14px_rgba(207,250,254,0.22),0_0_0_1px_rgba(255,255,255,0.25)]',
        className
      )}
    >
      {/* Top-left & bottom-right edge bloom highlights visible in Light state */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -top-[2px] left-[7px] h-[5px] w-5 rounded-full bg-cyan-100/95 blur-[3px] transition-opacity duration-500',
          isDark ? 'opacity-0' : 'opacity-100'
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -bottom-[2px] right-[7px] h-[5px] w-5 rounded-full bg-cyan-100/95 blur-[3px] transition-opacity duration-500',
          isDark ? 'opacity-0' : 'opacity-100'
        )}
      />

      {/* Inner beveled capsule body */}
      <span
        aria-hidden="true"
        className={cn(
          'relative flex h-full w-full items-center justify-center overflow-hidden rounded-full transition-all duration-500 ease-out',
          isDark
            ? 'bg-gradient-to-br from-[#1e232c] via-[#13171f] to-[#0a0d12] shadow-[inset_0_1px_1px_rgba(255,255,255,0.12),inset_0_-2px_5px_rgba(0,0,0,0.9)] ring-1 ring-white/10'
            : 'bg-gradient-to-br from-[#e2e7ef] via-[#b7c0ce] to-[#7c8798] shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.85),inset_0_-2px_4px_rgba(15,23,42,0.55),0_2px_8px_rgba(0,0,0,0.45)] ring-1 ring-white/60'
        )}
      >
        {/* Subtle diagonal glass reflection slice matching reference clip */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-y-0 right-0 w-[44%] skew-x-[-24deg] translate-x-2 transition-opacity duration-500',
            isDark
              ? 'bg-gradient-to-b from-white/[0.06] to-transparent opacity-75'
              : 'bg-gradient-to-b from-white/40 to-white/5 opacity-90'
          )}
        />

        {/* Centered Crescent Moon (engraved metallic in Light, icy-cyan glowing in Dark) */}
        <svg
          viewBox="0 0 24 24"
          className={cn(
            'relative z-10 h-4 w-4 transition-all duration-500 ease-out sm:h-[17px] sm:w-[17px]',
            isDark
              ? 'scale-105 drop-shadow-[0_0_8px_rgba(165,243,252,0.95)]'
              : 'scale-95 drop-shadow-[0_1px_1px_rgba(255,255,255,0.45)]'
          )}
        >
          <path
            d="M16.6 15.2A6.6 6.6 0 0 1 9.5 8.1c0-.9.18-1.76.5-2.54a7.1 7.1 0 1 0 9.14 9.14c-.78.32-1.64.5-2.54.5Z"
            fill={isDark ? '#e6fbff' : '#313742'}
            stroke={isDark ? '#67e8f9' : '#181c23'}
            strokeWidth={isDark ? '0.9' : '1.15'}
          />
        </svg>
      </span>
    </button>
  );
}
