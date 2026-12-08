import { createRajasthanDemoBundle, DEMO_TRIP_ID } from './demo-data';
import { validateExactSplit } from './finance';
import { geocodeStopName, lookupFallbackCoords } from './geocoding';
import {
  insertStopInRoute,
  removeStopFromRoute,
  reorderRouteStops,
  sortStops,
  updateLegTravelMode,
} from './route';
import { createSupabaseBrowserClient } from './supabase/client';
import { isSupabaseConfigured } from './supabase/config';
import { applyTheme, saveNotificationPref } from './theme';
import type {
  AppProfile,
  ExpenseCategory,
  ExpenseWithSplits,
  MemberRole,
  RouteStop,
  SplitType,
  TravelMode,
  Trip,
  TripActivity,
  TripBundle,
  TripMember,
  TripStatus,
} from './types';

const LOCAL_STORAGE_KEY = 'tripsplit:local_trips_v1';
const LOCAL_USER_KEY = 'tripsplit:local_user_v1';
const CURRENT_PROFILE_KEY = 'tripsplit:current_profile_v1';
const LOCAL_PROFILES_KEY = 'tripsplit:local_profiles_v1';
const BROADCAST_CHANNEL_NAME = 'tripsplit-sync-v1';
const AUTH_EVENT_NAME = 'tripsplit-auth-changed';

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

function generateId(): string {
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

export function getStorageMode(): 'supabase' | 'local' {
  return isSupabaseConfigured() ? 'supabase' : 'local';
}

export function normalizeMobileNo(raw: string): string {
  return raw.trim().replace(/[^0-9+]/g, '');
}

// ============================================================================
// AUTH PROFILE SESSION (MOBILE NO-OTP + GMAIL OAUTH)
// ============================================================================

function emitAuthChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(AUTH_EVENT_NAME));
}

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

function setActiveProfile(profile: AppProfile | null) {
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

function readLocalProfiles(): Record<string, AppProfile> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_PROFILES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, AppProfile>) : {};
  } catch {
    return {};
  }
}

function writeLocalProfiles(profiles: Record<string, AppProfile>) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(profiles));
}

export async function refreshActiveProfile(): Promise<AppProfile | null> {
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: synced, error } = await supabase.rpc('sync_auth_profile');
      if (!error && synced) {
        const profile = synced as AppProfile;
        setActiveProfile(profile);
        if (profile.theme_pref) applyTheme(profile.theme_pref);
        if (profile.notification_pref)
          saveNotificationPref(profile.notification_pref);
        return profile;
      }
      // Fallback profile if SQL migration 002 hasn't been run yet
      const fallback: AppProfile = {
        id: user.id,
        auth_user_id: user.id,
        display_name:
          (user.user_metadata?.full_name as string | undefined) ||
          (user.user_metadata?.name as string | undefined) ||
          user.email?.split('@')[0] ||
          'Traveller',
        mobile_no: null,
        email: user.email ?? null,
        upi_id: null,
        auth_provider:
          user.app_metadata?.provider === 'google' ? 'google' : 'email',
        created_at: user.created_at,
        updated_at: new Date().toISOString(),
      };
      setActiveProfile(fallback);
      return fallback;
    }
  }

  return getActiveProfile();
}

/**
 * Simple Name + Mobile Number Sign-In WITHOUT OTP.
 * Stores/updates the user profile in `app_profiles` (Supabase) or local store.
 */
export async function signInWithMobile(input: {
  displayName: string;
  mobileNo: string;
  upiId?: string;
}): Promise<AppProfile> {
  const displayName = input.displayName.trim();
  const cleanMobile = normalizeMobileNo(input.mobileNo);
  const upiId = input.upiId?.trim() || null;

  if (!displayName) {
    throw new Error('Please enter your name');
  }
  if (cleanMobile.replace(/\+/g, '').length < 7) {
    throw new Error('Please enter a valid mobile number (at least 7 digits)');
  }

  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { data, error } = await supabase.rpc('signin_with_mobile', {
      p_display_name: displayName,
      p_mobile_no: cleanMobile,
      p_upi_id: upiId,
    });
    if (error) {
      throw new Error(error.message);
    }
    const profile = data as AppProfile;
    setActiveProfile(profile);
    return profile;
  }

  // Local Sandbox Mode persistence
  const now = new Date().toISOString();
  const profiles = readLocalProfiles();
  const existing = Object.values(profiles).find(
    (p) => p.mobile_no === cleanMobile
  );

  const profile: AppProfile = existing
    ? {
        ...existing,
        display_name: displayName,
        upi_id: upiId || existing.upi_id,
        updated_at: now,
      }
    : {
        id: generateId(),
        auth_user_id: null,
        display_name: displayName,
        mobile_no: cleanMobile,
        email: null,
        upi_id: upiId,
        auth_provider: 'mobile',
        created_at: now,
        updated_at: now,
      };

  profiles[profile.id] = profile;
  writeLocalProfiles(profiles);
  setActiveProfile(profile);
  return profile;
}

/**
 * Sign in via Gmail (Google OAuth through Supabase Auth).
 */
export async function signInWithGmailOAuth(nextPath = '/'): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(
      'Google OAuth requires Supabase credentials in .env.local. Use Name + Mobile or Local Gmail Preview below.'
    );
  }

  const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
    nextPath
  )}`;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    throw new Error(error.message);
  }
}

/**
 * Local Sandbox Mode helper so Gmail login UI can also be previewed before Supabase keys are added.
 */
export function signInWithLocalGmailPreview(input: {
  displayName: string;
  email: string;
  upiId?: string;
}): AppProfile {
  const cleanEmail = input.email.trim().toLowerCase();
  const displayName =
    input.displayName.trim() || cleanEmail.split('@')[0] || 'Gmail User';

  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid Gmail address');
  }

  const now = new Date().toISOString();
  const profiles = readLocalProfiles();
  const existing = Object.values(profiles).find(
    (p) => p.email?.toLowerCase() === cleanEmail
  );

  const profile: AppProfile = existing
    ? {
        ...existing,
        display_name: displayName,
        upi_id: input.upiId?.trim() || existing.upi_id,
        updated_at: now,
      }
    : {
        id: generateId(),
        auth_user_id: null,
        display_name: displayName,
        mobile_no: null,
        email: cleanEmail,
        upi_id: input.upiId?.trim() || null,
        auth_provider: 'google',
        created_at: now,
        updated_at: now,
      };

  profiles[profile.id] = profile;
  writeLocalProfiles(profiles);
  setActiveProfile(profile);
  return profile;
}

export async function signOutUser(): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  setActiveProfile(null);
}

export async function updateUserProfile(
  patch: Partial<
    Pick<
      AppProfile,
      | 'display_name'
      | 'email'
      | 'mobile_no'
      | 'location'
      | 'avatar_data'
      | 'theme_pref'
      | 'language_pref'
      | 'notification_pref'
      | 'upi_id'
      | 'upi_number'
      | 'upi_qr_data'
      | 'bank_account_name'
      | 'bank_name'
      | 'bank_account_number'
      | 'bank_ifsc'
    >
  >
): Promise<AppProfile> {
  const current = getActiveProfile();
  if (!current) {
    throw new Error('Please sign in first to update your profile');
  }

  if (patch.theme_pref) applyTheme(patch.theme_pref);
  if (patch.notification_pref) saveNotificationPref(patch.notification_pref);

  const normalizedPatch = {
    ...patch,
    ...(patch.mobile_no !== undefined
      ? {
          mobile_no: patch.mobile_no
            ? normalizeMobileNo(patch.mobile_no) || null
            : null,
        }
      : {}),
    ...(patch.email !== undefined
      ? { email: patch.email ? patch.email.trim().toLowerCase() : null }
      : {}),
  };

  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { data, error } = await supabase.rpc('update_app_profile_rpc', {
      p_profile_id: current.id,
      p_patch: normalizedPatch,
    });
    if (error) {
      if (error.message.includes('update_app_profile_rpc')) {
        throw new Error(
          'Database schema update needed: run the updated supabase/migrations/001_initial_schema.sql in Supabase SQL Editor.'
        );
      }
      throw new Error(error.message);
    }
    const updated = data as AppProfile;
    setActiveProfile(updated);
    return updated;
  }

  const now = new Date().toISOString();
  const updated: AppProfile = {
    ...current,
    ...normalizedPatch,
    updated_at: now,
  };

  const profiles = readLocalProfiles();
  profiles[updated.id] = updated;
  writeLocalProfiles(profiles);
  setActiveProfile(updated);

  // Sync identity and UPI details into any local trips this profile joined/created
  const store = readLocalStore();
  let mutated = false;
  for (const [tid, bundle] of Object.entries(store)) {
    const hasMember = bundle.members.some((m) => m.profile_id === updated.id);
    if (hasMember) {
      mutated = true;
      store[tid] = {
        ...bundle,
        members: bundle.members.map((m) =>
          m.profile_id === updated.id
            ? {
                ...m,
                display_name: updated.display_name,
                email: updated.email ?? m.email,
                mobile_no: updated.mobile_no ?? m.mobile_no,
                upi_id: updated.upi_id ?? m.upi_id,
                upi_number: updated.upi_number ?? m.upi_number,
                upi_qr_data: updated.upi_qr_data ?? m.upi_qr_data,
                bank_account_name:
                  updated.bank_account_name ?? m.bank_account_name,
                bank_name: updated.bank_name ?? m.bank_name,
                bank_account_number:
                  updated.bank_account_number ?? m.bank_account_number,
                bank_ifsc: updated.bank_ifsc ?? m.bank_ifsc,
              }
            : m
        ),
      };
    }
  }
  if (mutated) writeLocalStore(store);

  return updated;
}

export function subscribeAuth(onChange: () => void): () => void {
  const cleanups: Array<() => void> = [];
  if (typeof window !== 'undefined') {
    window.addEventListener(AUTH_EVENT_NAME, onChange);
    cleanups.push(() => window.removeEventListener(AUTH_EVENT_NAME, onChange));

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === CURRENT_PROFILE_KEY) onChange();
    };
    window.addEventListener('storage', onStorage);
    cleanups.push(() => window.removeEventListener('storage', onStorage));
  }

  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { data } = supabase.auth.onAuthStateChange(() => {
      void refreshActiveProfile().then(() => onChange());
    });
    cleanups.push(() => data.subscription.unsubscribe());
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}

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
    // ignore
  }
  return { displayName: 'Traveller', email: '', mobileNo: '', upiId: '' };
}

export function saveLocalActorProfile(profile: LocalActorProfile) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(profile));
}

export function getDemoPersonaId(tripId: string): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(`tripsplit:demo_persona:${tripId}`);
}

export function setDemoPersonaId(tripId: string, memberId: string) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(`tripsplit:demo_persona:${tripId}`, memberId);
}

// ============================================================================
// LOCAL SANDBOX STORAGE + BROADCASTCHANNEL HELPERS
// ============================================================================

function readLocalStore(): Record<string, TripBundle> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, TripBundle>;
  } catch {
    return {};
  }
}

function broadcastTripUpdate(tripId: string) {
  if (typeof window === 'undefined') return;
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      ch.postMessage({ tripId, ts: Date.now() });
      ch.close();
    }
  } catch {
    // ignore
  }
}

function writeLocalStore(
  store: Record<string, TripBundle>,
  updatedTripId?: string
) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
  if (updatedTripId) {
    broadcastTripUpdate(updatedTripId);
  }
}

function updateLocalBundle(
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

function prependLocalActivity(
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

// ============================================================================
// UNIFIED REPOSITORY OPERATIONS
// ============================================================================

export async function seedDemoTrip(reset = false): Promise<{
  tripId: string;
  mode: 'supabase' | 'local';
  bundle: TripBundle;
}> {
  const res = await fetch(`/api/demo/seed${reset ? '?reset=true' : ''}`, {
    method: 'POST',
  });
  const data = (await res.json()) as {
    mode: 'supabase' | 'local';
    bundle: TripBundle;
  };

  if (data.mode === 'local' || !isSupabaseConfigured()) {
    const store = readLocalStore();
    if (reset || !store[DEMO_TRIP_ID]) {
      store[DEMO_TRIP_ID] = data.bundle;
      writeLocalStore(store, DEMO_TRIP_ID);
    }
    return {
      tripId: DEMO_TRIP_ID,
      mode: 'local',
      bundle: store[DEMO_TRIP_ID] ?? data.bundle,
    };
  }

  return {
    tripId: DEMO_TRIP_ID,
    mode: 'supabase',
    bundle: data.bundle,
  };
}

export async function listTrips(): Promise<Trip[]> {
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();

  if (supabase) {
    const { data: rpcTrips, error: rpcErr } = await supabase.rpc(
      'list_trips_for_profile',
      { p_profile_id: activeProfile?.id ?? null }
    );
    if (!rpcErr && rpcTrips) {
      return rpcTrips as Trip[];
    }

    const { data, error } = await supabase
      .from('trips')
      .select('*')
      .order('updated_at', { ascending: false });

    if (!error && data) {
      return data as Trip[];
    }
  }

  const store = readLocalStore();
  return Object.values(store)
    .map((b) => b.trip)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

let demoHealAttempted = false;

function enrichBundleMembers(bundle: TripBundle): TripBundle {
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

function isBrokenDemoBundle(tripId: string, bundle: TripBundle): boolean {
  if (tripId !== DEMO_TRIP_ID) return false;
  const missingSplits =
    bundle.expenses.length > 0 &&
    bundle.expenses.every((e) => (e.splits?.length ?? 0) === 0);
  const missingActivities = (bundle.activities?.length ?? 0) === 0;
  return missingSplits || missingActivities;
}

async function fetchSupabaseTripBundleOnce(
  tripId: string,
  profileId: string | null
): Promise<TripBundle | null> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;

  const { data: rpcBundle, error: rpcErr } = await supabase.rpc(
    'get_trip_bundle_rpc',
    {
      p_trip_id: tripId,
      p_profile_id: profileId,
    }
  );

  if (!rpcErr && rpcBundle) {
    const parsed = rpcBundle as TripBundle;
    return enrichBundleMembers({
      trip: parsed.trip,
      members: parsed.members ?? [],
      stops: sortStops(parsed.stops ?? []),
      expenses: parsed.expenses ?? [],
      activities: parsed.activities ?? [],
    });
  }

  const [tripRes, memRes, stopRes, expRes, actRes] = await Promise.all([
    supabase.from('trips').select('*').eq('id', tripId).maybeSingle(),
    supabase
      .from('trip_members')
      .select('*')
      .eq('trip_id', tripId)
      .order('joined_at', { ascending: true }),
    supabase
      .from('route_stops')
      .select('*')
      .eq('trip_id', tripId)
      .order('stop_order', { ascending: true }),
    supabase
      .from('expenses')
      .select('*, expense_splits(*)')
      .eq('trip_id', tripId)
      .order('expense_date', { ascending: false }),
    supabase
      .from('trip_activities')
      .select('*')
      .eq('trip_id', tripId)
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  if (!tripRes.error && tripRes.data) {
    const expenses: ExpenseWithSplits[] = (expRes.data ?? []).map((row) => {
      const { expense_splits, ...rest } = row as ExpenseWithSplits & {
        expense_splits?: ExpenseWithSplits['splits'];
      };
      return {
        ...rest,
        splits: expense_splits ?? [],
      };
    });

    return enrichBundleMembers({
      trip: tripRes.data as Trip,
      members: (memRes.data ?? []) as TripMember[],
      stops: sortStops((stopRes.data ?? []) as RouteStop[]),
      expenses,
      activities: (actRes.data ?? []) as TripActivity[],
    });
  }

  return null;
}

export async function getTripBundle(
  tripId: string
): Promise<TripBundle | null> {
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();

  if (supabase) {
    let remote = await fetchSupabaseTripBundleOnce(
      tripId,
      activeProfile?.id ?? null
    );
    if (
      remote &&
      isBrokenDemoBundle(tripId, remote) &&
      !demoHealAttempted &&
      typeof window !== 'undefined'
    ) {
      demoHealAttempted = true;
      try {
        await fetch('/api/demo/seed', { method: 'POST' });
        const healed = await fetchSupabaseTripBundleOnce(
          tripId,
          activeProfile?.id ?? null
        );
        if (healed) remote = healed;
      } catch {
        // Fallback below preserves deterministic demo math if network fails
      }
    }
    if (remote) {
      if (isBrokenDemoBundle(tripId, remote)) {
        const canonicalDemo = createRajasthanDemoBundle();
        return enrichBundleMembers({
          ...remote,
          expenses: canonicalDemo.expenses,
          activities: canonicalDemo.activities,
        });
      }
      return remote;
    }
  }

  const store = readLocalStore();
  if (!store[tripId] && tripId === DEMO_TRIP_ID) {
    const demo = createRajasthanDemoBundle();
    store[DEMO_TRIP_ID] = demo;
    writeLocalStore(store, DEMO_TRIP_ID);
    return demo;
  }

  const local = store[tripId];
  if (!local) return null;
  return enrichBundleMembers({
    ...local,
    stops: sortStops(local.stops),
    expenses: [...local.expenses].sort((a, b) =>
      b.expense_date.localeCompare(a.expense_date)
    ),
  });
}

export async function findTripByJoinCode(code: string): Promise<Trip | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { data: rpcData } = await supabase.rpc('find_trip_by_join_code_rpc', {
      p_join_code: normalized,
    });
    if (Array.isArray(rpcData) && rpcData[0]) {
      return rpcData[0] as Trip;
    }

    const { data } = await supabase
      .from('trips')
      .select('*')
      .ilike('join_code', normalized)
      .maybeSingle();
    if (data) return data as Trip;
  }

  const store = readLocalStore();
  const match = Object.values(store).find(
    (b) => b.trip.join_code.toUpperCase() === normalized
  );
  if (match) return match.trip;

  if (normalized === createRajasthanDemoBundle().trip.join_code) {
    const demo = createRajasthanDemoBundle();
    store[demo.trip.id] = demo;
    writeLocalStore(store, demo.trip.id);
    return demo.trip;
  }

  return null;
}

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

      void geocodeStopAndPatchSupabase(
        tripId as string,
        input.origin,
        0,
        activeProfile?.id ?? null
      );
      void geocodeStopAndPatchSupabase(
        tripId as string,
        input.destination,
        1,
        activeProfile?.id ?? null
      );
      return tripId as string;
    }
  }

  // Local Sandbox Mode creation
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

  if (!originCoords)
    void geocodeStopAndPatchLocal(tripId, originStopId, input.origin);
  if (!destCoords)
    void geocodeStopAndPatchLocal(tripId, destStopId, input.destination);

  return tripId;
}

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
    if (error) {
      if (error.message.toLowerCase().includes('closed')) {
        throw new Error(
          'This trip is closed and no longer accepts new members'
        );
      }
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

export async function insertRouteStop(
  tripId: string,
  input: InsertStopInput,
  actorName: string
): Promise<RouteStop> {
  const fallbackCoords = lookupFallbackCoords(input.name);
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();

  if (supabase) {
    const { data: newId, error } = await supabase.rpc('insert_route_stop_at', {
      p_trip_id: tripId,
      p_insert_after_order: input.afterOrder,
      p_name: input.name.trim(),
      p_travel_mode_from_prev: input.travelModeFromPrev,
      p_arrival_at: input.arrivalAt ?? null,
      p_departure_at: input.departureAt ?? null,
      p_duration_hours: input.durationHours ?? null,
      p_notes: input.notes ?? null,
      p_lat: fallbackCoords?.lat ?? null,
      p_lng: fallbackCoords?.lng ?? null,
      p_actor_name: actorName,
      p_profile_id: activeProfile?.id ?? null,
    });

    if (error) throw new Error(error.message);

    if (input.nextLegMode) {
      const bundle = await getTripBundle(tripId);
      const nextStop = bundle?.stops.find(
        (s) => s.stop_order === input.afterOrder + 2
      );
      if (nextStop) {
        await supabase.rpc('update_route_stop_rpc', {
          p_trip_id: tripId,
          p_stop_id: nextStop.id,
          p_patch: { travel_mode_from_prev: input.nextLegMode },
          p_actor_name: actorName,
          p_activity_label: null,
          p_profile_id: activeProfile?.id ?? null,
        });
      }
    }

    if (!fallbackCoords) {
      void geocodeStopAndPatchSupabaseById(
        tripId,
        newId as string,
        input.name,
        activeProfile?.id ?? null
      );
    }

    const updated = await getTripBundle(tripId);
    const created = updated?.stops.find((s) => s.id === newId);
    return (
      created ?? {
        id: newId as string,
        trip_id: tripId,
        name: input.name.trim(),
        stop_order: input.afterOrder + 1,
        travel_mode_from_prev: input.travelModeFromPrev,
        arrival_at: input.arrivalAt ?? null,
        departure_at: input.departureAt ?? null,
        duration_hours: input.durationHours ?? null,
        notes: input.notes ?? null,
        lat: fallbackCoords?.lat ?? null,
        lng: fallbackCoords?.lng ?? null,
        updated_at: new Date().toISOString(),
      }
    );
  }

  const id = generateId();
  let createdStop: RouteStop | null = null;

  updateLocalBundle(tripId, (bundle) => {
    const updatedStops = insertStopInRoute(bundle.stops, input.afterOrder, {
      id,
      trip_id: tripId,
      name: input.name.trim(),
      travel_mode_from_prev: input.travelModeFromPrev,
      next_leg_mode: input.nextLegMode ?? null,
      arrival_at: input.arrivalAt ?? null,
      departure_at: input.departureAt ?? null,
      duration_hours: input.durationHours ?? null,
      notes: input.notes ?? null,
      lat: fallbackCoords?.lat ?? null,
      lng: fallbackCoords?.lng ?? null,
    });

    createdStop = updatedStops.find((s) => s.id === id) ?? null;

    return {
      ...bundle,
      stops: updatedStops,
      activities: prependLocalActivity(
        bundle,
        actorName,
        `Added route stop "${input.name.trim()}"`
      ),
    };
  });

  if (!fallbackCoords) {
    void geocodeStopAndPatchLocal(tripId, id, input.name);
  }

  return createdStop!;
}

export async function updateRouteStop(
  tripId: string,
  stopId: string,
  patch: Partial<
    Pick<
      RouteStop,
      | 'name'
      | 'travel_mode_from_prev'
      | 'arrival_at'
      | 'departure_at'
      | 'duration_hours'
      | 'notes'
      | 'lat'
      | 'lng'
    >
  >,
  actorName: string,
  activityLabel?: string
): Promise<void> {
  const now = new Date().toISOString();
  const fullPatch = { ...patch, updated_at: now };

  if (patch.name && patch.lat === undefined) {
    const coords = lookupFallbackCoords(patch.name);
    if (coords) {
      fullPatch.lat = coords.lat;
      fullPatch.lng = coords.lng;
    }
  }

  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.rpc('update_route_stop_rpc', {
      p_trip_id: tripId,
      p_stop_id: stopId,
      p_patch: fullPatch,
      p_actor_name: actorName,
      p_activity_label: activityLabel ?? null,
      p_profile_id: activeProfile?.id ?? null,
    });

    if (error) throw new Error(error.message);

    if (patch.name && !fullPatch.lat) {
      void geocodeStopAndPatchSupabaseById(
        tripId,
        stopId,
        patch.name,
        activeProfile?.id ?? null
      );
    }
    return;
  }

  updateLocalBundle(tripId, (bundle) => {
    let stops = bundle.stops;
    if (patch.travel_mode_from_prev && Object.keys(patch).length === 1) {
      stops = updateLegTravelMode(stops, stopId, patch.travel_mode_from_prev);
    } else {
      stops = stops.map((s) => (s.id === stopId ? { ...s, ...fullPatch } : s));
    }

    return {
      ...bundle,
      stops: sortStops(stops),
      activities: activityLabel
        ? prependLocalActivity(bundle, actorName, activityLabel)
        : bundle.activities,
    };
  });

  if (patch.name && !fullPatch.lat) {
    void geocodeStopAndPatchLocal(tripId, stopId, patch.name);
  }
}

export async function reorderStops(
  tripId: string,
  orderedStopIds: string[],
  actorName: string
): Promise<void> {
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.rpc('reorder_route_stops', {
      p_trip_id: tripId,
      p_ordered_stop_ids: orderedStopIds,
      p_actor_name: actorName,
      p_profile_id: activeProfile?.id ?? null,
    });
    if (error) throw new Error(error.message);
    return;
  }

  updateLocalBundle(tripId, (bundle) => ({
    ...bundle,
    stops: reorderRouteStops(bundle.stops, orderedStopIds),
    activities: prependLocalActivity(
      bundle,
      actorName,
      'Reordered route stops'
    ),
  }));
}

export async function deleteRouteStop(
  tripId: string,
  stopId: string,
  actorName: string
): Promise<void> {
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.rpc('delete_route_stop_and_reindex', {
      p_trip_id: tripId,
      p_stop_id: stopId,
      p_actor_name: actorName,
      p_profile_id: activeProfile?.id ?? null,
    });
    if (error) throw new Error(error.message);
    return;
  }

  updateLocalBundle(tripId, (bundle) => {
    const target = bundle.stops.find((s) => s.id === stopId);
    return {
      ...bundle,
      stops: removeStopFromRoute(bundle.stops, stopId),
      activities: target
        ? prependLocalActivity(
            bundle,
            actorName,
            `Removed stop "${target.name}"`
          )
        : bundle.activities,
    };
  });
}

export async function upsertExpense(
  tripId: string,
  input: UpsertExpenseInput,
  actorName: string
): Promise<string> {
  const shareRecord: Record<string, number> = {};
  for (const s of input.splits) {
    shareRecord[s.member_id] = s.share_minor;
  }
  const check = validateExactSplit(input.amountMinor, shareRecord);
  if (!check.valid) {
    throw new Error(check.error || 'Expense splits must sum to total amount');
  }

  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const rpcPayload = (
      splitTypeOverride: UpsertExpenseInput['splitType']
    ) => ({
      p_expense_id: input.id ?? null,
      p_trip_id: tripId,
      p_title: input.title.trim(),
      p_amount_minor: input.amountMinor,
      p_category: input.category,
      p_expense_date: input.expenseDate,
      p_paid_by_member_id: input.paidByMemberId,
      p_split_type: splitTypeOverride,
      p_is_fixed_cost: input.isFixedCost,
      p_override_ineligible: input.overrideIneligible,
      p_created_by_member_id: input.createdByMemberId,
      p_splits: input.splits,
      p_actor_name: actorName,
      p_profile_id: activeProfile?.id ?? null,
    });
    const { data, error } = await supabase.rpc(
      'upsert_expense_with_splits',
      rpcPayload(input.splitType)
    );
    if (error) {
      if (
        (input.splitType === 'shares' || input.splitType === 'percent') &&
        error.message.includes('split_type')
      ) {
        const retry = await supabase.rpc(
          'upsert_expense_with_splits',
          rpcPayload('exact')
        );
        if (retry.error) throw new Error(retry.error.message);
        return retry.data as string;
      }
      throw new Error(error.message);
    }
    return data as string;
  }

  const now = new Date().toISOString();
  const expenseId = input.id ?? generateId();

  updateLocalBundle(tripId, (bundle) => {
    const existing = bundle.expenses.find((e) => e.id === expenseId);
    const nextExpense: ExpenseWithSplits = {
      id: expenseId,
      trip_id: tripId,
      title: input.title.trim(),
      amount_minor: input.amountMinor,
      category: input.category,
      expense_date: input.expenseDate,
      paid_by_member_id: input.paidByMemberId,
      split_type: input.splitType,
      is_fixed_cost: input.isFixedCost,
      override_ineligible: input.overrideIneligible,
      created_by_member_id:
        existing?.created_by_member_id ?? input.createdByMemberId,
      created_at: existing?.created_at ?? now,
      updated_at: now,
      splits: input.splits.map((s) => ({
        id: generateId(),
        expense_id: expenseId,
        member_id: s.member_id,
        share_minor: s.share_minor,
      })),
    };

    const nextExpenses = existing
      ? bundle.expenses.map((e) => (e.id === expenseId ? nextExpense : e))
      : [nextExpense, ...bundle.expenses];

    return {
      ...bundle,
      expenses: nextExpenses,
      activities: prependLocalActivity(
        bundle,
        actorName,
        `${existing ? 'Updated' : 'Added'} expense "${nextExpense.title}"`
      ),
    };
  });

  return expenseId;
}

export async function markSettlementPaid(params: {
  tripId: string;
  fromMember: TripMember;
  toMember: TripMember;
  amountMinor: number;
  actorName: string;
  method?: 'Bank / UPI' | 'Bank Transfer' | 'UPI';
}): Promise<string> {
  const methodLabel = params.method ?? 'Bank / UPI';
  const title = `[Settlement] ${params.fromMember.display_name} → ${params.toMember.display_name} (${methodLabel})`;
  return upsertExpense(
    params.tripId,
    {
      title,
      amountMinor: params.amountMinor,
      category: 'other',
      expenseDate: new Date().toISOString(),
      paidByMemberId: params.fromMember.id,
      splitType: 'exact',
      isFixedCost: false,
      overrideIneligible: true,
      createdByMemberId: params.fromMember.id,
      splits: [
        {
          member_id: params.toMember.id,
          share_minor: params.amountMinor,
        },
      ],
    },
    params.actorName
  );
}

export async function deleteExpense(
  tripId: string,
  expenseId: string,
  actorName: string
): Promise<void> {
  const activeProfile = getActiveProfile();
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.rpc('delete_expense_rpc', {
      p_trip_id: tripId,
      p_expense_id: expenseId,
      p_actor_name: actorName,
      p_profile_id: activeProfile?.id ?? null,
    });
    if (error) throw new Error(error.message);
    return;
  }

  updateLocalBundle(tripId, (bundle) => {
    const existing = bundle.expenses.find((e) => e.id === expenseId);
    return {
      ...bundle,
      expenses: bundle.expenses.filter((e) => e.id !== expenseId),
      activities: existing
        ? prependLocalActivity(
            bundle,
            actorName,
            `Deleted expense "${existing.title}"`
          )
        : bundle.activities,
    };
  });
}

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
        {
          event: '*',
          schema: 'public',
          table: 'expense_splits',
        },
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

async function geocodeStopAndPatchLocal(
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
    // ignore
  }
}

async function geocodeStopAndPatchSupabase(
  tripId: string,
  placeName: string,
  stopOrder: number,
  profileId: string | null
) {
  const coords = await geocodeStopName(placeName);
  const bundle = await getTripBundle(tripId);
  const stop = bundle?.stops.find((s) => s.stop_order === stopOrder);
  const supabase = createSupabaseBrowserClient();
  if (!coords || !supabase || !stop) return;
  await supabase.rpc('update_route_stop_rpc', {
    p_trip_id: tripId,
    p_stop_id: stop.id,
    p_patch: { lat: coords.lat, lng: coords.lng },
    p_actor_name: 'System',
    p_activity_label: null,
    p_profile_id: profileId,
  });
}

async function geocodeStopAndPatchSupabaseById(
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
