'use client';

import {
  ArrowRight,
  Building2,
  Check,
  Copy,
  ExternalLink,
  Pencil,
  QrCode,
  Smartphone,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import * as React from 'react';
import { toast } from 'sonner';
import type { Settlement } from '@/lib/finance';
import { buildUpiUri, formatMoney } from '@/lib/format';
import { toMinorUnits } from '@/lib/finance';
import { markSettlementPaid, updateTripMember } from '@/lib/trip-store';
import type { Trip, TripMember } from '@/lib/types';
import { Button } from '../ui/button';
import { Modal } from '../ui/dialog';
import { Input } from '../ui/input';

interface UpiQrModalProps {
  open: boolean;
  onClose: () => void;
  trip: Trip;
  settlement: Settlement | null;
  fromMember?: TripMember | null;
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
  const [payTab, setPayTab] = React.useState<'upi' | 'bank'>('upi');
  const [upiHandle, setUpiHandle] = React.useState('');
  const [upiNumber, setUpiNumber] = React.useState('');
  const [bankHolder, setBankHolder] = React.useState('');
  const [bankName, setBankName] = React.useState('');
  const [bankAccount, setBankAccount] = React.useState('');
  const [bankIfsc, setBankIfsc] = React.useState('');
  const [editingBank, setEditingBank] = React.useState(false);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const [partialAmountInput, setPartialAmountInput] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setUpiHandle(toMember?.upi_id ?? '');
    setUpiNumber(toMember?.upi_number ?? '');
    setBankHolder(toMember?.bank_account_name ?? '');
    setBankName(toMember?.bank_name ?? '');
    setBankAccount(toMember?.bank_account_number ?? '');
    setBankIfsc(toMember?.bank_ifsc ?? '');
    setEditingBank(false);
    setPartialAmountInput(
      settlement ? (settlement.amountMinor / 100).toFixed(2) : ''
    );

    const hasUpi = Boolean(
      toMember?.upi_id || toMember?.upi_qr_data || toMember?.upi_number
    );
    const hasBank = Boolean(
      toMember?.bank_account_number || toMember?.bank_ifsc
    );
    setPayTab(!hasUpi && hasBank ? 'bank' : 'upi');
  }, [toMember, settlement]);

  if (!toMember) return null;

  const activeUpi = upiHandle.trim();
  const activeUpiNumber = upiNumber.trim();
  const hasBankDetails = Boolean(
    toMember.bank_account_number || toMember.bank_ifsc || toMember.bank_name
  );
  const upiUri = activeUpi
    ? buildUpiUri({
        upiId: activeUpi,
        payeeName: toMember.display_name,
        amountMinor: settlement?.amountMinor,
        tripName: trip.name,
        currency: trip.base_currency,
      })
    : '';

  async function handleCopy(key: string, label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success(`${label} copied`);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      toast.error(`Unable to copy ${label.toLowerCase()}`);
    }
  }

  async function handleSaveUpi(e: React.FormEvent) {
    e.preventDefault();
    if (!toMember) return;
    setSaving(true);
    try {
      await updateTripMember(
        trip.id,
        toMember.id,
        {
          upi_id: activeUpi || null,
          upi_number: activeUpiNumber || null,
        },
        actorName,
        `Updated UPI payment details for ${toMember.display_name}`
      );
      toast.success(`Saved UPI details for ${toMember.display_name}`);
      onSavedUpi();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save UPI ID');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveBank(e: React.FormEvent) {
    e.preventDefault();
    if (!toMember) return;
    setSaving(true);
    try {
      await updateTripMember(
        trip.id,
        toMember.id,
        {
          bank_account_name: bankHolder.trim() || null,
          bank_name: bankName.trim() || null,
          bank_account_number: bankAccount.trim() || null,
          bank_ifsc: bankIfsc.trim().toUpperCase() || null,
        },
        actorName,
        `Updated bank transfer details for ${toMember.display_name}`
      );
      toast.success(`Saved bank details for ${toMember.display_name}`);
      setEditingBank(false);
      onSavedUpi();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save bank details'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        settlement
          ? `Pay ${toMember.display_name}`
          : `${toMember.display_name}'s Payment Options`
      }
      description="Pay via UPI QR, UPI ID / number, or direct NEFT / IMPS bank transfer."
    >
      <div className="space-y-4">
        {settlement && fromMember ? (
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
        ) : (
          <div className="flex items-center justify-between border border-white/15 bg-white/[0.04] px-4 py-3 text-xs text-white/75">
            <span>Recipient</span>
            <span className="font-semibold text-white">
              {toMember.display_name}
            </span>
          </div>
        )}

        {/* Payment Method Tabs: UPI QR vs Bank Transfer */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] p-1">
          <button
            type="button"
            onClick={() => setPayTab('upi')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
              payTab === 'upi'
                ? 'border border-cyan-400/80 bg-[#061824]/85 text-white shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            UPI / QR Code
          </button>
          <button
            type="button"
            onClick={() => setPayTab('bank')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
              payTab === 'bank'
                ? 'border border-cyan-400/80 bg-[#061824]/85 text-white shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            Bank Transfer
          </button>
        </div>

        {payTab === 'upi' ? (
          <div className="space-y-4">
            <form onSubmit={handleSaveUpi} className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  placeholder={`UPI ID (e.g. name@okaxis)`}
                  value={upiHandle}
                  onChange={(e) => setUpiHandle(e.target.value)}
                  className="font-mono text-xs"
                />
                <Input
                  placeholder={`UPI mobile number (optional)`}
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
                {/* Keep pure white pad strictly behind QR code so mobile cameras scan reliably */}
                <div
                  className="rounded-xl p-2"
                  style={{ backgroundColor: '#ffffff' }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={toMember.upi_qr_data}
                    alt={`${toMember.display_name} UPI QR`}
                    className="h-44 w-44 object-contain"
                  />
                </div>
                {activeUpi && (
                  <button
                    type="button"
                    onClick={() => handleCopy('upi-id', 'UPI ID', activeUpi)}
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
                      handleCopy(
                        'upi-num',
                        'UPI Number',
                        toMember.upi_number ?? ''
                      )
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
                <div className="text-center space-y-1">
                  <button
                    type="button"
                    onClick={() => handleCopy('upi-id', 'UPI ID', activeUpi)}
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
                          handleCopy('upi-num', 'UPI Number', activeUpiNumber)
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
                  Enter {toMember.display_name}&apos;s UPI ID above to generate
                  an instant payment QR code and deep link, or switch to{' '}
                  <button
                    type="button"
                    onClick={() => setPayTab('bank')}
                    className="underline text-emerald-300 hover:text-emerald-200 cursor-pointer"
                  >
                    Bank Transfer
                  </button>
                  .
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {hasBankDetails && !editingBank ? (
              <div className="space-y-3 border border-white/15 bg-white/[0.04] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                    NEFT / IMPS / RTGS Bank Details
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingBank(true)}
                    className="inline-flex items-center gap-1 text-xs text-white/65 hover:text-white cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                </div>

                {[
                  {
                    key: 'holder',
                    label: 'Account Holder',
                    value: toMember.bank_account_name || toMember.display_name,
                  },
                  {
                    key: 'bank',
                    label: 'Bank Name',
                    value: toMember.bank_name || 'Not specified',
                  },
                  {
                    key: 'acct',
                    label: 'Account Number',
                    value: toMember.bank_account_number || '',
                    mono: true,
                    copyable: Boolean(toMember.bank_account_number),
                  },
                  {
                    key: 'ifsc',
                    label: 'IFSC Code',
                    value: toMember.bank_ifsc || '',
                    mono: true,
                    copyable: Boolean(toMember.bank_ifsc),
                  },
                ].map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between border-b border-white/10 pb-2 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <div className="text-[11px] text-white/55">
                        {row.label}
                      </div>
                      <div
                        className={`text-sm font-semibold text-white ${
                          row.mono ? 'font-mono tracking-wide' : ''
                        }`}
                      >
                        {row.value || '—'}
                      </div>
                    </div>
                    {row.copyable && row.value && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleCopy(row.key, row.label, row.value)
                        }
                      >
                        {copiedKey === row.key ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-300" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <form
                onSubmit={handleSaveBank}
                className="space-y-3 border border-white/15 bg-white/[0.04] p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    {hasBankDetails
                      ? `Edit ${toMember.display_name}'s Bank Details`
                      : `Add ${toMember.display_name}'s Bank Account`}
                  </span>
                  {hasBankDetails && (
                    <button
                      type="button"
                      onClick={() => setEditingBank(false)}
                      className="text-xs text-white/60 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Input
                    placeholder="Account Holder Name"
                    value={bankHolder}
                    onChange={(e) => setBankHolder(e.target.value)}
                  />
                  <Input
                    placeholder="Bank Name (e.g. HDFC Bank)"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                  />
                  <Input
                    placeholder="Account Number"
                    value={bankAccount}
                    onChange={(e) => setBankAccount(e.target.value)}
                    className="font-mono text-xs"
                  />
                  <Input
                    placeholder="IFSC Code (e.g. HDFC0000240)"
                    value={bankIfsc}
                    onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                    className="font-mono text-xs uppercase"
                  />
                </div>
                <Button type="submit" size="sm" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Bank Details'}
                </Button>
              </form>
            )}
          </div>
        )}

        {settlement && fromMember && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/15 pt-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-white/60">Amount settled:</span>
              <Input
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
              onClick={async () => {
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
                  onSavedUpi();
                  onClose();
                } catch (err) {
                  toast.error(
                    err instanceof Error
                      ? err.message
                      : 'Failed to mark settlement paid'
                  );
                } finally {
                  setSaving(false);
                }
              }}
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? 'Recording...' : 'Mark Settled'}
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
