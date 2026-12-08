'use client';

import { GitMerge, ReceiptText, Users, Wallet } from 'lucide-react';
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
import { Card, CardContent } from '../ui/card';
import { MemberBalanceLedgerCard } from './MemberBalanceLedgerCard';
import { MemberPayoutAccountsCard } from './MemberPayoutAccountsCard';
import { SettlementPlanCard } from './SettlementPlanCard';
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
      <SettlementPlanCard
        trip={trip}
        settlements={analytics.settlements}
        recordedSettlements={recordedSettlements}
        memberById={memberById}
        settlingKey={settlingKey}
        onSelectSettlement={setSelectedSettlement}
        onMarkSettled={(s) => void handleMarkSettled(s)}
        onUndoSettlement={(rec) => void handleUndoSettlement(rec)}
      />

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
      <MemberBalanceLedgerCard
        balances={analytics.balances}
        currency={trip.base_currency}
      />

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
