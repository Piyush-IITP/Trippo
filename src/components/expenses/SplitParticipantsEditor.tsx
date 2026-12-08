'use client';

import { AlertTriangle, Lock, ShieldAlert } from 'lucide-react';
import * as React from 'react';
import type { MemberEligibility } from '@/lib/finance';
import { formatMoney } from '@/lib/format';
import type { SplitType } from '@/lib/types';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';

interface SplitParticipantsEditorProps {
  currency: string;
  splitType: SplitType;
  totalMinor: number;
  selectedMemberIds: string[];
  eligibilityList: MemberEligibility[];
  isAdmin: boolean;
  overrideIneligible: boolean;
  onOverrideChange: (checked: boolean) => void;
  exactValidation: { valid: boolean; remainingMinor: number };
  percentValid: boolean;
  totalPercent: number;
  equalPreview: Record<string, number>;
  sharesPreview: Record<string, number>;
  percentPreview: Record<string, number>;
  shareInputs: Record<string, string>;
  percentInputs: Record<string, string>;
  exactInputs: Record<string, string>;
  onShareInputChange: (memberId: string, val: string) => void;
  onPercentInputChange: (memberId: string, val: string) => void;
  onExactInputChange: (memberId: string, val: string) => void;
  onToggleParticipant: (memberId: string, eligible: boolean) => void;
}

export function SplitParticipantsEditor({
  currency,
  splitType,
  totalMinor,
  selectedMemberIds,
  eligibilityList,
  isAdmin,
  overrideIneligible,
  onOverrideChange,
  exactValidation,
  percentValid,
  totalPercent,
  equalPreview,
  sharesPreview,
  percentPreview,
  shareInputs,
  percentInputs,
  exactInputs,
  onShareInputChange,
  onPercentInputChange,
  onExactInputChange,
  onToggleParticipant,
}: SplitParticipantsEditorProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-white/80">
          Split Between ({selectedMemberIds.length} selected)
        </span>

        {splitType === 'exact' && totalMinor > 0 && (
          <span
            className={`font-mono text-xs font-bold ${
              exactValidation.valid ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            Remaining: {formatMoney(exactValidation.remainingMinor, currency)}
          </span>
        )}

        {splitType === 'percent' && (
          <span
            className={`font-mono text-xs font-bold ${
              percentValid ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            Total: {totalPercent.toFixed(1)}% / 100%
          </span>
        )}
      </div>

      {isAdmin && eligibilityList.some((e) => !e.eligible) && (
        <label className="flex items-center gap-2 border border-amber-400/35 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 cursor-pointer">
          <input
            type="checkbox"
            checked={overrideIneligible}
            onChange={(e) => onOverrideChange(e.target.checked)}
            className="h-4 w-4 rounded border-amber-300 accent-amber-400"
          />
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300" />
          <span>
            Admin Override: Allow including late joiners / early leavers
          </span>
        </label>
      )}

      <div className="divide-y divide-white/10 border border-white/15 bg-white/[0.04]">
        {eligibilityList.map(({ member, eligible, reason }) => {
          const checked = selectedMemberIds.includes(member.id);
          const disabledCheckbox =
            !eligible && !(isAdmin && overrideIneligible);
          const equalShare = equalPreview[member.id] ?? 0;

          return (
            <div
              key={member.id}
              className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${
                !eligible && !overrideIneligible ? 'bg-black/30' : ''
              }`}
            >
              <label
                className={`flex flex-1 items-center gap-2.5 min-w-0 ${
                  disabledCheckbox
                    ? 'cursor-not-allowed opacity-60'
                    : 'cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabledCheckbox}
                  onChange={() => onToggleParticipant(member.id, eligible)}
                  className="h-4 w-4 rounded border-white/30 accent-emerald-400"
                />
                <span className="truncate text-sm font-semibold text-white">
                  {member.display_name}
                </span>
                {!eligible && reason && (
                  <Badge variant="warning" className="shrink-0">
                    <Lock className="h-2.5 w-2.5" />
                    {reason}
                  </Badge>
                )}
              </label>

              {splitType === 'equal' ? (
                <span className="font-mono text-xs font-bold text-white/80 tabular-nums">
                  {checked && totalMinor > 0
                    ? formatMoney(equalShare, currency)
                    : formatMoney(0, currency)}
                </span>
              ) : splitType === 'shares' ? (
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-white/65 tabular-nums">
                    {checked && totalMinor > 0
                      ? formatMoney(sharesPreview[member.id] ?? 0, currency)
                      : formatMoney(0, currency)}
                  </span>
                  <div className="w-20">
                    <Input
                      type="number"
                      step="0.5"
                      min="0"
                      aria-label={`${member.display_name} weight share`}
                      disabled={!checked}
                      placeholder="1"
                      value={checked ? (shareInputs[member.id] ?? '1') : '0'}
                      onChange={(e) =>
                        onShareInputChange(member.id, e.target.value)
                      }
                      className="h-8 text-right font-mono text-xs"
                    />
                  </div>
                </div>
              ) : splitType === 'percent' ? (
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-white/65 tabular-nums">
                    {checked && totalMinor > 0 && percentValid
                      ? formatMoney(percentPreview[member.id] ?? 0, currency)
                      : formatMoney(0, currency)}
                  </span>
                  <div className="relative w-24">
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      aria-label={`${member.display_name} percentage share`}
                      aria-describedby={
                        !percentValid ? 'expense-split-error' : undefined
                      }
                      disabled={!checked}
                      placeholder="0"
                      value={checked ? (percentInputs[member.id] ?? '') : '0'}
                      onChange={(e) =>
                        onPercentInputChange(member.id, e.target.value)
                      }
                      className="h-8 pr-6 text-right font-mono text-xs"
                    />
                    <span className="pointer-events-none absolute right-2 top-2 text-[11px] text-white/45">
                      %
                    </span>
                  </div>
                </div>
              ) : (
                <div className="w-28">
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    aria-label={`${member.display_name} exact amount`}
                    aria-describedby={
                      !exactValidation.valid && totalMinor > 0
                        ? 'expense-split-error'
                        : undefined
                    }
                    disabled={!checked}
                    placeholder="0.00"
                    value={checked ? (exactInputs[member.id] ?? '') : '0'}
                    onChange={(e) =>
                      onExactInputChange(member.id, e.target.value)
                    }
                    className="h-8 text-right font-mono text-xs"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div aria-live="polite" className="min-h-[1rem]">
        {splitType === 'exact' && !exactValidation.valid && totalMinor > 0 && (
          <div
            id="expense-split-error"
            role="alert"
            className="flex items-center gap-1.5 text-xs font-medium text-rose-300"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>
              Exact shares must sum to {formatMoney(totalMinor, currency)}{' '}
              before saving.
            </span>
          </div>
        )}
        {splitType === 'percent' && !percentValid && totalMinor > 0 && (
          <div
            id="expense-split-error"
            role="alert"
            className="flex items-center gap-1.5 text-xs font-medium text-rose-300"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Percentages must add up to 100% before saving.</span>
          </div>
        )}
      </div>
    </div>
  );
}
