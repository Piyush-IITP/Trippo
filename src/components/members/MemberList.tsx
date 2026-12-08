'use client';

import { UserPlus } from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import { formatDateTimeReadable, toDatetimeLocalValue } from '@/lib/format';
import { addTripMember, updateTripMember } from '@/lib/trip-store';
import type { MemberRole, Trip, TripMember } from '@/lib/types';
import { Button } from '../ui/button';
import { MemberCard } from './MemberCard';
import { MemberModals } from './MemberModals';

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
        {members.map((member) => (
          <MemberCard
            key={member.id}
            trip={trip}
            member={member}
            isSelf={activeMember?.id === member.id}
            isAdmin={isAdmin}
            onEditUpi={() => {
              setEditingUpiMember(member);
              setUpiDraft(member.upi_id ?? '');
            }}
            onToggleRole={() => void handleToggleRole(member)}
            onMarkLeft={() => {
              setLeavingMember(member);
              setLeaveTimestamp(toDatetimeLocalValue(new Date().toISOString()));
            }}
            onReactivate={() => void handleReactivate(member)}
          />
        ))}
      </div>

      <MemberModals
        addOpen={addOpen}
        onCloseAdd={() => setAddOpen(false)}
        newName={newName}
        setNewName={setNewName}
        newRole={newRole}
        setNewRole={setNewRole}
        newUpi={newUpi}
        setNewUpi={setNewUpi}
        newJoinedAt={newJoinedAt}
        setNewJoinedAt={setNewJoinedAt}
        onAddMember={handleAddMember}
        leavingMember={leavingMember}
        onCloseLeave={() => setLeavingMember(null)}
        leaveTimestamp={leaveTimestamp}
        setLeaveTimestamp={setLeaveTimestamp}
        onConfirmLeft={handleConfirmLeft}
        editingUpiMember={editingUpiMember}
        onCloseUpi={() => setEditingUpiMember(null)}
        upiDraft={upiDraft}
        setUpiDraft={setUpiDraft}
        onSaveUpi={handleSaveUpi}
        saving={saving}
      />
    </div>
  );
}
