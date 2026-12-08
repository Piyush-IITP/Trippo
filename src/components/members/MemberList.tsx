'use client';

import {
  CalendarClock,
  Check,
  Edit3,
  Shield,
  ShieldAlert,
  UserCheck,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import { formatDateTimeReadable, toDatetimeLocalValue } from '@/lib/format';
import { addTripMember, updateTripMember } from '@/lib/trip-store';
import type { MemberRole, Trip, TripMember } from '@/lib/types';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Modal } from '../ui/dialog';
import { Input, Select } from '../ui/input';

interface MemberListProps {
  trip: Trip;
  members: TripMember[];
  activeMember: TripMember | null;
  isAdmin: boolean;
  onChanged: () => void;
  onOpenInvite: () => void;
}

export function MemberList({
  trip,
  members,
  activeMember,
  isAdmin,
  onChanged,
  onOpenInvite,
}: MemberListProps) {
  const [addOpen, setAddOpen] = React.useState(false);
  const [newName, setNewName] = React.useState('');
  const [newUpi, setNewUpi] = React.useState('');
  const [newRole, setNewRole] = React.useState<MemberRole>('member');
  const [newJoinedAt, setNewJoinedAt] = React.useState('');

  const [leavingMember, setLeavingMember] = React.useState<TripMember | null>(
    null
  );
  const [leaveTimestamp, setLeaveTimestamp] = React.useState('');

  const [editingUpiMember, setEditingUpiMember] =
    React.useState<TripMember | null>(null);
  const [upiDraft, setUpiDraft] = React.useState('');

  const [saving, setSaving] = React.useState(false);

  const actorName = activeMember?.display_name ?? 'Admin';
  const adminCount = members.filter((m) => m.role === 'admin').length;

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error('Please enter member name');
      return;
    }
    setSaving(true);
    try {
      await addTripMember(
        trip.id,
        {
          displayName: newName,
          upiId: newUpi,
          role: newRole,
          joinedAt: newJoinedAt
            ? new Date(newJoinedAt).toISOString()
            : new Date().toISOString(),
        },
        actorName
      );
      toast.success(`${newName.trim()} added to ${trip.name}`);
      setAddOpen(false);
      setNewName('');
      setNewUpi('');
      setNewRole('member');
      setNewJoinedAt('');
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add member');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmLeft(e: React.FormEvent) {
    e.preventDefault();
    if (!leavingMember) return;
    setSaving(true);
    try {
      const leftIso = leaveTimestamp
        ? new Date(leaveTimestamp).toISOString()
        : new Date().toISOString();
      await updateTripMember(
        trip.id,
        leavingMember.id,
        { left_at: leftIso, is_active: false },
        actorName,
        `Marked ${leavingMember.display_name} as left (${formatDateTimeReadable(
          leftIso
        )})`
      );
      toast.success(
        `${leavingMember.display_name} marked as left — excluded from subsequent expenses`
      );
      setLeavingMember(null);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleReactivate(member: TripMember) {
    try {
      await updateTripMember(
        trip.id,
        member.id,
        { left_at: null, is_active: true },
        actorName,
        `Reactivated ${member.display_name} on the trip`
      );
      toast.success(`${member.display_name} is active again`);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reactivate');
    }
  }

  async function handleToggleRole(member: TripMember) {
    const nextRole: MemberRole = member.role === 'admin' ? 'member' : 'admin';
    if (member.role === 'admin' && adminCount <= 1) {
      toast.error('At least one Trip Admin is required');
      return;
    }
    try {
      await updateTripMember(
        trip.id,
        member.id,
        { role: nextRole },
        actorName,
        `${
          nextRole === 'admin' ? 'Promoted' : 'Changed'
        } ${member.display_name} to ${nextRole}`
      );
      toast.success(`${member.display_name} is now ${nextRole}`);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update role');
    }
  }

  async function handleSaveUpi(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUpiMember) return;
    setSaving(true);
    try {
      await updateTripMember(
        trip.id,
        editingUpiMember.id,
        { upi_id: upiDraft.trim() || null },
        actorName,
        `Updated UPI ID for ${editingUpiMember.display_name}`
      );
      toast.success(`UPI ID updated for ${editingUpiMember.display_name}`);
      setEditingUpiMember(null);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update UPI');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 border-y border-white/15 bg-black/45 p-4 backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-white">
            Trip Companions ({members.length})
          </h3>
          <p className="text-xs text-white/60">
            Join &amp; leave timestamps automatically control expense
            eligibility.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onOpenInvite}>
            Share Invite Link
          </Button>
          {isAdmin && (
            <Button
              size="sm"
              onClick={() => {
                setNewJoinedAt(toDatetimeLocalValue(new Date().toISOString()));
                setAddOpen(true);
              }}
            >
              <UserPlus className="h-4 w-4" />
              Add Companion
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {members.map((member) => {
          const isSelf = activeMember?.id === member.id;
          const isLateJoiner =
            new Date(member.joined_at).toISOString().slice(0, 10) >
            trip.start_date;
          const canEditUpi = isAdmin || isSelf;

          return (
            <Card
              key={member.id}
              className={!member.is_active ? 'opacity-70' : undefined}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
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
                          variant={
                            member.role === 'admin' ? 'indigo' : 'secondary'
                          }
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
                        <span>
                          Joined {formatDateTimeReadable(member.joined_at)}
                        </span>
                        {isLateJoiner && (
                          <Badge variant="warning">Late Joiner</Badge>
                        )}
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
                    <span className="font-mono">
                      {member.upi_id || 'Not added'}
                    </span>
                    {canEditUpi && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingUpiMember(member);
                          setUpiDraft(member.upi_id ?? '');
                        }}
                        className="rounded p-1 text-white/50 hover:bg-white/10 hover:text-emerald-300 cursor-pointer"
                        title="Edit UPI ID"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleRole(member)}
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {member.role === 'admin' ? 'Make Member' : 'Make Admin'}
                      </Button>

                      {member.is_active ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setLeavingMember(member);
                            setLeaveTimestamp(
                              toDatetimeLocalValue(new Date().toISOString())
                            );
                          }}
                        >
                          <UserMinus className="h-3.5 w-3.5 text-amber-300" />
                          Mark Left
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleReactivate(member)}
                        >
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
        })}
      </div>

      {/* Add Companion Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Trip Companion"
        description="Set a custom join timestamp to model late joiners accurately."
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <label
              htmlFor="member-add-name"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Name *
            </label>
            <Input
              id="member-add-name"
              required
              placeholder="e.g., Priya"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="member-add-role"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Role
              </label>
              <Select
                id="member-add-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as MemberRole)}
              >
                <option value="member">Member</option>
                <option value="admin">Trip Admin</option>
              </Select>
            </div>
            <div>
              <label
                htmlFor="member-add-upi"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                UPI ID (Optional)
              </label>
              <Input
                id="member-add-upi"
                placeholder="priya@okicici"
                value={newUpi}
                onChange={(e) => setNewUpi(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="member-add-joined-at"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Joined At
            </label>
            <Input
              id="member-add-joined-at"
              type="datetime-local"
              value={newJoinedAt}
              onChange={(e) => setNewJoinedAt(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Adding...' : 'Add Companion'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Mark as Left Modal */}
      <Modal
        open={Boolean(leavingMember)}
        onClose={() => setLeavingMember(null)}
        title={`Mark ${leavingMember?.display_name ?? ''} as Left`}
        description="Expenses dated after this timestamp will automatically exclude them."
      >
        <form onSubmit={handleConfirmLeft} className="space-y-4">
          <div>
            <label
              htmlFor="member-leave-timestamp"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Departure Date & Time
            </label>
            <Input
              id="member-leave-timestamp"
              type="datetime-local"
              required
              value={leaveTimestamp}
              onChange={(e) => setLeaveTimestamp(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setLeavingMember(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="accent" disabled={saving}>
              Confirm Early Departure
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit UPI Modal */}
      <Modal
        open={Boolean(editingUpiMember)}
        onClose={() => setEditingUpiMember(null)}
        title={`UPI ID for ${editingUpiMember?.display_name ?? ''}`}
        description="Used to generate instant UPI deep links and QR codes at settlement."
      >
        <form onSubmit={handleSaveUpi} className="space-y-4">
          <div>
            <label
              htmlFor="member-upi-handle"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              UPI Handle
            </label>
            <Input
              id="member-upi-handle"
              placeholder="name@okaxis"
              value={upiDraft}
              onChange={(e) => setUpiDraft(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditingUpiMember(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              <Check className="h-4 w-4" />
              Save UPI ID
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
