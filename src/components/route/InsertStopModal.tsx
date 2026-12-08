'use client';

import * as React from 'react';
import { TRAVEL_MODE_META } from '@/lib/format';
import type { TravelMode } from '@/lib/types';
import { LocationAutocompleteInput } from '../LocationAutocompleteInput';
import { Button } from '../ui/button';
import { Modal } from '../ui/dialog';
import { Input, Select } from '../ui/input';

interface InsertStopModalProps {
  open: boolean;
  onClose: () => void;
  prevStopName?: string;
  nextStopName?: string;
  newStopName: string;
  setNewStopName: (v: string) => void;
  newIncomingMode: TravelMode;
  setNewIncomingMode: (v: TravelMode) => void;
  newNextMode: TravelMode;
  setNewNextMode: (v: TravelMode) => void;
  newArrival: string;
  setNewArrival: (v: string) => void;
  newDeparture: string;
  setNewDeparture: (v: string) => void;
  newDuration: string;
  setNewDuration: (v: string) => void;
  newNotes: string;
  setNewNotes: (v: string) => void;
  saving: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

/** Modal dialog for inserting a stop between existing stops or appending to the end of the route. */
export function InsertStopModal({
  open,
  onClose,
  prevStopName,
  nextStopName,
  newStopName,
  setNewStopName,
  newIncomingMode,
  setNewIncomingMode,
  newNextMode,
  setNewNextMode,
  newArrival,
  setNewArrival,
  newDeparture,
  setNewDeparture,
  newDuration,
  setNewDuration,
  newNotes,
  setNewNotes,
  saving,
  onSubmit,
}: InsertStopModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        nextStopName
          ? `Insert Stop Between ${prevStopName} & ${nextStopName}`
          : `Add Stop After ${prevStopName ?? 'Route'}`
      }
      description="Stop order and connecting travel legs update atomically for everyone."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="stop-insert-name"
            className="mb-1 block text-xs font-semibold text-white/75"
          >
            City / Stop Name *
          </label>
          <LocationAutocompleteInput
            id="stop-insert-name"
            required
            placeholder="e.g., Ajmer"
            value={newStopName}
            onValueChange={setNewStopName}
          />
        </div>

        <div
          className={`grid gap-3 ${
            nextStopName ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          <div>
            <label
              htmlFor="stop-insert-incoming-mode"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Travel Mode ({prevStopName} → New Stop)
            </label>
            <Select
              id="stop-insert-incoming-mode"
              value={newIncomingMode}
              onChange={(e) => setNewIncomingMode(e.target.value as TravelMode)}
            >
              {Object.entries(TRAVEL_MODE_META).map(([k, meta]) => (
                <option key={k} value={k}>
                  {meta.label}
                </option>
              ))}
            </Select>
          </div>

          {nextStopName && (
            <div>
              <label
                htmlFor="stop-insert-next-mode"
                className="mb-1 block text-xs font-semibold text-white/75"
              >
                Next Leg Mode (New Stop → {nextStopName})
              </label>
              <Select
                id="stop-insert-next-mode"
                value={newNextMode}
                onChange={(e) => setNewNextMode(e.target.value as TravelMode)}
              >
                {Object.entries(TRAVEL_MODE_META).map(([k, meta]) => (
                  <option key={k} value={k}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="stop-insert-arrival"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Arrival (Optional)
            </label>
            <Input
              id="stop-insert-arrival"
              type="datetime-local"
              value={newArrival}
              onChange={(e) => setNewArrival(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="stop-insert-departure"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Departure (Optional)
            </label>
            <Input
              id="stop-insert-departure"
              type="datetime-local"
              value={newDeparture}
              onChange={(e) => setNewDeparture(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="stop-insert-duration"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Stay (Hours)
            </label>
            <Input
              id="stop-insert-duration"
              type="number"
              step="0.5"
              min="0"
              placeholder="e.g., 4"
              value={newDuration}
              onChange={(e) => setNewDuration(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="stop-insert-notes"
              className="mb-1 block text-xs font-semibold text-white/75"
            >
              Notes
            </label>
            <Input
              id="stop-insert-notes"
              placeholder="e.g., Quick lunch & Dargah visit"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Inserting...' : 'Save Stop'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
