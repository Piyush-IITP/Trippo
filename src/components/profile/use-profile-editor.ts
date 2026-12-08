'use client';

import { useRouter } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';
import { compressImageToDataUrl } from '@/components/profile/ProfileHelpers';
import {
  applyTheme,
  getSavedNotificationPref,
  getSavedTheme,
} from '@/lib/theme';
import {
  getActiveProfile,
  refreshActiveProfile,
  signOutUser,
  subscribeAuth,
  updateUserProfile,
} from '@/lib/trip-store';
import type { AppProfile, NotificationPref, ThemePref } from '@/lib/types';

/**
 * Manages traveler profile state, avatar/QR uploads, theme & notification
 * preferences, and profile/payment persistence.
 */
export function useProfileEditor() {
  const router = useRouter();
  const [profile, setProfile] = React.useState<AppProfile | null>(null);
  const [loaded, setLoaded] = React.useState(false);

  const [activeSection, setActiveSection] = React.useState<
    'profile' | 'payment'
  >('profile');
  const [notifMenuOpen, setNotifMenuOpen] = React.useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = React.useState(false);

  const [displayName, setDisplayName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [mobileNo, setMobileNo] = React.useState('');
  const [location, setLocation] = React.useState('');
  const [avatarData, setAvatarData] = React.useState<string | null>(null);

  const [themePref, setThemePref] = React.useState<ThemePref>('light');
  const [notificationPref, setNotificationPref] =
    React.useState<NotificationPref>('allow');

  const [upiId, setUpiId] = React.useState('');
  const [upiNumber, setUpiNumber] = React.useState('');
  const [upiQrData, setUpiQrData] = React.useState<string | null>(null);
  const [bankAccountName, setBankAccountName] = React.useState('');
  const [bankName, setBankName] = React.useState('');
  const [bankAccountNumber, setBankAccountNumber] = React.useState('');
  const [bankIfsc, setBankIfsc] = React.useState('');

  const [saving, setSaving] = React.useState(false);

  const avatarInputRef = React.useRef<HTMLInputElement | null>(null);
  const qrInputRef = React.useRef<HTMLInputElement | null>(null);

  const populateForm = React.useCallback((p: AppProfile | null) => {
    if (!p) return;
    setDisplayName(p.display_name || '');
    setEmail(p.email ?? '');
    setMobileNo(p.mobile_no ?? '');
    setLocation(p.location ?? '');
    setAvatarData(p.avatar_data ?? null);
    setThemePref(p.theme_pref ?? getSavedTheme());
    setNotificationPref(p.notification_pref ?? getSavedNotificationPref());
    setUpiId(p.upi_id ?? '');
    setUpiNumber(p.upi_number ?? '');
    setUpiQrData(p.upi_qr_data ?? null);
    setBankAccountName(p.bank_account_name ?? '');
    setBankName(p.bank_name ?? '');
    setBankAccountNumber(p.bank_account_number ?? '');
    setBankIfsc(p.bank_ifsc ?? '');
  }, []);

  React.useEffect(() => {
    const initial = getActiveProfile();
    setProfile(initial);
    populateForm(initial);

    void refreshActiveProfile()
      .then((fresh) => {
        setProfile(fresh);
        populateForm(fresh);
      })
      .finally(() => setLoaded(true));

    return subscribeAuth(() => {
      const latest = getActiveProfile();
      setProfile(latest);
      populateForm(latest);
    });
  }, [populateForm]);

  async function persistAvatarChoice(nextAvatar: string) {
    setAvatarData(nextAvatar);
    try {
      const updated = await updateUserProfile({ avatar_data: nextAvatar });
      setProfile(updated);
      toast.success('Profile icon updated!');
      setAvatarPickerOpen(false);
    } catch {
      toast.success('Profile icon selected — click Save Change to persist');
      setAvatarPickerOpen(false);
    }
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 256);
      await persistAvatarChoice(compressed);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid image file');
    }
  }

  async function handleQrUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 520);
      setUpiQrData(compressed);
      toast.success('UPI QR uploaded — click Save Change to persist');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid QR image');
    }
  }

  async function handleThemeChange(nextTheme: ThemePref) {
    setThemePref(nextTheme);
    applyTheme(nextTheme);
    try {
      const updated = await updateUserProfile({ theme_pref: nextTheme });
      setProfile(updated);
      toast.success(
        `Switched to ${nextTheme === 'dark' ? 'Dark' : 'Light'} theme`
      );
    } catch {
      // Theme already applied visually
    }
  }

  async function handleNotificationChange(nextPref: NotificationPref) {
    setNotificationPref(nextPref);
    setNotifMenuOpen(false);
    try {
      const updated = await updateUserProfile({ notification_pref: nextPref });
      setProfile(updated);
      toast.success(
        nextPref === 'allow'
          ? 'Trip notifications allowed'
          : 'Trip notifications muted'
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to update notifications'
      );
    }
  }

  async function handleSaveAll(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateUserProfile({
        display_name: displayName.trim(),
        email: email.trim() || null,
        mobile_no: mobileNo.trim() || null,
        location: location.trim() || null,
        avatar_data: avatarData,
        theme_pref: themePref,
        notification_pref: notificationPref,
        upi_id: upiId.trim() || null,
        upi_number: upiNumber.trim() || null,
        upi_qr_data: upiQrData,
        bank_account_name: bankAccountName.trim() || null,
        bank_name: bankName.trim() || null,
        bank_account_number: bankAccountNumber.trim() || null,
        bank_ifsc: bankIfsc.trim().toUpperCase() || null,
      });
      setProfile(updated);
      toast.success(
        activeSection === 'payment'
          ? 'Payment details saved!'
          : 'Profile details saved!'
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save changes'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await signOutUser();
    toast.success('Logged out');
    router.push('/');
  }

  return {
    profile,
    setProfile,
    loaded,
    activeSection,
    setActiveSection,
    notifMenuOpen,
    setNotifMenuOpen,
    avatarPickerOpen,
    setAvatarPickerOpen,
    displayName,
    setDisplayName,
    email,
    setEmail,
    mobileNo,
    setMobileNo,
    location,
    setLocation,
    avatarData,
    themePref,
    notificationPref,
    upiId,
    setUpiId,
    upiNumber,
    setUpiNumber,
    upiQrData,
    setUpiQrData,
    bankAccountName,
    setBankAccountName,
    bankName,
    setBankName,
    bankAccountNumber,
    setBankAccountNumber,
    bankIfsc,
    setBankIfsc,
    saving,
    avatarInputRef,
    qrInputRef,
    populateForm,
    persistAvatarChoice,
    handleAvatarUpload,
    handleQrUpload,
    handleThemeChange,
    handleNotificationChange,
    handleSaveAll,
    handleLogout,
  };
}
