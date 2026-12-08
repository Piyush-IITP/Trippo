'use client';

import { Check, Copy, ExternalLink, QrCode } from 'lucide-react';
import Image from 'next/image';
import { QRCodeSVG } from 'qrcode.react';
import * as React from 'react';
import type { Settlement } from '@/lib/finance';
import { formatMoney } from '@/lib/format';
import type { Trip, TripMember } from '@/lib/types';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface UpiPaymentSectionProps {
  trip: Trip;
  settlement: Settlement | null;
  toMember: TripMember;
  upiHandle: string;
  setUpiHandle: (value: string) => void;
  upiNumber: string;
  setUpiNumber: (value: string) => void;
  activeUpi: string;
  activeUpiNumber: string;
  upiUri: string;
  saving: boolean;
  copiedKey: string | null;
  onCopy: (key: string, label: string, value: string) => void;
  onSaveUpi: (e: React.FormEvent) => void;
  onSwitchToBank: () => void;
}

/** Renders UPI handle/number editing plus uploaded or dynamically generated QR & deep link. */
export function UpiPaymentSection({
  trip,
  settlement,
  toMember,
  upiHandle,
  setUpiHandle,
  upiNumber,
  setUpiNumber,
  activeUpi,
  activeUpiNumber,
  upiUri,
  saving,
  copiedKey,
  onCopy,
  onSaveUpi,
  onSwitchToBank,
}: UpiPaymentSectionProps) {
  return (
    <div className="space-y-4">
      <form onSubmit={onSaveUpi} className="space-y-2">
        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            placeholder="UPI ID (e.g. name@okaxis)"
            aria-label="UPI ID"
            value={upiHandle}
            onChange={(e) => setUpiHandle(e.target.value)}
            className="font-mono text-xs"
          />
          <Input
            placeholder="UPI mobile number (optional)"
            aria-label="UPI mobile number"
            value={upiNumber}
            onChange={(e) => setUpiNumber(e.target.value)}
            className="font-mono text-xs"
          />
        </div>
        {(upiHandle.trim() !== (toMember.upi_id ?? '') ||
          upiNumber.trim() !== (toMember.upi_number ?? '')) && (
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? 'Saving...' : 'Save UPI Details'}
          </Button>
        )}
      </form>

      {toMember.upi_qr_data ? (
        <div className="flex flex-col items-center space-y-3 border border-white/15 bg-white/[0.04] p-5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
            {toMember.display_name}&apos;s Uploaded Payment QR
          </span>
          {/* Pure white pad behind QR code ensures reliable camera scanning */}
          <div
            className="rounded-xl p-2"
            style={{ backgroundColor: '#ffffff' }}
          >
            <Image
              src={toMember.upi_qr_data}
              alt={`${toMember.display_name} UPI QR`}
              width={176}
              height={176}
              unoptimized
              className="h-44 w-44 object-contain"
            />
          </div>
          {activeUpi && (
            <button
              type="button"
              onClick={() => onCopy('upi-id', 'UPI ID', activeUpi)}
              className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-white hover:text-emerald-300 cursor-pointer"
            >
              <span>{activeUpi}</span>
              {copiedKey === 'upi-id' ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-white/55" />
              )}
            </button>
          )}
          {toMember.upi_number && (
            <button
              type="button"
              onClick={() =>
                onCopy('upi-num', 'UPI Number', toMember.upi_number ?? '')
              }
              className="inline-flex items-center gap-1.5 font-mono text-xs text-white/80 hover:text-emerald-300 cursor-pointer"
            >
              <span>UPI No: {toMember.upi_number}</span>
              {copiedKey === 'upi-num' ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-white/55" />
              )}
            </button>
          )}
          {upiUri && (
            <a
              href={upiUri}
              className="btn-tactile inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/80 bg-[#061824]/80 px-4 text-sm font-bold text-white backdrop-blur-md shadow-[0_0_16px_rgba(34,211,238,0.28),inset_0_0_12px_rgba(34,211,238,0.12)] transition-all hover:-translate-y-0.5 hover:border-cyan-300 hover:bg-cyan-400/18 hover:shadow-[0_0_24px_rgba(34,211,238,0.48)]"
            >
              <ExternalLink className="h-4 w-4 text-cyan-300" />
              Pay via UPI App
            </a>
          )}
        </div>
      ) : upiUri ? (
        <div className="flex flex-col items-center space-y-4 border border-white/15 bg-white/[0.04] p-5">
          <div
            className="rounded-xl p-3"
            style={{ backgroundColor: '#ffffff' }}
          >
            <QRCodeSVG value={upiUri} size={176} level="M" />
          </div>
          <div className="space-y-1 text-center">
            <button
              type="button"
              onClick={() => onCopy('upi-id', 'UPI ID', activeUpi)}
              className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-white hover:text-emerald-300 cursor-pointer"
            >
              <span>{activeUpi}</span>
              {copiedKey === 'upi-id' ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-white/55" />
              )}
            </button>
            {activeUpiNumber && (
              <div>
                <button
                  type="button"
                  onClick={() =>
                    onCopy('upi-num', 'UPI Number', activeUpiNumber)
                  }
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] text-white/75 hover:text-emerald-300 cursor-pointer"
                >
                  <span>UPI No: {activeUpiNumber}</span>
                  {copiedKey === 'upi-num' ? (
                    <Check className="h-3 w-3 text-emerald-300" />
                  ) : (
                    <Copy className="h-3 w-3 text-white/50" />
                  )}
                </button>
              </div>
            )}
            <div className="text-[11px] text-white/55">
              Payee: {toMember.display_name}
              {settlement
                ? ` • Amount: ${formatMoney(
                    settlement.amountMinor,
                    trip.base_currency
                  )}`
                : ''}
            </div>
          </div>
          <a
            href={upiUri}
            className="btn-tactile inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/80 bg-[#061824]/80 px-4 text-sm font-bold text-white backdrop-blur-md shadow-[0_0_16px_rgba(34,211,238,0.28),inset_0_0_12px_rgba(34,211,238,0.12)] transition-all hover:-translate-y-0.5 hover:border-cyan-300 hover:bg-cyan-400/18 hover:shadow-[0_0_24px_rgba(34,211,238,0.48)]"
          >
            <ExternalLink className="h-4 w-4 text-cyan-300" />
            Pay via UPI App
          </a>
        </div>
      ) : (
        <div className="flex flex-col items-center border border-dashed border-white/20 bg-white/[0.03] p-6 text-center">
          <QrCode className="mb-2 h-8 w-8 text-white/40" />
          <p className="text-xs font-medium text-white/65">
            Enter {toMember.display_name}&apos;s UPI ID above to generate an
            instant payment QR code and deep link, or switch to{' '}
            <button
              type="button"
              onClick={onSwitchToBank}
              className="text-emerald-300 underline hover:text-emerald-200 cursor-pointer"
            >
              Bank Transfer
            </button>
            .
          </p>
        </div>
      )}
    </div>
  );
}
