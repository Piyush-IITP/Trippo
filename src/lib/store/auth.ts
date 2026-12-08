import { createSupabaseBrowserClient } from '../supabase/client';
import { applyTheme, saveNotificationPref } from '../theme';
import type { AppProfile } from '../types';
import {
  AUTH_EVENT_NAME,
  CURRENT_PROFILE_KEY,
  generateId,
  getActiveProfile,
  LOCAL_PROFILES_KEY,
  normalizeMobileNo,
  readLocalStore,
  setActiveProfile,
  writeLocalStore,
} from './shared';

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

/** Refreshes the signed-in user's AppProfile from Supabase Auth or falls back to local state. */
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
        if (profile.notification_pref) {
          saveNotificationPref(profile.notification_pref);
        }
        return profile;
      }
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
 * Passwordless Name + Mobile Number sign-in.
 * Stores or updates the profile in `app_profiles` (Supabase) or local storage.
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

/** Signs in via Google OAuth through Supabase Auth. */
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

/** Local Sandbox Mode Gmail sign-in preview when Supabase keys are omitted. */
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

/** Signs out the active user from Supabase Auth and clears cached profile state. */
export async function signOutUser(): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  setActiveProfile(null);
}

/** Updates user identity, theme, avatar, notification preference, or payout accounts. */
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

  // Sync identity and UPI details into any local trips this profile joined or created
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

/** Subscribes to local storage, auth events, and Supabase Auth state changes. */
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
