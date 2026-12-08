'use client';

import { usePathname } from 'next/navigation';
import * as React from 'react';
import { BrandLogo } from './BrandLogo';

const BRAND_LETTERS = ['T', 'r', 'i', 'p', 'p', 'o'];

export function RouteTransitionOverlay() {
  const pathname = usePathname();
  const previousPathRef = React.useRef<string | null>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const [visible, setVisible] = React.useState(false);
  const [fadingOut, setFadingOut] = React.useState(false);
  const [runKey, setRunKey] = React.useState(0);

  const triggerTransition = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);

    setRunKey((k) => k + 1);
    setFadingOut(false);
    setVisible(true);

    // 1.0s total duration: letter-by-letter write finishes by ~760ms, fades out cleanly by 1000ms
    fadeTimerRef.current = setTimeout(() => {
      setFadingOut(true);
    }, 780);

    timerRef.current = setTimeout(() => {
      setVisible(false);
      setFadingOut(false);
    }, 1020);
  }, []);

  // Trigger on initial landing-page visit (once per tab session) and on route changes
  React.useEffect(() => {
    if (previousPathRef.current === null) {
      previousPathRef.current = pathname;
      if (pathname === '/') {
        try {
          const seenKey = 'trippo_landing_intro_v1';
          if (!window.sessionStorage.getItem(seenKey)) {
            window.sessionStorage.setItem(seenKey, '1');
            triggerTransition();
          }
        } catch {
          triggerTransition();
        }
      }
      return;
    }
    if (previousPathRef.current !== pathname) {
      previousPathRef.current = pathname;
      triggerTransition();
    }
  }, [pathname, triggerTransition]);

  // Also start immediately on internal anchor clicks so transition feels instant
  React.useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || !href.startsWith('/') || href.startsWith('//')) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;

      const nextPath = href.split('?')[0].split('#')[0];
      if (nextPath && nextPath !== pathname) {
        triggerTransition();
      }
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [pathname, triggerTransition]);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Loading page"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-neutral-950/88 backdrop-blur-2xl transition-opacity duration-250 ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <BrandLogo
        key={`logo-${runKey}`}
        className="mb-3 h-14 w-14 sm:h-16 sm:w-16 animate-modal-pop"
      />
      <div
        key={runKey}
        className="flex items-baseline gap-0.5 text-5xl font-extrabold tracking-tighter text-white sm:text-7xl"
      >
        {BRAND_LETTERS.map((char, idx) => (
          <span
            key={idx}
            className="animate-letter-reveal inline-block"
            style={{ animationDelay: `${idx * 95}ms` }}
          >
            {char}
          </span>
        ))}
      </div>

      <div
        key={`bar-${runKey}`}
        className="mt-4 h-0.5 w-36 overflow-hidden rounded-full bg-white/15"
      >
        <div className="animate-loader-bar h-full bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.7)]" />
      </div>
    </div>
  );
}
