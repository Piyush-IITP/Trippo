import type { NotificationPref, ThemePref } from './types';

const THEME_STORAGE_KEY = 'tripsplit:theme_v1';
const NOTIFICATION_STORAGE_KEY = 'tripsplit:notifications_v1';
const THEME_EVENT = 'tripsplit-theme-changed';

export function getSavedTheme(): ThemePref {
  if (typeof window === 'undefined') return 'light';
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    return val === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyTheme(theme: ThemePref) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: theme }));
}

export function subscribeTheme(
  onChange: (theme: ThemePref) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => onChange(getSavedTheme());
  window.addEventListener(THEME_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(THEME_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function getSavedNotificationPref(): NotificationPref {
  if (typeof window === 'undefined') return 'allow';
  try {
    return window.localStorage.getItem(NOTIFICATION_STORAGE_KEY) === 'mute'
      ? 'mute'
      : 'allow';
  } catch {
    return 'allow';
  }
}

export function saveNotificationPref(pref: NotificationPref) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NOTIFICATION_STORAGE_KEY, pref);
  } catch {
    // ignore
  }
}
