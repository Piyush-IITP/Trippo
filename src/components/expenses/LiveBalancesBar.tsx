'use client';

import { ArrowDownRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { calculateMemberBalances } from '@/lib/finance';
import { formatMoney } from '@/lib/format';
import type { ExpenseWithSplits, Trip, TripMember } from '@/lib/types';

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
  const balances = calculateMemberBalances(members, expenses);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs">
      <div className="mb-2 flex items-center justify-between px-0.5">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Live Net Balances
        </span>
        <span className="text-[11px] text-slate-500">
          Green = owed to member · Rose = member owes
        </span>
      </div>

      <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 no-scrollbar">
        {balances.map((b) => {
          const isPositive = b.netMinor > 0;
          const isNegative = b.netMinor < 0;
          const isSelf = b.memberId === activeMemberId;

          return (
            <div
              key={b.memberId}
              className={`min-w-[148px] shrink-0 rounded-xl border px-3 py-2 transition-colors ${
                isSelf ? 'ring-2 ring-teal-600/25' : ''
              } ${
                isPositive
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : isNegative
                  ? 'border-rose-200 bg-rose-50/70'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-bold text-slate-800">
                  {b.displayName}
                  {isSelf ? ' (You)' : ''}
                </span>
                {isPositive ? (
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : isNegative ? (
                  <ArrowDownRight className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                )}
              </div>

              <div
                className={`mt-1 font-mono text-sm font-extrabold tabular-nums ${
                  isPositive
                    ? 'text-emerald-700'
                    : isNegative
                    ? 'text-rose-700'
                    : 'text-slate-600'
                }`}
              >
                {formatMoney(b.netMinor, trip.base_currency, {
                  showSign: true,
                  compactDecimals: true,
                })}
              </div>

              <div className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
                Paid {formatMoney(b.paidMinor, trip.base_currency, { compactDecimals: true })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
