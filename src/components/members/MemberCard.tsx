'use client';

import {
  CalendarClock,
  Edit3,
  Shield,
  ShieldAlert,
  UserCheck,
  UserMinus,
} from 'lucide-react';
import { formatDateTimeReadable } from '@/lib/format';
import type { Trip, TripMember } from '@/lib/types';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';

interface MemberCardProps {
  trip: Trip;
  member: TripMember;
  isSelf: boolean;
  isAdmin: boolean;
  onEditUpi: () => void;
  onToggleRole: () => void;
  onMarkLeft: () => void;
  onReactivate: () => void;
}

/** Card showing member profile, role, join/leave eligibility dates, and admin controls. */
export function MemberCard({
  trip,
  member,
  isSelf,
  isAdmin,
  onEditUpi,
  onToggleRole,
  onMarkLeft,
  onReactivate,
}: MemberCardProps) {
  const isLateJoiner =
    new Date(member.joined_at).toISOString().slice(0, 10) > trip.start_date;
  const canEditUpi = isAdmin || isSelf;

  return (
    <Card className={!member.is_active ? 'opacity-70' : undefined}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${
                member.role === 'admin'
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/25 bg-white/10 text-white'
              }`}
            >
              {member.display_name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-sm font-bold text-white">
                  {member.display_name}
                </span>
                {isSelf && <Badge variant="default">You</Badge>}
                <Badge
                  variant={member.role === 'admin' ? 'indigo' : 'secondary'}
                >
                  {member.role === 'admin' ? (
                    <>
                      <Shield className="h-3 w-3" />
                      Admin
                    </>
                  ) : (
                    'Member'
                  )}
                </Badge>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-white/60">
                <CalendarClock className="h-3.5 w-3.5 text-white/45" />
                <span>Joined {formatDateTimeReadable(member.joined_at)}</span>
                {isLateJoiner && <Badge variant="warning">Late Joiner</Badge>}
              </div>
            </div>
          </div>

          <Badge
            variant={member.is_active ? 'success' : 'warning'}
            className="shrink-0"
          >
            {member.is_active ? 'Active' : 'Left'}
          </Badge>
        </div>

        {member.left_at && (
          <div className="mt-2.5 border-l-2 border-amber-400/80 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200">
            Left trip on {formatDateTimeReadable(member.left_at)} —
            auto-excluded from expenses after this time.
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
          <div className="flex items-center gap-1.5 text-xs text-white/70">
            <span className="font-semibold text-white/50">UPI:</span>
            <span className="font-mono">{member.upi_id || 'Not added'}</span>
            {canEditUpi && (
              <button
                type="button"
                onClick={onEditUpi}
                aria-label={`Edit UPI ID for ${member.display_name}`}
                title="Edit UPI ID"
                className="rounded p-1 text-white/50 hover:bg-white/10 hover:text-emerald-300 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Button size="sm" variant="ghost" onClick={onToggleRole}>
                <ShieldAlert className="h-3.5 w-3.5" />
                {member.role === 'admin' ? 'Make Member' : 'Make Admin'}
              </Button>

              {member.is_active ? (
                <Button size="sm" variant="outline" onClick={onMarkLeft}>
                  <UserMinus className="h-3.5 w-3.5 text-amber-300" />
                  Mark Left
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={onReactivate}>
                  <UserCheck className="h-3.5 w-3.5 text-emerald-300" />
                  Reactivate
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
