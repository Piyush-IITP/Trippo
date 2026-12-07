'use client';

import {
  ArrowRight,
  CheckCircle2,
  GitMerge,
  QrCode,
  ReceiptText,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import * as React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { computeTripAnalytics, type Settlement } from '@/lib/finance';
import {
  CATEGORY_META,
  CURRENCY_CONFIG,
  formatDateShort,
  formatMoney,
} from '@/lib/format';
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
import { UpiQrModal } from './UpiQrModal';
import { WhatsAppExport } from './WhatsAppExport';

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
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between print-shadow-none">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-extrabold text-slate-900">
              End-of-Trip Analytics & Settlement
            </h3>
            <Badge
              variant={trip.status === 'closed' ? 'success' : 'accent'}
            >
              {trip.status === 'closed' ? 'Trip Closed' : 'Live Preview'}
            </Badge>
          </div>
          <p className="text-xs text-slate-500">
            Minimized settlement plan eliminates circular & redundant transfers.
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
          icon={<Wallet className="h-4 w-4 text-teal-700" />}
          label="Total Trip Cost"
          value={formatMoney(analytics.totalMinor, trip.base_currency, {
            compactDecimals: true,
          })}
        />
        <KpiCard
          icon={<Users className="h-4 w-4 text-indigo-600" />}
          label="Avg Per Member"
          value={formatMoney(
            analytics.perPersonAverageMinor,
            trip.base_currency,
            { compactDecimals: true }
          )}
        />
        <KpiCard
          icon={<ReceiptText className="h-4 w-4 text-orange-600" />}
          label="Total Expenses"
          value={String(analytics.expenseCount)}
        />
        <KpiCard
          icon={<GitMerge className="h-4 w-4 text-emerald-700" />}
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
            <GitMerge className="h-5 w-5 text-teal-700" />
            Minimised Settlement Plan
          </CardTitle>
          <CardDescription>
            Exact transfers needed so every companion finishes at ₹0.00 net
            balance.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {analytics.settlements.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50/70 py-10 text-center">
              <CheckCircle2 className="mb-2 h-8 w-8 text-emerald-600" />
              <p className="text-sm font-bold text-emerald-900">
                All Settled! Zero transfers needed.
              </p>
              <p className="mt-1 text-xs text-emerald-700">
                Everyone&apos;s paid amounts equal their consumed shares (circular
                debts resolved to 0).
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
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-900">
                        <span className="rounded-lg bg-rose-100 px-2 py-0.5 text-rose-800">
                          {fromMember?.display_name ?? 'Member'}
                        </span>
                        <ArrowRight className="h-4 w-4 text-slate-400" />
                        <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-emerald-800">
                          {toMember?.display_name ?? 'Member'}
                        </span>
                      </div>
                      {toMember?.upi_id && (
                        <div className="font-mono text-[11px] text-slate-500">
                          UPI: {toMember.upi_id}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-lg font-extrabold text-slate-900 tabular-nums">
                        {formatMoney(s.amountMinor, trip.base_currency)}
                      </span>
                      <Button
                        size="sm"
                        className="no-print"
                        onClick={() => setSelectedSettlement(s)}
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        Pay / QR
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Charts Grid */}
      {expenses.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Category Breakdown */}
          <Card className="print-break-inside-avoid print-shadow-none">
            <CardHeader>
              <CardTitle>Category-Wise Spend</CardTitle>
              <CardDescription>
                Share of total expenditure across categories
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={86}
                      paddingAngle={3}
                    >
                      {categoryChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) =>
                        `${currencySymbol}${Number(val).toLocaleString('en-IN')}`
                      }
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Day-wise Spending Trend */}
          <Card className="print-break-inside-avoid print-shadow-none">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-teal-700" />
                Day-Wise Spending Trend
              </CardTitle>
              <CardDescription>
                Chronological spend progression across trip days
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="dateLabel" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      formatter={(val) =>
                        `${currencySymbol}${Number(val).toLocaleString('en-IN')}`
                      }
                    />
                    <Bar
                      dataKey="amount"
                      name="Daily Spend"
                      fill="#0f766e"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Paid vs Consumed Comparison */}
          <Card className="lg:col-span-2 print-break-inside-avoid print-shadow-none">
            <CardHeader>
              <CardTitle>Paid vs. Consumed per Member</CardTitle>
              <CardDescription>
                Side-by-side comparison of out-of-pocket payments vs actual trip
                consumption
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={paidVsConsumedData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip
                      formatter={(val) =>
                        `${currencySymbol}${Number(val).toLocaleString('en-IN')}`
                      }
                    />
                    <Legend />
                    <Bar
                      dataKey="Paid"
                      fill="#0f766e"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="Consumed"
                      fill="#f97316"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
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
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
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
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {analytics.balances.map((b) => (
                  <tr key={b.memberId}>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">
                      {b.displayName}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                      {formatMoney(b.paidMinor, trip.base_currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                      {formatMoney(b.consumedMinor, trip.base_currency)}
                    </td>
                    <td
                      className={`py-2.5 pl-3 text-right font-mono font-bold ${
                        b.netMinor > 0
                          ? 'text-emerald-700'
                          : b.netMinor < 0
                          ? 'text-rose-600'
                          : 'text-slate-600'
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

      {/* UPI Modal */}
      <UpiQrModal
        open={Boolean(selectedSettlement)}
        onClose={() => setSelectedSettlement(null)}
        trip={trip}
        settlement={selectedSettlement}
        fromMember={
          selectedSettlement
            ? memberById.get(selectedSettlement.fromMemberId) ?? null
            : null
        }
        toMember={
          selectedSettlement
            ? memberById.get(selectedSettlement.toMemberId) ?? null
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
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          {icon}
          <span>{label}</span>
        </div>
        <div className="mt-1.5 font-mono text-lg font-extrabold text-slate-900 sm:text-xl tabular-nums">
          {value}
        </div>
        {sublabel && (
          <div className="mt-1 text-[11px] font-medium text-emerald-700">
            {sublabel}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
