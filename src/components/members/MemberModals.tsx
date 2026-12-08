'use client';

import { Check } from 'lucide-react';
import * as React from 'react';
import type { MemberRole, TripMember } from '@/lib/types';
import { Button } from '../ui/button';
import { Modal } from '../ui/dialog';
import { Input, Select } from '../ui/input';

interface MemberModalsProps {
  addOpen: boolean;
  onCloseAdd: () => void;
  newName: string;
  setNewName: (v: string) => void;
  newRole: MemberRole;
  setNewRole: (v: MemberRole) => void;
  newUpi: string;
  setNewUpi: (v: string) => void;
  newJoinedAt: string;
  setNewJoinedAt: (v: string) => void;
  onAddMember: (e: React.FormEvent) => void;
  leavingMember: TripMember | null;
  onCloseLeave: () => void;
  leaveTimestamp: string;
  setLeaveTimestamp: (v: string) => void;
  onConfirmLeft: (e: React.FormEvent) => void;
  editingUpiMember: TripMember | null;
  onCloseUpi: () => void;
  upiDraft: string;
  setUpiDraft: (v: string) => void;
  onSaveUpi: (e: React.FormEvent) => void;
  saving: boolean;
}

export function MemberModals({
  addOpen,
  onCloseAdd,
  newName,
  setNewName,
  newRole,
  setNewRole,
  newUpi,
  setNewUpi,
  newJoinedAt,
  setNewJoinedAt,
  onAddMember,
  leavingMember,
  onCloseLeave,
  leaveTimestamp,
  setLeaveTimestamp,
  onConfirmLeft,
  editingUpiMember,
  onCloseUpi,
  upiDraft,
  setUpiDraft,
  onSaveUpi,
  saving,
}: MemberModalsProps) {
  return (
    <>
      <Modal
        open={addOpen}
        onClose={onCloseAdd}
        title="Add Trip Companion"
        description="Set a custom join timestamp to model late joiners accurately."
      >
        <form onSubmit={onAddMember} className="space-y-4">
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
            <Button type="button" variant="ghost" onClick={onCloseAdd}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Adding...' : 'Add Companion'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(leavingMember)}
        onClose={onCloseLeave}
        title={`Mark ${leavingMember?.display_name ?? ''} as Left`}
        description="Expenses dated after this timestamp will automatically exclude them."
      >
        <form onSubmit={onConfirmLeft} className="space-y-4">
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
            <Button type="button" variant="ghost" onClick={onCloseLeave}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" disabled={saving}>
              Confirm Early Departure
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingUpiMember)}
        onClose={onCloseUpi}
        title={`UPI ID for ${editingUpiMember?.display_name ?? ''}`}
        description="Used to generate instant UPI deep links and QR codes at settlement."
      >
        <form onSubmit={onSaveUpi} className="space-y-4">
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
            <Button type="button" variant="ghost" onClick={onCloseUpi}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              <Check className="h-4 w-4" />
              Save UPI ID
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
