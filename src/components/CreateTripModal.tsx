'use client';

import { ArrowRight, Calendar, MapPin, Plane, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { toast } from 'sonner';
import { CURRENCY_CONFIG, TRAVEL_MODE_META } from '@/lib/format';
import { createTrip, getLocalActorProfile } from '@/lib/trip-store';
import type { TravelMode } from '@/lib/types';
import { LocationAutocompleteInput } from './LocationAutocompleteInput';
import { Button } from './ui/button';
import { Modal } from './ui/dialog';
import { Input, Select } from './ui/input';

interface CreateTripModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateTripModal({ open, onClose }: CreateTripModalProps) {
  const router = useRouter();
  const today = React.useMemo(() => new Date().toISOString().slice(0, 10), []);
  const fourDaysLater = React.useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 4);
    return d.toISOString().slice(0, 10);
  }, []);

  const [name, setName] = React.useState('');
  const [origin, setOrigin] = React.useState('');
  const [destination, setDestination] = React.useState('');
  const [startDate, setStartDate] = React.useState(today);
  const [endDate, setEndDate] = React.useState(fourDaysLater);
  const [baseCurrency, setBaseCurrency] = React.useState('INR');
  const [travelMode, setTravelMode] = React.useState<TravelMode>('train');
  const [creatorName, setCreatorName] = React.useState('');
  const [creatorMobile, setCreatorMobile] = React.useState('');
  const [creatorEmail, setCreatorEmail] = React.useState('');
  const [creatorUpi, setCreatorUpi] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const saved = getLocalActorProfile();
    if (saved.displayName && saved.displayName !== 'Traveller') {
      setCreatorName((prev) => prev || saved.displayName);
    }
    if (saved.mobileNo) {
      setCreatorMobile((prev) => prev || saved.mobileNo || '');
    }
    if (saved.email) {
      setCreatorEmail((prev) => prev || saved.email);
    }
    if (saved.upiId) {
      setCreatorUpi((prev) => prev || saved.upiId);
    }
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      !name.trim() ||
      !origin.trim() ||
      !destination.trim() ||
      !creatorName.trim()
    ) {
      toast.error(
        'Please fill in trip name, origin, destination, and your name'
      );
      return;
    }
    if (endDate < startDate) {
      toast.error('End date cannot be earlier than start date');
      return;
    }

    setSubmitting(true);
    try {
      const tripId = await createTrip({
        name,
        origin,
        destination,
        startDate,
        endDate,
        baseCurrency,
        creatorName,
        creatorMobile,
        creatorEmail,
        creatorUpi,
        initialTravelMode: travelMode,
      });
      toast.success(`Trip "${name}" created!`);
      onClose();
      router.push(`/trips/${tripId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create trip');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Plan a New Group Trip"
      description="Origin & destination stops are created automatically—add intermediate stops anytime."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="create-trip-name"
            className="mb-1.5 block text-xs font-semibold text-white/75"
          >
            Trip Name *
          </label>
          <Input
            id="create-trip-name"
            placeholder="e.g., Goa Beach Escape or Spiti Valley Loop"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="create-trip-origin"
              className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-white/75"
            >
              <MapPin className="h-3.5 w-3.5 text-emerald-300" />
              Origin *
            </label>
            <LocationAutocompleteInput
              id="create-trip-origin"
              placeholder="e.g., Mumbai"
              value={origin}
              onValueChange={setOrigin}
              required
            />
          </div>
          <div>
            <label
              htmlFor="create-trip-destination"
              className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-white/75"
            >
              <MapPin className="h-3.5 w-3.5 text-amber-300" />
              Destination *
            </label>
            <LocationAutocompleteInput
              id="create-trip-destination"
              placeholder="e.g., Goa"
              value={destination}
              onValueChange={setDestination}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="create-trip-start-date"
              className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-white/75"
            >
              <Calendar className="h-3.5 w-3.5 text-white/50" />
              Start Date *
            </label>
            <Input
              id="create-trip-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label
              htmlFor="create-trip-end-date"
              className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-white/75"
            >
              <Calendar className="h-3.5 w-3.5 text-white/50" />
              End Date *
            </label>
            <Input
              id="create-trip-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="create-trip-currency"
              className="mb-1.5 block text-xs font-semibold text-white/75"
            >
              Base Currency
            </label>
            <Select
              id="create-trip-currency"
              value={baseCurrency}
              onChange={(e) => setBaseCurrency(e.target.value)}
            >
              {Object.entries(CURRENCY_CONFIG).map(([code, cfg]) => (
                <option key={code} value={code}>
                  {cfg.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label
              htmlFor="create-trip-mode"
              className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-white/75"
            >
              <Plane className="h-3.5 w-3.5 text-white/50" />
              Initial Travel Mode
            </label>
            <Select
              id="create-trip-mode"
              value={travelMode}
              onChange={(e) => setTravelMode(e.target.value as TravelMode)}
            >
              {Object.entries(TRAVEL_MODE_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="border-l-2 border-emerald-400/75 bg-white/[0.04] p-3.5 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-white/75">
            <User className="h-3.5 w-3.5 text-emerald-300" />
            Your Trip Profile (Admin)
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="create-trip-creator-name"
                className="mb-1 block text-xs font-medium text-white/65"
              >
                Your Name *
              </label>
              <Input
                id="create-trip-creator-name"
                placeholder="e.g., Aman"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                required
              />
            </div>
            <div>
              <label
                htmlFor="create-trip-creator-upi"
                className="mb-1 block text-xs font-medium text-white/65"
              >
                UPI ID (Optional, for QR payback)
              </label>
              <Input
                id="create-trip-creator-upi"
                placeholder="e.g., aman@okaxis"
                value={creatorUpi}
                onChange={(e) => setCreatorUpi(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Trip'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </Modal>
  );
}
