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
import { AnimatedRouteBackdrop } from '@/components/AnimatedRouteBackdrop';
import { AuthGatePanel } from '@/components/AuthGatePanel';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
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
  const [themeMenuOpen, setThemeMenuOpen] = React.useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = React.useState(false);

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

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 256);
      setAvatarData(compressed);
      toast.success('Profile photo selected — click Save Change to persist');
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
    setThemeMenuOpen(false);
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
      toast.error(err instanceof Error ? err.message : 'Failed to save changes');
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
    <div className="relative min-h-screen bg-neutral-950 transition-colors">
      <div className="pointer-events-none fixed inset-0">
        <AnimatedRouteBackdrop dimClassName="bg-neutral-950/60 backdrop-blur-[2px]" />
      </div>

      <div className="relative z-10 animate-hero-enter">
        <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
        {!loaded ? null : !profile ? (
          <div className="mx-auto max-w-md py-6">
            <AuthGatePanel
              nextPath="/profile"
              onSuccess={(signedIn) => {
                setProfile(signedIn);
                populateForm(signedIn);
              }}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* LEFT COLUMN: Front Menu Card (My Profile, Payment Details, Theme, Notification, Log Out) */}
            <div className="lg:col-span-4">
              <div className="rounded-2xl bg-white p-5 shadow-xl dark:border dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <AvatarCircle
                    name={displayName || profile.display_name}
                    avatarData={avatarData}
                    size="md"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {displayName || profile.display_name}
                    </h2>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {subtitle}
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-1">
                  <button
                    type="button"
                    onClick={() => setActiveSection('profile')}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      activeSection === 'profile'
                        ? 'bg-slate-100 font-semibold text-slate-900 dark:bg-slate-800 dark:text-white'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <User className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                      My Profile
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveSection('payment')}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      activeSection === 'payment'
                        ? 'bg-slate-100 font-semibold text-slate-900 dark:bg-slate-800 dark:text-white'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <CreditCard className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                      Payment Details
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>

                  {/* Theme right on front menu */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setThemeMenuOpen((v) => !v);
                        setNotifMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60 cursor-pointer"
                    >
                      <span className="flex items-center gap-3">
                        {themePref === 'dark' ? (
                          <Moon className="h-4 w-4 text-amber-400" />
                        ) : (
                          <Sun className="h-4 w-4 text-slate-500" />
                        )}
                        Theme
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {themePref === 'dark' ? 'Dark' : 'Light'}
                        <ChevronDown className="h-3.5 w-3.5" />
                      </span>
                    </button>

                    {themeMenuOpen && (
                      <div className="absolute right-2 top-11 z-20 w-28 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800">
                        {(['light', 'dark'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => void handleThemeChange(opt)}
                            className={`flex w-full items-center justify-between px-3 py-2 text-xs font-semibold capitalize transition-colors hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer ${
                              themePref === opt
                                ? 'text-blue-600 dark:text-teal-400'
                                : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            <span>{opt === 'dark' ? 'Dark' : 'Light'}</span>
                            {themePref === opt && <span>✓</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Notification row with Allow / Mute dropdown popover */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifMenuOpen((v) => !v);
                        setThemeMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60 cursor-pointer"
                    >
                      <span className="flex items-center gap-3">
                        <Bell className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                        Notification
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {notificationPref === 'allow' ? 'Allow' : 'Mute'}
                        <ChevronDown className="h-3.5 w-3.5" />
                      </span>
                    </button>

                    {notifMenuOpen && (
                      <div className="absolute right-2 top-11 z-20 w-28 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800">
                        {(['allow', 'mute'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => void handleNotificationChange(opt)}
                            className={`flex w-full items-center justify-between px-3 py-2 text-xs font-semibold capitalize transition-colors hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer ${
                              notificationPref === opt
                                ? 'text-blue-600 dark:text-teal-400'
                                : 'text-slate-700 dark:text-slate-200'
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
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:text-slate-300 dark:hover:bg-rose-950/50 dark:hover:text-rose-300 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                    Log Out
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Clean My Profile OR Dedicated Payment Details */}
            <div key={activeSection} className="animate-tab-fade lg:col-span-8">
              <form
                onSubmit={handleSaveAll}
                className="rounded-2xl bg-white p-6 shadow-xl sm:p-8 dark:border dark:border-slate-800 dark:bg-slate-900"
              >
                {activeSection === 'profile' ? (
                  <>
                    {/* Header matching mockup */}
                    <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-6 dark:border-slate-800">
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <AvatarCircle
                            name={displayName || profile.display_name}
                            avatarData={avatarData}
                            size="lg"
                          />
                          <button
                            type="button"
                            onClick={() => avatarInputRef.current?.click()}
                            aria-label="Upload profile photo"
                            title="Change profile photo"
                            className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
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
                          <h1 className="text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100">
                            {displayName || profile.display_name}
                          </h1>
                          <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                            {subtitle}
                          </p>
                        </div>
                      </div>

                      <Link
                        href="/trips"
                        aria-label="Back to trips"
                        title="Close & return to trips"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                      >
                        <X className="h-4 w-4" />
                      </Link>
                    </div>

                    {/* Clean Personal Info Rows */}
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      <ProfileFieldRow label="Name">
                        <input
                          type="text"
                          required
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="your name"
                          className="w-full bg-transparent text-left text-sm font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none sm:text-right dark:text-slate-200"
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
                          className="w-full bg-transparent text-left text-sm font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none sm:text-right dark:text-slate-200"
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
                          className="w-full bg-transparent font-mono text-left text-sm font-medium text-slate-700 placeholder:font-sans placeholder:text-slate-400 focus:outline-none sm:text-right dark:text-slate-200"
                        />
                      </ProfileFieldRow>

                      <ProfileFieldRow label="Location">
                        <input
                          type="text"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder="Add location"
                          className="w-full bg-transparent text-left text-sm font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none sm:text-right dark:text-slate-200"
                        />
                      </ProfileFieldRow>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Dedicated Payment Details View */}
                    <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                          <Landmark className="h-5 w-5" />
                        </div>
                        <div>
                          <h1 className="text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100">
                            Payment &amp; Settlement Details
                          </h1>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Add your UPI ID, UPI number, bank details, and QR
                            image for group settlements.
                          </p>
                        </div>
                      </div>

                      <Link
                        href="/trips"
                        aria-label="Back to trips"
                        title="Close & return to trips"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                      >
                        <X className="h-4 w-4" />
                      </Link>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      <ProfileFieldRow label="UPI ID">
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="e.g. yourname@okaxis"
                          className="w-full bg-transparent font-mono text-left text-sm font-medium text-slate-700 placeholder:font-sans placeholder:text-slate-400 focus:outline-none sm:text-right dark:text-slate-200"
                        />
                      </ProfileFieldRow>

                      <ProfileFieldRow label="UPI Number">
                        <input
                          type="tel"
                          inputMode="numeric"
                          value={upiNumber}
                          onChange={(e) => setUpiNumber(e.target.value)}
                          placeholder="e.g. 9876543210"
                          className="w-full bg-transparent font-mono text-left text-sm font-medium text-slate-700 placeholder:font-sans placeholder:text-slate-400 focus:outline-none sm:text-right dark:text-slate-200"
                        />
                      </ProfileFieldRow>

                      <ProfileFieldRow label="Account Holder Name">
                        <input
                          type="text"
                          value={bankAccountName}
                          onChange={(e) => setBankAccountName(e.target.value)}
                          placeholder="Full name on bank account"
                          className="w-full bg-transparent text-left text-sm font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none sm:text-right dark:text-slate-200"
                        />
                      </ProfileFieldRow>

                      <ProfileFieldRow label="Bank Name">
                        <input
                          type="text"
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          placeholder="e.g. HDFC Bank / SBI"
                          className="w-full bg-transparent text-left text-sm font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none sm:text-right dark:text-slate-200"
                        />
                      </ProfileFieldRow>

                      <ProfileFieldRow label="Bank Account Number">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={bankAccountNumber}
                          onChange={(e) => setBankAccountNumber(e.target.value)}
                          placeholder="Add account number"
                          className="w-full bg-transparent font-mono text-left text-sm font-medium text-slate-700 placeholder:font-sans placeholder:text-slate-400 focus:outline-none sm:text-right dark:text-slate-200"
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
                          className="w-full bg-transparent font-mono text-left text-sm font-medium uppercase text-slate-700 placeholder:font-sans placeholder:normal-case placeholder:text-slate-400 focus:outline-none sm:text-right dark:text-slate-200"
                        />
                      </ProfileFieldRow>
                    </div>

                    {/* Upload UPI QR Image */}
                    <div className="mt-5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <QrCode className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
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
                              className="text-rose-600 hover:text-rose-700"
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
                        <div className="mt-3 flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={upiQrData}
                            alt="Uploaded UPI QR code"
                            className="h-24 w-24 rounded-lg border border-slate-200 object-contain bg-white p-1"
                          />
                          <div className="text-xs text-slate-600 dark:text-slate-300">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                              UPI QR Ready
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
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
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex h-10 items-center justify-center rounded-full bg-neutral-950 px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 cursor-pointer"
                  >
                    {saving ? 'Saving...' : 'Save Change'}
                  </button>

                  <span className="text-[11px] text-neutral-400">
                    Synced to your profile &amp; trip memberships
                  </span>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
      </div>
    </div>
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
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
        </span>
        {hint && (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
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
  if (avatarData) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarData}
        alt={name}
        className={`${dim} rounded-full border border-slate-200 object-cover`}
      />
    );
  }
  return (
    <div
      className={`${dim} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-600 to-cyan-700 font-bold text-white shadow-xs`}
    >
      {name.slice(0, 2).toUpperCase()}
    </div>
  );
}
