'use client';

import { Check, Copy, Pencil } from 'lucide-react';
import * as React from 'react';
import type { TripMember } from '@/lib/types';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface BankTransferSectionProps {
  toMember: TripMember;
  hasBankDetails: boolean;
  editingBank: boolean;
  setEditingBank: (editing: boolean) => void;
  bankHolder: string;
  setBankHolder: (val: string) => void;
  bankName: string;
  setBankName: (val: string) => void;
  bankAccount: string;
  setBankAccount: (val: string) => void;
  bankIfsc: string;
  setBankIfsc: (val: string) => void;
  saving: boolean;
  copiedKey: string | null;
  onCopy: (key: string, label: string, val: string) => void;
  onSaveBank: (e: React.FormEvent) => void;
}

export function BankTransferSection({
  toMember,
  hasBankDetails,
  editingBank,
  setEditingBank,
  bankHolder,
  setBankHolder,
  bankName,
  setBankName,
  bankAccount,
  setBankAccount,
  bankIfsc,
  setBankIfsc,
  saving,
  copiedKey,
  onCopy,
  onSaveBank,
}: BankTransferSectionProps) {
  return (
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
                <div className="text-[11px] text-white/55">{row.label}</div>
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
                  onClick={() => onCopy(row.key, row.label, row.value)}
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
          onSubmit={onSaveBank}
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
              aria-label="Account Holder Name"
              placeholder="Account Holder Name"
              value={bankHolder}
              onChange={(e) => setBankHolder(e.target.value)}
            />
            <Input
              aria-label="Bank Name"
              placeholder="Bank Name (e.g. HDFC Bank)"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            />
            <Input
              aria-label="Account Number"
              placeholder="Account Number"
              value={bankAccount}
              onChange={(e) => setBankAccount(e.target.value)}
              className="font-mono text-xs"
            />
            <Input
              aria-label="IFSC Code"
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
  );
}
