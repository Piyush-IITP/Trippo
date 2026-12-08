'use client';

import {
  ArrowRight,
  Check,
  CheckCircle2,
  GitMerge,
  QrCode,
  ReceiptText,
  RotateCcw,
  Users,
  Wallet,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import * as React from 'react';
import { toast } from 'sonner';
import {
  computeTripAnalytics,
  isSettlementExpense,
  type Settlement,
} from '@/lib/finance';
import {
  CATEGORY_META,
  CURRENCY_CONFIG,
  formatDateShort,
  formatMoney,
} from '@/lib/format';
import { deleteExpense, markSettlementPaid } from '@/lib/trip-store';
import type { ExpenseWithSplits, Trip, TripMember } from '@/lib/types';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui/card';
import { MemberPayoutAccountsCard } from './MemberPayoutAccountsCard';
import { UpiQrModal } from './UpiQrModal';
import { WhatsAppExport } from './WhatsAppExport';

const SettlementChartsPanel = dynamic(
  () =>
    import('./SettlementChartsPanel').then((mod) => mod.SettlementChartsPanel),
  {
    ssr: false,
    loading: () => (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-xl border border-white/10 bg-white/[0.03]" />
        <div className="h-72 animate-pulse rounded-xl border border-white/10 bg-white/[0.03]" />
      </div>
    ),
  }
);

interface SettlementDashboardProps {
  trip: Trip;
  members: TripMember[];
  expenses: ExpenseWithSplits[];
  actorName: string;
  onChanged: () => void;
}

export function SettlementDashboard({
  trip,
  members,
  expenses,
  actorName,
  onChanged,
}: SettlementDashboardProps) {
  const analytics = React.useMemo(
    () => computeTripAnalytics(members, expenses),
    [members, expenses]
  );

  const memberById = React.useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members]
  );

  const [selectedSettlement, setSelectedSettlement] =
    React.useState<Settlement | null>(null);
  const [inspectMember, setInspectMember] = React.useState<TripMember | null>(
    null
  );
  const [settlingKey, setSettlingKey] = React.useState<string | null>(null);

  const recordedSettlements = React.useMemo(
    () => expenses.filter(isSettlementExpense),
    [expenses]
  );

  async function handleMarkSettled(s: Settlement) {
    const fromMember = memberById.get(s.fromMemberId);
    const toMember = memberById.get(s.toMemberId);
    if (!fromMember || !toMember) return;
    const key = `${s.fromMemberId}->${s.toMemberId}`;
    setSettlingKey(key);
    try {
      await markSettlementPaid({
        tripId: trip.id,
        fromMember,
        toMember,
        amountMinor: s.amountMinor,
        actorName,
        method: 'Bank / UPI',
      });
      toast.success(
        `Marked ${fromMember.display_name} → ${toMember.display_name} (${formatMoney(
          s.amountMinor,
          trip.base_currency
        )}) settled`
      );
      onChanged();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not mark settlement paid'
      );
    } finally {
      setSettlingKey(null);
    }
  }

  async function handleUndoSettlement(exp: ExpenseWithSplits) {
    setSettlingKey(exp.id);
    try {
      await deleteExpense(trip.id, exp.id, actorName);
      toast.success('Reopened settlement payment');
      onChanged();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to undo settlement'
      );
    } finally {
      setSettlingKey(null);
    }
  }

  const currencySymbol =
    CURRENCY_CONFIG[trip.base_currency]?.symbol ?? trip.base_currency;

  const categoryChartData = analytics.byCategory.map((item) => ({
    name: CATEGORY_META[item.category]?.label ?? item.category,
    value: Number((item.totalMinor / 100).toFixed(2)),
    totalMinor: item.totalMinor,
    color: CATEGORY_META[item.category]?.color ?? '#64748b',
  }));

  const dailyChartData = analytics.byDay.map((d) => ({
    dateLabel: formatDateShort(d.date),
    amount: Number((d.totalMinor / 100).toFixed(2)),
    totalMinor: d.totalMinor,
  }));

  const paidVsConsumedData = analytics.balances.map((b) => ({
    name: b.displayName,
    Paid: Number((b.paidMinor / 100).toFixed(2)),
    Consumed: Number((b.consumedMinor / 100).toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      {/* Header + Export Actions */}
      <div className="flex flex-col gap-3 border-y border-white/15 bg-black/45 p-4 backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-between print:border-slate-200 print:bg-white print:text-slate-900 print-shadow-none">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-extrabold text-white print:text-slate-900">
              End-of-Trip Analytics &amp; Settlement
            </h3>
            <Badge variant={trip.status === 'closed' ? 'success' : 'indigo'}>
              {trip.status === 'closed' ? 'Trip Closed' : 'Live Preview'}
            </Badge>
          </div>
          <p className="text-xs text-white/60 print:text-slate-500">
            Minimized settlement plan eliminates circular &amp; redundant
            transfers.
          </p>
        </div>

        <WhatsAppExport
          trip={trip}
          members={members}
          totalMinor={analytics.totalMinor}
          perPersonAverageMinor={analytics.perPersonAverageMinor}
          settlements={analytics.settlements}
        />
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          icon={<Wallet className="h-4 w-4 text-emerald-300" />}
          label="Total Trip Cost"
          value={formatMoney(analytics.totalMinor, trip.base_currency, {
            compactDecimals: true,
          })}
        />
        <KpiCard
          icon={<Users className="h-4 w-4 text-sky-300" />}
          label="Avg Per Member"
          value={formatMoney(
            analytics.perPersonAverageMinor,
            trip.base_currency,
            { compactDecimals: true }
          )}
        />
        <KpiCard
          icon={<ReceiptText className="h-4 w-4 text-amber-300" />}
          label="Total Expenses"
          value={String(analytics.expenseCount)}
        />
        <KpiCard
          icon={<GitMerge className="h-4 w-4 text-emerald-300" />}
          label="Minimised Transfers"
          value={`${analytics.settlements.length} transfer${
            analytics.settlements.length === 1 ? '' : 's'
          }`}
          sublabel={
            analytics.transactionsSaved > 0
              ? `Saved ${analytics.transactionsSaved} from ${analytics.naiveEdgeCount} pairwise debts`
              : 'Optimal cash flow'
          }
        />
      </div>

      {/* Minimised Settlement Plan */}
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
          {analytics.settlements.length === 0 ? (
            <div className="flex flex-col items-center justify-center border border-emerald-400/35 bg-emerald-500/10 py-10 text-center">
              <CheckCircle2 className="mb-2 h-8 w-8 text-emerald-300" />
              <p className="text-sm font-bold text-emerald-200">
                All Settled! Zero transfers needed.
              </p>
              <p className="mt-1 text-xs text-emerald-200/75">
                Everyone&apos;s paid amounts equal their consumed shares
                (circular debts resolved to 0).
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {analytics.settlements.map((s, idx) => {
                const fromMember = memberById.get(s.fromMemberId);
                const toMember = memberById.get(s.toMemberId);

                return (
                  <div
                    key={`${s.fromMemberId}-${s.toMemberId}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-3 border border-white/15 bg-white/[0.04] p-4 transition-colors hover:border-white/30 print:border-slate-200 print:bg-slate-50"
                  >
                    <div className="space-y-1 min-w-0">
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
                            <span>
                              Bank: {toMember.bank_name || 'A/C Ready'}
                            </span>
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
                        onClick={() => setSelectedSettlement(s)}
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        Pay · QR / Bank
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="no-print border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 hover:text-white"
                        disabled={
                          settlingKey === `${s.fromMemberId}->${s.toMemberId}`
                        }
                        onClick={() => void handleMarkSettled(s)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        {settlingKey === `${s.fromMemberId}->${s.toMemberId}`
                          ? 'Settling...'
                          : 'Mark Settled'}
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
                        onClick={() => void handleUndoSettlement(rec)}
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

      {/* Member Payout Accounts (UPI QR & Bank Transfer) */}
      <MemberPayoutAccountsCard
        members={members}
        onInspectMember={(m) => {
          setSelectedSettlement(null);
          setInspectMember(m);
        }}
      />

      {/* Charts Grid (dynamically loaded for smaller initial route bundle) */}
      {expenses.length > 0 && (
        <SettlementChartsPanel
          categoryChartData={categoryChartData}
          dailyChartData={dailyChartData}
          paidVsConsumedData={paidVsConsumedData}
          currencySymbol={currencySymbol}
          totalFormatted={formatMoney(analytics.totalMinor, trip.base_currency)}
        />
      )}

      {/* Member Ledger Table */}
      <Card className="print-break-inside-avoid print-shadow-none">
        <CardHeader>
          <CardTitle>Member Balance Ledger</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/15 text-xs uppercase text-white/55 print:border-slate-200 print:text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Member</th>
                  <th className="py-2 px-3 text-right font-semibold">Paid</th>
                  <th className="py-2 px-3 text-right font-semibold">
                    Consumed
                  </th>
                  <th className="py-2 pl-3 text-right font-semibold">
                    Net Balance
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 tabular-nums print:divide-slate-100">
                {analytics.balances.map((b) => (
                  <tr key={b.memberId}>
                    <td className="py-2.5 pr-4 font-semibold text-white print:text-slate-900">
                      {b.displayName}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-white/75 print:text-slate-700">
                      {formatMoney(b.paidMinor, trip.base_currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-white/75 print:text-slate-700">
                      {formatMoney(b.consumedMinor, trip.base_currency)}
                    </td>
                    <td
                      className={`py-2.5 pl-3 text-right font-mono font-bold ${
                        b.netMinor > 0
                          ? 'text-emerald-300 print:text-emerald-700'
                          : b.netMinor < 0
                            ? 'text-rose-300 print:text-rose-600'
                            : 'text-white/60 print:text-slate-600'
                      }`}
                    >
                      {formatMoney(b.netMinor, trip.base_currency, {
                        showSign: true,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* UPI & Bank Transfer Modal */}
      <UpiQrModal
        open={Boolean(selectedSettlement || inspectMember)}
        onClose={() => {
          setSelectedSettlement(null);
          setInspectMember(null);
        }}
        trip={trip}
        settlement={selectedSettlement}
        fromMember={
          selectedSettlement
            ? (memberById.get(selectedSettlement.fromMemberId) ?? null)
            : null
        }
        toMember={
          selectedSettlement
            ? (memberById.get(selectedSettlement.toMemberId) ?? null)
            : inspectMember
              ? (memberById.get(inspectMember.id) ?? inspectMember)
              : null
        }
        actorName={actorName}
        onSavedUpi={onChanged}
      />
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  sublabel,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sublabel?: string;
}) {
  return (
    <Card className="print-shadow-none">
      <CardContent className="p-4">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/60 print:text-slate-500">
          {icon}
          <span>{label}</span>
        </div>
        <div className="mt-1.5 font-mono text-lg font-extrabold text-white sm:text-xl tabular-nums print:text-slate-900">
          {value}
        </div>
        {sublabel && (
          <div className="mt-1 text-[11px] font-medium text-emerald-300 print:text-emerald-700">
            {sublabel}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
