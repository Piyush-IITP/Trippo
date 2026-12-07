'use client';

import { ArrowRight, ExternalLink, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import * as React from 'react';
import { toast } from 'sonner';
import type { Settlement } from '@/lib/finance';
import { buildUpiUri, formatMoney } from '@/lib/format';
import { updateTripMember } from '@/lib/trip-store';
import type { Trip, TripMember } from '@/lib/types';
import { Button } from '../ui/button';
import { Modal } from '../ui/dialog';
import { Input } from '../ui/input';

interface UpiQrModalProps {
  open: boolean;
  onClose: () => void;
  trip: Trip;
  settlement: Settlement | null;
  fromMember: TripMember | null;
  toMember: TripMember | null;
  actorName: string;
  onSavedUpi: () => void;
}

export function UpiQrModal({
  open,
  onClose,
  trip,
  settlement,
  fromMember,
  toMember,
  actorName,
  onSavedUpi,
}: UpiQrModalProps) {
  const [upiHandle, setUpiHandle] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setUpiHandle(toMember?.upi_id ?? '');
  }, [toMember]);

  if (!settlement || !fromMember || !toMember) return null;

  const activeUpi = upiHandle.trim();
  const upiUri = activeUpi
    ? buildUpiUri({
        upiId: activeUpi,
        payeeName: toMember.display_name,
        amountMinor: settlement.amountMinor,
        tripName: trip.name,
        currency: trip.base_currency,
      })
    : '';

  async function handleSaveUpi(e: React.FormEvent) {
    e.preventDefault();
    if (!toMember || !activeUpi) return;
    setSaving(true);
    try {
      await updateTripMember(
        trip.id,
        toMember.id,
        { upi_id: activeUpi },
        actorName,
        `Added UPI ID for ${toMember.display_name}`
      );
      toast.success(`Saved UPI handle for ${toMember.display_name}`);
      onSavedUpi();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save UPI ID');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Settle via UPI"
      description="Scan with GPay, PhonePe, Paytm, or BHIM—or tap Pay via UPI on mobile."
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <span>{fromMember.display_name}</span>
            <ArrowRight className="h-4 w-4 text-teal-700" />
            <span>{toMember.display_name}</span>
          </div>
          <div className="font-mono text-xl font-extrabold text-teal-700 tabular-nums">
            {formatMoney(settlement.amountMinor, trip.base_currency)}
          </div>
        </div>

        <form onSubmit={handleSaveUpi} className="flex gap-2">
          <Input
            placeholder={`Enter ${toMember.display_name}'s UPI ID (e.g. name@okaxis)`}
            value={upiHandle}
            onChange={(e) => setUpiHandle(e.target.value)}
            className="font-mono text-xs"
          />
          {upiHandle.trim() !== (toMember.upi_id ?? '') && (
            <Button type="submit" size="sm" disabled={saving || !activeUpi}>
              Save
            </Button>
          )}
        </form>

        {toMember.upi_qr_data ? (
          <div className="flex flex-col items-center space-y-3 rounded-2xl border border-teal-200 bg-white p-5">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
              {toMember.display_name}&apos;s Uploaded Payment QR
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={toMember.upi_qr_data}
              alt={`${toMember.display_name} UPI QR`}
              className="h-48 w-48 rounded-xl border border-slate-200 object-contain p-1"
            />
            {toMember.upi_number && (
              <div className="font-mono text-xs font-semibold text-slate-700">
                UPI Number: {toMember.upi_number}
              </div>
            )}
            {upiUri && (
              <a
                href={upiUri}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
              >
                <ExternalLink className="h-4 w-4" />
                Pay via UPI App
              </a>
            )}
          </div>
        ) : upiUri ? (
          <div className="flex flex-col items-center space-y-4 rounded-2xl border border-teal-200 bg-white p-5">
            <QRCodeSVG value={upiUri} size={184} level="M" />
            <div className="text-center">
              <div className="font-mono text-xs font-semibold text-slate-700">
                {activeUpi}
              </div>
              {toMember.upi_number && (
                <div className="mt-0.5 font-mono text-[11px] text-slate-600">
                  UPI Number: {toMember.upi_number}
                </div>
              )}
              <div className="mt-0.5 text-[11px] text-slate-500">
                Payee: {toMember.display_name} • Amount:{' '}
                {formatMoney(settlement.amountMinor, trip.base_currency)}
              </div>
            </div>
            <a
              href={upiUri}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
            >
              <ExternalLink className="h-4 w-4" />
              Pay via UPI App
            </a>
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
            <QrCode className="mb-2 h-8 w-8 text-slate-400" />
            <p className="text-xs font-medium text-slate-600">
              Enter {toMember.display_name}&apos;s UPI ID above to generate an
              instant payment QR code and deep link.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
