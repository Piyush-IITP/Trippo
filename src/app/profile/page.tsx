'use client';

import { Pencil, X } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { AuthGatePanel } from '@/components/AuthGatePanel';
import { AvatarPickerModal } from '@/components/AvatarPickerModal';
import { LocationAutocompleteInput } from '@/components/LocationAutocompleteInput';
import { PaymentDetailsSection } from '@/components/profile/PaymentDetailsSection';
import {
  AvatarCircle,
  ProfileFieldRow,
} from '@/components/profile/ProfileHelpers';
import { ProfileSidebar } from '@/components/profile/ProfileSidebar';
import { useProfileEditor } from '@/components/profile/use-profile-editor';
import { ScenicShell } from '@/components/ScenicShell';
import { Button } from '@/components/ui/button';

export default function ProfilePage() {
  const editor = useProfileEditor();
  const { profile } = editor;

  const subtitle =
    profile?.email || profile?.mobile_no || 'Add email or mobile number';

  return (
    <ScenicShell showFooter>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">
        {!editor.loaded ? null : !profile ? (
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
                  editor.setProfile(signedIn);
                  editor.populateForm(signedIn);
                }}
              />
            </div>
          </div>
        ) : (
          <div className="animate-hero-enter grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* LEFT COLUMN: Smoked-Glass Menu Card */}
            <ProfileSidebar
              displayName={editor.displayName || profile.display_name}
              avatarData={editor.avatarData}
              subtitle={subtitle}
              activeSection={editor.activeSection}
              setActiveSection={editor.setActiveSection}
              themePref={editor.themePref}
              onThemeToggle={() =>
                void editor.handleThemeChange(
                  editor.themePref === 'dark' ? 'light' : 'dark'
                )
              }
              notificationPref={editor.notificationPref}
              notifMenuOpen={editor.notifMenuOpen}
              setNotifMenuOpen={editor.setNotifMenuOpen}
              onNotificationChange={(opt) =>
                void editor.handleNotificationChange(opt)
              }
              onLogout={() => void editor.handleLogout()}
            />

            {/* RIGHT COLUMN: Smoked-Glass Profile & Payment Forms */}
            <div
              key={editor.activeSection}
              className="animate-tab-fade lg:col-span-8"
            >
              <form
                onSubmit={editor.handleSaveAll}
                className="relative overflow-hidden border-y border-white/15 bg-black/45 p-6 text-white backdrop-blur-2xl sm:p-8"
              >
                <div
                  aria-hidden="true"
                  className="rotating-border-light pointer-events-none absolute inset-0"
                />

                <div className="relative z-10">
                  {editor.activeSection === 'profile' ? (
                    <>
                      <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-6">
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => editor.setAvatarPickerOpen(true)}
                              aria-label="Choose profile icon"
                              className="group relative rounded-full cursor-pointer"
                            >
                              <AvatarCircle
                                name={
                                  editor.displayName || profile.display_name
                                }
                                avatarData={editor.avatarData}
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
                              ref={editor.avatarInputRef}
                              type="file"
                              accept="image/*"
                              onChange={editor.handleAvatarUpload}
                              className="hidden"
                            />
                          </div>

                          <div>
                            <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-emerald-300/90">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                              <span>Traveler Identity</span>
                            </div>
                            <h1 className="mt-0.5 text-base font-bold text-white sm:text-lg">
                              {editor.displayName || profile.display_name}
                            </h1>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <p className="text-xs text-white/60 sm:text-sm">
                                {subtitle}
                              </p>
                              <button
                                type="button"
                                onClick={() => editor.setAvatarPickerOpen(true)}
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
                            value={editor.displayName}
                            onChange={(e) =>
                              editor.setDisplayName(e.target.value)
                            }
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
                            value={editor.email}
                            onChange={(e) => editor.setEmail(e.target.value)}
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
                            value={editor.mobileNo}
                            onChange={(e) => editor.setMobileNo(e.target.value)}
                            placeholder="Add number"
                            className="w-full bg-transparent font-mono text-left text-sm font-medium text-white placeholder:font-sans placeholder:text-white/35 focus:outline-none sm:text-right"
                          />
                        </ProfileFieldRow>

                        <ProfileFieldRow label="Location">
                          <LocationAutocompleteInput
                            type="text"
                            aria-label="Home city or location"
                            value={editor.location}
                            onValueChange={editor.setLocation}
                            placeholder="Add location"
                            className="h-auto rounded-none border-0 bg-transparent px-0 py-0 text-left text-sm font-medium text-white placeholder:text-white/35 focus-visible:ring-0 sm:text-right"
                          />
                        </ProfileFieldRow>
                      </div>
                    </>
                  ) : (
                    <PaymentDetailsSection
                      upiId={editor.upiId}
                      setUpiId={editor.setUpiId}
                      upiNumber={editor.upiNumber}
                      setUpiNumber={editor.setUpiNumber}
                      bankAccountName={editor.bankAccountName}
                      setBankAccountName={editor.setBankAccountName}
                      bankName={editor.bankName}
                      setBankName={editor.setBankName}
                      bankAccountNumber={editor.bankAccountNumber}
                      setBankAccountNumber={editor.setBankAccountNumber}
                      bankIfsc={editor.bankIfsc}
                      setBankIfsc={editor.setBankIfsc}
                      upiQrData={editor.upiQrData}
                      onClearQr={() => editor.setUpiQrData(null)}
                      qrInputRef={editor.qrInputRef}
                      onQrUpload={editor.handleQrUpload}
                    />
                  )}

                  {/* Save Change CTA */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-5">
                    <Button type="submit" disabled={editor.saving}>
                      {editor.saving ? 'Saving...' : 'Save Change'}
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

      <AvatarPickerModal
        open={editor.avatarPickerOpen && Boolean(profile)}
        onClose={() => editor.setAvatarPickerOpen(false)}
        displayName={editor.displayName || profile?.display_name || 'Trippo'}
        currentAvatarData={editor.avatarData}
        onSelectPreset={(src) => void editor.persistAvatarChoice(src)}
        onTriggerFileUpload={() => editor.avatarInputRef.current?.click()}
      />
    </ScenicShell>
  );
}
