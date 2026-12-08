'use client';

import { ArrowRight, Building2, Smartphone } from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import type { Settlement } from '@/lib/finance';
import { buildUpiUri, formatMoney } from '@/lib/format';
import { updateTripMember } from '@/lib/trip-store';
import type { Trip, TripMember } from '@/lib/types';
import { Modal } from '../ui/dialog';
import { BankTransferSection } from './BankTransferSection';
import { SettlementMarkBar } from './SettlementMarkBar';
import { UpiPaymentSection } from './UpiPaymentSection';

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

        {/* Payment Method Tabs */}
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
          <UpiPaymentSection
            trip={trip}
            settlement={settlement}
            toMember={toMember}
            upiHandle={upiHandle}
            setUpiHandle={setUpiHandle}
            upiNumber={upiNumber}
            setUpiNumber={setUpiNumber}
            activeUpi={activeUpi}
            activeUpiNumber={activeUpiNumber}
            upiUri={upiUri}
            saving={saving}
            copiedKey={copiedKey}
            onCopy={handleCopy}
            onSaveUpi={handleSaveUpi}
            onSwitchToBank={() => setPayTab('bank')}
          />
        ) : (
          <BankTransferSection
            toMember={toMember}
            hasBankDetails={hasBankDetails}
            editingBank={editingBank}
            setEditingBank={setEditingBank}
            bankHolder={bankHolder}
            setBankHolder={setBankHolder}
            bankName={bankName}
            setBankName={setBankName}
            bankAccount={bankAccount}
            setBankAccount={setBankAccount}
            bankIfsc={bankIfsc}
            setBankIfsc={setBankIfsc}
            saving={saving}
            copiedKey={copiedKey}
            onCopy={handleCopy}
            onSaveBank={handleSaveBank}
          />
        )}

        {settlement && fromMember && (
          <SettlementMarkBar
            trip={trip}
            settlement={settlement}
            fromMember={fromMember}
            toMember={toMember}
            actorName={actorName}
            payTab={payTab}
            partialAmountInput={partialAmountInput}
            setPartialAmountInput={setPartialAmountInput}
            saving={saving}
            setSaving={setSaving}
            onSettled={onSavedUpi}
            onClose={onClose}
          />
        )}
      </div>
    </Modal>
  );
}
