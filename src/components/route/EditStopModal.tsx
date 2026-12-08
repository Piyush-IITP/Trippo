'use client';

import * as React from 'react';
import type { RouteStop } from '@/lib/types';
import { LocationAutocompleteInput } from '../LocationAutocompleteInput';
import { Button } from '../ui/button';
import { Modal } from '../ui/dialog';
import { Input, Textarea } from '../ui/input';

interface EditStopModalProps {
  editingStop: RouteStop | null;
  onClose: () => void;
  editName: string;
  setEditName: (v: string) => void;
  editArrival: string;
  setEditArrival: (v: string) => void;
  editDeparture: string;
  setEditDeparture: (v: string) => void;
  editDuration: string;
  setEditDuration: (v: string) => void;
  editNotes: string;
  setEditNotes: (v: string) => void;
  saving: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

/** Modal dialog for editing an existing stop's name, timing, stay length, and notes. */
export function EditStopModal({
  editingStop,
  onClose,
  editName,
  setEditName,
  editArrival,
  setEditArrival,
  editDeparture,
  setEditDeparture,
  editDuration,
  setEditDuration,
  editNotes,
  setEditNotes,
  saving,
  onSubmit,
}: EditStopModalProps) {
  return (
    <Modal
      open={Boolean(editingStop)}
      onClose={onClose}
      title={`Edit Stop: ${editingStop?.name ?? ''}`}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="stop-edit-name"
            className="mb-1 block text-xs font-semibold text-white/75"
          >
            Stop Name *
          </label>
          <LocationAutocompleteInput
            id="stop-edit-name"
            required
            value={editName}
            onValueChange={setEditName}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="stop-edit-arrival"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Arrival Date &amp; Time
            </label>
            <Input
              id="stop-edit-arrival"
              type="datetime-local"
              value={editArrival}
              onChange={(e) => setEditArrival(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="stop-edit-departure"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Departure Date &amp; Time
            </label>
            <Input
              id="stop-edit-departure"
              type="datetime-local"
              value={editDeparture}
              onChange={(e) => setEditDeparture(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="stop-edit-duration"
            className="mb-1 block text-xs font-semibold text-white/75"
          >
            Duration of Stay (Hours)
          </label>
          <Input
            id="stop-edit-duration"
            type="number"
            step="0.5"
            min="0"
            value={editDuration}
            onChange={(e) => setEditDuration(e.target.value)}
          />
        </div>

        <div>
          <label
            htmlFor="stop-edit-notes"
            className="mb-1 block text-xs font-semibold text-white/75"
          >
            Notes &amp; Booking Info
          </label>
          <Textarea
            id="stop-edit-notes"
            placeholder="Train number, hotel check-in details, must-visit spots..."
            value={editNotes}
            onChange={(e) => setEditNotes(e.target.value)}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
