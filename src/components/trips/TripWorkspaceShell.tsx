'use client';

import Link from 'next/link';
import * as React from 'react';
import { ScenicShell } from '@/components/ScenicShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { WorkspaceTab } from './TripWorkspaceHeader';

/** Skeleton placeholder while a trip bundle loads. */
export function TripWorkspaceSkeleton() {
  return (
    <ScenicShell>
      <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-8">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-96 w-full" />
      </main>
    </ScenicShell>
  );
}

/** Empty-access / missing-trip feedback screen. */
export function TripNotFoundScreen() {
  return (
    <ScenicShell>
      <main className="mx-auto max-w-lg px-4 py-14 text-center">
        <Card>
          <CardContent className="space-y-4 p-8">
            <h1 className="text-xl font-bold text-white">Trip Not Found</h1>
            <p className="text-sm text-white/65">
              This trip doesn&apos;t exist in your current workspace or you may
              need to join with its invite code.
            </p>
            <div className="flex justify-center gap-2">
              <Link href="/trips">
                <Button variant="outline">My Trips</Button>
              </Link>
              <Link href="/">
                <Button>Back Home</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </ScenicShell>
  );
}

/** Fixed bottom navigation bar shown on mobile viewports. */
export function TripMobileBottomNav({
  navItems,
  activeTab,
  onSelectTab,
}: {
  navItems: Array<{
    id: WorkspaceTab;
    shortLabel: string;
    icon: React.ReactNode;
  }>;
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
}) {
  return (
    <nav
      aria-label="Trip sections"
      className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-white/15 bg-black/80 backdrop-blur-2xl md:hidden"
    >
      <div className="grid grid-cols-5">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                active ? 'text-emerald-300' : 'text-white/55 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
