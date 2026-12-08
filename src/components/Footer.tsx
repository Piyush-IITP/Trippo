'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as React from 'react';
import { BrandLogo } from './BrandLogo';
import { Modal } from './ui/dialog';

export function Footer() {
  const pathname = usePathname();
  const isLanding = pathname === '/';
  const [legalModal, setLegalModal] = React.useState<
    'privacy' | 'terms' | null
  >(null);

  React.useEffect(() => {
    function openFromEvent(e: Event) {
      const detail = (e as CustomEvent<'privacy' | 'terms'>).detail;
      if (detail === 'privacy' || detail === 'terms') {
        setLegalModal(detail);
      }
    }

    function syncHash() {
      if (window.location.hash === '#terms') {
        setLegalModal('terms');
      } else if (window.location.hash === '#privacy') {
        setLegalModal('privacy');
      }
    }

    syncHash();
    window.addEventListener('trippo-open-legal', openFromEvent);
    window.addEventListener('hashchange', syncHash);
    return () => {
      window.removeEventListener('trippo-open-legal', openFromEvent);
      window.removeEventListener('hashchange', syncHash);
    };
  }, []);

  return (
    <>
      <footer className="relative z-10 border-t border-white/15 bg-black/55 text-white backdrop-blur-2xl">
        {isLanding ? (
          <div className="mx-auto max-w-6xl px-4 py-10 sm:py-12">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
              {/* Brand & Mission */}
              <div className="space-y-3 md:col-span-5">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2.5 font-extrabold tracking-tight text-white"
                >
                  <BrandLogo className="h-8 w-8" />
                  <span className="text-lg">Trippo</span>
                </Link>
                <p className="text-sm font-semibold text-white/90">
                  Trippo — Plan every stop. Split every rupee.
                </p>
                <p className="max-w-sm text-xs leading-relaxed text-white/65">
                  Collaborative multi-stop itineraries, fair late-joiner &amp;
                  early-leaver expense splitting in exact minor units, and
                  minimal UPI QR settlements.
                </p>
              </div>

              {/* Links */}
              <div className="grid grid-cols-2 gap-6 text-xs md:col-span-7 md:grid-cols-3">
                <div className="space-y-2.5">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-white/50">
                    Explore
                  </div>
                  <ul className="space-y-2 text-white/80">
                    <li>
                      <Link
                        href="/"
                        className="hover:text-white hover:underline"
                      >
                        Home
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/trips"
                        className="hover:text-white hover:underline"
                      >
                        My Trips
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/trips/11111111-1111-4111-8111-111111111111"
                        className="hover:text-white hover:underline"
                      >
                        Rajasthan Demo
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/join/RAJASTHAN6"
                        className="hover:text-white hover:underline"
                      >
                        Join via Code
                      </Link>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-white/50">
                    Account
                  </div>
                  <ul className="space-y-2 text-white/80">
                    <li>
                      <Link
                        href="/auth"
                        className="hover:text-white hover:underline"
                      >
                        Sign In
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/profile"
                        className="hover:text-white hover:underline"
                      >
                        My Profile &amp; UPI
                      </Link>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-white/50">
                    Legal
                  </div>
                  <ul className="space-y-2 text-white/80">
                    <li>
                      <button
                        type="button"
                        onClick={() => setLegalModal('privacy')}
                        className="hover:text-white hover:underline cursor-pointer"
                      >
                        Privacy Policy
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setLegalModal('terms')}
                        className="hover:text-white hover:underline cursor-pointer"
                      >
                        Terms of Use
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/15 pt-6 text-xs text-white/60 sm:flex-row sm:items-center">
              <p>© {new Date().getFullYear()} Trippo. All rights reserved.</p>
              <p className="font-mono text-[11px]">
                Deterministic Minor-Unit Math · Real-Time Collaborative Sync
              </p>
            </div>
          </div>
        ) : (
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 text-xs text-white/60">
            <p>© {new Date().getFullYear()} Trippo. All rights reserved.</p>
          </div>
        )}
      </footer>

      <Modal
        open={legalModal !== null}
        onClose={() => setLegalModal(null)}
        title={
          legalModal === 'privacy'
            ? 'Trippo Privacy Policy'
            : 'Trippo Terms of Use'
        }
      >
        {legalModal === 'privacy' ? (
          <div className="space-y-3 text-xs leading-relaxed text-white/75">
            <p>
              Trippo stores only the trip details, route stops, expenses, and
              profile/UPI payout information you explicitly provide to
              coordinate group travel and settlements.
            </p>
            <p>
              In Local Sandbox Mode, data remains inside your browser&apos;s
              localStorage. When connected to Supabase, data is persisted in
              your project&apos;s PostgreSQL database protected by Row-Level
              Security policies.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-xs leading-relaxed text-white/75">
            <p>
              Trippo provides deterministic minor-unit split calculations and
              debt-simplification plans to help friend groups settle shared trip
              expenses transparently.
            </p>
            <p>
              UPI QR codes and deep links launch your chosen payment app
              directly; Trippo does not hold or intermediate funds.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}
