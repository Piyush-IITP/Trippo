'use client';

import Image from 'next/image';
import * as React from 'react';
import { Footer } from './Footer';
import { JourneyBackground } from './JourneyBackground';
import { Navbar } from './Navbar';

interface ScenicShellProps {
  children: React.ReactNode;
  navbarRightSlot?: React.ReactNode;
  showFooter?: boolean;
  className?: string;
}

/**
 * Shared Trippo scenic backdrop with slow Ken Burns dusk roadtrip photo,
 * ambient twilight shades, aerial 3D coach loop, frosted Navbar, and optional Footer.
 */
export function ScenicShell({
  children,
  navbarRightSlot,
  showFooter = false,
  className = '',
}: ScenicShellProps) {
  return (
    <div
      className={`relative min-h-screen overflow-x-clip bg-neutral-950 text-white ${className}`}
    >
      {/* Full-Page Animated Scenic Background + Aerial 3D Bus Route */}
      <div className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <Image
          src="/images/hero-roadtrip.webp"
          alt=""
          aria-hidden="true"
          fill
          priority
          sizes="100vw"
          className="animate-ken-burns object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/72 via-neutral-950/58 to-neutral-950/92 transition-colors duration-300 dark:from-black/82 dark:via-neutral-950/72 dark:to-black/96" />
        <div className="animate-ambient-drift absolute -right-24 top-1/4 h-[28rem] w-[28rem] rounded-full bg-amber-500/12 blur-3xl" />
        <div className="animate-ambient-drift absolute -left-24 bottom-1/4 h-[26rem] w-[26rem] rounded-full bg-sky-500/10 blur-3xl" />
        <JourneyBackground />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar variant="overlay" rightSlot={navbarRightSlot} />
        <div className="flex flex-1 flex-col">{children}</div>
        {showFooter && <Footer />}
      </div>
    </div>
  );
}
