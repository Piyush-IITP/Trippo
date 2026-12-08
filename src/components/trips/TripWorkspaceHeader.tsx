'use client';

import {
  Calendar,
  CheckCircle2,
  FileBarChart2,
  Lock,
  Share2,
  Unlock,
} from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  formatDateShort,
  formatDateTimeReadable,
  formatMoney,
} from '@/lib/format';
import type { RouteStop, Trip, TripActivity } from '@/lib/types';

export type WorkspaceTab =
  'route' | 'expenses' | 'settlement' | 'members' | 'activity';

export interface WorkspaceNavItem {
  id: WorkspaceTab;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  badge?: number;
}

interface TripWorkspaceHeaderProps {
  trip: Trip;
  stops: RouteStop[];
  totalMinor: number;
  isAdmin: boolean;
  togglingStatus: boolean;
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  navItems: WorkspaceNavItem[];
  onOpenInvite: () => void;
  onToggleStatus: () => void;
}

export function TripWorkspaceHeader({
  trip,
  stops,
  totalMinor,
  isAdmin,
  togglingStatus,
  activeTab,
  setActiveTab,
  navItems,
  onOpenInvite,
  onToggleStatus,
}: TripWorkspaceHeaderProps) {
  return (
    <section className="animate-hero-enter relative overflow-hidden border-y border-white/15 bg-black/45 px-5 py-6 backdrop-blur-2xl sm:px-8 print:border-slate-200 print:bg-white print:text-slate-900">
      <div
        aria-hidden="true"
        className="rotating-border-light pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl print:text-slate-900">
              {trip.name}
            </h1>
            <Badge variant={trip.status === 'closed' ? 'secondary' : 'success'}>
              {trip.status === 'closed' ? (
                <>
                  <Lock className="h-3 w-3" />
                  Closed
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  Active
                </>
              )}
            </Badge>
            {trip.is_demo && <Badge variant="indigo">Demo Trip</Badge>}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-white/75 print:text-slate-600">
            <span className="font-semibold text-white print:text-slate-900">
              {stops[0]?.name ?? trip.origin} →{' '}
              {stops[stops.length - 1]?.name ?? trip.destination}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-white/50" />
              {formatDateShort(trip.start_date)} –{' '}
              {formatDateShort(trip.end_date)}
            </span>
            <button
              type="button"
              onClick={onOpenInvite}
              className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono font-bold text-white transition-colors hover:bg-white/20 cursor-pointer"
            >
              Code: {trip.join_code}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="border-l-2 border-emerald-400/80 pl-3.5 pr-2 py-0.5 text-left sm:text-right">
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
              Total Spend
            </div>
            <div className="font-mono text-lg font-extrabold text-white tabular-nums print:text-slate-900">
              {formatMoney(totalMinor, trip.base_currency, {
                compactDecimals: true,
              })}
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={onOpenInvite}>
            <Share2 className="h-4 w-4" />
            Invite
          </Button>

          <Link href={`/trips/${trip.id}/settlement`}>
            <Button variant="outline" size="sm">
              <FileBarChart2 className="h-4 w-4" />
              Report
            </Button>
          </Link>

          {isAdmin && (
            <Button
              size="sm"
              variant={trip.status === 'active' ? 'accent' : 'secondary'}
              onClick={onToggleStatus}
              disabled={togglingStatus}
            >
              {trip.status === 'active' ? (
                <>
                  <Lock className="h-4 w-4" />
                  Close & Settle
                </>
              ) : (
                <>
                  <Unlock className="h-4 w-4" />
                  Reopen Trip
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Desktop Architectural Underline Tabs */}
      <div className="no-print relative z-10 mt-5 hidden border-t border-white/15 pt-2 md:flex md:items-center md:gap-6">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`group relative inline-flex items-center gap-2 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                active ? 'text-white' : 'text-white/55 hover:text-white/90'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    active
                      ? 'bg-emerald-400/20 text-emerald-300'
                      : 'bg-white/10 text-white/70'
                  }`}
                >
                  {item.badge}
                </span>
              )}
              <span
                className={`absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-white transition-transform duration-300 ${
                  active
                    ? 'scale-x-100'
                    : 'scale-x-0 group-hover:scale-x-100 group-hover:opacity-60'
                }`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function TripActivitySection({
  activities,
}: {
  activities: TripActivity[];
}) {
  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <h3 className="mb-4 text-base font-bold text-white">
          Collaborative Activity Feed
        </h3>
        {activities.length === 0 ? (
          <p className="text-sm text-white/60">No activity logged yet.</p>
        ) : (
          <div className="divide-y divide-white/10">
            {activities.map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="text-sm text-white/80">
                  <span className="font-bold text-white">{act.actor_name}</span>{' '}
                  {act.action}
                </div>
                <span className="shrink-0 font-mono text-[11px] text-white/50">
                  {formatDateTimeReadable(act.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
