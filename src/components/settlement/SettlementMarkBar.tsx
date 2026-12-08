'use client';

import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { type Settlement, toMinorUnits } from '@/lib/finance';
import { formatMoney } from '@/lib/format';
import { markSettlementPaid } from '@/lib/trip-store';
import type { Trip, TripMember } from '@/lib/types';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface SettlementMarkBarProps {
  trip: Trip;
  settlement: Settlement;
  fromMember: TripMember;
  toMember: TripMember;
  actorName: string;
  payTab: 'upi' | 'bank';
  partialAmountInput: string;
  setPartialAmountInput: (value: string) => void;
  saving: boolean;
  setSaving: (saving: boolean) => void;
  onSettled: () => void;
  onClose: () => void;
}

/** Bottom bar allowing full or partial manual settlement confirmation. */
export function SettlementMarkBar({
  trip,
  settlement,
  fromMember,
  toMember,
  actorName,
  payTab,
  partialAmountInput,
  setPartialAmountInput,
  saving,
  setSaving,
  onSettled,
  onClose,
}: SettlementMarkBarProps) {
  async function handleMarkSettled() {
    let amountToRecord = settlement.amountMinor;
    try {
      const parsed = toMinorUnits(partialAmountInput || '0');
      if (parsed > 0) amountToRecord = parsed;
    } catch {
      toast.error('Enter a valid positive settlement amount');
      return;
    }

    setSaving(true);
    try {
      await markSettlementPaid({
        tripId: trip.id,
        fromMember,
        toMember,
        amountMinor: amountToRecord,
        actorName,
        method: payTab === 'bank' ? 'Bank Transfer' : 'UPI',
      });
      toast.success(
        `Recorded ${formatMoney(
          amountToRecord,
          trip.base_currency
        )} paid: ${fromMember.display_name} → ${toMember.display_name}`
      );
      onSettled();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to mark settlement paid'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/15 pt-4">
      <div className="flex items-center gap-2">
        <label
          htmlFor="settlement-partial-amount"
          className="text-xs text-white/60"
        >
          Amount settled:
        </label>
        <Input
          id="settlement-partial-amount"
          type="number"
          step="0.01"
          min="0.01"
          value={partialAmountInput}
          onChange={(e) => setPartialAmountInput(e.target.value)}
          className="h-8 w-28 text-right font-mono text-xs"
        />
      </div>
      <Button
        type="button"
        size="sm"
        disabled={saving}
        onClick={() => void handleMarkSettled()}
      >
        <Check className="h-3.5 w-3.5" />
        {saving ? 'Recording...' : 'Mark Settled'}
      </Button>
    </div>
  );
}
