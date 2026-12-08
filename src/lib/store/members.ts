import { createSupabaseBrowserClient } from '../supabase/client';
import type { MemberRole, TripMember } from '../types';
import {
  generateId,
  getActiveProfile,
  prependLocalActivity,
  updateLocalBundle,
} from './shared';

/** Adds a trip member manually (typically by a Trip Admin with an explicit join timestamp). */
export async function addTripMember(
  tripId: string,
  input: {
    displayName: string;
    email?: string;
    upiId?: string;
    role?: MemberRole;
    joinedAt?: string;
  },
  actorName: string
): Promise<TripMember> {
  const joinedAt = input.joinedAt ?? new Date().toISOString();
  const activeProfile = getActiveProfile();
  const newMember: TripMember = {
    id: generateId(),
    trip_id: tripId,
    user_id: null,
    display_name: input.displayName.trim(),
    email: input.email?.trim() || null,
    upi_id: input.upiId?.trim() || null,
    role: input.role ?? 'member',
    joined_at: joinedAt,
    left_at: null,
    is_active: true,
  };

  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { data, error } = await supabase.rpc('add_trip_member_rpc', {
      p_trip_id: tripId,
      p_display_name: newMember.display_name,
      p_upi_id: newMember.upi_id,
      p_role: newMember.role,
      p_joined_at: newMember.joined_at,
      p_actor_name: actorName,
      p_profile_id: activeProfile?.id ?? null,
    });

    if (error) throw new Error(error.message);
    return data as TripMember;
  }

  updateLocalBundle(tripId, (bundle) => ({
    ...bundle,
    members: [...bundle.members, newMember],
    activities: prependLocalActivity(
      bundle,
      actorName,
      `Added ${newMember.display_name} to the trip`
    ),
  }));

  return newMember;
}

/** Updates a member's role, leave timestamp, or payout handle via admin RPC or local store. */
export async function updateTripMember(
  tripId: string,
  memberId: string,
  patch: Partial<
    Pick<
      TripMember,
      | 'role'
      | 'left_at'
      | 'is_active'
      | 'upi_id'
      | 'upi_number'
      | 'upi_qr_data'
      | 'bank_account_name'
      | 'bank_name'
      | 'bank_account_number'
      | 'bank_ifsc'
      | 'joined_at'
      | 'display_name'
    >
  >,
  actorName: string,
  activityLabel?: string
): Promise<void> {
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.rpc('update_trip_member_rpc', {
      p_trip_id: tripId,
      p_member_id: memberId,
      p_patch: patch,
      p_actor_name: actorName,
      p_activity_label: activityLabel ?? null,
      p_profile_id: activeProfile?.id ?? null,
    });
    if (error) throw new Error(error.message);
    return;
  }

  updateLocalBundle(tripId, (bundle) => ({
    ...bundle,
    members: bundle.members.map((m) =>
      m.id === memberId ? { ...m, ...patch } : m
    ),
    activities: activityLabel
      ? prependLocalActivity(bundle, actorName, activityLabel)
      : bundle.activities,
  }));
}
