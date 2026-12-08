import { createRajasthanDemoBundle, DEMO_TRIP_ID } from '../demo-data';
import { geocodeStopName } from '../geocoding';
import { sortStops } from '../route';
import { createSupabaseBrowserClient } from '../supabase/client';
import { isSupabaseConfigured } from '../supabase/config';
import type {
  AppProfile,
  ExpenseCategory,
  RouteStop,
  SplitType,
  TravelMode,
  TripActivity,
  TripBundle,
} from '../types';

export const LOCAL_STORAGE_KEY = 'tripsplit:local_trips_v1';
export const LOCAL_USER_KEY = 'tripsplit:local_user_v1';
export const CURRENT_PROFILE_KEY = 'tripsplit:current_profile_v1';
export const LOCAL_PROFILES_KEY = 'tripsplit:local_profiles_v1';
export const BROADCAST_CHANNEL_NAME = 'tripsplit-sync-v1';
export const AUTH_EVENT_NAME = 'tripsplit-auth-changed';

export interface LocalActorProfile {
  displayName: string;
  email: string;
  mobileNo?: string;
  upiId: string;
}

export interface CreateTripInput {
  name: string;
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  baseCurrency: string;
  creatorName: string;
  creatorEmail?: string;
  creatorMobile?: string;
  creatorUpi?: string;
  initialTravelMode?: TravelMode;
}

export interface UpsertExpenseInput {
  id?: string;
  title: string;
  amountMinor: number;
  category: ExpenseCategory;
  expenseDate: string;
  paidByMemberId: string;
  splitType: SplitType;
  isFixedCost: boolean;
  overrideIneligible: boolean;
  createdByMemberId: string | null;
  splits: Array<{ member_id: string; share_minor: number }>;
}

export interface InsertStopInput {
  name: string;
  afterOrder: number;
  travelModeFromPrev: TravelMode;
  nextLegMode?: TravelMode;
  arrivalAt?: string | null;
  departureAt?: string | null;
  durationHours?: number | null;
  notes?: string | null;
}

/** Generates a random UUID v4 identifier across browser and test runtimes. */
export function generateId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** Generates an 8-character unambiguous crypto-random invite join code. */
export function generateJoinCode(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const length = 8;
  let out = '';
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.getRandomValues === 'function'
  ) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      out += chars[bytes[i] % chars.length];
    }
    return out;
  }
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

/** Returns `'supabase'` when cloud environment keys are set, otherwise `'local'`. */
export function getStorageMode(): 'supabase' | 'local' {
  return isSupabaseConfigured() ? 'supabase' : 'local';
}

/** Strips invalid punctuation from user mobile number input. */
export function normalizeMobileNo(raw: string): string {
  return raw.trim().replace(/[^0-9+]/g, '');
}

/** Dispatches a window event notifying listeners that auth profile state changed. */
export function emitAuthChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(AUTH_EVENT_NAME));
}

/** Reads the currently authenticated profile snapshot from local storage. */
export function getActiveProfile(): AppProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CURRENT_PROFILE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppProfile;
  } catch {
    return null;
  }
}

/** Persists or clears the active profile snapshot and syncs local actor identity. */
export function setActiveProfile(profile: AppProfile | null) {
  if (typeof window === 'undefined') return;
  if (profile) {
    window.localStorage.setItem(CURRENT_PROFILE_KEY, JSON.stringify(profile));
    saveLocalActorProfile({
      displayName: profile.display_name,
      email: profile.email ?? '',
      mobileNo: profile.mobile_no ?? '',
      upiId: profile.upi_id ?? '',
    });
  } else {
    window.localStorage.removeItem(CURRENT_PROFILE_KEY);
  }
  emitAuthChanged();
}

/** Returns fallback actor profile details for activity attribution. */
export function getLocalActorProfile(): LocalActorProfile {
  if (typeof window === 'undefined') {
    return { displayName: 'Traveller', email: '', mobileNo: '', upiId: '' };
  }
  const active = getActiveProfile();
  if (active) {
    return {
      displayName: active.display_name,
      email: active.email ?? '',
      mobileNo: active.mobile_no ?? '',
      upiId: active.upi_id ?? '',
    };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_USER_KEY);
    if (raw) return JSON.parse(raw) as LocalActorProfile;
  } catch {
    // ignore corrupted local actor cache
  }
  return { displayName: 'Traveller', email: '', mobileNo: '', upiId: '' };
}

/** Saves the current actor profile snapshot in local storage. */
export function saveLocalActorProfile(profile: LocalActorProfile) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(profile));
}

/** Reads the active demo persona member ID selected for a given trip. */
export function getDemoPersonaId(tripId: string): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(`tripsplit:demo_persona:${tripId}`);
}

/** Persists the active demo persona member ID for a given trip. */
export function setDemoPersonaId(tripId: string, memberId: string) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(`tripsplit:demo_persona:${tripId}`, memberId);
}

/** Reads all locally persisted trip bundles keyed by trip ID. */
export function readLocalStore(): Record<string, TripBundle> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, TripBundle>;
  } catch {
    return {};
  }
}

/** Notifies other open browser tabs when a local trip bundle mutates. */
export function broadcastTripUpdate(tripId: string) {
  if (typeof window === 'undefined') return;
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      ch.postMessage({ tripId, ts: Date.now() });
      ch.close();
    }
  } catch {
    // ignore unsupported BroadcastChannel environments
  }
}

/** Writes the local trip store back to localStorage and broadcasts any updated tripId. */
export function writeLocalStore(
  store: Record<string, TripBundle>,
  updatedTripId?: string
) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
  if (updatedTripId) {
    broadcastTripUpdate(updatedTripId);
  }
}

/** Atomically transforms a single trip bundle inside localStorage. */
export function updateLocalBundle(
  tripId: string,
  updater: (bundle: TripBundle) => TripBundle
): TripBundle {
  const store = readLocalStore();
  const existing = store[tripId];
  if (!existing) {
    throw new Error('Trip not found in local store');
  }
  const next = updater(existing);
  next.trip = { ...next.trip, updated_at: new Date().toISOString() };
  store[tripId] = next;
  writeLocalStore(store, tripId);
  return next;
}

/** Prepends a human-readable activity item to a local trip bundle (max 50 items). */
export function prependLocalActivity(
  bundle: TripBundle,
  actorName: string,
  action: string
): TripActivity[] {
  const entry: TripActivity = {
    id: generateId(),
    trip_id: bundle.trip.id,
    actor_name: actorName,
    action,
    created_at: new Date().toISOString(),
  };
  return [entry, ...bundle.activities].slice(0, 50);
}

/** Enriches trip member payout metadata from demo fixtures or the signed-in profile. */
export function enrichBundleMembers(bundle: TripBundle): TripBundle {
  const demoMembers =
    bundle.trip.id === DEMO_TRIP_ID
      ? createRajasthanDemoBundle().members
      : null;
  const activeProfile = getActiveProfile();

  return {
    ...bundle,
    stops: sortStops(bundle.stops ?? []),
    expenses: bundle.expenses ?? [],
    activities: bundle.activities ?? [],
    members: (bundle.members ?? []).map((member) => {
      const demoFallback = demoMembers?.find((d) => d.id === member.id);
      const isSelfProfile =
        activeProfile &&
        ((member.profile_id && member.profile_id === activeProfile.id) ||
          (member.user_id &&
            activeProfile.auth_user_id &&
            member.user_id === activeProfile.auth_user_id));
      const fallbackSource =
        demoFallback ?? (isSelfProfile ? activeProfile : null);
      if (!fallbackSource) return member;
      return {
        ...member,
        upi_id: member.upi_id ?? fallbackSource.upi_id ?? null,
        upi_number: member.upi_number ?? fallbackSource.upi_number ?? null,
        upi_qr_data: member.upi_qr_data ?? fallbackSource.upi_qr_data ?? null,
        bank_account_name:
          member.bank_account_name ?? fallbackSource.bank_account_name ?? null,
        bank_name: member.bank_name ?? fallbackSource.bank_name ?? null,
        bank_account_number:
          member.bank_account_number ??
          fallbackSource.bank_account_number ??
          null,
        bank_ifsc: member.bank_ifsc ?? fallbackSource.bank_ifsc ?? null,
      };
    }),
  };
}

/** Geocodes a stop name asynchronously and patches its coordinates into local storage. */
export async function geocodeStopAndPatchLocal(
  tripId: string,
  stopId: string,
  placeName: string
) {
  const coords = await geocodeStopName(placeName);
  if (!coords) return;
  try {
    updateLocalBundle(tripId, (bundle) => ({
      ...bundle,
      stops: bundle.stops.map((s) =>
        s.id === stopId ? { ...s, lat: coords.lat, lng: coords.lng } : s
      ),
    }));
  } catch {
    // ignore if trip was deleted before geocoding resolved
  }
}

/** Geocodes a stop name asynchronously and patches its coordinates in Supabase by ID. */
export async function geocodeStopAndPatchSupabaseById(
  tripId: string,
  stopId: string,
  placeName: string,
  profileId: string | null
) {
  const coords = await geocodeStopName(placeName);
  const supabase = createSupabaseBrowserClient();
  if (!coords || !supabase) return;
  await supabase.rpc('update_route_stop_rpc', {
    p_trip_id: tripId,
    p_stop_id: stopId,
    p_patch: { lat: coords.lat, lng: coords.lng },
    p_actor_name: 'System',
    p_activity_label: null,
    p_profile_id: profileId,
  });
}

/** Geocodes stops matching a place name in a Supabase bundle (used after trip creation). */
export async function geocodeStopListPatchSupabase(
  tripId: string,
  stops: RouteStop[],
  placeName: string,
  stopOrder: number,
  profileId: string | null
) {
  const target = stops.find((s) => s.stop_order === stopOrder);
  if (!target) return;
  await geocodeStopAndPatchSupabaseById(
    tripId,
    target.id,
    placeName,
    profileId
  );
}
