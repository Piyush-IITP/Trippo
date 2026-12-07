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
        <div className="flex items-center justify-between border border-white/15 bg-white/[0.04] p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <span>{fromMember.display_name}</span>
            <ArrowRight className="h-4 w-4 text-emerald-300" />
            <span>{toMember.display_name}</span>
          </div>
          <div className="font-mono text-xl font-extrabold text-emerald-300 tabular-nums">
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
          <div className="flex flex-col items-center space-y-3 border border-white/15 bg-white/[0.04] p-5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
              {toMember.display_name}&apos;s Uploaded Payment QR
            </span>
            {/* Keep pure white pad strictly behind QR code so mobile cameras scan reliably */}
            <div className="rounded-xl bg-white p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={toMember.upi_qr_data}
                alt={`${toMember.display_name} UPI QR`}
                className="h-44 w-44 object-contain"
              />
            </div>
            {toMember.upi_number && (
              <div className="font-mono text-xs font-semibold text-white/80">
                UPI Number: {toMember.upi_number}
              </div>
            )}
            {upiUri && (
              <a
                href={upiUri}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-neutral-950 transition-colors hover:bg-neutral-100"
              >
                <ExternalLink className="h-4 w-4" />
                Pay via UPI App
              </a>
            )}
          </div>
        ) : upiUri ? (
          <div className="flex flex-col items-center space-y-4 border border-white/15 bg-white/[0.04] p-5">
            <div className="rounded-xl bg-white p-3">
              <QRCodeSVG value={upiUri} size={176} level="M" />
            </div>
            <div className="text-center">
              <div className="font-mono text-xs font-semibold text-white">
                {activeUpi}
              </div>
              {toMember.upi_number && (
                <div className="mt-0.5 font-mono text-[11px] text-white/70">
                  UPI Number: {toMember.upi_number}
                </div>
              )}
              <div className="mt-0.5 text-[11px] text-white/55">
                Payee: {toMember.display_name} • Amount:{' '}
                {formatMoney(settlement.amountMinor, trip.base_currency)}
              </div>
            </div>
            <a
              href={upiUri}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-neutral-950 transition-colors hover:bg-neutral-100"
            >
              <ExternalLink className="h-4 w-4" />
              Pay via UPI App
            </a>
          </div>
        ) : (
          <div className="flex flex-col items-center border border-dashed border-white/20 bg-white/[0.03] p-6 text-center">
            <QrCode className="mb-2 h-8 w-8 text-white/40" />
            <p className="text-xs font-medium text-white/65">
              Enter {toMember.display_name}&apos;s UPI ID above to generate an
              instant payment QR code and deep link.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
