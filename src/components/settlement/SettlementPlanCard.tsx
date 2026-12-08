'use client';

import {
  ArrowRight,
  Check,
  CheckCircle2,
  GitMerge,
  QrCode,
  RotateCcw,
} from 'lucide-react';
import * as React from 'react';
import type { Settlement } from '@/lib/finance';
import { formatMoney } from '@/lib/format';
import type { ExpenseWithSplits, Trip, TripMember } from '@/lib/types';
import { Button } from '../ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui/card';

interface SettlementPlanCardProps {
  trip: Trip;
  settlements: Settlement[];
  recordedSettlements: ExpenseWithSplits[];
  memberById: Map<string, TripMember>;
  settlingKey: string | null;
  onSelectSettlement: (settlement: Settlement) => void;
  onMarkSettled: (settlement: Settlement) => void;
  onUndoSettlement: (expense: ExpenseWithSplits) => void;
}

export function SettlementPlanCard({
  trip,
  settlements,
  recordedSettlements,
  memberById,
  settlingKey,
  onSelectSettlement,
  onMarkSettled,
  onUndoSettlement,
}: SettlementPlanCardProps) {
  return (
    <Card className="print-break-inside-avoid print-shadow-none">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <GitMerge className="h-5 w-5 text-emerald-300" />
          Minimised Settlement Plan
        </CardTitle>
        <CardDescription>
          Exact transfers needed so every companion finishes at ₹0.00 net
          balance.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {settlements.length === 0 ? (
          <div className="flex flex-col items-center justify-center border border-emerald-400/35 bg-emerald-500/10 py-10 text-center">
            <CheckCircle2 className="mb-2 h-8 w-8 text-emerald-300" />
            <p className="text-sm font-bold text-emerald-200">
              All Settled! Zero transfers needed.
            </p>
            <p className="mt-1 text-xs text-emerald-200/75">
              Everyone&apos;s paid amounts equal their consumed shares (circular
              debts resolved to 0).
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {settlements.map((s, idx) => {
              const fromMember = memberById.get(s.fromMemberId);
              const toMember = memberById.get(s.toMemberId);
              const key = `${s.fromMemberId}->${s.toMemberId}`;

              return (
                <div
                  key={`${s.fromMemberId}-${s.toMemberId}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-3 border border-white/15 bg-white/[0.04] p-4 transition-colors hover:border-white/30 print:border-slate-200 print:bg-slate-50"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-white print:text-slate-900">
                      <span className="border border-rose-400/35 bg-rose-500/15 px-2 py-0.5 text-rose-200 print:bg-rose-100 print:text-rose-800">
                        {fromMember?.display_name ?? 'Member'}
                      </span>
                      <ArrowRight className="h-4 w-4 text-white/45" />
                      <span className="border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-emerald-200 print:bg-emerald-100 print:text-emerald-800">
                        {toMember?.display_name ?? 'Member'}
                      </span>
                    </div>
                    {(toMember?.upi_id ||
                      toMember?.upi_number ||
                      toMember?.bank_account_number) && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] text-white/60 print:text-slate-500">
                        {toMember?.upi_id && (
                          <span>UPI: {toMember.upi_id}</span>
                        )}
                        {!toMember?.upi_id && toMember?.upi_number && (
                          <span>UPI No: {toMember.upi_number}</span>
                        )}
                        {toMember?.bank_account_number && (
                          <span>Bank: {toMember.bank_name || 'A/C Ready'}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-lg font-extrabold text-white tabular-nums print:text-slate-900">
                      {formatMoney(s.amountMinor, trip.base_currency)}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      className="no-print"
                      onClick={() => onSelectSettlement(s)}
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      Pay · QR / Bank
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="no-print border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 hover:text-white"
                      disabled={settlingKey === key}
                      onClick={() => onMarkSettled(s)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {settlingKey === key ? 'Settling...' : 'Mark Settled'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {recordedSettlements.length > 0 && (
          <div className="no-print mt-4 space-y-2 border-t border-white/10 pt-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
              Recorded Settlement Payments ({recordedSettlements.length})
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {recordedSettlements.map((rec) => {
                const payer = memberById.get(rec.paid_by_member_id);
                const receiverSplit = rec.splits.find(
                  (sp) => sp.share_minor > 0
                );
                const receiver = receiverSplit
                  ? memberById.get(receiverSplit.member_id)
                  : null;
                return (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between gap-2 border border-emerald-400/25 bg-emerald-500/[0.08] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 truncate text-white/85">
                      <span className="font-semibold text-emerald-200">
                        {payer?.display_name ?? 'Member'}
                      </span>{' '}
                      settled with{' '}
                      <span className="font-semibold text-emerald-200">
                        {receiver?.display_name ?? 'Member'}
                      </span>{' '}
                      <span className="font-mono font-bold text-white">
                        {formatMoney(rec.amount_minor, trip.base_currency)}
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={settlingKey === rec.id}
                      onClick={() => onUndoSettlement(rec)}
                    >
                      <RotateCcw className="h-3 w-3" />
                      Undo
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
