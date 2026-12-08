'use client';

import * as React from 'react';
import { toast } from 'sonner';
import type { WorkspaceTab } from '@/components/trips/TripWorkspaceHeader';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  getDemoPersonaId,
  getLocalActorProfile,
  getTripBundle,
  setDemoPersonaId,
  subscribeToTrip,
  updateTripStatus,
} from '@/lib/trip-store';
import type { ExpenseWithSplits, TripBundle, TripMember } from '@/lib/types';

/**
 * Coordinates trip bundle loading, real-time updates, active member persona
 * resolution, workspace tab selection, and trip close/reopen actions.
 */
export function useTripWorkspace(tripId: string) {
  const [bundle, setBundle] = React.useState<TripBundle | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<WorkspaceTab>('route');
  const [activeMemberId, setActiveMemberId] = React.useState<string | null>(
    null
  );

  const [expenseModalOpen, setExpenseModalOpen] = React.useState(false);
  const [editingExpense, setEditingExpense] =
    React.useState<ExpenseWithSplits | null>(null);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [togglingStatus, setTogglingStatus] = React.useState(false);

  const loadBundle = React.useCallback(async () => {
    try {
      const data = await getTripBundle(tripId);
      setBundle(data);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  React.useEffect(() => {
    void loadBundle();
    const unsubscribe = subscribeToTrip(tripId, () => {
      void loadBundle();
    });
    return unsubscribe;
  }, [tripId, loadBundle]);

  // Resolve active member (Auth user -> saved persona -> local actor -> first admin)
  React.useEffect(() => {
    if (!bundle || bundle.members.length === 0) return;

    const resolveMember = async () => {
      const savedId = getDemoPersonaId(bundle.trip.id);
      if (savedId && bundle.members.some((m) => m.id === savedId)) {
        setActiveMemberId(savedId);
        return;
      }

      const supabase = createSupabaseBrowserClient();
      if (supabase && !bundle.trip.is_demo) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const authMember = bundle.members.find((m) => m.user_id === user.id);
          if (authMember) {
            setActiveMemberId(authMember.id);
            return;
          }
        }
      }

      const profile = getLocalActorProfile();
      const byName = bundle.members.find(
        (m) =>
          m.display_name.toLowerCase() === profile.displayName.toLowerCase()
      );
      if (byName) {
        setActiveMemberId(byName.id);
        return;
      }

      const firstAdmin =
        bundle.members.find((m) => m.role === 'admin') ?? bundle.members[0];
      setActiveMemberId(firstAdmin.id);
    };

    void resolveMember();
  }, [bundle]);

  const activeMember: TripMember | null = React.useMemo(() => {
    if (!bundle || !activeMemberId) return null;
    return bundle.members.find((m) => m.id === activeMemberId) ?? null;
  }, [bundle, activeMemberId]);

  const isAdmin = activeMember?.role === 'admin';
  const actorName = activeMember?.display_name ?? 'Member';

  function handleSelectPersona(memberId: string) {
    if (!bundle) return;
    setActiveMemberId(memberId);
    setDemoPersonaId(bundle.trip.id, memberId);
    const chosen = bundle.members.find((m) => m.id === memberId);
    if (chosen) {
      toast.info(
        `Switched persona to ${chosen.display_name} (${
          chosen.role === 'admin' ? 'Trip Admin' : 'Member'
        })`
      );
    }
  }

  async function handleToggleTripStatus() {
    if (!bundle) return;
    if (!isAdmin) {
      toast.error('Only a Trip Admin can close or reopen the trip');
      return;
    }
    const nextStatus = bundle.trip.status === 'active' ? 'closed' : 'active';
    setTogglingStatus(true);
    try {
      await updateTripStatus(bundle.trip.id, nextStatus, actorName);
      toast.success(
        nextStatus === 'closed'
          ? 'Trip closed! Final settlement report ready.'
          : 'Trip reopened for edits.'
      );
      await loadBundle();
      if (nextStatus === 'closed') {
        setActiveTab('settlement');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setTogglingStatus(false);
    }
  }

  return {
    bundle,
    loading,
    activeTab,
    setActiveTab,
    activeMemberId,
    activeMember,
    isAdmin,
    actorName,
    expenseModalOpen,
    setExpenseModalOpen,
    editingExpense,
    setEditingExpense,
    inviteOpen,
    setInviteOpen,
    togglingStatus,
    loadBundle,
    handleSelectPersona,
    handleToggleTripStatus,
  };
}
