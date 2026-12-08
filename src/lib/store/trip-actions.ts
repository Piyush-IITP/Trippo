import { lookupFallbackCoords } from '../geocoding';
import { createSupabaseBrowserClient } from '../supabase/client';
import type {
  RouteStop,
  Trip,
  TripBundle,
  TripMember,
  TripStatus,
} from '../types';
import {
  type CreateTripInput,
  generateId,
  generateJoinCode,
  geocodeStopAndPatchLocal,
  geocodeStopListPatchSupabase,
  getActiveProfile,
  prependLocalActivity,
  readLocalStore,
  saveLocalActorProfile,
  setDemoPersonaId,
  updateLocalBundle,
  writeLocalStore,
} from './shared';
import { findTripByJoinCode, getTripBundle } from './trips';

/** Creates a new group trip with initial Origin/Destination stops and Admin member. */
export async function createTrip(input: CreateTripInput): Promise<string> {
  const joinCode = generateJoinCode();
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user || activeProfile?.id) {
      const { data: tripId, error } = await supabase.rpc(
        'create_trip_with_route',
        {
          p_name: input.name.trim(),
          p_origin: input.origin.trim(),
          p_destination: input.destination.trim(),
          p_start_date: input.startDate,
          p_end_date: input.endDate,
          p_base_currency: input.baseCurrency,
          p_join_code: joinCode,
          p_creator_name: input.creatorName.trim(),
          p_creator_email:
            input.creatorEmail?.trim() ||
            activeProfile?.email ||
            user?.email ||
            null,
          p_creator_upi:
            input.creatorUpi?.trim() || activeProfile?.upi_id || null,
          p_travel_mode: input.initialTravelMode ?? 'train',
          p_profile_id: activeProfile?.id ?? null,
          p_creator_mobile:
            input.creatorMobile?.trim() || activeProfile?.mobile_no || null,
        }
      );

      if (error) throw new Error(error.message);

      const resolvedTripId = tripId as string;
      void getTripBundle(resolvedTripId).then((bundle) => {
        if (!bundle) return;
        void geocodeStopListPatchSupabase(
          resolvedTripId,
          bundle.stops,
          input.origin,
          0,
          activeProfile?.id ?? null
        );
        void geocodeStopListPatchSupabase(
          resolvedTripId,
          bundle.stops,
          input.destination,
          1,
          activeProfile?.id ?? null
        );
      });
      return resolvedTripId;
    }
  }

  const now = new Date().toISOString();
  const tripId = generateId();
  const adminId = generateId();
  const originCoords = lookupFallbackCoords(input.origin);
  const destCoords = lookupFallbackCoords(input.destination);

  const trip: Trip = {
    id: tripId,
    name: input.name.trim(),
    origin: input.origin.trim(),
    destination: input.destination.trim(),
    start_date: input.startDate,
    end_date: input.endDate,
    base_currency: input.baseCurrency,
    join_code: joinCode,
    status: 'active',
    is_demo: false,
    created_by: activeProfile?.auth_user_id ?? null,
    owner_profile_id: activeProfile?.id ?? null,
    created_at: now,
    updated_at: now,
  };

  const creator: TripMember = {
    id: adminId,
    trip_id: tripId,
    user_id: activeProfile?.auth_user_id ?? null,
    profile_id: activeProfile?.id ?? null,
    display_name: input.creatorName.trim() || 'Trip Lead',
    email: input.creatorEmail?.trim() || activeProfile?.email || null,
    mobile_no: input.creatorMobile?.trim() || activeProfile?.mobile_no || null,
    upi_id: input.creatorUpi?.trim() || activeProfile?.upi_id || null,
    upi_number: activeProfile?.upi_number ?? null,
    upi_qr_data: activeProfile?.upi_qr_data ?? null,
    bank_account_name: activeProfile?.bank_account_name ?? null,
    bank_name: activeProfile?.bank_name ?? null,
    bank_account_number: activeProfile?.bank_account_number ?? null,
    bank_ifsc: activeProfile?.bank_ifsc ?? null,
    role: 'admin',
    joined_at: now,
    left_at: null,
    is_active: true,
  };

  const originStopId = generateId();
  const destStopId = generateId();

  const stops: RouteStop[] = [
    {
      id: originStopId,
      trip_id: tripId,
      name: input.origin.trim(),
      stop_order: 0,
      travel_mode_from_prev: null,
      arrival_at: null,
      departure_at: `${input.startDate}T08:00:00.000Z`,
      duration_hours: null,
      notes: 'Origin',
      lat: originCoords?.lat ?? null,
      lng: originCoords?.lng ?? null,
      updated_at: now,
    },
    {
      id: destStopId,
      trip_id: tripId,
      name: input.destination.trim(),
      stop_order: 1,
      travel_mode_from_prev: input.initialTravelMode ?? 'train',
      arrival_at: `${input.endDate}T12:00:00.000Z`,
      departure_at: null,
      duration_hours: null,
      notes: 'Destination',
      lat: destCoords?.lat ?? null,
      lng: destCoords?.lng ?? null,
      updated_at: now,
    },
  ];

  const bundle: TripBundle = {
    trip,
    members: [creator],
    stops,
    expenses: [],
    activities: [
      {
        id: generateId(),
        trip_id: tripId,
        actor_name: creator.display_name,
        action: `Created trip "${trip.name}" (${trip.origin} → ${trip.destination})`,
        created_at: now,
      },
    ],
  };

  const store = readLocalStore();
  store[tripId] = bundle;
  writeLocalStore(store, tripId);
  saveLocalActorProfile({
    displayName: creator.display_name,
    email: creator.email ?? '',
    mobileNo: creator.mobile_no ?? '',
    upiId: creator.upi_id ?? '',
  });
  setDemoPersonaId(tripId, creator.id);

  if (!originCoords) {
    void geocodeStopAndPatchLocal(tripId, originStopId, input.origin);
  }
  if (!destCoords) {
    void geocodeStopAndPatchLocal(tripId, destStopId, input.destination);
  }

  return tripId;
}

/** Joins an active trip via invite code, rejecting closed trips cleanly. */
export async function joinTripByCode(params: {
  joinCode: string;
  displayName: string;
  email?: string;
  mobileNo?: string;
  upiId?: string;
  joinedAt?: string;
}): Promise<{ tripId: string; memberId: string; alreadyMember: boolean }> {
  const normalizedCode = params.joinCode.trim().toUpperCase();
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();

  if (supabase) {
    const { data, error } = await supabase.rpc('join_trip_by_code', {
      p_join_code: normalizedCode,
      p_display_name: params.displayName.trim(),
      p_email: params.email?.trim() || activeProfile?.email || null,
      p_upi_id: params.upiId?.trim() || activeProfile?.upi_id || null,
      p_profile_id: activeProfile?.id ?? null,
      p_mobile_no: params.mobileNo?.trim() || activeProfile?.mobile_no || null,
    });
    if (error && error.message.toLowerCase().includes('closed')) {
      throw new Error('This trip is closed and no longer accepts new members');
    }
    if (!error && data) {
      const parsed = data as {
        trip_id: string;
        member_id: string;
        already_member: boolean;
      };
      return {
        tripId: parsed.trip_id,
        memberId: parsed.member_id,
        alreadyMember: parsed.already_member,
      };
    }
  }

  const trip = await findTripByJoinCode(normalizedCode);
  if (!trip) {
    throw new Error(`No trip found matching invite code "${normalizedCode}"`);
  }
  if (trip.status === 'closed') {
    throw new Error('This trip is closed and no longer accepts new members');
  }

  const joinedAt = params.joinedAt ?? new Date().toISOString();
  const memberId = generateId();
  let alreadyMember = false;
  let resolvedMemberId = memberId;

  updateLocalBundle(trip.id, (bundle) => {
    const existing = bundle.members.find(
      (m) =>
        (activeProfile?.id && m.profile_id === activeProfile.id) ||
        m.display_name.toLowerCase() === params.displayName.trim().toLowerCase()
    );
    if (existing) {
      alreadyMember = true;
      resolvedMemberId = existing.id;
      return bundle;
    }

    const member: TripMember = {
      id: memberId,
      trip_id: trip.id,
      user_id: activeProfile?.auth_user_id ?? null,
      profile_id: activeProfile?.id ?? null,
      display_name: params.displayName.trim(),
      email: params.email?.trim() || activeProfile?.email || null,
      mobile_no: params.mobileNo?.trim() || activeProfile?.mobile_no || null,
      upi_id: params.upiId?.trim() || activeProfile?.upi_id || null,
      upi_number: activeProfile?.upi_number ?? null,
      upi_qr_data: activeProfile?.upi_qr_data ?? null,
      bank_account_name: activeProfile?.bank_account_name ?? null,
      bank_name: activeProfile?.bank_name ?? null,
      bank_account_number: activeProfile?.bank_account_number ?? null,
      bank_ifsc: activeProfile?.bank_ifsc ?? null,
      role: 'member',
      joined_at: joinedAt,
      left_at: null,
      is_active: true,
    };

    return {
      ...bundle,
      members: [...bundle.members, member],
      activities: prependLocalActivity(
        bundle,
        member.display_name,
        `Joined the trip via invite code ${trip.join_code}`
      ),
    };
  });

  saveLocalActorProfile({
    displayName: params.displayName.trim(),
    email: params.email?.trim() ?? '',
    mobileNo: params.mobileNo?.trim() ?? '',
    upiId: params.upiId?.trim() ?? '',
  });
  setDemoPersonaId(trip.id, resolvedMemberId);

  return { tripId: trip.id, memberId: resolvedMemberId, alreadyMember };
}

/** Transitions a trip between `active` and `closed` states (Admin-gated). */
export async function updateTripStatus(
  tripId: string,
  status: TripStatus,
  actorName: string
): Promise<void> {
  const action =
    status === 'closed'
      ? 'Closed the trip and generated final settlement plan'
      : 'Reopened the trip for further edits';

  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.rpc('update_trip_status_rpc', {
      p_trip_id: tripId,
      p_status: status,
      p_actor_name: actorName,
      p_profile_id: activeProfile?.id ?? null,
    });
    if (error) throw new Error(error.message);
    return;
  }

  updateLocalBundle(tripId, (bundle) => ({
    ...bundle,
    trip: { ...bundle.trip, status },
    activities: prependLocalActivity(bundle, actorName, action),
  }));
}
