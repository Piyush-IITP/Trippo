'use client';

import {
  Bell,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Landmark,
  LogOut,
  Moon,
  Pencil,
  QrCode,
  Sun,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';
import { AuthGatePanel } from '@/components/AuthGatePanel';
import { AvatarPickerModal } from '@/components/AvatarPickerModal';
import { LocationAutocompleteInput } from '@/components/LocationAutocompleteInput';
import { ScenicShell } from '@/components/ScenicShell';
import { ThemeToggleSwitch } from '@/components/ThemeToggleSwitch';
import { Button } from '@/components/ui/button';
import { getDefaultAvatarForName } from '@/lib/avatars';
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

async function compressImageToDataUrl(
  file: File,
  maxDimension: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format'));
      img.onload = () => {
        const scale = Math.min(
          1,
          maxDimension / Math.max(img.width, img.height)
        );
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = React.useState<AppProfile | null>(null);
  const [loaded, setLoaded] = React.useState(false);

  // Front menu selection: My Profile vs Payment Details
  const [activeSection, setActiveSection] = React.useState<
    'profile' | 'payment'
  >('profile');
  const [notifMenuOpen, setNotifMenuOpen] = React.useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = React.useState(false);

  // Editable Profile fields
  const [displayName, setDisplayName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [mobileNo, setMobileNo] = React.useState('');
  const [location, setLocation] = React.useState('');
  const [avatarData, setAvatarData] = React.useState<string | null>(null);

  // Front-level Theme & Notification prefs
  const [themePref, setThemePref] = React.useState<ThemePref>('light');
  const [notificationPref, setNotificationPref] =
    React.useState<NotificationPref>('allow');

  // Dedicated Payment & Settlement fields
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

  const subtitle =
    profile?.email || profile?.mobile_no || 'Add email or mobile number';

  return (
    <ScenicShell showFooter>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">
        {!loaded ? null : !profile ? (
          <div className="mx-auto max-w-md py-6">
            <div className="relative overflow-hidden border-y border-white/15 bg-black/45 px-5 py-7 backdrop-blur-2xl sm:px-8">
              <div
                aria-hidden="true"
                className="rotating-border-light pointer-events-none absolute inset-0"
              />
              <AuthGatePanel
                variant="overlay"
                nextPath="/profile"
                onSuccess={(signedIn) => {
                  setProfile(signedIn);
                  populateForm(signedIn);
                }}
              />
            </div>
          </div>
        ) : (
          <div className="animate-hero-enter grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* LEFT COLUMN: Smoked-Glass Menu Card */}
            <div className="lg:col-span-4">
              <div className="relative border border-white/15 bg-black/45 p-5 text-white backdrop-blur-2xl">
                <div className="flex items-center gap-3 border-b border-white/15 pb-4">
                  <AvatarCircle
                    name={displayName || profile.display_name}
                    avatarData={avatarData}
                    size="md"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-white">
                      {displayName || profile.display_name}
                    </h2>
                    <p className="truncate text-xs text-white/60">{subtitle}</p>
                  </div>
                </div>

                <div className="mt-3 space-y-1">
                  <button
                    type="button"
                    onClick={() => setActiveSection('profile')}
                    className={`flex w-full items-center justify-between border-l-2 px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      activeSection === 'profile'
                        ? 'border-emerald-400 bg-white/10 font-semibold text-white'
                        : 'border-transparent text-white/70 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <User className="h-4 w-4 text-white/60" />
                      My Profile
                    </span>
                    <ChevronRight className="h-4 w-4 text-white/45" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveSection('payment')}
                    className={`flex w-full items-center justify-between border-l-2 px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      activeSection === 'payment'
                        ? 'border-emerald-400 bg-white/10 font-semibold text-white'
                        : 'border-transparent text-white/70 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <CreditCard className="h-4 w-4 text-white/60" />
                      Payment Details
                    </span>
                    <ChevronRight className="h-4 w-4 text-white/45" />
                  </button>

                  {/* Theme right on front menu */}
                  <div className="flex w-full items-center justify-between border-l-2 border-transparent px-3 py-2.5 text-sm font-medium text-white/80">
                    <span className="flex items-center gap-3">
                      {themePref === 'dark' ? (
                        <Moon className="h-4 w-4 text-sky-300" />
                      ) : (
                        <Sun className="h-4 w-4 text-cyan-300" />
                      )}
                      <span>Theme</span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                        {themePref === 'dark' ? 'Dark' : 'Light'}
                      </span>
                    </span>
                    <ThemeToggleSwitch
                      theme={themePref}
                      onToggle={() =>
                        void handleThemeChange(
                          themePref === 'dark' ? 'light' : 'dark'
                        )
                      }
                    />
                  </div>

                  {/* Notification row with Allow / Mute dropdown popover */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifMenuOpen((v) => !v);
                      }}
                      className="flex w-full items-center justify-between border-l-2 border-transparent px-3 py-2.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
                    >
                      <span className="flex items-center gap-3">
                        <Bell className="h-4 w-4 text-white/60" />
                        Notification
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-white/60">
                        {notificationPref === 'allow' ? 'Allow' : 'Mute'}
                        <ChevronDown className="h-3.5 w-3.5" />
                      </span>
                    </button>

                    {notifMenuOpen && (
                      <div className="absolute right-2 top-11 z-20 w-28 overflow-hidden border border-white/20 bg-neutral-950/95 py-1 shadow-2xl backdrop-blur-xl">
                        {(['allow', 'mute'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => void handleNotificationChange(opt)}
                            className={`flex w-full items-center justify-between px-3 py-2 text-xs font-semibold capitalize transition-colors hover:bg-white/10 cursor-pointer ${
                              notificationPref === opt
                                ? 'text-emerald-300'
                                : 'text-white/80'
                            }`}
                          >
                            <span>{opt === 'allow' ? 'Allow' : 'Mute'}</span>
                            {notificationPref === opt && <span>✓</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 border-l-2 border-transparent px-3 py-2.5 text-sm font-medium text-white/70 transition-colors hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 text-white/60" />
                    Log Out
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Smoked-Glass Profile & Payment Forms */}
            <div key={activeSection} className="animate-tab-fade lg:col-span-8">
              <form
                onSubmit={handleSaveAll}
                className="relative overflow-hidden border-y border-white/15 bg-black/45 p-6 text-white backdrop-blur-2xl sm:p-8"
              >
                <div
                  aria-hidden="true"
                  className="rotating-border-light pointer-events-none absolute inset-0"
                />

                <div className="relative z-10">
                  {activeSection === 'profile' ? (
                    <>
                      <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-6">
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setAvatarPickerOpen(true)}
                              aria-label="Choose profile icon"
                              className="group relative rounded-full cursor-pointer"
                            >
                              <AvatarCircle
                                name={displayName || profile.display_name}
                                avatarData={avatarData}
                                size="lg"
                              />
                              <span
                                aria-hidden="true"
                                className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-cyan-400/70 bg-[#061824] text-cyan-200 shadow-sm transition-colors group-hover:border-cyan-300 group-hover:bg-cyan-400/20"
                              >
                                <Pencil className="h-3 w-3" />
                              </span>
                            </button>
                            <input
                              ref={avatarInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handleAvatarUpload}
                              className="hidden"
                            />
                          </div>

                          <div>
                            <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-emerald-300/90">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                              <span>Traveler Identity</span>
                            </div>
                            <h1 className="mt-0.5 text-base font-bold text-white sm:text-lg">
                              {displayName || profile.display_name}
                            </h1>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <p className="text-xs text-white/60 sm:text-sm">
                                {subtitle}
                              </p>
                              <button
                                type="button"
                                onClick={() => setAvatarPickerOpen(true)}
                                className="text-[11px] font-semibold text-cyan-300 underline decoration-cyan-400/40 underline-offset-4 hover:text-cyan-200 cursor-pointer"
                              >
                                Choose Icon / Upload Photo
                              </button>
                            </div>
                          </div>
                        </div>

                        <Link
                          href="/trips"
                          aria-label="Back to trips"
                          title="Close & return to trips"
                          className="rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </Link>
                      </div>

                      {/* Personal Info Hairline Rows */}
                      <div className="divide-y divide-white/10">
                        <ProfileFieldRow label="Name">
                          <input
                            type="text"
                            required
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="your name"
                            className="w-full bg-transparent text-left text-sm font-medium text-white placeholder:text-white/35 focus:outline-none sm:text-right"
                          />
                        </ProfileFieldRow>

                        <ProfileFieldRow
                          label="Email account"
                          hint={!profile.email ? 'Add email' : undefined}
                        >
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Add email (e.g. you@gmail.com)"
                            className="w-full bg-transparent text-left text-sm font-medium text-white placeholder:text-white/35 focus:outline-none sm:text-right"
                          />
                        </ProfileFieldRow>

                        <ProfileFieldRow
                          label="Mobile number"
                          hint={!profile.mobile_no ? 'Add number' : undefined}
                        >
                          <input
                            type="tel"
                            inputMode="tel"
                            value={mobileNo}
                            onChange={(e) => setMobileNo(e.target.value)}
                            placeholder="Add number"
                            className="w-full bg-transparent font-mono text-left text-sm font-medium text-white placeholder:font-sans placeholder:text-white/35 focus:outline-none sm:text-right"
                          />
                        </ProfileFieldRow>

                        <ProfileFieldRow label="Location">
                          <LocationAutocompleteInput
                            type="text"
                            aria-label="Home city or location"
                            value={location}
                            onValueChange={setLocation}
                            placeholder="Add location"
                            className="h-auto rounded-none border-0 bg-transparent px-0 py-0 text-left text-sm font-medium text-white placeholder:text-white/35 focus-visible:ring-0 sm:text-right"
                          />
                        </ProfileFieldRow>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Dedicated Payment Details View */}
                      <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
                            <Landmark className="h-5 w-5" />
                          </div>
                          <div>
                            <h1 className="text-base font-bold text-white sm:text-lg">
                              Payment &amp; Settlement Details
                            </h1>
                            <p className="text-xs text-white/60">
                              Add your UPI ID, UPI number, bank details, and QR
                              image for group settlements.
                            </p>
                          </div>
                        </div>

                        <Link
                          href="/trips"
                          aria-label="Back to trips"
                          title="Close & return to trips"
                          className="rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </Link>
                      </div>

                      <div className="divide-y divide-white/10">
                        <ProfileFieldRow label="UPI ID">
                          <input
                            type="text"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            placeholder="e.g. yourname@okaxis"
                            className="w-full bg-transparent font-mono text-left text-sm font-medium text-white placeholder:font-sans placeholder:text-white/35 focus:outline-none sm:text-right"
                          />
                        </ProfileFieldRow>

                        <ProfileFieldRow label="UPI Number">
                          <input
                            type="tel"
                            inputMode="numeric"
                            value={upiNumber}
                            onChange={(e) => setUpiNumber(e.target.value)}
                            placeholder="e.g. 9876543210"
                            className="w-full bg-transparent font-mono text-left text-sm font-medium text-white placeholder:font-sans placeholder:text-white/35 focus:outline-none sm:text-right"
                          />
                        </ProfileFieldRow>

                        <ProfileFieldRow label="Account Holder Name">
                          <input
                            type="text"
                            value={bankAccountName}
                            onChange={(e) => setBankAccountName(e.target.value)}
                            placeholder="Full name on bank account"
                            className="w-full bg-transparent text-left text-sm font-medium text-white placeholder:text-white/35 focus:outline-none sm:text-right"
                          />
                        </ProfileFieldRow>

                        <ProfileFieldRow label="Bank Name">
                          <input
                            type="text"
                            value={bankName}
                            onChange={(e) => setBankName(e.target.value)}
                            placeholder="e.g. HDFC Bank / SBI"
                            className="w-full bg-transparent text-left text-sm font-medium text-white placeholder:text-white/35 focus:outline-none sm:text-right"
                          />
                        </ProfileFieldRow>

                        <ProfileFieldRow label="Bank Account Number">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={bankAccountNumber}
                            onChange={(e) =>
                              setBankAccountNumber(e.target.value)
                            }
                            placeholder="Add account number"
                            className="w-full bg-transparent font-mono text-left text-sm font-medium text-white placeholder:font-sans placeholder:text-white/35 focus:outline-none sm:text-right"
                          />
                        </ProfileFieldRow>

                        <ProfileFieldRow label="IFSC Code">
                          <input
                            type="text"
                            value={bankIfsc}
                            onChange={(e) =>
                              setBankIfsc(e.target.value.toUpperCase())
                            }
                            placeholder="e.g. HDFC0001234"
                            className="w-full bg-transparent font-mono text-left text-sm font-medium uppercase text-white placeholder:font-sans placeholder:normal-case placeholder:text-white/35 focus:outline-none sm:text-right"
                          />
                        </ProfileFieldRow>
                      </div>

                      {/* Upload UPI QR Image */}
                      <div className="mt-5 border border-white/15 bg-white/[0.04] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <QrCode className="h-4 w-4 text-emerald-300" />
                            <span className="text-xs font-semibold text-white">
                              Upload UPI QR Image
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => qrInputRef.current?.click()}
                            >
                              <Upload className="h-3.5 w-3.5" />
                              {upiQrData ? 'Replace QR' : 'Upload UPI QR'}
                            </Button>
                            {upiQrData && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setUpiQrData(null)}
                                className="text-rose-300 hover:bg-rose-500/15 hover:text-rose-200"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                          <input
                            ref={qrInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleQrUpload}
                            className="hidden"
                          />
                        </div>

                        {upiQrData && (
                          <div className="mt-3 flex items-center gap-4 border-t border-white/10 pt-3">
                            {/* Keep crisp pure-white card immediately around QR for 100% camera scannability */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={upiQrData}
                              alt="Uploaded UPI QR code"
                              style={{ backgroundColor: '#ffffff' }}
                              className="h-24 w-24 rounded-lg border border-white/25 p-1 object-contain"
                            />
                            <div className="text-xs text-white/75">
                              <div className="font-semibold text-white">
                                UPI QR Ready
                              </div>
                              <p className="mt-0.5 text-[11px] text-white/55">
                                Trip companions can scan this QR directly inside
                                the Settlement Pay / QR modal.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {/* Save Change CTA */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-5">
                    <Button type="submit" disabled={saving}>
                      {saving ? 'Saving...' : 'Save Change'}
                    </Button>

                    <span className="text-[11px] text-white/45">
                      Synced to your profile &amp; trip memberships
                    </span>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Choose Preset Avatar or Select Image from File Modal */}
      <AvatarPickerModal
        open={avatarPickerOpen && Boolean(profile)}
        onClose={() => setAvatarPickerOpen(false)}
        displayName={displayName || profile?.display_name || 'Trippo'}
        currentAvatarData={avatarData}
        onSelectPreset={(src) => void persistAvatarChoice(src)}
        onTriggerFileUpload={() => avatarInputRef.current?.click()}
      />
    </ScenicShell>
  );
}

function ProfileFieldRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="flex shrink-0 items-center gap-2">
        <span className="text-sm font-medium text-white/80">{label}</span>
        {hint && (
          <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            {hint}
          </span>
        )}
      </div>
      <div className="flex-1 sm:max-w-xs">{children}</div>
    </div>
  );
}

function AvatarCircle({
  name,
  avatarData,
  size,
}: {
  name: string;
  avatarData: string | null;
  size: 'md' | 'lg';
}) {
  const dim = size === 'lg' ? 'h-14 w-14 text-lg' : 'h-11 w-11 text-sm';
  const effectiveAvatar = avatarData || getDefaultAvatarForName(name);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={effectiveAvatar}
      alt={name}
      className={`${dim} rounded-full border border-cyan-400/65 object-cover shadow-[0_0_12px_rgba(34,211,238,0.22)]`}
    />
  );
}
