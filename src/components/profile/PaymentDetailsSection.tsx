'use client';

import { Landmark, QrCode, Trash2, Upload, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import { ProfileFieldRow } from './ProfileHelpers';

interface PaymentDetailsSectionProps {
  upiId: string;
  setUpiId: (val: string) => void;
  upiNumber: string;
  setUpiNumber: (val: string) => void;
  bankAccountName: string;
  setBankAccountName: (val: string) => void;
  bankName: string;
  setBankName: (val: string) => void;
  bankAccountNumber: string;
  setBankAccountNumber: (val: string) => void;
  bankIfsc: string;
  setBankIfsc: (val: string) => void;
  upiQrData: string | null;
  onClearQr: () => void;
  qrInputRef: React.RefObject<HTMLInputElement | null>;
  onQrUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function PaymentDetailsSection({
  upiId,
  setUpiId,
  upiNumber,
  setUpiNumber,
  bankAccountName,
  setBankAccountName,
  bankName,
  setBankName,
  bankAccountNumber,
  setBankAccountNumber,
  bankIfsc,
  setBankIfsc,
  upiQrData,
  onClearQr,
  qrInputRef,
  onQrUpload,
}: PaymentDetailsSectionProps) {
  return (
    <>
      <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
            <Landmark className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white sm:text-lg">
              Payment &amp; Settlement Details
            </h1>
            <p className="text-xs text-white/60">
              Add your UPI ID, UPI number, bank details, and QR image for group
              settlements.
            </p>
          </div>
        </div>

        <Link
          href="/trips"
          aria-label="Back to trips"
          title="Close & return to trips"
          className="rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </Link>
      </div>

      <div className="divide-y divide-white/10">
        <ProfileFieldRow label="UPI ID">
          <input
            type="text"
            aria-label="UPI ID"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="e.g. yourname@okaxis"
            className="w-full bg-transparent font-mono text-left text-sm font-medium text-white placeholder:font-sans placeholder:text-white/35 focus:outline-none sm:text-right"
          />
        </ProfileFieldRow>

        <ProfileFieldRow label="UPI Number">
          <input
            type="tel"
            inputMode="numeric"
            aria-label="UPI Number"
            value={upiNumber}
            onChange={(e) => setUpiNumber(e.target.value)}
            placeholder="e.g. 9876543210"
            className="w-full bg-transparent font-mono text-left text-sm font-medium text-white placeholder:font-sans placeholder:text-white/35 focus:outline-none sm:text-right"
          />
        </ProfileFieldRow>

        <ProfileFieldRow label="Account Holder Name">
          <input
            type="text"
            aria-label="Account Holder Name"
            value={bankAccountName}
            onChange={(e) => setBankAccountName(e.target.value)}
            placeholder="Full name on bank account"
            className="w-full bg-transparent text-left text-sm font-medium text-white placeholder:text-white/35 focus:outline-none sm:text-right"
          />
        </ProfileFieldRow>

        <ProfileFieldRow label="Bank Name">
          <input
            type="text"
            aria-label="Bank Name"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            placeholder="e.g. HDFC Bank / SBI"
            className="w-full bg-transparent text-left text-sm font-medium text-white placeholder:text-white/35 focus:outline-none sm:text-right"
          />
        </ProfileFieldRow>

        <ProfileFieldRow label="Bank Account Number">
          <input
            type="text"
            inputMode="numeric"
            aria-label="Bank Account Number"
            value={bankAccountNumber}
            onChange={(e) => setBankAccountNumber(e.target.value)}
            placeholder="Add account number"
            className="w-full bg-transparent font-mono text-left text-sm font-medium text-white placeholder:font-sans placeholder:text-white/35 focus:outline-none sm:text-right"
          />
        </ProfileFieldRow>

        <ProfileFieldRow label="IFSC Code">
          <input
            type="text"
            aria-label="IFSC Code"
            value={bankIfsc}
            onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
            placeholder="e.g. HDFC0001234"
            className="w-full bg-transparent font-mono text-left text-sm font-medium uppercase text-white placeholder:font-sans placeholder:normal-case placeholder:text-white/35 focus:outline-none sm:text-right"
          />
        </ProfileFieldRow>
      </div>

      {/* Upload UPI QR Image */}
      <div className="mt-5 border border-white/15 bg-white/[0.04] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-emerald-300" />
            <span className="text-xs font-semibold text-white">
              Upload UPI QR Image
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => qrInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              {upiQrData ? 'Replace QR' : 'Upload UPI QR'}
            </Button>
            {upiQrData && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label="Remove uploaded UPI QR"
                onClick={onClearQr}
                className="text-rose-300 hover:bg-rose-500/15 hover:text-rose-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
          <input
            ref={qrInputRef}
            type="file"
            accept="image/*"
            onChange={onQrUpload}
            className="hidden"
          />
        </div>

        {upiQrData && (
          <div className="mt-3 flex items-center gap-4 border-t border-white/10 pt-3">
            <Image
              src={upiQrData}
              alt="Uploaded UPI QR code"
              width={96}
              height={96}
              unoptimized
              style={{ backgroundColor: '#ffffff' }}
              className="h-24 w-24 rounded-lg border border-white/25 p-1 object-contain"
            />
            <div className="text-xs text-white/75">
              <div className="font-semibold text-white">UPI QR Ready</div>
              <p className="mt-0.5 text-[11px] text-white/55">
                Trip companions can scan this QR directly inside the Settlement
                Pay / QR modal.
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
