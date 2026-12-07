'use client';

import dynamic from 'next/dynamic';
import type { RouteStop } from '@/lib/types';
import { Skeleton } from '../ui/skeleton';

const RouteMapInner = dynamic(
  () => import('./RouteMapInner').then((mod) => mod.RouteMapInner),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[360px] w-full rounded-2xl" />,
  }
);

export function RouteMap({ stops }: { stops: RouteStop[] }) {
  return <RouteMapInner stops={stops} />;
}
