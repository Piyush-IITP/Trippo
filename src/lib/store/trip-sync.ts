import { createSupabaseBrowserClient } from '../supabase/client';
import { BROADCAST_CHANNEL_NAME, LOCAL_STORAGE_KEY } from './shared';

/** Subscribes to live Supabase Realtime changes and cross-tab BroadcastChannel sync for a trip. */
export function subscribeToTrip(
  tripId: string,
  onSync: () => void
): () => void {
  const cleanups: Array<() => void> = [];
  const supabase = createSupabaseBrowserClient();

  if (supabase) {
    const channel = supabase
      .channel(`trip-workspace-${tripId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'trips',
          filter: `id=eq.${tripId}`,
        },
        onSync
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'trip_members',
          filter: `trip_id=eq.${tripId}`,
        },
        onSync
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'route_stops',
          filter: `trip_id=eq.${tripId}`,
        },
        onSync
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'expenses',
          filter: `trip_id=eq.${tripId}`,
        },
        onSync
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'expense_splits' },
        onSync
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'trip_activities',
          filter: `trip_id=eq.${tripId}`,
        },
        onSync
      )
      .subscribe();

    cleanups.push(() => {
      void supabase.removeChannel(channel);
    });
  }

  if (typeof window !== 'undefined') {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === LOCAL_STORAGE_KEY) onSync();
    };
    window.addEventListener('storage', onStorage);
    cleanups.push(() => window.removeEventListener('storage', onStorage));

    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      ch.onmessage = (ev: MessageEvent<{ tripId?: string }>) => {
        if (!ev.data?.tripId || ev.data.tripId === tripId) {
          onSync();
        }
      };
      cleanups.push(() => ch.close());
    }
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}
