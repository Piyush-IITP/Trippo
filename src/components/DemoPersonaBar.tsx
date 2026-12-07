'use client';

import { RotateCcw, Shield, Sparkles, User } from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import { seedDemoTrip } from '@/lib/trip-store';
import type { Trip, TripMember } from '@/lib/types';

interface DemoPersonaBarProps {
  trip: Trip;
  members: TripMember[];
  activeMemberId: string | null;
  onSelectPersona: (memberId: string) => void;
  onResetDemo: () => void;
}

export function DemoPersonaBar({
  trip,
  members,
  activeMemberId,
  onSelectPersona,
  onResetDemo,
}: DemoPersonaBarProps) {
  const [resetting, setResetting] = React.useState(false);

  if (!trip.is_demo) return null;

  async function handleReset() {
    setResetting(true);
    try {
      await seedDemoTrip(true);
      toast.success('Rajasthan Demo Trip reset to clean initial state!');
      onResetDemo();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="no-print fixed bottom-16 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 md:bottom-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/20 bg-black/80 px-3 py-2 text-white shadow-[0_16px_44px_rgba(0,0,0,0.6)] backdrop-blur-2xl">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Persona:</span>
        </div>

        <div className="flex flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar">
          {members.map((member) => {
            const active = member.id === activeMemberId;
            const isLateJoiner =
              new Date(member.joined_at).toISOString().slice(0, 10) >
              trip.start_date;

            return (
              <button
                key={member.id}
                type="button"
                onClick={() => onSelectPersona(member.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-neutral-950 shadow-xs'
                    : 'border border-white/15 bg-white/[0.06] text-white/80 hover:bg-white/15 hover:text-white'
                }`}
              >
                {member.role === 'admin' ? (
                  <Shield className="h-3 w-3" />
                ) : (
                  <User className="h-3 w-3" />
                )}
                <span>{member.display_name}</span>
                <span
                  className={`text-[10px] ${
                    active ? 'text-neutral-600' : 'text-white/50'
                  }`}
                >
                  {member.role === 'admin'
                    ? '(Admin)'
                    : isLateJoiner
                    ? '(Day 4)'
                    : '(Member)'}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={resetting}
          title="Reset Rajasthan Demo Trip to initial state"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/20 bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-white/85 hover:bg-white/20 disabled:opacity-50 cursor-pointer"
        >
          <RotateCcw
            className={`h-3 w-3 ${resetting ? 'animate-spin' : ''}`}
          />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>
    </div>
  );
}
