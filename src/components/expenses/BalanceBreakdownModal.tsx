'use client';

import * as React from 'react';
import type { BalanceExplanation } from '@/lib/finance';
import { formatDateShort, formatMoney } from '@/lib/format';
import { Badge } from '../ui/badge';
import { Modal } from '../ui/dialog';

interface BalanceBreakdownModalProps {
  explanation: BalanceExplanation | null;
  currency: string;
  activeDayCutoff: string | null;
  onClose: () => void;
}

export function BalanceBreakdownModal({
  explanation,
  currency,
  activeDayCutoff,
  onClose,
}: BalanceBreakdownModalProps) {
  return (
    <Modal
      open={Boolean(explanation)}
      onClose={onClose}
      title={
        explanation
          ? `Balance Breakdown — ${explanation.member.display_name}`
          : 'Balance Breakdown'
      }
      description={
        activeDayCutoff
          ? `Showing activity up to ${formatDateShort(activeDayCutoff)}`
          : 'Itemized expenses paid, consumed shares, and late-joiner exclusions.'
      }
      maxWidthClass="max-w-xl"
    >
      {explanation && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 border border-white/15 bg-white/[0.04] p-3 text-center">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/55">
                Paid
              </div>
              <div className="font-mono text-sm font-bold text-white">
                {formatMoney(explanation.totalPaidMinor, currency)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/55">
                Consumed Share
              </div>
              <div className="font-mono text-sm font-bold text-white">
                {formatMoney(explanation.totalConsumedMinor, currency)}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/55">
                Net Balance
              </div>
              <div
                className={`font-mono text-sm font-extrabold ${
                  explanation.netMinor > 0
                    ? 'text-emerald-300'
                    : explanation.netMinor < 0
                      ? 'text-rose-300'
                      : 'text-white/80'
                }`}
              >
                {formatMoney(explanation.netMinor, currency, {
                  showSign: true,
                })}
              </div>
            </div>
          </div>

          {(explanation.excludedBeforeJoinCount > 0 ||
            explanation.excludedAfterLeftCount > 0 ||
            explanation.adminOverrideCount > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {explanation.excludedBeforeJoinCount > 0 && (
                <Badge variant="indigo">
                  Excluded from {explanation.excludedBeforeJoinCount} bill
                  {explanation.excludedBeforeJoinCount === 1 ? '' : 's'} before
                  joining
                </Badge>
              )}
              {explanation.excludedAfterLeftCount > 0 && (
                <Badge variant="indigo">
                  Excluded from {explanation.excludedAfterLeftCount} bill
                  {explanation.excludedAfterLeftCount === 1 ? '' : 's'} after
                  leaving
                </Badge>
              )}
              {explanation.adminOverrideCount > 0 && (
                <Badge variant="warning">
                  Included via Admin override ({explanation.adminOverrideCount})
                </Badge>
              )}
            </div>
          )}

          <div className="max-h-72 divide-y divide-white/10 overflow-y-auto border border-white/15 bg-white/[0.02]">
            {explanation.items.length === 0 ? (
              <p className="p-4 text-xs text-white/60">
                No expenses logged yet.
              </p>
            ) : (
              explanation.items.map((item) => (
                <div
                  key={item.expenseId}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-white">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-white/55">
                      {formatDateShort(item.expenseDate)} · {item.note}
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <div
                      className={`font-bold ${
                        item.netEffectMinor > 0
                          ? 'text-emerald-300'
                          : item.netEffectMinor < 0
                            ? 'text-rose-300'
                            : 'text-white/45'
                      }`}
                    >
                      {formatMoney(item.netEffectMinor, currency, {
                        showSign: true,
                      })}
                    </div>
                    <div className="text-[10px] text-white/50">
                      Paid{' '}
                      {formatMoney(item.paidMinor, currency, {
                        compactDecimals: true,
                      })}{' '}
                      · Share{' '}
                      {formatMoney(item.shareMinor, currency, {
                        compactDecimals: true,
                      })}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
