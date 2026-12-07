'use client';

import { ArrowRight } from 'lucide-react';
import * as React from 'react';

interface ScenarioItem {
  id: string;
  label: string;
  solution: string;
  visualSteps: string[];
  metric: string;
}

const SCENARIOS: ScenarioItem[] = [
  {
    id: 'route',
    label: '01 Route Changes',
    solution:
      'Add or reorder stops mid-trip and switch between cab, train, flight, or bus on any leg.',
    visualSteps: ['New Stop Added', 'Timeline Synced'],
    metric: 'CAB · TRAIN · FLIGHT',
  },
  {
    id: 'stays',
    label: '02 Partial Stays',
    solution:
      'Friends who join halfway or head home early only split expenses from the days they were on the trip.',
    visualSteps: ['Joined Late / Left Early', 'Only Shared Days Split'],
    metric: 'FAIR BY DESIGN',
  },
  {
    id: 'settle',
    label: '03 Easy Settle-Up',
    solution:
      'Cancels overlapping IOUs across the group down to the fewest direct UPI payments needed.',
    visualSteps: ['Overlapping Bills', 'Minimal UPI Payouts'],
    metric: 'EXACT RUPEE MATH',
  },
];

const CAPABILITIES = [
  {
    num: '01',
    title: 'Interactive Route Map',
    desc: 'Plan cab, train, flight, bus & walk legs.',
  },
  {
    num: '02',
    title: 'Live Trip Editing',
    desc: 'Insert stops mid-way or drag to reorder.',
  },
  {
    num: '03',
    title: 'Fair Stay Filtering',
    desc: 'Skip earlier bills for friends joining late.',
  },
  {
    num: '04',
    title: 'Exact Split Math',
    desc: 'Every rupee divided down to the paise.',
  },
  {
    num: '05',
    title: 'Smart Debt Simplifier',
    desc: 'Fewer transfers instead of tangled IOUs.',
  },
  {
    num: '06',
    title: 'UPI QR & Exports',
    desc: 'Scan QR, bank info, WhatsApp & PDF summary.',
  },
];

export function WhyTrippoSection() {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SCENARIOS.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [paused]);

  const current = SCENARIOS[activeIndex];

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden border-y border-white/15 bg-black/40 px-5 py-7 backdrop-blur-xl sm:px-8 sm:py-10"
    >
      {/* Animated hairline top accent beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-px h-px overflow-hidden"
      >
        <div className="animate-beam-sweep h-full w-1/3 bg-gradient-to-r from-transparent via-white/75 to-transparent" />
      </div>

      <div className="space-y-6 sm:space-y-8">
        {/* Top editorial band: aligned narrative left + interactive preview right */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start md:gap-8">
          <div className="space-y-2.5 md:col-span-6">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-white/65">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span>Why Trippo</span>
            </div>

            <h2 className="text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl lg:text-3xl">
              One shared space for every stop and every rupee.
            </h2>

            <p className="max-w-lg text-xs leading-relaxed text-white/75 sm:text-sm">
              Group plans change mid-trip — someone adds a stop, a friend joins
              partway, and bills scatter across chats. Trippo keeps your live
              route and shared expenses cleanly in sync.
            </p>
          </div>

          {/* Interactive 3-Mode Preview */}
          <div className="flex flex-col justify-between space-y-3.5 md:col-span-6">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-white/15">
              {SCENARIOS.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                      setPaused(true);
                    }}
                    className={`relative pb-2.5 text-left text-[11px] font-semibold tracking-wide transition-colors cursor-pointer sm:text-xs ${
                      isActive
                        ? 'text-white'
                        : 'text-white/45 hover:text-white/80'
                    }`}
                  >
                    {item.label}
                    <span
                      className={`absolute inset-x-0 -bottom-px h-[1.5px] origin-left bg-white transition-transform duration-300 ${
                        isActive ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div
              key={current.id}
              className="animate-tab-fade min-h-[76px] border-l-2 border-emerald-400/80 pl-3.5 sm:pl-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-white sm:text-sm">
                  {current.visualSteps.map((step, i) => (
                    <React.Fragment key={step}>
                      <span
                        className={
                          i === current.visualSteps.length - 1
                            ? 'text-emerald-300'
                            : 'text-white'
                        }
                      >
                        {step}
                      </span>
                      {i < current.visualSteps.length - 1 && (
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white/45" />
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <span className="shrink-0 font-mono text-[10px] tracking-widest text-white/55">
                  {current.metric}
                </span>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                {current.solution}
              </p>
            </div>
          </div>
        </div>

        {/* Capabilities Grid — cleanly aligned 2 cols on mobile, 3 on tablet, 6 on desktop */}
        <div className="grid grid-cols-2 gap-x-5 gap-y-4 border-t border-white/15 pt-5 sm:grid-cols-3 lg:grid-cols-6 lg:gap-x-6">
          {CAPABILITIES.map((cap) => (
            <div key={cap.num} className="group relative flex flex-col">
              <div className="flex items-center justify-between text-[10px] font-mono text-white/45 transition-colors group-hover:text-emerald-300">
                <span>{cap.num}</span>
                <span className="h-1 w-1 bg-current opacity-60 transition-transform duration-200 group-hover:scale-150" />
              </div>
              <h3 className="mt-1.5 text-xs font-semibold text-white transition-transform duration-200 group-hover:translate-x-0.5">
                {cap.title}
              </h3>
              <p className="mt-1 text-[11px] leading-snug text-white/60">
                {cap.desc}
              </p>
              <span
                aria-hidden="true"
                className="mt-2.5 block h-px w-full origin-left scale-x-0 bg-emerald-300/80 transition-transform duration-300 ease-out group-hover:scale-x-100"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
