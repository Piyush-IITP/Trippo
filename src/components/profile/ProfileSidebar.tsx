'use client';

import {
  Bell,
  ChevronDown,
  ChevronRight,
  CreditCard,
  LogOut,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import * as React from 'react';
import { ThemeToggleSwitch } from '@/components/ThemeToggleSwitch';
import type { NotificationPref, ThemePref } from '@/lib/types';
import { AvatarCircle } from './ProfileHelpers';

interface ProfileSidebarProps {
  displayName: string;
  avatarData: string | null;
  subtitle: string;
  activeSection: 'profile' | 'payment';
  setActiveSection: (section: 'profile' | 'payment') => void;
  themePref: ThemePref;
  onThemeToggle: () => void;
  notificationPref: NotificationPref;
  notifMenuOpen: boolean;
  setNotifMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onNotificationChange: (pref: NotificationPref) => void;
  onLogout: () => void;
}

export function ProfileSidebar({
  displayName,
  avatarData,
  subtitle,
  activeSection,
  setActiveSection,
  themePref,
  onThemeToggle,
  notificationPref,
  notifMenuOpen,
  setNotifMenuOpen,
  onNotificationChange,
  onLogout,
}: ProfileSidebarProps) {
  return (
    <div className="lg:col-span-4">
      <div className="relative border border-white/15 bg-black/45 p-5 text-white backdrop-blur-2xl">
        <div className="flex items-center gap-3 border-b border-white/15 pb-4">
          <AvatarCircle name={displayName} avatarData={avatarData} size="md" />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white">
              {displayName}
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
            <ThemeToggleSwitch theme={themePref} onToggle={onThemeToggle} />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifMenuOpen((v) => !v)}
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
                    onClick={() => onNotificationChange(opt)}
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
            onClick={onLogout}
            className="flex w-full items-center gap-3 border-l-2 border-transparent px-3 py-2.5 text-sm font-medium text-white/70 transition-colors hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
          >
            <LogOut className="h-4 w-4 text-white/60" />
            Log Out
          </button>
        </div>
      </div>
    </div>
  );
}
