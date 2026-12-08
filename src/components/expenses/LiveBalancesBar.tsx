'use client';

import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  HelpCircle,
} from 'lucide-react';
import * as React from 'react';
import { calculateMemberBalances, dayKey, explainBalance } from '@/lib/finance';
import { formatDateShort, formatMoney } from '@/lib/format';
import type { ExpenseWithSplits, Trip, TripMember } from '@/lib/types';
import { BalanceBreakdownModal } from './BalanceBreakdownModal';

interface LiveBalancesBarProps {
  trip: Trip;
  members: TripMember[];
  expenses: ExpenseWithSplits[];
  activeMemberId: string | null;
}

export function LiveBalancesBar({
  trip,
  members,
  expenses,
  activeMemberId,
}: LiveBalancesBarProps) {
  const tz = trip.timezone || 'Asia/Kolkata';

  // Unique chronological expense days for optional B3 Balance Time-Travel slider
  const distinctDays = React.useMemo(() => {
    const keys = new Set<string>();
    for (const exp of expenses) {
      keys.add(dayKey(exp.expense_date, tz));
    }
    return Array.from(keys).sort((a, b) => a.localeCompare(b));
  }, [expenses, tz]);

  const [selectedDayIdx, setSelectedDayIdx] = React.useState<number | null>(
    null
  );
  const [inspectMemberId, setInspectMemberId] = React.useState<string | null>(
    null
  );

  // Reset slider if expense count drops below previously selected index
  React.useEffect(() => {
    if (selectedDayIdx !== null && selectedDayIdx >= distinctDays.length) {
      setSelectedDayIdx(null);
    }
  }, [distinctDays.length, selectedDayIdx]);

  const activeDayCutoff =
    selectedDayIdx !== null && distinctDays[selectedDayIdx]
      ? distinctDays[selectedDayIdx]
      : null;

  const visibleExpenses = React.useMemo(() => {
    if (!activeDayCutoff) return expenses;
    return expenses.filter(
      (exp) => dayKey(exp.expense_date, tz) <= activeDayCutoff
    );
  }, [expenses, activeDayCutoff, tz]);

  const balances = React.useMemo(
    () => calculateMemberBalances(members, visibleExpenses),
    [members, visibleExpenses]
  );

  const explanation = React.useMemo(
    () =>
      inspectMemberId
        ? explainBalance(inspectMemberId, visibleExpenses, members, tz)
        : null,
    [inspectMemberId, visibleExpenses, members, tz]
  );

  return (
    <>
      <div className="border-y border-white/15 bg-black/40 p-4 backdrop-blur-xl">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65">
              Live Net Balances
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-cyan-200/75">
              <HelpCircle className="h-3 w-3" />
              Tap member to see why
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {distinctDays.length > 1 && (
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px]">
                <Clock className="h-3 w-3 text-cyan-300" />
                <span className="font-medium text-white/75">
                  {activeDayCutoff
                    ? `Up to ${formatDateShort(activeDayCutoff)}`
                    : 'All Days'}
                </span>
                <input
                  type="range"
                  aria-label="Filter balances by trip day"
                  min={0}
                  max={distinctDays.length}
                  value={
                    selectedDayIdx === null
                      ? distinctDays.length
                      : selectedDayIdx
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setSelectedDayIdx(val >= distinctDays.length ? null : val);
                  }}
                  className="h-1.5 w-20 sm:w-24 accent-cyan-400 cursor-pointer"
                />
              </div>
            )}
            <span className="hidden text-[11px] text-white/50 sm:inline">
              Emerald = owed to member · Rose = member owes
            </span>
          </div>
        </div>

        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          {balances.map((b) => {
            const isPositive = b.netMinor > 0;
            const isNegative = b.netMinor < 0;
            const isSelf = b.memberId === activeMemberId;

            return (
              <button
                key={b.memberId}
                type="button"
                onClick={() => setInspectMemberId(b.memberId)}
                className={`min-w-[152px] shrink-0 border px-3.5 py-2.5 text-left transition-all hover:border-cyan-300/60 cursor-pointer ${
                  isSelf ? 'ring-1 ring-cyan-400/60' : ''
                } ${
                  isPositive
                    ? 'border-emerald-400/35 bg-emerald-500/10'
                    : isNegative
                      ? 'border-rose-400/35 bg-rose-500/10'
                      : 'border-white/15 bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-white">
                    {b.displayName}
                    {isSelf ? ' (You)' : ''}
                  </span>
                  {isPositive ? (
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  ) : isNegative ? (
                    <ArrowDownRight className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-white/40" />
                  )}
                </div>

                <div
                  className={`mt-1 font-mono text-sm font-extrabold tabular-nums ${
                    isPositive
                      ? 'text-emerald-300'
                      : isNegative
                        ? 'text-rose-300'
                        : 'text-white/75'
                  }`}
                >
                  {formatMoney(b.netMinor, trip.base_currency, {
                    showSign: true,
                    compactDecimals: true,
                  })}
                </div>

                <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-white/55 tabular-nums">
                  <span>
                    Paid{' '}
                    {formatMoney(b.paidMinor, trip.base_currency, {
                      compactDecimals: true,
                    })}
                  </span>
                  <span className="font-semibold text-white/75">
                    {isPositive ? 'Owed' : isNegative ? 'Owes' : 'Settled'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* B2. "Why do I owe this?" Audit Breakdown Sheet */}
      <BalanceBreakdownModal
        explanation={explanation}
        currency={trip.base_currency}
        activeDayCutoff={activeDayCutoff}
        onClose={() => setInspectMemberId(null)}
      />
    </>
  );
}
