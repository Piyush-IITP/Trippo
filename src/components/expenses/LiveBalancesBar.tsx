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
    <div className="border-y border-white/15 bg-black/40 p-4 backdrop-blur-xl">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/65">
          Live Net Balances
        </span>
        <span className="text-[11px] text-white/50">
          Emerald = owed to member · Rose = member owes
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
              className={`min-w-[152px] shrink-0 border px-3.5 py-2.5 transition-colors ${
                isSelf ? 'ring-1 ring-white/50' : ''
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

              <div className="mt-0.5 text-[10px] text-white/55 tabular-nums">
                Paid{' '}
                {formatMoney(b.paidMinor, trip.base_currency, {
                  compactDecimals: true,
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
